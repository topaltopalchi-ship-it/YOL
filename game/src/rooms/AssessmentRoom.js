import * as THREE from "three";
import { createSeededRandom } from "./SeededRandom.js";
import { createAssessmentCueGeometry, createAssessmentOptionGeometry, createAssessmentRoomEnvironment } from "./AssessmentRoomVisuals.js";

/**
 * Shared, non-therapeutic assessment task shell for all 20 rooms.
 * It records task-level observations only. It is not a validated clinical test.
 */
export const ASSESSMENT_ROOM_SPECS = Object.freeze({
  1:  { investigationArea: "response_selection_inhibition", title: "Response Selection and Inhibition", prompt: "به نشانه هدف پاسخ بده و در نوبت‌های بدون هدف هیچ گزینه‌ای را انتخاب نکن." },
  2:  { investigationArea: "selective_attention", title: "Selective Attention", prompt: "فقط نشانه مرکزی را دنبال کن؛ نشانه کناری مزاحم و نامرتبط است." },
  3:  { investigationArea: "working_memory", title: "Working Memory", prompt: "دنباله رنگ‌ها را به خاطر بسپار و سپس آن را به همان ترتیب بازسازی کن." },
  4:  { investigationArea: "route_cost_comparison", title: "Route Cost Comparison", prompt: "هزینه سه مسیر فرضی را مقایسه کن و مسیر با کمترین هزینه عددی را انتخاب کن؛ این تکلیف ناوبری فضایی واقعی نیست." },
  5:  { investigationArea: "repeated_checking", title: "Repeated Information Checking", prompt: "اطلاعات ثابت است؛ تعداد دفعات بازبینی پیش از انتخاب ثبت می‌شود." },
  6:  { investigationArea: "ambiguous_cue_integration", title: "Ambiguous Cue Integration", prompt: "دو نشانه مستقل را مقایسه کن: اگر هم‌رنگ‌اند همان رنگ را انتخاب کن؛ اگر متناقض یا ناکافی‌اند «نامشخص» را انتخاب کن." },
  7:  { investigationArea: "social_cue_interpretation", title: "Social Cue Interpretation", prompt: "چپ: درخواست توضیح؛ وسط: برداشت خنثی؛ راست: حدس درباره نیت. پاسخ درست یا غلطی وجود ندارد." },
  8:  { investigationArea: "self_reported_context", title: "Self-Reported Context", prompt: "این بخش اختیاری است؛ وضعیت خود را گزارش کن. پاسخ‌ها خوداظهاری‌اند و مشاهده عینی محسوب نمی‌شوند." },
  9:  { investigationArea: "sustained_attention", title: "Sustained Attention", prompt: "در جریان پیوسته نشانه‌ها، هر بار که محرک هدف ظاهر شد گزینه هم‌رنگ را انتخاب کن؛ در نوبت‌های بدون هدف پاسخ نده." },
  10: { investigationArea: "same_session_choice_consistency", title: "Same-Session Choice Consistency", prompt: "به شش موقعیت فرضی پاسخ بده؛ هر موقعیت دوبار با ترتیب متفاوت نمایش داده می‌شود. هیچ پاسخ درست یا غلطی وجود ندارد." },
  11: { investigationArea: "distractor_resistance", title: "Distractor Resistance", prompt: "فقط نشانه مرکزی را دنبال کن؛ نشانه کناری اطلاعات مربوط به پاسخ این نوبت نیست." },
  12: { investigationArea: "uncertainty_processing", title: "Uncertainty Processing", prompt: "در بعضی نوبت‌ها نشانه ناقص است؛ فقط وقتی اطلاعات کافی است رنگ متناظر را انتخاب کن و در غیر این صورت «نامشخص» را بزن." },
  13: { investigationArea: "rule_reversal_adaptation", title: "Rule Reversal Adaptation", prompt: "در ۹ نوبت اول رنگ هدف نارنجی است؛ سپس قاعده عوض می‌شود و رنگ هدف سبز خواهد بود. در هر نوبت گزینه هم‌رنگ هدف را انتخاب کن. پاسخ‌ها بدون بازخورد ثبت می‌شوند." },
  14: { investigationArea: "response_latency", title: "Response Latency", prompt: "منتظر ظاهر شدن نشانه بمان و سپس گزینه هم‌رنگ را انتخاب کن." },
  15: { investigationArea: "response_inhibition", title: "Delayed Stop-Signal Pilot", prompt: "در همه نوبت‌ها به نشانه رنگی پاسخ بده؛ در بعضی نوبت‌ها پس از شروع نشانه، علامت توقف جداگانه ظاهر می‌شود و باید تلاش کنی پاسخ را متوقف کنی." },
  16: { investigationArea: "neutral_route_preference", title: "Neutral Route Preference", prompt: "گزینه سمت چپ مسیر کوتاه، گزینه وسط مسیر متوسط و گزینه سمت راست مسیر طولانی است. مسیر ترجیحی خود را انتخاب کن؛ هیچ گزینه‌ای بهتر یا بدتر نیست." },
  17: { investigationArea: "delay_choice", title: "Hypothetical Delay Choice", prompt: "از چپ به راست: مقدار کمتر اکنون، مقدار متوسط پس از انتظار کوتاه، یا مقدار بیشتر پس از انتظار طولانی. انتخاب فرضی است و پاداش واقعی وجود ندارد." },
  18: { investigationArea: "divided_attention", title: "Divided Attention", prompt: "هم‌زمان نشانه مرکزی را دنبال کن و تعداد چشمک‌های نشانه کناری را به خاطر بسپار؛ ابتدا رنگ مرکزی و سپس تعداد چشمک‌ها را گزارش کن." },
  19: { investigationArea: "cognitive_flexibility", title: "Rule Switching", prompt: "قاعده انتخاب ممکن است تغییر کند؛ در هر نوبت به دستور فعلی توجه کن." },
  20: { investigationArea: "integrated_consistency_check", title: "Integrated Consistency Check", prompt: "چند قاعده آشنا با ترتیب تازه ارائه می‌شوند؛ هر بار قاعده جاری را دنبال کن." }
});

const COLORS = [0x4b91c8, 0xc28b48, 0x7d9b78];
const OPTION_IDS = ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"];
const CHECKING_ITEMS = Object.freeze([
  { itemId: "CHECK_01", information: "قرار ملاقات: سه‌شنبه، ساعت ۱۰:۳۰، اتاق ۴.", question: "قرار ملاقات در چه ساعتی است؟", options: ["۰۹:۳۰", "۱۰:۳۰", "۱۱:۳۰"], expectedOption: 1 },
  { itemId: "CHECK_02", information: "تحویل بسته: پنج‌شنبه، ورودی شمالی ساختمان.", question: "بسته از کدام ورودی تحویل می‌شود؟", options: ["ورودی جنوبی", "ورودی اصلی", "ورودی شمالی"], expectedOption: 2 },
  { itemId: "CHECK_03", information: "رزرو کتابخانه: میز شماره ۱۲، طبقه دوم.", question: "شماره میز رزروشده چیست؟", options: ["میز ۱۰", "میز ۱۲", "میز ۲۱"], expectedOption: 1 },
  { itemId: "CHECK_04", information: "سرویس رفت‌وآمد: حرکت ساعت ۰۸:۱۵ از سکوی ۳.", question: "سرویس از کدام سکو حرکت می‌کند؟", options: ["سکوی ۲", "سکوی ۳", "سکوی ۴"], expectedOption: 1 },
  { itemId: "CHECK_05", information: "کلاس آموزشی: سالن آفتاب، طبقه اول، صندلی ردیف B.", question: "کلاس در کدام سالن برگزار می‌شود؟", options: ["سالن آفتاب", "سالن باران", "سالن سپهر"], expectedOption: 0 },
  { itemId: "CHECK_06", information: "فاکتور خرید: شماره ۴۸۲۷، مبلغ ۳۶ یورو.", question: "شماره فاکتور چیست؟", options: ["۴۸۲۷", "۴۸۷۲", "۴۲۸۷"], expectedOption: 0 },
  { itemId: "CHECK_07", information: "زمان مراجعه: جمعه، ساعت ۱۴:۰۰، پذیرش طبقه همکف.", question: "زمان مراجعه چه ساعتی است؟", options: ["۱۲:۰۰", "۱۳:۰۰", "۱۴:۰۰"], expectedOption: 2 },
  { itemId: "CHECK_08", information: "کمد امانات: شماره ۲۶، کلید آبی.", question: "شماره کمد امانات چیست؟", options: ["۲۶", "۲۸", "۶۲"], expectedOption: 0 },
  { itemId: "CHECK_09", information: "جلسه گروهی: اتاق ۷، روز دوشنبه، ساعت ۱۱:۰۰.", question: "جلسه در کدام اتاق است؟", options: ["اتاق ۵", "اتاق ۷", "اتاق ۹"], expectedOption: 1 },
  { itemId: "CHECK_10", information: "رسید ارسال: کد پیگیری ۷۱۵۹۳، شرکت پست مرکزی.", question: "کد پیگیری کدام است؟", options: ["۷۱۵۳۹", "۷۱۵۹۳", "۷۱۹۵۳"], expectedOption: 1 },
  { itemId: "CHECK_11", information: "برنامه بازدید: ورودی شرقی، ساعت ۰۹:۴۵.", question: "ورودی تعیین‌شده کدام است؟", options: ["ورودی غربی", "ورودی شمالی", "ورودی شرقی"], expectedOption: 2 },
  { itemId: "CHECK_12", information: "تحویل مدارک: باجه ۵، پیش از ساعت ۱۶:۰۰.", question: "مدارک باید به کدام باجه تحویل شود؟", options: ["باجه ۳", "باجه ۵", "باجه ۶"], expectedOption: 1 }
]);

const SELF_REPORTED_CONTEXT_ITEMS = Object.freeze([
  { itemId: "CONTEXT_FATIGUE", domain: "fatigue", question: "در این جلسه میزان خستگی خود را چگونه ارزیابی می‌کنی؟", labels: ["low", "moderate", "high"] },
  { itemId: "CONTEXT_STRESS", domain: "perceived_stress", question: "سطح فشار روانی احساس‌شده در حال حاضر را چگونه توصیف می‌کنی؟", labels: ["low", "moderate", "high"] },
  { itemId: "CONTEXT_SLEEP", domain: "recent_sleep_quality", question: "کیفیت خواب اخیرت را چگونه ارزیابی می‌کنی؟", labels: ["poor", "moderate", "good"] },
  { itemId: "CONTEXT_DISCOMFORT", domain: "current_physical_discomfort", question: "میزان ناراحتی جسمی یا درد در این لحظه را چگونه ارزیابی می‌کنی؟", labels: ["low", "moderate", "high"] },
  { itemId: "CONTEXT_ENVIRONMENT", domain: "perceived_environmental_noise", question: "سطح سر و صدا یا شلوغی محیط اطراف را چگونه ارزیابی می‌کنی؟", labels: ["low", "moderate", "high"] },
  { itemId: "CONTEXT_MOTIVATION", domain: "motivation_to_continue", question: "میزان انگیزه‌ات برای ادامه این جلسه چقدر است؟", labels: ["low", "moderate", "high"] }
]);

const SOCIAL_CUE_SCENARIOS = Object.freeze([
  "موقعیت: همکار در پیام کوتاهی می‌نویسد «بعداً صحبت کنیم».",
  "موقعیت: دوستی دیر پاسخ داده و دلیل آن مشخص نیست.",
  "موقعیت: فردی در گفتگو برای چند لحظه سکوت می‌کند.",
  "موقعیت: همکارت با لحنی کوتاه می‌گوید «متوجه شدم».",
  "موقعیت: دوستی برنامه‌ای را بدون توضیح تغییر می‌دهد.",
  "موقعیت: فردی هنگام گفتگو کمتر از معمول تماس چشمی دارد.",
  "موقعیت: همکاری ایمیل کوتاهی با یک کلمه «باشه» فرستاده است.",
  "موقعیت: دوستی پیام تو را دیر دیده و فقط یک شکلک فرستاده است.",
  "موقعیت: فروشنده هنگام پاسخ کوتاه جواب می‌دهد.",
  "موقعیت: فردی در جلسه بدون توضیح صندلی‌اش را عوض می‌کند.",
  "موقعیت: همسایه با سرعت از کنارت رد می‌شود و سلام نمی‌کند.",
  "موقعیت: همکارت پیشنهادت را با مکث کوتاه می‌پذیرد."
]);

const CONSISTENCY_ITEMS = Object.freeze([
  { itemId: "SCENARIO_A", scenarioText: "برای شروع یک کار تازه، کدام نوع راهنما را ترجیح می‌دهی؟", options: ["راهنمای گام‌به‌گام", "نمونه انجام‌شده", "توضیح کوتاه"] },
  { itemId: "SCENARIO_B", scenarioText: "برای یادآوری یک قرار، کدام روش را انتخاب می‌کنی؟", options: ["یادداشت نوشتاری", "هشدار تلفن", "تقویم کاغذی"] },
  { itemId: "SCENARIO_C", scenarioText: "در یک مسیر ناآشنا، کدام اطلاعات را اول می‌خواهی؟", options: ["نقشه", "نشانه‌های مسیر", "توضیح فرد محلی"] },
  { itemId: "SCENARIO_D", scenarioText: "برای انتخاب بین چند گزینه، چه کمکی مفیدتر است؟", options: ["مقایسه مزایا", "دیدن نمونه", "گرفتن نظر دیگران"] },
  { itemId: "SCENARIO_E", scenarioText: "برای یادگیری موضوع تازه، کدام شیوه را ترجیح می‌دهی؟", options: ["خواندن متن", "دیدن تصویر", "تمرین عملی"] },
  { itemId: "SCENARIO_F", scenarioText: "در برنامه روزانه، کدام شیوه سازماندهی را انتخاب می‌کنی؟", options: ["فهرست کارها", "تقویم زمانی", "اولویت‌بندی ذهنی"] }
]);

export class AssessmentRoom {
  constructor(scene, tracker, roomNumber, options = {}) {
    this.scene = scene;
    this.tracker = tracker;
    this.roomNumber = Number(roomNumber);
    const requestedSeed = options?.seed ?? tracker?.getSessionId?.();
    this.assessmentSeed = String(requestedSeed ?? `${Date.now()}-${Math.floor(Math.random() * 0xffffffff)}`);
    this.taskVersion = this.roomNumber === 4 ? "1.30.0" : this.roomNumber === 3 ? "1.29.0" : this.roomNumber === 2 ? "1.28.0" : this.roomNumber === 1 ? "1.27.0" : this.roomNumber === 10 ? "1.25.0" : this.roomNumber === 20 ? "1.24.0" : this.roomNumber === 7 ? "1.23.0" : this.roomNumber === 5 ? "1.21.0" : this.roomNumber === 6 ? "1.19.0" : this.roomNumber === 19 ? "1.14.0" : this.roomNumber === 18 ? "1.16.0" : this.roomNumber === 17 ? "1.12.0" : [13, 16].includes(this.roomNumber) ? "1.18.0"  : this.roomNumber === 15 ? "1.31.0" : this.roomNumber === 14 ? "1.9.0" : this.roomNumber === 12 ? "1.8.0" : this.roomNumber === 8 ? "1.26.0" : this.roomNumber <= 8 ? "1.16.0" : [9, 10].includes(this.roomNumber) ? "1.17.0" : "1.7.0";
    this.roomId = `ROOM_${String(this.roomNumber).padStart(2, "0")}`;
    this.random = createSeededRandom(`${this.assessmentSeed}:${this.roomId}`);
    this.spec = ASSESSMENT_ROOM_SPECS[this.roomNumber];
    if (!this.spec) throw new Error(`Unsupported assessment room: ${roomNumber}`);
    this.objects = {};
    this.completed = false;
    this.startedAt = 0;
    this.trialIndex = 0;
    this.trialStartedAt = 0;
    this.responses = [];
    this.expectedOption = 0;
    this.trialCount = this.roomNumber === 9 ? 32 : this.roomNumber === 10 ? 12 : [11, 12, 13].includes(this.roomNumber) ? 18 : this.roomNumber === 14 ? 24 : this.roomNumber === 15 ? 30 : [18, 19, 20].includes(this.roomNumber) ? 18 : [16, 17].includes(this.roomNumber) ? 12 : this.roomNumber === 1 ? 20 : this.roomNumber === 2 ? 18 : this.roomNumber === 3 ? 6 : [4, 5, 6, 7].includes(this.roomNumber) ? 12 : 6;
    this.memorySequenceSchedule = this.roomNumber === 3 ? Array.from({ length: this.trialCount }, (_, trialIndex) => {
      const sequence = [];
      const sequenceLength = trialIndex + 2;
      for (let position = 0; position < sequenceLength; position += 1) {
        const choices = [0, 1, 2].filter(option => option !== sequence[position - 1]);
        sequence.push(choices[Math.floor(this.random() * choices.length)]);
      }
      return sequence;
    }) : null;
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
    this.checkingSchedule = this.roomNumber === 5 ? (() => { const items = CHECKING_ITEMS.map(item => ({ ...item })); for (let index = items.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [items[index], items[swapIndex]] = [items[swapIndex], items[index]]; } return items; })() : null;
    this.routeCostSchedule = this.roomNumber === 4 ? (() => { const trials = [[4,2,5],[3,5,2],[2,4,3],[5,3,4],[3,2,4],[4,5,2],[2,5,3],[5,2,3],[4,3,5],[3,4,2],[5,4,3],[2,3,4]]; for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; } return trials; })() : null;
    this.checkingTrial = null;
    this.socialCueSchedule = this.roomNumber === 7 ? (() => { const scenarios = SOCIAL_CUE_SCENARIOS.map((scenarioText, index) => ({ scenarioId: `SOCIAL_CUE_${String(index + 1).padStart(2, "0")}`, scenarioText })); for (let index = scenarios.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [scenarios[index], scenarios[swapIndex]] = [scenarios[swapIndex], scenarios[index]]; } return scenarios; })() : null;
    this.socialCueTrial = null;
    this.selfReportedContextItem = null;
    this.rule = "MATCH_CUE";
    this.noGo = false;
    this.noGoDeadline = 0;
    this.noGoRecorded = false;
    this.stopSignalCuePlannedAt = 0;
    this.stopSignalCueActualAt = null;
    this.stopSignalDeadline = 0;
    this.stopSignalResponseRecorded = false;
    this.stopSignalCue = null;
    this.room15TrialInterrupted = false;
    this.room15InterruptedAt = null;
    this.visibilityChangeHandler = null;
    this.consistencyTrial = null;
    this.uncertaintyPhase = "decision";
    this.uncertaintyTrial = null;
    this.dividedAttentionSchedule = this.roomNumber === 18 ? (() => {
      const phases = [
        ...Array.from({ length: 6 }, () => ({ phase: "primary_only", secondaryExpectedCount: null })),
        ...["secondary_only", "dual"].flatMap(phase => [1, 1, 2, 2, 3, 3].map(secondaryExpectedCount => ({ phase, secondaryExpectedCount })))
      ];
      for (let index = phases.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [phases[index], phases[swapIndex]] = [phases[swapIndex], phases[index]]; }
      return phases;
    })() : null;
    this.integratedCheckSchedule = this.roomNumber === 20 ? (() => {
      const families = [
        { familyId: "attention_anchor", rule: "MATCH_CUE", options: [0, 1, 2], distractors: [null, null, null] },
        { familyId: "rule_mapping_anchor", rule: "REVERSED_MATCH", options: [1, 2, 0], distractors: [null, null, null] },
        { familyId: "distractor_anchor", rule: "MATCH_CUE", options: [2, 0, 1], distractors: ["congruent", "incongruent", "neutral"] }
      ];
      const trials = families.flatMap(family => family.options.flatMap((expectedOption, index) => ["FORM_A", "FORM_B"].map(formId => ({ familyId: family.familyId, rule: family.rule, anchorItemId: `${family.familyId}_${String.fromCharCode(65 + index)}`, expectedOption, formId, distractorCondition: family.distractors[index] }))));
      for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
      return trials;
    })() : null;
    this.cognitiveFlexibilitySchedule = this.roomNumber === 19 ? (() => {
      const firstRule = this.random() < 0.5 ? "MATCH_CUE" : "REVERSED_MATCH";
      const secondRule = firstRule === "MATCH_CUE" ? "REVERSED_MATCH" : "MATCH_CUE";
      return Array.from({ length: 18 }, (_, index) => Math.floor(index / 3) % 2 === 0 ? firstRule : secondRule);
    })() : null;
    this.consistencyOrder = this.roomNumber === 10 ? (() => {
      const shuffledItems = () => {
        const items = [0, 1, 2, 3, 4, 5];
        for (let index = items.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(this.random() * (index + 1));
          [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
        }
        return items;
      };
      return [...shuffledItems(), ...shuffledItems()];
    })() : null;
    this.responseSelectionSchedule = this.roomNumber === 1 ? (() => {
      const trials = [...Array(15).fill({ noGo: false }), ...Array(5).fill({ noGo: true })].map(item => ({ ...item }));
      const hasAdjacentNoGo = items => items.some((item, index) => item.noGo && items[index - 1]?.noGo);
      for (let attempt = 0; attempt < 100; attempt += 1) {
        for (let index = trials.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(this.random() * (index + 1));
          [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]];
        }
        if (!hasAdjacentNoGo(trials)) return trials;
      }
      return trials;
    })() : null;
    this.selectiveAttentionSchedule = this.roomNumber === 2 ? (() => {
      const targets = [...Array(6).fill(0), ...Array(6).fill(1), ...Array(6).fill(2)];
      for (let index = targets.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(this.random() * (index + 1));
        [targets[index], targets[swapIndex]] = [targets[swapIndex], targets[index]];
      }
      return targets;
    })() : null;
    this.sustainedAttentionSchedule = this.roomNumber === 9 ? (() => {
      const shuffle = list => {
        for (let index = list.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(this.random() * (index + 1));
          [list[index], list[swapIndex]] = [list[swapIndex], list[index]];
        }
        return list;
      };
      const hasLongRun = options => {
        let run = 1;
        for (let index = 1; index < options.length; index += 1) {
          run = options[index] === options[index - 1] ? run + 1 : 1;
          if (run > 3) return true;
        }
        return false;
      };
      let targetOptions = null;
      for (let attempt = 0; attempt < 100; attempt += 1) {
        const candidate = shuffle([...Array(8).fill(0), ...Array(8).fill(1), ...Array(8).fill(2)]);
        if (!hasLongRun(candidate)) { targetOptions = candidate; break; }
      }
      if (!targetOptions) targetOptions = shuffle([...Array(8).fill(0), ...Array(8).fill(1), ...Array(8).fill(2)]);
      const gapIndices = new Set(shuffle(Array.from({ length: 23 }, (_, index) => index)).slice(0, 8));
      const schedule = [];
      targetOptions.forEach((expectedOption, index) => {
        schedule.push({ noGo: false, expectedOption });
        if (gapIndices.has(index)) schedule.push({ noGo: true, expectedOption: null });
      });
      return schedule;
    })() : null;
    this.responseInhibitionSchedule = this.roomNumber === 15 ? (() => {
      const trials = [...Array.from({ length: 20 }, () => ({ trialType: "go" })), ...Array.from({ length: 10 }, () => ({ trialType: "stop" }))];
      for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
      return trials;
    })() : null;
    this.neutralRoutePreferenceSchedule = this.roomNumber === 16 ? (() => {
      const scenarios = [
        { scenarioId: "ROUTE_CONTEXT_01", context: "مسیر رسیدن به یک کتابخانه محلی", options: ["کوتاه‌تر، با پله بیشتر", "زمان متوسط، سطح هموار", "طولانی‌تر، بدون پله"] },
        { scenarioId: "ROUTE_CONTEXT_02", context: "انتخاب مسیر پیاده‌روی تا یک فروشگاه", options: ["مسیر خلوت‌تر و کمی طولانی‌تر", "مسیر با رفت‌وآمد متوسط", "مسیر کوتاه‌تر و شلوغ‌تر"] },
        { scenarioId: "ROUTE_CONTEXT_03", context: "مسیر فرضی در یک پارک عمومی", options: ["مسیر مستقیم با سطح ناهموار", "مسیر متوسط با سطح معمولی", "مسیر دورتر با سطح صاف"] },
        { scenarioId: "ROUTE_CONTEXT_04", context: "رسیدن به یک ایستگاه حمل‌ونقل", options: ["پیاده‌روی کوتاه و انتظار بیشتر", "پیاده‌روی و انتظار متوسط", "پیاده‌روی بیشتر و انتظار کمتر"] },
        { scenarioId: "ROUTE_CONTEXT_05", context: "انتخاب مسیر بین دو ساختمان عمومی", options: ["مسیر کوتاه با چند پیچ", "مسیر متوسط و مستقیم", "مسیر طولانی با نشانه‌های بیشتر"] },
        { scenarioId: "ROUTE_CONTEXT_06", context: "مسیر فرضی کنار یک فضای سبز", options: ["مسیر کوتاه‌تر با شیب بیشتر", "مسیر متوسط با شیب کم", "مسیر طولانی و تقریباً هموار"] }
      ];
      const schedule = scenarios.flatMap(scenario => [
        { ...scenario, formId: "FORM_A", options: [...scenario.options], presentationOrder: "forward" },
        { ...scenario, formId: "FORM_B", options: [...scenario.options].reverse(), presentationOrder: "reversed" }
      ]);
      for (let index = schedule.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [schedule[index], schedule[swapIndex]] = [schedule[swapIndex], schedule[index]]; }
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
      for (let index = conditions.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [conditions[index], conditions[swapIndex]] = [conditions[swapIndex], conditions[index]]; }
      return conditions;
    })() : null;
    this.ambiguitySchedule = this.roomNumber === 6 ? (() => { const trials = [...Array.from({ length: 4 }, () => "consistent"), ...Array.from({ length: 4 }, () => "conflicting"), ...Array.from({ length: 4 }, () => "insufficient")].map((condition, index) => ({ condition, primaryCueIndex: condition === "insufficient" ? null : index % 3, secondaryCueIndex: condition === "conflicting" ? (index % 3 + 1) % 3 : condition === "consistent" ? index % 3 : null })); for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; } return trials; })() : null;
    this.responseLatencySchedule = this.roomNumber === 14 ? (() => {
      const trials = [...Array.from({ length: 8 }, () => ({ trialType: "simple" })), ...Array.from({ length: 12 }, () => ({ trialType: "choice" })), ...Array.from({ length: 4 }, () => ({ trialType: "catch" }))];
      for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
      const foreperiods = Array.from({ length: 24 }, (_, index) => [700, 900, 1200, 1600][index % 4]);
      for (let index = foreperiods.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(this.random() * (index + 1)); [foreperiods[index], foreperiods[swapIndex]] = [foreperiods[swapIndex], foreperiods[index]]; }
      return trials.map((trial, index) => ({ ...trial, foreperiodMs: foreperiods[index] }));
    })() : null;
  }

  getTaskType() {
    const taskTypes = {
      1: "RESPONSE_SELECTION_INHIBITION",
      2: "SELECTIVE_ATTENTION",
      3: "WORKING_MEMORY",
      4: "ROUTE_COST_COMPARISON",
      5: "REPEATED_INFORMATION_CHECKING",
      6: "AMBIGUOUS_CUE_INTEGRATION",
      7: "SOCIAL_CUE_INTERPRETATION",
      8: "SELF_REPORTED_CONTEXT",
      9: "SUSTAINED_ATTENTION",
      10: "SAME_SESSION_CHOICE_CONSISTENCY",
      11: "DISTRACTOR_RESISTANCE",
      12: "UNCERTAINTY_PROCESSING",
      13: "RULE_REVERSAL_ADAPTATION",
      14: "RESPONSE_LATENCY",
      15: "RESPONSE_INHIBITION",
      16: "NEUTRAL_ROUTE_PREFERENCE",
      17: "DELAY_CHOICE",
      18: "DIVIDED_ATTENTION",
      19: "COGNITIVE_FLEXIBILITY",
      20: "INTEGRATED_CONSISTENCY_CHECK"
    };
    return taskTypes[this.roomNumber] || "UNSPECIFIED_ASSESSMENT";
  }

  recordRecheck() {
    if (this.roomNumber !== 5 || this.trialIndex >= this.trialCount) return;
    this.recheckCount += 1;
    this.tracker.log("ASSESSMENT_INFORMATION_RECHECK", {
      roomId: this.roomId, trialIndex: this.trialIndex + 1,
      recheckCount: this.recheckCount, taskType: "REPEATED_INFORMATION_CHECKING",
      taskVersion: this.taskVersion, itemId: this.checkingTrial?.itemId ?? null,
      informationText: this.checkingTrial?.information ?? null, questionText: this.checkingTrial?.question ?? null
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
    this.environmentProfile = createAssessmentRoomEnvironment(this.scene, this.roomNumber);

    this.cue = new THREE.Mesh(
      createAssessmentCueGeometry(this.roomNumber),
      new THREE.MeshStandardMaterial({ color: COLORS[0], emissive: COLORS[0], emissiveIntensity: 0.28 })
    );
    this.cue.position.set(0, 2.8, -2.2);
    this.scene.add(this.cue);
    if (this.roomNumber === 15) {
      this.stopSignalCue = new THREE.Mesh(
        createAssessmentCueGeometry(this.roomNumber, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xe05a47, emissive: 0xe05a47, emissiveIntensity: 0.55 })
      );
      this.stopSignalCue.position.set(0, 4.25, -2.2);
      this.stopSignalCue.visible = false;
      this.scene.add(this.stopSignalCue);
    }
    if ([2, 6, 11, 12, 18, 20].includes(this.roomNumber)) {
      this.distractorCue = new THREE.Mesh(
        createAssessmentCueGeometry(this.roomNumber, 0.34),
        new THREE.MeshStandardMaterial({ color: COLORS[1], emissive: COLORS[1], emissiveIntensity: 0.2 })
      );
      this.distractorCue.position.set(-2.2, 2.8, -2.0);
      this.scene.add(this.distractorCue);
    }

    const compactPortrait = typeof window !== "undefined"
      && window.innerWidth <= 600
      && window.innerHeight > window.innerWidth;
    OPTION_IDS.forEach((id, index) => {
      // Keep task colors consistent with the cue: color carries response meaning.
      const color = index < 3 ? COLORS[index] : 0x77818d;
      const panel = new THREE.Mesh(
        createAssessmentOptionGeometry(this.roomNumber),
        new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 })
      );
      if (compactPortrait && [1, 2, 3].includes(this.roomNumber)) {
        const mobilePositions = [[-0.55, 2.05], [0.55, 2.05], [-0.55, 0.82], [0.55, 0.82]];
        panel.position.set(mobilePositions[index][0], mobilePositions[index][1], 0);
      } else {
        panel.position.set((index - 1.5) * 2.0, 1.25, 0);
      }
      this.add(id, panel);
    });

    const exit = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.8, 0.35),
      new THREE.MeshStandardMaterial({ color: this.environmentProfile.accent, metalness: 0.12 })
    );
    exit.position.set(0, 1.5, 6.7);
    this.add("ASSESSMENT_CONTINUE", exit);
    if (this.roomNumber === 5) {
      this.reviewButton = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.65, 0.3),
        new THREE.MeshStandardMaterial({ color: this.environmentProfile.accent, emissive: this.environmentProfile.accent, emissiveIntensity: 0.08 })
      );
      this.reviewButton.position.set(0, 0.7, 2.2);
      this.add("ASSESSMENT_RECHECK", this.reviewButton);
    }

    this.tracker.log("ROOM_ENTER", {
      roomId: this.roomId,
      assessmentSeed: this.assessmentSeed,
      roomName: this.spec.title,
      investigationArea: this.spec.investigationArea,
      taskType: this.getTaskType(),
      taskVersion: this.taskVersion,
      previousRoom: context.previousRoom || (this.roomNumber === 1 ? null : `ROOM_${String(this.roomNumber - 1).padStart(2, "0")}`)
    });
    if (this.roomNumber === 15 && typeof document !== "undefined" && document.addEventListener) {
      this.visibilityChangeHandler = () => this.handleVisibilityChange(document.visibilityState);
      document.addEventListener("visibilitychange", this.visibilityChangeHandler);
    }
    this.beginTrial();
  }

  handleVisibilityChange(visibilityState) {
    if (this.roomNumber !== 15 || this.completed || this.trialIndex >= this.trialCount) return;
    if (visibilityState === "hidden") {
      if (this.room15TrialInterrupted) return;
      this.room15TrialInterrupted = true;
      this.room15InterruptedAt = performance.now();
      this.tracker.log("ASSESSMENT_TRIAL_INTERRUPTED", {
        roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion,
        trialIndex: this.trialIndex + 1, interruptionReason: "document_hidden",
        responseInhibitionTrialType: this.responseInhibitionTrial?.trialType ?? null,
        stopCuePresented: this.stopSignalCueActualAt !== null,
        elapsedTrialMs: Math.max(0, Math.round(this.room15InterruptedAt - this.trialStartedAt))
      });
      if (this.stopSignalCue) this.stopSignalCue.visible = false;
      return;
    }
    if (visibilityState === "visible" && this.room15TrialInterrupted) {
      const resumedAt = performance.now();
      this.tracker.log("ASSESSMENT_TRIAL_INVALIDATED", {
        roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion,
        trialIndex: this.trialIndex + 1, invalidationReason: "visibility_interruption",
        interruptionDurationMs: Math.max(0, Math.round(resumedAt - this.room15InterruptedAt)),
        responseInhibitionTrialType: this.responseInhibitionTrial?.trialType ?? null,
        stopCuePresented: this.stopSignalCueActualAt !== null
      });
      this.room15TrialInterrupted = false;
      this.room15InterruptedAt = null;
      this.stopSignalResponseRecorded = true;
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
    }
  }

  beginTrial() {
    if (this.trialIndex >= this.trialCount) return;
    this.trialInitiatedAt = performance.now();
    this.recheckCount = 0;
    this.uncertaintyPhase = "decision";
    this.responseLatencyTrial = this.roomNumber === 14 ? this.responseLatencySchedule[this.trialIndex] : null;
    this.ambiguityTrial = this.roomNumber === 6 ? this.ambiguitySchedule[this.trialIndex] : null;
    this.checkingTrial = this.roomNumber === 5 ? this.checkingSchedule[this.trialIndex] : null;
    this.socialCueTrial = this.roomNumber === 7 ? this.socialCueSchedule[this.trialIndex] : null;
    this.selfReportedContextItem = this.roomNumber === 8 ? SELF_REPORTED_CONTEXT_ITEMS[this.trialIndex] : null;
    this.neutralRoutePreferenceTrial = this.roomNumber === 16 ? this.neutralRoutePreferenceSchedule[this.trialIndex] : null;
    this.delayChoiceTrial = this.roomNumber === 17 ? this.delayChoiceSchedule[this.trialIndex] : null;
    this.responseInhibitionTrial = this.roomNumber === 15 ? this.responseInhibitionSchedule[this.trialIndex] : null;
    this.room15TrialInterrupted = false;
    this.room15InterruptedAt = null;
    this.sustainedAttentionTrial = this.roomNumber === 9 ? this.sustainedAttentionSchedule[this.trialIndex] : null;
    this.stimulusDelayMs = this.responseLatencyTrial?.foreperiodMs ?? 0;
    this.stimulusVisible = this.stimulusDelayMs === 0;
    this.trialStartedAt = this.stimulusVisible ? this.trialInitiatedAt : 0;
    this.stimulusOnsetLatenessMs = null;
    this.responseDeadline = 0;
    this.cue.visible = this.stimulusVisible;
    this.noGo = (this.roomNumber === 1 && Boolean(this.responseSelectionSchedule[this.trialIndex]?.noGo)) || (this.roomNumber === 9 && Boolean(this.sustainedAttentionTrial?.noGo)) || (this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "catch");
    this.noGoDeadline = this.noGo && this.stimulusVisible ? this.trialStartedAt + 1200 : 0;
    this.stopSignalCuePlannedAt = this.roomNumber === 15 && this.responseInhibitionTrial?.trialType === "stop" ? this.trialStartedAt + 250 : 0;
    this.stopSignalCueActualAt = null;
    this.stopSignalDeadline = 0;
    this.stopSignalResponseRecorded = false;
    if (this.stopSignalCue) this.stopSignalCue.visible = false;
    this.responseDeadline = [1, 9, 15].includes(this.roomNumber) && !this.noGo && !(this.roomNumber === 15 && this.responseInhibitionTrial?.trialType === "stop") ? this.trialStartedAt + 1800 : 0;
    this.noGoRecorded = false;
    const dividedAttentionTrial = this.roomNumber === 18 ? this.dividedAttentionSchedule[this.trialIndex] : null;
    this.dividedAttentionPhase = dividedAttentionTrial?.phase ?? null;
    this.secondaryPhase = this.roomNumber === 18 && this.dividedAttentionPhase === "secondary_only" ? 1 : 0;
    this.primaryResponse = null;
    this.secondaryExpectedCount = this.roomNumber === 18 ? dividedAttentionTrial.secondaryExpectedCount : null;
    this.secondaryFlashesRemaining = this.secondaryExpectedCount || 0;
    this.secondaryFlashesShown = 0;
    this.secondaryFlashOn = false;
    this.secondaryFlashSequenceDone = this.roomNumber !== 18 || this.dividedAttentionPhase === "primary_only";
    this.secondaryResponseStartedAt = 0;
    this.secondaryFlashSequenceStartedAt = this.roomNumber === 18 && this.dividedAttentionPhase !== "primary_only" ? this.trialInitiatedAt + 180 : 0;
    this.secondaryFlashSequenceDurationMs = (this.secondaryExpectedCount || 0) * 300;
    this.nextSecondaryFlashAt = this.secondaryFlashSequenceStartedAt;
    if (this.distractorCue && this.roomNumber === 18) this.distractorCue.visible = false;
    this.integratedCheckTrial = this.roomNumber === 20 ? this.integratedCheckSchedule[this.trialIndex] : null;
    this.rule = this.roomNumber === 19 ? this.cognitiveFlexibilitySchedule[this.trialIndex] : this.roomNumber === 20 ? this.integratedCheckTrial.rule : "MATCH_CUE";
    this.cognitiveFlexibilityRuleTransitionType = this.roomNumber === 19 ? (this.trialIndex === 0 ? "initial" : this.cognitiveFlexibilitySchedule[this.trialIndex] === this.cognitiveFlexibilitySchedule[this.trialIndex - 1] ? "repeat" : "switch") : null;
    if (this.roomNumber === 13) this.rule = this.trialIndex < 9 ? "TARGET_A" : "TARGET_B";
    const preferenceOnly = [7, 8, 10, 16, 17].includes(this.roomNumber);
    const ambiguous = this.roomNumber === 6;
    const memoryTask = this.roomNumber === 3;
    const consistencyOrder = this.consistencyOrder;
    this.flankerConditions = this.roomNumber === 11
      ? (this.flankerConditions || (this.flankerConditions = (() => {
        const conditions = ["congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral", "congruent", "incongruent", "neutral"];
        for (let index = conditions.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(this.random() * (index + 1));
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
          const swapIndex = Math.floor(this.random() * (index + 1));
          [conditions[index], conditions[swapIndex]] = [conditions[swapIndex], conditions[index]];
        }
        return conditions;
      })()))
      : null;
    this.uncertaintyTrial = this.roomNumber === 12 ? { informationQuality: uncertaintyConditions[this.trialIndex] } : null;
    this.consistencyTrial = this.roomNumber === 10
      ? { ...CONSISTENCY_ITEMS[consistencyOrder[this.trialIndex]], repetitionIndex: this.trialIndex < 6 ? 1 : 2, formId: this.trialIndex < 6 ? "FORM_A" : "FORM_B" }
      : null;
    this.routeCosts = this.roomNumber === 4 ? [...this.routeCostSchedule[this.trialIndex]] : null;
    this.expectedOption = this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "simple" ? 1
      : preferenceOnly || this.noGo || memoryTask
      ? null
      : this.roomNumber === 5 ? this.checkingTrial.expectedOption
      : this.roomNumber === 6 ? (this.ambiguityTrial.condition === "consistent" ? this.ambiguityTrial.primaryCueIndex : 3)
      : this.roomNumber === 4 ? this.routeCosts.indexOf(Math.min(...this.routeCosts))
      : this.roomNumber === 13 ? (this.trialIndex < 9 ? 1 : 2)
      : this.roomNumber === 12 ? (this.uncertaintyTrial.informationQuality === "insufficient" ? 3 : (this.trialIndex * 2 + 1) % 3)
      : this.roomNumber === 20 ? this.integratedCheckTrial.expectedOption
      : this.roomNumber === 9 ? this.sustainedAttentionTrial.expectedOption
      : this.roomNumber === 2 ? this.selectiveAttentionSchedule[this.trialIndex]
      : (this.trialIndex * 2 + this.roomNumber) % 3;
    const cueIndex = this.roomNumber === 6 ? this.ambiguityTrial.primaryCueIndex : this.rule === "REVERSED_MATCH" ? (this.expectedOption + 2) % 3 : this.expectedOption;
    this.currentCueIndex = Number.isInteger(cueIndex) ? cueIndex : null;
    this.currentDistractorIndex = this.roomNumber === 2 ? (cueIndex + 1) % 3 : null;
    const cueColor = this.noGo ? 0x252b32 : (this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "simple") ? 0xf2f2f2 : (preferenceOnly || memoryTask || [4, 5].includes(this.roomNumber) || (this.roomNumber === 6 && this.ambiguityTrial.condition === "insufficient") || (this.roomNumber === 12 && this.uncertaintyTrial.informationQuality === "insufficient")) ? 0x89919a : COLORS[cueIndex];
    this.cue.material.color.setHex(cueColor);
    if (this.roomNumber === 18 && this.dividedAttentionPhase === "secondary_only") this.cue.visible = false;
    this.cue.material.emissive.setHex(cueColor);
    if (memoryTask) {
      this.memorySequence = [...this.memorySequenceSchedule[this.trialIndex]];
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
      ...(this.roomNumber === 3 ? { sequenceLength: this.memorySequence.length } : {}),
      ...(this.roomNumber === 4 ? { routeCosts: [...this.routeCosts] } : {}),
      responseScored: !preferenceOnly && !this.noGo,
      informationQuality: this.uncertaintyTrial?.informationQuality || null,
      ambiguityCondition: this.ambiguityTrial?.condition || null,
      confidenceRequired: this.roomNumber === 12,
      ...(this.selfReportedContextItem ? { contextItemId: this.selfReportedContextItem.itemId, contextDomain: this.selfReportedContextItem.domain, questionText: this.selfReportedContextItem.question, responseScored: false, selfReported: true } : {}),
      stimulusDelayMs: this.stimulusDelayMs,
      ...(this.responseLatencyTrial ? { responseLatencyTrialType: this.responseLatencyTrial.trialType, foreperiodMs: this.responseLatencyTrial.foreperiodMs, timingClock: "performance.now" } : {}),
      ...(this.responseInhibitionTrial ? { trialType: this.responseInhibitionTrial.trialType, responseInhibitionTrialType: this.responseInhibitionTrial.trialType, randomizedTrialIndex: this.trialIndex + 1, scheduleSeed: this.assessmentSeed, plannedGoOnsetMs: 0, goOnsetClock: "performance.now", ...(this.responseInhibitionTrial.trialType === "stop" ? { plannedStopCueOnsetMs: 250, plannedStopSignalDelayMs: 250, stopWindowDurationMs: 1000, stopCuePresentation: "delayed_separate_cue" } : { plannedStopCueOnsetMs: null, stopSignalDelayMs: null, stopWindowDurationMs: null }) } : {}),
      distractorIndex: this.roomNumber === 2 ? this.currentDistractorIndex : this.roomNumber === 11 ? (this.flankerCondition === "congruent" ? cueIndex : this.flankerCondition === "incongruent" ? (cueIndex + 1) % 3 : null) : null,
      distractorCondition: this.roomNumber === 2 ? "fixed_incongruent" : this.flankerCondition,
      ...(this.consistencyTrial ? { itemId: this.consistencyTrial.itemId, repetitionIndex: this.consistencyTrial.repetitionIndex, formId: this.consistencyTrial.formId, scenarioText: this.consistencyTrial.scenarioText, choiceOptions: [...this.consistencyTrial.options], responseScored: false, preferenceOnly: true } : {}),
      ...(this.flankerCondition ? { distractorCondition: this.flankerCondition } : {}),
      stimulusClass: this.roomNumber === 9 ? (this.noGo ? "non_target" : "target") : null,
      ...(this.roomNumber === 13 ? { contingencyPhase: this.trialIndex < 9 ? "baseline" : "changed", ruleChangeSignaled: this.trialIndex === 9, targetMapping: this.expectedOption } : {}),
      ...(this.roomNumber === 18 ? { dividedAttentionPhase: this.dividedAttentionPhase, secondaryExpectedCount: this.secondaryExpectedCount } : {}),
      ...(this.roomNumber === 19 ? { ruleTransitionType: this.cognitiveFlexibilityRuleTransitionType, ruleChangeSignaled: this.cognitiveFlexibilityRuleTransitionType === "switch", ruleBlock: Math.floor(this.trialIndex / 3) + 1 } : {}),
      ...(this.integratedCheckTrial ? { integratedTaskFamily: this.integratedCheckTrial.familyId, anchorItemId: this.integratedCheckTrial.anchorItemId, formId: this.integratedCheckTrial.formId, distractorCondition: this.integratedCheckTrial.distractorCondition } : {}),
      targetFrequency: this.roomNumber === 9 ? 0.75 : null,
      ...(this.neutralRoutePreferenceTrial ? { scenarioId: this.neutralRoutePreferenceTrial.scenarioId, scenarioContext: this.neutralRoutePreferenceTrial.context, routeOptions: [...this.neutralRoutePreferenceTrial.options], formId: this.neutralRoutePreferenceTrial.formId, presentationOrder: this.neutralRoutePreferenceTrial.presentationOrder, responseScored: false, preferenceOnly: true } : {}),
      ...(this.delayChoiceTrial ? { conditionId: this.delayChoiceTrial.conditionId, immediateAmount: this.delayChoiceTrial.immediate, mediumAmount: this.delayChoiceTrial.medium, delayedAmount: this.delayChoiceTrial.delayed, shortDelay: this.delayChoiceTrial.shortDelay, longDelay: this.delayChoiceTrial.longDelay, hypotheticalOnly: true, responseScored: false } : {}),
      ...(this.socialCueTrial ? { scenarioId: this.socialCueTrial.scenarioId, scenarioText: this.socialCueTrial.scenarioText, interpretationOptions: ["request_clarification", "neutral_interpretation", "infer_intent", "unsure_or_skip"], responseScored: false, preferenceOnly: true } : {}),
      ...(this.checkingTrial ? { itemId: this.checkingTrial.itemId, informationText: this.checkingTrial.information, questionText: this.checkingTrial.question, answerOptions: [...this.checkingTrial.options, "نامشخص"], recheckCountAtStart: 0 } : {})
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
    } else if (this.distractorCue && this.roomNumber === 6) {
      const showCompetingCue = this.ambiguityTrial.condition !== "insufficient";
      this.distractorCue.visible = showCompetingCue;
      if (showCompetingCue) { const distractorIndex = this.ambiguityTrial.secondaryCueIndex; this.distractorCue.material.color.setHex(COLORS[distractorIndex]); this.distractorCue.material.emissive.setHex(COLORS[distractorIndex]); }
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
    const hint = document.getElementById("pg-hint");
    if (hint) {
      if (this.noGo) hint.textContent = "این نوبت محرک هدف وجود ندارد؛ هیچ گزینه‌ای را انتخاب نکن. نوبت بعد خودکار آغاز می‌شود.";
      else if (this.roomNumber === 6) hint.textContent = this.ambiguityTrial.condition === "consistent" ? "دو نشانه هم‌رنگ‌اند؛ رنگ مشترک را انتخاب کن." : this.ambiguityTrial.condition === "conflicting" ? "دو نشانه با هم تناقض دارند؛ «نامشخص» را انتخاب کن." : "اطلاعات کافی ارائه نشده است؛ «نامشخص» را انتخاب کن.";
      else if (this.roomNumber === 13) hint.textContent = this.trialIndex < 9
        ? "قاعده فعلی: محرک نارنجی هدف است. در هر نوبت گزینه هم‌رنگ را انتخاب کن؛ پاسخ‌ها بدون بازخورد ثبت می‌شوند."
        : "قاعده تغییر کرده است: اکنون محرک سبز هدف است. از این نوبت به بعد گزینه هم‌رنگ سبز را انتخاب کن.";
      else if (this.roomNumber === 14) hint.textContent = this.responseLatencyTrial.trialType === "catch"
        ? "در این نوبت ممکن است هیچ نشانه‌ای ظاهر نشود؛ اگر نشانه‌ای ندیدی، هیچ گزینه‌ای را انتخاب نکن."
        : this.responseLatencyTrial.trialType === "simple"
          ? "به محض ظاهر شدن نشانه روشن، گزینه وسط را انتخاب کن."
          : "به محض ظاهر شدن نشانه رنگی، گزینه هم‌رنگ آن را انتخاب کن.";
      else if (this.roomNumber === 15) hint.textContent = "به هر نشانه رنگی پاسخ بده. در بعضی نوبت‌ها یک علامت توقف جداگانه پس از شروع نشانه ظاهر می‌شود؛ در آن نوبت تلاش کن پاسخ را متوقف کنی.";
      else if (this.roomNumber === 18) hint.textContent = this.dividedAttentionPhase === "primary_only" ? "خط پایه اول: فقط رنگ نشانه مرکزی را انتخاب کن." : this.dividedAttentionPhase === "secondary_only" ? "خط پایه دوم: تعداد چشمک‌های نشانه کناری را بشمار و گزارش کن." : "تکلیف هم‌زمان: رنگ مرکزی را انتخاب کن و تعداد چشمک‌های نشانه کناری را نیز گزارش کن.";
      else if (this.roomNumber === 19) hint.textContent = this.cognitiveFlexibilityRuleTransitionType === "switch" ? (this.rule === "MATCH_CUE" ? "قاعده جدید: گزینه هم‌رنگ نشانه را انتخاب کن." : "قاعده جدید: گزینه رنگ بعدی را انتخاب کن.") : (this.rule === "MATCH_CUE" ? "قاعده فعلی: گزینه هم‌رنگ نشانه را انتخاب کن." : "قاعده فعلی: گزینه رنگ بعدی را انتخاب کن.");
      else if (this.roomNumber === 20) hint.textContent = this.integratedCheckTrial.familyId === "attention_anchor" ? "بررسی یکپارچگی: نشانه مرکزی را با گزینه هم‌رنگ تطبیق بده." : this.integratedCheckTrial.familyId === "rule_mapping_anchor" ? "بررسی یکپارچگی: طبق قاعده معکوس، گزینه رنگ بعدی را انتخاب کن." : `بررسی یکپارچگی: نشانه مرکزی را دنبال کن و به نشانه کناری ${this.integratedCheckTrial.distractorCondition === "neutral" ? "خنثی" : this.integratedCheckTrial.distractorCondition === "congruent" ? "هم‌رنگ" : "متفاوت"} توجه نکن.`;
      else if (this.roomNumber === 16) hint.textContent = `${this.neutralRoutePreferenceTrial.context} · ${this.neutralRoutePreferenceTrial.formId === "FORM_A" ? "صورت الف" : "صورت ب"}: چپ: ${this.neutralRoutePreferenceTrial.options[0]}؛ وسط: ${this.neutralRoutePreferenceTrial.options[1]}؛ راست: ${this.neutralRoutePreferenceTrial.options[2]}. کدام را ترجیح می‌دهی؟ هیچ انتخاب درست یا غلطی وجود ندارد.`;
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
      else if (this.roomNumber === 10) hint.textContent = `${this.consistencyTrial.scenarioText} چپ: ${this.consistencyTrial.options[0]}؛ وسط: ${this.consistencyTrial.options[1]}؛ راست: ${this.consistencyTrial.options[2]}. انتخاب شخصی خود را ثبت کن؛ پاسخ درست یا غلطی وجود ندارد.`;
      else if (this.roomNumber === 5) hint.textContent = `اطلاعات ثابت: ${this.checkingTrial.information} پرسش: ${this.checkingTrial.question} چپ: ${this.checkingTrial.options[0]}؛ وسط: ${this.checkingTrial.options[1]}؛ راست: ${this.checkingTrial.options[2]}؛ گزینه چهارم: نامشخص. در صورت نیاز دکمه بازبینی را انتخاب کن؛ پاسخ‌ها بر اساس اطلاعات همین کارت بررسی می‌شوند.`;
      else if (this.roomNumber === 7) hint.textContent = this.socialCueTrial.scenarioText + " چپ: درخواست توضیح؛ وسط: برداشت خنثی؛ راست: حدس درباره نیت؛ گزینه چهارم: مطمئن نیستم/پاسخ نمی‌دهم. هیچ پاسخ درست یا غلطی وجود ندارد.";
      else if (this.roomNumber === 8) hint.textContent = `${["در این جلسه میزان خستگی خود را چگونه ارزیابی می‌کنی؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد.","سطح فشار روانی احساس‌شده در حال حاضر را چگونه توصیف می‌کنی؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد.","کیفیت خواب اخیرت را چگونه ارزیابی می‌کنی؟ چپ: ضعیف؛ وسط: متوسط؛ راست: خوب.","میزان ناراحتی جسمی یا درد در این لحظه را چگونه ارزیابی می‌کنی؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد.","سطح سر و صدا یا شلوغی محیط اطراف را چگونه ارزیابی می‌کنی؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد.","میزان انگیزه‌ات برای ادامه این جلسه چقدر است؟ چپ: کم؛ وسط: متوسط؛ راست: زیاد."][this.trialIndex]} گزینه چهارم: نامشخص/مایل نیستم پاسخ بدهم.`
      else hint.textContent = this.spec.prompt;
    }
    const target = document.getElementById("pg-target");
    if (target) {
      target.textContent = `بخش ${this.roomNumber} · نوبت ${this.trialIndex + 1} از ${this.trialCount}`;
      target.style.display = "block";
    }
  }

  choose(objectId) {
    if (this.roomNumber === 15 && this.room15TrialInterrupted) return;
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
      this.tracker.log("ASSESSMENT_PREMATURE_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "RESPONSE_LATENCY", taskVersion: this.taskVersion, responseLatencyTrialType: this.responseLatencyTrial?.trialType ?? null, foreperiodMs: this.stimulusDelayMs, prematureLatencyMs: Math.max(0, Math.round(performance.now() - this.trialInitiatedAt)) });
      return;
    }
    const selectedOption = OPTION_IDS.indexOf(objectId);
    const responseLatencyMs = Math.max(0, Math.round(performance.now() - this.trialStartedAt));
    if (this.roomNumber === 15) {
      if (this.stopSignalResponseRecorded) return;
      this.stopSignalResponseRecorded = true;
      this.responseDeadline = 0;
      const isStopTrial = this.responseInhibitionTrial?.trialType === "stop";
      const responseBeforeStopCue = isStopTrial && this.stopSignalCueActualAt === null;
      const responseType = isStopTrial
        ? (responseBeforeStopCue ? "stop_trial_response_before_cue" : "stop_trial_response_after_cue")
        : "go_hit";
      const response = {
        trialIndex: this.trialIndex + 1, selectedOption, expectedOption: this.expectedOption,
        correct: !isStopTrial, responseType, responseLatencyMs,
        responseInhibitionTrialType: isStopTrial ? "stop" : "go",
        stopCuePresented: this.stopSignalCueActualAt !== null,
        plannedStopCueOnsetMs: isStopTrial ? 250 : null,
        actualStopCueOnsetMs: isStopTrial && this.stopSignalCueActualAt !== null ? Math.round(this.stopSignalCueActualAt - this.trialStartedAt) : null,
        plannedStopSignalDelayMs: isStopTrial ? 250 : null,
        actualStopSignalDelayMs: isStopTrial && this.stopSignalCueActualAt !== null ? Math.round(this.stopSignalCueActualAt - this.trialStartedAt) : null,
        stopSignalDelayMs: isStopTrial && this.stopSignalCueActualAt !== null ? Math.round(this.stopSignalCueActualAt - this.trialStartedAt) : null,
        responseLatencyRelativeToStopCueMs: isStopTrial && this.stopSignalCueActualAt !== null ? Math.round(performance.now() - this.stopSignalCueActualAt) : null,
        responseScored: true
      };
      this.responses.push(response);
      this.tracker.log("ASSESSMENT_RESPONSE", { roomId: this.roomId, investigationArea: this.spec.investigationArea, taskType: this.getTaskType(), taskVersion: this.taskVersion, ...response });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial(); else this.finishTrials();
      return;
    }
    const preferenceOnly = [7, 8, 10, 16, 17].includes(this.roomNumber);
    const ambiguous = this.roomNumber === 6;
    const correct = this.noGo ? false : (preferenceOnly ? null : this.roomNumber === 5 && selectedOption === 3 ? null : selectedOption === this.expectedOption);
    const responseType = this.noGo
      ? "commission_error_on_no_go"
      : this.roomNumber === 6
        ? (this.ambiguityTrial.condition === "consistent" ? "consistent_cue_integration" : this.ambiguityTrial.condition === "conflicting" ? "conflicting_cues_marked_unknown" : "insufficient_cues_marked_unknown")
       : this.roomNumber === 5 && selectedOption === 3
        ? "information_not_recalled"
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
      ...(this.roomNumber === 2 ? { centralCueIndex: this.currentCueIndex, distractorIndex: this.currentDistractorIndex, distractorCondition: "fixed_incongruent" } : {}),
      ...(this.roomNumber === 4 ? { routeCosts: [...this.routeCosts] } : {}),
      stimulusClass: this.roomNumber === 9 ? "target" : undefined,
      ...(this.consistencyTrial ? { itemId: this.consistencyTrial.itemId, repetitionIndex: this.consistencyTrial.repetitionIndex, formId: this.consistencyTrial.formId, scenarioText: this.consistencyTrial.scenarioText, choiceOptions: [...this.consistencyTrial.options], selectedPreference: selectedOption, responseScored: false, preferenceOnly: true } : {}),
      ...(this.neutralRoutePreferenceTrial ? { scenarioId: this.neutralRoutePreferenceTrial.scenarioId, scenarioContext: this.neutralRoutePreferenceTrial.context, routeOptions: [...this.neutralRoutePreferenceTrial.options], formId: this.neutralRoutePreferenceTrial.formId, presentationOrder: this.neutralRoutePreferenceTrial.presentationOrder, selectedPreference: this.neutralRoutePreferenceTrial.presentationOrder === "reversed" ? 2 - selectedOption : selectedOption, responseScored: false } : {}),
      ...(this.delayChoiceTrial ? { conditionId: this.delayChoiceTrial.conditionId, selectedPreference: selectedOption, immediateAmount: this.delayChoiceTrial.immediate, mediumAmount: this.delayChoiceTrial.medium, delayedAmount: this.delayChoiceTrial.delayed, shortDelay: this.delayChoiceTrial.shortDelay, longDelay: this.delayChoiceTrial.longDelay, hypotheticalOnly: true, responseScored: false } : {}),
      ...(this.socialCueTrial ? { scenarioId: this.socialCueTrial.scenarioId, scenarioText: this.socialCueTrial.scenarioText, interpretationOptions: ["request_clarification", "neutral_interpretation", "infer_intent", "unsure_or_skip"], selectedInterpretation: ["request_clarification", "neutral_interpretation", "infer_intent", "unsure_or_skip"][selectedOption], responseScored: false, preferenceOnly: true } : {}),
      ...(this.selfReportedContextItem ? { contextItemId: this.selfReportedContextItem.itemId, contextDomain: this.selfReportedContextItem.domain, questionText: this.selfReportedContextItem.question, selectedRating: selectedOption < 3 ? selectedOption + 1 : null, ratingLabel: selectedOption === 3 ? "unsure_or_skip" : (this.selfReportedContextItem.labels[selectedOption] ?? null), responseScored: false, selfReported: true } : {}),
      ...(this.checkingTrial ? { itemId: this.checkingTrial.itemId, informationText: this.checkingTrial.information, questionText: this.checkingTrial.question, recheckCount: this.recheckCount, responseScored: selectedOption !== 3, selectedAnswer: selectedOption === 3 ? "unknown" : this.checkingTrial.options[selectedOption] } : {}),
      responseLatencyMs,
      ...(this.responseLatencyTrial ? { responseLatencyTrialType: this.responseLatencyTrial.trialType, foreperiodMs: this.responseLatencyTrial.foreperiodMs, stimulusOnsetLatenessMs: this.stimulusOnsetLatenessMs } : {}),
      ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: this.responseInhibitionTrial.trialType } : {}),
      recheckCount: this.roomNumber === 5 ? this.recheckCount : undefined,
      rule: this.noGo ? "NO_GO" : this.rule,
      ...(this.uncertaintyTrial ? { informationQuality: this.uncertaintyTrial.informationQuality } : {}),
      ...(this.ambiguityTrial ? { ambiguityCondition: this.ambiguityTrial.condition, primaryCueIndex: this.ambiguityTrial.primaryCueIndex, secondaryCueIndex: this.ambiguityTrial.secondaryCueIndex } : {}),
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
    const primaryResponseLatencyMs = Math.max(0, Math.round(performance.now() - this.trialStartedAt));
    if (this.dividedAttentionPhase === "primary_only") {
      const correct = selectedOption === this.expectedOption;
      this.responses.push({ trialIndex: this.trialIndex + 1, phase: "primary_only", dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.expectedOption, correct, responseLatencyMs: primaryResponseLatencyMs });
      this.tracker.log("ASSESSMENT_RESPONSE", { roomId: this.roomId, investigationArea: this.spec.investigationArea, taskType: "DIVIDED_ATTENTION_PRIMARY_BASELINE", taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.expectedOption, correct, responseLatencyMs: primaryResponseLatencyMs });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial(); else this.finishTrials();
      return;
    }
    if (this.dividedAttentionPhase === "secondary_only") this.secondaryPhase = 1;
    if (this.secondaryPhase === 0) {
      this.primaryResponse = { selectedOption, correct: selectedOption === this.expectedOption, responseLatencyMs: primaryResponseLatencyMs };
      this.responses.push({ trialIndex: this.trialIndex + 1, phase: "primary", ...this.primaryResponse });
      this.tracker.log("ASSESSMENT_RESPONSE", {
        roomId: this.roomId, investigationArea: this.spec.investigationArea,
        taskType: "DIVIDED_ATTENTION_PRIMARY", taskVersion: this.taskVersion,
        trialIndex: this.trialIndex + 1, dividedAttentionPhase: this.dividedAttentionPhase, selectedOption, expectedOption: this.expectedOption,
        correct: selectedOption === this.expectedOption, responseLatencyMs: primaryResponseLatencyMs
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
    const responseLatencyMs = Math.max(0, Math.round(performance.now() - this.secondaryResponseStartedAt));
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
    if (this.visibilityChangeHandler && typeof document !== "undefined" && document.removeEventListener) document.removeEventListener("visibilitychange", this.visibilityChangeHandler);
    this.visibilityChangeHandler = null;
    if (this.stopSignalCue) this.stopSignalCue.visible = false;
    // End Room 01 on a neutral visible cue, not on its final no-go (dark) trial.
    if (this.roomNumber === 1 && this.cue) {
      this.cue.visible = true;
      this.cue.material.color.setHex(0x89919a);
      this.cue.material.emissive.setHex(0x89919a);
      this.cue.material.emissiveIntensity = 0.12;
    }
    const scored = this.responses.filter(item => typeof item.correct === "boolean");
    const latencies = this.responses.map(item => item.responseLatencyMs).filter(Number.isFinite);
    this.tracker.log("ASSESSMENT_TASK_TRIALS_FINISHED", {
      roomId: this.roomId, trialCount: this.trialCount,
      responseCount: this.responses.length,
      scoredTrialCount: scored.length,
      correctResponses: scored.filter(item => item.correct).length,
      meanResponseLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null
    });
    const hint = document.getElementById("pg-hint");
    if (hint) hint.textContent = "پاسخ‌های این بخش ثبت شد. برای ادامه، در خروج را انتخاب کن.";
    const target = document.getElementById("pg-target");
    if (target) target.textContent = `بخش ${this.roomNumber} · پاسخ‌ها ثبت شد`;
  }

  finish() {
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
    if (this.completed || this.trialIndex >= this.trialCount || (this.roomNumber === 15 && this.room15TrialInterrupted)) return;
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
    if (this.roomNumber === 18 && !this.secondaryFlashSequenceDone && now >= this.secondaryFlashSequenceStartedAt) {
      const elapsed = now - this.secondaryFlashSequenceStartedAt;
      const completedPulses = Math.min(this.secondaryExpectedCount, Math.floor(elapsed / 300));
      const pulsePhaseMs = elapsed % 300;
      this.secondaryFlashesShown = Math.min(this.secondaryExpectedCount, completedPulses + 1);
      this.secondaryFlashOn = elapsed < this.secondaryFlashSequenceDurationMs && pulsePhaseMs < 120;
      if (this.distractorCue) this.distractorCue.visible = this.secondaryFlashOn;
      if (elapsed >= this.secondaryFlashSequenceDurationMs) {
        this.secondaryFlashSequenceDone = true;
        this.secondaryResponseStartedAt = now;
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
    if (this.roomNumber === 15 && this.responseInhibitionTrial?.trialType === "stop" && !this.stopSignalResponseRecorded && this.stopSignalCueActualAt !== null && now >= this.stopSignalDeadline) {
      this.stopSignalResponseRecorded = true;
      const response = { trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: null, correct: true, responseType: "successful_stop_withholding", responseLatencyMs: null, responseInhibitionTrialType: "stop", stopCuePresented: true, plannedStopCueOnsetMs: 250, actualStopCueOnsetMs: Math.round(this.stopSignalCueActualAt - this.trialStartedAt), plannedStopSignalDelayMs: 250, actualStopSignalDelayMs: Math.round(this.stopSignalCueActualAt - this.trialStartedAt), stopSignalDelayMs: Math.round(this.stopSignalCueActualAt - this.trialStartedAt), stopWindowDurationMs: Math.round(this.stopSignalDeadline - this.stopSignalCueActualAt), responseScored: true };
      this.responses.push(response);
      this.tracker.log("ASSESSMENT_NO_RESPONSE", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, ...response });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial(); else this.finishTrials();
      return;
    }
    if (this.roomNumber === 15 && this.responseInhibitionTrial?.trialType === "stop" && !this.stopSignalResponseRecorded && this.stopSignalCueActualAt === null && now >= this.stopSignalCuePlannedAt) {
      this.stopSignalCueActualAt = now;
      this.stopSignalDeadline = now + 1000;
      if (this.stopSignalCue) this.stopSignalCue.visible = true;
      this.tracker.log("ASSESSMENT_STIMULUS_PRESENTED", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: this.getTaskType(), taskVersion: this.taskVersion, responseInhibitionTrialType: "stop", plannedStopCueOnsetMs: 250, actualStopCueOnsetMs: Math.round(now - this.trialStartedAt), plannedStopSignalDelayMs: 250, actualStopSignalDelayMs: Math.round(now - this.trialStartedAt), stopSignalDelayMs: Math.round(now - this.trialStartedAt), stopCueOnsetLatenessMs: Math.max(0, Math.round(now - this.stopSignalCuePlannedAt)), stopCuePresentation: "delayed_separate_cue" });
    }
    if (this.noGo && !this.noGoRecorded && now >= this.noGoDeadline) {
      this.noGoRecorded = true;
      this.responses.push({ trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: null, correct: true, responseType: "correct_withholding", responseLatencyMs: null, rule: "NO_GO", ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: "no_go" } : {}) });
      this.tracker.log("ASSESSMENT_NO_RESPONSE", {
        roomId: this.roomId, trialIndex: this.trialIndex + 1,
        taskType: this.getTaskType(), taskVersion: this.taskVersion,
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
    if ([1, 9, 14, 15].includes(this.roomNumber) && this.stimulusVisible && !this.noGo && this.responseDeadline > 0 && now >= this.responseDeadline) {
      const timedOutRoom14 = this.roomNumber === 14;
      const responseType = timedOutRoom14 ? "omitted_response_timeout" : "omitted_go_response";
      const correct = timedOutRoom14 ? null : false;
      this.tracker.log("ASSESSMENT_NO_RESPONSE", {
        roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: this.getTaskType(), taskVersion: this.taskVersion,
        ...(this.roomNumber === 9 ? { stimulusClass: "target" } : {}),
        ...(this.responseLatencyTrial ? { responseLatencyTrialType: this.responseLatencyTrial.trialType, foreperiodMs: this.responseLatencyTrial.foreperiodMs } : {}),
        ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: "go" } : {}),
        responseType, correct, responseLatencyMs: null
      });
      this.responses.push({
        trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: this.expectedOption, correct, responseType, responseLatencyMs: null,
        ...(this.roomNumber === 9 ? { stimulusClass: "target" } : {}),
        ...(this.responseLatencyTrial ? { responseLatencyTrialType: this.responseLatencyTrial.trialType } : {}),
        ...(this.responseInhibitionTrial ? { responseInhibitionTrialType: "go" } : {})
      });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
    }
  }
  destroy() { if (this.visibilityChangeHandler && typeof document !== "undefined" && document.removeEventListener) document.removeEventListener("visibilitychange", this.visibilityChangeHandler); this.visibilityChangeHandler = null; this.objects = {}; if (this.distractorCue) this.scene.remove(this.distractorCue); if (this.stopSignalCue) this.scene.remove(this.stopSignalCue); }
}
