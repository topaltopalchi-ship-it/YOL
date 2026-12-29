export class BehaviorAnalyzer {
  constructor(events = []) {
    this.events = Array.isArray(events) ? events : [];
  }

  getRoomId(event) {
    const direct = String(event?.roomId || "").match(/^ROOM_\d{2}$/);
    if (direct) return direct[0];
    const match = String(event?.type || "").match(/^ROOM_(\d{2})(?:_|$)/);
    return match ? `ROOM_${match[1]}` : null;
  }

  getRoomSummaries() {
    const summaries = {};
    for (let number = 1; number <= 20; number += 1) {
      const roomId = `ROOM_${String(number).padStart(2, "0")}`;
      const events = this.events.filter(event => this.getRoomId(event) === roomId);
      const responses = events.filter(event => event.type === "ASSESSMENT_RESPONSE");
      const outcomes = events.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
      const scored = outcomes.filter(event => typeof event.correct === "boolean");
      const latencies = outcomes
        .filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined)
        .map(event => Number(event.responseLatencyMs))
        .filter(Number.isFinite);
      const sortedLatencies = [...latencies].sort((left, right) => left - right);
      const medianResponseLatencyMs = sortedLatencies.length
        ? (sortedLatencies.length % 2
          ? sortedLatencies[Math.floor(sortedLatencies.length / 2)]
          : Math.round((sortedLatencies[sortedLatencies.length / 2 - 1] + sortedLatencies[sortedLatencies.length / 2]) / 2))
        : null;
      const latencyMean = latencies.length ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length : null;
      const latencyStandardDeviationMs = latencyMean === null ? null
        : Math.round(Math.sqrt(latencies.reduce((sum, value) => sum + ((value - latencyMean) ** 2), 0) / latencies.length));
      const firstHalf = latencies.slice(0, Math.ceil(latencies.length / 2));
      const secondHalf = latencies.slice(Math.ceil(latencies.length / 2));
      const meanOf = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;
      const scoredCount = scored.length;
      const responseChoices = responses.filter(event => Number.isInteger(event.selectedOption));
      const choiceChangeCount = responseChoices.slice(1).filter((event, index) => event.selectedOption !== responseChoices[index].selectedOption).length;
      const repeatedItems = new Map();
      for (const response of responses.filter(event => event.itemId)) {
        const pair = repeatedItems.get(response.itemId) || [];
        pair.push(response);
        repeatedItems.set(response.itemId, pair);
      }
      const repeatedPairs = [...repeatedItems.values()].filter(pair => pair.length >= 2);
      const repeatedAgreementCount = repeatedPairs.filter(pair => pair[0].selectedOption === pair[1].selectedOption).length;
      const prematureResponseCount = events.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE" || event.type === "ASSESSMENT_PREMATURE_SECONDARY_RESPONSE").length;
      const omissionCount = events.filter(event =>
        ["omitted_go_response", "omitted_response_timeout"].includes(event.responseType)
      ).length;
      const correctWithholdingCount = events.filter(event =>
        event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true
      ).length;
      const commissionErrorCount = responses.filter(event =>
        event.responseType === "commission_error_on_no_go" ||
        (event.correct === false && event.rule === "NO_GO")
      ).length;
      summaries[roomId] = {
        taskTypes: [...new Set(outcomes.map(event => event.taskType).filter(Boolean))],
        responseCount: responses.length,
        trialOutcomeCount: outcomes.length,
        correctCount: scored.filter(event => event.correct).length,
        incorrectCount: scored.filter(event => !event.correct).length,
        unscoredCount: outcomes.filter(event => event.correct === null || event.correct === undefined).length,
        withheldCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
        recheckCount: events.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
        meanResponseLatencyMs: meanOf(latencies),
        behavioralSignals: {
          accuracyRate: scoredCount ? Math.round(scored.filter(event => event.correct).length / scoredCount * 1000) / 1000 : null,
          medianResponseLatencyMs,
          latencyStandardDeviationMs,
          earlyMeanResponseLatencyMs: meanOf(firstHalf),
          lateMeanResponseLatencyMs: meanOf(secondHalf),
          lateMinusEarlyLatencyMs: firstHalf.length && secondHalf.length ? meanOf(secondHalf) - meanOf(firstHalf) : null,
          omissionCount,
          correctWithholdingCount,
          commissionErrorCount,
          prematureResponseCount,
          choiceChangeCount,
          uniqueChoiceCount: new Set(responseChoices.map(event => event.selectedOption)).size,
          repeatedItemPairCount: repeatedPairs.length,
          repeatedItemAgreementRate: repeatedPairs.length ? Math.round(repeatedAgreementCount / repeatedPairs.length * 1000) / 1000 : null,
          interpretationBoundary: "شاخص‌های توصیفی همین جلسه‌اند؛ تغییر زمان پاسخ یا انتخاب به‌تنهایی معنای تشخیصی ندارد."
        },
        completed: events.some(event => event.type === "ROOM_COMPLETED"),
        observed: events.length > 0
      };
    }
    return summaries;
  }

  analyze() {
    const rooms = this.getRoomSummaries();
    const outcomes = this.events.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
    const scored = outcomes.filter(event => typeof event.correct === "boolean");
    const latencies = outcomes
      .filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined)
      .map(event => Number(event.responseLatencyMs))
      .filter(Number.isFinite);
    const observedRooms = Object.keys(rooms).filter(roomId => rooms[roomId].observed);
    const completedRooms = Object.keys(rooms).filter(roomId => rooms[roomId].completed);
    return {
      methodology: "Descriptive task performance only. These prototype tasks are not validated symptom scores and do not diagnose disorders.",
      taskPerformance: {
        trialOutcomeCount: outcomes.length,
        scoredOutcomeCount: scored.length,
        correctCount: scored.filter(event => event.correct).length,
        incorrectCount: scored.filter(event => !event.correct).length,
        unscoredCount: outcomes.filter(event => event.correct === null || event.correct === undefined).length,
        withheldCount: this.events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
        meanResponseLatencyMs: latencies.length
          ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length)
          : null
      },
      roomCoverage: {
        expectedRoomCount: 20,
        observedRoomCount: observedRooms.length,
        completedRoomCount: completedRooms.length,
        missingRooms: Object.keys(rooms).filter(roomId => !rooms[roomId].observed),
        incompleteRooms: observedRooms.filter(roomId => !rooms[roomId].completed)
      },
      rooms
    };
  }

  buildPhase1Profile() {
    const summaries = this.getRoomSummaries();
    return {
      source: "ASSESSMENT_ROOMS_01_20",
      observed: summaries,
      interpretationBoundary: "Descriptive task observations only; not a diagnosis or validated clinical scale."
    };
  }

  getReport() {
    const indicators = this.analyze();
    return {
      generatedAt: new Date().toISOString(),
      methodology: indicators.methodology,
      indicators,
      phase1Profile: this.buildPhase1Profile()
    };
  }
}
