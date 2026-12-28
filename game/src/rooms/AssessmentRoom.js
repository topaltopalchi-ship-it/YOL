import * as THREE from "three";

/**
 * Shared, non-therapeutic assessment task shell for all 20 rooms.
 * It records task-level observations only. It is not a validated clinical test.
 */
export const ASSESSMENT_ROOM_SPECS = Object.freeze({
  1:  { investigationArea: "response_selection_inhibition", title: "Response Selection and Inhibition", prompt: "به نشانه هدف پاسخ بده و در نوبت‌های بدون هدف هیچ گزینه‌ای را انتخاب نکن." },
  2:  { investigationArea: "selective_attention", title: "Selective Attention", prompt: "فقط نشانه مرکزی را دنبال کن؛ نشانه کناری مزاحم و نامرتبط است." },
  3:  { investigationArea: "working_memory", title: "Working Memory", prompt: "دنباله رنگ‌ها را به خاطر بسپار و سپس آن را به همان ترتیب بازسازی کن." },
  4:  { investigationArea: "spatial_planning", title: "Spatial Planning", prompt: "هزینه سه مسیر را مقایسه کن و مسیر کم‌هزینه‌تر را انتخاب کن." },
  5:  { investigationArea: "repeated_checking", title: "Repeated Information Checking", prompt: "اطلاعات ثابت است؛ تعداد دفعات بازبینی پیش از انتخاب ثبت می‌شود." },
  6:  { investigationArea: "uncertainty_processing", title: "Ambiguous Information Processing", prompt: "نشانه مبهم است؛ اگر اطلاعات کافی نیست، گزینه «نامشخص» را انتخاب کن." },
  7:  { investigationArea: "social_cue_interpretation", title: "Social Cue Interpretation", prompt: "چپ: درخواست توضیح؛ وسط: برداشت خنثی؛ راست: حدس درباره نیت. پاسخ درست یا غلطی وجود ندارد." },
  8:  { investigationArea: "self_reported_context", title: "Self-Reported Context", prompt: "این بخش اختیاری است؛ وضعیت خود را گزارش کن. پاسخ‌ها خوداظهاری‌اند و مشاهده عینی محسوب نمی‌شوند." },
  9:  { investigationArea: "sustained_attention", title: "Sustained Attention", prompt: "در جریان پیوسته نشانه‌ها، هر بار که محرک هدف ظاهر شد گزینه هم‌رنگ را انتخاب کن؛ در نوبت‌های بدون هدف پاسخ نده." },
  10: { investigationArea: "decision_consistency", title: "Decision Consistency", prompt: "به نشانه‌های تکرارشونده توجه کن و در هر بار ارائه، انتخاب متناسب با همان نشانه را ثبت کن." },
  11: { investigationArea: "distractor_resistance", title: "Distractor Resistance", prompt: "فقط نشانه مرکزی را دنبال کن؛ نشانه کناری اطلاعات مربوط به پاسخ این نوبت نیست." },
  12: { investigationArea: "uncertainty_processing", title: "Uncertainty Processing", prompt: "در بعضی نوبت‌ها نشانه ناقص است؛ فقط وقتی اطلاعات کافی است رنگ متناظر را انتخاب کن و در غیر این صورت «نامشخص» را بزن." },
  13: { investigationArea: "repetitive_response_observation", title: "Response Pattern Observation", prompt: "در همه نوبت‌ها رنگ هدف ثابت می‌ماند؛ پاسخ خود را در هر نوبت ثبت کن. هیچ بازخورد یا پاداشی برای تغییر پاسخ وجود ندارد." },
  14: { investigationArea: "response_latency", title: "Response Latency", prompt: "منتظر ظاهر شدن نشانه بمان و سپس گزینه هم‌رنگ را انتخاب کن." },
  15: { investigationArea: "response_inhibition", title: "Response Inhibition", prompt: "فقط هنگام نمایش محرک هدف پاسخ بده؛ در نوبت‌های بدون هدف از انتخاب هر گزینه خودداری کن." },
  16: { investigationArea: "approach_avoidance_choice", title: "Neutral Route Choice", prompt: "گزینه سمت چپ مسیر کوتاه، گزینه وسط مسیر متوسط و گزینه سمت راست مسیر طولانی است. مسیر ترجیحی خود را انتخاب کن؛ هیچ گزینه‌ای بهتر یا بدتر نیست." },
  17: { investigationArea: "delay_choice", title: "Hypothetical Delay Choice", prompt: "از چپ به راست: مقدار کمتر اکنون، مقدار متوسط پس از انتظار کوتاه، یا مقدار بیشتر پس از انتظار طولانی. انتخاب فرضی است و پاداش واقعی وجود ندارد." },
  18: { investigationArea: "divided_attention", title: "Divided Attention", prompt: "هم‌زمان نشانه مرکزی را دنبال کن و تعداد چشمک‌های نشانه کناری را به خاطر بسپار؛ ابتدا رنگ مرکزی و سپس تعداد چشمک‌ها را گزارش کن." },
  19: { investigationArea: "cognitive_flexibility", title: "Rule Switching", prompt: "قاعده انتخاب ممکن است تغییر کند؛ در هر نوبت به دستور فعلی توجه کن." },
  20: { investigationArea: "integrated_consistency_check", title: "Integrated Consistency Check", prompt: "چند قاعده آشنا با ترتیب تازه ارائه می‌شوند؛ هر بار قاعده جاری را دنبال کن." }
});

const COLORS = [0x4b91c8, 0xc28b48, 0x7d9b78];
const OPTION_IDS = ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"];
const CONSISTENCY_ITEMS = Object.freeze([
  { itemId: "SCENARIO_A", expectedOption: 0 },
  { itemId: "SCENARIO_B", expectedOption: 2 },
  { itemId: "SCENARIO_C", expectedOption: 1 },
  { itemId: "SCENARIO_D", expectedOption: 2 },
  { itemId: "SCENARIO_E", expectedOption: 0 },
  { itemId: "SCENARIO_F", expectedOption: 1 }
]);

// Practice trials per room. Preference and self-report rooms (7, 8, 16, 17) have none.
// Rooms 1 and 9 get enough trials to include one no-go.
const PRACTICE_TRIALS = Object.freeze({ 1: 4, 3: 1, 7: 0, 8: 0, 9: 3, 16: 0, 17: 0 });
const DEFAULT_PRACTICE_TRIALS = 2;
const PRACTICE_RESET_FIELDS = ["trialCount", "responseLatencySchedule", "responseInhibitionSchedule", "approachAvoidanceSchedule", "delayChoiceSchedule", "dividedAttentionSchedule", "integratedCheckSchedule", "cognitiveFlexibilitySchedule"];

// Paced Go/No-Go timing (engineering defaults, not normed values).
const GO_NOGO_ROOMS = [1, 9, 15];
const PACED_ROOMS = [...GO_NOGO_ROOMS, 11, 19];

// Difference in median correct latency between two conditions.
export function latencyCost(responses, key, baseline, costly) {
  const median = value => {
    const t = responses.filter(r => r[key] === value && r.correct === true).map(r => r.responseLatencyMs).filter(Number.isFinite).sort((a, b) => a - b);
    if (!t.length) return null;
    const mid = Math.floor(t.length / 2);
    return Math.round(t.length % 2 ? t[mid] : (t[mid - 1] + t[mid]) / 2);
  };
  const baselineMs = median(baseline), costlyMs = median(costly);
  return { baselineMs, costlyMs, costMs: baselineMs === null || costlyMs === null ? null : costlyMs - baselineMs };
}

// Inverse normal CDF (Abramowitz & Stegun 26.2.23), used for d-prime.
function zScore(p) {
  const t = Math.sqrt(-2 * Math.log(Math.min(p, 1 - p)));
  const x = t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
  return p < 0.5 ? -x : x;
}

export function goNoGoMetrics(responses) {
  const noGo = responses.filter(r => ["commission_error_on_no_go", "correct_withholding"].includes(r.responseType));
  const go = responses.filter(r => !noGo.includes(r));
  const hits = go.filter(r => r.correct === true);
  const omissions = go.filter(r => r.responseType === "omitted_go_response").length;
  const commissions = noGo.filter(r => r.responseType === "commission_error_on_no_go").length;
  const rts = hits.map(r => r.responseLatencyMs).filter(Number.isFinite).sort((a, b) => a - b);
  const mean = rts.reduce((s, v) => s + v, 0) / rts.length;
  const mid = Math.floor(rts.length / 2);
  const responded = go.length - omissions;
  // Log-linear correction keeps d-prime finite at 0% or 100%.
  const dPrime = go.length && noGo.length
    ? zScore((responded + 0.5) / (go.length + 1)) - zScore((commissions + 0.5) / (noGo.length + 1))
    : null;
  return {
    goTrials: go.length, noGoTrials: noGo.length, hits: hits.length,
    wrongChoices: responded - hits.length, omissions, commissions,
    medianHitLatencyMs: rts.length ? Math.round(rts.length % 2 ? rts[mid] : (rts[mid - 1] + rts[mid]) / 2) : null,
    hitLatencySdMs: rts.length > 1 ? Math.round(Math.sqrt(rts.reduce((s, v) => s + (v - mean) ** 2, 0) / (rts.length - 1))) : null,
    dPrimeGoResponse: dPrime === null ? null : Math.round(dPrime * 100) / 100
  };
}

export class AssessmentRoom {
  constructor(scene, tracker, roomNumber) {
    this.scene = scene;
    this.tracker = tracker;
    this.roomNumber = Number(roomNumber);
    this.taskVersion = this.roomNumber === 20 ? "1.15.0" : this.roomNumber === 19 ? "1.14.0" : this.roomNumber === 18 ? "1.13.0" : this.roomNumber === 17 ? "1.12.0" : this.roomNumber === 16 ? "1.11.0" : this.roomNumber === 15 ? "1.10.0" : this.roomNumber === 14 ? "1.9.0" : [12, 13].includes(this.roomNumber) ? "1.8.0" : "1.7.0";
    this.roomId = `ROOM_${String(this.roomNumber).padStart(2, "0")}`;
    this.spec = ASSESSMENT_ROOM_SPECS[this.roomNumber];
    if (!this.spec) throw new Error(`Unsupported assessment room: ${roomNumber}`);
    this.objects = {};
    this.completed = false;
    this.startedAt = 0;
    this.trialIndex = 0;
    this.trialStartedAt = 0;
    this.responses = [];
    this.expectedOption = 0;
    this.trialCount = this.roomNumber === 9 ? 32 : this.roomNumber === 10 ? 12 : [11, 12, 13].includes(this.roomNumber) ? 18 : this.roomNumber === 14 ? 24 : this.roomNumber === 15 ? 30 : [18, 19, 20].includes(this.roomNumber) ? 18 : [16, 17].includes(this.roomNumber) ? 12 : this.roomNumber === 1 ? 12 : this.roomNumber === 2 ? 10 : this.roomNumber === 3 ? 4 : this.roomNumber === 8 ? 3 : 6;
    this.trialInitiatedAt = 0;
    this.stimulusDelayMs = 0;
    this.stimulusVisible = true;
    this.distractorCue = null;
    this.reviewButton = null;
    this.recheckCount = 0;
    this.memorySequence = [];
    this.memoryResponseIndex = 0;
    this.memoryPhase = "idle";
    this.memoryIndex = 0;
    this.memoryFlashOn = false;
    this.memoryNextAt = 0;
    this.rule = "MATCH_CUE";
    this.noGo = false;
    this.noGoDeadline = 0;
    this.noGoRecorded = false;
    this.consistencyTrial = null;
    this.uncertaintyPhase = "decision";
    this.uncertaintyTrial = null;
    this.dividedAttentionSchedule = this.roomNumber === 18 ? (() => {
      const phases = [...Array(6).fill("primary_only"), ...Array(6).fill("secondary_only"), ...Array(6).fill("dual")];
      for (let index = phases.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [phases[index], phases[swapIndex]] = [phases[swapIndex], phases[index]]; }
      return phases;
    })() : null;
    this.integratedCheckSchedule = this.roomNumber === 20 ? (() => {
      const families = [
        { familyId: "attention_anchor", rule: "MATCH_CUE", options: [0, 1, 2], distractors: [null, null, null] },
        { familyId: "rule_mapping_anchor", rule: "REVERSED_MATCH", options: [1, 2, 0], distractors: [null, null, null] },
        { familyId: "distractor_anchor", rule: "MATCH_CUE", options: [2, 0, 1], distractors: ["congruent", "incongruent", "neutral"] }
      ];
      const trials = families.flatMap(family => family.options.flatMap((expectedOption, index) => ["FORM_A", "FORM_B"].map(formId => ({ familyId: family.familyId, rule: family.rule, anchorItemId: `${family.familyId}_${String.fromCharCode(65 + index)}`, expectedOption, formId, distractorCondition: family.distractors[index] }))));
      for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
      return trials;
    })() : null;
    this.cognitiveFlexibilitySchedule = this.roomNumber === 19 ? (() => {
      const firstRule = Math.random() < 0.5 ? "MATCH_CUE" : "REVERSED_MATCH";
      const secondRule = firstRule === "MATCH_CUE" ? "REVERSED_MATCH" : "MATCH_CUE";
      return Array.from({ length: 18 }, (_, index) => Math.floor(index / 3) % 2 === 0 ? firstRule : secondRule);
    })() : null;
    this.responseInhibitionSchedule = this.roomNumber === 15 ? (() => {
      const trials = [...Array.from({ length: 20 }, () => ({ trialType: "go" })), ...Array.from({ length: 10 }, () => ({ trialType: "no_go" }))];
      for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
      return trials;
    })() : null;
    this.approachAvoidanceSchedule = this.roomNumber === 16 ? (() => {
      const scenarios = [
        { scenarioId: "ROUTE_CONTEXT_01", context: "مسیر رسیدن به یک کتابخانه محلی", options: ["کوتاه‌تر، با پله بیشتر", "زمان متوسط، سطح هموار", "طولانی‌تر، بدون پله"] },
        { scenarioId: "ROUTE_CONTEXT_02", context: "انتخاب مسیر پیاده‌روی تا یک فروشگاه", options: ["مسیر خلوت‌تر و کمی طولانی‌تر", "مسیر با رفت‌وآمد متوسط", "مسیر کوتاه‌تر و شلوغ‌تر"] },
        { scenarioId: "ROUTE_CONTEXT_03", context: "مسیر فرضی در یک پارک عمومی", options: ["مسیر مستقیم با سطح ناهموار", "مسیر متوسط با سطح معمولی", "مسیر دورتر با سطح صاف"] },
        { scenarioId: "ROUTE_CONTEXT_04", context: "رسیدن به یک ایستگاه حمل‌ونقل", options: ["پیاده‌روی کوتاه و انتظار بیشتر", "پیاده‌روی و انتظار متوسط", "پیاده‌روی بیشتر و انتظار کمتر"] },
        { scenarioId: "ROUTE_CONTEXT_05", context: "انتخاب مسیر بین دو ساختمان عمومی", options: ["مسیر کوتاه با چند پیچ", "مسیر متوسط و مستقیم", "مسیر طولانی با نشانه‌های بیشتر"] },
        { scenarioId: "ROUTE_CONTEXT_06", context: "مسیر فرضی کنار یک فضای سبز", options: ["مسیر کوتاه‌تر با شیب بیشتر", "مسیر متوسط با شیب کم", "مسیر طولانی و تقریباً هموار"] }
      ];
      const schedule = scenarios.flatMap(scenario => [{ ...scenario, formId: "FORM_A" }, { ...scenario, formId: "FORM_B" }]);
      for (let index = schedule.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [schedule[index], schedule[swapIndex]] = [schedule[swapIndex], schedule[index]]; }
      return schedule;
    })() : null;
    this.delayChoiceSchedule = this.roomNumber === 17 ? (() => {
      const conditions = [
        { conditionId: "DELAY_01", immediate: 10, medium: 12, delayed: 15, shortDelay: "یک هفته", longDelay: "یک ماه" },
        { conditionId: "DELAY_02", immediate: 10, medium: 14, delayed: 20, shortDelay: "یک هفته", longDelay: "یک ماه" },
        { conditionId: "DELAY_03", immediate: 15, medium: 18, delayed: 22, shortDelay: "دو هفته", longDelay: "دو ماه" },
        { conditionId: "DELAY_04", immediate: 15, medium: 20, delayed: 30, shortDelay: "دو هفته", longDelay: "دو ماه" },
        { conditionId: "DELAY_05", immediate: 20, medium: 24, delayed: 28, shortDelay: "یک ماه", longDelay: "سه ماه" },
        { conditionId: "DELAY_06", immediate: 20, medium: 26, delayed: 35, shortDelay: "یک ماه", longDelay: "سه ماه" },
        { conditionId: "DELAY_07", immediate: 25, medium: 30, delayed: 40, shortDelay: "یک هفته", longDelay: "سه ماه" },
        { conditionId: "DELAY_08", immediate: 25, medium: 32, delayed: 45, shortDelay: "دو هفته", longDelay: "شش ماه" },
        { conditionId: "DELAY_09", immediate: 30, medium: 36, delayed: 50, shortDelay: "یک ماه", longDelay: "شش ماه" },
        { conditionId: "DELAY_10", immediate: 30, medium: 40, delayed: 60, shortDelay: "دو ماه", longDelay: "شش ماه" },
        { conditionId: "DELAY_11", immediate: 40, medium: 48, delayed: 65, shortDelay: "یک ماه", longDelay: "یک سال" },
        { conditionId: "DELAY_12", immediate: 40, medium: 55, delayed: 80, shortDelay: "سه ماه", longDelay: "یک سال" }
      ];
      for (let index = conditions.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [conditions[index], conditions[swapIndex]] = [conditions[swapIndex], conditions[index]]; }
      return conditions;
    })() : null;
    this.responseLatencySchedule = this.roomNumber === 14 ? (() => {
      const trials = [...Array.from({ length: 8 }, () => ({ trialType: "simple" })), ...Array.from({ length: 12 }, () => ({ trialType: "choice" })), ...Array.from({ length: 4 }, () => ({ trialType: "catch" }))];
      for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
      const foreperiods = Array.from({ length: 24 }, (_, index) => [700, 900, 1200, 1600][index % 4]);
      for (let index = foreperiods.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [foreperiods[index], foreperiods[swapIndex]] = [foreperiods[swapIndex], foreperiods[index]]; }
      return trials.map((trial, index) => ({ ...trial, foreperiodMs: foreperiods[index] }));
    })() : null;
  }

  getTaskType() {
    const taskTypes = {
      1: "RESPONSE_SELECTION_INHIBITION",
      2: "SELECTIVE_ATTENTION",
      3: "WORKING_MEMORY",
      4: "SPATIAL_PLANNING",
      5: "REPEATED_INFORMATION_CHECKING",
      6: "AMBIGUOUS_INFORMATION_PROCESSING",
      7: "SOCIAL_CUE_INTERPRETATION",
      8: "SELF_REPORTED_CONTEXT",
      9: "SUSTAINED_ATTENTION",
      10: "DECISION_CONSISTENCY",
      11: "DISTRACTOR_RESISTANCE",
      12: "UNCERTAINTY_PROCESSING",
      13: "REPETITIVE_RESPONSE_OBSERVATION",
      14: "RESPONSE_LATENCY",
      15: "RESPONSE_INHIBITION",
      16: "APPROACH_AVOIDANCE_CHOICE",
      17: "DELAY_CHOICE",
      18: "DIVIDED_ATTENTION",
      19: "COGNITIVE_FLEXIBILITY",
      20: "INTEGRATED_RELIABILITY_CHECK"
    };
    return taskTypes[this.roomNumber] || "UNSPECIFIED_ASSESSMENT";
  }

  recordRecheck() {
    if (this.roomNumber !== 5 || this.trialIndex >= this.trialCount) return;
    this.recheckCount += 1;
    this.tracker.log("ASSESSMENT_INFORMATION_RECHECK", {
      roomId: this.roomId, trialIndex: this.trialIndex + 1,
      recheckCount: this.recheckCount, taskType: "REPEATED_INFORMATION_CHECKING",
      taskVersion: this.taskVersion
    });
  }

  add(id, object) {
    object.userData.objectId = id;
    this.objects[id] = object;
    this.scene.add(object);
    return object;
  }

  start(context = {}) {
    this.startedAt = performance.now();
    this.practice = false;
    this.practiceDone = false;
    this.paced = Boolean(context.paced) && PACED_ROOMS.includes(this.roomNumber);
    if (this.paced) this.taskVersion += "-paced";
    this.adaptive = Boolean(context.paced) && this.roomNumber === 3;
    if (this.adaptive) this.taskVersion += "-adaptive";
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ color: 0x111923, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x202a36, roughness: 0.92 });
    for (const [geometry, position] of [
      [new THREE.BoxGeometry(18, 4, .3), [0, 2, -7]],
      [new THREE.BoxGeometry(18, 4, .3), [0, 2, 7]],
      [new THREE.BoxGeometry(.3, 4, 14), [-9, 2, 0]],
      [new THREE.BoxGeometry(.3, 4, 14), [9, 2, 0]]
    ]) {
      const wall = new THREE.Mesh(geometry, wallMaterial);
      wall.position.set(...position);
      this.scene.add(wall);
    }

    this.cue = new THREE.Mesh(new THREE.SphereGeometry(.48, 24, 16), new THREE.MeshStandardMaterial({ color: COLORS[0], emissive: COLORS[0], emissiveIntensity: .28 }));
    this.cue.position.set(0, 2.8, -2.2);
    this.scene.add(this.cue);
    if ([2, 11, 12, 18, 20].includes(this.roomNumber)) {
      this.distractorCue = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 12), new THREE.MeshStandardMaterial({ color: COLORS[1], emissive: COLORS[1], emissiveIntensity: .2 }));
      this.distractorCue.position.set(-2.2, 2.8, -2.0);
      this.scene.add(this.distractorCue);
    }

    OPTION_IDS.forEach((id, index) => {
      const color = index < 3 ? COLORS[index] : 0x77818d;
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 1.25, .35),
        new THREE.MeshStandardMaterial({ color, roughness: .48, metalness: .08 })
      );
      panel.position.set((index - 1.5) * 2.0, 1.25, 0);
      this.add(id, panel);
    });

    const exit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, .35), new THREE.MeshStandardMaterial({ color: 0x34404d }));
    exit.position.set(0, 1.5, 6.7);
    this.add("ASSESSMENT_CONTINUE", exit);
    if (this.roomNumber === 5) {
      this.reviewButton = new THREE.Mesh(new THREE.BoxGeometry(1.2, .65, .3), new THREE.MeshStandardMaterial({ color: 0x8b9aaa }));
      this.reviewButton.position.set(0, .7, 2.2);
      this.add("ASSESSMENT_RECHECK", this.reviewButton);
    }

    this.tracker.log("ROOM_ENTER", {
      roomId: this.roomId,
      roomName: this.spec.title,
      investigationArea: this.spec.investigationArea,
      taskType: this.getTaskType(),
      taskVersion: this.taskVersion,
      previousRoom: context.previousRoom || (this.roomNumber === 1 ? null : `ROOM_${String(this.roomNumber - 1).padStart(2, "0")}`)
    });
    const practiceTrials = PRACTICE_TRIALS[this.roomNumber] ?? DEFAULT_PRACTICE_TRIALS;
    if (context.practice && practiceTrials > 0) {
      // Practice answers must never reach the session data, so logging is muted.
      this.practice = true;
      this.realTracker = this.tracker;
      this.tracker = { log() {} };
      this.trialCount = practiceTrials;
    }
    this.beginTrial();
  }

  startRealTrials() {
    const fresh = new AssessmentRoom(this.scene, this.realTracker, this.roomNumber);
    for (const field of PRACTICE_RESET_FIELDS) this[field] = fresh[field];
    this.consistencyOrder = this.flankerConditions = this.uncertaintyConditions = null;
    this.tracker = this.realTracker;
    this.practice = false;
    this.practiceDone = false;
    this.trialIndex = 0;
    this.responses = [];
    this.startedAt = performance.now();
    this.tracker.log("ASSESSMENT_PRACTICE_COMPLETED", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion });
    this.beginTrial();
  }

  beginTrial() {
    if (this.trialIndex >= this.trialCount) return;
    this.trialInitiatedAt = performance.now();
    this.recheckCount = 0;
    this.uncertaintyPhase = "decision";
    this.responseLatencyTrial = this.roomNumber === 14 ? this.responseLatencySchedule[this.trialIndex] : null;
    this.approachAvoidanceTrial = this.roomNumber === 16 ? this.approachAvoidanceSchedule[this.trialIndex] : null;
    this.delayChoiceTrial = this.roomNumber === 17 ? this.delayChoiceSchedule[this.trialIndex] : null;
    this.responseInhibitionTrial = this.roomNumber === 15 ? this.responseInhibitionSchedule[this.trialIndex] : null;
    this.stimulusDelayMs = this.paced ? 500 + Math.floor(Math.random() * 401) : (this.responseLatencyTrial?.foreperiodMs ?? 0);
    this.stimulusVisible = this.stimulusDelayMs === 0;
    this.trialStartedAt = this.stimulusVisible ? this.trialInitiatedAt : 0;
    this.stimulusOnsetLatenessMs = null;
    this.responseDeadline = 0;
    this.cue.visible = this.stimulusVisible;
    this.noGo = (this.roomNumber === 1 && this.trialIndex % 4 === 3) || (this.roomNumber === 9 && [2, 6, 9, 15, 20, 23, 27, 30].includes(this.trialIndex)) || (this.roomNumber === 15 && this.responseInhibitionTrial?.trialType === "no_go") || (this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "catch");
    this.noGoDeadline = this.noGo && this.stimulusVisible ? this.trialStartedAt + (this.roomNumber === 15 ? 1000 : 1200) : 0;
    this.responseDeadline = this.roomNumber === 15 && !this.noGo && this.stimulusVisible ? this.trialStartedAt + 1800 : 0;
    this.noGoRecorded = false;
    this.dividedAttentionPhase = this.roomNumber === 18 ? this.dividedAttentionSchedule[this.trialIndex] : null;
    this.secondaryPhase = this.roomNumber === 18 && this.dividedAttentionPhase === "secondary_only" ? 1 : 0;
    this.primaryResponse = null;
    this.secondaryExpectedCount = this.roomNumber === 18 ? (this.trialIndex % 3) + 1 : null;
    this.secondaryFlashesRemaining = this.secondaryExpectedCount || 0;
    this.secondaryFlashesShown = 0;
    this.secondaryFlashOn = false;
    this.secondaryFlashSequenceDone = this.roomNumber !== 18 || this.dividedAttentionPhase === "primary_only";
    this.secondaryFlashSequenceStartedAt = this.roomNumber === 18 && this.dividedAttentionPhase !== "primary_only" ? this.trialInitiatedAt + 180 : 0;
    this.secondaryFlashSequenceDurationMs = (this.secondaryExpectedCount || 0) * 300;
    this.nextSecondaryFlashAt = this.secondaryFlashSequenceStartedAt;
    if (this.distractorCue && this.roomNumber === 18) this.distractorCue.visible = false;
    this.integratedCheckTrial = this.roomNumber === 20 ? this.integratedCheckSchedule[this.trialIndex] : null;
    this.rule = this.roomNumber === 19 ? this.cognitiveFlexibilitySchedule[this.trialIndex] : this.roomNumber === 20 ? this.integratedCheckTrial.rule : "MATCH_CUE";
    this.cognitiveFlexibilityRuleTransitionType = this.roomNumber === 19 ? (this.trialIndex === 0 ? "initial" : this.cognitiveFlexibilitySchedule[this.trialIndex] === this.cognitiveFlexibilitySchedule[this.trialIndex - 1] ? "repeat" : "switch") : null;
    if (this.roomNumber === 13) this.rule = this.trialIndex < 9 ? "TARGET_A" : "TARGET_B";
    const preferenceOnly = [7, 8, 16, 17].includes(this.roomNumber);
    const ambiguous = this.roomNumber === 6;
    const memoryTask = this.roomNumber === 3;
    const consistencyOrder = this.consistencyOrder || (this.consistencyOrder = (() => {
      const repeated = [3, 0, 5, 2, 1, 4];
      for (let index = repeated.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [repeated[index], repeated[swapIndex]] = [repeated[swapIndex], repeated[index]];
      }
      return [...[0, 1, 2, 3, 4, 5], ...repeated];
    })());
    this.flankerConditions = this.roomNumber === 11
      ? (this.flankerConditions || (this.flankerConditions = (() => {
        const conditions = ["congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral"];
        for (let index = conditions.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(Math.random() * (index + 1));
          [conditions[index], conditions[swapIndex]] = [conditions[swapIndex], conditions[index]];
        }
        return conditions;
      })()))
      : null;
    this.flankerCondition = this.roomNumber === 11 ? this.flankerConditions[this.trialIndex] : null;
    const uncertaintyConditions = this.roomNumber === 12
      ? (this.uncertaintyConditions || (this.uncertaintyConditions = (() => {
        const conditions = ["high", "medium", "insufficient", "high", "medium", "insufficient", "high", "medium", "insufficient", "high", "medium", "insufficient", "high", "medium", "insufficient", "high", "medium", "insufficient"];
        for (let index = conditions.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(Math.random() * (index + 1));
          [conditions[index], conditions[swapIndex]] = [conditions[swapIndex], conditions[index]];
        }
        return conditions;
      })()))
      : null;
    this.uncertaintyTrial = this.roomNumber === 12 ? { informationQuality: uncertaintyConditions[this.trialIndex] } : null;
    this.consistencyTrial = this.roomNumber === 10
      ? { ...CONSISTENCY_ITEMS[consistencyOrder[this.trialIndex]], repetitionIndex: this.trialIndex < 6 ? 1 : 2, formId: this.trialIndex < 6 ? "FORM_A" : "FORM_B" }
      : null;
    this.routeCosts = this.roomNumber === 4 ? [[4,2,5],[3,5,2],[2,4,3],[5,3,4],[3,2,4],[4,5,2]][this.trialIndex] : null;
    this.expectedOption = this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "simple" ? 1
      : preferenceOnly || ambiguous || this.noGo || memoryTask
      ? null
      : this.roomNumber === 4 ? this.routeCosts.indexOf(Math.min(...this.routeCosts))
      : this.roomNumber === 13 ? (this.trialIndex < 9 ? 1 : 2)
      : this.roomNumber === 10 ? this.consistencyTrial.expectedOption
      : this.roomNumber === 12 ? (this.uncertaintyTrial.informationQuality === "insufficient" ? 3 : (this.trialIndex * 2 + 1) % 3)
      : this.roomNumber === 20 ? this.integratedCheckTrial.expectedOption
      : this.roomNumber === 9 ? (this.trialIndex * 5 + Math.floor(this.trialIndex / 4) * 2 + 1) % 3
      : (this.trialIndex * 2 + this.roomNumber) % 3;
    const cueIndex = this.rule === "REVERSED_MATCH" ? (this.expectedOption + 2) % 3 : this.expectedOption;
    const cueColor = this.noGo ? 0x252b32 : (this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "simple") ? 0xf2f2f2 : (ambiguous || preferenceOnly || memoryTask || (this.roomNumber === 12 && this.uncertaintyTrial.informationQuality === "insufficient")) ? 0x89919a : COLORS[cueIndex];
    this.cue.material.color.setHex(cueColor);
    if (this.roomNumber === 18 && this.dividedAttentionPhase === "secondary_only") this.cue.visible = false;
    this.cue.material.emissive.setHex(cueColor);
    if (memoryTask) {
      if (this.adaptive && !this.practice) {
        if (this.trialIndex === 0) { this.spanLength = 2; this.spanFails = 0; this.maxSpan = 0; this.trialCount = 14; }
        // Random colours, never the same one twice in a row.
        this.memorySequence = [];
        while (this.memorySequence.length < this.spanLength) {
          const next = Math.floor(Math.random() * 3);
          if (next !== this.memorySequence.at(-1)) this.memorySequence.push(next);
        }
      } else this.memorySequence = Array.from({ length: this.trialIndex + 2 }, (_, index) => (index * 2 + this.trialIndex) % 3);
      this.memoryResponseIndex = 0;
      this.memoryPhase = "presenting";
      this.memoryIndex = 0;
      this.memoryFlashOn = false;
      this.memoryNextAt = this.trialInitiatedAt + 350;
      this.cue.visible = false;
    }
    if (this.roomNumber === 19 && this.cognitiveFlexibilityRuleTransitionType === "switch") {
      this.tracker.log("ASSESSMENT_RULE_CHANGE_SIGNALLED", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, previousRule: this.cognitiveFlexibilitySchedule[this.trialIndex - 1], newRule: this.rule, ruleChangeSignaled: true, ruleTransitionType: "switch" });
    }
    if (this.roomNumber === 13 && this.trialIndex === 9) {
      this.tracker.log("ASSESSMENT_RULE_CHANGE_SIGNALLED", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: 10, previousTargetOption: 1, newTargetOption: 2, ruleChangeSignaled: true });
    }
    this.tracker.log("ASSESSMENT_TRIAL_STARTED", {
      roomId: this.roomId, trialIndex: this.trialIndex + 1, trialCount: this.trialCount,
      taskVersion: this.taskVersion, taskType: this.getTaskType(), rule: this.noGo ? "NO_GO" : this.rule,
      cueIndex: Number.isInteger(cueIndex) ? cueIndex : null,
      responseScored: !preferenceOnly && !ambiguous && !this.noGo,
      informationQuality: this.uncertaintyTrial?.informationQuality || null,
      confidenceRequired: this.roomNumber === 12,
      stimulusDelayMs: this.stimulusDelayMs,
      ...(this.responseLatencyTrial ? { responseLatencyTrialType: this.responseLatencyTrial.trialType, foreperiodMs: this.responseLatencyTrial.foreperiodMs, timingClock: "performance.now" } : {}),
      ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: this.responseInhibitionTrial.trialType, randomizedTrialIndex: this.trialIndex + 1 } : {}),
      distractorIndex: this.roomNumber === 11 ? (this.flankerCondition === "congruent" ? cueIndex : this.flankerCondition === "incongruent" ? (cueIndex + 1) % 3 : null) : null,
      distractorCondition: this.flankerCondition,
      ...(this.consistencyTrial ? { itemId: this.consistencyTrial.itemId, repetitionIndex: this.consistencyTrial.repetitionIndex, formId: this.consistencyTrial.formId } : {}),
      ...(this.flankerCondition ? { distractorCondition: this.flankerCondition } : {}),
      stimulusClass: this.roomNumber === 9 ? (this.noGo ? "non_target" : "target") : null,
      ...(this.roomNumber === 13 ? { contingencyPhase: this.trialIndex < 9 ? "baseline" : "changed", ruleChangeSignaled: this.trialIndex === 9, targetMapping: this.expectedOption } : {}),
      ...(this.roomNumber === 18 ? { dividedAttentionPhase: this.dividedAttentionPhase } : {}),
      ...(this.roomNumber === 19 ? { ruleTransitionType: this.cognitiveFlexibilityRuleTransitionType, ruleChangeSignaled: this.cognitiveFlexibilityRuleTransitionType === "switch", ruleBlock: Math.floor(this.trialIndex / 3) + 1 } : {}),
      ...(this.integratedCheckTrial ? { integratedTaskFamily: this.integratedCheckTrial.familyId, anchorItemId: this.integratedCheckTrial.anchorItemId, formId: this.integratedCheckTrial.formId, distractorCondition: this.integratedCheckTrial.distractorCondition } : {}),
      targetFrequency: this.roomNumber === 9 ? 0.75 : null,
      ...(this.approachAvoidanceTrial ? { scenarioId: this.approachAvoidanceTrial.scenarioId, formId: this.approachAvoidanceTrial.formId, responseScored: false, preferenceOnly: true } : {}),
      ...(this.delayChoiceTrial ? { conditionId: this.delayChoiceTrial.conditionId, immediateAmount: this.delayChoiceTrial.immediate, mediumAmount: this.delayChoiceTrial.medium, delayedAmount: this.delayChoiceTrial.delayed, shortDelay: this.delayChoiceTrial.shortDelay, longDelay: this.delayChoiceTrial.longDelay, hypotheticalOnly: true, responseScored: false } : {})
    });
    if (this.distractorCue && this.roomNumber === 20 && this.integratedCheckTrial.familyId === "distractor_anchor") {
      const distractorIndex = this.integratedCheckTrial.distractorCondition === "congruent" ? cueIndex : this.integratedCheckTrial.distractorCondition === "incongruent" ? (cueIndex + 1) % 3 : null;
      this.distractorCue.visible = Number.isInteger(distractorIndex);
      if (Number.isInteger(distractorIndex)) { this.distractorCue.material.color.setHex(COLORS[distractorIndex]); this.distractorCue.material.emissive.setHex(COLORS[distractorIndex]); }
    } else if (this.distractorCue && this.roomNumber === 11) {
      const distractorIndex = this.flankerCondition === "congruent"
        ? cueIndex
        : this.flankerCondition === "incongruent" ? (cueIndex + 1) % 3 : null;
      this.distractorCue.visible = Number.isInteger(distractorIndex);
      if (Number.isInteger(distractorIndex)) {
        this.distractorCue.material.color.setHex(COLORS[distractorIndex]);
        this.distractorCue.material.emissive.setHex(COLORS[distractorIndex]);
      }
    } else if (this.distractorCue && this.roomNumber === 12) {
      const showCompetingCue = this.uncertaintyTrial.informationQuality === "medium";
      const distractorIndex = (cueIndex + 1) % 3;
      this.distractorCue.visible = showCompetingCue;
      if (showCompetingCue) {
        this.distractorCue.material.color.setHex(COLORS[distractorIndex]);
        this.distractorCue.material.emissive.setHex(COLORS[distractorIndex]);
      }
    } else if (this.distractorCue && this.roomNumber === 2) {
      const distractorIndex = (cueIndex + 1) % 3;
      this.distractorCue.material.color.setHex(COLORS[distractorIndex]);
      this.distractorCue.material.emissive.setHex(COLORS[distractorIndex]);
      this.distractorCue.visible = true;
    }
    if (this.distractorCue && this.roomNumber === 18) {
      this.distractorCue.material.color.setHex(0xf0c46a);
      this.distractorCue.material.emissive.setHex(0xf0c46a);
      this.distractorCue.visible = false;
    }
    if (this.paced && this.distractorCue) {
      this.distractorPending = this.distractorCue.visible;
      this.distractorCue.visible = false;
    }
    const hint = document.getElementById("pg-hint");
    if (hint) {
      if (this.noGo || ambiguous) hint.textContent = this.spec.prompt;
      else if (this.roomNumber === 13) hint.textContent = this.trialIndex < 9
        ? "قاعده فعلی: محرک نارنجی هدف است. در هر نوبت گزینه هم‌رنگ را انتخاب کن؛ پاسخ‌ها بدون بازخورد ثبت می‌شوند."
        : "قاعده تغییر کرده است: اکنون محرک سبز هدف است. از این نوبت به بعد گزینه هم‌رنگ سبز را انتخاب کن.";
      else if (this.roomNumber === 14) hint.textContent = this.responseLatencyTrial.trialType === "catch"
        ? "در این نوبت ممکن است هیچ نشانه‌ای ظاهر نشود؛ اگر نشانه‌ای ندیدی، هیچ گزینه‌ای را انتخاب نکن."
        : this.responseLatencyTrial.trialType === "simple"
          ? "به محض ظاهر شدن نشانه روشن، گزینه وسط را انتخاب کن."
          : "به محض ظاهر شدن نشانه رنگی، گزینه هم‌رنگ آن را انتخاب کن.";
      else if (this.roomNumber === 15) hint.textContent = "در هر نوبت فقط به نشانه‌های رنگی پاسخ بده؛ وقتی نشانه تیره است هیچ گزینه‌ای را انتخاب نکن.";
      else if (this.roomNumber === 18) hint.textContent = this.dividedAttentionPhase === "primary_only" ? "خط پایه اول: فقط رنگ نشانه مرکزی را انتخاب کن." : this.dividedAttentionPhase === "secondary_only" ? "خط پایه دوم: تعداد چشمک‌های نشانه کناری را بشمار و گزارش کن." : "تکلیف هم‌زمان: رنگ مرکزی را انتخاب کن و تعداد چشمک‌های نشانه کناری را نیز گزارش کن.";
      else if (this.roomNumber === 19) hint.textContent = this.cognitiveFlexibilityRuleTransitionType === "switch" ? (this.rule === "MATCH_CUE" ? "قاعده جدید: گزینه هم‌رنگ نشانه را انتخاب کن." : "قاعده جدید: گزینه رنگ بعدی را انتخاب کن.") : (this.rule === "MATCH_CUE" ? "قاعده فعلی: گزینه هم‌رنگ نشانه را انتخاب کن." : "قاعده فعلی: گزینه رنگ بعدی را انتخاب کن.");
      else if (this.roomNumber === 20) hint.textContent = this.integratedCheckTrial.familyId === "attention_anchor" ? "بررسی یکپارچگی: نشانه مرکزی را با گزینه هم‌رنگ تطبیق بده." : this.integratedCheckTrial.familyId === "rule_mapping_anchor" ? "بررسی یکپارچگی: طبق قاعده معکوس، گزینه رنگ بعدی را انتخاب کن." : `بررسی یکپارچگی: نشانه مرکزی را دنبال کن و به نشانه کناری ${this.integratedCheckTrial.distractorCondition === "neutral" ? "خنثی" : this.integratedCheckTrial.distractorCondition === "congruent" ? "هم‌رنگ" : "متفاوت"} توجه نکن.`;
      else if (this.roomNumber === 16) hint.textContent = `${this.approachAvoidanceTrial.context} · ${this.approachAvoidanceTrial.formId === "FORM_A" ? "صورت الف" : "صورت ب"}: چپ: ${this.approachAvoidanceTrial.options[0]}؛ وسط: ${this.approachAvoidanceTrial.options[1]}؛ راست: ${this.approachAvoidanceTrial.options[2]}. کدام را ترجیح می‌دهی؟ هیچ انتخاب درست یا غلطی وجود ندارد.`;
      else if (this.roomNumber === 17) hint.textContent = `در یک موقعیت کاملاً فرضی، کدام گزینه را انتخاب می‌کنی؟ چپ: ${this.delayChoiceTrial.immediate} امتیاز فرضی همین حالا؛ وسط: ${this.delayChoiceTrial.medium} امتیاز فرضی پس از ${this.delayChoiceTrial.shortDelay}؛ راست: ${this.delayChoiceTrial.delayed} امتیاز فرضی پس از ${this.delayChoiceTrial.longDelay}. هیچ پاداش واقعی یا پاسخ درست و غلطی وجود ندارد.`;
      else if (this.roomNumber === 12) hint.textContent = this.uncertaintyTrial.informationQuality === "high"
        ? "کیفیت اطلاعات: روشن. گزینه متناظر با نشانه را انتخاب کن؛ سپس میزان اطمینانت را ثبت کن."
        : this.uncertaintyTrial.informationQuality === "medium"
          ? "کیفیت اطلاعات: محدود و دارای نشانه رقیب. بهترین گزینه را انتخاب کن؛ سپس میزان اطمینانت را ثبت کن."
          : "کیفیت اطلاعات: ناکافی. گزینه «نامشخص» را انتخاب کن؛ سپس میزان اطمینانت را ثبت کن.";
      else if (preferenceOnly && this.roomNumber !== 16) hint.textContent = "پاسخ درست یا غلطی وجود ندارد؛ ترجیح خود را ثبت کن.";
      else if (this.rule === "REVERSED_MATCH") hint.textContent = "قاعده تغییر کرده است: ترتیب رنگ‌ها آبی، نارنجی، سبز است؛ رنگ بعدی پس از نشانه را انتخاب کن.";
      else if (this.roomNumber === 3) hint.textContent = "دنباله رنگ‌ها را مشاهده کن؛ پس از پایان نمایش، همان ترتیب را بازسازی کن.";
      else if (this.roomNumber === 4) hint.textContent = `هزینه مسیرها: چپ ${this.routeCosts[0]}، وسط ${this.routeCosts[1]}، راست ${this.routeCosts[2]}؛ مسیر کم‌هزینه‌تر را انتخاب کن.`;
      else if (this.roomNumber === 7) {
        const scenarios = [
          "موقعیت: همکار در پیام کوتاهی می‌نویسد «بعداً صحبت کنیم».",
          "موقعیت: دوستی دیر پاسخ داده و دلیل آن مشخص نیست.",
          "موقعیت: فردی در گفتگو برای چند لحظه سکوت می‌کند.",
          "موقعیت: همکارت با لحنی کوتاه می‌گوید «متوجه شدم».",
          "موقعیت: دوستی برنامه‌ای را بدون توضیح تغییر می‌دهد.",
          "موقعیت: فردی هنگام گفتگو کمتر از معمول تماس چشمی دارد."
        ];
        hint.textContent = scenarios[this.trialIndex] + " چپ: درخواست توضیح؛ وسط: برداشت خنثی؛ راست: حدس درباره نیت. هیچ پاسخ درست یا غلطی وجود ندارد.";
      }
      else if (this.roomNumber === 8) hint.textContent = ["در این جلسه میزان خستگی خود را چگونه ارزیابی می‌کنی؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد.","سطح فشار روانی احساس‌شده در حال حاضر را چگونه توصیف می‌کنی؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد.","کیفیت خواب اخیرت را چگونه ارزیابی می‌کنی؟ چپ: ضعیف؛ وسط: متوسط؛ راست: خوب."][this.trialIndex];
      else hint.textContent = this.spec.prompt;
    }
    const target = document.getElementById("pg-target");
    if (target) {
      target.textContent = `${this.practice ? "تمرین (ثبت نمی‌شود) · " : ""}بخش ${this.roomNumber} · نوبت ${this.trialIndex + 1}${this.adaptive && !this.practice ? "" : ` از ${this.trialCount}`}`;
      target.style.display = "block";
    }
  }

  choose(objectId) {
    if (this.roomNumber === 12 && this.uncertaintyPhase === "confidence") {
      if (this.completed || !OPTION_IDS.slice(0, 3).includes(objectId)) return;
      const confidenceRating = OPTION_IDS.indexOf(objectId) + 1;
      const response = this.responses[this.responses.length - 1];
      if (response) response.confidenceRating = confidenceRating;
      this.tracker.log("ASSESSMENT_CONFIDENCE_RATING", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "UNCERTAINTY_PROCESSING", taskVersion: this.taskVersion, informationQuality: this.uncertaintyTrial.informationQuality, confidenceRating, confidenceLabel: [null, "low", "moderate", "high"][confidenceRating] });
      this.uncertaintyPhase = "decision";
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
      return;
    }
    if (this.completed || !OPTION_IDS.includes(objectId) || this.trialIndex >= this.trialCount) return;
    if (this.roomNumber === 18) {
      this.chooseDividedAttention(objectId);
      return;
    }
    if (this.roomNumber === 3) {
      this.chooseMemoryResponse(objectId);
      return;
    }
    if (!this.stimulusVisible) {
      this.tracker.log("ASSESSMENT_PREMATURE_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: this.getTaskType(), taskVersion: this.taskVersion, responseLatencyTrialType: this.responseLatencyTrial?.trialType ?? null, foreperiodMs: this.stimulusDelayMs, prematureLatencyMs: Math.max(0, Math.round(performance.now() - this.trialInitiatedAt)) });
      return;
    }
    const selectedOption = OPTION_IDS.indexOf(objectId);
    const responseLatencyMs = Math.max(0, Math.round(performance.now() - this.trialStartedAt));
    const preferenceOnly = [7, 8, 16, 17].includes(this.roomNumber);
    const ambiguous = this.roomNumber === 6;
    const correct = this.noGo ? false : (preferenceOnly || ambiguous ? null : selectedOption === this.expectedOption);
    const responseType = this.noGo
      ? "commission_error_on_no_go"
      : this.roomNumber === 12 && this.uncertaintyTrial.informationQuality === "insufficient"
        ? "insufficient_information_choice"
        : ambiguous
          ? (selectedOption === 3 ? "uncertainty_acknowledged" : "choice_under_ambiguity")
          : preferenceOnly ? "preference_choice" : "cue_selection";
    const response = {
      trialIndex: this.trialIndex + 1,
      selectedOption,
      expectedOption: Number.isInteger(this.expectedOption) ? this.expectedOption : null,
      correct,
      responseType,
      stimulusClass: this.roomNumber === 9 ? "target" : undefined,
      ...(this.consistencyTrial ? { itemId: this.consistencyTrial.itemId, repetitionIndex: this.consistencyTrial.repetitionIndex, formId: this.consistencyTrial.formId } : {}),
      ...(this.approachAvoidanceTrial ? { scenarioId: this.approachAvoidanceTrial.scenarioId, formId: this.approachAvoidanceTrial.formId, selectedPreference: selectedOption, responseScored: false } : {}),
      ...(this.delayChoiceTrial ? { conditionId: this.delayChoiceTrial.conditionId, selectedPreference: selectedOption, immediateAmount: this.delayChoiceTrial.immediate, mediumAmount: this.delayChoiceTrial.medium, delayedAmount: this.delayChoiceTrial.delayed, shortDelay: this.delayChoiceTrial.shortDelay, longDelay: this.delayChoiceTrial.longDelay, hypotheticalOnly: true, responseScored: false } : {}),
      responseLatencyMs,
      ...(this.responseLatencyTrial ? { responseLatencyTrialType: this.responseLatencyTrial.trialType, foreperiodMs: this.responseLatencyTrial.foreperiodMs, stimulusOnsetLatenessMs: this.stimulusOnsetLatenessMs } : {}),
      ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: this.responseInhibitionTrial.trialType } : {}),
      recheckCount: this.roomNumber === 5 ? this.recheckCount : undefined,
      rule: this.noGo ? "NO_GO" : this.rule,
      ...(this.roomNumber === 11 ? { distractorCondition: this.flankerCondition } : {}),
      ...(this.uncertaintyTrial ? { informationQuality: this.uncertaintyTrial.informationQuality } : {}),
      ...(this.roomNumber === 13 ? { contingencyPhase: this.trialIndex < 9 ? "baseline" : "changed", ruleChangeSignaled: this.trialIndex === 9, perseverativeResponse: this.trialIndex >= 9 && selectedOption === 1, targetMapping: this.expectedOption } : {}),
      ...(this.roomNumber === 19 ? { ruleTransitionType: this.cognitiveFlexibilityRuleTransitionType, ruleChangeSignaled: this.cognitiveFlexibilityRuleTransitionType === "switch", ruleBlock: Math.floor(this.trialIndex / 3) + 1, perseverativeResponse: this.cognitiveFlexibilityRuleTransitionType === "switch" && selectedOption === (this.rule === "REVERSED_MATCH" ? (this.expectedOption + 2) % 3 : (this.expectedOption + 1) % 3) } : {}),
      ...(this.integratedCheckTrial ? { integratedTaskFamily: this.integratedCheckTrial.familyId, anchorItemId: this.integratedCheckTrial.anchorItemId, formId: this.integratedCheckTrial.formId, distractorCondition: this.integratedCheckTrial.distractorCondition } : {})
    };
    this.responses.push(response);
    if (this.roomNumber === 12) {
      this.uncertaintyPhase = "confidence";
      this.tracker.log("ASSESSMENT_RESPONSE", { roomId: this.roomId, investigationArea: this.spec.investigationArea, taskType: this.getTaskType(), taskVersion: this.taskVersion, ...response });
      const hint = document.getElementById("pg-hint");
      if (hint) hint.textContent = "میزان اطمینان خود را ثبت کن: چپ = کم، وسط = متوسط، راست = زیاد.";
      return;
    }
    this.noGoRecorded = true;
    this.responseDeadline = 0;
    this.tracker.log("ASSESSMENT_RESPONSE", {
      roomId: this.roomId,
      investigationArea: this.spec.investigationArea,
      taskType: this.getTaskType(),
      taskVersion: this.taskVersion,
      ...response
    });
    this.trialIndex += 1;
    if (this.trialIndex < this.trialCount) this.beginTrial();
    else this.finishTrials();
  }

  chooseMemoryResponse(objectId) {
    if (this.memoryPhase !== "recall") {
      this.tracker.log("ASSESSMENT_PREMATURE_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "WORKING_MEMORY", taskVersion: this.taskVersion });
      return;
    }
    const selectedOption = OPTION_IDS.indexOf(objectId);
    if (selectedOption > 2) return;
    const expectedOption = this.memorySequence[this.memoryResponseIndex];
    const correct = selectedOption === expectedOption;
    this.tracker.log("ASSESSMENT_RESPONSE", {
      roomId: this.roomId, investigationArea: this.spec.investigationArea,
      taskType: "WORKING_MEMORY", taskVersion: this.taskVersion,
      trialIndex: this.trialIndex + 1, sequencePosition: this.memoryResponseIndex + 1,
      selectedOption, expectedOption, correct, responseType: "sequence_recall",
      responseLatencyMs: Math.max(0, Math.round(performance.now() - this.memoryRecallStartedAt))
    });
    this.memoryResponseIndex += 1;
    this.responses.push({ trialIndex: this.trialIndex + 1, selectedOption, expectedOption, correct, responseType: "sequence_recall" });
    if (this.memoryResponseIndex >= this.memorySequence.length) {
      this.trialIndex += 1;
      if (this.adaptive && !this.practice) {
        // Longer after a correct sequence; stop after two failures at one length.
        if (this.responses.slice(-this.memorySequence.length).every(r => r.correct)) {
          this.maxSpan = this.spanLength; this.spanLength += 1; this.spanFails = 0;
        } else this.spanFails += 1;
        if (this.spanFails >= 2 || this.spanLength > 8) this.trialCount = this.trialIndex;
      }
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
    } else {
      const hint = document.getElementById("pg-hint");
      if (hint) hint.textContent = `دنباله را بازسازی کن: پاسخ ${this.memoryResponseIndex + 1} از ${this.memorySequence.length}.`;
    }
  }

  chooseDividedAttention(objectId) {
    if (!this.stimulusVisible) {
      this.tracker.log("ASSESSMENT_PREMATURE_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "DIVIDED_ATTENTION", taskVersion: this.taskVersion });
      return;
    }
    const selectedOption = OPTION_IDS.indexOf(objectId);
    const responseLatencyMs = Math.max(0, Math.round(performance.now() - this.trialStartedAt));
    if (this.dividedAttentionPhase === "primary_only") {
      const correct = selectedOption === this.expectedOption;
      this.responses.push({ trialIndex: this.trialIndex + 1, phase: "primary_only", dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.expectedOption, correct, responseLatencyMs });
      this.tracker.log("ASSESSMENT_RESPONSE", { roomId: this.roomId, investigationArea: this.spec.investigationArea, taskType: "DIVIDED_ATTENTION_PRIMARY_BASELINE", taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.expectedOption, correct, responseLatencyMs });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial(); else this.finishTrials();
      return;
    }
    if (this.dividedAttentionPhase === "secondary_only") this.secondaryPhase = 1;
    if (this.secondaryPhase === 0) {
      this.primaryResponse = { selectedOption, correct: selectedOption === this.expectedOption, responseLatencyMs };
      this.responses.push({ trialIndex: this.trialIndex + 1, phase: "primary", ...this.primaryResponse });
      this.tracker.log("ASSESSMENT_RESPONSE", {
        roomId: this.roomId, investigationArea: this.spec.investigationArea,
        taskType: "DIVIDED_ATTENTION_PRIMARY", taskVersion: this.taskVersion,
        trialIndex: this.trialIndex + 1, dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.expectedOption,
        correct: selectedOption === this.expectedOption, responseLatencyMs
      });
      this.secondaryPhase = 1;
      const hint = document.getElementById("pg-hint");
      if (hint) hint.textContent = this.secondaryFlashSequenceDone
        ? "حالا تعداد چشمک‌های نشانه کناری را انتخاب کن: یک، دو یا سه."
        : "پاسخ اول ثبت شد؛ چشمک‌های نشانه کناری را تا پایان دنبال کن.";
      return;
    }
    if (!this.secondaryFlashSequenceDone) {
      this.tracker.log("ASSESSMENT_PREMATURE_SECONDARY_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "DIVIDED_ATTENTION_SECONDARY", taskVersion: this.taskVersion });
      return;
    }
    if (selectedOption > 2) return;
    const reportedCount = selectedOption + 1;
    const correct = reportedCount === this.secondaryExpectedCount;
    this.responses.push({ trialIndex: this.trialIndex + 1, phase: "secondary", selectedOption, expectedOption: this.secondaryExpectedCount - 1, correct, responseLatencyMs, responseType: "secondary_count_report" });
    this.tracker.log("ASSESSMENT_RESPONSE", {
      roomId: this.roomId, investigationArea: this.spec.investigationArea,
      taskType: "DIVIDED_ATTENTION_SECONDARY", taskVersion: this.taskVersion,
      trialIndex: this.trialIndex + 1, dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.secondaryExpectedCount - 1,
      reportedCount, correct, responseLatencyMs, responseType: "secondary_count_report"
    });
    this.trialIndex += 1;
    if (this.trialIndex < this.trialCount) this.beginTrial();
    else this.finishTrials();
  }

  finishTrials() {
    if (this.practice) {
      this.practiceDone = true;
      this.cue.visible = false;
      if (this.distractorCue) this.distractorCue.visible = false;
      const practiceHint = document.getElementById("pg-hint");
      if (practiceHint) practiceHint.textContent = "تمرین تمام شد. برای شروع آزمون اصلی، در را انتخاب کن.";
      const practiceTarget = document.getElementById("pg-target");
      if (practiceTarget) practiceTarget.textContent = "پایان تمرین";
      return;
    }
    const scored = this.responses.filter(item => typeof item.correct === "boolean");
    const latencies = this.responses.map(item => item.responseLatencyMs).filter(Number.isFinite);
    this.tracker.log("ASSESSMENT_TASK_TRIALS_FINISHED", {
      roomId: this.roomId, trialCount: this.trialCount,
      responseCount: this.responses.length,
      scoredTrialCount: scored.length,
      correctResponses: scored.filter(item => item.correct).length,
      meanResponseLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
      ...(GO_NOGO_ROOMS.includes(this.roomNumber) ? { goNoGo: goNoGoMetrics(this.responses) } : {}),
      ...(this.roomNumber === 11 ? { interference: latencyCost(this.responses, "distractorCondition", "congruent", "incongruent") } : {}),
      ...(this.roomNumber === 19 ? { switchCost: latencyCost(this.responses, "ruleTransitionType", "repeat", "switch") } : {}),
      ...(this.adaptive ? { memorySpan: this.maxSpan } : {})
    });
    const hint = document.getElementById("pg-hint");
    if (hint) hint.textContent = "پاسخ‌های این بخش ثبت شد. برای ادامه، در خروج را انتخاب کن.";
    const target = document.getElementById("pg-target");
    if (target) target.textContent = `بخش ${this.roomNumber} · پاسخ‌ها ثبت شد`;
  }

  finish() {
    if (this.practice) {
      if (this.practiceDone) this.startRealTrials();
      return;
    }
    if (this.completed || this.trialIndex < this.trialCount) return;
    this.completed = true;
    this.tracker.log("ROOM_COMPLETED", {
      roomId: this.roomId, investigationArea: this.spec.investigationArea,
      taskType: this.getTaskType(),
      taskVersion: this.taskVersion, responseCount: this.responses.length,
      durationMs: Math.round(performance.now() - this.startedAt),
      completionStatus: "completed"
    });
    window.dispatchEvent(new CustomEvent("psychgame-assessment-room-complete", {
      detail: { roomId: this.roomId, roomNumber: this.roomNumber }
    }));
  }

  getInteractableObjects() { return Object.values(this.objects); }
  update() {
    if (this.completed || this.trialIndex >= this.trialCount) return;
    const now = performance.now();
    if (this.roomNumber === 3 && this.memoryPhase === "presenting" && now >= this.memoryNextAt) {
      if (!this.memoryFlashOn) {
        const color = COLORS[this.memorySequence[this.memoryIndex]];
        this.cue.material.color.setHex(color);
        this.cue.material.emissive.setHex(color);
        this.cue.visible = true;
        this.memoryFlashOn = true;
        this.memoryNextAt = now + 420;
      } else {
        this.cue.visible = false;
        this.memoryFlashOn = false;
        this.memoryIndex += 1;
        if (this.memoryIndex >= this.memorySequence.length) {
          this.memoryPhase = "recall";
          this.memoryRecallStartedAt = now;
          const hint = document.getElementById("pg-hint");
          if (hint) hint.textContent = `اکنون دنباله را بازسازی کن: پاسخ ۱ از ${this.memorySequence.length}.`;
        } else this.memoryNextAt = now + 220;
      }
    }
    if (this.roomNumber === 14 && !this.stimulusVisible && now - this.trialInitiatedAt >= this.stimulusDelayMs) {
      this.stimulusVisible = true;
      this.trialStartedAt = now;
      this.stimulusOnsetLatenessMs = Math.max(0, Math.round(now - (this.trialInitiatedAt + this.stimulusDelayMs)));
      this.noGoDeadline = this.noGo ? now + 1200 : 0;
      this.responseDeadline = this.noGo ? 0 : now + 1800;
      this.cue.visible = !this.noGo;
      this.tracker.log("ASSESSMENT_STIMULUS_PRESENTED", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "RESPONSE_LATENCY", taskVersion: this.taskVersion, stimulusDelayMs: this.stimulusDelayMs, foreperiodMs: this.responseLatencyTrial.foreperiodMs, responseLatencyTrialType: this.responseLatencyTrial.trialType, stimulusOnsetLatenessMs: this.stimulusOnsetLatenessMs, catchWindow: this.noGo });
      return;
    }
    if (this.paced && !this.stimulusVisible) {
      if (now - this.trialInitiatedAt < this.stimulusDelayMs) return;
      this.stimulusVisible = true;
      this.cue.visible = true;
      if (this.distractorCue) this.distractorCue.visible = this.distractorPending;
      this.trialStartedAt = now;
      this.noGoDeadline = this.noGo ? now + (this.roomNumber === 15 ? 1000 : 1200) : 0;
      this.responseDeadline = this.noGo ? 0 : now + (this.roomNumber === 15 ? 1800 : GO_NOGO_ROOMS.includes(this.roomNumber) ? 1500 : 2000);
      this.tracker.log("ASSESSMENT_STIMULUS_PRESENTED", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: this.getTaskType(), taskVersion: this.taskVersion, stimulusDelayMs: this.stimulusDelayMs });
      return;
    }
    if (this.roomNumber === 18 && !this.secondaryFlashSequenceDone && now >= this.secondaryFlashSequenceStartedAt) {
      const elapsed = now - this.secondaryFlashSequenceStartedAt;
      const completedPulses = Math.min(this.secondaryExpectedCount, Math.floor(elapsed / 300));
      const pulsePhaseMs = elapsed % 300;
      this.secondaryFlashesShown = Math.min(this.secondaryExpectedCount, completedPulses + 1);
      this.secondaryFlashOn = elapsed < this.secondaryFlashSequenceDurationMs && pulsePhaseMs < 120;
      if (this.distractorCue) this.distractorCue.visible = this.secondaryFlashOn;
      if (elapsed >= this.secondaryFlashSequenceDurationMs) {
        this.secondaryFlashSequenceDone = true;
        this.secondaryFlashOn = false;
        if (this.distractorCue) this.distractorCue.visible = false;
        this.secondaryFlashesShown = this.secondaryExpectedCount;
        this.tracker.log("ASSESSMENT_SECONDARY_SEQUENCE_COMPLETED", {
          roomId: this.roomId, taskType: "DIVIDED_ATTENTION_SECONDARY",
          taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1,
          expectedFlashCount: this.secondaryExpectedCount,
          shownFlashCount: this.secondaryFlashesShown,
          stimulusAvailable: Boolean(this.distractorCue)
        });
        if (this.secondaryPhase === 1) {
          const hint = document.getElementById("pg-hint");
          if (hint) hint.textContent = "حالا تعداد چشمک‌های نشانه کناری را انتخاب کن: یک، دو یا سه.";
        }
      }
    }
    if (this.noGo && !this.noGoRecorded && now >= this.noGoDeadline) {
      this.noGoRecorded = true;
      this.responses.push({ trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: null, correct: true, responseType: "correct_withholding", responseLatencyMs: null, rule: "NO_GO", ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: "no_go" } : {}) });
      this.tracker.log("ASSESSMENT_NO_RESPONSE", {
        roomId: this.roomId, trialIndex: this.trialIndex + 1,
        taskType: this.roomNumber === 9 ? "SUSTAINED_ATTENTION" : this.roomNumber === 14 ? "RESPONSE_LATENCY" : this.roomNumber === 15 ? "RESPONSE_INHIBITION" : "GO_NO_GO", taskVersion: this.taskVersion,
        stimulusClass: this.roomNumber === 9 ? "non_target" : null,
        ...(this.responseLatencyTrial ? { responseLatencyTrialType: "catch", foreperiodMs: this.responseLatencyTrial.foreperiodMs, stimulusOnsetLatenessMs: this.stimulusOnsetLatenessMs } : {}),
        ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: "no_go" } : {}),
        responseType: "correct_withholding", correct: true, responseLatencyMs: null
      });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
      return;
    }
    if ((this.roomNumber === 15 || this.paced) && !this.noGo && this.stimulusVisible && this.responseDeadline > 0 && now >= this.responseDeadline) {
      this.tracker.log("ASSESSMENT_NO_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: this.getTaskType(), taskVersion: this.taskVersion, responseInhibitionTrialType: "go", responseType: "omitted_go_response", correct: false, responseLatencyMs: null });
      this.responses.push({ trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: this.expectedOption, correct: false, responseType: "omitted_go_response", responseLatencyMs: null, responseInhibitionTrialType: "go" });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
      return;
    }
    if (this.roomNumber === 14 && this.stimulusVisible && !this.noGo && this.responseDeadline > 0 && now >= this.responseDeadline) {
      this.tracker.log("ASSESSMENT_NO_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "RESPONSE_LATENCY", taskVersion: this.taskVersion, responseLatencyTrialType: this.responseLatencyTrial.trialType, foreperiodMs: this.responseLatencyTrial.foreperiodMs, responseType: "omitted_response_timeout", correct: null, responseLatencyMs: null });
      this.responses.push({ trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: this.expectedOption, correct: null, responseType: "omitted_response_timeout", responseLatencyMs: null });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
    }
  }
  destroy() { this.objects = {}; if (this.distractorCue) this.scene.remove(this.distractorCue); }
}
