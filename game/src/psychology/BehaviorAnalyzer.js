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
        .filter(event => typeof event.responseLatencyMs === "number" && Number.isFinite(event.responseLatencyMs) && event.responseLatencyMs >= 0)
        .map(event => event.responseLatencyMs);
      summaries[roomId] = {
        taskTypes: [...new Set(outcomes.map(event => event.taskType).filter(Boolean))],
        responseCount: responses.length,
        trialOutcomeCount: outcomes.length,
        correctCount: scored.filter(event => event.correct).length,
        incorrectCount: scored.filter(event => !event.correct).length,
        unscoredCount: outcomes.filter(event => event.correct === null || event.correct === undefined).length,
        withheldCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true).length,
        successfulStopCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true).length,
        omittedCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && !((event.responseType === "correct_withholding" && event.correct === true) || (event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true))).length,
        recheckCount: events.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
        meanResponseLatencyMs: latencies.length
          ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length)
          : null,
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
      .filter(event => typeof event.responseLatencyMs === "number" && Number.isFinite(event.responseLatencyMs) && event.responseLatencyMs >= 0)
        .map(event => event.responseLatencyMs);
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
        withheldCount: this.events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true).length,
        successfulStopCount: this.events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true).length,
        omittedCount: this.events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && !((event.responseType === "correct_withholding" && event.correct === true) || (event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true))).length,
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
