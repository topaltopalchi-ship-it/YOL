const OBSERVATION_LIMIT = "این خروجی توصیف رفتار در بازی است؛ تشخیص یا برچسب قطعی شخصیت نیست.";

function makeObservation(id, label, evidence, interpretation, sampleSize) {
  const n = evidence.length;
  const confidence = n >= 5 ? "moderate" : n >= 2 ? "early" : "insufficient";
  return {
    id, label, status: n ? "observed" : "not_observed", confidence, sampleSize, evidence,
    interpretation: n ? interpretation : "در این نشست شواهد کافی برای توصیف این الگو ثبت نشد."
  };
}

/** Pure, cautious summary of gameplay events. No clinical labels or side effects. */
export class BehaviorProfile {
  static build(events = []) {
    const source = Array.isArray(events) ? events.filter(event => event && typeof event === "object") : [];
    const isInteraction = event => ["OBJECT_INTERACTION", "CLUE_INSPECTED", "ROOM_EVIDENCE_INSPECTED", "DECISION_POINT_INSPECTED"].includes(event.type);
    const interactionEvents = source.filter(isInteraction);
    const uniqueInteractions = new Set(interactionEvents.map(event => event.objectId).filter(Boolean)).size;
    const revisits = source.filter(event => event.type === "ROOM_EVIDENCE_REVISITED" || Number(event.attempt) > 1 || /RECHECK|REPEAT|REPEATED/i.test(String(event.type || "")));
    const strategySwitches = source.filter(event => Number(event.choiceSwitches) > 0 || Number(event.switchCount) > 0 || ["HYPOTHESIS_CHANGED", "CHOICE_SWITCHED"].includes(event.type));
    const failures = source.filter(event => event.type === "FAILURE");
    const retries = source.filter(event => ["RETRY_AFTER_FAILURE", "ROOM_RETRY"].includes(event.type));
    const decisions = source.filter(event => /CHOICE|DECISION|PATH_CHOICE|EXIT_CHECKED/.test(String(event.type || "")));
    const timedDecisions = decisions.filter(event => Number.isFinite(Number(event.reactionTimeMs)) && event.reactionTimeMs !== null && event.reactionTimeMs !== "" && Number(event.reactionTimeMs) >= 0);
    const help = source.filter(event => ["HELP_REQUEST", "HELP_SEEKING"].includes(event.type));
    const companionFollow = source.filter(event => event.choice === "FOLLOW_COMPANION" || event.firstChoice === "FOLLOW_COMPANION");
    const independent = source.filter(event => event.choice === "GO_ALONE" || event.firstChoice === "GO_ALONE" || event.type === "SELF_DIRECTED_SEARCH");

    const observations = [
      makeObservation("exploration", "کاوش و بررسی محیط", interactionEvents.map(event => ({ type: event.type, roomId: event.roomId ?? null, objectId: event.objectId ?? null })), `در ${uniqueInteractions} عنصر یکتا تعامل ثبت شد. این مقدار فقط کاوش ثبت‌شده در همین بازی را توصیف می‌کند.`, interactionEvents.length),
      makeObservation("evidence_review", "بازبینی شواهد", revisits.map(event => ({ type: event.type, roomId: event.roomId ?? null, objectId: event.objectId ?? null, attempt: event.attempt ?? null })), `در ${revisits.length} رویداد، نشانه‌ای از بررسی تکراری یا بازگشت به شواهد ثبت شد؛ تکرار لزوماً به معنای تردید یا اضطراب نیست.`, revisits.length),
      makeObservation("strategy_revision", "تغییر مسیر یا راهبرد", strategySwitches.map(event => ({ type: event.type, roomId: event.roomId ?? null, choice: event.choice ?? null, choiceSwitches: event.choiceSwitches ?? event.switchCount ?? null })), `در ${strategySwitches.length} رویداد، تغییر انتخاب یا راهبرد ثبت شد. برای سنجش انعطاف‌پذیری، زمینه و علت تغییر نیز اهمیت دارد.`, strategySwitches.length),
      makeObservation("persistence_after_difficulty", "ادامهٔ تلاش پس از دشواری", [...failures, ...retries].map(event => ({ type: event.type, roomId: event.roomId ?? null })), `در این نشست ${failures.length} شکست و ${retries.length} تلاش مجدد ثبت شد. تعداد تلاش‌ها به‌تنهایی پشتکار پایدار را ثابت نمی‌کند.`, failures.length + retries.length),
      makeObservation("decision_timing", "زمان‌بندی تصمیم‌ها", timedDecisions.map(event => ({ type: event.type, roomId: event.roomId ?? null, reactionTimeMs: Number(event.reactionTimeMs) })), `زمان تصمیم برای ${timedDecisions.length} رویداد ثبت شد. سرعت می‌تواند از سختی، خواندن، دستگاه و آشنایی با بازی تأثیر بگیرد.`, timedDecisions.length),
      makeObservation("help_and_independence", "کمک‌خواهی و اقدام مستقل", [...help, ...companionFollow, ...independent].map(event => ({ type: event.type, roomId: event.roomId ?? null, choice: event.choice ?? event.firstChoice ?? null })), `کمک‌خواهی: ${help.length}، پیروی از همراه: ${companionFollow.length}، اقدام مستقل ثبت‌شده: ${independent.length}. این رفتارها به گزینه‌های در دسترس و روایت وابسته‌اند.`, help.length + companionFollow.length + independent.length)
    ];

    return {
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      eventCount: source.length,
      status: source.length ? "observations_available" : "insufficient_data",
      observations,
      limitations: [
        OBSERVATION_LIMIT,
        "نبودن یک رویداد به معنای نبودن یک ویژگی نیست؛ ممکن است فرصت بروز آن فراهم نشده باشد.",
        "سطح اطمینان فقط به مقدار شواهد ثبت‌شده اشاره دارد و اعتبار روان‌سنجی یا احتمال یک ویژگی را نشان نمی‌دهد.",
        "این گزارش برای تفسیر تخصصی است و نباید مبنای تصمیم پزشکی، استخدامی یا پرخطر قرار گیرد."
      ]
    };
  }
}
