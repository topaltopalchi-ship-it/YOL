/**
 * Controlled, optional gameplay challenge protocols for the YOL clinic panel.
 * These protocols describe observable gameplay changes; they do not diagnose
 * aggression, stress, ADHD, or any other clinical condition.
 */
export const CLINICAL_CHALLENGE_PROTOCOLS = [
  {
    id: "movement-adaptation",
    title: "سازگاری با کاهش سرعت حرکت",
    purpose: "مقایسهٔ عملکرد پایه با یک کاهش موقت و آشکار سرعت حرکت",
    phases: ["baseline", "challenge", "recovery"],
    configuration: { speedMultiplier: 0.75, durationMs: 12000 },
    measures: ["movementInputCount", "movementDistance", "completionTimeMs", "unplannedStops", "taskErrors"],
    safety: "بازیکن پیشاپیش از وجود چالش حرکتی مطلع باشد؛ امکان رد کردن و توقف وجود داشته باشد."
  },
  {
    id: "frustration-recovery",
    title: "واکنش به مانع و بازیابی",
    purpose: "بررسی تغییر روش پس از مانع قابل‌حل و بازخورد روشن",
    phases: ["baseline", "challenge", "recovery"],
    configuration: { retryAllowed: true, forcedFailure: false },
    measures: ["retryDelayMs", "repeatedFailedActions", "strategySwitches", "optionalBreak"],
    safety: "از شکست اجباری، تنبیه، محتوای تحقیرآمیز یا محرک‌های آزاردهنده استفاده نشود."
  },
  {
    id: "attention-clues",
    title: "توجه به سرنخ‌ها",
    purpose: "مقایسهٔ بررسی سرنخ‌های مرتبط و عوامل غیرمرتبط در یک معمای ثابت",
    phases: ["baseline", "challenge"],
    configuration: { relevantClues: 3, distractors: 3 },
    measures: ["relevantCluesInspected", "missedClues", "irrelevantInteractions", "taskAccuracy", "completionTimeMs"],
    safety: "سختی مرحله، اندازهٔ متن و دسترس‌پذیری باید ثابت و قابل تنظیم باشد."
  },
  {
    id: "speed-accuracy",
    title: "تعادل سرعت و دقت",
    purpose: "مقایسهٔ زمان پاسخ و صحت انتخاب در شرایط عادی و زمان محدودِ ملایم",
    phases: ["baseline", "challenge", "recovery"],
    configuration: { timeLimitMs: 30000 },
    measures: ["reactionTimeMs", "taskAccuracy", "timeoutCount", "postChallengeAccuracy"],
    safety: "محدودیت زمانی قابل رد کردن باشد و برای افراد حساس، حالت بدون زمان‌سنج ارائه شود."
  },
  {
    id: "ambiguity-flexibility",
    title: "ابهام و انعطاف در حل مسئله",
    purpose: "بررسی استفاده از اطلاعات تازه و تغییر راه‌حل پس از بازخورد",
    phases: ["baseline", "challenge"],
    configuration: { alternativeSolutions: 2, feedbackEnabled: true },
    measures: ["clueReviewCount", "strategySwitches", "repeatedFailedActions", "helpRequests"],
    safety: "از رفتارها انگیزه یا ویژگی شخصیتی قطعی استنباط نشود."
  },
  {
    id: "optional-pressure-checkin",
    title: "خودگزارش‌دهی فشار",
    purpose: "ثبت اختیاری احساس فشار از زبان خود بازیکن و مقایسه با عملکرد",
    phases: ["baseline", "challenge", "recovery"],
    configuration: { selfReportScaleMin: 0, selfReportScaleMax: 10 },
    measures: ["selfReportedPressure", "reactionTimeMs", "taskAccuracy", "recoveryTimeMs"],
    safety: "پاسخ اختیاری، قابل رد کردن و جدا از تشخیص بالینی باشد؛ به بازیکن امکان توقف داده شود."
  }
];

export function compareChallengePhases(events = [], challengeId) {
  const valid = Array.isArray(events) ? events.filter(event => event?.challengeId === challengeId) : [];
  const phases = ["baseline", "challenge", "recovery"];
  const summary = {};
  for (const phase of phases) {
    const rows = valid.filter(event => event.phase === phase);
    const numeric = key => rows.map(event => event[key]).filter(value => Number.isFinite(value));
    const mean = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null;
    summary[phase] = {
      eventCount: rows.length,
      meanReactionTimeMs: mean(numeric("reactionTimeMs")),
      meanCompletionTimeMs: mean(numeric("completionTimeMs")),
      meanTaskAccuracy: mean(numeric("taskAccuracy")),
      movementInputCount: numeric("movementInputCount").reduce((sum, value) => sum + value, 0),
      missedClues: numeric("missedClues").reduce((sum, value) => sum + value, 0),
      selfReportedPressure: mean(numeric("selfReportedPressure"))
    };
  }
  return {
    challengeId,
    phases: summary,
    status: valid.length ? "DESCRIPTIVE_DATA_AVAILABLE" : "NO_CHALLENGE_EVENTS",
    note: "مقایسهٔ توصیفی عملکرد در این تکلیف است؛ نتیجه تشخیص شخصیت، استرس یا اختلال نیست."
  };
}
