import { BehaviorAnalyzer } from "./BehaviorAnalyzer.js";

export class SpecialistReport {
  static build(sessionData) {
    const events = Array.isArray(sessionData?.events) ? sessionData.events : [];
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
      hasDecisionLatency: events.some((event) => Number.isFinite(event?.reactionTimeMs) || Number.isFinite(event?.responseLatencyMs)),
      hasRoomDurations: observedRooms.filter((roomId) => Number.isFinite(rooms[roomId]?.durationMs)).length,
      note: missingRooms.length
        ? "این گزارش بر اساس اتاق‌ها و رویدادهای ثبت‌شده تهیه شده است؛ برای اتاق یا شاخص ثبت‌نشده، نتیجه‌ای استنباط نشده است."
        : "هر ۲۰ اتاق در گزارش ثبت شده‌اند؛ تکمیل هر اتاق و شاخص‌های مفقود جداگانه بررسی می‌شوند."
    };
    const roomTitleFa = {
      1: "انتخاب و مهار پاسخ", 2: "جست‌وجوی دیداری", 3: "حافظه کاری", 4: "برنامه‌ریزی فضایی",
      5: "بازبینی اطلاعات", 6: "موقعیت‌های مبهم", 7: "تفسیر نشانه اجتماعی", 8: "خوداظهاری وضعیت",
      9: "توجه پایدار", 10: "ثبات تصمیم", 11: "مقاومت در برابر حواس‌پرتی", 12: "اطلاعات و اطمینان",
      13: "سازگاری با تغییر هدف", 14: "زمان واکنش", 15: "مهار پاسخ", 16: "ترجیح مسیر",
      17: "انتخاب با تأخیر", 18: "توجه تقسیم‌شده", 19: "تغییر قاعده", 20: "بررسی یکپارچگی عملکرد"
    };
    const behavioralFocusFa = {
      1: "انتخاب محرک هدف و مهار پاسخ در نوبت‌های بدون هدف",
      2: "جست‌وجوی دیداری، یافتن هدف و زمان انتخاب",
      3: "یادآوری دنباله، خطاهای جایگاهی و زمان بازسازی",
      4: "تکمیل مسیر، تعداد گام‌ها، انحراف و زمان پیمایش",
      5: "میزان پوشش اطلاعات، بازبینی کارت‌ها و تکرار بررسی",
      6: "بررسی سرنخ‌های موقعیت مبهم و نوع برداشت انتخاب‌شده",
      7: "نوع تفسیر نشانه‌های اجتماعی؛ بدون امتیاز درست یا غلط",
      8: "خوداظهاری خستگی، فشار ادراک‌شده و کیفیت خواب",
      9: "پایداری پاسخ به هدف، مهار پاسخ به غیرهدف و حذف پاسخ",
      10: "توافق یا تفاوت انتخاب‌ها در ارائه دوباره موقعیت‌های مشابه",
      11: "مقایسه پاسخ در شرایط محرک همسو، ناهمسو و خنثی",
      12: "عملکرد در کیفیت‌های مختلف اطلاعات و میزان اطمینان",
      13: "تغییر پاسخ پس از عوض‌شدن نگاشت هدف و خطاهای تداوم قاعده قبلی",
      14: "میانه و پراکندگی زمان واکنش، پاسخ پیش‌دستانه و پاسخ حذف‌شده",
      15: "پاسخ به محرک هدف و خطای پاسخ در نوبت‌های منع پاسخ",
      16: "ترجیحات انتخاب مسیر در سناریوهای فرضی؛ بدون امتیازدهی",
      17: "انتخاب فرضی میان پاداش فوری و پاداش با تأخیر",
      18: "مقایسه عملکرد تکلیف اصلی و فرعی به‌تنهایی و هم‌زمان",
      19: "عملکرد در تکرار قاعده و پس از جابه‌جایی قاعده",
      20: "توافق پاسخ به موارد لنگر تکرارشده در خانواده‌های تکلیف"
    };
    const assessmentRoomSummary = {};
    const behavioralRoomSummaries = new BehaviorAnalyzer(events).getRoomSummaries();
    for (let roomNumber = 1; roomNumber <= 20; roomNumber += 1) {
      const roomId = `ROOM_${String(roomNumber).padStart(2, "0")}`;
      const roomEvents = events.filter(event => inferRoomId(event) === roomId);
      const responses = roomEvents.filter(event => event.type === "ASSESSMENT_RESPONSE");
      const outcomes = roomEvents.filter(event => event.type === "ASSESSMENT_RESPONSE" || event.type === "ASSESSMENT_NO_RESPONSE");
      const entry = roomEvents.find(event => event.type === "ROOM_ENTER");
      const completed = roomEvents.some(event => event.type === "ROOM_COMPLETED");
      const latencies = outcomes.filter(event => event.responseLatencyMs !== null && event.responseLatencyMs !== undefined).map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
      const optionCounts = { A: 0, B: 0, C: 0, UNKNOWN: 0 };
      for (const response of responses) {
        const key = ["A", "B", "C", "UNKNOWN"][Number(response.selectedOption)];
        if (key) optionCounts[key] += 1;
      }
      const startedTrials = roomEvents.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED");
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
          const validLatencies = subset.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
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
        const blockSummaries = Array.from({ length: 6 }, (_, index) => {
          const block = startedTrials.filter(event => event.ruleBlock === index + 1);
          const blockResponses = responses.filter(event => event.ruleBlock === index + 1);
          const correctCount = blockResponses.filter(event => event.correct === true).length;
          const latencies = blockResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
          return {
            block: index + 1, rule: block[0]?.rule || null, previousRule: block[0]?.previousRule || null,
            transition: block[0]?.ruleTransitionType || null, trialCount: block.length, responseCount: blockResponses.length,
            accuracyRate: blockResponses.length ? Math.round(correctCount / blockResponses.length * 1000) / 1000 : null,
            meanResponseLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null
          };
        });
        const switchResponses = responses.filter(event => event.ruleTransitionType === "switch");
        return {
          ruleChangeSignalCount: roomEvents.filter(event => event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length,
          ruleCounts: { matchCue: startedTrials.filter(event => event.rule === "MATCH_CUE").length, reversedMatch: startedTrials.filter(event => event.rule === "REVERSED_MATCH").length },
          ruleBalanceVerified: startedTrials.filter(event => event.rule === "MATCH_CUE").length === 9 && startedTrials.filter(event => event.rule === "REVERSED_MATCH").length === 9,
          repeat: groups.repeat, switch: groups.switch,
          switchLatencyCostMs: repeatMean !== null && switchMean !== null ? switchMean - repeatMean : null,
          switchAccuracyDifference: groups.repeat.accuracyRate !== null && groups.switch.accuracyRate !== null ? Math.round((groups.repeat.accuracyRate - groups.switch.accuracyRate) * 1000) / 1000 : null,
          previousRulePerseverationCount: switchResponses.filter(event => event.perseverativeResponse === true).length,
          otherSwitchErrorCount: switchResponses.filter(event => event.switchErrorType === "other_incorrect_response").length,
          switchResponseClassificationComplete: switchResponses.every(event => event.correct === true || (Number.isInteger(event.previousRuleExpectedOption) && ["previous_rule_response", "other_incorrect_response"].includes(event.switchErrorType))),
          blockSummaries,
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
          const mean = list => { const values = list.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite); return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null; };
          const phaseTrials = startedTrials.filter(event => event.dividedAttentionPhase === phase);
          const flashCountDistribution = Object.fromEntries([1, 2, 3].map(count => [count, phaseTrials.filter(event => event.expectedFlashCount === count).length]));
          return [phase, {
            trialCount: phaseTrials.length,
            primaryResponseCount: primary.length,
            secondaryResponseCount: secondary.length,
            primaryAccuracyRate: rate(primary),
            secondaryAccuracyRate: rate(secondary),
            primaryMeanLatencyMs: mean(primary),
            secondaryMeanLatencyMs: mean(secondary),
            expectedFlashCountDistribution: flashCountDistribution,
            observedFlashSequenceCount: roomEvents.filter(event => event.type === "ASSESSMENT_SECONDARY_SEQUENCE_COMPLETED" && event.trialIndex && phaseTrials.some(trial => trial.trialIndex === event.trialIndex)).length,
            flashCountMatchCount: roomEvents.filter(event => event.type === "ASSESSMENT_SECONDARY_SEQUENCE_COMPLETED" && event.trialIndex && phaseTrials.some(trial => trial.trialIndex === event.trialIndex) && Number(event.shownFlashCount) === Number(event.expectedFlashCount)).length,
            visibleFlashSequenceCount: roomEvents.filter(event => event.type === "ASSESSMENT_SECONDARY_SEQUENCE_COMPLETED" && event.trialIndex && phaseTrials.some(trial => trial.trialIndex === event.trialIndex) && Number(event.shownFlashCount) === Number(event.expectedFlashCount) && event.stimulusAvailable === true && event.documentVisibility !== "hidden").length
          }];
        }));
        const primaryBase = phaseStats.primary_only.primaryAccuracyRate;
        const primaryDual = phaseStats.dual.primaryAccuracyRate;
        const secondaryBase = phaseStats.secondary_only.secondaryAccuracyRate;
        const secondaryDual = phaseStats.dual.secondaryAccuracyRate;
        return {
          phases: phaseStats,
          flashCountBalanceVerified: ["secondary_only", "dual"].every(phase => Object.values(phaseStats[phase].expectedFlashCountDistribution).every(count => count === 2)),
          flashPresentationIntegrityVerified: ["secondary_only", "dual"].every(phase => phaseStats[phase].observedFlashSequenceCount === 6 && phaseStats[phase].flashCountMatchCount === 6 && phaseStats[phase].visibleFlashSequenceCount === 6),
          flashPresentationIncompleteCount: ["secondary_only", "dual"].reduce((sum, phase) => sum + Math.max(0, 6 - phaseStats[phase].visibleFlashSequenceCount), 0),
          flashStimulusTiming: { pulseDurationMs: 120, intervalMs: 300, startDelayMs: 180, displayCalibration: "not_calibrated" },
          primaryAccuracyCost: primaryBase !== null && primaryDual !== null ? Math.round((primaryBase - primaryDual) * 1000) / 1000 : null,
          secondaryAccuracyCost: secondaryBase !== null && secondaryDual !== null ? Math.round((secondaryBase - secondaryDual) * 1000) / 1000 : null,
          primaryLatencyCostMs: phaseStats.primary_only.primaryMeanLatencyMs !== null && phaseStats.dual.primaryMeanLatencyMs !== null ? phaseStats.dual.primaryMeanLatencyMs - phaseStats.primary_only.primaryMeanLatencyMs : null,
          secondaryLatencyCostMs: phaseStats.secondary_only.secondaryMeanLatencyMs !== null && phaseStats.dual.secondaryMeanLatencyMs !== null ? phaseStats.dual.secondaryMeanLatencyMs - phaseStats.secondary_only.secondaryMeanLatencyMs : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Six trials per condition are a small prototype sample and do not establish a validated dual-task cost or clinical threshold."
        };
      })() : null;
      const integratedConsistencySummary = roomNumber === 20 ? (() => {
        const familyIds = ["attention_anchor", "rule_mapping_anchor", "distractor_anchor"];
        const families = Object.fromEntries(familyIds.map(familyId => {
          const familyResponses = responses.filter(event => event.integratedTaskFamily === familyId);
          const validLatencies = familyResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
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
        const distractorConditions = Object.fromEntries(["congruent", "incongruent", "neutral"].map(condition => {
          const subset = responses.filter(event => event.integratedTaskFamily === "distractor_anchor" && event.distractorCondition === condition);
          const validLatencies = subset.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
          return [condition, {
            trialCount: startedTrials.filter(event => event.integratedTaskFamily === "distractor_anchor" && event.distractorCondition === condition).length,
            responseCount: subset.length,
            accuracyRate: subset.length ? Math.round(subset.filter(event => event.correct === true).length / subset.length * 1000) / 1000 : null,
            meanResponseLatencyMs: validLatencies.length ? Math.round(validLatencies.reduce((sum, value) => sum + value, 0) / validLatencies.length) : null
          }];
        }));
        const congruentAccuracy = distractorConditions.congruent.accuracyRate;
        const incongruentAccuracy = distractorConditions.incongruent.accuracyRate;
        const congruentLatency = distractorConditions.congruent.meanResponseLatencyMs;
        const incongruentLatency = distractorConditions.incongruent.meanResponseLatencyMs;
        const allAnchors = new Map();
        for (const response of responses.filter(event => event.integratedTaskFamily)) {
          const key = `${response.integratedTaskFamily}:${response.anchorItemId}`;
          const pair = allAnchors.get(key) || [];
          pair.push(response);
          allAnchors.set(key, pair);
        }
        const anchorGroups = [...allAnchors.values()];
        const pairs = anchorGroups.filter(pair => pair.length === 2);
        const agreementCount = pairs.filter(pair => pair[0].selectedOption === pair[1].selectedOption).length;
        const matchedAnchorIncompleteCount = anchorGroups.filter(pair => pair.length !== 2).length;
        return {
          trialCount: startedTrials.filter(event => event.integratedTaskFamily).length,
          responseCount: responses.filter(event => event.integratedTaskFamily).length,
          familyBalanceVerified: familyIds.every(familyId => startedTrials.filter(event => event.integratedTaskFamily === familyId).length === 6),
          families,
          distractorConditions,
          incongruentAccuracyCost: congruentAccuracy !== null && incongruentAccuracy !== null ? Math.round((congruentAccuracy - incongruentAccuracy) * 1000) / 1000 : null,
          incongruentLatencyCostMs: congruentLatency !== null && incongruentLatency !== null ? incongruentLatency - congruentLatency : null,
          distractorConditionBalanceVerified: ["congruent", "incongruent", "neutral"].every(condition => distractorConditions[condition].trialCount === 2 && distractorConditions[condition].responseCount === 2),
          matchedAnchorPairCount: pairs.length,
          matchedAnchorIncompleteCount,
          matchedAnchorBalanceVerified: anchorGroups.length === 9 && matchedAnchorIncompleteCount === 0 && pairs.length === 9 && responses.filter(event => event.integratedTaskFamily).length === 18,
          matchedAnchorAgreementCount: agreementCount,
          matchedAnchorAgreementRate: pairs.length ? Math.round(agreementCount / pairs.length * 1000) / 1000 : null,
          interpretationStatus: "descriptive_prototype_only",
          interpretationNote: "Same-session repeated-anchor agreement across simplified task families is an integrity observation only. A/B are presentation labels for repeated anchors, not independently developed alternate forms; this is not test-retest reliability, a validated psychometric coefficient, or a clinical threshold."
        };
      })() : null;
      const baselineRuleResponses = room13Responses.filter(event => event.contingencyPhase === "baseline");
      const firstPostChangeCorrect = changedRuleResponses.find(event => event.correct === true);
      const postChangeLatencies = changedRuleResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
      const responsePatternSummary = roomNumber === 13 ? {
        baselineTrialCount: startedTrials.filter(event => event.contingencyPhase === "baseline").length,
        changedRuleTrialCount: startedTrials.filter(event => event.contingencyPhase === "changed").length,
        ruleChangeSignalCount: roomEvents.filter(event => event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length,
        baselineResponseCount: baselineRuleResponses.length,
        baselineAccuracyRate: baselineRuleResponses.length ? Math.round(baselineRuleResponses.filter(event => event.correct === true).length / baselineRuleResponses.length * 1000) / 1000 : null,
        changedRuleResponseCount: changedRuleResponses.length,
        perseverativeErrorCount: changedRuleResponses.filter(event => event.perseverativeResponse === true).length,
        perseverativeErrorsFirstThreeTrials: changedRuleResponses.slice(0, 3).filter(event => event.perseverativeResponse === true).length,
        postChangePerseverationRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.perseverativeResponse === true).length / changedRuleResponses.length * 1000) / 1000 : null,
        postChangeAccuracyRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.correct === true).length / changedRuleResponses.length * 1000) / 1000 : null,
        postChangeMeanLatencyMs: postChangeLatencies.length ? Math.round(postChangeLatencies.reduce((sum, value) => sum + value, 0) / postChangeLatencies.length) : null,
        firstCorrectTrialAfterChange: firstPostChangeCorrect?.trialIndex ?? null,
        trialsToFirstCorrectAfterChange: firstPostChangeCorrect ? changedRuleResponses.findIndex(event => event.correct === true) + 1 : null,
        nonPerseverativeChoiceRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.perseverativeResponse !== true).length / changedRuleResponses.length * 1000) / 1000 : null,
        postChangeResponseSwitchRate: changedRuleResponses.length ? Math.round(changedRuleResponses.filter(event => event.selectedOption !== 1).length / changedRuleResponses.length * 1000) / 1000 : null,
        postChangeTrialTrace: changedRuleResponses.map(event => ({ trialIndex: event.trialIndex, selectedOption: event.selectedOption, correct: event.correct === true, perseverative: event.perseverativeResponse === true, responseLatencyMs: Number.isFinite(Number(event.responseLatencyMs)) ? Number(event.responseLatencyMs) : null }))
      } : null;
      const approachAvoidanceSummary = roomNumber === 16 ? (() => {
        const preferenceResponses = responses.filter(event => event.responseType === "preference_choice");
        const byScenario = new Map();
        for (const response of preferenceResponses) { const group = byScenario.get(response.scenarioId) || []; group.push(response); byScenario.set(response.scenarioId, group); }
        const matchedPairs = [...byScenario.values()].filter(group => group.length >= 2);
        const agreementCount = matchedPairs.filter(group => group[0].selectedPreference === group[1].selectedPreference).length;
         const positionAgreementCount = matchedPairs.filter(group => group[0].presentedPosition === group[1].presentedPosition).length;
        const latencies = preferenceResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
        return {
          scenarioCount: new Set(startedTrials.map(event => event.scenarioId).filter(Boolean)).size,
          trialCount: startedTrials.length, responseCount: preferenceResponses.length,
          formACount: startedTrials.filter(event => event.formId === "FORM_A").length,
          formBCount: startedTrials.filter(event => event.formId === "FORM_B").length,
          positionChoiceCounts: { left: preferenceResponses.filter(event => event.presentedPosition === 0).length, center: preferenceResponses.filter(event => event.presentedPosition === 1).length, right: preferenceResponses.filter(event => event.presentedPosition === 2).length },
          scenarioOptionCounts: { first: preferenceResponses.filter(event => event.selectedPreference === 0).length, second: preferenceResponses.filter(event => event.selectedPreference === 1).length, third: preferenceResponses.filter(event => event.selectedPreference === 2).length },
          matchedScenarioPairCount: matchedPairs.length, matchedPairAgreementCount: agreementCount,
          matchedPairAgreementRate: matchedPairs.length ? Math.round(agreementCount / matchedPairs.length * 1000) / 1000 : null,
          matchedPairPositionAgreementCount: positionAgreementCount,
          matchedPairPositionAgreementRate: matchedPairs.length ? Math.round(positionAgreementCount / matchedPairs.length * 1000) / 1000 : null,
          matchedScenarioChoices: matchedPairs.map(group => ({ scenarioId: group[0].scenarioId, firstChoice: group[0].selectedOptionLabel || null, secondChoice: group[1].selectedOptionLabel || null, semanticAgreement: group[0].selectedPreference === group[1].selectedPreference, sameScreenPosition: group[0].presentedPosition === group[1].presentedPosition })),
          meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
          preferenceOnly: true, scoringStatus: "not_scored",
          interpretationNote: "Choices describe preferences only under the displayed hypothetical scenarios. They do not measure fear, avoidance pathology, ability, or real-world behavior; no choice is correct or incorrect."
        };
      })() : null;
      const socialInterpretationSummary = roomNumber === 7 ? (() => {
        const socialResponses = responses.filter(event => event.responseType === "social_interpretation_choice");
        const scenarioGroups = new Map();
        for (const response of socialResponses) {
          const scenarioId = response.socialScenarioId || "UNKNOWN";
          const group = scenarioGroups.get(scenarioId) || { scenarioId, prompt: response.socialScenarioText || null, choice: null };
          group.choice = response.interpretationApproach || "unspecified";
          scenarioGroups.set(scenarioId, group);
        }
        const clarificationCount = socialResponses.filter(event => event.interpretationApproach === "clarify").length;
        const neutralInterpretationCount = socialResponses.filter(event => event.interpretationApproach === "neutral_interpretation").length;
        const inferredIntentionCount = socialResponses.filter(event => event.interpretationApproach === "infer_intention").length;
        const approachCounts = { clarification: clarificationCount, neutralInterpretation: neutralInterpretationCount, inferredIntention: inferredIntentionCount };
        const approachPercentages = socialResponses.length
          ? Object.fromEntries(Object.entries(approachCounts).map(([key, count]) => [key, Math.round(count / socialResponses.length * 1000) / 10]))
          : { clarification: null, neutralInterpretation: null, inferredIntention: null };
        if (socialResponses.length) {
          const largestApproach = Object.entries(approachCounts).sort((a, b) => b[1] - a[1])[0][0];
          const roundedTotal = Object.values(approachPercentages).reduce((sum, value) => sum + value, 0);
          approachPercentages[largestApproach] = Math.round((approachPercentages[largestApproach] + 100 - roundedTotal) * 10) / 10;
        }
        return {
          scenarioCount: scenarioGroups.size,
          responseCount: socialResponses.length,
          clarificationCount,
          neutralInterpretationCount,
          inferredIntentionCount,
          approachPercentages,
          scenarios: [...scenarioGroups.values()],
          scoringStatus: "not_scored",
          interpretationNote: "این انتخاب‌ها سبک پاسخ به موقعیت‌های فرضی را توصیف می‌کنند؛ هیچ پاسخ درست یا غلط و هیچ استنباط تشخیصی برای آن‌ها تعریف نشده است."
        };
      })() : null;
      const sustainedAttentionSummary = roomNumber === 9 ? (() => {
        const targetTrials = startedTrials.filter(event => event.stimulusClass === "target");
        const nonTargetTrials = startedTrials.filter(event => event.stimulusClass === "non_target");
        const targetResponses = responses.filter(event => event.stimulusClass === "target");
        const nonTargetResponses = responses.filter(event => event.stimulusClass === "non_target");
        const correctHits = targetResponses.filter(event => event.correct === true).length;
        const falseAlarms = nonTargetResponses.filter(event => event.correct === false).length;
        const correctWithholding = roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.stimulusClass === "non_target" && event.correct === true).length;
        const targetOmissionCount = roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.stimulusClass === "target" && event.responseType === "omitted_target_response").length;
        const latencies = targetResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite).sort((a, b) => a - b);
        const medianLatencyMs = latencies.length ? (latencies.length % 2 ? latencies[Math.floor(latencies.length / 2)] : Math.round((latencies[latencies.length / 2 - 1] + latencies[latencies.length / 2]) / 2)) : null;
        return {
          targetTrialCount: targetTrials.length,
          nonTargetTrialCount: nonTargetTrials.length,
          hitCount: correctHits,
          targetResponseCount: targetResponses.length,
          targetOmissionCount,
          targetOmissionRate: targetTrials.length ? Math.round(targetOmissionCount / targetTrials.length * 1000) / 1000 : null,
          targetResponseCompletionRate: targetTrials.length ? Math.round((targetResponses.length + targetOmissionCount) / targetTrials.length * 1000) / 1000 : null,
          hitRate: targetTrials.length ? Math.round(correctHits / targetTrials.length * 1000) / 1000 : null,
          falseAlarmCount: falseAlarms,
          correctWithholdingCount: correctWithholding,
          nonTargetWithholdingRate: nonTargetTrials.length ? Math.round(correctWithholding / nonTargetTrials.length * 1000) / 1000 : null,
          medianTargetResponseLatencyMs: medianLatencyMs,
          scoringStatus: "descriptive_only",
          interpretationNote: "نرخ کشف هدف، پاسخ اشتباه به غیرهدف و زمان واکنش فقط عملکرد همین تکلیف را توصیف می‌کنند؛ معیار تشخیصی نیستند."
        };
      })() : null;
      const decisionConsistencySummary = roomNumber === 10 ? (() => {
        const byItem = new Map();
        for (const response of responses.filter(event => event.itemId)) {
          const pair = byItem.get(response.itemId) || [];
          pair.push(response);
          byItem.set(response.itemId, pair);
        }
        const itemComparisons = [...byItem.entries()].map(([itemId, pair]) => {
          const first = pair.find(event => event.repetitionIndex === 1) || pair[0];
          const second = pair.find(event => event.repetitionIndex === 2) || pair[1] || null;
          return {
            itemId,
            firstForm: first?.formId ?? null,
            secondForm: second?.formId ?? null,
            firstChoice: Number.isInteger(first?.selectedOption) ? first.selectedOption : null,
            secondChoice: Number.isInteger(second?.selectedOption) ? second.selectedOption : null,
            agreement: second ? first.selectedOption === second.selectedOption : null,
            firstCorrect: typeof first?.correct === "boolean" ? first.correct : null,
            secondCorrect: typeof second?.correct === "boolean" ? second.correct : null,
            firstLatencyMs: Number.isFinite(first?.responseLatencyMs) ? first.responseLatencyMs : null,
            secondLatencyMs: Number.isFinite(second?.responseLatencyMs) ? second.responseLatencyMs : null
          };
        });
        const completePairs = itemComparisons.filter(item => item.agreement !== null);
        const agreementCount = completePairs.filter(item => item.agreement).length;
        return {
          itemPairCount: itemComparisons.length,
          completePairCount: completePairs.length,
          agreementCount,
          disagreementCount: completePairs.length - agreementCount,
          withinSessionAgreementRate: completePairs.length ? Math.round(agreementCount / completePairs.length * 1000) / 1000 : null,
          itemComparisons,
          scoringStatus: "descriptive_only",
          interpretationNote: "توافق پاسخ‌ها فقط ثبات انتخاب در همین جلسه را توصیف می‌کند. چون همان محرک‌ها دوباره ارائه می‌شوند، یادآوری و اثر تمرین می‌توانند بر پاسخ دوم اثر بگذارند؛ این شاخص پایایی آزمون-بازآزمون، ویژگی پایدار شخصیت یا معیار تشخیصی نیست و ناسازگاری به‌تنهایی نشانه اختلال محسوب نمی‌شود."
        };
      })() : null;
      const selfReportSummary = roomNumber === 8 ? (() => {
        const selfReports = responses.filter(event => event.selfReportDimension);
        return {
          responseCount: selfReports.length,
          dimensions: selfReports.map(event => ({ dimension: event.selfReportDimension, timeframe: event.selfReportTimeframe || null, selectedLevel: event.selfReportLabel, selectedOption: event.selectedOption })),
          scoringStatus: "self_report_only",
          interpretationNote: "این موارد خوداظهاری کوتاه هستند و اندازه‌گیری عینی خواب، خستگی یا فشار روانی محسوب نمی‌شوند."
        };
      })() : null;
      const delayChoiceSummary = roomNumber === 17 ? (() => {
        const choices = responses.filter(event => event.responseType === "preference_choice");
        const optionCounts = { immediate: choices.filter(event => event.selectedPreference === 0).length, shortDelay: choices.filter(event => event.selectedPreference === 1).length, longDelay: choices.filter(event => event.selectedPreference === 2).length };
        const latencies = choices.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
        const conditions = new Set(startedTrials.map(event => event.conditionId).filter(Boolean));
        const positionCounts = { immediate: [0, 0, 0], shortDelay: [0, 0, 0], longDelay: [0, 0, 0] };
        const positionKeys = ["immediate", "shortDelay", "longDelay"];
        for (const trial of startedTrials) {
          if (!Array.isArray(trial.presentedOptionOrder)) continue;
          trial.presentedOptionOrder.forEach((canonicalIndex, position) => {
            if (positionKeys[canonicalIndex] && position >= 0 && position < 3) positionCounts[positionKeys[canonicalIndex]][position] += 1;
          });
        }
        const positionBalanceVerified = startedTrials.length === 12 && positionKeys.every(key => positionCounts[key].every(count => count === 4));
        return {
          conditionCount: conditions.size, trialCount: startedTrials.length, responseCount: choices.length,
          optionCounts, positionCounts, positionBalanceVerified, missingResponseCount: Math.max(0, startedTrials.length - choices.length),
          meanChoiceLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
          meanSelectedAmount: choices.length ? Math.round(choices.reduce((sum, event) => sum + Number(event.selectedAmount || 0), 0) / choices.length * 10) / 10 : null,
          meanPremiumVsImmediatePercent: choices.length ? Math.round(choices.reduce((sum, event) => sum + Number(event.premiumVsImmediatePercent || 0), 0) / choices.length * 10) / 10 : null,
          selectedDelayCounts: {
            immediate: choices.filter(event => event.selectedPreference === 0).length,
            shortDelay: choices.filter(event => event.selectedPreference === 1).length,
            longDelay: choices.filter(event => event.selectedPreference === 2).length
          },
          choiceTrace: choices.map(event => ({ conditionId: event.conditionId, selectedOptionLabel: event.selectedOptionLabel || null, selectedAmount: Number.isFinite(Number(event.selectedAmount)) ? Number(event.selectedAmount) : null, selectedDelay: event.selectedDelay || null, presentedPosition: Number.isInteger(event.presentedPosition) ? event.presentedPosition : null, canonicalOptionIndex: Number.isInteger(event.selectedPreference) ? event.selectedPreference : null, presentedOptionOrder: Array.isArray(event.presentedOptionOrder) ? event.presentedOptionOrder : null, premiumVsImmediatePercent: Number.isFinite(Number(event.premiumVsImmediatePercent)) ? Number(event.premiumVsImmediatePercent) : null })),
          hypotheticalOnly: true, scoringStatus: "not_scored",
          interpretationNote: "These are choices among hypothetical point amounts and delays only. They are not real rewards, a validated measure of impulsivity, or a clinical indicator; no diagnostic inference is supported."
        };
      })() : null;
      const responseSelectionSummary = roomNumber === 1 ? (() => {
        const goTrials = startedTrials.filter(event => event.rule !== "NO_GO");
        const noGoTrials = startedTrials.filter(event => event.rule === "NO_GO");
        const goResponses = responses.filter(event => event.rule !== "NO_GO");
        const noGoResponses = responses.filter(event => event.rule === "NO_GO");
        const goOmissions = roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response");
        const correctWithholding = roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "correct_withholding" && event.rule === "NO_GO");
        const goLatencies = goResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite).sort((a, b) => a - b);
        const mean = goLatencies.length ? goLatencies.reduce((sum, value) => sum + value, 0) / goLatencies.length : null;
        const median = goLatencies.length ? (goLatencies.length % 2 ? goLatencies[Math.floor(goLatencies.length / 2)] : Math.round((goLatencies[goLatencies.length / 2 - 1] + goLatencies[goLatencies.length / 2]) / 2)) : null;
        const goHits = goResponses.filter(event => event.correct === true).length;
        const commissionErrors = noGoResponses.filter(event => event.responseType === "commission_error_on_no_go" || event.correct === false).length;
        return {
          goTrialCount: goTrials.length,
          noGoTrialCount: noGoTrials.length,
          goResponseCount: goResponses.length,
          goHitCount: goHits,
          goIncorrectSelectionCount: goResponses.filter(event => event.correct === false).length,
          goOmissionCount: goOmissions.length,
          noGoCommissionErrorCount: commissionErrors,
          correctWithholdingCount: correctWithholding.length,
          goHitRate: goTrials.length ? Math.round(goHits / goTrials.length * 1000) / 1000 : null,
          goOmissionRate: goTrials.length ? Math.round(goOmissions.length / goTrials.length * 1000) / 1000 : null,
          noGoCommissionRate: noGoTrials.length ? Math.round(commissionErrors / noGoTrials.length * 1000) / 1000 : null,
          correctWithholdingRate: noGoTrials.length ? Math.round(correctWithholding.length / noGoTrials.length * 1000) / 1000 : null,
          goResponseWindowMs: 1800,
          noGoWithholdingWindowMs: 1200,
          goResponseLatencyMedianMs: median,
          goResponseLatencyMeanMs: mean === null ? null : Math.round(mean),
          scheduleIntegrity: goTrials.length === 9 && noGoTrials.length === 3 ? "expected_3_to_1_go_no_go_mix" : "incomplete_or_unexpected_mix",
          scoringStatus: "descriptive_only",
          interpretationNote: "این شاخص‌ها فقط عملکرد همین تکلیف کوتاه را توصیف می‌کنند؛ ابزار تشخیصی یا سنجش قطعی ویژگی شخصیتی نیستند."
        };
      })() : null;
      const responseInhibitionSummary = roomNumber === 15 ? (() => {
        const goTrials = startedTrials.filter(event => event.responseInhibitionTrialType === "go");
        const noGoTrials = startedTrials.filter(event => event.responseInhibitionTrialType === "no_go");
        const goResponses = responses.filter(event => event.responseInhibitionTrialType === "go");
        const noGoResponses = responses.filter(event => event.responseInhibitionTrialType === "no_go");
        const goLatencies = goResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
        const mean = goLatencies.length ? goLatencies.reduce((sum, value) => sum + value, 0) / goLatencies.length : null;
        return {
          goTrialCount: goTrials.length, noGoTrialCount: noGoTrials.length,
          goHitCount: goResponses.filter(event => event.correct === true).length,
          goIncorrectSelectionCount: goResponses.filter(event => event.correct === false).length,
          goOmissionCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length,
          noGoCommissionErrorCount: noGoResponses.filter(event => event.correct === false).length,
          correctWithholdingCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseInhibitionTrialType === "no_go").length,
          goHitRate: goTrials.length ? Math.round(goResponses.filter(event => event.correct === true).length / goTrials.length * 1000) / 1000 : null,
          goOmissionRate: goTrials.length ? Math.round(roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_go_response").length / goTrials.length * 1000) / 1000 : null,
          noGoCommissionRate: noGoTrials.length ? Math.round(noGoResponses.filter(event => event.correct === false).length / noGoTrials.length * 1000) / 1000 : null,
          correctWithholdingRate: noGoTrials.length ? Math.round(roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseInhibitionTrialType === "no_go").length / noGoTrials.length * 1000) / 1000 : null,
          goResponseCount: goResponses.length,
          noGoResponseCount: noGoResponses.length,
          goResponseWindowMs: 1800,
          noGoWithholdingWindowMs: 1000,
          goResponseLatencyMedianMs: goLatencies.length ? (() => { const sorted = [...goLatencies].sort((a, b) => a - b); const middle = Math.floor(sorted.length / 2); return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2); })() : null,
          goResponseLatencyMeanMs: mean === null ? null : Math.round(mean),
          goResponseLatencyStandardDeviationMs: mean === null ? null : Math.round(Math.sqrt(goLatencies.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / goLatencies.length)),
          noGoRate: startedTrials.length ? Math.round(noGoTrials.length / startedTrials.length * 1000) / 1000 : null,
          scheduleIntegrity: goTrials.length === 20 && noGoTrials.length === 10 ? "expected_2_to_1_go_no_go_mix" : "incomplete_or_unexpected_mix",
          interpretationNote: "Descriptive prototype counts only; trial count, response window and task parameters are not clinically validated."
        };
      })() : null;
      const responseLatencySummary = roomNumber === 14 ? (() => {
        const rawLatencyResponses = responses.filter(event => ["simple", "choice"].includes(event.responseLatencyTrialType) && Number.isFinite(event.responseLatencyMs));
        const latencyResponses = rawLatencyResponses.filter(event => event.timingQualityEligible === true);
        const valuesFor = type => latencyResponses.filter(event => event.responseLatencyTrialType === type).map(event => Number(event.responseLatencyMs)).sort((a, b) => a - b);
        const rawValuesFor = type => rawLatencyResponses.filter(event => event.responseLatencyTrialType === type).map(event => Number(event.responseLatencyMs)).sort((a, b) => a - b);
        const stats = values => {
          if (!values.length) return { count: 0, medianMs: null, meanMs: null, standardDeviationMs: null };
          const middle = Math.floor(values.length / 2);
          const medianMs = values.length % 2 ? values[middle] : Math.round((values[middle - 1] + values[middle]) / 2);
          const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
          return { count: values.length, medianMs, meanMs: Math.round(mean), standardDeviationMs: Math.round(Math.sqrt(values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length)) };
        };
        const presented = roomEvents.filter(event => event.type === "ASSESSMENT_STIMULUS_PRESENTED");
        const onsetLateness = presented.map(event => Number(event.stimulusOnsetLatenessMs)).filter(Number.isFinite);
        const catchTrials = startedTrials.filter(event => event.responseLatencyTrialType === "catch");
        const catchResponses = responses.filter(event => event.responseLatencyTrialType === "catch");
        const anticipatory = roomEvents.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE");
        return {
          simple: stats(valuesFor("simple")), choice: stats(valuesFor("choice")),
          rawSimple: stats(rawValuesFor("simple")), rawChoice: stats(rawValuesFor("choice")),
          rawValidResponseCount: rawLatencyResponses.length,
          timingEligibleResponseCount: latencyResponses.length,
          timingExcludedResponseCount: rawLatencyResponses.length - latencyResponses.length,
          timingEligibleRule: "فقط پاسخ‌هایی وارد شاخص اصلی می‌شوند که تأخیر ثبت‌شدهٔ نمایش حداکثر ۱۰۰ میلی‌ثانیه باشد و صفحه هم هنگام نمایش محرک و هم هنگام پاسخ در حالت قابل‌مشاهده باشد.",
          catchTrialCount: catchTrials.length,
          catchFalseAlarmCount: catchResponses.filter(event => event.correct === false).length,
          correctCatchWithholdingCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseLatencyTrialType === "catch").length,
          omittedResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_response_timeout").length,
          anticipatoryResponseCount: anticipatory.length,
          foreperiodCounts: Object.fromEntries([700, 900, 1200, 1600].map(value => [String(value), startedTrials.filter(event => event.foreperiodMs === value).length])),
          stimulusPresentationCount: presented.length,
          meanStimulusOnsetLatenessMs: onsetLateness.length ? Math.round(onsetLateness.reduce((sum, value) => sum + value, 0) / onsetLateness.length) : null,
          stimulusOnsetOver100MsCount: onsetLateness.filter(value => value > 100).length,
          hiddenDocumentPresentationCount: presented.filter(event => event.documentVisibilityAtPresentation === "hidden").length,
          deviceTimingCalibration: "not_calibrated",
          timingQuality: onsetLateness.length === presented.length && onsetLateness.length > 0 && onsetLateness.every(value => value <= 100) && presented.every(event => event.documentVisibilityAtPresentation !== "hidden") ? "within_provisional_100ms_threshold" : "review_required_or_incomplete",
          timingThresholdNote: "آستانهٔ ۱۰۰ میلی‌ثانیه فقط معیار کنترل فنی اولیه است، نه حد بالینی معتبر. زمان نمایش واقعی پیکسل و تأخیر لمس/ماوس دستگاه کالیبره نشده‌اند؛ بنابراین حتی زمان‌های پذیرفته‌شده نیز تقریبی‌اند."
        };
      })() : null;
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
          accuracyRate: scored.length ? Math.round(scored.filter(event => event.correct).length / scored.length * 1000) / 1000 : null,
          scenarioResponses: qualityResponses.map(event => ({
            scenarioId: event.uncertaintyScenarioId ?? null,
            prompt: event.uncertaintyPrompt ?? null,
            evidence: event.uncertaintyEvidence ?? [],
            selectedChoice: event.uncertaintyChoiceLabel ?? null,
            expectedChoice: event.uncertaintyExpectedLabel ?? null,
            correct: event.correct,
            confidenceRating: confidenceEvents.find(confidence => confidence.uncertaintyScenarioId === event.uncertaintyScenarioId)?.confidenceRating ?? null,
            responseLatencyMs: event.responseLatencyMs ?? null
          })),
          confidenceAccuracyByLevel: Object.fromEntries(["low", "moderate", "high"].map(level => {
            const levelEvents = qualityConfidence.filter(event => event.confidenceLabel === level && typeof event.correct === "boolean");
            return [level, {
              count: levelEvents.length,
              accuracyRate: levelEvents.length ? Math.round(levelEvents.filter(event => event.correct).length / levelEvents.length * 1000) / 1000 : null
            }];
          }))
        }];
      })) : null;
      const spatialPlanningSummary = roomNumber === 4 ? (() => {
        const paths = responses.filter(event => event.responseType === "spatial_path_completion" && event.pathValid === true);
        const mean = key => paths.length ? Math.round(paths.reduce((sum, event) => sum + (Number(event[key]) || 0), 0) / paths.length * 100) / 100 : null;
        const actualSteps = paths.reduce((sum, event) => sum + (Number(event.routeLength) || 0), 0);
        const optimalSteps = paths.reduce((sum, event) => sum + (Number(event.optimalRouteLength) || 0), 0);
        return {
          completedPathCount: paths.length,
          distinctMazeCount: new Set(paths.map(event => event.mazeId).filter(Boolean)).size,
          mazeIds: [...new Set(paths.map(event => event.mazeId).filter(Boolean))],
          attemptedPathCount: startedTrials.length,
          routeCompletionRate: startedTrials.length ? Math.round(paths.length / startedTrials.length * 1000) / 1000 : null,
          meanRouteLength: mean("routeLength"),
          meanOptimalRouteLength: mean("optimalRouteLength"),
          meanDetourCount: mean("detourCount"),
          meanResponseLatencyMs: mean("responseLatencyMs"),
          routeEfficiencyPercent: actualSteps > 0 ? Math.round(optimalSteps / actualSteps * 1000) / 10 : null,
          scoringStatus: "descriptive_only",
          interpretationNote: "تعداد گام‌ها، مسیرهای تکمیل‌شده و زمان اجرا فقط توصیف عملکرد در همین تکلیف هستند؛ این شاخص‌ها معیار هنجاری یا تشخیصی نیستند."
        };
      })() : null;
      const repeatedCheckingSummary = roomNumber === 5 ? (() => {
        const reviews = roomEvents.filter(event => event.type === "ASSESSMENT_EVIDENCE_CARD_VIEWED");
        const rechecks = roomEvents.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK");
        const byTrial = new Map();
        for (const event of reviews) {
          const key = Number(event.trialIndex) || 0;
          const state = byTrial.get(key) || { uniqueCards: 0, views: 0 };
          state.uniqueCards = Math.max(state.uniqueCards, Number(event.uniqueCardsViewed) || 0);
          state.views += 1;
          byTrial.set(key, state);
        }
        const reviewedTrials = [...byTrial.values()];
        const cardViewCounts = Object.fromEntries(["معیار تصمیم", "داده‌های اصلی", "اطلاعات تکمیلی"].map(label => [label, reviews.filter(event => event.cardLabel === label).length]));
        return {
          totalReviewActions: reviews.length,
          cardViewCounts,
          uniqueEvidenceCardCount: new Set(reviews.map(event => event.cardIndex)).size,
          fullyReviewedTrialCount: reviewedTrials.filter(item => item.uniqueCards >= 3).length,
          meanReviewActionsPerTrial: reviewedTrials.length ? Math.round(reviews.length / reviewedTrials.length * 100) / 100 : null,
          explicitRecheckCount: rechecks.length,
          scenarioResponses: responses.filter(event => event.evidenceScenarioId).map(event => ({
            scenarioId: event.evidenceScenarioId,
            question: event.evidenceQuestion,
            selectedChoice: event.evidenceChoiceLabel,
            expectedChoice: event.evidenceExpectedLabel,
            correct: event.correct === true,
            cardsViewed: event.evidenceCardLabels || [],
            viewCount: Number(event.evidenceCardViewCount) || 0
          })),
          scoringStatus: "descriptive_only",
          interpretationNote: "تعداد بازبینی و پوشش کارت‌ها ثبت می‌شود؛ بازبینی بیشتر به‌تنهایی نشانه اختلال یا مشکل بالینی نیست."
        };
      })() : null;
      const ambiguityProcessingSummary = roomNumber === 6 ? (() => {
        const inspections = roomEvents.filter(event => event.type === "ASSESSMENT_AMBIGUITY_CLUE_INSPECTED");
        const byTrial = new Map();
        for (const event of inspections) {
          const key = Number(event.trialIndex) || 0;
          const state = byTrial.get(key) || new Set();
          state.add(Number(event.clueIndex));
          byTrial.set(key, state);
        }
        const acknowledged = responses.filter(event => event.responseType === "uncertainty_acknowledged").length;
        const interpreted = responses.filter(event => event.responseType === "choice_under_ambiguity").length;
        const scenarioGroups = new Map();
        for (const response of responses.filter(event => event.ambiguityScenarioId)) {
          const scenario = scenarioGroups.get(response.ambiguityScenarioId) || {
            scenarioId: response.ambiguityScenarioId, prompt: response.ambiguityPrompt ?? null,
            selectedInterpretations: [], clueDescriptions: []
          };
          scenario.selectedInterpretations.push(response.ambiguityChoiceLabel ?? "ثبت‌نشده");
          scenarioGroups.set(response.ambiguityScenarioId, scenario);
        }
        for (const inspection of inspections.filter(event => event.ambiguityScenarioId)) {
          const scenario = scenarioGroups.get(inspection.ambiguityScenarioId) || {
            scenarioId: inspection.ambiguityScenarioId, prompt: null,
            selectedInterpretations: [], clueDescriptions: []
          };
          if (inspection.clueDescription && !scenario.clueDescriptions.includes(inspection.clueDescription)) scenario.clueDescriptions.push(inspection.clueDescription);
          scenarioGroups.set(inspection.ambiguityScenarioId, scenario);
        }
        return {
          scenarioCount: scenarioGroups.size,
          scenarioSummaries: [...scenarioGroups.values()],
          clueInspectionCount: inspections.length,
          uniqueClueCount: new Set(inspections.map(event => event.clueIndex)).size,
          fullyInspectedTrialCount: [...byTrial.values()].filter(items => items.size >= 3).length,
          uncertaintyAcknowledgedCount: acknowledged,
          interpretationChoiceCount: interpreted,
          responseCount: responses.length,
          scoringStatus: "not_scored",
          interpretationNote: "این بخش برداشت و انتخاب فرد در موقعیت ناقص را ثبت می‌کند؛ پاسخ درست یا غلط و تفسیر تشخیصی برای آن تعریف نشده است."
        };
      })() : null;
      assessmentRoomSummary[roomId] = {
        title: entry?.roomName ?? null,
        roomTitleFa: roomTitleFa[roomNumber],
        behavioralFocusFa: behavioralFocusFa[roomNumber],
        measurementBoundaryFa: "این اتاق فقط رفتار ثبت‌شده در همین تکلیف را توصیف می‌کند؛ شاخص آن به‌تنهایی تشخیص یا ویژگی پایدار شخص را ثابت نمی‌کند.",
        behavioralSignals: behavioralRoomSummaries[roomId]?.behavioralSignals ?? null,
        startedTrialCount: new Set(startedTrials.map(event => event.trialIndex).filter(Number.isFinite)).size,
        informationQualitySummary,
        spatialPlanningSummary,
        repeatedCheckingSummary,
        sustainedAttentionSummary,
        responseSelectionSummary,
        decisionConsistencySummary,
        ambiguityProcessingSummary,
        socialInterpretationSummary,
        selfReportSummary,
        responseLatencySummary,
        responseInhibitionSummary,
        approachAvoidanceSummary,
        delayChoiceSummary,
        responsePatternSummary,
        cognitiveFlexibilitySummary,
        dividedAttentionSummary,
        integratedConsistencySummary,
        confidenceRatingCount: confidenceEvents.length,
        flankerConditionSummary: roomNumber === 11 ? Object.fromEntries(["congruent", "incongruent", "neutral"].map(condition => {
          const conditionResponses = responses.filter(event => event.distractorCondition === condition);
          const conditionLatencies = conditionResponses.map(event => Number(event.responseLatencyMs)).filter(Number.isFinite);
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
        withheldResponses: roomEvents.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
        recheckCount: roomEvents.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK").length,
        prematureResponseCount: roomEvents.filter(event => event.type === "ASSESSMENT_PREMATURE_RESPONSE" || event.type === "ASSESSMENT_PREMATURE_SECONDARY_RESPONSE").length,
        meanStimulusDelayMs: (() => {
          const delays = roomEvents.filter(event => event.type === "ASSESSMENT_STIMULUS_PRESENTED").map(event => Number(event.stimulusDelayMs)).filter(Number.isFinite);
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
      .filter(Number.isFinite);
    const crossRoomSummary = {
      completedRoomCount: completedRooms.length,
      expectedRoomCount: 20,
      trialOutcomeCount: allAssessmentOutcomes.length,
      scoredOutcomeCount: scoredAssessmentOutcomes.length,
      correctResponses: scoredAssessmentOutcomes.filter(event => event.correct).length,
      incorrectResponses: scoredAssessmentOutcomes.filter(event => !event.correct).length,
      unscoredOutcomes: allAssessmentOutcomes.filter(event => event.correct === null || event.correct === undefined).length,
      withheldResponses: events.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length,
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

    const specialistReportEn = {
      schemaVersion: 2,
      language: "en",
      title: "YOL Specialist Assessment Report",
      purpose: "Structured description of observed task behavior for clinician review.",
      interpretationBoundary: "This report is not a diagnosis, does not estimate disorder probability, and must not be used as a standalone diagnostic instrument. Task-level patterns require clinical context and validated assessment tools.",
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
        collected: [],
        notAssessed: [
          "device and input-method latency",
          "screen size, display conditions and audio conditions",
          "visual acuity, contrast sensitivity and color-vision differences",
          "motor limitations, tremor, pain and touch precision",
          "environmental noise and interruptions",
          "task-language comprehension, education and accessibility needs",
          "fatigue, sleep, and prior task familiarity",
          "medications or substances that may affect alertness or response speed"
        ],
        interpretationNote: "These factors were not measured in this session and must not be assumed absent. Clinicians should consider them before interpreting response accuracy or latency."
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
      observedBehavior: "Rooms 01–20 use a shared assessment runtime with task-specific prototype activities. The recorded task labels identify the activity presented; they do not establish validated measurement of the named cognitive or psychological constructs. Counts, accuracy and latency are descriptive observations only, and the prototypes are not clinically validated instruments.",
      scopeLimitations: [
        "All 20 rooms now follow an assessment-only route; the shared runtime is an engineering prototype, not a standardized clinical battery.",
        "Task labels describe the activity presented and do not establish measurement of a disorder or clinical construct.",
        "No room output is a diagnosis or a validated disorder probability; professional review and independently validated instruments are required."
      ]
    };

    const specialistReportFa = {
      schemaVersion: 2,
      language: "fa-IR",
      title: "گزارش توصیفی ارزیابی YOL",
      scope: "ثبت و خلاصه‌سازی توصیفی عملکرد در ۲۰ اتاق ارزیابی؛ بدون تشخیص یا توصیه درمانی.",
      observationMethodFa: "مکث روی هدف بر اساس قرارگرفتن شیء در مرکز دید دوربین بازی ثبت می‌شود؛ این روش ردیابی چشم یا اندازه‌گیری نگاه واقعی نیست.",
      interpretationBoundary: "این گزارش ابزار تشخیص مستقل نیست. شاخص‌ها فقط توصیف عملکرد در تکالیف نمونه هستند و باید در کنار اطلاعات بالینی و ابزارهای معتبر بررسی شوند.",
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
      dataQuality,
      contextAndConfounders: {
        collectionStatus: "not_systematically_collected",
        collected: [],
        notAssessed: [
          "تأخیر ناشی از دستگاه و روش ورود پاسخ",
          "اندازه صفحه‌نمایش و شرایط نمایش یا صدا",
          "حدت بینایی، حساسیت به کنتراست و تفاوت در تشخیص رنگ",
          "محدودیت حرکتی، لرزش، درد و دقت لمس صفحه",
          "نویز محیطی و وقفه‌ها",
          "درک زبان تکلیف، سطح تحصیلات و نیازهای دسترس‌پذیری",
          "خستگی، خواب و آشنایی قبلی با تکلیف",
          "داروها یا موادی که ممکن است هوشیاری یا سرعت پاسخ را تغییر دهند"
        ],
        interpretationNote: "این عوامل در این جلسه اندازه‌گیری نشده‌اند و نباید نبود آن‌ها فرض شود؛ متخصص باید پیش از تفسیر دقت یا زمان پاسخ، این عوامل را در نظر بگیرد."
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