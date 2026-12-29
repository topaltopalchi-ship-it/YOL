export class SpecialistReport {
  static build(sessionData) {
    const events = Array.isArray(sessionData?.events) ? sessionData.events : [];
    const isValidLatency = (value) => value !== null && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= 0;
    const byType = {};
    const rooms = {};
    const path = [];
    const timeline = [];
    const roomEntries = {};
    const roomExits = {};
    const lookStats = {};
    const interactionStats = {};

    const inferRoomId = (event) => {
      if (event?.roomId) return event.roomId;
      const match = String(event?.type || "").match(/^ROOM_(\d{2})(?:_|$)/);
      return match ? `ROOM_${match[1]}` : null;
    };

    const ensureRoom = (roomId) => {
      if (!rooms[roomId]) {
        rooms[roomId] = {
          events: 0, completed: 0, interactions: 0, failures: 0,
          decisions: 0, inspections: 0, switches: 0,
          firstChoice: null, lastChoice: null, durationMs: null
        };
      }
      return rooms[roomId];
    };

    const ensureLook = (roomId, objectId) => {
      const key = `${roomId || "UNKNOWN"}::${objectId || "UNKNOWN"}`;
      if (!lookStats[key]) {
        lookStats[key] = { roomId, objectId, looks: 0, totalLookMs: 0, maxLookMs: 0, lastLookMs: null };
      }
      return lookStats[key];
    };

    for (const event of events) {
      const type = event?.type || "UNKNOWN";
      byType[type] = (byType[type] || 0) + 1;
      const roomId = inferRoomId(event);

      if (roomId) {
        const room = ensureRoom(roomId);
        room.events++;
        if (type === "ROOM_ENTER") {
          if (!Number.isFinite(roomEntries[roomId])) roomEntries[roomId] = event.elapsedMs ?? null;
          if (!path.includes(roomId)) path.push(roomId);
        }
        if (type === "ROOM_COMPLETED") {
          room.completed++;
          roomExits[roomId] = event.elapsedMs ?? null;
        }
        if (type === "OBJECT_INTERACTION") {
          room.interactions++;
          const key = `${roomId}::${event.objectId || "UNKNOWN"}`;
          if (!interactionStats[key]) interactionStats[key] = { roomId, objectId: event.objectId || null, attempts: 0 };
          interactionStats[key].attempts += 1;
        }
        if (type === "FAILURE") room.failures++;
        if (type.includes("CHOICE") || type.includes("EXIT_CHECKED") || type === "ASSESSMENT_RESPONSE") {
          room.decisions++;
          room.lastChoice = event.selectedOption ?? event.choice ?? event.path ?? event.firstChoice ?? event.lastChoice ?? room.lastChoice;
          if (room.firstChoice === null) room.firstChoice = event.selectedOption ?? event.firstChoice ?? event.path ?? event.choice ?? null;
        }
        if (type.includes("INSPECTED") || type.includes("CHECKED") || type === "ASSESSMENT_INFORMATION_RECHECK") room.inspections++;
        room.switches += Number(event.choiceSwitches || 0) + Number(event.switchCount || 0);
      }

      if (type === "OBJECT_LOOK_END") {
        const stat = ensureLook(roomId, event.objectId);
        const duration = Number(event.durationMs) || 0;
        stat.looks++;
        stat.totalLookMs += duration;
        stat.maxLookMs = Math.max(stat.maxLookMs, duration);
        stat.lastLookMs = duration;
      }

      if (timeline.length < 500) {
        timeline.push({
          index: event.eventIndex ?? timeline.length,
          type, roomId,
          elapsedMs: Number.isFinite(event.elapsedMs) ? event.elapsedMs : null,
          timestamp: event.timestamp ?? null,
          objectId: event.objectId ?? null,
          choice: event.selectedOption ?? event.choice ?? event.path ?? null,
          taskType: event.taskType ?? null,
          correct: typeof event.correct === "boolean" ? event.correct : null,
          responseLatencyMs: event.responseLatencyMs ?? null,
          durationMs: event.durationMs ?? null,
          attempt: event.attempt ?? null
        });
      }
    }

    for (const roomId of Object.keys(rooms)) {
      const start = roomEntries[roomId];
      const end = roomExits[roomId];
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start) rooms[roomId].durationMs = end - start;
    }

    const lookSummary = Object.values(lookStats).map(stat => ({
      ...stat,
      averageLookMs: stat.looks ? Math.round(stat.totalLookMs / stat.looks) : 0
    }));
    const repeatedInteractions = Object.values(interactionStats).filter(stat => stat.attempts > 1).sort((a,b) => b.attempts - a.attempts);
    const decisionEvents = events.filter(event =>
      String(event?.type || "").includes("CHOICE") || String(event?.type || "").includes("EXIT_CHECKED") || event?.type === "ASSESSMENT_RESPONSE"
    );
    const roomDurations = Object.fromEntries(Object.entries(rooms).map(([id, room]) => [id, room.durationMs]));
    const completedRooms = Object.entries(rooms).filter(([, room]) => room.completed > 0).map(([id]) => id);
    const lastEvent = events[events.length - 1];
    const firstDecision = decisionEvents[0];
    const expectedRooms = Array.from({ length: 20 }, (_, index) => `ROOM_${String(index + 1).padStart(2, "0")}`);
    const observedRooms = expectedRooms.filter((roomId) => rooms[roomId]);
    const missingRooms = expectedRooms.filter((roomId) => !rooms[roomId]);
    const dataQuality = {
      expectedRooms,
      observedRooms,
      missingRooms,
      completeRoomCount: completedRooms.length,
      eventCount: events.length,
      hasDecisionLatency: events.some((event) => isValidLatency(event?.reactionTimeMs) || isValidLatency(event?.responseLatencyMs)),
      hasRoomDurations: observedRooms.filter((roomId) => Number.isFinite(rooms[roomId]?.durationMs)).length,
      note: missingRooms.length
        ? "این گزارش بر اساس اتاق‌ها و رویدادهای ثبت‌شده تهیه شده است؛ برای اتاق یا شاخص ثبت‌نشده، نتیجه‌ای استنباط نشده است."
        : "هر ۲۰ اتاق در گزارش ثبت شده‌اند؛ تکمیل هر اتاق و شاخص‌های مفقود جداگانه بررسی می‌شوند."
    };
    const assessmentRoomSummary = {};
    for (let roomNumber = 1; roomNumber <= 20; roomNumber += 1) {
      const roomId = `ROOM_${String(roomNumber).padStart(2, "0")}`;
      const roomEvents = events.filter(event => inferRoomId(event) === roomId);
      const responses = roomEvents.filter(event => event.type === "ASSESSMENT_RESPONSE");
      const outcomes = roomEvents.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
      const entry = roomEvents.find(event => event.type === "ROOM_ENTER");
      const completed = roomEvents.some(event => event.type === "ROOM_COMPLETED");
      const latencies = outcomes.filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined).map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
      const optionCounts = { A: 0, B: 0, C: 0, UNKNOWN: 0 };
      for (const response of responses) {
        const key = ["A", "B", "C", "UNKNOWN"][Number(response.selectedOption)];
        if (key) optionCounts[key] += 1;
      }
      const startedTrials = roomEvents.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED");
      const dataSufficiency = (() => {
        const plannedTrialCount = startedTrials.map(event => Number(event.trialCount)).find(Number.isFinite) ?? null;
        const observedStartedTrialCount = new Set(startedTrials.map(event => event.trialIndex).filter(isValidLatency)).size;
        let expectedOutcomeCount = null;
        if (Number.isFinite(plannedTrialCount)) {
          if (roomNumber === 3) expectedOutcomeCount = plannedTrialCount * (plannedTrialCount + 3) / 2;
          else if (roomNumber === 18) {
            expectedOutcomeCount = startedTrials.reduce((sum, event) => sum + (event.dividedAttentionPhase === "dual" ? 2 : 1), 0);
          } else expectedOutcomeCount = plannedTrialCount;
        }
        const recordedOutcomeCount = outcomes.length;
        const missingOutcomeCount = expectedOutcomeCount === null ? null : Math.max(0, expectedOutcomeCount - recordedOutcomeCount);
        let status = "not_observed";
        if (roomEvents.length) {
          if (plannedTrialCount === null || expectedOutcomeCount === null) status = "unknown_planned_trials";
          else if (observedStartedTrialCount < plannedTrialCount) status = "incomplete_trials";
          else if (missingOutcomeCount > 0) status = "partial_outcomes";
          else if (!completed) status = "all_trials_recorded_not_completed";
          else status = "sufficient_for_descriptive_review";
        }
        return {
          status,
          plannedTrialCount,
          startedTrialCount: observedStartedTrialCount,
          expectedOutcomeCount,
          recordedOutcomeCount,
          missingOutcomeCount,
          note: "Completeness check only: planned trials compared with recorded outcomes. It does not show task validity, reliability, or clinical usability."
        };
      })();
      const consistencyGroups = new Map();
      for (const response of responses.filter(event => event.itemId)) {
        const group = consistencyGroups.get(response.itemId) || [];
        group.push(response);
        consistencyGroups.set(response.itemId, group);
      }
      const repeatedConsistencyPairs = [...consistencyGroups.values()].filter(group => group.length >= 2);
      const consistentRepeatedPairs = repeatedConsistencyPairs.filter(group => group[0].selectedOption === group[1].selectedOption).length;
      const confidenceEvents = roomEvents.filter(event => event.type === "ASSESSMENT_CONFIDENCE_RATING");
      const room13Responses = responses.filter(event => event.contingencyPhase);
      const changedRuleResponses = room13Responses.filter(event => event.contingencyPhase === "changed").sort((a, b) => a.trialIndex - b.trialIndex);
      const cognitiveFlexibilitySummary = roomNumber === 19 ? (() => {
        const ruleResponses = responses.filter(event => event.ruleTransitionType);
        const groups = Object.fromEntries(["repeat", "switch"].map(kind => {
          const subset = ruleResponses.filter(event => event.ruleTransitionType === kind);
          const validLatencies = subset.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
          return [kind, {
            trialCount: startedTrials.filter(event => event.ruleTransitionType === kind).length,
            responseCount: subset.length,
            correctCount: subset.filter(event => event.correct === true).length,
            accuracyRate: subset.length ? Math.round(subset.filter(event => event.correct === true).length / subset.length * 1000) / 1000 : null,
            meanResponseLatencyMs: validLatencies.length ? Math.round(validLatencies.reduce((sum, value) => sum + value, 0) / validLatencies.length) : null,
            perseverativeErrorCount: subset.filter(event => event.perseverativeResponse === true).length
          }];
        }));
        const repeatMean = groups.repeat.meanResponseLatencyMs;
        const switchMean = groups.switch.meanResponseLatencyMs;
        return {
          ruleChangeSignalCount: roomEvents.filter(event => event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length,
          ruleCounts: { matchCue: startedTrials.filter(event => event.rule === "MATCH_CUE").length, reversedMatch: startedTrials.filter(event => event.rule === "REVERSED_MATCH").length },
          repeat: groups.repeat, switch: groups.switch,
          switchLatencyCostMs: repeatMean !== null && switchMean !== null ? switchMean - repeatMean : null,
          switchAccuracyDifference: groups.repeat.accuracyRate !== null && groups.switch.accuracyRate !== null ? Math.round((groups.repeat.accuracyRate - groups.switch.accuracyRate) * 1000) / 1000 : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Repeated and switched rule trials are summarized descriptively. This short prototype is not a validated cognitive-flexibility measure and has no clinical threshold."
        };
      })() : null;
      const dividedAttentionSummary = roomNumber === 18 ? (() => {
        const phases = ["primary_only", "secondary_only", "dual"];
        const phaseStats = Object.fromEntries(phases.map(phase => {
          const phaseResponses = responses.filter(event => event.dividedAttentionPhase === phase);
          const primary = phaseResponses.filter(event => ["DIVIDED_ATTENTION_PRIMARY", "DIVIDED_ATTENTION_PRIMARY_BASELINE"].includes(event.taskType));
          const secondary = phaseResponses.filter(event => event.taskType === "DIVIDED_ATTENTION_SECONDARY");
          const rate = list => list.length ? Math.round(list.filter(event => event.correct === true).length / list.length * 1000) / 1000 : null;
          const mean = list => { const values = list.map(event => Number(event.responseLatencyMs)).filter(isValidLatency); return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null; };
          return [phase, { trialCount: startedTrials.filter(event => event.dividedAttentionPhase === phase).length, primaryResponseCount: primary.length, secondaryResponseCount: secondary.length, primaryAccuracyRate: rate(primary), secondaryAccuracyRate: rate(secondary), primaryMeanLatencyMs: mean(primary), secondaryMeanLatencyMs: mean(secondary) }];
        }));
        const primaryBase = phaseStats.primary_only.primaryAccuracyRate;
        const primaryDual = phaseStats.dual.primaryAccuracyRate;
        const secondaryBase = phaseStats.secondary_only.secondaryAccuracyRate;
        const secondaryDual = phaseStats.dual.secondaryAccuracyRate;
        return {
          phases: phaseStats,
          primaryAccuracyCost: primaryBase !== null && primaryDual !== null ? Math.round((primaryBase - primaryDual) * 1000) / 1000 : null,
          secondaryAccuracyCost: secondaryBase !== null && secondaryDual !== null ? Math.round((secondaryBase - secondaryDual) * 1000) / 1000 : null,
          primaryLatencyCostMs: phaseStats.primary_only.primaryMeanLatencyMs !== null && phaseStats.dual.primaryMeanLatencyMs !== null ? phaseStats.dual.primaryMeanLatencyMs - phaseStats.primary_only.primaryMeanLatencyMs : null,
          secondaryLatencyCostMs: phaseStats.secondary_only.secondaryMeanLatencyMs !== null && phaseStats.dual.secondaryMeanLatencyMs !== null ? phaseStats.dual.secondaryMeanLatencyMs - phaseStats.secondary_only.secondaryMeanLatencyMs : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Six trials per condition are a small prototype sample and do not establish a validated dual-task cost or clinical threshold."
        };
      })() : null;
      const sameSessionChoiceConsistencySummary = roomNumber === 10 ? (() => { const choices = responses.filter(event => event.responseType === "preference_choice"); const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(isValidLatency); const perItem = [...consistencyGroups.entries()].map(([itemId, group]) => ({ itemId, scenarioText: group[0]?.scenarioText ?? null, choiceOptions: group[0]?.choiceOptions ?? [], selections: group.map(event => ({ repetitionIndex: event.repetitionIndex ?? null, selectedPreference: event.selectedPreference ?? event.selectedOption, responseLatencyMs: event.responseLatencyMs ?? null })), sameSessionAgreement: group.length >= 2 ? group[0].selectedOption === group[1].selectedOption : null })); return { itemCount: repeatedConsistencyPairs.length, responseCount: choices.length, matchedPairAgreementCount: consistentRepeatedPairs, matchedPairAgreementRate: repeatedConsistencyPairs.length ? Math.round(consistentRepeatedPairs / repeatedConsistencyPairs.length * 1000) / 1000 : null, meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null, perItem, scoringStatus: "not_scored", interpretationStatus: "descriptive_prototype_only", interpretationNote: "این شاخص فقط توافق یا تفاوت انتخاب‌های تکراری در یک جلسه را توصیف می‌کند. توافق درون‌جلسه‌ای، پایایی آزمون-بازآزمون یا ویژگی بالینی را اثبات نمی‌کند." }; })() : null;
      const integratedConsistencySummary = roomNumber === 20 ? (() => {
        const familyIds = ["attention_anchor", "rule_mapping_anchor", "distractor_anchor"];
        const families = Object.fromEntries(familyIds.map(familyId => {
          const familyResponses = responses.filter(event => event.integratedTaskFamily === familyId);
          const validLatencies = familyResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
          const anchors = new Map();
          for (const response of familyResponses) {
            const key = response.anchorItemId;
            const pair = anchors.get(key) || [];
            pair.push(response);
            anchors.set(key, pair);
          }
          const pairs = [...anchors.values()].filter(pair => pair.length >= 2);
          const agreementCount = pairs.filter(pair => pair[0].selectedOption === pair[1].selectedOption).length;
          return [familyId, {
            trialCount: startedTrials.filter(event => event.integratedTaskFamily === familyId).length,
            responseCount: familyResponses.length,
            correctCount: familyResponses.filter(event => event.correct === true).length,
            accuracyRate: familyResponses.length ? Math.round(familyResponses.filter(event => event.correct === true).length / familyResponses.length * 1000) / 1000 : null,
            meanResponseLatencyMs: validLatencies.length ? Math.round(validLatencies.reduce((sum, value) => sum + value, 0) / validLatencies.length) : null,
            matchedAnchorPairCount: pairs.length,
            matchedAnchorAgreementCount: agreementCount,
            matchedAnchorAgreementRate: pairs.length ? Math.round(agreementCount / pairs.length * 1000) / 1000 : null
          }];
        }));
        const allAnchors = new Map();
        for (const response of responses.filter(event => event.integratedTaskFamily)) {
          const key = `${response.integratedTaskFamily}:${response.anchorItemId}`;
          const pair = allAnchors.get(key) || [];
          pair.push(response);
          allAnchors.set(key, pair);
        }
        const pairs = [...allAnchors.values()].filter(pair => pair.length >= 2);
        const agreementCount = pairs.filter(pair => pair[0].selectedOption === pair[1].selectedOption).length;
        return {
          trialCount: startedTrials.filter(event => event.integratedTaskFamily).length,
          responseCount: responses.filter(event => event.integratedTaskFamily).length,
          families,
          matchedAnchorPairCount: pairs.length,
          matchedAnchorAgreementCount: agreementCount,
          matchedAnchorAgreementRate: pairs.length ? Math.round(agreementCount / pairs.length * 1000) / 1000 : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Same-session repeated-anchor agreement across simplified task families is an integrity observation only. A/B are presentation labels for repeated anchors, not independently developed alternate forms; this is not test-retest reliability, a validated psychometric coefficient, or a clinical threshold."
        };
      })() : null;
      const responsePatternSummary = roomNumber === 13 ? {
        baselineTrialCount: startedTrials.filter(event => event.contingencyPhase === "baseline").length,
        changedRuleTrialCount: startedTrials.filter(event => event.contingencyPhase === "changed").length,
        ruleChangeSignalCount: roomEvents.filter(event => event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length,
        baselineResponseCount: room13Responses.filter(event => event.contingencyPhase === "baseline").length,
        changedRuleResponseCount: changedRuleResponses.length,
        perseverativeErrorCount: changedRuleResponses.filter(event => event.perseverativeResponse === true).length,
        perseverativeErrorsFirstThreeTrials: changedRuleResponses.slice(0, 3).filter(event => event.perseverativeResponse === true).length,
        postChangeAccuracyRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.correct === true).length / changedRuleResponses.length * 1000) / 1000 : null,
        postChangeResponseSwitchRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.selectedOption !== 1).length / changedRuleResponses.length * 1000) / 1000 : null
      } : null;
      const neutralRoutePreferenceSummary = roomNumber === 16 ? (() => {
        const preferenceResponses = responses.filter(event => event.responseType === "preference_choice");
        const byScenario = new Map();
        for (const response of preferenceResponses) { const group = byScenario.get(response.scenarioId) || []; group.push(response); byScenario.set(response.scenarioId, group); }
        const matchedPairs = [...byScenario.values()].filter(group => group.length >= 2);
        const preferenceOf = event => Number.isInteger(event.selectedPreference) ? event.selectedPreference : event.selectedOption;
        const agreementCount = matchedPairs.filter(group => preferenceOf(group[0]) === preferenceOf(group[1])).length;
        const latencies = preferenceResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
        return {
          scenarioCount: new Set(startedTrials.map(event => event.scenarioId).filter(Boolean)).size,
          trialCount: startedTrials.length, responseCount: preferenceResponses.length,
          formACount: startedTrials.filter(event => event.formId === "FORM_A").length,
          formBCount: startedTrials.filter(event => event.formId === "FORM_B").length,
          optionCounts: { left: preferenceResponses.filter(event => preferenceOf(event) === 0).length, center: preferenceResponses.filter(event => preferenceOf(event) === 1).length, right: preferenceResponses.filter(event => preferenceOf(event) === 2).length },
          matchedScenarioPairCount: matchedPairs.length, matchedPairAgreementCount: agreementCount,
          matchedPairAgreementRate: matchedPairs.length ? Math.round(agreementCount / matchedPairs.length * 1000) / 1000 : null,
          meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
          preferenceOnly: true, scoringStatus: "not_scored",
          optionOrderNote: "Form B shows the same three options of each scenario in reverse screen order. Choice counts and matched-pair agreement use the meaning of the option (selectedPreference), not its screen position.",
          interpretationNote: "Choices describe preferences only under the displayed hypothetical scenarios. They do not measure fear, avoidance pathology, ability, or real-world behavior; no choice is correct or incorrect."
        };
      })() : null;
      const repeatedCheckingSummary = roomNumber === 5 ? (() => { const choices = responses.filter(event => event.taskType === "REPEATED_INFORMATION_CHECKING"); const scoredChoices = choices.filter(event => typeof event.correct === "boolean"); const rechecks = roomEvents.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK"); const perItem = startedTrials.map(trial => ({ itemId: trial.itemId ?? null, recheckCount: rechecks.filter(event => event.trialIndex === trial.trialIndex).length, responseRecorded: choices.some(event => event.trialIndex === trial.trialIndex) })); const answered = perItem.filter(item => item.responseRecorded); return { itemCount: new Set(startedTrials.map(event => event.itemId).filter(Boolean)).size, trialCount: startedTrials.length, responseCount: choices.length, scoredResponseCount: scoredChoices.length, unknownResponseCount: choices.filter(event => event.responseType === "information_not_recalled").length, totalRecheckCount: rechecks.length, meanRechecksPerRespondedItem: answered.length ? Math.round(answered.reduce((sum, item) => sum + item.recheckCount, 0) / answered.length * 100) / 100 : null, responseAccuracyRate: scoredChoices.length ? Math.round(scoredChoices.filter(event => event.correct === true).length / scoredChoices.length * 1000) / 1000 : null, perItem, interpretationStatus: "descriptive_prototype_only", interpretationNote: "تعداد بازبینی و پاسخ به پرسش‌های اطلاعاتی توصیفی است؛ تکرار بازبینی به‌تنهایی نشانگر وسواس یا اختلال نیست و می‌تواند تحت تأثیر حافظه، توجه، فهم متن و رابط کاربری باشد." }; })() : null;
      const socialCueInterpretationSummary = roomNumber === 7 ? (() => { const choices = responses.filter(event => event.responseType === "preference_choice"); const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(isValidLatency); return { scenarioCount: new Set(startedTrials.map(event => event.scenarioId).filter(Boolean)).size, trialCount: startedTrials.length, responseCount: choices.length, missingResponseCount: Math.max(0, startedTrials.length - choices.length), meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null, optionCounts: { clarification: choices.filter(event => event.selectedInterpretation === "request_clarification").length, neutralInterpretation: choices.filter(event => event.selectedInterpretation === "neutral_interpretation").length, inferIntent: choices.filter(event => event.selectedInterpretation === "infer_intent").length, unsureOrSkip: choices.filter(event => event.selectedInterpretation === "unsure_or_skip").length }, perScenario: startedTrials.map(trial => { const response = choices.find(event => event.trialIndex === trial.trialIndex); return { scenarioId: trial.scenarioId ?? null, scenarioText: trial.scenarioText ?? null, selectedInterpretation: response?.selectedInterpretation ?? null, responseLatencyMs: response?.responseLatencyMs ?? null }; }), scoringStatus: "not_scored", interpretationNote: "این انتخاب‌ها برداشت‌های شخصی از موقعیت‌های اجتماعی مبهم‌اند؛ هیچ گزینه‌ای درست یا غلط نیست. این داده‌ها به‌تنهایی نشانه اختلال، خصیصه شخصیتی یا توانایی اجتماعی نیستند." }; })() : null;
      const delayChoiceSummary = roomNumber === 17 ? (() => {
        const choices = responses.filter(event => event.responseType === "preference_choice");
        const optionCounts = { immediate: choices.filter(event => event.selectedOption === 0).length, shortDelay: choices.filter(event => event.selectedOption === 1).length, longDelay: choices.filter(event => event.selectedOption === 2).length };
        const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
        const conditions = new Set(startedTrials.map(event => event.conditionId).filter(Boolean));
        return {
          conditionCount: conditions.size, trialCount: startedTrials.length, responseCount: choices.length,
          optionCounts, missingResponseCount: Math.max(0, startedTrials.length - choices.length),
          meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
          hypotheticalOnly: true, scoringStatus: "not_scored",
          interpretationNote: "These are choices among hypothetical point amounts and delays only. They are not real rewards, a validated measure of impulsivity, a clinical indicator, or a basis for any diagnostic, screening, or treatment decision."
        };
      })() : null;
      const responseInhibitionSummary = roomNumber === 15 ? (() => {
        const goTrials = startedTrials.filter(event => event.responseInhibitionTrialType === "go");
        const noGoTrials = startedTrials.filter(event => event.responseInhibitionTrialType === "no_go");
        const goResponses = responses.filter(event => event.responseInhibitionTrialType === "go");
        const noGoResponses = responses.filter(event => event.responseInhibitionTrialType === "no_go");
        const goLatencies = goResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
        const mean = goLatencies.length ? goLatencies.reduce((sum, value) => sum + value, 0) / goLatencies.length : null;
        return {
          goTrialCount: goTrials.length, noGoTrialCount: noGoTrials.length,
          goHitCount: goResponses.filter(event => event.correct === true).length,
          goCommissionErrorCount: goResponses.filter(event => event.correct === false).length,
          goOmissionCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
          noGoCommissionErrorCount: noGoResponses.filter(event => event.correct === false).length,
          correctWithholdingCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.responseInhibitionTrialType === "no_go" && event.correct === true).length,
          goResponseLatencyMeanMs: mean === null ? null : Math.round(mean),
          goResponseLatencyStandardDeviationMs: mean === null ? null : Math.round(Math.sqrt(goLatencies.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / goLatencies.length)),
          noGoRate: startedTrials.length ? Math.round(noGoTrials.length / startedTrials.length * 1000) / 1000 : null,
          scheduleIntegrity: goTrials.length === 20 && noGoTrials.length === 10 ? "expected_2_to_1_go_no_go_mix" : "incomplete_or_unexpected_mix",
          interpretationNote: "Descriptive prototype counts only; trial count, response window and task parameters are not clinically validated."
        };
      })() : null;
      const responseLatencySummary = roomNumber === 14 ? (() => {
        const latencyResponses = responses.filter(event => ["simple", "choice"].includes(event.responseLatencyTrialType) && isValidLatency(event.responseLatencyMs));
        const valuesFor = type => latencyResponses.filter(event => event.responseLatencyTrialType === type).map(event => Number(event.responseLatencyMs)).sort((a, b) => a - b);
        const stats = values => {
          if (!values.length) return { count: 0, medianMs: null, meanMs: null, standardDeviationMs: null };
          const middle = Math.floor(values.length / 2);
          const medianMs = values.length % 2 ? values[middle] : Math.round((values[middle - 1] + values[middle]) / 2);
          const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
          return { count: values.length, medianMs, meanMs: Math.round(mean), standardDeviationMs: Math.round(Math.sqrt(values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length)) };
        };
        const presented = roomEvents.filter(event => event.type === "ASSESSMENT_STIMULUS_PRESENTED");
        const onsetLateness = presented.filter(event => isValidLatency(event.stimulusOnsetLatenessMs)).map(event => Number(event.stimulusOnsetLatenessMs));
        const catchTrials = startedTrials.filter(event => event.responseLatencyTrialType === "catch");
        const catchResponses = responses.filter(event => event.responseLatencyTrialType === "catch");
        const anticipatory = roomEvents.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE");
        return {
          simple: stats(valuesFor("simple")), choice: stats(valuesFor("choice")),
          catchTrialCount: catchTrials.length,
          catchFalseAlarmCount: catchResponses.filter(event => event.correct === false).length,
          correctCatchWithholdingCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseLatencyTrialType === "catch").length,
          omittedResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout").length,
          anticipatoryResponseCount: anticipatory.length,
          foreperiodCounts: Object.fromEntries([700, 900, 1200, 1600].map(value => [String(value), startedTrials.filter(event => event.foreperiodMs === value).length])),
          stimulusPresentationCount: presented.length,
          meanStimulusOnsetLatenessMs: onsetLateness.length ? Math.round(onsetLateness.reduce((sum, value) => sum + value, 0) / onsetLateness.length) : null,
          stimulusOnsetOver100MsCount: onsetLateness.filter(value => value > 100).length,
          timingQuality: onsetLateness.length === presented.length && onsetLateness.length > 0 && onsetLateness.every(value => value >= 0 && value <= 100) ? "within_provisional_100ms_threshold" : "review_required_or_incomplete",
          timingThresholdNote: "The 100 ms flag is an engineering review threshold, not a validated clinical cutoff. Browser scheduling and input-device latency remain unmeasured."
        };
      })() : null;
      const ambiguityIntegrationSummary = roomNumber === 6 ? Object.fromEntries(["consistent", "conflicting", "insufficient"].map(condition => { const conditionTrials = startedTrials.filter(event => event.ambiguityCondition === condition); const conditionResponses = responses.filter(event => event.ambiguityCondition === condition); const scored = conditionResponses.filter(event => typeof event.correct === "boolean"); return [condition, { trialCount: conditionTrials.length, responseCount: conditionResponses.length, correctCount: scored.filter(event => event.correct).length, accuracyRate: scored.length ? Math.round(scored.filter(event => event.correct).length / scored.length * 1000) / 1000 : null }]; })) : null;
      const informationQualitySummary = roomNumber === 12 ? Object.fromEntries(["high", "medium", "insufficient"].map(quality => {
        const qualityResponses = responses.filter(event => event.informationQuality === quality);
        const qualityConfidence = confidenceEvents.filter(event => event.informationQuality === quality);
        const scored = qualityResponses.filter(event => typeof event.correct === "boolean");
        return [quality, {
          trialCount: startedTrials.filter(event => event.informationQuality === quality).length,
          responseCount: qualityResponses.length,
          confidenceRatingCount: qualityConfidence.length,
          meanConfidenceRating: qualityConfidence.length ? Math.round(qualityConfidence.reduce((sum, event) => sum + event.confidenceRating, 0) / qualityConfidence.length * 100) / 100 : null,
          correctCount: scored.filter(event => event.correct).length,
          accuracyRate: scored.length ? Math.round(scored.filter(event => event.correct).length / scored.length * 1000) / 1000 : null
        }];
      })) : null;
      assessmentRoomSummary[roomId] = {
        title: entry?.roomName ?? null,
        assessmentSeed: entry?.assessmentSeed ?? null,
        dataSufficiency,
        startedTrialCount: new Set(startedTrials.map(event => event.trialIndex).filter(isValidLatency)).size,
        ambiguityIntegrationSummary,
        repeatedCheckingSummary,
        socialCueInterpretationSummary,
        informationQualitySummary,
        responseLatencySummary,
        responseInhibitionSummary,
        neutralRoutePreferenceSummary,
        delayChoiceSummary,
        responsePatternSummary,
        cognitiveFlexibilitySummary,
        dividedAttentionSummary,
        integratedConsistencySummary,
        sameSessionChoiceConsistencySummary,
        confidenceRatingCount: confidenceEvents.length,
        flankerConditionSummary: roomNumber === 11 ? Object.fromEntries(["congruent", "incongruent", "neutral"].map(condition => {
          const conditionResponses = responses.filter(event => event.distractorCondition === condition);
          const conditionLatencies = conditionResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
          return [condition, {
            trialCount: startedTrials.filter(event => event.distractorCondition === condition).length,
            responseCount: conditionResponses.length,
            correctCount: conditionResponses.filter(event => event.correct === true).length,
            meanResponseLatencyMs: conditionLatencies.length
              ? Math.round(conditionLatencies.reduce((sum, value) => sum + value, 0) / conditionLatencies.length)
              : null
          }];
        })) : null,
        repeatedItemCount: roomNumber === 10 ? repeatedConsistencyPairs.length : 0,
        matchedPairAgreementCount: roomNumber === 10 ? consistentRepeatedPairs : 0,
        matchedPairAgreementRate: roomNumber === 10 && repeatedConsistencyPairs.length
          ? Math.round(consistentRepeatedPairs / repeatedConsistencyPairs.length * 1000) / 1000
          : null,
        stimulusClassCounts: {
          target: startedTrials.filter(event => event.stimulusClass === "target").length,
          nonTarget: startedTrials.filter(event => event.stimulusClass === "non_target").length
        },
        primaryResponseCount: responses.filter(event => ["DIVIDED_ATTENTION_PRIMARY", "DIVIDED_ATTENTION_PRIMARY_BASELINE"].includes(event.taskType)).length,
        secondaryResponseCount: responses.filter(event => event.taskType === "DIVIDED_ATTENTION_SECONDARY").length,
        investigationArea: entry?.investigationArea ?? null,
        taskTypes: [...new Set(outcomes.map(event => event.taskType).filter(Boolean))],
        taskVersion: entry?.taskVersion ?? null,
        trialOutcomes: outcomes.length,
        responseCount: responses.length,
        withheldResponses: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true).length,
        omittedResponses: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && (event.responseType !== "correct_withholding" || event.correct !== true)).length,
        noResponseEventCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
        omittedGoResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
        unscoredTimeoutCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout" && event.correct == null).length,
        recheckCount: roomEvents.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
        prematureResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE" || event.type === "ASSESSMENT_PREMATURE_SECONDARY_RESPONSE").length,
        meanStimulusDelayMs: (() => {
          const delays = roomEvents.filter(event => event.type === "ASSESSMENT_STIMULUS_PRESENTED" && isValidLatency(event.stimulusDelayMs)).map(event => Number(event.stimulusDelayMs));
          return delays.length ? Math.round(delays.reduce((sum, value) => sum + value, 0) / delays.length) : null;
        })(),
        correctResponses: outcomes.filter(event => event.correct === true).length,
        incorrectResponses: outcomes.filter(event => event.correct === false).length,
        unscoredResponses: outcomes.filter(event => event.correct === null || event.correct === undefined).length,
        meanResponseLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
        optionCounts,
        completionStatus: completed ? "completed" : roomEvents.length ? "incomplete" : "not_observed"
      };
    }

    const allAssessmentOutcomes = events.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
    const scoredAssessmentOutcomes = allAssessmentOutcomes.filter(event => typeof event.correct === "boolean");
    const allAssessmentLatencies = allAssessmentOutcomes
      .filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined)
      .map(event => Number(event.responseLatencyMs))
      .filter(isValidLatency);
    const crossRoomSummary = {
      completedRoomCount: completedRooms.length,
      expectedRoomCount: 20,
      roomsWithSufficientDataCount: Object.values(assessmentRoomSummary).filter(room => room.dataSufficiency?.status === "sufficient_for_descriptive_review").length,
      trialOutcomeCount: allAssessmentOutcomes.length,
      scoredOutcomeCount: scoredAssessmentOutcomes.length,
      correctResponses: scoredAssessmentOutcomes.filter(event => event.correct).length,
      incorrectResponses: scoredAssessmentOutcomes.filter(event => event.correct === false).length,
      unscoredOutcomes: allAssessmentOutcomes.filter(event => event.correct === null || event.correct === undefined).length,
      withheldResponses: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true).length,
      omittedResponses: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && (event.responseType !== "correct_withholding" || event.correct !== true)).length,
      noResponseEventCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
      omittedGoResponseCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
      unscoredTimeoutCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout" && event.correct == null).length,
      accuracyScopeNote: "Descriptive aggregate across heterogeneous tasks only; includes correctly withheld no-go responses and must not be interpreted as a standardized or clinical accuracy score.",
      recheckCount: events.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
      prematureResponseCount: events.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE" || event.type === "ASSESSMENT_PREMATURE_SECONDARY_RESPONSE").length,
      accuracyPercent: scoredAssessmentOutcomes.length
        ? Math.round(scoredAssessmentOutcomes.filter(event => event.correct).length / scoredAssessmentOutcomes.length * 1000) / 10
        : null,
      meanResponseLatencyMs: allAssessmentLatencies.length
        ? Math.round(allAssessmentLatencies.reduce((sum, value) => sum + value, 0) / allAssessmentLatencies.length)
        : null,
      taskTypes: [...new Set(allAssessmentOutcomes.map(event => event.taskType).filter(Boolean))]
    };

    const reviewFocus = {
      1: ["Response selection and inhibition", "انتخاب و بازداری پاسخ",
        "Compare responses on no-target trials (commission errors) and premature responses with developmental history and a validated inhibition task.",
        "پاسخ در نوبت‌های بدون هدف (خطای اقدام) و پاسخ‌های زودهنگام را با شرح‌حال رشدی و یک آزمون معتبر بازداری مقایسه کنید."],
      2: ["Selective attention", "توجه انتخابی",
        "Compare error types (target versus distractor choices) with distractibility reported in daily settings.",
        "انواع خطا (انتخاب هدف در برابر انتخاب محرک مزاحم) را با حواس‌پرتی گزارش‌شده در موقعیت‌های روزمره مقایسه کنید."],
      3: ["Working memory", "حافظه کاری",
        "Review the sequence length reached and order errors, and compare with memory complaints and a validated working-memory measure.",
        "بازه توالی حفظ‌شده و خطاهای ترتیب را بررسی کنید و با شکایت‌های حافظه و یک آزمون معتبر حافظه کاری مقایسه کنید."],
      4: ["Route cost comparison", "مقایسه هزینه مسیر",
        "Review choices among three hypothetical routes with different numeric costs. This task does not observe navigation, spatial planning, or real-world route behavior.",
        "انتخاب میان سه مسیر فرضی با هزینه عددی متفاوت را بررسی کنید. این تکلیف ناوبری، برنامه‌ریزی فضایی یا رفتار واقعی در مسیر را مشاهده نمی‌کند."],
      5: ["Repeated information checking", "بازبینی مکرر اطلاعات",
        "Review the number of rechecks before each response and clarify in interview whether checking is frequent, distressing, or time-consuming.",
        "تعداد بازبینی‌های پیش از هر پاسخ را ببینید و در مصاحبه روشن کنید که آیا بازبینی مکرر، آزاردهنده یا وقت‌گیر است."],
      6: ["Ambiguous cue integration", "یکپارچه‌سازی نشانه‌های مبهم",
        "Review responses separately for agreeing, conflicting, and insufficient neutral cue pairs. This is not a clinical uncertainty-tolerance measure.",
        "پاسخ‌ها را در وضعیت نشانه‌های همسان، متناقض و ناکافی جداگانه بررسی کنید؛ این شاخص سنجش بالینی تحمل عدم‌قطعیت نیست."],
      7: ["Social cue interpretation", "تفسیر نشانه‌های اجتماعی",
        "These responses are unscored preferences; discuss with the participant how each scenario was interpreted.",
        "این پاسخ‌ها ترجیحی و بدون نمره‌اند؛ درباره نحوه تفسیر هر سناریو با شرکت‌کننده گفت‌وگو کنید."],
      8: ["Self-reported context", "زمینه خوداظهاری",
        "These items are self-report; keep them separate from observed performance and review with clinical history.",
        "این موارد خوداظهاری‌اند؛ آن‌ها را از عملکرد مشاهده‌شده جدا نگه دارید و با تاریخچه بالینی بررسی کنید."],
      9: ["Sustained attention", "توجه پایدار",
        "Compare errors across time-on-task (early versus late trials); this is a within-session trend, not a measure of a disorder.",
        "خطاها را در طول زمان تکلیف (نوبت‌های آغازین در برابر پایانی) و هشدارهای نادرست را با ثبات توجه گزارش‌شده مقایسه کنید."],
      10: ["Same-session choice consistency", "سازگاری انتخاب درون‌جلسه‌ای",
        "Review agreement across repeated hypothetical preference scenarios. Agreement or disagreement is descriptive only and is not test-retest reliability or a clinical trait.",
        "توافق پاسخ‌ها در سناریوهای ترجیحی فرضیِ تکرارشده را بررسی کنید. توافق یا تفاوت صرفاً توصیفی است و پایایی آزمون-بازآزمون یا ویژگی بالینی محسوب نمی‌شود."],
      11: ["Distractor resistance", "مقاومت به محرک مزاحم",
        "Compare accuracy and latency across congruent, incongruent, and neutral distractor trials.",
        "دقت و زمان پاسخ را در نوبت‌های با محرک مزاحم همخوان، ناهمخوان و خنثی مقایسه کنید."],
      12: ["Tolerance of uncertainty", "تحمل عدم‌قطعیت",
        "Review 'unknown' choices and confidence ratings on insufficient-information trials.",
        "انتخاب‌های «نامشخص» و درجه اطمینان را در نوبت‌های با اطلاعات ناکافی بررسی کنید."],
      13: ["Rule-reversal adaptation", "سازگاری با تغییر قاعده",
        "Review responses before and after the one-time target mapping reversal. This is not a repetitive-checking or compulsivity measure.",
        "پاسخ‌ها را پیش و پس از تغییر یک‌باره قاعده هدف بررسی کنید؛ این تکلیف سنجش بازبینی تکراری یا وسواس نیست."],
      14: ["Response latency", "زمان پاسخ",
        "Note premature responses and the latency spread; they may reflect device or input timing as well as the task.",
        "پاسخ‌های زودهنگام و پراکندگی زمان پاسخ را یادآور شوید؛ این‌ها ممکن است تأخیر دستگاه یا روش ورود باشد."],
      15: ["Motor response inhibition", "بازداری پاسخ حرکتی",
        "Compare go omissions and no-go commission errors; any interpretation needs an independent, validated measure.",
        "حذف‌های نوبت‌های برو و خطاهای اقدام در نوبت‌های بدون هدف را مقایسه کنید؛ هر تفسیر نیازمند یک ابزار مستقل و معتبر است."],
      16: ["Neutral route choice", "انتخاب مسیر خنثی",
        "These unscored choices show which route features the person preferred; they are not a measure of avoidance or fear.",
        "این انتخاب‌ها ترجیحی و بدون نمره‌اند؛ نشان می‌دهد کدام ویژگی مسیر ترجیح داده شده و این اندازهٔ اجتناب یا ترس نیست."],
      17: ["Delay and reward choice", "انتخاب تأخیر و پاداش",
        "These are hypothetical choices; they say nothing about real-world behavior, a disorder, or a clinical probability.",
        "این انتخاب‌ها فرضی‌اند؛ هیچ چیزی دربارهٔ رفتار واقعی، اختلال یا احتمال بالینی دربارهٔ آنها نتیجه نمی‌شود."],
      18: ["Divided attention", "توجه تقسیم‌شده",
        "Compare accuracy and latency in single-task and dual-task phases; consider practice and fatigue.",
        "دقت و زمان پاسخ را در تکلیف تنها و هم‌زمان مقایسه کنید؛ تمرین و خستگی را در نظر بگیرید."],
      19: ["Cognitive flexibility", "انعطاف‌پذیری شناختی",
        "Compare accuracy and switch cost on repeat-rule versus switch-rule trials, with care for small sample size.",
        "دقت و هزینه تغییر را در نوبت‌های تکرار قاعده و تغییر قاعده مقایسه کنید؛ با توجه به حجم کوچک نمونه، محتاط باشید."],
      20: ["Integrated same-session consistency check", "بررسی سازگاری درون‌جلسه‌ای",
        "Review response agreement across matched repeated anchors and the amount of missing data.",
        "توافق پاسخ‌ها در نشانه‌های تکراری جفت‌شده و داده‌های ناقص را بررسی کنید."]
    };

    const buildReviewGuide = (language) => {
      const fa = language === "fa";
      const roomsGuide = expectedRooms.map((roomId, index) => {
        const focus = reviewFocus[index + 1];
        const room = assessmentRoomSummary[roomId];
        const focusLabel = fa ? focus[1] : focus[0];
        const followUpQuestion = fa ? focus[3] : focus[2];
        if (!room || room.completionStatus === "not_observed") {
          return { roomId, focus: focusLabel, status: "not_observed", observations: [], followUpQuestion };
        }
        const observations = [];
        if (room.trialOutcomes) {
          observations.push(fa
            ? `در ${room.trialOutcomes} نوبت: ${room.correctResponses} پاسخ درست، ${room.incorrectResponses} پاسخ نادرست، ${room.unscoredResponses} بدون نمره.`
            : `Across ${room.trialOutcomes} trials: ${room.correctResponses} correct, ${room.incorrectResponses} incorrect, ${room.unscoredResponses} unscored.`);
        }
        if (room.withheldResponses) observations.push(fa ? `خودداری از پاسخ در نوبت‌های بدون هدف: ${room.withheldResponses}` : `Withheld responses on no-target trials: ${room.withheldResponses}`);
        if (room.omittedResponses) observations.push(fa ? `پاسخ ثبت‌نشده (حذف یا پایان زمان): ${room.omittedResponses}` : `No response recorded (omission or timeout): ${room.omittedResponses}`);
        if (room.recheckCount) observations.push(fa ? `تعداد بازبینی اطلاعات: ${room.recheckCount}` : `Information rechecks: ${room.recheckCount}`);
        if (room.prematureResponseCount) observations.push(fa ? `پاسخ‌های زودهنگام: ${room.prematureResponseCount}` : `Premature responses: ${room.prematureResponseCount}`);
        if (room.meanResponseLatencyMs !== null) observations.push(fa ? `میانگین زمان پاسخ: ${room.meanResponseLatencyMs} میلی‌ثانیه` : `Mean response latency: ${room.meanResponseLatencyMs} ms`);
        const sufficiency = room.dataSufficiency;
        if (sufficiency?.status === "sufficient_for_descriptive_review") {
          observations.push(fa
            ? `کفایت داده: همه ${sufficiency.plannedTrialCount} نوبت برنامه‌ریزی‌شده آغاز و ${sufficiency.recordedOutcomeCount} پیامد ثبت شده است. این فقط بررسی کامل‌بودن داده است.`
            : `Data completeness: all ${sufficiency.plannedTrialCount} planned trials started and ${sufficiency.recordedOutcomeCount} outcomes recorded. This is a completeness check only.`);
        } else if (sufficiency && sufficiency.status !== "not_observed" && sufficiency.status !== "unknown_planned_trials") {
          observations.push(fa
            ? `کفایت داده ناقص: ${sufficiency.startedTrialCount} از ${sufficiency.plannedTrialCount} نوبت آغاز شده و ${sufficiency.recordedOutcomeCount} از ${sufficiency.expectedOutcomeCount} پیامد ثبت شده است.`
            : `Incomplete data: ${sufficiency.startedTrialCount} of ${sufficiency.plannedTrialCount} trials started and ${sufficiency.recordedOutcomeCount} of ${sufficiency.expectedOutcomeCount} outcomes recorded.`);
        } else if (sufficiency?.status === "unknown_planned_trials") {
          observations.push(fa
            ? "کفایت داده: تعداد نوبت‌های برنامه‌ریزی‌شده در رویدادها ثبت نشده است."
            : "Data completeness: the number of planned trials is not recorded in the events.");
        }
        observations.push(fa
          ? `وضعیت تکمیل: ${room.completionStatus === "completed" ? "تکمیل‌شده" : "ناتمام"}`
          : `Completion status: ${room.completionStatus}`);
        return { roomId, focus: focusLabel, status: room.completionStatus, observations, followUpQuestion };
      });
      return {
        status: "clinician_review_prompts_only",
        notice: fa
          ? "این بخش پرسش‌هایی برای پیگیری بالینی پیشنهاد می‌کند. هیچ موردی یافته، تشخیص یا احتمال اختلال نیست و باید با مصاحبه، تاریخچه و ابزارهای معتبر بررسی شود."
          : "This section lists prompts for clinical follow-up. No item is a finding, a diagnosis, or a disorder probability. Verify each item with interview, history, and validated instruments.",
        generalPrompts: fa
          ? [
            "پیش از تفسیر هر نتیجه، وضعیت تکمیل و اتاق‌های ثبت‌نشده را بررسی کنید.",
            "دستگاه، روش ورود پاسخ، زبان، خستگی، خواب و وقفه‌ها را به‌عنوان عوامل مداخله‌گر احتمالی در نظر بگیرید.",
            "هر مشاهده را با شرح‌حال و دست‌کم یک ابزار معتبر مستقل مقایسه کنید.",
            "از خروجی این تکالیف به‌تنهایی برای تشخیص، غربالگری یا رد اختلال استفاده نکنید."
          ]
          : [
            "Confirm completion status and missing rooms before interpreting any task result.",
            "Consider device, input method, language, fatigue, sleep, and interruptions as possible confounders.",
            "Compare each observation with history and at least one independently validated measure before any clinical conclusion.",
            "Do not use task outputs alone to diagnose, screen for, or rule out a disorder."
          ],
        rooms: roomsGuide
      };
    };

    const specialistReportEn = {
      schemaVersion: 2,
      language: "en",
      title: "YOL Specialist Assessment Report",
      purpose: "Structured description of observed task behavior for clinician review. It does not diagnose, screen, guide, or predict treatment.",
      validationStatus: "not_clinically_validated_prototype",
      normStatus: "no_norms_available",
      interpretationBoundary: "This report is not a diagnosis, does not estimate disorder probability, and must not be used as a standalone diagnostic or screening tool. Task-level patterns require clinical context and validated assessment tools. Nothing here recommends, supports, or predicts treatment.",
      session: {
        playerCode: sessionData?.playerCode ?? null,
        sessionId: sessionData?.sessionId ?? null,
        sessionStart: sessionData?.sessionStart ?? null,
        eventCount: events.length,
        completedRoomCount: completedRooms.length,
        expectedRoomCount: 20
      },
      roomSequence: path,
      crossRoomSummary,
      completedRooms,
      missingRooms,
      dataQuality,
      contextAndConfounders: {
        collectionStatus: "not_systematically_collected",
        collected: [
          "device (desktop_device or touch_device)",
          "session date (ISO timestamp)",
          "browser language",
          "display size in pixels",
          "input methods available",
          "page-hidden interruptions and their durations"
        ],
        notCollected: [
          "input-method reaction times",
          "interruptions before tracking started",
          "environmental noise levels",
          "participant-reported fatigue, sleep, or stress"
        ],
        notAssessed: [
          "input-method latency",
          "audio conditions",
          "task-language comprehension and accessibility needs",
          "fatigue, sleep, and prior task familiarity"
        ]
      },
      roomObservations: expectedRooms.map(roomId => ({
        roomId,
        observed: Boolean(rooms[roomId]),
        completed: completedRooms.includes(roomId),
        eventCount: rooms[roomId]?.events ?? 0,
        interactions: rooms[roomId]?.interactions ?? 0,
        decisions: rooms[roomId]?.decisions ?? 0,
        inspections: rooms[roomId]?.inspections ?? 0,
        failures: rooms[roomId]?.failures ?? 0,
        durationMs: rooms[roomId]?.durationMs ?? null,
        assessment: assessmentRoomSummary[roomId] ?? null
      })),
      assessmentRooms: assessmentRoomSummary,
      specialistReviewGuide: buildReviewGuide("en"),
      observedBehavior: "Rooms 01–20 use a shared assessment runtime with task-specific prototype activities. The recorded task labels identify the activity presented; they do not establish validated measurement of the named cognitive or psychological constructs. Counts, accuracy and latency are descriptive observations only, and the prototypes are not clinically validated instruments.",
      scopeLimitations: [
        "All 20 rooms now follow an assessment-only route; the shared runtime is an engineering prototype, not a standardized clinical battery.",
        "Task labels describe the activity presented and do not establish measurement of a disorder or clinical construct.",
        "No room output is a diagnosis, a screening result, a treatment recommendation, or a validated disorder probability; professional review and independently validated instruments are required."
      ]
    };

    const specialistReportFa = {
      schemaVersion: 2,
      language: "fa-IR",
      title: "گزارش توصیفی ارزیابی YOL",
      scope: "ثبت و خلاصه‌سازی توصیفی عملکرد در ۲۰ اتاق ارزیابی؛ بدون تشخیص، بدون توصیهٔ درمانی و بدون پیش‌بینی درمان.",
      validationStatus: "not_clinically_validated_prototype",
      normStatus: "no_norms_available",
      interpretationBoundary: "این گزارش ابزار تشخیص مستقل یا ابزار غربالگری نیست و هیچ توصیهٔ درمانی یا پیش‌بینی درمان را ارائه نمی‌دهد. شاخص‌ها فقط توصیف عملکرد در تکالیف نمونه هستند و باید در کنار اطلاعات بالینی و ابزارهای معتبر بررسی شوند.",
      session: {
        playerCode: sessionData?.playerCode ?? null,
        sessionId: sessionData?.sessionId ?? null,
        eventCount: events.length,
        completedRoomCount: completedRooms.length,
        expectedRoomCount: 20
      },
      completedRooms,
      missingRooms,
      crossRoomSummary,
      assessmentRooms: assessmentRoomSummary,
      specialistReviewGuide: buildReviewGuide("fa"),
      dataQuality,
      contextAndConfounders: {
        collectionStatus: "not_systematically_collected",
        collected: [
          "دستگاه (desktop_device یا touch_device)",
          "تاریخ جلسه (زمان ISO)",
          "زبان مرورگر",
          "اندازهٔ صفحه‌نمایش به پیکسل",
          "روش‌های ورود موجود",
          "وقفه‌های ماندن صفحه و مدت آن‌ها"
        ],
        notCollected: [
          "زمان پاسخ به روش ورود",
          "وقفه‌هایی که قبل از شروع ردیابی رخ داده‌اند",
          "سطح نویز محیطی",
          "خستگی، خواب یا استرس گزارش‌شده توسط بازیکن"
        ],
        notAssessed: [
          "تأخیر ناشی از روش ورود پاسخ",
          "شرایط صدا",
          "سطح نویز محیطی",
          "درک زبان تکلیف و نیازهای دسترس‌پذیری",
          "خستگی، خواب و آشنایی قبلی با تکلیف"
        ],
        interpretationNote: "این عوامل در این جلسه اندازه‌گیری نشده‌اند و نباید نبود آن‌ها فرض شود؛ دستگاه، تاریخ جلسه و وقفه‌های ماندن صفحه جداگانه در این بخش توصیف می‌شوند و صرفاً زمینه‌اند. این مقادیر هیچ تفسیر تشخیصی، غربالگری یا درمان‌محور ندارند."
      }
    };
  }

  static build(sessionData) {
    const events = Array.isArray(sessionData?.events) ? sessionData.events : [];
    const isValidLatency = (value) => value !== null && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= 0;
    const byType = {};
    const rooms = {};
    const path = [];
    const timeline = [];
    const roomEntries = {};
    const roomExits = {};
    const lookStats = {};
    const interactionStats = {};

    const inferRoomId = (event) => {
      if (event?.roomId) return event.roomId;
      const match = String(event?.type || "").match(/^ROOM_(\d{2})(?:_|$)/);
      return match ? `ROOM_${match[1]}` : null;
    };

    const ensureRoom = (roomId) => {
      if (!rooms[roomId]) {
        rooms[roomId] = {
          events: 0, completed: 0, interactions: 0, failures: 0,
          decisions: 0, inspections: 0, switches: 0,
          firstChoice: null, lastChoice: null, durationMs: null
        };
      }
      return rooms[roomId];
    };

    const ensureLook = (roomId, objectId) => {
      const key = `${roomId || "UNKNOWN"}::${objectId || "UNKNOWN"}`;
      if (!lookStats[key]) {
        lookStats[key] = { roomId, objectId, looks: 0, totalLookMs: 0, maxLookMs: 0, lastLookMs: null };
      }
      return lookStats[key];
    };

    for (const event of events) {
      const type = event?.type || "UNKNOWN";
      byType[type] = (byType[type] || 0) + 1;
      const roomId = inferRoomId(event);

      if (roomId) {
        const room = ensureRoom(roomId);
        room.events++;
        if (type === "ROOM_ENTER") {
          if (!Number.isFinite(roomEntries[roomId])) roomEntries[roomId] = event.elapsedMs ?? null;
          if (!path.includes(roomId)) path.push(roomId);
        }
        if (type === "ROOM_COMPLETED") {
          room.completed++;
          roomExits[roomId] = event.elapsedMs ?? null;
        }
        if (type === "OBJECT_INTERACTION") {
          room.interactions++;
          const key = `${roomId}::${event.objectId || "UNKNOWN"}`;
          if (!interactionStats[key]) interactionStats[key] = { roomId, objectId: event.objectId || null, attempts: 0 };
          interactionStats[key].attempts += 1;
        }
        if (type === "FAILURE") room.failures++;
        if (type.includes("CHOICE") || type.includes("EXIT_CHECKED") || type === "ASSESSMENT_RESPONSE") {
          room.decisions++;
          room.lastChoice = event.selectedOption ?? event.choice ?? event.path ?? event.firstChoice ?? event.lastChoice ?? room.lastChoice;
          if (room.firstChoice === null) room.firstChoice = event.selectedOption ?? event.firstChoice ?? event.path ?? event.choice ?? null;
        }
        if (type.includes("INSPECTED") || type.includes("CHECKED") || type === "ASSESSMENT_INFORMATION_RECHECK") room.inspections++;
        room.switches += Number(event.choiceSwitches || 0) + Number(event.switchCount || 0);
      }

      if (type === "OBJECT_LOOK_END") {
        const stat = ensureLook(roomId, event.objectId);
        const duration = Number(event.durationMs) || 0;
        stat.looks++;
        stat.totalLookMs += duration;
        stat.maxLookMs = Math.max(stat.maxLookMs, duration);
        stat.lastLookMs = duration;
      }

      if (timeline.length < 500) {
        timeline.push({
          index: event.eventIndex ?? timeline.length,
          type, roomId,
          elapsedMs: Number.isFinite(event.elapsedMs) ? event.elapsedMs : null,
          timestamp: event.timestamp ?? null,
          objectId: event.objectId ?? null,
          choice: event.selectedOption ?? event.choice ?? event.path ?? null,
          taskType: event.taskType ?? null,
          correct: typeof event.correct === "boolean" ? event.correct : null,
          responseLatencyMs: event.responseLatencyMs ?? null,
          durationMs: event.durationMs ?? null,
          attempt: event.attempt ?? null
        });
      }
    }

    for (const roomId of Object.keys(rooms)) {
      const start = roomEntries[roomId];
      const end = roomExits[roomId];
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start) rooms[roomId].durationMs = end - start;
    }

    const lookSummary = Object.values(lookStats).map(stat => ({
      ...stat,
      averageLookMs: stat.looks ? Math.round(stat.totalLookMs / stat.looks) : 0
    }));
    const repeatedInteractions = Object.values(interactionStats).filter(stat => stat.attempts > 1).sort((a,b) => b.attempts - a.attempts);
    const decisionEvents = events.filter(event =>
      String(event?.type || "").includes("CHOICE") || String(event?.type || "").includes("EXIT_CHECKED") || event?.type === "ASSESSMENT_RESPONSE"
    );
    const roomDurations = Object.fromEntries(Object.entries(rooms).map(([id, room]) => [id, room.durationMs]));
    const completedRooms = Object.entries(rooms).filter(([, room]) => room.completed > 0).map(([id]) => id);
    const lastEvent = events[events.length - 1];
    const firstDecision = decisionEvents[0];
    const expectedRooms = Array.from({ length: 20 }, (_, index) => `ROOM_${String(index + 1).padStart(2, "0")}`);
    const observedRooms = expectedRooms.filter((roomId) => rooms[roomId]);
    const missingRooms = expectedRooms.filter((roomId) => !rooms[roomId]);
    const dataQuality = {
      expectedRooms,
      observedRooms,
      missingRooms,
      completeRoomCount: completedRooms.length,
      eventCount: events.length,
      hasDecisionLatency: events.some((event) => isValidLatency(event?.reactionTimeMs) || isValidLatency(event?.responseLatencyMs)),
      hasRoomDurations: observedRooms.filter((roomId) => Number.isFinite(rooms[roomId]?.durationMs)).length,
      note: missingRooms.length
        ? "این گزارش بر اساس اتاق‌ها و رویدادهای ثبت‌شده تهیه شده است؛ برای اتاق یا شاخص ثبت‌نشده، نتیجه‌ای استنباط نشده است."
        : "هر ۲۰ اتاق در گزارش ثبت شده‌اند؛ تکمیل هر اتاق و شاخص‌های مفقود جداگانه بررسی می‌شوند."
    };
    const assessmentRoomSummary = {};
    for (let roomNumber = 1; roomNumber <= 20; roomNumber += 1) {
      const roomId = `ROOM_${String(roomNumber).padStart(2, "0")}`;
      const roomEvents = events.filter(event => inferRoomId(event) === roomId);
      const responses = roomEvents.filter(event => event.type === "ASSESSMENT_RESPONSE");
      const outcomes = roomEvents.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
      const entry = roomEvents.find(event => event.type === "ROOM_ENTER");
      const completed = roomEvents.some(event => event.type === "ROOM_COMPLETED");
      const latencies = outcomes.filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined).map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
      const optionCounts = { A: 0, B: 0, C: 0, UNKNOWN: 0 };
      for (const response of responses) {
        const key = ["A", "B", "C", "UNKNOWN"][Number(response.selectedOption)];
        if (key) optionCounts[key] += 1;
      }
      const startedTrials = roomEvents.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED");
      const dataSufficiency = (() => {
        const plannedTrialCount = startedTrials.map(event => Number(event.trialCount)).find(Number.isFinite) ?? null;
        const observedStartedTrialCount = new Set(startedTrials.map(event => event.trialIndex).filter(isValidLatency)).size;
        let expectedOutcomeCount = null;
        if (Number.isFinite(plannedTrialCount)) {
          if (roomNumber === 3) expectedOutcomeCount = plannedTrialCount * (plannedTrialCount + 3) / 2;
          else if (roomNumber === 18) {
            expectedOutcomeCount = startedTrials.reduce((sum, event) => sum + (event.dividedAttentionPhase === "dual" ? 2 : 1), 0);
          } else expectedOutcomeCount = plannedTrialCount;
        }
        const recordedOutcomeCount = outcomes.length;
        const missingOutcomeCount = expectedOutcomeCount === null ? null : Math.max(0, expectedOutcomeCount - recordedOutcomeCount);
        let status = "not_observed";
        if (roomEvents.length) {
          if (plannedTrialCount === null || expectedOutcomeCount === null) status = "unknown_planned_trials";
          else if (observedStartedTrialCount < plannedTrialCount) status = "incomplete_trials";
          else if (missingOutcomeCount > 0) status = "partial_outcomes";
          else if (!completed) status = "all_trials_recorded_not_completed";
          else status = "sufficient_for_descriptive_review";
        }
        return {
          status,
          plannedTrialCount,
          startedTrialCount: observedStartedTrialCount,
          expectedOutcomeCount,
          recordedOutcomeCount,
          missingOutcomeCount,
          note: "Completeness check only: planned trials compared with recorded outcomes. It does not show task validity, reliability, or clinical usability."
        };
      })();
      const consistencyGroups = new Map();
      for (const response of responses.filter(event => event.itemId)) {
        const group = consistencyGroups.get(response.itemId) || [];
        group.push(response);
        consistencyGroups.set(response.itemId, group);
      }
      const repeatedConsistencyPairs = [...consistencyGroups.values()].filter(group => group.length >= 2);
      const consistentRepeatedPairs = repeatedConsistencyPairs.filter(group => group[0].selectedOption === group[1].selectedOption).length;
      const confidenceEvents = roomEvents.filter(event => event.type === "ASSESSMENT_CONFIDENCE_RATING");
      const room13Responses = responses.filter(event => event.contingencyPhase);
      const changedRuleResponses = room13Responses.filter(event => event.contingencyPhase === "changed").sort((a, b) => a.trialIndex - b.trialIndex);
      const cognitiveFlexibilitySummary = roomNumber === 19 ? (() => {
        const ruleResponses = responses.filter(event => event.ruleTransitionType);
        const groups = Object.fromEntries(["repeat", "switch"].map(kind => {
          const subset = ruleResponses.filter(event => event.ruleTransitionType === kind);
          const validLatencies = subset.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
          return [kind, {
            trialCount: startedTrials.filter(event => event.ruleTransitionType === kind).length,
            responseCount: subset.length,
            correctCount: subset.filter(event => event.correct === true).length,
            accuracyRate: subset.length ? Math.round(subset.filter(event => event.correct === true).length / subset.length * 1000) / 1000 : null,
            meanResponseLatencyMs: validLatencies.length ? Math.round(validLatencies.reduce((sum, value) => sum + value, 0) / validLatencies.length) : null,
            perseverativeErrorCount: subset.filter(event => event.perseverativeResponse === true).length
          }];
        }));
        const repeatMean = groups.repeat.meanResponseLatencyMs;
        const switchMean = groups.switch.meanResponseLatencyMs;
        return {
          ruleChangeSignalCount: roomEvents.filter(event => event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length,
          ruleCounts: { matchCue: startedTrials.filter(event => event.rule === "MATCH_CUE").length, reversedMatch: startedTrials.filter(event => event.rule === "REVERSED_MATCH").length },
          repeat: groups.repeat, switch: groups.switch,
          switchLatencyCostMs: repeatMean !== null && switchMean !== null ? switchMean - repeatMean : null,
          switchAccuracyDifference: groups.repeat.accuracyRate !== null && groups.switch.accuracyRate !== null ? Math.round((groups.repeat.accuracyRate - groups.switch.accuracyRate) * 1000) / 1000 : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Repeated and switched rule trials are summarized descriptively. This short prototype is not a validated cognitive-flexibility measure and has no clinical threshold."
        };
      })() : null;
      const dividedAttentionSummary = roomNumber === 18 ? (() => {
        const phases = ["primary_only", "secondary_only", "dual"];
        const phaseStats = Object.fromEntries(phases.map(phase => {
          const phaseResponses = responses.filter(event => event.dividedAttentionPhase === phase);
          const primary = phaseResponses.filter(event => ["DIVIDED_ATTENTION_PRIMARY", "DIVIDED_ATTENTION_PRIMARY_BASELINE"].includes(event.taskType));
          const secondary = phaseResponses.filter(event => event.taskType === "DIVIDED_ATTENTION_SECONDARY");
          const rate = list => list.length ? Math.round(list.filter(event => event.correct === true).length / list.length * 1000) / 1000 : null;
          const mean = list => { const values = list.map(event => Number(event.responseLatencyMs)).filter(isValidLatency); return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null; };
          return [phase, { trialCount: startedTrials.filter(event => event.dividedAttentionPhase === phase).length, primaryResponseCount: primary.length, secondaryResponseCount: secondary.length, primaryAccuracyRate: rate(primary), secondaryAccuracyRate: rate(secondary), primaryMeanLatencyMs: mean(primary), secondaryMeanLatencyMs: mean(secondary) }];
        }));
        const primaryBase = phaseStats.primary_only.primaryAccuracyRate;
        const primaryDual = phaseStats.dual.primaryAccuracyRate;
        const secondaryBase = phaseStats.secondary_only.secondaryAccuracyRate;
        const secondaryDual = phaseStats.dual.secondaryAccuracyRate;
        return {
          phases: phaseStats,
          primaryAccuracyCost: primaryBase !== null && primaryDual !== null ? Math.round((primaryBase - primaryDual) * 1000) / 1000 : null,
          secondaryAccuracyCost: secondaryBase !== null && secondaryDual !== null ? Math.round((secondaryBase - secondaryDual) * 1000) / 1000 : null,
          primaryLatencyCostMs: phaseStats.primary_only.primaryMeanLatencyMs !== null && phaseStats.dual.primaryMeanLatencyMs !== null ? phaseStats.dual.primaryMeanLatencyMs - phaseStats.primary_only.primaryMeanLatencyMs : null,
          secondaryLatencyCostMs: phaseStats.secondary_only.secondaryMeanLatencyMs !== null && phaseStats.dual.secondaryMeanLatencyMs !== null ? phaseStats.dual.secondaryMeanLatencyMs - phaseStats.secondary_only.secondaryMeanLatencyMs : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Six trials per condition are a small prototype sample and do not establish a validated dual-task cost or clinical threshold."
        };
      })() : null;
      const sameSessionChoiceConsistencySummary = roomNumber === 10 ? (() => { const choices = responses.filter(event => event.responseType === "preference_choice"); const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(isValidLatency); const perItem = [...consistencyGroups.entries()].map(([itemId, group]) => ({ itemId, scenarioText: group[0]?.scenarioText ?? null, choiceOptions: group[0]?.choiceOptions ?? [], selections: group.map(event => ({ repetitionIndex: event.repetitionIndex ?? null, selectedPreference: event.selectedPreference ?? event.selectedOption, responseLatencyMs: event.responseLatencyMs ?? null })), sameSessionAgreement: group.length >= 2 ? group[0].selectedOption === group[1].selectedOption : null })); return { itemCount: repeatedConsistencyPairs.length, responseCount: choices.length, matchedPairAgreementCount: consistentRepeatedPairs, matchedPairAgreementRate: repeatedConsistencyPairs.length ? Math.round(consistentRepeatedPairs / repeatedConsistencyPairs.length * 1000) / 1000 : null, meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null, perItem, scoringStatus: "not_scored", interpretationStatus: "descriptive_prototype_only", interpretationNote: "این شاخص فقط توافق یا تفاوت انتخاب‌های تکراری در یک جلسه را توصیف می‌کند. توافق درون‌جلسه‌ای، پایایی آزمون-بازآزمون یا ویژگی بالینی را اثبات نمی‌کند." }; })() : null;
      const integratedConsistencySummary = roomNumber === 20 ? (() => {
        const familyIds = ["attention_anchor", "rule_mapping_anchor", "distractor_anchor"];
        const families = Object.fromEntries(familyIds.map(familyId => {
          const familyResponses = responses.filter(event => event.integratedTaskFamily === familyId);
          const validLatencies = familyResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
          const anchors = new Map();
          for (const response of familyResponses) {
            const key = response.anchorItemId;
            const pair = anchors.get(key) || [];
            pair.push(response);
            anchors.set(key, pair);
          }
          const pairs = [...anchors.values()].filter(pair => pair.length >= 2);
          const agreementCount = pairs.filter(pair => pair[0].selectedOption === pair[1].selectedOption).length;
          return [familyId, {
            trialCount: startedTrials.filter(event => event.integratedTaskFamily === familyId).length,
            responseCount: familyResponses.length,
            correctCount: familyResponses.filter(event => event.correct === true).length,
            accuracyRate: familyResponses.length ? Math.round(familyResponses.filter(event => event.correct === true).length / familyResponses.length * 1000) / 1000 : null,
            meanResponseLatencyMs: validLatencies.length ? Math.round(validLatencies.reduce((sum, value) => sum + value, 0) / validLatencies.length) : null,
            matchedAnchorPairCount: pairs.length,
            matchedAnchorAgreementCount: agreementCount,
            matchedAnchorAgreementRate: pairs.length ? Math.round(agreementCount / pairs.length * 1000) / 1000 : null
          }];
        }));
        const allAnchors = new Map();
        for (const response of responses.filter(event => event.integratedTaskFamily)) {
          const key = `${response.integratedTaskFamily}:${response.anchorItemId}`;
          const pair = allAnchors.get(key) || [];
          pair.push(response);
          allAnchors.set(key, pair);
        }
        const pairs = [...allAnchors.values()].filter(pair => pair.length >= 2);
        const agreementCount = pairs.filter(pair => pair[0].selectedOption === pair[1].selectedOption).length;
        return {
          trialCount: startedTrials.filter(event => event.integratedTaskFamily).length,
          responseCount: responses.filter(event => event.integratedTaskFamily).length,
          families,
          matchedAnchorPairCount: pairs.length,
          matchedAnchorAgreementCount: agreementCount,
          matchedAnchorAgreementRate: pairs.length ? Math.round(agreementCount / pairs.length * 1000) / 1000 : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Same-session repeated-anchor agreement across simplified task families is an integrity observation only. A/B are presentation labels for repeated anchors, not independently developed alternate forms; this is not test-retest reliability, a validated psychometric coefficient, or a clinical threshold."
        };
      })() : null;
      const responsePatternSummary = roomNumber === 13 ? {
        baselineTrialCount: startedTrials.filter(event => event.contingencyPhase === "baseline").length,
        changedRuleTrialCount: startedTrials.filter(event => event.contingencyPhase === "changed").length,
        ruleChangeSignalCount: roomEvents.filter(event => event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length,
        baselineResponseCount: room13Responses.filter(event => event.contingencyPhase === "baseline").length,
        changedRuleResponseCount: changedRuleResponses.length,
        perseverativeErrorCount: changedRuleResponses.filter(event => event.perseverativeResponse === true).length,
        perseverativeErrorsFirstThreeTrials: changedRuleResponses.slice(0, 3).filter(event => event.perseverativeResponse === true).length,
        postChangeAccuracyRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.correct === true).length / changedRuleResponses.length * 1000) / 1000 : null,
        postChangeResponseSwitchRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.selectedOption !== 1).length / changedRuleResponses.length * 1000) / 1000 : null
      } : null;
      const neutralRoutePreferenceSummary = roomNumber === 16 ? (() => {
        const preferenceResponses = responses.filter(event => event.responseType === "preference_choice");
        const byScenario = new Map();
        for (const response of preferenceResponses) { const group = byScenario.get(response.scenarioId) || []; group.push(response); byScenario.set(response.scenarioId, group); }
        const matchedPairs = [...byScenario.values()].filter(group => group.length >= 2);
        const preferenceOf = event => Number.isInteger(event.selectedPreference) ? event.selectedPreference : event.selectedOption;
        const agreementCount = matchedPairs.filter(group => preferenceOf(group[0]) === preferenceOf(group[1])).length;
        const latencies = preferenceResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
        return {
          scenarioCount: new Set(startedTrials.map(event => event.scenarioId).filter(Boolean)).size,
          trialCount: startedTrials.length, responseCount: preferenceResponses.length,
          formACount: startedTrials.filter(event => event.formId === "FORM_A").length,
          formBCount: startedTrials.filter(event => event.formId === "FORM_B").length,
          optionCounts: { left: preferenceResponses.filter(event => preferenceOf(event) === 0).length, center: preferenceResponses.filter(event => preferenceOf(event) === 1).length, right: preferenceResponses.filter(event => preferenceOf(event) === 2).length },
          matchedScenarioPairCount: matchedPairs.length, matchedPairAgreementCount: agreementCount,
          matchedPairAgreementRate: matchedPairs.length ? Math.round(agreementCount / matchedPairs.length * 1000) / 1000 : null,
          meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
          preferenceOnly: true, scoringStatus: "not_scored",
          optionOrderNote: "Form B shows the same three options of each scenario in reverse screen order. Choice counts and matched-pair agreement use the meaning of the option (selectedPreference), not its screen position.",
          interpretationNote: "Choices describe preferences only under the displayed hypothetical scenarios. They do not measure fear, avoidance pathology, ability, or real-world behavior; no choice is correct or incorrect."
        };
      })() : null;
      const delayChoiceSummary = roomNumber === 17 ? (() => {
        const choices = responses.filter(event => event.responseType === "preference_choice");
        const optionCounts = { immediate: choices.filter(event => event.selectedOption === 0).length, shortDelay: choices.filter(event => event.selectedOption === 1).length, longDelay: choices.filter(event => event.selectedOption === 2).length };
        const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
        const conditions = new Set(startedTrials.map(event => event.conditionId).filter(Boolean));
        return {
          conditionCount: conditions.size, trialCount: startedTrials.length, responseCount: choices.length,
          optionCounts, missingResponseCount: Math.max(0, startedTrials.length - choices.length),
          meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
          hypotheticalOnly: true, scoringStatus: "not_scored",
          interpretationNote: "These are choices among hypothetical point amounts and delays only. They are not real rewards, a validated measure of impulsivity, a clinical indicator, or a basis for any diagnostic, screening, or treatment decision."
        };
      })() : null;
      const responseInhibitionSummary = roomNumber === 15 ? (() => {
        const goTrials = startedTrials.filter(event => event.responseInhibitionTrialType === "go");
        const noGoTrials = startedTrials.filter(event => event.responseInhibitionTrialType === "no_go");
        const goResponses = responses.filter(event => event.responseInhibitionTrialType === "go");
        const noGoResponses = responses.filter(event => event.responseInhibitionTrialType === "no_go");
        const goLatencies = goResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
        const mean = goLatencies.length ? goLatencies.reduce((sum, value) => sum + value, 0) / goLatencies.length : null;
        return {
          goTrialCount: goTrials.length, noGoTrialCount: noGoTrials.length,
          goHitCount: goResponses.filter(event => event.correct === true).length,
          goCommissionErrorCount: goResponses.filter(event => event.correct === false).length,
          goOmissionCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
          noGoCommissionErrorCount: noGoResponses.filter(event => event.correct === false).length,
          correctWithholdingCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.responseInhibitionTrialType === "no_go" && event.correct === true).length,
          goResponseLatencyMeanMs: mean === null ? null : Math.round(mean),
          goResponseLatencyStandardDeviationMs: mean === null ? null : Math.round(Math.sqrt(goLatencies.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / goLatencies.length)),
          noGoRate: startedTrials.length ? Math.round(noGoTrials.length / startedTrials.length * 1000) / 1000 : null,
          scheduleIntegrity: goTrials.length === 20 && noGoTrials.length === 10 ? "expected_2_to_1_go_no_go_mix" : "incomplete_or_unexpected_mix",
          interpretationNote: "Descriptive prototype counts only; trial count, response window and task parameters are not clinically validated."
        };
      })() : null;
      const responseLatencySummary = roomNumber === 14 ? (() => {
        const latencyResponses = responses.filter(event => ["simple", "choice"].includes(event.responseLatencyTrialType) && isValidLatency(event.responseLatencyMs));
        const valuesFor = type => latencyResponses.filter(event => event.responseLatencyTrialType === type).map(event => Number(event.responseLatencyMs)).sort((a, b) => a - b);
        const stats = values => {
          if (!values.length) return { count: 0, medianMs: null, meanMs: null, standardDeviationMs: null };
          const middle = Math.floor(values.length / 2);
          const medianMs = values.length % 2 ? values[middle] : Math.round((values[middle - 1] + values[middle]) / 2);
          const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
          return { count: values.length, medianMs, meanMs: Math.round(mean), standardDeviationMs: Math.round(Math.sqrt(values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length)) };
        };
        const presented = roomEvents.filter(event => event.type === "ASSESSMENT_STIMULUS_PRESENTED");
        const onsetLateness = presented.filter(event => isValidLatency(event.stimulusOnsetLatenessMs)).map(event => Number(event.stimulusOnsetLatenessMs));
        const catchTrials = startedTrials.filter(event => event.responseLatencyTrialType === "catch");
        const catchResponses = responses.filter(event => event.responseLatencyTrialType === "catch");
        const anticipatory = roomEvents.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE");
        return {
          simple: stats(valuesFor("simple")), choice: stats(valuesFor("choice")),
          catchTrialCount: catchTrials.length,
          catchFalseAlarmCount: catchResponses.filter(event => event.correct === false).length,
          correctCatchWithholdingCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseLatencyTrialType === "catch").length,
          omittedResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout").length,
          anticipatoryResponseCount: anticipatory.length,
          foreperiodCounts: Object.fromEntries([700, 900, 1200, 1600].map(value => [String(value), startedTrials.filter(event => event.foreperiodMs === value).length])),
          stimulusPresentationCount: presented.length,
          meanStimulusOnsetLatenessMs: onsetLateness.length ? Math.round(onsetLateness.reduce((sum, value) => sum + value, 0) / onsetLateness.length) : null,
          stimulusOnsetOver100MsCount: onsetLateness.filter(value => value > 100).length,
          timingQuality: onsetLateness.length === presented.length && onsetLateness.length > 0 && onsetLateness.every(value => value >= 0 && value <= 100) ? "within_provisional_100ms_threshold" : "review_required_or_incomplete",
          timingThresholdNote: "The 100 ms flag is an engineering review threshold, not a validated clinical cutoff. Browser scheduling and input-device latency remain unmeasured."
        };
      })() : null;
      const ambiguityIntegrationSummary = roomNumber === 6 ? Object.fromEntries(["consistent", "conflicting", "insufficient"].map(condition => { const conditionTrials = startedTrials.filter(event => event.ambiguityCondition === condition); const conditionResponses = responses.filter(event => event.ambiguityCondition === condition); const scored = conditionResponses.filter(event => typeof event.correct === "boolean"); return [condition, { trialCount: conditionTrials.length, responseCount: conditionResponses.length, correctCount: scored.filter(event => event.correct).length, accuracyRate: scored.length ? Math.round(scored.filter(event => event.correct).length / scored.length * 1000) / 1000 : null }]; })) : null;
      const informationQualitySummary = roomNumber === 12 ? Object.fromEntries(["high", "medium", "insufficient"].map(quality => {
        const qualityResponses = responses.filter(event => event.informationQuality === quality);
        const qualityConfidence = confidenceEvents.filter(event => event.informationQuality === quality);
        const scored = qualityResponses.filter(event => typeof event.correct === "boolean");
        return [quality, {
          trialCount: startedTrials.filter(event => event.informationQuality === quality).length,
          responseCount: qualityResponses.length,
          confidenceRatingCount: qualityConfidence.length,
          meanConfidenceRating: qualityConfidence.length ? Math.round(qualityConfidence.reduce((sum, event) => sum + event.confidenceRating, 0) / qualityConfidence.length * 100) / 100 : null,
          correctCount: scored.filter(event => event.correct).length,
          accuracyRate: scored.length ? Math.round(scored.filter(event => event.correct).length / scored.length * 1000) / 1000 : null
        }];
      })) : null;
      const repeatedCheckingSummary = roomNumber === 5 ? (() => { const choices = responses.filter(event => event.taskType === "REPEATED_INFORMATION_CHECKING"); const scoredChoices = choices.filter(event => typeof event.correct === "boolean"); const rechecks = roomEvents.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK"); const perItem = startedTrials.map(trial => ({ itemId: trial.itemId ?? null, recheckCount: rechecks.filter(event => event.trialIndex === trial.trialIndex).length, responseRecorded: choices.some(event => event.trialIndex === trial.trialIndex) })); const answered = perItem.filter(item => item.responseRecorded); return { itemCount: new Set(startedTrials.map(event => event.itemId).filter(Boolean)).size, trialCount: startedTrials.length, responseCount: choices.length, scoredResponseCount: scoredChoices.length, unknownResponseCount: choices.filter(event => event.responseType === "information_not_recalled").length, totalRecheckCount: rechecks.length, meanRechecksPerRespondedItem: answered.length ? Math.round(answered.reduce((sum, item) => sum + item.recheckCount, 0) / answered.length * 100) / 100 : null, responseAccuracyRate: scoredChoices.length ? Math.round(scoredChoices.filter(event => event.correct === true).length / scoredChoices.length * 1000) / 1000 : null, perItem, interpretationStatus: "descriptive_prototype_only", interpretationNote: "تعداد بازبینی و پاسخ به پرسش‌های اطلاعاتی توصیفی است؛ تکرار بازبینی به‌تنهایی نشانگر وسواس یا اختلال نیست و می‌تواند تحت تأثیر حافظه، توجه، فهم متن و رابط کاربری باشد." }; })() : null;
      const socialCueInterpretationSummary = roomNumber === 7 ? (() => { const choices = responses.filter(event => event.responseType === "preference_choice"); const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(isValidLatency); return { scenarioCount: new Set(startedTrials.map(event => event.scenarioId).filter(Boolean)).size, trialCount: startedTrials.length, responseCount: choices.length, missingResponseCount: Math.max(0, startedTrials.length - choices.length), meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null, optionCounts: { clarification: choices.filter(event => event.selectedInterpretation === "request_clarification").length, neutralInterpretation: choices.filter(event => event.selectedInterpretation === "neutral_interpretation").length, inferIntent: choices.filter(event => event.selectedInterpretation === "infer_intent").length, unsureOrSkip: choices.filter(event => event.selectedInterpretation === "unsure_or_skip").length }, perScenario: startedTrials.map(trial => { const response = choices.find(event => event.trialIndex === trial.trialIndex); return { scenarioId: trial.scenarioId ?? null, scenarioText: trial.scenarioText ?? null, selectedInterpretation: response?.selectedInterpretation ?? null, responseLatencyMs: response?.responseLatencyMs ?? null }; }), scoringStatus: "not_scored", interpretationNote: "این انتخاب‌ها برداشت‌های شخصی از موقعیت‌های اجتماعی مبهم‌اند؛ هیچ گزینه‌ای درست یا غلط نیست. این داده‌ها به‌تنهایی نشانه اختلال، خصیصه شخصیتی یا توانایی اجتماعی نیستند." }; })() : null;
      assessmentRoomSummary[roomId] = {
        title: entry?.roomName ?? null,
        assessmentSeed: entry?.assessmentSeed ?? null,
        dataSufficiency,
        startedTrialCount: new Set(startedTrials.map(event => event.trialIndex).filter(isValidLatency)).size,
        ambiguityIntegrationSummary,
        repeatedCheckingSummary,
        socialCueInterpretationSummary,

        informationQualitySummary,
        responseLatencySummary,
        responseInhibitionSummary,
        neutralRoutePreferenceSummary,
        delayChoiceSummary,
        responsePatternSummary,
        cognitiveFlexibilitySummary,
        dividedAttentionSummary,
        integratedConsistencySummary,
        sameSessionChoiceConsistencySummary,
        confidenceRatingCount: confidenceEvents.length,
        flankerConditionSummary: roomNumber === 11 ? Object.fromEntries(["congruent", "incongruent", "neutral"].map(condition => {
          const conditionResponses = responses.filter(event => event.distractorCondition === condition);
          const conditionLatencies = conditionResponses.map(event => Number(event.responseLatencyMs)).filter(isValidLatency);
          return [condition, {
            trialCount: startedTrials.filter(event => event.distractorCondition === condition).length,
            responseCount: conditionResponses.length,
            correctCount: conditionResponses.filter(event => event.correct === true).length,
            meanResponseLatencyMs: conditionLatencies.length
              ? Math.round(conditionLatencies.reduce((sum, value) => sum + value, 0) / conditionLatencies.length)
              : null
          }];
        })) : null,
        repeatedItemCount: roomNumber === 10 ? repeatedConsistencyPairs.length : 0,
        matchedPairAgreementCount: roomNumber === 10 ? consistentRepeatedPairs : 0,
        matchedPairAgreementRate: roomNumber === 10 && repeatedConsistencyPairs.length
          ? Math.round(consistentRepeatedPairs / repeatedConsistencyPairs.length * 1000) / 1000
          : null,
        stimulusClassCounts: {
          target: startedTrials.filter(event => event.stimulusClass === "target").length,
          nonTarget: startedTrials.filter(event => event.stimulusClass === "non_target").length
        },
        primaryResponseCount: responses.filter(event => ["DIVIDED_ATTENTION_PRIMARY", "DIVIDED_ATTENTION_PRIMARY_BASELINE"].includes(event.taskType)).length,
        secondaryResponseCount: responses.filter(event => event.taskType === "DIVIDED_ATTENTION_SECONDARY").length,
        investigationArea: entry?.investigationArea ?? null,
        taskTypes: [...new Set(outcomes.map(event => event.taskType).filter(Boolean))],
        taskVersion: entry?.taskVersion ?? null,
        trialOutcomes: outcomes.length,
        responseCount: responses.length,
        withheldResponses: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true).length,
        omittedResponses: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && (event.responseType !== "correct_withholding" || event.correct !== true)).length,
        noResponseEventCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
        omittedGoResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
        unscoredTimeoutCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout" && event.correct == null).length,
        recheckCount: roomEvents.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
        prematureResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE" || event.type === "ASSESSMENT_PREMATURE_SECONDARY_RESPONSE").length,
        meanStimulusDelayMs: (() => {
          const delays = roomEvents.filter(event => event.type === "ASSESSMENT_STIMULUS_PRESENTED" && isValidLatency(event.stimulusDelayMs)).map(event => Number(event.stimulusDelayMs));
          return delays.length ? Math.round(delays.reduce((sum, value) => sum + value, 0) / delays.length) : null;
        })(),
        correctResponses: outcomes.filter(event => event.correct === true).length,
        incorrectResponses: outcomes.filter(event => event.correct === false).length,
        unscoredResponses: outcomes.filter(event => event.correct === null || event.correct === undefined).length,
        meanResponseLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
        optionCounts,
        completionStatus: completed ? "completed" : roomEvents.length ? "incomplete" : "not_observed"
      };
    }

    const allAssessmentOutcomes = events.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
    const scoredAssessmentOutcomes = allAssessmentOutcomes.filter(event => typeof event.correct === "boolean");
    const allAssessmentLatencies = allAssessmentOutcomes
      .filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined)
      .map(event => Number(event.responseLatencyMs))
      .filter(isValidLatency);
    const crossRoomSummary = {
      completedRoomCount: completedRooms.length,
      expectedRoomCount: 20,
      roomsWithSufficientDataCount: Object.values(assessmentRoomSummary).filter(room => room.dataSufficiency?.status === "sufficient_for_descriptive_review").length,
      trialOutcomeCount: allAssessmentOutcomes.length,
      scoredOutcomeCount: scoredAssessmentOutcomes.length,
      correctResponses: scoredAssessmentOutcomes.filter(event => event.correct).length,
      incorrectResponses: scoredAssessmentOutcomes.filter(event => event.correct === false).length,
      unscoredOutcomes: allAssessmentOutcomes.filter(event => event.correct === null || event.correct === undefined).length,
      withheldResponses: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.correct === true).length,
      omittedResponses: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && (event.responseType !== "correct_withholding" || event.correct !== true)).length,
      noResponseEventCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
      omittedGoResponseCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
      unscoredTimeoutCount: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout" && event.correct == null).length,
      accuracyScopeNote: "Descriptive aggregate across heterogeneous tasks only; includes correctly withheld no-go responses and must not be interpreted as a standardized or clinical accuracy score.",
      recheckCount: events.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
      prematureResponseCount: events.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE" || event.type === "ASSESSMENT_PREMATURE_SECONDARY_RESPONSE").length,
      accuracyPercent: scoredAssessmentOutcomes.length
        ? Math.round(scoredAssessmentOutcomes.filter(event => event.correct).length / scoredAssessmentOutcomes.length * 1000) / 10
        : null,
      meanResponseLatencyMs: allAssessmentLatencies.length
        ? Math.round(allAssessmentLatencies.reduce((sum, value) => sum + value, 0) / allAssessmentLatencies.length)
        : null,
      taskTypes: [...new Set(allAssessmentOutcomes.map(event => event.taskType).filter(Boolean))]
    };

    const reviewFocus = {
      1: ["Response selection and inhibition", "انتخاب و بازداری پاسخ",
        "Compare responses on no-target trials (commission errors) and premature responses with developmental history and a validated inhibition task.",
        "پاسخ در نوبت‌های بدون هدف (خطای اقدام) و پاسخ‌های زودهنگام را با شرح‌حال رشدی و یک آزمون معتبر بازداری مقایسه کنید."],
      2: ["Selective attention", "توجه انتخابی",
        "Compare error types (target versus distractor choices) with distractibility reported in daily settings.",
        "انواع خطا (انتخاب هدف در برابر انتخاب محرک مزاحم) را با حواس‌پرتی گزارش‌شده در موقعیت‌های روزمره مقایسه کنید."],
      3: ["Working memory", "حافظه کاری",
        "Review the sequence length reached and order errors, and compare with memory complaints and a validated working-memory measure.",
        "بازه توالی حفظ‌شده و خطاهای ترتیب را بررسی کنید و با شکایت‌های حافظه و یک آزمون معتبر حافظه کاری مقایسه کنید."],
      4: ["Route cost comparison", "مقایسه هزینه مسیر",
        "Review choices among three hypothetical routes with different numeric costs. This task does not observe navigation, spatial planning, or real-world route behavior.",
        "انتخاب میان سه مسیر فرضی با هزینه عددی متفاوت را بررسی کنید. این تکلیف ناوبری، برنامه‌ریزی فضایی یا رفتار واقعی در مسیر را مشاهده نمی‌کند."],
      5: ["Repeated information checking", "بازبینی مکرر اطلاعات",
        "Review the number of rechecks before each response and clarify in interview whether checking is frequent, distressing, or time-consuming.",
        "تعداد بازبینی‌های پیش از هر پاسخ را ببینید و در مصاحبه روشن کنید که آیا بازبینی مکرر، آزاردهنده یا وقت‌گیر است."],
      6: ["Ambiguous cue integration", "یکپارچه‌سازی نشانه‌های مبهم",
        "Review responses separately for agreeing, conflicting, and insufficient neutral cue pairs. This is not a clinical uncertainty-tolerance measure.",
        "پاسخ‌ها را در وضعیت نشانه‌های همسان، متناقض و ناکافی جداگانه بررسی کنید؛ این شاخص سنجش بالینی تحمل عدم‌قطعیت نیست."],
      7: ["Social cue interpretation", "تفسیر نشانه‌های اجتماعی",
        "These responses are unscored preferences; discuss with the participant how each scenario was interpreted.",
        "این پاسخ‌ها ترجیحی و بدون نمره‌اند؛ درباره نحوه تفسیر هر سناریو با شرکت‌کننده گفت‌وگو کنید."],
      8: ["Self-reported context", "زمینه خوداظهاری",
        "These items are self-report; keep them separate from observed performance and review with clinical history.",
        "این موارد خوداظهاری‌اند؛ آن‌ها را از عملکرد مشاهده‌شده جدا نگه دارید و با تاریخچه بالینی بررسی کنید."],
      9: ["Sustained attention", "توجه پایدار",
        "Compare errors across time-on-task (early versus late trials); this is a within-session trend, not a measure of a disorder.",
        "خطاها را در طول زمان تکلیف (نوبت‌های آغازین در برابر پایانی) و هشدارهای نادرست را با ثبات توجه گزارش‌شده مقایسه کنید."],
      10: ["Same-session choice consistency", "سازگاری انتخاب درون‌جلسه‌ای",
        "Review agreement across repeated hypothetical preference scenarios. Agreement or disagreement is descriptive only and is not test-retest reliability or a clinical trait.",
        "توافق پاسخ‌ها در سناریوهای ترجیحی فرضیِ تکرارشده را بررسی کنید. توافق یا تفاوت صرفاً توصیفی است و پایایی آزمون-بازآزمون یا ویژگی بالینی محسوب نمی‌شود."],
      11: ["Distractor resistance", "مقاومت به محرک مزاحم",
        "Compare accuracy and latency across congruent, incongruent, and neutral distractor trials.",
        "دقت و زمان پاسخ را در نوبت‌های با محرک مزاحم همخوان، ناهمخوان و خنثی مقایسه کنید."],
      12: ["Tolerance of uncertainty", "تحمل عدم‌قطعیت",
        "Review 'unknown' choices and confidence ratings on insufficient-information trials.",
        "انتخاب‌های «نامشخص» و درجه اطمینان را در نوبت‌های با اطلاعات ناکافی بررسی کنید."],
      13: ["Rule-reversal adaptation", "سازگاری با تغییر قاعده",
        "Review responses before and after the one-time target mapping reversal. This is not a repetitive-checking or compulsivity measure.",
        "پاسخ‌ها را پیش و پس از تغییر یک‌باره قاعده هدف بررسی کنید؛ این تکلیف سنجش بازبینی تکراری یا وسواس نیست."],
      14: ["Response latency", "زمان پاسخ",
        "Note premature responses and the latency spread; they may reflect device or input timing as well as the task.",
        "پاسخ‌های زودهنگام و پراکندگی زمان پاسخ را یادآور شوید؛ این‌ها ممکن است تأخیر دستگاه یا روش ورود باشد."],
      15: ["Motor response inhibition", "بازداری پاسخ حرکتی",
        "Compare go omissions and no-go commission errors; any interpretation needs an independent, validated measure.",
        "حذف‌های نوبت‌های برو و خطاهای اقدام در نوبت‌های بدون هدف را مقایسه کنید؛ هر تفسیر نیازمند یک ابزار مستقل و معتبر است."],
      16: ["Neutral route choice", "انتخاب مسیر خنثی",
        "These unscored choices show which route features the person preferred; they are not a measure of avoidance or fear.",
        "این انتخاب‌ها ترجیحی و بدون نمره‌اند؛ نشان می‌دهد کدام ویژگی مسیر ترجیح داده شده و این اندازهٔ اجتناب یا ترس نیست."],
      17: ["Delay and reward choice", "انتخاب تأخیر و پاداش",
        "These are hypothetical choices; they say nothing about real-world behavior, a disorder, or a clinical probability.",
        "این انتخاب‌ها فرضی‌اند؛ هیچ چیزی دربارهٔ رفتار واقعی، اختلال یا احتمال بالینی دربارهٔ آنها نتیجه نمی‌شود."],
      18: ["Divided attention", "توجه تقسیم‌شده",
        "Compare accuracy and latency in single-task and dual-task phases; consider practice and fatigue.",
        "دقت و زمان پاسخ را در تکلیف تنها و هم‌زمان مقایسه کنید؛ تمرین و خستگی را در نظر بگیرید."],
      19: ["Cognitive flexibility", "انعطاف‌پذیری شناختی",
        "Compare accuracy and switch cost on repeat-rule versus switch-rule trials, with care for small sample size.",
        "دقت و هزینه تغییر را در نوبت‌های تکرار قاعده و تغییر قاعده مقایسه کنید؛ با توجه به حجم کوچک نمونه، محتاط باشید."],
      20: ["Integrated same-session consistency check", "بررسی سازگاری درون‌جلسه‌ای",
        "Review response agreement across matched repeated anchors and the amount of missing data.",
        "توافق پاسخ‌ها در نشانه‌های تکراری جفت‌شده و داده‌های ناقص را بررسی کنید."]
    };

    const buildReviewGuide = (language) => {
      const fa = language === "fa";
      const roomsGuide = expectedRooms.map((roomId, index) => {
        const focus = reviewFocus[index + 1];
        const room = assessmentRoomSummary[roomId];
        const focusLabel = fa ? focus[1] : focus[0];
        const followUpQuestion = fa ? focus[3] : focus[2];
        if (!room || room.completionStatus === "not_observed") {
          return { roomId, focus: focusLabel, status: "not_observed", observations: [], followUpQuestion };
        }
        const observations = [];
        if (room.trialOutcomes) {
          observations.push(fa
            ? `در ${room.trialOutcomes} نوبت: ${room.correctResponses} پاسخ درست، ${room.incorrectResponses} پاسخ نادرست، ${room.unscoredResponses} بدون نمره.`
            : `Across ${room.trialOutcomes} trials: ${room.correctResponses} correct, ${room.incorrectResponses} incorrect, ${room.unscoredResponses} unscored.`);
        }
        if (room.withheldResponses) observations.push(fa ? `خودداری از پاسخ در نوبت‌های بدون هدف: ${room.withheldResponses}` : `Withheld responses on no-target trials: ${room.withheldResponses}`);
        if (room.omittedResponses) observations.push(fa ? `پاسخ ثبت‌نشده (حذف یا پایان زمان): ${room.omittedResponses}` : `No response recorded (omission or timeout): ${room.omittedResponses}`);
        if (room.recheckCount) observations.push(fa ? `تعداد بازبینی اطلاعات: ${room.recheckCount}` : `Information rechecks: ${room.recheckCount}`);
        if (room.prematureResponseCount) observations.push(fa ? `پاسخ‌های زودهنگام: ${room.prematureResponseCount}` : `Premature responses: ${room.prematureResponseCount}`);
        if (room.meanResponseLatencyMs !== null) observations.push(fa ? `میانگین زمان پاسخ: ${room.meanResponseLatencyMs} میلی‌ثانیه` : `Mean response latency: ${room.meanResponseLatencyMs} ms`);
        const sufficiency = room.dataSufficiency;
        if (sufficiency?.status === "sufficient_for_descriptive_review") {
          observations.push(fa
            ? `کفایت داده: همه ${sufficiency.plannedTrialCount} نوبت برنامه‌ریزی‌شده آغاز و ${sufficiency.recordedOutcomeCount} پیامد ثبت شده است. این فقط بررسی کامل‌بودن داده است.`
            : `Data completeness: all ${sufficiency.plannedTrialCount} planned trials started and ${sufficiency.recordedOutcomeCount} outcomes recorded. This is a completeness check only.`);
        } else if (sufficiency && sufficiency.status !== "not_observed" && sufficiency.status !== "unknown_planned_trials") {
          observations.push(fa
            ? `کفایت داده ناقص: ${sufficiency.startedTrialCount} از ${sufficiency.plannedTrialCount} نوبت آغاز شده و ${sufficiency.recordedOutcomeCount} از ${sufficiency.expectedOutcomeCount} پیامد ثبت شده است.`
            : `Incomplete data: ${sufficiency.startedTrialCount} of ${sufficiency.plannedTrialCount} trials started and ${sufficiency.recordedOutcomeCount} of ${sufficiency.expectedOutcomeCount} outcomes recorded.`);
        } else if (sufficiency?.status === "unknown_planned_trials") {
          observations.push(fa
            ? "کفایت داده: تعداد نوبت‌های برنامه‌ریزی‌شده در رویدادها ثبت نشده است."
            : "Data completeness: the number of planned trials is not recorded in the events.");
        }
        observations.push(fa
          ? `وضعیت تکمیل: ${room.completionStatus === "completed" ? "تکمیل‌شده" : "ناتمام"}`
          : `Completion status: ${room.completionStatus}`);
        return { roomId, focus: focusLabel, status: room.completionStatus, observations, followUpQuestion };
      });
      return {
        status: "clinician_review_prompts_only",
        notice: fa
          ? "این بخش پرسش‌هایی برای پیگیری بالینی پیشنهاد می‌کند. هیچ موردی یافته، تشخیص یا احتمال اختلال نیست و باید با مصاحبه، تاریخچه و ابزارهای معتبر بررسی شود."
          : "This section lists prompts for clinical follow-up. No item is a finding, a diagnosis, or a disorder probability. Verify each item with interview, history, and validated instruments.",
        generalPrompts: fa
          ? [
            "پیش از تفسیر هر نتیجه، وضعیت تکمیل و اتاق‌های ثبت‌نشده را بررسی کنید.",
            "دستگاه، روش ورود پاسخ، زبان، خستگی، خواب و وقفه‌ها را به‌عنوان عوامل مداخله‌گر احتمالی در نظر بگیرید.",
            "هر مشاهده را با شرح‌حال و دست‌کم یک ابزار معتبر مستقل مقایسه کنید.",
            "از خروجی این تکالیف به‌تنهایی برای تشخیص، غربالگری یا رد اختلال استفاده نکنید."
          ]
          : [
            "Confirm completion status and missing rooms before interpreting any task result.",
            "Consider device, input method, language, fatigue, sleep, and interruptions as possible confounders.",
            "Compare each observation with history and at least one independently validated measure before any clinical conclusion.",
            "Do not use task outputs alone to diagnose, screen for, or rule out a disorder."
          ],
        rooms: roomsGuide
      };
    };

    const specialistReportEn = {
      schemaVersion: 2,
      language: "en",
      title: "YOL Specialist Assessment Report",
      purpose: "Structured description of observed task behavior for clinician review. It does not diagnose, screen, guide, or predict treatment.",
      validationStatus: "not_clinically_validated_prototype",
      normStatus: "no_norms_available",
      interpretationBoundary: "This report is not a diagnosis, does not estimate disorder probability, and must not be used as a standalone diagnostic or screening tool. Task-level patterns require clinical context and validated assessment tools. Nothing here recommends, supports, or predicts treatment.",
      session: {
        playerCode: sessionData?.playerCode ?? null,
        sessionId: sessionData?.sessionId ?? null,
        sessionStart: sessionData?.sessionStart ?? null,
        eventCount: events.length,
        completedRoomCount: completedRooms.length,
        expectedRoomCount: 20
      },
      roomSequence: path,
      crossRoomSummary,
      completedRooms,
      missingRooms,
      dataQuality,
      contextAndConfounders: {
        collectionStatus: "not_systematically_collected",
        collected: [
          "device (desktop_device or touch_device)",
          "session date (ISO timestamp)",
          "browser language",
          "display size in pixels",
          "input methods available",
          "page-hidden interruptions and their durations"
        ],
        notCollected: [
          "input-method reaction times",
          "interruptions before tracking started",
          "environmental noise levels",
          "participant-reported fatigue, sleep, or stress"
        ],
        notAssessed: [
          "input-method latency",
          "audio conditions",
          "environmental noise levels",
          "task-language comprehension and accessibility needs",
          "fatigue, sleep, and prior task familiarity"
        ], },
      roomObservations: expectedRooms.map(roomId => ({
        roomId,
        observed: Boolean(rooms[roomId]),
        completed: completedRooms.includes(roomId),
        eventCount: rooms[roomId]?.events ?? 0,
        interactions: rooms[roomId]?.interactions ?? 0,
        decisions: rooms[roomId]?.decisions ?? 0,
        inspections: rooms[roomId]?.inspections ?? 0,
        failures: rooms[roomId]?.failures ?? 0,
        durationMs: rooms[roomId]?.durationMs ?? null,
        assessment: assessmentRoomSummary[roomId] ?? null
      })),
      assessmentRooms: assessmentRoomSummary,
      specialistReviewGuide: buildReviewGuide("en"),
      observedBehavior: "Rooms 01–20 use a shared assessment runtime with task-specific prototype activities. The recorded task labels identify the activity presented; they do not establish validated measurement of the named cognitive or psychological constructs. Counts, accuracy and latency are descriptive observations only, and the prototypes are not clinically validated instruments.",
      scopeLimitations: [
        "All 20 rooms now follow an assessment-only route; the shared runtime is an engineering prototype, not a standardized clinical battery.",
        "Task labels describe the activity presented and do not establish measurement of a disorder or clinical construct.",
        "No room output is a diagnosis, a screening result, a treatment recommendation, or a validated disorder probability; professional review and independently validated instruments are required."
      ]
    };

    const specialistReportFa = {
      schemaVersion: 2,
      language: "fa-IR",
      title: "گزارش توصیفی ارزیابی YOL",
      scope: "ثبت و خلاصه‌سازی توصیفی عملکرد در ۲۰ اتاق ارزیابی؛ بدون تشخیص، بدون توصیهٔ درمانی و بدون پیش‌بینی درمان.",
      validationStatus: "not_clinically_validated_prototype",
      normStatus: "no_norms_available",
      interpretationBoundary: "این گزارش ابزار تشخیص مستقل یا ابزار غربالگری نیست و هیچ توصیهٔ درمانی یا پیش‌بینی درمان را ارائه نمی‌دهد. شاخص‌ها فقط توصیف عملکرد در تکالیف نمونه هستند و باید در کنار اطلاعات بالینی و ابزارهای معتبر بررسی شوند.",
      session: {
        playerCode: sessionData?.playerCode ?? null,
        sessionId: sessionData?.sessionId ?? null,
        eventCount: events.length,
        completedRoomCount: completedRooms.length,
        expectedRoomCount: 20
      },
      completedRooms,
      missingRooms,
      crossRoomSummary,
      assessmentRooms: assessmentRoomSummary,
      specialistReviewGuide: buildReviewGuide("fa"),
      dataQuality,
      contextAndConfounders: {
        collectionStatus: "not_systematically_collected",
        collected: [
          "دستگاه (desktop_device یا touch_device)",
          "تاریخ جلسه (زمان ISO)",
          "زبان مرورگر",
          "اندازهٔ صفحه‌نمایش به پیکسل",
          "روش‌های ورود موجود",
          "وقفه‌های ماندن صفحه و مدت آن‌ها"
        ],
        notCollected: [
          "زمان پاسخ به روش ورود",
          "وقفه‌هایی که قبل از شروع ردیابی رخ داده‌اند",
          "سطح نویز محیطی",
          "خستگی، خواب یا استرس گزارش‌شده توسط بازیکن"
        ],
        notAssessed: [
          "تأخیر ناشی از روش ورود پاسخ",
          "شرایط صدا",
          "سطح نویز محیطی",
          "درک زبان تکلیف و نیازهای دسترس‌پذیری",
          "خستگی، خواب و آشنایی قبلی با تکلیف"
        ],
        interpretationNote: "این عوامل در این جلسه اندازه‌گیری نشده‌اند و نباید نبود آن‌ها فرض شود؛ دستگاه، تاریخ جلسه و وقفه‌های ماندن صفحه جداگانه در این بخش توصیف می‌شوند و صرفاً زمینه‌اند. این مقادیر هیچ تفسیر تشخیصی، غربالگری یا درمان‌محور ندارند."
      }
    };

    return {
      generatedAt: new Date().toISOString(),
      playerCode: sessionData?.playerCode ?? null,
      sessionId: sessionData?.sessionId ?? null,
      consent: sessionData?.consent === true,
      sessionStart: sessionData?.sessionStart ?? null,
      eventCount: events.length,
      events,
      sessionDurationMs: Number.isFinite(lastEvent?.elapsedMs) ? lastEvent.elapsedMs : null,
      decisionCount: decisionEvents.length,
      timeToFirstDecisionMs: Number.isFinite(firstDecision?.elapsedMs) ? firstDecision.elapsedMs : null,
      completedRooms,
      path,
      roomDurations,
      lookSummary,
      repeatedInteractions,
      timeline,
      eventTypes: byType,
      rooms,
      roomDetails: assessmentRoomSummary,
      analysis: sessionData?.analysis ?? null,
      dataQuality,
      assessmentRoomSummary,
      specialistReportEn,
      specialistReportFa
    };
  }

}
