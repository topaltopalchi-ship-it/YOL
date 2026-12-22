/**
 * Expanded descriptive behavioral metrics for clinician-supported review.
 * These are gameplay observations, not validated symptom scores or diagnoses.
 */
export class ClinicalBehaviorMetrics {
  constructor(events = []) {
    this.events = Array.isArray(events) ? events : [];
  }

  analyze() {
    const events = this.events;
    const count = (predicate) => events.filter(predicate).length;
    const type = (e) => String(e?.type || "").toUpperCase();
    const number = (e, key) => { const raw = e?.[key]; return raw === null || raw === undefined || raw === "" ? null : (Number.isFinite(Number(raw)) ? Number(raw) : null); };
    const hasTime = (e) => number(e, "reactionTimeMs") !== null && number(e, "reactionTimeMs") >= 0;
    const decision = (e) => /CHOICE|DECISION|ACTION|BUTTON_PRESS|EXIT_CHECKED|PATH_CHOICE/.test(type(e));
    const inspection = (e) => /INSPECTED|EVIDENCE|CLUE_INSPECTED|SOURCE_CHECKED|OBJECT_LOOK_END/.test(type(e));
    const check = (e) => /RECHECK|REPEAT|REPEATED|CHECKED|REVISIT/.test(type(e)) || Number(e?.attempt) > 1;
    const fastActions = events.filter(e => decision(e) && hasTime(e) && number(e, "reactionTimeMs") < 1200);
    const timedDecisions = events.filter(e => decision(e) && hasTime(e));
    const repeatedEvents = events.filter(check);
    const failures = count(e => type(e) === "FAILURE" || type(e).endsWith("_FAILURE"));
    const retries = count(e => /RETRY/.test(type(e)));
    const backtracks = count(e => /PATH_RETURN|BACKTRACK|RETREAT/.test(type(e)) || Number(e?.retreatCount) > 0);
    const missed = count(e => /CLUE_MISSED|MISSED_CLUE/.test(type(e)));
    const inspections = count(inspection);
    const actionWithoutInspection = count(e => /ACTION_WITHOUT_INSPECTION/.test(type(e)));
    const distinctRepeatedTargets = new Set(repeatedEvents.map(e => e.objectId || e.targetId).filter(Boolean)).size;
    const avg = (values) => values.length ? Math.round(values.reduce((a,b)=>a+b,0) / values.length) : null;
    const timedValues = timedDecisions.map(e => number(e, "reactionTimeMs")).filter(v => v !== null);
    const eventCountsByRoom = {};
    for (const e of events) {
      const room = e?.roomId || "UNKNOWN";
      eventCountsByRoom[room] = (eventCountsByRoom[room] || 0) + 1;
    }
    const goldenKeyEvents = events.filter(e => e?.type === "ROOM_GOLDEN_KEY_CHALLENGE_ANSWERED");
    const goldenKeyCorrect = goldenKeyEvents.filter(e => e.correct === true).length;
    const goldenKeyTimed = goldenKeyEvents.map(e => number(e, "reactionTimeMs")).filter(v => v !== null && v >= 0);
    const goldenKeyByRoom = {};
    for (const event of goldenKeyEvents) {
      const roomId = event.roomId || "UNKNOWN";
      if (!goldenKeyByRoom[roomId]) goldenKeyByRoom[roomId] = { answered:0, correct:0 };
      goldenKeyByRoom[roomId].answered++;
      if (event.correct === true) goldenKeyByRoom[roomId].correct++;
    }
    const quality = {
      eventCount: events.length,
      timedDecisionCount: timedDecisions.length,
      roomsObserved: Object.keys(eventCountsByRoom).filter(k => k !== "UNKNOWN").length,
      eventCoverage: events.length >= 20 ? "MORE_DATA_AVAILABLE" : "LIMITED_DATA",
      note: events.length < 20
        ? "نمونه رویدادها کم است؛ الگوها را با احتیاط تفسیر کنید."
        : "تعداد رویدادها برای توصیف الگو بیشتر است، اما اعتبار بالینی همچنان نیازمند بررسی مستقل است."
    };
    return {
      schemaVersion: 1,
      purpose: "DESCRIPTIVE_CLINICIAN_SUPPORT_ONLY",
      impulsivityAndActionPacing: {
        veryFastDecisions: fastActions.length,
        timedDecisions: timedDecisions.length,
        veryFastDecisionRatePercent: timedDecisions.length ? Math.round(fastActions.length / timedDecisions.length * 100) : null,
        actionsWithoutRecordedInspection: actionWithoutInspection,
        averageDecisionReactionMs: avg(timedValues),
        interpretation: "سرعت و ترتیب کنش‌های ثبت‌شده در بازی؛ زمان کوتاه به‌تنهایی به معنی تکانشگری یا ADHD نیست."
      },
      attentionAndClueReview: {
        missedClues: missed,
        recordedInspections: inspections,
        actionWithoutInspection,
        interpretation: "بررسی سرنخ‌های ثبت‌شده؛ ممکن است از پیچیدگی مرحله، آشنایی، صفحه‌نمایش یا خستگی تأثیر بگیرد."
      },
      repetitiveCheckingAndUncertainty: {
        repeatedCheckEvents: repeatedEvents.length,
        distinctRepeatedTargets,
        backtracks,
        rechecksWithoutRecordedNewInformation: count(e => check(e) && e.newInformationSinceLastCheck === false),
        interpretation: "تکرار بررسی و برگشت در بازی؛ داده کلیک‌ها انگیزه فرد یا وجود وسواس را مشخص نمی‌کند."
      },
      stressAndRecovery: {
        failures,
        retries,
        failuresPerRetryOpportunity: failures + retries ? Number((failures / (failures + retries)).toFixed(2)) : null,
        decisionsAfterFailure: count(e => e.afterFailure === true),
        interpretation: "رفتار هنگام دشواری بازی؛ معادل سنجش معتبر استرس یا اختلال اضطرابی نیست."
      },
      avoidanceAndThreatResponse: {
        retreatEvents: backtracks,
        threatChecks: count(e => /THREAT_CHECKED|PATH_SCARE|THREAT_INSPECTED/.test(type(e))),
        blockedExits: count(e => /EXIT_BLOCKED$/.test(type(e))),
        interpretation: "رفتار در موقعیت‌های خاص بازی؛ اجتناب بالینی فقط با تعریف محرک و ارزیابی مناسب قابل بررسی است."
      },
      goldenKeyChallenges: {
        answered: goldenKeyEvents.length,
        correctResponses: goldenKeyCorrect,
        accuracyPercent: goldenKeyEvents.length ? Math.round(goldenKeyCorrect / goldenKeyEvents.length * 100) : null,
        averageReactionTimeMs: avg(goldenKeyTimed),
        roomsWithResponses: Object.keys(goldenKeyByRoom).filter(id => id !== "UNKNOWN").length,
        byRoom: goldenKeyByRoom,
        interpretation: "عملکرد در معماهای اختصاصی کلیدهای طلایی؛ شاخص عملکرد همین تکلیف‌هاست و نمره تشخیصی یا روان‌سنجی معتبر نیست."
      },
      decisionFlexibility: {
        choiceSwitches: events.reduce((sum,e)=>sum+(Number(e?.choiceSwitches)||0)+(Number(e?.switchCount)||0),0),
        strategyChangeEvents: count(e => /STRATEGY_CHANGE|STRATEGY_CHANGED/.test(type(e))),
        interpretation: "تغییر مسیر یا راهبرد ثبت‌شده؛ تغییر زیاد یا کم به‌تنهایی خوب یا بد محسوب نمی‌شود."
      },
      dataQuality: quality,
      limitations: [
        "این خروجی ابزار تشخیص، احتمال ابتلا یا نمره بالینی اعتبارسنجی‌شده نیست.",
        "برای ارزیابی ADHD، OCD یا اضطراب، مصاحبه و ابزارهای استاندارد متناسب با سن و زبان و نظر متخصص لازم است.",
        "زمان واکنش تحت تأثیر دستگاه، تأخیر لمس، آشنایی با بازی، سن، خستگی و شرایط محیطی است.",
        "نبود یک رویداد ثبت‌شده به معنی نبود آن رفتار نیست؛ پوشش ثبت باید جداگانه بررسی شود.",
        "پاسخ درست یا نادرست در معماهای کلید طلایی فقط عملکرد در همان تکلیف را توصیف می‌کند و به‌تنهایی نشانه اختلال نیست."
      ]
    };
  }
}
