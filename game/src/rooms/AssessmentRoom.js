import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createAssessmentCueGeometry, createAssessmentOptionGeometry, createAssessmentRoomEnvironment } from "./AssessmentRoomVisuals.js";

/**
 * Shared, non-therapeutic assessment task shell for all 20 rooms.
 * It records task-level observations only. It is not a validated clinical test.
 */
export const ASSESSMENT_ROOM_SPECS = Object.freeze({
  1:  { investigationArea: "response_selection_inhibition", title: "چراغ تصمیم", prompt: "به چراغ بالای مسیر نگاه کن. وقتی یکی از رنگ‌ها روشن شد، دکمه هم‌رنگ پایین صفحه را لمس کن. وقتی چراغ خاموش است یا هیچ هدفی دیده نمی‌شود، هیچ دکمه‌ای را لمس نکن. نوبت بعد خودکار می‌آید." },
  2:  { investigationArea: "selective_attention", title: "Selective Attention", prompt: "در هر نوبت، حلقه را میان ۱۲ شکل پیدا کن و خودِ شکل حلقه‌دار را لمس کن. فقط یک شکل هدف است؛ پس از انتخاب، صفحه برای نوبت بعدی عوض می‌شود." },
  3:  { investigationArea: "working_memory", title: "Working Memory", prompt: "ابتدا چند کره رنگی یکی‌یکی روشن می‌شوند؛ فقط نگاه کن و ترتیبشان را به خاطر بسپار. پس از پایان نمایش، همان رنگ‌ها را دقیقاً به همان ترتیب با لمس کره‌های پایین صفحه وارد کن." },
  4:  { investigationArea: "spatial_planning", title: "Spatial Planning", prompt: "از خانه آبی شروع کن. خانه‌های مجاور را یکی‌یکی لمس کن تا از مسیر باز عبور کنی و به خانه طلایی برسی. از دیوارها عبور نکن؛ اگر اشتباه رفتی، خانه قبلی را دوباره لمس کن تا برگردی." },
  5:  { investigationArea: "repeated_checking", title: "Repeated Information Checking", prompt: "در هر موقعیت، سه کارت را لمس کن و بخوان: کارت چپ معیار تصمیم، کارت وسط داده‌های اصلی و کارت راست اطلاعات تکمیلی را نشان می‌دهد. بعد از بررسی اطلاعات، یکی از سه گزینه پایین را انتخاب کن. می‌توانی کارت‌ها را دوباره ببینی؛ پاسخ با کنار هم گذاشتن اطلاعات به دست می‌آید." },
  6:  { investigationArea: "uncertainty_processing", title: "Ambiguous Information Processing", prompt: "در یک موقعیت روزمره و مبهم، سه سرنخ می‌بینی. هر سرنخ را لمس کن تا بررسی شود؛ سپس یکی از سه برداشت را انتخاب کن یا اگر شواهد کافی نیست، گزینه چهارم «نامشخص» را بزن. در این اتاق پاسخ از پیش درست یا غلطی برای برداشت‌ها تعیین نشده است." },
  7:  { investigationArea: "social_cue_interpretation", title: "Social Cue Interpretation", prompt: "یک موقعیت اجتماعی کوتاه می‌خوانی. سه گزینه، سه شیوه واکنش را نشان می‌دهند: درخواست توضیح، برداشت خنثی یا حدس درباره نیت طرف مقابل. گزینه‌ای را انتخاب کن که به واکنش خودت نزدیک‌تر است؛ پاسخ درست یا غلطی وجود ندارد." },
  8:  { investigationArea: "self_reported_context", title: "Self-Reported Context", prompt: "این بخش اختیاری است و سه پرسش کوتاه دارد. برای هر پرسش، یکی از چهار گزینه را از چپ به راست انتخاب کن: خستگی همین لحظه: کم، متوسط، زیاد، خیلی زیاد؛ فشار روانی هفت روز گذشته: کم، متوسط، زیاد، خیلی زیاد؛ کیفیت خواب هفت شب گذشته: خیلی ضعیف، ضعیف، خوب، خیلی خوب. پاسخ‌ها نظر شخصی تو هستند." },
  9:  { investigationArea: "sustained_attention", title: "Sustained Attention", prompt: "به نشانه‌هایی که یکی‌یکی ظاهر می‌شوند توجه کن. هر وقت محرک هدف ظاهر شد، گزینه هم‌رنگ آن را لمس کن. اگر هدف ظاهر نشد یا نشانه مربوط به پاسخ نبود، هیچ گزینه‌ای را لمس نکن. نوبت‌ها خودکار ادامه پیدا می‌کنند." },
  10: { investigationArea: "decision_consistency", title: "Decision Consistency", prompt: "در هر نوبت یک کارت نشانه می‌بینی. آن را با یکی از سه نشان پایین تطبیق بده و گزینه متناظر را لمس کن. بعضی کارت‌ها در ادامه دوباره نمایش داده می‌شوند؛ هر بار بر اساس همان نشانه پاسخ بده." },
  11: { investigationArea: "distractor_resistance", title: "Distractor Resistance", prompt: "به نشانه مرکزی نگاه کن و گزینه هم‌رنگ آن را انتخاب کن. شکل یا نشانه کناری فقط حواس‌پرت‌کن است و نباید مبنای انتخابت باشد. در هر نوبت فقط یک گزینه را لمس کن." },
  12: { investigationArea: "uncertainty_processing", title: "Uncertainty Processing", prompt: "در هر نوبت، پرسش و اطلاعات همراه آن را بخوان. اگر اطلاعات روشن است گزینه متناظر را انتخاب کن؛ اگر اطلاعات برای انتخاب قطعی کافی نیست «نامشخص» را بزن. سپس میزان اطمینانت را با گزینه کم، متوسط یا زیاد ثبت کن." },
  13: { investigationArea: "repetitive_response_observation", title: "Response Pattern Observation", prompt: "در ابتدا هدف نارنجی است؛ هر بار گزینه هم‌رنگ هدف را انتخاب کن. پس از تغییر دستور، هدف سبز می‌شود؛ از آن نوبت به بعد گزینه سبز را انتخاب کن. تغییر قاعده را از روی دستور همان نوبت دنبال کن." },
  14: { investigationArea: "response_latency", title: "Response Latency", prompt: "منتظر بمان تا نشانه ظاهر شود. اگر یک نشانه روشن شد، دکمه وسط را لمس کن؛ اگر نشانه رنگی ظاهر شد، دکمه هم‌رنگ آن را لمس کن. در نوبت‌هایی که هیچ نشانه‌ای ظاهر نمی‌شود، پاسخ نده." },
  15: { investigationArea: "response_inhibition", title: "Response Inhibition", prompt: "به چراغ توجه کن. چراغ سبز یعنی باید دکمه مرکزی را لمس کنی؛ چراغ قرمز یعنی نباید هیچ دکمه‌ای را لمس کنی. منتظر هر نوبت بمان و فقط مطابق رنگ چراغ عمل کن." },
  16: { investigationArea: "approach_avoidance_choice", title: "Neutral Route Choice", prompt: "در هر موقعیت سه مسیر فرضی نمایش داده می‌شود. توضیح هر سه گزینه را از چپ، وسط و راست بخوان و مسیری را که واقعاً ترجیح می‌دهی انتخاب کن. این انتخاب فرضی است و هیچ گزینه‌ای بهتر یا بدتر محسوب نمی‌شود." },
  17: { investigationArea: "delay_choice", title: "Hypothetical Delay Choice", prompt: "در هر نوبت سه پیشنهاد فرضی می‌بینی: مقدار کمتر با دریافت فوری، مقدار دیگر پس از انتظار کوتاه و مقدار بیشتر پس از انتظار طولانی. گزینه‌ها را بخوان و یکی را انتخاب کن. امتیاز یا پاداش واقعی پرداخت نمی‌شود و پاسخ درست یا غلطی وجود ندارد." },
  18: { investigationArea: "divided_attention", title: "Divided Attention", prompt: "در بعضی نوبت‌ها فقط نشانه مرکزی را می‌بینی، در بعضی فقط چشمک‌های کناری را می‌شماری و در بعضی هر دو کار را هم‌زمان انجام می‌دهی. رنگ نشانه مرکزی را با دکمه هم‌رنگ پاسخ بده و تعداد چشمک‌های کناری را نیز طبق درخواست صفحه ثبت کن." },
  19: { investigationArea: "cognitive_flexibility", title: "Rule Switching", prompt: "در هر نوبت به دستور روی صفحه توجه کن. گاهی باید گزینه هم‌رنگ نشانه را انتخاب کنی و گاهی باید رنگ بعدی در ترتیب آبی، نارنجی، سبز را انتخاب کنی. قاعده ممکن است عوض شود؛ فقط دستور فعلی را دنبال کن." },
  20: { investigationArea: "integrated_consistency_check", title: "Integrated Consistency Check", prompt: "این اتاق چند نوع تکلیف کوتاه را با ترتیب ترکیبی ارائه می‌کند. در هر نوبت دستور بالای صفحه را بخوان: گاهی گزینه هم‌رنگ نشانه، گاهی رنگ بعدی در ترتیب رنگ‌ها و گاهی پاسخ بر اساس نشانه مرکزی لازم است. به دستور همان نوبت عمل کن و نشانه کناری را فقط وقتی دستور گفته نادیده بگیر." }
});

const COLORS = [0x4b91c8, 0xc28b48, 0x7d9b78];
// Room 1 phone-test build: response pads are grouped in the mobile thumb zone.
const OPTION_IDS = ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"];
const UNCERTAINTY_SCENARIOS = Object.freeze([
  { id: "UQ_HIGH_01", quality: "high", prompt: "کدام روز بیشترین مراجعه را داشته است؟", evidence: ["ثبت کامل: شنبه ۲۴ نفر", "ثبت کامل: یکشنبه ۳۱ نفر", "ثبت کامل: دوشنبه ۱۸ نفر"], options: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 1 },
  { id: "UQ_HIGH_02", quality: "high", prompt: "کدام بسته سنگین‌تر است؟", evidence: ["وزن بسته الف: ۲٫۴ کیلوگرم", "وزن بسته ب: ۳٫۱ کیلوگرم", "وزن بسته ج: ۱٫۸ کیلوگرم"], options: ["بسته الف", "بسته ب", "بسته ج"], expectedOption: 1 },
  { id: "UQ_HIGH_03", quality: "high", prompt: "کدام دستگاه بیشترین زمان کارکرد را داشته است؟", evidence: ["دستگاه ۱: ۶ ساعت", "دستگاه ۲: ۴ ساعت", "دستگاه ۳: ۹ ساعت"], options: ["دستگاه ۱", "دستگاه ۲", "دستگاه ۳"], expectedOption: 2 },
  { id: "UQ_HIGH_04", quality: "high", prompt: "کدام مسیر کوتاه‌تر است؟", evidence: ["مسیر الف: ۱۲ دقیقه", "مسیر ب: ۹ دقیقه", "مسیر ج: ۱۵ دقیقه"], options: ["مسیر الف", "مسیر ب", "مسیر ج"], expectedOption: 1 },
  { id: "UQ_HIGH_05", quality: "high", prompt: "کدام قفسه بیشترین موجودی را دارد؟", evidence: ["قفسه قرمز: ۱۴ عدد", "قفسه آبی: ۸ عدد", "قفسه سبز: ۱۱ عدد"], options: ["قرمز", "آبی", "سبز"], expectedOption: 0 },
  { id: "UQ_HIGH_06", quality: "high", prompt: "کدام روز کمترین مصرف برق را داشته است؟", evidence: ["شنبه: ۱۸ واحد", "یکشنبه: ۱۲ واحد", "دوشنبه: ۱۵ واحد"], options: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 1 },
  { id: "UQ_MED_01", quality: "medium", prompt: "کدام روز احتمالاً بیشترین مراجعه را داشته است؟", evidence: ["شنبه: ۲۴ نفر ثبت شده", "یکشنبه: ۳۱ نفر ثبت شده", "ثبت دوشنبه ناقص است"], options: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 1 },
  { id: "UQ_MED_02", quality: "medium", prompt: "کدام بسته احتمالاً سنگین‌تر است؟", evidence: ["بسته الف: ۲٫۴ کیلوگرم", "بسته ب: حدود ۳ کیلوگرم", "وزن بسته ج ثبت نشده"], options: ["بسته الف", "بسته ب", "بسته ج"], expectedOption: 1 },
  { id: "UQ_MED_03", quality: "medium", prompt: "کدام دستگاه بیشترین زمان کارکرد را داشته است؟", evidence: ["دستگاه ۱: ۶ ساعت", "دستگاه ۲: حدود ۴ ساعت", "داده دستگاه ۳ موجود نیست"], options: ["دستگاه ۱", "دستگاه ۲", "دستگاه ۳"], expectedOption: 0 },
  { id: "UQ_MED_04", quality: "medium", prompt: "کدام مسیر احتمالاً کوتاه‌تر است؟", evidence: ["مسیر الف: ۱۲ دقیقه", "مسیر ب: حدود ۹ دقیقه", "زمان مسیر ج ثبت نشده"], options: ["مسیر الف", "مسیر ب", "مسیر ج"], expectedOption: 1 },
  { id: "UQ_MED_05", quality: "medium", prompt: "کدام قفسه بیشترین موجودی را دارد؟", evidence: ["قفسه قرمز: ۱۴ عدد", "قفسه آبی: عددی بین ۷ تا ۹", "موجودی قفسه سبز ثبت نشده"], options: ["قرمز", "آبی", "سبز"], expectedOption: 0 },
  { id: "UQ_MED_06", quality: "medium", prompt: "کدام روز کمترین مصرف برق را داشته است؟", evidence: ["شنبه: ۱۸ واحد", "یکشنبه: حدود ۱۲ واحد", "داده دوشنبه ناقص است"], options: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 1 },
  { id: "UQ_LOW_01", quality: "insufficient", prompt: "کدام روز بیشترین مراجعه را داشته است؟", evidence: ["ثبت شنبه در دسترس نیست", "ثبت یکشنبه ناقص است", "ثبت دوشنبه وجود ندارد"], options: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 3 },
  { id: "UQ_LOW_02", quality: "insufficient", prompt: "کدام بسته سنگین‌تر است؟", evidence: ["وزن بسته الف اندازه‌گیری نشده", "وزن بسته ب اندازه‌گیری نشده", "وزن بسته ج اندازه‌گیری نشده"], options: ["بسته الف", "بسته ب", "بسته ج"], expectedOption: 3 },
  { id: "UQ_LOW_03", quality: "insufficient", prompt: "کدام دستگاه بیشترین زمان کارکرد را داشته است؟", evidence: ["گزارش دستگاه ۱ قطع است", "گزارش دستگاه ۲ قطع است", "گزارش دستگاه ۳ قطع است"], options: ["دستگاه ۱", "دستگاه ۲", "دستگاه ۳"], expectedOption: 3 },
  { id: "UQ_LOW_04", quality: "insufficient", prompt: "کدام مسیر کوتاه‌تر است؟", evidence: ["زمان مسیر الف نامشخص است", "زمان مسیر ب نامشخص است", "زمان مسیر ج نامشخص است"], options: ["مسیر الف", "مسیر ب", "مسیر ج"], expectedOption: 3 },
  { id: "UQ_LOW_05", quality: "insufficient", prompt: "کدام قفسه بیشترین موجودی را دارد؟", evidence: ["موجودی قرمز به‌روز نیست", "موجودی آبی به‌روز نیست", "موجودی سبز به‌روز نیست"], options: ["قرمز", "آبی", "سبز"], expectedOption: 3 },
  { id: "UQ_LOW_06", quality: "insufficient", prompt: "کدام روز کمترین مصرف برق را داشته است؟", evidence: ["ثبت شنبه ناقص است", "ثبت یکشنبه ناقص است", "ثبت دوشنبه ناقص است"], options: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 3 }
]);
const CONSISTENCY_ITEMS = Object.freeze([
  { itemId: "SCENARIO_A", expectedOption: 0 },
  { itemId: "SCENARIO_B", expectedOption: 2 },
  { itemId: "SCENARIO_C", expectedOption: 1 },
  { itemId: "SCENARIO_D", expectedOption: 2 },
  { itemId: "SCENARIO_E", expectedOption: 0 },
  { itemId: "SCENARIO_F", expectedOption: 1 }
]);

export class AssessmentRoom {
  constructor(scene, tracker, roomNumber) {
    this.scene = scene;
    this.tracker = tracker;
    this.roomNumber = Number(roomNumber);
    this.taskVersion = ({ 1: "1.38.0", 2: "1.16.0", 3: "1.17.0", 4: "1.18.0", 5: "1.19.4", 6: "1.20.1", 7: "1.21.1", 8: "1.22.3", 9: "1.23.2", 10: "1.24.0", 11: "1.25.1", 12: "1.26.2", 13: "1.27.1", 14: "1.28.1", 15: "1.29.3", 16: "1.30.1", 17: "1.31.3", 18: "1.32.1", 19: "1.33.1", 20: "1.34.2" })[this.roomNumber] || "1.7.0";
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
    this.evidenceCardsViewed = new Set();
    this.evidenceCardViewCount = 0;
    this.ambiguityCluesViewed = new Set();
    this.socialScenarioId = null;
    this.socialScenarioText = null;
    this.selfReportDimension = null;
    this.selfReportTimeframe = null;
    this.evidenceScenario = null;
    this.evidenceScenarioSchedule = this.roomNumber === 5 ? [
      { scenarioId: "REVIEW_01", question: "کدام روز هم از هدف فروش عبور کرده و هم نرخ مرجوعی آن کمتر از ۱۰ درصد بوده است؟", cards: ["معیار تصمیم: فروش باید بیشتر از ۱۵ سفارش باشد؛ مرجوعی باید کمتر از ۱۰ درصد باشد.", "داده فروش: دوشنبه ۱۲ سفارش، سه‌شنبه ۱۸ سفارش، چهارشنبه ۱۵ سفارش.", "داده مرجوعی: دوشنبه ۶ درصد، سه‌شنبه ۸ درصد، چهارشنبه ۴ درصد."], choices: ["دوشنبه", "سه‌شنبه", "چهارشنبه"], expectedOption: 1 },
      { scenarioId: "REVIEW_02", question: "کدام بخش بیش از ۱۰ کتاب دارد و حداکثر یک کتاب آسیب‌دیده دارد؟", cards: ["معیار بررسی: تعداد باید بیشتر از ۱۰ باشد و تعداد کتاب آسیب‌دیده از ۱ بیشتر نباشد.", "موجودی: علمی ۱۴، تاریخی ۹، هنری ۱۱ کتاب.", "کتاب آسیب‌دیده: علمی ۲، تاریخی ۰، هنری ۱ کتاب."], choices: ["علمی", "تاریخی", "هنری"], expectedOption: 2 },
      { scenarioId: "REVIEW_03", question: "کدام مسیرِ دارای رمپ، زمان کمتری نیاز دارد؟", cards: ["محدودیت دسترسی: فقط مسیرهای دارای رمپ قابل انتخاب‌اند.", "زمان مسیرها: الف ۲۵، ب ۱۸، ج ۲۲ دقیقه.", "وضعیت رمپ: مسیر الف دارد؛ مسیر ب ندارد؛ مسیر ج دارد."], choices: ["مسیر الف", "مسیر ب", "مسیر ج"], expectedOption: 2 },
      { scenarioId: "REVIEW_04", question: "در کدام روز مصرف کمتر از ۵ واحد بوده و تولید بیشتر از ۹۰ واحد ثبت شده است؟", cards: ["معیار روز معتبر: مصرف کمتر از ۵ واحد و تولید بیشتر از ۹۰ واحد.", "مصرف آب: شنبه ۶، یکشنبه ۴، دوشنبه ۵ واحد.", "تولید ثبت‌شده: شنبه ۹۵، یکشنبه ۹۶، دوشنبه ۹۲ واحد."], choices: ["شنبه", "یکشنبه", "دوشنبه"], expectedOption: 1 },
      { scenarioId: "REVIEW_05", question: "کدام وضعیت بیشترین تعداد کارِ تکمیل‌شده را دارد، در حالی که کارهای معوق آن حداکثر ۴ مورد است؟", cards: ["معیار انتخاب: تعداد کار تکمیل‌شده را فقط میان وضعیت‌هایی مقایسه کن که کار معوق آن‌ها از ۴ مورد بیشتر نیست.", "کار تکمیل‌شده: انجام‌شده ۸، درحال‌انجام ۵، باقی‌مانده ۳.", "کار معوق: انجام‌شده ۵، درحال‌انجام ۳، باقی‌مانده ۱."], choices: ["انجام‌شده", "درحال‌انجام", "باقی‌مانده"], expectedOption: 1 },
      { scenarioId: "REVIEW_06", question: "کدام کالا دست‌کم ۹ عدد موجودی دارد و بیش از ۳۰ روز تا انقضای آن باقی مانده است؟", cards: ["معیار انبار: موجودی حداقل ۹ عدد و زمان تا انقضا بیشتر از ۳۰ روز باشد.", "موجودی: کالا الف ۷، کالا ب ۱۲، کالا ج ۹ عدد.", "زمان تا انقضا: کالا الف ۶۰، کالا ب ۲۰، کالا ج ۴۵ روز."], choices: ["کالا الف", "کالا ب", "کالا ج"], expectedOption: 2 }
    ] : null;
    this.memorySequence = [];
    this.memoryResponseIndex = 0;
    this.searchTargetSchedule = this.roomNumber === 2 ? (() => {
      const positions = Array.from({ length: 12 }, (_, index) => index);
      for (let index = positions.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [positions[index], positions[swapIndex]] = [positions[swapIndex], positions[index]];
      }
      return Array.from({ length: this.trialCount }, (_, index) => positions[index % positions.length]);
    })() : null;
    this.searchTargetIndex = null;
    this.searchItems = [];
    this.routeLayouts = [
      ["1,0","1,1","1,3","2,3","3,3","3,4"],
      ["0,1","1,1","2,1","3,1","1,3","2,3"],
      ["0,0","1,0","1,2","2,2","3,2","3,4"],
      ["0,2","1,2","2,0","2,1","2,3","3,3"],
      ["1,0","2,0","2,2","2,3","3,3","4,2"],
      ["1,1","1,3","2,1","3,1","3,3","4,1"]
    ];
    this.routeBlockedCells = new Set();
    this.routeStart = [4, 0];
    this.routeGoal = [0, 4];
    this.routeSolution = [];
    this.routePath = [];
    this.routeStartedAt = 0;
    this.routeOptimalLength = 0;
    this.routeBoardGroup = null;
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
    this.dividedAttentionFlashCountSchedule = this.roomNumber === 18 ? (() => {
      const countsByPhase = { primary_only: [], secondary_only: [1, 2, 3, 1, 2, 3], dual: [1, 2, 3, 1, 2, 3] };
      for (const counts of Object.values(countsByPhase)) {
        for (let index = counts.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [counts[index], counts[swapIndex]] = [counts[swapIndex], counts[index]]; }
      }
      const used = { primary_only: 0, secondary_only: 0, dual: 0 };
      return this.dividedAttentionSchedule.map(phase => phase === "primary_only" ? null : countsByPhase[phase][used[phase]++]);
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
      const shuffle = () => {
        const trials = [...Array.from({ length: 20 }, () => ({ trialType: "go" })), ...Array.from({ length: 10 }, () => ({ trialType: "no_go" }))];
        for (let index = trials.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [trials[index], trials[swapIndex]] = [trials[swapIndex], trials[index]]; }
        return trials;
      };
      const hasLongRun = sequence => {
        let runLength = 0, previousType = null;
        for (const trial of sequence) {
          runLength = trial.trialType === previousType ? runLength + 1 : 1;
          previousType = trial.trialType;
          if (runLength > 3) return true;
        }
        return false;
      };
      let trials = shuffle();
      let attempts = 0;
      while (hasLongRun(trials) && attempts < 200) { trials = shuffle(); attempts += 1; }
      // A rare deterministic fallback preserves the exact 20:10 ratio and limits runs to two.
      if (hasLongRun(trials)) {
        trials = [];
        for (let index = 0; index < 10; index += 1) {
          trials.push({ trialType: "go" }, { trialType: "go" }, { trialType: "no_go" });
        }
      }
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
    this.ambiguityScenarioSchedule = this.roomNumber === 6 ? [
      { scenarioId: "AMBIGUITY_01", prompt: "پیش‌بینی هوا احتمال بارش را ۴۰ درصد اعلام کرده است.", clues: ["آسمان در تصویر نیمه‌ابری است.", "احتمال بارش در پیش‌بینی ۴۰ درصد ثبت شده است.", "داده زنده رادار هواشناسی در دسترس نیست."], interpretations: ["بارش محتمل است", "بارش رخ نمی‌دهد", "احتمال به‌تنهایی نتیجه قطعی نمی‌دهد"] },
      { scenarioId: "AMBIGUITY_02", prompt: "وضعیت بسته در سامانه «در حال انتقال» نمایش داده می‌شود.", clues: ["آخرین ثبت موقعیت مربوط به روز گذشته است.", "بسته هنوز تحویل گیرنده نشده است.", "زمان دقیق تحویل اعلام نشده است."], interpretations: ["تحویل در همان روز", "احتمال تأخیر", "اطلاعات برای تعیین زمان کافی نیست"] },
      { scenarioId: "AMBIGUITY_03", prompt: "گیاهی در گلدان برگ‌های کمی افتاده دارد.", clues: ["سطح خاک خشک به نظر می‌رسد.", "رطوبت لایه‌های پایین‌تر اندازه‌گیری نشده است.", "میزان نور دریافتی در روزهای اخیر مشخص نیست."], interpretations: ["نیاز به آب محتمل است", "عامل دیگری ممکن است دخیل باشد", "برای تعیین علت شواهد کافی نیست"] },
      { scenarioId: "AMBIGUITY_04", prompt: "زمان تخمینی یک مسیر ۱۸ دقیقه نمایش داده شده است.", clues: ["گزارش عملیات عمرانی در بخشی از مسیر وجود دارد.", "گزارش مربوط به زمان فعلی است.", "زمان جایگزین مسیر هنوز محاسبه نشده است."], interpretations: ["مسیر بسته است", "مسیر همچنان قابل عبور است", "میزان تأخیر مشخص نیست"] },
      { scenarioId: "AMBIGUITY_05", prompt: "سامانه فروشگاه موجودی یک کالا را یک عدد نشان می‌دهد.", clues: ["آخرین به‌روزرسانی موجودی مربوط به دیروز است.", "قفسه فروشگاه در حال حاضر بررسی نشده است.", "رزرو یا خرید اخیر در سامانه مشخص نیست."], interpretations: ["کالا موجود است", "کالا ممکن است تمام شده باشد", "اطلاعات موجودی قدیمی است"] },
      { scenarioId: "AMBIGUITY_06", prompt: "شارژ یک دستگاه ۲۵ درصد نمایش داده می‌شود.", clues: ["مصرف برنامه‌های پس‌زمینه بالاست.", "سلامت باتری در این جلسه آزمایش نشده است.", "سرعت تخلیه شارژ در چند ساعت اخیر ثبت نشده است."], interpretations: ["شارژ کم عامل اصلی است", "سلامت باتری کاهش یافته است", "برای تشخیص علت اطلاعات کافی نیست"] }
    ] : null;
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
      const optionOrders = [...Array(2)].flatMap(() => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]);
      for (let index = optionOrders.length - 1; index > 0; index -= 1) { const swapIndex = Math.floor(Math.random() * (index + 1)); [optionOrders[index], optionOrders[swapIndex]] = [optionOrders[swapIndex], optionOrders[index]]; }
      return conditions.map((condition, index) => ({ ...condition, optionOrder: optionOrders[index] }));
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
      evidenceCardsViewed: [...this.evidenceCardsViewed], evidenceCardViewCount: this.evidenceCardViewCount,
      taskVersion: this.taskVersion
    });
  }

  add(id, object) {
    object.userData.objectId = id;
    this.objects[id] = object;
    this.scene.add(object);
    return object;
  }

  removeDefaultOptions() {
    OPTION_IDS.forEach((id) => {
      const object = this.objects[id];
      if (object) {
        this.scene.remove(object);
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material?.dispose?.());
        delete this.objects[id];
      }
    });
  }

  buildVisualSearchBoard() {
    const targetGeometry = new THREE.TorusGeometry(0.38, 0.12, 12, 28);
    const distractorGeometry = new THREE.DodecahedronGeometry(0.43, 0);
    const positions = [];
    for (const z of [-1.0, -2.35, -3.7, -5.05]) for (const x of [-0.95, 0, 0.95]) positions.push([x, 1.15, z]);
    this.searchItems = positions.map((position, index) => {
      const object = new THREE.Mesh(index === 0 ? targetGeometry : distractorGeometry,
        new THREE.MeshStandardMaterial({ color: this.environmentProfile.accent,
          roughness: 0.52, metalness: 0.12, emissive: this.environmentProfile.accent,
          emissiveIntensity: 0.12 }));
      object.position.set(...position);
      object.rotation.set(0.12 * (index % 3), 0.24 * (index % 4), 0);
      this.add("ASSESSMENT_SEARCH_ITEM_" + index, object);
      return object;
    });
    this.searchTargetGeometry = targetGeometry;
    this.searchDistractorGeometry = distractorGeometry;
  }

  buildMemoryResponseStation() {
    const colors = [0x4d9fd2, 0xd58d55, 0x83a96e];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.22, roughness: 0.35, metalness: 0.08 }));
      button.position.set((index - 1) * 1.25, 0.9, -1.35);
      this.add(id, button);
    });
  }

  setSpatialRouteForTrial() {
    const layoutIndex = this.trialIndex % this.routeLayouts.length;
    const layout = this.routeLayouts[layoutIndex];
    this.routeLayoutId = "SPATIAL_MAZE_" + String(layoutIndex + 1).padStart(2, "0");
    this.routeBlockedCells = new Set(layout);
    this.routeStart = [4, 0];
    this.routeGoal = [0, 4];
    this.routePath = [];
    const queue = [{ cell: this.routeStart, path: [this.routeStart] }];
    const visited = new Set([this.routeStart.join(",")]);
    this.routeSolution = [];
    while (queue.length) {
      const current = queue.shift();
      if (current.cell[0] === this.routeGoal[0] && current.cell[1] === this.routeGoal[1]) {
        this.routeSolution = current.path;
        break;
      }
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const row = current.cell[0] + dr;
        const column = current.cell[1] + dc;
        const key = row + "," + column;
        if (row < 0 || row > 4 || column < 0 || column > 4 || this.routeBlockedCells.has(key) || visited.has(key)) continue;
        visited.add(key);
        queue.push({ cell: [row, column], path: [...current.path, [row, column]] });
      }
    }
    if (!this.routeSolution.length) throw new Error("Spatial planning layout has no valid route");
    this.routeOptimalLength = this.routeSolution.length - 1;
    if (this.routeBoardGroup) {
      this.scene.remove(this.routeBoardGroup);
      this.routeBoardGroup.traverse(object => {
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material?.dispose?.());
      });
    }
    Object.keys(this.objects).filter(id => id.startsWith("ASSESSMENT_ROUTE_NODE_")).forEach(id => delete this.objects[id]);
    this.buildSpatialPlanningBoard();
    this.refreshRouteBoard();
  }

  buildSpatialPlanningBoard() {
    this.routeBoardGroup = new THREE.Group();
    const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x17232b, roughness: 0.38, metalness: 0.55 });
    const edgeMaterial = new THREE.MeshStandardMaterial({ color: this.environmentProfile.accent, roughness: 0.32, metalness: 0.5, emissive: this.environmentProfile.accent, emissiveIntensity: 0.16 });
    const blockedMaterial = new THREE.MeshStandardMaterial({ color: 0x34434a, roughness: 0.72, metalness: 0.18 });
    const openMaterial = new THREE.MeshStandardMaterial({ color: 0x789b8c, roughness: 0.48, metalness: 0.16 });
    const startMaterial = new THREE.MeshStandardMaterial({ color: 0x58b8d4, emissive: 0x1b6d84, emissiveIntensity: 0.42, roughness: 0.28, metalness: 0.2 });
    const goalMaterial = new THREE.MeshStandardMaterial({ color: 0xe2bb72, emissive: 0x9a6b22, emissiveIntensity: 0.4, roughness: 0.28, metalness: 0.25 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.16, 4.05), frameMaterial);
    board.position.set(0, -0.02, -2.94);
    this.routeBoardGroup.add(board);
    for (const x of [-2.04, 2.04]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 4.12), edgeMaterial);
      rail.position.set(x, 0.08, -2.94); this.routeBoardGroup.add(rail);
    }
    for (const z of [-5.0, -0.88]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.07, 0.07), edgeMaterial);
      rail.position.set(0, 0.08, z); this.routeBoardGroup.add(rail);
    }
    for (let row = 0; row < 5; row += 1) for (let column = 0; column < 5; column += 1) {
      const blocked = this.routeBlockedCells.has(row + "," + column);
      const isStart = row === this.routeStart[0] && column === this.routeStart[1];
      const isGoal = row === this.routeGoal[0] && column === this.routeGoal[1];
      const material = blocked ? blockedMaterial : isStart ? startMaterial : isGoal ? goalMaterial : openMaterial;
      const tile = new THREE.Mesh(
        blocked ? new THREE.BoxGeometry(0.56, 0.48, 0.56) : new THREE.CylinderGeometry(0.255, 0.255, 0.105, 32),
        blocked ? material : material.clone()
      );
      tile.position.set((column - 2) * 0.72, blocked ? 0.31 : 0.12, -4.38 + row * 0.72);
      if (!blocked) {
        if (isStart || isGoal) {
          const halo = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 32), edgeMaterial);
          halo.rotation.x = Math.PI / 2; halo.position.set(tile.position.x, 0.19, tile.position.z); this.routeBoardGroup.add(halo);
        }
      }
      const nodeId = "ASSESSMENT_ROUTE_NODE_" + row + "_" + column;
      tile.userData.objectId = nodeId;
      this.objects[nodeId] = tile;
      this.routeBoardGroup.add(tile);
    }
    this.scene.add(this.routeBoardGroup);
  }

  refreshRouteBoard() {
    Object.entries(this.objects).forEach(([id, object]) => {
      const match = id.match(/^ASSESSMENT_ROUTE_NODE_(\d+)_(\d+)$/);
      if (!match) return;
      const row = Number(match[1]), column = Number(match[2]);
      if (this.routeBlockedCells.has(row + "," + column)) {
        object.material.color.setHex(0x34434a);
        object.material.emissive.setHex(0x000000);
        return;
      }
      const visited = this.routePath.some(([pathRow, pathColumn]) => pathRow === row && pathColumn === column);
      const color = visited ? 0xb8d0a6 : row === this.routeStart[0] && column === this.routeStart[1] ? 0x5ca6c8 : row === this.routeGoal[0] && column === this.routeGoal[1] ? 0xd3ad68 : 0x718b77;
      object.material.color.setHex(color);
      object.material.emissive.setHex(visited ? 0x405a36 : 0x000000);
    });
  }

  buildResponseOrbs(optionIds = OPTION_IDS) {
    const colors = [0x4d9fd2, 0xd58d55, 0x83a96e, 0x9b9ba8];
    const xPositions = optionIds.length === 3 ? [-1.35, 0, 1.35] : [-1.8, -0.6, 0.6, 1.8];
    const pedestalGeometry = new THREE.CylinderGeometry(0.46, 0.52, 0.14, 32);
    const pedestalMaterial = new THREE.MeshStandardMaterial({ color: 0x18232b, metalness: 0.68, roughness: 0.32 });
    const haloGeometry = new THREE.TorusGeometry(0.45, 0.024, 12, 48);
    optionIds.forEach((id, index) => {
      const color = colors[index];
      const x = xPositions[index];
      const pedestal = new THREE.Mesh(pedestalGeometry, pedestalMaterial);
      pedestal.position.set(x, 0.12, -5.0);
      this.scene.add(pedestal);

      const halo = new THREE.Mesh(haloGeometry,
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.28, metalness: 0.52, roughness: 0.28 }));
      halo.rotation.x = Math.PI / 2;
      halo.position.set(x, 0.22, -5.0);
      halo.userData.objectId = id;
      this.scene.add(halo);

      const object = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 24),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.12, roughness: 0.28, metalness: 0.18 }));
      object.position.set(x, 0.62, -5.0);
      this.add(id, object);
    });
  }

  buildSelfReportScale() {
    const levels = [0x7897a9, 0x88a48d, 0xb5a276, 0xc28b73];
    const heights = [0.48, 0.78, 1.08, 1.38];
    OPTION_IDS.forEach((id, index) => {
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, heights[index], 24),
        new THREE.MeshStandardMaterial({ color: levels[index], emissive: levels[index], emissiveIntensity: 0.16, roughness: 0.55 }));
      column.position.set((index - 1.5) * 1.12, heights[index] / 2 + 0.18, -3.55);
      this.add(id, column);
    });
    const baseline = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 0.62), new THREE.MeshStandardMaterial({ color: 0x626e73, roughness: 0.9 }));
    baseline.position.set(0, 0.12, -3.55);
    this.scene.add(baseline);
    const marker = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 10, 28), new THREE.MeshStandardMaterial({ color: 0xe4d5b5, emissive: 0x776b55, emissiveIntensity: 0.12 }));
    marker.position.set(0, 2.0, -3.5);
    this.scene.add(marker);
  }

  buildSustainedAttentionLane() {
    const railMaterial = new THREE.MeshStandardMaterial({ color: 0x586b72, metalness: 0.42, roughness: 0.48 });
    [-1, 1].forEach(side => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 4.7), railMaterial);
      rail.position.set(side * 1.65, 1.5, -3.55);
      this.scene.add(rail);
    });
    for (let index = 0; index < 7; index += 1) {
      const material = new THREE.MeshStandardMaterial({ color: index % 2 ? 0x8195a0 : 0xb5a178, emissive: index % 2 ? 0x24343d : 0x40331d, emissiveIntensity: 0.12, roughness: 0.42 });
      const token = new THREE.Mesh(index % 2 ? new THREE.OctahedronGeometry(0.22, 0) : new THREE.TorusGeometry(0.2, 0.07, 8, 18), material);
      token.position.set(-1.35 + index * 0.45, 1.5 + (index % 2) * 0.22, -3.5);
      this.scene.add(token);
    }
    const responseColors = [0x4d9fd2, 0xd58d55, 0x83a96e];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.22, 28), new THREE.MeshStandardMaterial({ color: responseColors[index], emissive: responseColors[index], emissiveIntensity: 0.22, roughness: 0.38 }));
      pad.position.set((index - 1) * 1.42, 0.42, -5.15);
      this.add(id, pad);
    });
  }

  buildConsistencyComparisonStation() {
    const colors = [0x4d9fd2, 0xd58d55, 0x83a96e];
    const geometries = [new THREE.SphereGeometry(0.28, 18, 14), new THREE.ConeGeometry(0.3, 0.58, 5), new THREE.BoxGeometry(0.48, 0.48, 0.34)];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const columnX = (index - 1) * 1.48;
      [1.95, 1.25].forEach(y => {
        const token = new THREE.Mesh(geometries[index], new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.18, roughness: 0.4 }));
        token.position.set(columnX, y, -3.55);
        this.scene.add(token);
      });
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.16), new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.1, roughness: 0.62 }));
      card.position.set(columnX, 0.62, -5.0);
      this.add(id, card);
    });
    const divider = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.045, 0.08), new THREE.MeshStandardMaterial({ color: 0xb7b8ad, roughness: 0.8 }));
    divider.position.set(0, 1.58, -3.55);
    this.scene.add(divider);
  }

  buildRepeatedReviewStation() {
    this.evidenceCardsViewed = new Set();
    this.evidenceCardViewCount = 0;
    this.evidenceCardObjects = [];
    const cardPalette = [0x6f9fb4, 0xb18d62, 0x789b86];
    for (let index = 0; index < 3; index += 1) {
      const group = new THREE.Group();
      const cardMaterial = new THREE.MeshStandardMaterial({ color: cardPalette[index], roughness: 0.42, metalness: 0.12, emissive: cardPalette[index], emissiveIntensity: 0.045 });
      const shadow = new THREE.Mesh(new RoundedBoxGeometry(1.02, 1.3, 0.12, 3, 0.055), new THREE.MeshStandardMaterial({ color: 0x101a22, roughness: 0.92 }));
      shadow.position.z = -0.045; group.add(shadow);
      const card = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.24, 0.1, 3, 0.045), cardMaterial);
      group.add(card);
      const header = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.12, 0.035, 3, 0.015), new THREE.MeshStandardMaterial({ color: 0xe8edf0, roughness: 0.78 }));
      header.position.set(0, 0.47, 0.075); group.add(header);
      const badge = new THREE.Mesh(new THREE.CircleGeometry(0.105, 24), new THREE.MeshStandardMaterial({ color: 0x172630, roughness: 0.4, metalness: 0.2 }));
      badge.position.set(-0.31, 0.47, 0.09); group.add(badge);
      if (index === 0) {
        for (let line = 0; line < 3; line += 1) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62 - line * 0.09, 0.035, 0.025), new THREE.MeshStandardMaterial({ color: 0xe7edf0, roughness: 0.8 }));
          bar.position.set(-0.02, 0.2 - line * 0.15, 0.08); group.add(bar);
        }
        for (let point = 0; point < 4; point += 1) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshStandardMaterial({ color: 0x193b4a, emissive: 0x193b4a, emissiveIntensity: 0.12 }));
          dot.position.set(-0.23 + point * 0.15, -0.36 + [0.02, 0.11, -0.04, 0.08][point], 0.1); group.add(dot);
        }
      } else if (index === 1) {
        for (let line = 0; line < 3; line += 1) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.025), new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: 0.8 }));
          bar.position.set(0, 0.19 - line * 0.15, 0.08); group.add(bar);
        }
        for (let dot = 0; dot < 3; dot += 1) {
          const marker = new THREE.Mesh(new THREE.CircleGeometry(0.055, 18), new THREE.MeshStandardMaterial({ color: 0x263e43 }));
          marker.position.set(-0.29, 0.19 - dot * 0.15, 0.105); group.add(marker);
        }
      } else {
        for (let bar = 0; bar < 4; bar += 1) {
          const column = new THREE.Mesh(new THREE.BoxGeometry(0.1, [0.18, 0.32, 0.25, 0.42][bar], 0.035), new THREE.MeshStandardMaterial({ color: 0xe5eee8, roughness: 0.62 }));
          column.position.set(-0.25 + bar * 0.17, -0.28 + [0.09, 0.16, 0.125, 0.21][bar], 0.09); group.add(column);
        }
      }
      group.position.set((index - 1) * 1.35, 1.78, -3.2);
      this.add("ASSESSMENT_EVIDENCE_CARD_" + index, group);
      this.evidenceCardObjects[index] = { group, cardMaterial };
    }
    const lensFrame = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 16, 36),
      new THREE.MeshStandardMaterial({ color: this.environmentProfile.accent, metalness: 0.62, roughness: 0.28, emissive: this.environmentProfile.accent, emissiveIntensity: 0.28 }));
    lensFrame.position.set(0, 1.05, -1.65);
    this.add("ASSESSMENT_RECHECK", lensFrame);
    const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32),
      new THREE.MeshStandardMaterial({ color: 0xa9d6e0, transparent: true, opacity: 0.18, roughness: 0.12, metalness: 0.25 }));
    lensGlass.position.set(0, 1.05, -1.64);
    this.scene.add(lensGlass);
    // This task has exactly three evidence-based answers; hide the unused fourth pad.
    this.buildResponseOrbs(OPTION_IDS.slice(0, 3));
  }

  buildAmbiguityStation() {
    this.ambiguityCluesViewed = new Set();
    const colors = [0x79a9c1, 0xc6a06f, 0x86a58e];
    for (let index = 0; index < 3; index += 1) {
      const clue = new THREE.Mesh(new RoundedBoxGeometry(1.02, 1.18, 0.12, 3, 0.055),
        new THREE.MeshStandardMaterial({ color: colors[index], roughness: 0.42, metalness: 0.12, emissive: colors[index], emissiveIntensity: 0.06 }));
      const panel = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.98, 0.035, 3, 0.014),
        new THREE.MeshStandardMaterial({ color: 0x172631, roughness: 0.48, metalness: 0.22 }));
      panel.position.z = 0.078; clue.add(panel);
      if (index === 0) {
        const clockFace = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 10, 32), new THREE.MeshStandardMaterial({ color: 0xb9d8e3, metalness: 0.45 }));
        clockFace.position.set(0, 0.12, 0.12); clue.add(clockFace);
        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.025), new THREE.MeshStandardMaterial({ color: 0xe5c68d }));
        hand.position.set(0.04, 0.2, 0.14); hand.rotation.z = -0.45; clue.add(hand);
        const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.025), new THREE.MeshStandardMaterial({ color: 0xe5c68d }));
        hand2.position.set(0.08, 0.12, 0.14); clue.add(hand2);
      } else if (index === 1) {
        const calendarTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.035), new THREE.MeshStandardMaterial({ color: 0xe5c68d }));
        calendarTop.position.set(0, 0.28, 0.12); clue.add(calendarTop);
        for (let dot = 0; dot < 6; dot += 1) {
          const mark = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.03), new THREE.MeshStandardMaterial({ color: dot === 4 ? 0xe5a56e : 0xa9c6d0 }));
          mark.position.set(-0.16 + (dot % 3) * 0.16, 0.08 - Math.floor(dot / 3) * 0.17, 0.13); clue.add(mark);
        }
      } else {
        const bubble = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.27, 0.06, 3, 0.025), new THREE.MeshStandardMaterial({ color: 0xb6d5dc, roughness: 0.38 }));
        bubble.position.set(0, 0.14, 0.13); clue.add(bubble);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 3), new THREE.MeshStandardMaterial({ color: 0xb6d5dc }));
        tail.position.set(0.18, -0.04, 0.13); tail.rotation.z = Math.PI; clue.add(tail);
        for (let dot = 0; dot < 3; dot += 1) {
          const point = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: 0x29414a }));
          point.position.set(-0.12 + dot * 0.12, 0.14, 0.18); clue.add(point);
        }
      }
      clue.position.set((index - 1) * 1.42, 1.82, -3.45);
      this.add("ASSESSMENT_AMBIGUITY_CLUE_" + index, clue);
    }
    const veil = new THREE.Mesh(new THREE.SphereGeometry(1.35, 28, 18),
      new THREE.MeshStandardMaterial({ color: 0x8c9aa4, transparent: true, opacity: 0.055, roughness: 0.2, side: THREE.DoubleSide }));
    veil.position.set(0, 1.85, -3.65);
    this.scene.add(veil);
    this.ambiguityVeil = veil;
    this.buildResponseOrbs();
  }

  buildSocialConversationScene() {
    const skin = new THREE.MeshStandardMaterial({ color: 0xc4a58c, roughness: 0.8 });
    const clothing = [0x6f91a5, 0x9a806f].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    [-1, 1].forEach((side, index) => {
      const avatar = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.95, 16), clothing[index]);
      body.position.y = 0.58;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), skin);
      head.position.y = 1.28;
      avatar.add(body, head);
      avatar.position.set(side * 1.35, 0.25, -3.35);
      this.scene.add(avatar);
    });
    const bubbleMaterial = new THREE.MeshStandardMaterial({ color: 0xe5e8e4, roughness: 0.85 });
    const bubble = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.12), bubbleMaterial);
    bubble.position.set(0, 2.45, -3.55);
    this.scene.add(bubble);
    const bubbleDot = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 3), bubbleMaterial);
    bubbleDot.position.set(0.82, 2.0, -3.5);
    bubbleDot.rotation.z = Math.PI;
    this.scene.add(bubbleDot);
    ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"].forEach((id, index) => {
      const color = [0x6c9eb7, 0x9a9d8b, 0xc19a75][index];
      const card = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.64, 0.16),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.1, roughness: 0.65 }));
      card.position.set((index - 1) * 1.35, 0.68, -5.0);
      this.add(id, card);
    });
  }



  buildRadarTargetStation() {
    // Three miniature traffic-signal stations replace the abstract floating shapes.
    this.radarBeacons = [];
    const signalColors = [0xb6534d, 0xb69a5e, 0x668d70];
    const signalEmissive = [0x642c29, 0x5d4d2e, 0x2e4c3b];
    const housingMaterial = new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.52, metalness: 0.24 });
    // Each signal is centered directly above its matching response pad.
    // The compact three-column station stays inside a portrait phone viewport.
    const responseX = [-0.82, 0, 0.82];
    responseX.forEach((x, index) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.78, 16), housingMaterial);
      post.position.set(x, 0.78, -3.35);
      this.scene.add(post);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.66, 0.34), housingMaterial.clone());
      housing.position.set(x, 1.42, -3.35);
      this.scene.add(housing);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 18),
        new THREE.MeshStandardMaterial({ color: signalColors[index], emissive: signalEmissive[index], emissiveIntensity: 0.06, roughness: 0.28 }));
      lens.position.set(x, 1.43, -3.15);
      lens.name = `ROOM_01_SIGNAL_${index}`;
      lens.userData.objectId = lens.name;
      this.scene.add(lens);
      this.radarBeacons.push(lens);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.47, 0.2, 32),
        new THREE.MeshStandardMaterial({ color: signalColors[index], emissive: signalEmissive[index], emissiveIntensity: 0.2, roughness: 0.48 }));
      pad.position.set(x, 0.32, -2.95);
      this.add(OPTION_IDS[index], pad);
    });
  }

  refreshRadarTargetStation() {
    if (this.radarBeacons) {
      this.radarBeacons.forEach((beacon, index) => {
        const active = !this.noGo && index === this.expectedOption;
        const color = [0xb6534d, 0xb69a5e, 0x668d70][index];
        beacon.material.color.setHex(active ? color : 0x303638);
        beacon.material.emissive.setHex(active ? color : 0x101416);
        beacon.material.emissiveIntensity = active ? 2.4 : 0.01;
        beacon.scale.setScalar(active ? 1.32 : 0.82);
      });
    }
    // Both full-size crossing signals now display the same live trial cue.
    // On no-go trials every large lamp remains dark.
    const signalLamps = this.environmentProfile?.signalLamps || [];
    signalLamps.forEach((lamp, index) => {
      const active = !this.noGo && index % 3 === this.expectedOption;
      const color = [0xb6534d, 0xb69a5e, 0x668d70][index % 3];
      lamp.material.color.setHex(active ? color : 0x25292b);
      lamp.material.emissive.setHex(active ? color : 0x101416);
      lamp.material.emissiveIntensity = active ? 2.8 : 0.005;
      lamp.scale.setScalar(active ? 1.22 : 0.94);
    });
  }

  buildFlankerTaskScene() {
    const makeArrow = (x) => {
      const group = new THREE.Group();
      const material = new THREE.MeshStandardMaterial({ color: 0xe6e9e4, emissive: 0x64736d, emissiveIntensity: 0.18, roughness: 0.42 });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.14), material);
      shaft.position.y = -0.06;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 3), material.clone());
      head.position.y = 0.38;
      group.add(shaft, head);
      group.position.set(x, 1.85, -3.25);
      group.scale.setScalar(0.82);
      this.scene.add(group);
      return group;
    };
    this.flankerArrows = [-1.55, -0.78, 0, 0.78, 1.55].map(makeArrow);
    this.flankerDirectionRotation = [Math.PI / 2, 0, -Math.PI / 2];
    this.flankerResponsePads = [];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const color = [0x6d9bb4, 0xb9a176, 0x7d9b78][index];
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.2, 28),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.2, roughness: 0.42 }));
      pad.position.set((index - 1) * 1.42, 0.38, -5.15);
      this.add(id, pad);
      this.flankerResponsePads.push(pad);
    });
  }

  refreshFlankerStimulus() {
    if (!this.flankerArrows?.length) return;
    const targetDirection = Number.isInteger(this.expectedOption) ? this.expectedOption : 1;
    const flankDirection = this.flankerCondition === "congruent" ? targetDirection
      : this.flankerCondition === "incongruent" ? (targetDirection + 1) % 3 : 1;
    this.flankerArrows.forEach((arrow, index) => {
      const isTarget = index === 2;
      const isNeutralFlanker = !isTarget && this.flankerCondition === "neutral";
      const direction = isTarget ? targetDirection : flankDirection;
      arrow.rotation.z = this.flankerDirectionRotation[direction];
      if (arrow.children[1]) arrow.children[1].visible = !isNeutralFlanker;
      const material = arrow.children[0]?.material;
      if (material) {
        material.color.setHex(index === 2 ? 0xf1d49a : 0x82919a);
        material.emissive.setHex(index === 2 ? 0x79613b : 0x27323a);
      }
    });
  }

  buildEvidenceQualityStation() {
    this.evidenceQualityCards = [];
    const cardColors = [0x7897a9, 0xa18e70, 0x829b82];
    for (let index = 0; index < 3; index += 1) {
      const group = new THREE.Group();
      const material = new THREE.MeshStandardMaterial({ color: cardColors[index], emissive: cardColors[index], emissiveIntensity: 0.12, roughness: 0.72 });
      const card = new THREE.Mesh(new RoundedBoxGeometry(0.88, 1.22, 0.14, 4, 0.06), material);
      group.add(card);
      for (let line = 0; line < 3; line += 1) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54 - line * 0.07, 0.055, 0.035),
          new THREE.MeshStandardMaterial({ color: 0xe5e8e2, roughness: 0.9 }));
        bar.position.set(0, 0.26 - line * 0.22, 0.09);
        group.add(bar);
      }
      group.position.set((index - 1) * 1.22, 1.72, -3.25);
      this.scene.add(group);
      this.evidenceQualityCards.push({ group, material });
    }
    this.buildResponseOrbs();
    this.confidenceUnknownOption = this.objects.ASSESSMENT_OPTION_UNKNOWN;
  }

  refreshEvidenceQualityStation() {
    if (!this.evidenceQualityCards) return;
    const quality = this.uncertaintyTrial?.informationQuality;
    const intensity = quality === "high" ? 0.38 : quality === "medium" ? 0.2 : 0.07;
    this.evidenceQualityCards.forEach((card, index) => {
      card.material.emissiveIntensity = quality === "insufficient" ? 0.025 : intensity * (index === 0 ? 1 : index === 1 ? 0.82 : 0.64);
      card.group.scale.setScalar(quality === "high" ? 1.04 : quality === "medium" ? 1 : 0.96);
    });
  }

  buildContingencyLearningStation() {
    this.contingencyMarkers = [];
    this.contingencyRuleBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 16), new THREE.MeshStandardMaterial({ color: 0xc28b48, emissive: 0x6a4b22, emissiveIntensity: 0.22, roughness: 0.35 }));
    this.contingencyRuleBeacon.position.set(0, 2.45, -3.2);
    this.scene.add(this.contingencyRuleBeacon);
    const colors = [0x4b91c8, 0xc28b48, 0x7d9b78];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const x = (index - 1) * 1.48;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.26, 28),
        new THREE.MeshStandardMaterial({ color: 0x59666a, metalness: 0.25, roughness: 0.55 }));
      plinth.position.set(x, 0.28, -4.7);
      this.scene.add(plinth);
      const token = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.16, roughness: 0.4 }));
      token.position.set(x, 1.12, -3.5);
      this.scene.add(token);
      const marker = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 10, 28),
        new THREE.MeshStandardMaterial({ color: 0xd7d8ca, emissive: 0x2d3530, emissiveIntensity: 0.06 }));
      marker.position.set(x, 1.12, -3.5);
      this.scene.add(marker);
      this.contingencyMarkers.push(marker);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.2, 28),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.2, roughness: 0.42 }));
      pad.position.set(x, 0.42, -5.45);
      this.add(id, pad);
    });
  }

  refreshContingencyLearningStation() {
    if (!this.contingencyRuleBeacon) return;
    const targetColor = this.trialIndex < 9 ? COLORS[1] : COLORS[2];
    this.contingencyRuleBeacon.material.color.setHex(targetColor);
    this.contingencyRuleBeacon.material.emissive.setHex(targetColor);
    this.contingencyRuleBeacon.material.emissiveIntensity = this.trialIndex === 9 ? 0.72 : 0.32;
    this.contingencyMarkers?.forEach((marker) => {
      marker.material.color.setHex(0x68777a);
      marker.material.emissive.setHex(0x1b2428);
      marker.material.emissiveIntensity = 0.05;
      marker.scale.setScalar(0.9);
    });
  }

  buildReactionTimeStation() {
    const dialMaterial = new THREE.MeshStandardMaterial({ color: 0x87969a, metalness: 0.48, roughness: 0.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.075, 12, 48), dialMaterial);
    ring.position.set(0, 2.0, -3.25);
    this.scene.add(ring);
    this.timingDialMarks = [];
    for (let index = 0; index < 12; index += 1) {
      const angle = index * Math.PI / 6;
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.25, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xa8b1aa, roughness: 0.55 }));
      mark.position.set(Math.sin(angle) * 0.78, 2.0 + Math.cos(angle) * 0.78, -3.25);
      mark.rotation.z = -angle;
      this.scene.add(mark);
      this.timingDialMarks.push(mark);
    }
    this.buildResponseOrbs(OPTION_IDS.slice(0, 3));
  }

  buildGoNoGoStation() {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.25, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x303a3e, metalness: 0.22, roughness: 0.58 }));
    housing.position.set(0, 1.8, -3.45);
    this.scene.add(housing);
    const makeLamp = (color, y) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.04, roughness: 0.28 }));
      lamp.position.set(0, y, -3.22);
      this.scene.add(lamp);
      return lamp;
    };
    this.goNoGoLamps = { go: makeLamp(0x53a879, 2.25), stop: makeLamp(0xc45d50, 1.35) };
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.9, 0.26, 32),
      new THREE.MeshStandardMaterial({ color: 0x66977e, emissive: 0x315e47, emissiveIntensity: 0.24, roughness: 0.38 }));
    pad.position.set(0, 0.42, -5.25);
    this.add("ASSESSMENT_OPTION_B", pad);
  }

  refreshGoNoGoStation() {
    if (!this.goNoGoLamps) return;
    this.goNoGoLamps.go.material.emissiveIntensity = this.noGo ? 0.025 : 0.72;
    this.goNoGoLamps.stop.material.emissiveIntensity = this.noGo ? 0.72 : 0.025;
    this.goNoGoLamps.go.scale.setScalar(this.noGo ? 0.88 : 1.08);
    this.goNoGoLamps.stop.scale.setScalar(this.noGo ? 1.08 : 0.88);
  }


  buildRoutePreferenceScene() {
    this.routeChoicePaths = [];
    const colors = [0x6d9bb4, 0xb9a176, 0x7d9b78];
    const xSlots = [-1.48, 0, 1.48];
    xSlots.forEach((x, index) => {
      const group = new THREE.Group();
      const material = new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.1, roughness: 0.78 });
      const tileCount = index + 2;
      for (let tileIndex = 0; tileIndex < tileCount; tileIndex += 1) {
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), material.clone());
        tile.position.set((tileIndex % 2) * 0.18 - 0.09, 0.12, -tileIndex * 0.46);
        group.add(tile);
      }
      group.position.set(x, 0.05, -2.65);
      this.scene.add(group);
      this.routeChoicePaths.push(group);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.2, 28),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.2, roughness: 0.42 }));
      pad.position.set(x, 0.4, -5.15);
      this.add(OPTION_IDS[index], pad);
    });
  }

  buildDelayChoiceStation() {
    this.delayChoiceTowers = [];
    this.delayChoiceTimeBars = [];
    const colors = [0x6d9bb4, 0xb9a176, 0x7d9b78];
    [-1.48, 0, 1.48].forEach((x, index) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.1, 24),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.16, roughness: 0.42 }));
      tower.position.set(x, 1.12, -3.25);
      this.scene.add(tower);
      this.delayChoiceTowers.push(tower);
      const timeBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xc6c8bc, emissive: 0x51564d, emissiveIntensity: 0.08 }));
      timeBar.position.set(x, 0.58, -4.25);
      this.scene.add(timeBar);
      this.delayChoiceTimeBars.push(timeBar);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.2, 28),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.2, roughness: 0.42 }));
      pad.position.set(x, 0.38, -5.15);
      this.add(OPTION_IDS[index], pad);
    });
  }

  refreshDelayChoiceStation() {
    if (!this.delayChoiceTowers || !this.delayChoiceTrial) return;
    const amounts = this.delayChoiceTrial.options.map(option => option.amount);
    const maxAmount = Math.max(...amounts);
    const delayLengthsByChoice = { 0: 0.35, 1: 0.68, 2: 1 };
    this.delayChoiceTowers.forEach((tower, index) => {
      tower.scale.y = 0.55 + (amounts[index] / maxAmount) * 0.75;
      tower.position.y = 0.52 + tower.scale.y * 0.55;
      const canonicalChoice = this.delayChoiceTrial.options[index].canonicalOptionIndex;
      this.delayChoiceTimeBars[index].scale.x = delayLengthsByChoice[canonicalChoice] ?? 0.35;
    });
  }

  buildDualAttentionConsole() {
    const railMaterial = new THREE.MeshStandardMaterial({ color: 0x586b72, metalness: 0.42, roughness: 0.48 });
    const primaryFrame = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.075, 12, 36), railMaterial);
    primaryFrame.position.set(0, 2.8, -2.2);
    this.scene.add(primaryFrame);
    const secondaryFrame = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.075, 12, 36), railMaterial.clone());
    secondaryFrame.position.set(-2.2, 2.8, -2.0);
    this.scene.add(secondaryFrame);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.055, 0.08), railMaterial);
    bridge.position.set(-1.1, 2.8, -2.05);
    this.scene.add(bridge);
    this.buildResponseOrbs(OPTION_IDS.slice(0, 3));
  }

  buildRuleSwitchingBoard() {
    this.ruleSwitchTokens = [];
    const colors = [0x4b91c8, 0xc28b48, 0x7d9b78];
    const geometries = [new THREE.SphereGeometry(0.32, 20, 16), new THREE.ConeGeometry(0.34, 0.62, 5), new THREE.BoxGeometry(0.55, 0.55, 0.42)];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const x = (index - 1) * 1.45;
      const token = new THREE.Mesh(geometries[index], new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.18, roughness: 0.42 }));
      token.position.set(x, 1.6, -3.55);
      this.scene.add(token);
      this.ruleSwitchTokens.push(token);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.2, 28),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.2, roughness: 0.42 }));
      pad.position.set(x, 0.4, -5.1);
      this.add(id, pad);
    });
    this.ruleSwitchIndicator = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 12, 36),
      new THREE.MeshStandardMaterial({ color: 0xd4d8ca, emissive: 0x555d50, emissiveIntensity: 0.14 }));
    this.ruleSwitchIndicator.position.set(0, 2.55, -3.55);
    this.scene.add(this.ruleSwitchIndicator);
  }

  refreshRuleSwitchingBoard() {
    if (!this.ruleSwitchIndicator) return;
    const reversed = this.rule === "REVERSED_MATCH";
    this.ruleSwitchIndicator.rotation.z = reversed ? Math.PI : 0;
    this.ruleSwitchIndicator.material.color.setHex(reversed ? 0xc28b48 : 0x91b3a0);
    this.ruleSwitchIndicator.material.emissive.setHex(reversed ? 0x76501f : 0x315c46);
    this.ruleSwitchIndicator.material.emissiveIntensity = this.cognitiveFlexibilityRuleTransitionType === "switch" ? 0.62 : 0.18;
  }

  buildIntegratedChallengeStation() {
    this.integratedZones = [];
    const colors = [0x6d9bb4, 0xb9a176, 0x7d9b78];
    const geometries = [new THREE.TorusGeometry(0.34, 0.12, 10, 24), new THREE.OctahedronGeometry(0.42, 0), new THREE.BoxGeometry(0.56, 0.56, 0.4)];
    OPTION_IDS.slice(0, 3).forEach((id, index) => {
      const x = (index - 1) * 1.48;
      const zone = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.16, 28),
        new THREE.MeshStandardMaterial({ color: 0x46545a, metalness: 0.3, roughness: 0.52 }));
      const anchor = new THREE.Mesh(geometries[index],
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.18, roughness: 0.42 }));
      anchor.position.y = 0.72;
      zone.add(frame, anchor);
      zone.position.set(x, 0.28, -3.75);
      this.scene.add(zone);
      this.integratedZones.push(zone);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.2, 28),
        new THREE.MeshStandardMaterial({ color: colors[index], emissive: colors[index], emissiveIntensity: 0.2, roughness: 0.42 }));
      pad.position.set(x, 0.4, -5.2);
      this.add(id, pad);
    });
  }

  refreshIntegratedChallengeStation() {
    if (!this.integratedZones || !this.integratedCheckTrial) return;
    const activeIndex = ({ attention_anchor: 0, rule_mapping_anchor: 1, distractor_anchor: 2 })[this.integratedCheckTrial.familyId] ?? 0;
    this.integratedZones.forEach((zone, index) => {
      const active = index === activeIndex;
      zone.scale.setScalar(active ? 1.08 : 0.92);
      const anchor = zone.children[1];
      if (anchor?.material) anchor.material.emissiveIntensity = active ? 0.32 : 0.1;
    });
  }

  recordEvidenceCard(index) {
    if (this.roomNumber !== 5 || this.completed || !Number.isInteger(index) || index < 0 || index > 2) return;
    this.evidenceCardViewCount += 1;
    this.evidenceCardsViewed.add(index);
    const item = this.evidenceCardObjects?.[index];
    if (item) { item.cardMaterial.emissive.setHex(0x526d50); item.cardMaterial.emissiveIntensity = 0.16; }
    this.tracker.log("ASSESSMENT_EVIDENCE_CARD_VIEWED", {
      roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion,
      trialIndex: this.trialIndex + 1, cardIndex: index, cardLabel: ["معیار تصمیم", "داده‌های اصلی", "اطلاعات تکمیلی"][index], viewCount: this.evidenceCardViewCount,
      uniqueCardsViewed: this.evidenceCardsViewed.size,
      evidenceScenarioId: this.evidenceScenario?.scenarioId ?? null,
      evidenceContent: this.evidenceScenario?.cards?.[index] ?? null
    });
    const hint = document.getElementById("pg-hint");
    if (hint && this.evidenceScenario?.cards?.[index]) {
      hint.textContent = this.evidenceScenario.cards[index] + " برای ادامه، کارت دیگری را بررسی کن یا پاسخ مناسب را انتخاب کن.";
    }
  }

  recordAmbiguityClue(index) {
    if (this.roomNumber !== 6 || this.completed || !Number.isInteger(index) || index < 0 || index > 2) return;
    this.ambiguityCluesViewed.add(index);
    const clue = this.objects["ASSESSMENT_AMBIGUITY_CLUE_" + index];
    if (clue?.material) { clue.material.emissiveIntensity = 0.42; clue.scale.setScalar(1.12); }
    const clueDescription = this.ambiguityScenario?.clues?.[index] ?? null;
    this.tracker.log("ASSESSMENT_AMBIGUITY_CLUE_INSPECTED", {
      roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion,
      trialIndex: this.trialIndex + 1, ambiguityScenarioId: this.ambiguityScenario?.scenarioId ?? null,
      clueIndex: index, clueDescription,
      uniqueCluesViewed: this.ambiguityCluesViewed.size
    });
    const hint = typeof document !== "undefined" ? document.getElementById("pg-hint") : null;
    if (hint && clueDescription) {
      hint.textContent = clueDescription + " برای ادامه، سرنخ‌های دیگر را هم بررسی کن و سپس برداشت خود را انتخاب کن.";
    }
  }

  start(context = {}) {
    this.startedAt = performance.now();
    this.environmentProfile = createAssessmentRoomEnvironment(this.scene, this.roomNumber);

    this.cue = new THREE.Mesh(
      createAssessmentCueGeometry(this.roomNumber),
      new THREE.MeshStandardMaterial({
        color: this.environmentProfile.cue,
        emissive: this.environmentProfile.cue,
        emissiveIntensity: 0.28
      })
    );
    this.cue.position.set(0, 2.8, -2.2);
    this.scene.add(this.cue);
    // Room 01 uses the three traffic-signal beacons as its only stimulus.
    // Keep the generic center cue hidden so No-Go trials are genuinely dark.
    if (this.roomNumber === 1) this.cue.visible = false;
    if ([2, 11, 12, 18, 20].includes(this.roomNumber)) {
      this.distractorCue = new THREE.Mesh(
        createAssessmentCueGeometry(this.roomNumber, 0.34),
        new THREE.MeshStandardMaterial({
          color: this.environmentProfile.options[1],
          emissive: this.environmentProfile.options[1],
          emissiveIntensity: 0.2
        })
      );
      this.distractorCue.position.set(-2.2, 2.8, -2.0);
      this.scene.add(this.distractorCue);
    }

    OPTION_IDS.forEach((id, index) => {
      const color = this.environmentProfile.options[index];
      const panel = new THREE.Mesh(createAssessmentOptionGeometry(this.roomNumber), new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08, emissive: color, emissiveIntensity: 0.08 }));
      panel.position.set((index - 1.5) * 2.0, 1.25, 0);
      this.add(id, panel);
    });
    if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].includes(this.roomNumber)) {
      this.removeDefaultOptions();
      if (this.roomNumber === 1) this.buildRadarTargetStation();
      if (this.roomNumber === 2) this.buildVisualSearchBoard();
      if (this.roomNumber === 3) this.buildMemoryResponseStation();
      if (this.roomNumber === 4) this.buildSpatialPlanningBoard();
      if (this.roomNumber === 5) this.buildRepeatedReviewStation();
      if (this.roomNumber === 6) this.buildAmbiguityStation();
      if (this.roomNumber === 7) this.buildSocialConversationScene();
      if (this.roomNumber === 8) this.buildSelfReportScale();
      if (this.roomNumber === 9) this.buildSustainedAttentionLane();
      if (this.roomNumber === 10) this.buildConsistencyComparisonStation();
      if (this.roomNumber === 11) this.buildFlankerTaskScene();
      if (this.roomNumber === 12) this.buildEvidenceQualityStation();
      if (this.roomNumber === 13) this.buildContingencyLearningStation();
      if (this.roomNumber === 14) this.buildReactionTimeStation();
      if (this.roomNumber === 15) this.buildGoNoGoStation();
      if (this.roomNumber === 16) this.buildRoutePreferenceScene();
      if (this.roomNumber === 17) this.buildDelayChoiceStation();
      if (this.roomNumber === 18) this.buildDualAttentionConsole();
      if (this.roomNumber === 19) this.buildRuleSwitchingBoard();
      if (this.roomNumber === 20) this.buildIntegratedChallengeStation();
    }

    const exit = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.8, 0.35),
      new THREE.MeshStandardMaterial({ color: this.environmentProfile.accent, metalness: 0.12 })
    );
    exit.position.set(0, 1.5, 6.7);
    this.add("ASSESSMENT_CONTINUE", exit);

    this.tracker.log("ROOM_ENTER", {
      roomId: this.roomId,
      roomName: this.spec.title,
      investigationArea: this.spec.investigationArea,
      taskType: this.getTaskType(),
      taskVersion: this.taskVersion,
      previousRoom: context.previousRoom || (this.roomNumber === 1 ? null : `ROOM_${String(this.roomNumber - 1).padStart(2, "0")}`)
    });
    this.beginTrial();
  }

  beginTrial() {
    if (this.trialIndex >= this.trialCount) return;
    this.trialInitiatedAt = performance.now();
    this.recheckCount = 0;
    this.uncertaintyPhase = "decision";
    if (this.roomNumber === 12 && this.confidenceUnknownOption) this.confidenceUnknownOption.visible = true;
    if (this.roomNumber === 14) this.cue.position.set(0, 2.0, -3.15);
    this.responseLatencyTrial = this.roomNumber === 14 ? this.responseLatencySchedule[this.trialIndex] : null;
    if (this.roomNumber === 2) {
      this.searchTargetIndex = this.searchTargetSchedule[this.trialIndex];
      this.searchItems.forEach((item, index) => {
        const isTarget = index === this.searchTargetIndex;
        item.geometry = isTarget ? this.searchTargetGeometry : this.searchDistractorGeometry;
        item.material.color.setHex(this.environmentProfile.accent);
        item.material.emissive.setHex(this.environmentProfile.accent);
        item.rotation.set(0.12 * (index % 3), 0.24 * ((index + this.trialIndex) % 4), 0);
      });
    }
    if (this.roomNumber === 4) { this.setSpatialRouteForTrial(); this.routeStartedAt = performance.now(); }
    if (this.roomNumber === 5) {
      this.evidenceCardsViewed = new Set();
      this.evidenceCardViewCount = 0;
      this.evidenceScenario = this.evidenceScenarioSchedule[this.trialIndex];
    }
    if (this.roomNumber === 6) this.ambiguityCluesViewed = new Set();
    this.ambiguityScenario = this.roomNumber === 6 ? this.ambiguityScenarioSchedule[this.trialIndex] : null;
    if (this.roomNumber === 7) {
      const socialScenarios = [
        "موقعیت: همکار در پیام کوتاهی می‌نویسد «بعداً صحبت کنیم».",
        "موقعیت: دوستی دیر پاسخ داده و دلیل آن مشخص نیست.",
        "موقعیت: فردی در گفتگو برای چند لحظه سکوت می‌کند.",
        "موقعیت: همکارت با لحنی کوتاه می‌گوید «متوجه شدم».",
        "موقعیت: دوستی برنامه‌ای را بدون توضیح تغییر می‌دهد.",
        "موقعیت: فردی هنگام گفتگو کمتر از معمول تماس چشمی دارد."
      ];
      this.socialScenarioId = "SOCIAL_SCENARIO_" + String(this.trialIndex + 1).padStart(2, "0");
      this.socialScenarioText = socialScenarios[this.trialIndex] || null;
      const approaches = ["clarify", "neutral_interpretation", "infer_intention"];
      const rotation = this.trialIndex % approaches.length;
      this.socialPresentedOptions = [...approaches.slice(rotation), ...approaches.slice(0, rotation)];
    }
    if (this.roomNumber === 8) {
      this.selfReportDimension = ["خستگی فعلی", "فشار روانی احساس‌شده", "کیفیت خواب اخیر"][this.trialIndex] || null;
      this.selfReportTimeframe = ["در همین لحظه", "در ۷ روز گذشته", "در ۷ شب گذشته"][this.trialIndex] || null;
    }
    this.approachAvoidanceTrial = this.roomNumber === 16 ? (() => {
      const scheduled = this.approachAvoidanceSchedule[this.trialIndex];
      const canonicalOptionIndices = scheduled.formId === "FORM_B" ? [2, 1, 0] : [0, 1, 2];
      return { ...scheduled, options: canonicalOptionIndices.map(index => scheduled.options[index]), canonicalOptionIndices };
    })() : null;
    this.delayChoiceTrial = this.roomNumber === 17 ? (() => {
      const scheduled = this.delayChoiceSchedule[this.trialIndex];
      const canonicalOptions = [
        { label: "مقدار کمتر همین حالا", amount: scheduled.immediate, delay: "همین حالا", canonicalOptionIndex: 0 },
        { label: "مقدار متوسط با انتظار کوتاه", amount: scheduled.medium, delay: scheduled.shortDelay, canonicalOptionIndex: 1 },
        { label: "مقدار بیشتر با انتظار طولانی", amount: scheduled.delayed, delay: scheduled.longDelay, canonicalOptionIndex: 2 }
      ];
      return { ...scheduled, canonicalOptionIndices: [...scheduled.optionOrder], options: scheduled.optionOrder.map(index => canonicalOptions[index]) };
    })() : null;
    if (this.roomNumber === 17) this.refreshDelayChoiceStation();
    this.responseInhibitionTrial = this.roomNumber === 15 ? this.responseInhibitionSchedule[this.trialIndex] : null;
    this.stimulusDelayMs = this.responseLatencyTrial?.foreperiodMs ?? 0;
    this.stimulusVisible = this.stimulusDelayMs === 0;
    this.trialStartedAt = this.stimulusVisible ? this.trialInitiatedAt : 0;
    this.stimulusOnsetLatenessMs = null;
    this.documentVisibilityAtPresentation = "unknown";
    this.responseDeadline = 0;
    this.cue.visible = this.roomNumber === 1 ? false : this.stimulusVisible;
    this.noGo = (this.roomNumber === 1 && this.trialIndex % 4 === 3) || (this.roomNumber === 9 && [2, 6, 9, 15, 20, 23, 27, 30].includes(this.trialIndex)) || (this.roomNumber === 15 && this.responseInhibitionTrial?.trialType === "no_go") || (this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "catch");
    this.noGoDeadline = this.noGo && this.stimulusVisible ? this.trialStartedAt + (this.roomNumber === 1 ? 500 : this.roomNumber === 15 ? 1000 : 1200) : 0;
    this.responseDeadline = ((this.roomNumber === 1 || this.roomNumber === 9 || this.roomNumber === 15) && !this.noGo) ? this.trialStartedAt + 1800 : 0;
    this.noGoRecorded = false;
    this.dividedAttentionPhase = this.roomNumber === 18 ? this.dividedAttentionSchedule[this.trialIndex] : null;
    this.secondaryPhase = this.roomNumber === 18 && this.dividedAttentionPhase === "secondary_only" ? 1 : 0;
    this.primaryResponse = null;
    this.secondaryExpectedCount = this.roomNumber === 18 ? this.dividedAttentionFlashCountSchedule[this.trialIndex] : null;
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
    const preferenceOnly = [7, 16, 17].includes(this.roomNumber);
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
        const scenarios = [...UNCERTAINTY_SCENARIOS];
        for (let index = scenarios.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(Math.random() * (index + 1));
          [scenarios[index], scenarios[swapIndex]] = [scenarios[swapIndex], scenarios[index]];
        }
        return scenarios;
      })()))
      : null;
    this.uncertaintyTrial = this.roomNumber === 12 ? { ...uncertaintyConditions[this.trialIndex], informationQuality: uncertaintyConditions[this.trialIndex].quality } : null;
    this.consistencyTrial = this.roomNumber === 10
      ? { ...CONSISTENCY_ITEMS[consistencyOrder[this.trialIndex]], repetitionIndex: this.trialIndex < 6 ? 1 : 2, formId: this.trialIndex < 6 ? "FORM_A" : "FORM_B" }
      : null;
    this.routeCosts = this.roomNumber === 4 ? [[4,2,5],[3,5,2],[2,4,3],[5,3,4],[3,2,4],[4,5,2]][this.trialIndex] : null;
    this.expectedOption = this.roomNumber === 15 && !this.noGo ? 1 : this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "simple" ? 1
      : preferenceOnly || ambiguous || this.noGo || memoryTask || this.roomNumber === 2 || this.roomNumber === 4 || this.roomNumber === 8
      ? null
      : this.roomNumber === 4 ? this.routeCosts.indexOf(Math.min(...this.routeCosts))
      : this.roomNumber === 5 ? this.evidenceScenario.expectedOption
      : this.roomNumber === 13 ? (this.trialIndex < 9 ? 1 : 2)
      : this.roomNumber === 10 ? this.consistencyTrial.expectedOption
      : this.roomNumber === 12 ? this.uncertaintyTrial.expectedOption
      : this.roomNumber === 20 ? this.integratedCheckTrial.expectedOption
      : this.roomNumber === 9 ? (this.trialIndex * 5 + Math.floor(this.trialIndex / 4) * 2 + 1) % 3
      : (this.trialIndex * 2 + this.roomNumber) % 3;
    const cueIndex = Number.isInteger(this.expectedOption) && this.expectedOption < 3 ? (this.rule === "REVERSED_MATCH" ? (this.expectedOption + 2) % 3 : this.expectedOption) : null;
    const cueColor = this.noGo ? 0x252b32 : this.roomNumber === 1 ? [0xb6534d, 0xb69a5e, 0x668d70][cueIndex] : (this.roomNumber === 14 && this.responseLatencyTrial?.trialType === "simple") ? 0xf2f2f2 : (ambiguous || preferenceOnly || memoryTask || this.roomNumber === 2 || this.roomNumber === 4 || (this.roomNumber === 12 && this.uncertaintyTrial.informationQuality === "insufficient")) ? 0x89919a : COLORS[cueIndex];
    this.cue.material.color.setHex(cueColor);
    if ([2, 4, 11, 13, 15].includes(this.roomNumber)) this.cue.visible = false;
    if (this.roomNumber === 18 && this.dividedAttentionPhase === "secondary_only") this.cue.visible = false;
    this.cue.material.emissive.setHex(cueColor);
    if (memoryTask) {
      this.memorySequence = [];
      while (this.memorySequence.length < this.trialIndex + 2) {
        const nextColor = Math.floor(Math.random() * 3);
        if (this.memorySequence[this.memorySequence.length - 1] !== nextColor) this.memorySequence.push(nextColor);
      }
      this.memoryResponseIndex = 0;
      this.memoryPhase = "presenting";
      this.memoryIndex = 0;
      this.memoryFlashOn = false;
      this.memoryNextAt = this.trialInitiatedAt + 350;
      this.cue.visible = false;
    }
    if (this.roomNumber === 1) this.refreshRadarTargetStation();
    if (this.roomNumber === 11) { this.refreshFlankerStimulus(); if (this.distractorCue) this.distractorCue.visible = false; }
    if (this.roomNumber === 12) { this.refreshEvidenceQualityStation(); if (this.distractorCue) this.distractorCue.visible = false; const hint = document.getElementById("pg-hint"); if (hint) hint.textContent = `${this.uncertaintyTrial.prompt}\n${this.uncertaintyTrial.evidence.join(" | ")}\nگزینه‌ها: ${this.uncertaintyTrial.options.join(" / ")} یا «نامشخص»`; }
    if (this.roomNumber === 13) this.refreshContingencyLearningStation();
    if (this.roomNumber === 15) this.refreshGoNoGoStation();
    if (this.roomNumber === 19) this.refreshRuleSwitchingBoard();
    if (this.roomNumber === 20) this.refreshIntegratedChallengeStation();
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
      stimulusClass: this.roomNumber === 9 ? (this.noGo ? "non_target" : "target") : null,
      responseScored: !preferenceOnly && !ambiguous && !this.noGo,
      ...(this.delayChoiceTrial ? { conditionId: this.delayChoiceTrial.conditionId, presentedOptionOrder: [...this.delayChoiceTrial.canonicalOptionIndices], presentedOptions: this.delayChoiceTrial.options.map(option => ({ label: option.label, amount: option.amount, delay: option.delay })) } : {}),
      informationQuality: this.uncertaintyTrial?.informationQuality || null,
      ...(this.ambiguityScenario ? { ambiguityScenarioId: this.ambiguityScenario.scenarioId } : {}),
      confidenceRequired: this.roomNumber === 12,
      ...(this.uncertaintyTrial ? { uncertaintyScenarioId: this.uncertaintyTrial.id, uncertaintyPrompt: this.uncertaintyTrial.prompt, uncertaintyEvidence: this.uncertaintyTrial.evidence, uncertaintyOptions: this.uncertaintyTrial.options, confidenceScale: ["low", "moderate", "high"] } : {}),
      stimulusDelayMs: this.stimulusDelayMs,
      ...(this.responseLatencyTrial ? {
         responseLatencyTrialType: this.responseLatencyTrial.trialType,
         foreperiodMs: this.responseLatencyTrial.foreperiodMs,
         timingClock: "performance.now",
         timingStartMethod: "update_loop_when_stimulus_visibility_is_enabled",
         documentVisibilityAtTrialStart: typeof document !== "undefined" ? document.visibilityState || "unknown" : "unknown",
         deviceTimingCalibration: "not_calibrated"
       } : {}),
      ...(this.responseInhibitionTrial ? {
         responseInhibitionTrialType: this.responseInhibitionTrial.trialType,
         expectedOption: Number.isInteger(this.expectedOption) ? this.expectedOption : null,
         responseWindowMs: this.responseInhibitionTrial.trialType === "go" ? 1800 : 1000,
         randomizedTrialIndex: this.trialIndex + 1,
         expectedResponse: this.responseInhibitionTrial.trialType === "go" ? "respond" : "withhold"
       } : {}),
      distractorIndex: this.roomNumber === 11 ? (this.flankerCondition === "congruent" ? cueIndex : this.flankerCondition === "incongruent" ? (cueIndex + 1) % 3 : null) : null,
      distractorCondition: this.flankerCondition,
      ...(this.roomNumber >= 1 && this.roomNumber <= 20 ? { interactionStation: ({1:"radar_color_target_selection",2:"visual_search_grid",3:"sequence_recall_spheres",4:"spatial_route_maze",5:"evidence_review_archive",6:"ambiguity_clue_scene",7:"social_interpretation_scene",8:"ordinal_self_report_scale",9:"sustained_attention_lane",10:"decision_consistency_cards",11:"flanker_arrow_array",12:"evidence_quality_and_confidence",13:"contingency_mapping_board",14:"variable_foreperiod_dial",15:"single_action_go_no_go_signal",16:"route_preference_paths",17:"delayed_reward_towers",18:"dual_attention_console",19:"rule_switching_board",20:"integrated_challenge_zones"}[this.roomNumber]) } : {}),
      ...(this.consistencyTrial ? { itemId: this.consistencyTrial.itemId, repetitionIndex: this.consistencyTrial.repetitionIndex, formId: this.consistencyTrial.formId } : {}),
      ...(this.flankerCondition ? { distractorCondition: this.flankerCondition } : {}),
      stimulusClass: this.roomNumber === 9 ? (this.noGo ? "non_target" : "target") : null,
      ...(this.roomNumber === 13 ? { contingencyPhase: this.trialIndex < 9 ? "baseline" : "changed", ruleChangeSignaled: this.trialIndex === 9, targetMapping: this.expectedOption } : {}),
      ...(this.roomNumber === 18 ? { dividedAttentionPhase: this.dividedAttentionPhase, expectedFlashCount: this.secondaryExpectedCount, flashPulseDurationMs: 120, flashIntervalMs: 300, flashSequenceStartDelayMs: 180 } : {}),
      ...(this.roomNumber === 19 ? { ruleTransitionType: this.cognitiveFlexibilityRuleTransitionType, ruleChangeSignaled: this.cognitiveFlexibilityRuleTransitionType === "switch", ruleBlock: Math.floor(this.trialIndex / 3) + 1, previousRule: this.trialIndex > 0 ? this.cognitiveFlexibilitySchedule[this.trialIndex - 1] : null } : {}),
      ...(this.integratedCheckTrial ? { integratedTaskFamily: this.integratedCheckTrial.familyId, anchorItemId: this.integratedCheckTrial.anchorItemId, formId: this.integratedCheckTrial.formId, distractorCondition: this.integratedCheckTrial.distractorCondition } : {}),
      targetFrequency: this.roomNumber === 9 ? 0.75 : null,
      ...(this.roomNumber === 2 ? { searchSetSize: 12, targetFeature: "ring", targetLocationIndex: this.searchTargetIndex } : {}),
      ...(this.roomNumber === 4 ? { mazeId: "route-maze-v1", gridSize: 5, routeStart: [...this.routeStart], routeGoal: [...this.routeGoal], optimalRouteLength: this.routeOptimalLength } : {}),
      ...(this.roomNumber === 5 ? { evidenceCardCount: 3, recheckEnabled: true, evidenceScenarioId: this.evidenceScenario?.scenarioId ?? null, evidenceQuestion: this.evidenceScenario?.question ?? null, evidenceChoices: this.evidenceScenario?.choices ?? [] } : {}),
      ...(this.roomNumber === 6 ? { ambiguityCueCount: 3, responseScored: false } : {}),
      ...(this.roomNumber === 7 ? { socialScenarioId: this.socialScenarioId, socialScenarioText: this.socialScenarioText, socialPresentedOptions: [...this.socialPresentedOptions], responseScored: false } : {}),
      ...(this.roomNumber === 8 ? { selfReportScale: "four_level_ordinal", selfReportDimension: this.selfReportDimension, selfReportTimeframe: this.selfReportTimeframe, responseScored: false } : {}),
      ...(this.roomNumber === 9 ? { sustainedAttentionLane: "continuous_signal_stream", targetFrequency: 0.75 } : {}),
      ...(this.roomNumber === 10 ? { repeatedDecisionCard: true, responseScored: true, comparisonForm: this.consistencyTrial.formId } : {}),
      ...(this.approachAvoidanceTrial ? { scenarioId: this.approachAvoidanceTrial.scenarioId, formId: this.approachAvoidanceTrial.formId, presentedOptions: [...this.approachAvoidanceTrial.options], canonicalOptionIndices: [...this.approachAvoidanceTrial.canonicalOptionIndices], responseScored: false, preferenceOnly: true } : {}),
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
      this.distractorCue.visible = false;
    }
    if (this.distractorCue && this.roomNumber === 18) {
      this.distractorCue.material.color.setHex(0xf0c46a);
      this.distractorCue.material.emissive.setHex(0xf0c46a);
      this.distractorCue.visible = false;
    }
    const hint = document.getElementById("pg-hint");
    if (hint) {
      if (this.roomNumber === 2) hint.textContent = "جست‌وجوی دیداری: تنها حلقه را میان شکل‌های چندضلعی پیدا کن و روی آن بزن.";
      else if (this.roomNumber === 5) hint.textContent = "سه کارت، سه بخش مکمل اطلاعات را نشان می‌دهند: چپ معیار تصمیم، وسط داده‌های اصلی و راست اطلاعات تکمیلی. پاسخ با کنار هم گذاشتن اطلاعات هر سه کارت به دست می‌آید؛ هیچ کارت به‌تنهایی پاسخ را مشخص نمی‌کند. می‌توانی کارت‌ها را دوباره بررسی کنی.";
      else if (this.roomNumber === 6) hint.textContent = `${this.ambiguityScenario.prompt} سه سرنخ: ${this.ambiguityScenario.clues.join(" / ")} از چپ به راست یکی از سه برداشت را انتخاب کن؛ گزینه چهارم یعنی «اطلاعات کافی نیست». هیچ برداشت از پیش درست یا غلط نیست.`;
      else if (this.roomNumber === 3) hint.textContent = this.memoryPhase === "presenting" ? "دنباله کره‌های رنگی را با دقت مشاهده کن؛ پس از پایان نمایش، همان ترتیب را با سه کره پایین صفحه بازسازی کن." : "دنباله را به همان ترتیب با لمس کره‌های آبی، نارنجی و سبز بازسازی کن.";
      else if (this.roomNumber === 4) hint.textContent = "از خانه آبی شروع کن؛ با لمس خانه‌های مجاور از میان دیوارها عبور کن و به مقصد طلایی برس. برای برگشت، خانه قبلی را دوباره لمس کن.";
      else if (this.noGo) hint.textContent = this.roomNumber === 1 ? "رادار هدفی نشان نمی‌دهد؛ هیچ‌کدام از دکمه‌های رنگی را لمس نکن." : "این نوبت محرک هدف وجود ندارد؛ هیچ گزینه‌ای را انتخاب نکن. نوبت بعد خودکار آغاز می‌شود.";
      else if (ambiguous) hint.textContent = "نشانه مبهم است؛ اگر اطلاعات کافی نیست، گزینه «نامشخص» را انتخاب کن.";
      else if (this.roomNumber === 13) hint.textContent = this.trialIndex < 9
        ? "قاعده فعلی: محرک نارنجی هدف است. در هر نوبت گزینه هم‌رنگ را انتخاب کن؛ پاسخ‌ها بدون بازخورد ثبت می‌شوند."
        : "قاعده تغییر کرده است: اکنون محرک سبز هدف است. از این نوبت به بعد گزینه هم‌رنگ سبز را انتخاب کن.";
      else if (this.roomNumber === 14) hint.textContent = this.responseLatencyTrial.trialType === "catch"
        ? "در این نوبت ممکن است هیچ نشانه‌ای ظاهر نشود؛ اگر نشانه‌ای ندیدی، هیچ گزینه‌ای را انتخاب نکن."
        : this.responseLatencyTrial.trialType === "simple"
          ? "به محض ظاهر شدن نشانه روشن، گزینه وسط را انتخاب کن."
          : "به محض ظاهر شدن نشانه رنگی، گزینه هم‌رنگ آن را انتخاب کن.";
      else if (this.roomNumber === 15) hint.textContent = "چراغ سبز = پاسخ بده و دکمهٔ مرکزی را لمس کن؛ چراغ قرمز = پاسخ نده و هیچ گزینه‌ای را لمس نکن.";
      else if (this.roomNumber === 18) hint.textContent = this.dividedAttentionPhase === "primary_only" ? "خط پایه اول: فقط رنگ نشانه مرکزی را انتخاب کن." : this.dividedAttentionPhase === "secondary_only" ? "خط پایه دوم: تعداد چشمک‌های نشانه کناری را بشمار و گزارش کن." : "تکلیف هم‌زمان: رنگ مرکزی را انتخاب کن و تعداد چشمک‌های نشانه کناری را نیز گزارش کن.";
      else if (this.roomNumber === 19) hint.textContent = this.cognitiveFlexibilityRuleTransitionType === "switch" ? (this.rule === "MATCH_CUE" ? "قاعده جدید: گزینه هم‌رنگ نشانه را انتخاب کن." : "قاعده جدید: گزینه رنگ بعدی را انتخاب کن.") : (this.rule === "MATCH_CUE" ? "قاعده فعلی: گزینه هم‌رنگ نشانه را انتخاب کن." : "قاعده فعلی: گزینه رنگ بعدی را انتخاب کن.");
      else if (this.roomNumber === 20) hint.textContent = this.integratedCheckTrial.familyId === "attention_anchor" ? "بررسی یکپارچگی: نشانه مرکزی را با گزینه هم‌رنگ تطبیق بده." : this.integratedCheckTrial.familyId === "rule_mapping_anchor" ? "بررسی یکپارچگی: طبق قاعده معکوس، گزینه رنگ بعدی را انتخاب کن." : `بررسی یکپارچگی: نشانه مرکزی را دنبال کن و به نشانه کناری ${this.integratedCheckTrial.distractorCondition === "neutral" ? "خنثی" : this.integratedCheckTrial.distractorCondition === "congruent" ? "هم‌رنگ" : "متفاوت"} توجه نکن.`;
      else if (this.roomNumber === 16) hint.textContent = `${this.approachAvoidanceTrial.context} · ${this.approachAvoidanceTrial.formId === "FORM_A" ? "صورت الف" : "صورت ب"}: چپ: ${this.approachAvoidanceTrial.options[0]}؛ وسط: ${this.approachAvoidanceTrial.options[1]}؛ راست: ${this.approachAvoidanceTrial.options[2]}. کدام را ترجیح می‌دهی؟ هیچ انتخاب درست یا غلطی وجود ندارد.`;
      else if (this.roomNumber === 17) hint.textContent = `در یک موقعیت کاملاً فرضی، کدام گزینه را انتخاب می‌کنی؟ چپ: ${this.delayChoiceTrial.options[0].amount} امتیاز، ${this.delayChoiceTrial.options[0].delay}؛ وسط: ${this.delayChoiceTrial.options[1].amount} امتیاز، ${this.delayChoiceTrial.options[1].delay}؛ راست: ${this.delayChoiceTrial.options[2].amount} امتیاز، ${this.delayChoiceTrial.options[2].delay}. هیچ پاداش واقعی یا پاسخ درست و غلطی وجود ندارد.`;
      else if (this.roomNumber === 12) hint.textContent = this.uncertaintyTrial.informationQuality === "high"
        ? "کیفیت اطلاعات: روشن. گزینه متناظر با نشانه را انتخاب کن؛ سپس میزان اطمینانت را ثبت کن."
        : this.uncertaintyTrial.informationQuality === "medium"
          ? "کیفیت اطلاعات: محدود و دارای نشانه رقیب. بهترین گزینه را انتخاب کن؛ سپس میزان اطمینانت را ثبت کن."
          : "کیفیت اطلاعات: ناکافی. گزینه «نامشخص» را انتخاب کن؛ سپس میزان اطمینانت را ثبت کن.";
      else if (this.rule === "REVERSED_MATCH") hint.textContent = "قاعده تغییر کرده است: ترتیب رنگ‌ها آبی، نارنجی، سبز است؛ رنگ بعدی پس از نشانه را انتخاب کن.";
      else if (this.roomNumber === 3) hint.textContent = "دنباله رنگ‌ها را مشاهده کن؛ پس از پایان نمایش، همان ترتیب را بازسازی کن.";
      else if (this.roomNumber === 4) hint.textContent = "از خانه آبی شروع کن؛ با لمس خانه‌های مجاور از میان دیوارها عبور کن و به مقصد طلایی برس. برای برگشت، خانه قبلی را دوباره لمس کن.";
      else if (this.roomNumber === 5) hint.textContent = this.evidenceScenario.question + " سه کارت مکمل را بررسی کن: چپ معیار تصمیم، وسط داده‌های اصلی و راست اطلاعات تکمیلی است. سپس یکی را انتخاب کن: چپ " + this.evidenceScenario.choices[0] + "؛ وسط " + this.evidenceScenario.choices[1] + "؛ راست " + this.evidenceScenario.choices[2] + ". برای دیدن هر مدرک، کارت مربوط را لمس کن؛ پاسخ از ترکیب هر سه به دست می‌آید.";
      else if (this.roomNumber === 7) {
        hint.textContent = this.socialScenarioText + " چپ: " + ({ clarify: "درخواست توضیح", neutral_interpretation: "برداشت خنثی", infer_intention: "حدس درباره نیت" }[this.socialPresentedOptions[0]]) + "؛ وسط: " + ({ clarify: "درخواست توضیح", neutral_interpretation: "برداشت خنثی", infer_intention: "حدس درباره نیت" }[this.socialPresentedOptions[1]]) + "؛ راست: " + ({ clarify: "درخواست توضیح", neutral_interpretation: "برداشت خنثی", infer_intention: "حدس درباره نیت" }[this.socialPresentedOptions[2]]) + ". هیچ پاسخ درست یا غلطی وجود ندارد.";
      }
      else if (this.roomNumber === 8) hint.textContent = ["خستگی همین لحظه را از چپ به راست انتخاب کن: کم، متوسط، زیاد، خیلی زیاد.","فشار روانی ۷ روز گذشته را از چپ به راست انتخاب کن: کم، متوسط، زیاد، خیلی زیاد.","کیفیت خواب ۷ شب گذشته را از چپ به راست انتخاب کن: خیلی ضعیف، ضعیف، خوب، خیلی خوب."][this.trialIndex];
      else if (this.roomNumber === 10) hint.textContent = `کارت نشانه ${this.consistencyTrial.itemId.slice(-1)} را با یکی از سه نشان پایین تطبیق بده. همین کارت در نوبت دیگری دوباره ارائه می‌شود؛ پاسخ‌ها برای مقایسه تکرار ثبت می‌شوند.`;
      else hint.textContent = this.spec.prompt;
    }
    const target = document.getElementById("pg-target");
    if (target) {
      target.textContent = `بخش ${this.roomNumber} · نوبت ${this.trialIndex + 1} از ${this.trialCount}`;
      target.style.display = "block";
    }
  }

  recordMissedGoResponse() {
    if (this.completed || this.trialIndex >= this.trialCount || this.noGo || this.noGoRecorded) return;
    const response = {
      trialIndex: this.trialIndex + 1,
      selectedOption: null,
      expectedOption: this.expectedOption,
      correct: false,
      responseType: "omitted_go_response",
      responseLatencyMs: null,
      rule: this.rule
    };
    this.responses.push(response);
    this.noGoRecorded = true;
    this.responseDeadline = 0;
    this.tracker.log("ASSESSMENT_NO_RESPONSE", {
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

  choose(objectId) {
    if (this.roomNumber === 5 && objectId.startsWith("ASSESSMENT_EVIDENCE_CARD_")) {
      this.recordEvidenceCard(Number(objectId.slice("ASSESSMENT_EVIDENCE_CARD_".length)));
      return;
    }
    if (this.roomNumber === 6 && objectId.startsWith("ASSESSMENT_AMBIGUITY_CLUE_")) {
      this.recordAmbiguityClue(Number(objectId.slice("ASSESSMENT_AMBIGUITY_CLUE_".length)));
      return;
    }
    if (this.roomNumber === 2 && objectId.startsWith("ASSESSMENT_SEARCH_ITEM_")) {
      this.chooseVisualSearch(Number(objectId.slice("ASSESSMENT_SEARCH_ITEM_".length)));
      return;
    }
    if (this.roomNumber === 4 && objectId.startsWith("ASSESSMENT_ROUTE_NODE_")) {
      const match = objectId.match(/^ASSESSMENT_ROUTE_NODE_(\d+)_(\d+)$/);
      if (match) this.chooseRouteNode(Number(match[1]), Number(match[2]));
      return;
    }
    if (this.roomNumber === 5 && OPTION_IDS.includes(objectId) && this.evidenceCardsViewed.size < 3) {
      this.tracker.log("ASSESSMENT_RESPONSE_BLOCKED", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, reason: "evidence_cards_not_all_reviewed", reviewedCardCount: this.evidenceCardsViewed.size });
      const hint = typeof document !== "undefined" ? document.getElementById("pg-hint") : null;
      if (hint) hint.textContent = "برای پاسخ‌دادن، ابتدا هر سه کارت اطلاعات را لمس و بررسی کن.";
      return;
    }
    if (this.roomNumber === 6 && OPTION_IDS.includes(objectId) && this.ambiguityCluesViewed.size < 3) {
      this.tracker.log("ASSESSMENT_RESPONSE_BLOCKED", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, reason: "ambiguity_clues_not_all_reviewed", reviewedClueCount: this.ambiguityCluesViewed.size });
      const hint = typeof document !== "undefined" ? document.getElementById("pg-hint") : null;
      if (hint) hint.textContent = "برای انتخاب برداشت، ابتدا هر سه سرنخ را لمس و بررسی کن.";
      return;
    }
    if (this.roomNumber === 12 && this.uncertaintyPhase === "confidence") {
      if (this.completed || !OPTION_IDS.slice(0, 3).includes(objectId)) return;
      const confidenceRating = OPTION_IDS.indexOf(objectId) + 1;
      const response = this.responses[this.responses.length - 1];
      if (response) response.confidenceRating = confidenceRating;
      this.tracker.log("ASSESSMENT_CONFIDENCE_RATING", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "UNCERTAINTY_PROCESSING", taskVersion: this.taskVersion, informationQuality: this.uncertaintyTrial.informationQuality, uncertaintyScenarioId: this.uncertaintyTrial.id, selectedOption: response?.selectedOption ?? null, correct: response?.correct ?? null, responseLatencyMs: response?.responseLatencyMs ?? null, confidenceRating, confidenceLabel: [null, "low", "moderate", "high"][confidenceRating] });
      this.uncertaintyPhase = "decision";
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
      return;
    }
    if (this.completed || !OPTION_IDS.includes(objectId) || this.trialIndex >= this.trialCount) return;
    if (this.roomNumber === 1 && !this.noGo && this.responseDeadline > 0 && performance.now() >= this.responseDeadline) {
      this.recordMissedGoResponse();
      return;
    }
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
    const preferenceOnly = [7, 8, 16, 17].includes(this.roomNumber);
    const selfReportOnly = this.roomNumber === 8;
    const ambiguous = this.roomNumber === 6;
    const correct = this.noGo ? false : (preferenceOnly || selfReportOnly || ambiguous ? null : selectedOption === this.expectedOption);
    const responseType = this.noGo
      ? "commission_error_on_no_go"
      : selfReportOnly
        ? "self_report"
        : this.roomNumber === 12 && this.uncertaintyTrial.informationQuality === "insufficient"
        ? "insufficient_information_choice"
        : ambiguous
          ? (selectedOption === 3 ? "uncertainty_acknowledged" : "choice_under_ambiguity")
          : this.roomNumber === 7 ? "social_interpretation_choice"
            : preferenceOnly ? "preference_choice" : "cue_selection";
    const response = {
      trialIndex: this.trialIndex + 1,
      selectedOption,
      expectedOption: Number.isInteger(this.expectedOption) ? this.expectedOption : null,
      correct,
      responseType,
      stimulusClass: this.roomNumber === 9 ? (this.noGo ? "non_target" : "target") : undefined,
      ...(this.consistencyTrial ? { itemId: this.consistencyTrial.itemId, repetitionIndex: this.consistencyTrial.repetitionIndex, formId: this.consistencyTrial.formId } : {}),
      ...(this.approachAvoidanceTrial ? { scenarioId: this.approachAvoidanceTrial.scenarioId, formId: this.approachAvoidanceTrial.formId, presentedPosition: selectedOption, selectedPreference: this.approachAvoidanceTrial.canonicalOptionIndices[selectedOption], selectedOptionLabel: this.approachAvoidanceTrial.options[selectedOption], responseScored: false, preferenceOnly: true } : {}),
      ...(this.delayChoiceTrial ? {
         conditionId: this.delayChoiceTrial.conditionId,
         selectedPreference: this.delayChoiceTrial.options[selectedOption].canonicalOptionIndex,
         presentedPosition: selectedOption,
         presentedOptionOrder: [...this.delayChoiceTrial.canonicalOptionIndices],
         selectedOptionLabel: this.delayChoiceTrial.options[selectedOption].label,
         selectedAmount: this.delayChoiceTrial.options[selectedOption].amount,
         selectedDelay: this.delayChoiceTrial.options[selectedOption].delay,
         immediateAmount: this.delayChoiceTrial.immediate,
         mediumAmount: this.delayChoiceTrial.medium,
         delayedAmount: this.delayChoiceTrial.delayed,
         shortDelay: this.delayChoiceTrial.shortDelay,
         longDelay: this.delayChoiceTrial.longDelay,
         premiumVsImmediatePercent: Math.round((this.delayChoiceTrial.options[selectedOption].amount / this.delayChoiceTrial.immediate - 1) * 1000) / 10,
         hypotheticalOnly: true, responseScored: false
       } : {}),
      responseLatencyMs,
      ...(this.responseLatencyTrial ? {
         responseLatencyTrialType: this.responseLatencyTrial.trialType,
         foreperiodMs: this.responseLatencyTrial.foreperiodMs,
         stimulusOnsetLatenessMs: this.stimulusOnsetLatenessMs,
         documentVisibilityAtPresentation: this.documentVisibilityAtPresentation,
         documentVisibilityAtResponse: typeof document !== "undefined" ? document.visibilityState || "unknown" : "unknown",
         timingQualityEligible: Number.isFinite(this.stimulusOnsetLatenessMs) && this.stimulusOnsetLatenessMs <= 100 && this.documentVisibilityAtPresentation !== "hidden" && (typeof document === "undefined" || document.visibilityState !== "hidden"),
         timingQualityRule: "onset_lateness_le_100ms_and_document_visible_at_presentation_and_response"
       } : {}),
      ...(this.responseInhibitionTrial ? {
         responseInhibitionTrialType: this.responseInhibitionTrial.trialType,
         responseWindowMs: this.responseInhibitionTrial.trialType === "go" ? 1800 : 1000,
         expectedResponse: this.responseInhibitionTrial.trialType === "go" ? "respond" : "withhold"
       } : {}),
      recheckCount: this.roomNumber === 5 ? this.recheckCount : undefined,
      ...(this.roomNumber === 5 ? { evidenceScenarioId: this.evidenceScenario?.scenarioId ?? null, evidenceQuestion: this.evidenceScenario?.question ?? null, evidenceChoiceLabel: this.evidenceScenario?.choices?.[selectedOption] ?? null, evidenceExpectedLabel: this.evidenceScenario?.choices?.[this.evidenceScenario.expectedOption] ?? null, evidenceCardsViewed: [...this.evidenceCardsViewed], evidenceCardLabels: [...this.evidenceCardsViewed].map(index => ["معیار تصمیم", "داده‌های اصلی", "اطلاعات تکمیلی"][index]), uniqueEvidenceCardsViewed: this.evidenceCardsViewed.size, evidenceCardViewCount: this.evidenceCardViewCount } : {}),
      ...(this.roomNumber === 6 ? { ambiguityScenarioId: this.ambiguityScenario?.scenarioId ?? null, ambiguityPrompt: this.ambiguityScenario?.prompt ?? null, ambiguityChoiceLabel: selectedOption === 3 ? "نامشخص" : this.ambiguityScenario?.interpretations?.[selectedOption] ?? null, ambiguityCluesViewed: [...this.ambiguityCluesViewed], uniqueAmbiguityCluesViewed: this.ambiguityCluesViewed.size, responseScored: false } : {}),
      ...(this.roomNumber === 7 ? { socialScenarioId: this.socialScenarioId, socialScenarioText: this.socialScenarioText, socialPresentedOptions: [...this.socialPresentedOptions], interpretationApproach: this.socialPresentedOptions[selectedOption] || "unspecified", responseScored: false } : {}),
      ...(this.roomNumber === 8 ? { selfReportScale: "four_level_ordinal", selfReportDimension: this.selfReportDimension, selfReportTimeframe: this.selfReportTimeframe, selfReportLabel: (this.trialIndex === 2 ? ["خیلی ضعیف", "ضعیف", "خوب", "خیلی خوب"] : ["کم", "متوسط", "زیاد", "خیلی زیاد"])[selectedOption] || null, responseScored: false } : {}),
      rule: this.noGo ? "NO_GO" : this.rule,
      ...(this.uncertaintyTrial ? { informationQuality: this.uncertaintyTrial.informationQuality, uncertaintyScenarioId: this.uncertaintyTrial.id, uncertaintyPrompt: this.uncertaintyTrial.prompt, uncertaintyEvidence: this.uncertaintyTrial.evidence, uncertaintyChoiceLabel: selectedOption === 3 ? "نامشخص" : this.uncertaintyTrial.options[selectedOption] ?? null, uncertaintyExpectedLabel: this.uncertaintyTrial.expectedOption === 3 ? "نامشخص" : this.uncertaintyTrial.options[this.uncertaintyTrial.expectedOption] ?? null, responseScored: true } : {}),
      ...(this.roomNumber === 11 ? { distractorCondition: this.flankerCondition, flankerTargetDirection: this.expectedOption, flankerDistractorDirection: this.flankerCondition === "neutral" ? null : (this.flankerCondition === "congruent" ? this.expectedOption : (this.expectedOption + 1) % 3) } : {}),
      ...(this.roomNumber === 13 ? { contingencyPhase: this.trialIndex < 9 ? "baseline" : "changed", ruleChangeSignaled: this.trialIndex === 9, perseverativeResponse: this.trialIndex >= 9 && selectedOption === 1, targetMapping: this.expectedOption } : {}),
      ...(this.roomNumber === 19 ? (() => {
         const cueOption = this.rule === "REVERSED_MATCH" ? (this.expectedOption + 2) % 3 : this.expectedOption;
         const previousRule = this.trialIndex > 0 ? this.cognitiveFlexibilitySchedule[this.trialIndex - 1] : null;
         const previousRuleExpectedOption = previousRule === "REVERSED_MATCH" ? (cueOption + 1) % 3 : previousRule === "MATCH_CUE" ? cueOption : null;
         const perseverativeResponse = this.cognitiveFlexibilityRuleTransitionType === "switch" && selectedOption === previousRuleExpectedOption;
         return {
           ruleTransitionType: this.cognitiveFlexibilityRuleTransitionType,
           ruleChangeSignaled: this.cognitiveFlexibilityRuleTransitionType === "switch",
           ruleBlock: Math.floor(this.trialIndex / 3) + 1,
           cueOption,
           previousRule,
           previousRuleExpectedOption,
           perseverativeResponse,
           switchErrorType: perseverativeResponse ? "previous_rule_response" : (this.cognitiveFlexibilityRuleTransitionType === "switch" && selectedOption !== this.expectedOption ? "other_incorrect_response" : null)
         };
       })() : {}),
      ...(this.integratedCheckTrial ? { integratedTaskFamily: this.integratedCheckTrial.familyId, anchorItemId: this.integratedCheckTrial.anchorItemId, formId: this.integratedCheckTrial.formId, distractorCondition: this.integratedCheckTrial.distractorCondition } : {})
    };
    this.responses.push(response);
    if (this.roomNumber === 12) {
      this.uncertaintyPhase = "confidence";
      if (this.confidenceUnknownOption) this.confidenceUnknownOption.visible = false;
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

  chooseVisualSearch(selectedIndex) {
    if (this.completed || this.trialIndex >= this.trialCount || !Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= this.searchItems.length) return;
    const correct = selectedIndex === this.searchTargetIndex;
    const response = { trialIndex: this.trialIndex + 1, selectedOption: selectedIndex, expectedOption: this.searchTargetIndex,
      correct, responseType: "visual_search_selection", searchSetSize: this.searchItems.length, targetFeature: "ring",
      responseLatencyMs: Math.max(0, Math.round(performance.now() - this.trialInitiatedAt)) };
    this.responses.push(response);
    this.tracker.log("ASSESSMENT_RESPONSE", { roomId: this.roomId, investigationArea: this.spec.investigationArea, taskType: this.getTaskType(), taskVersion: this.taskVersion, ...response });
    this.trialIndex += 1;
    if (this.trialIndex < this.trialCount) this.beginTrial(); else this.finishTrials();
  }

  chooseRouteNode(row, column) {
    if (this.completed || this.trialIndex >= this.trialCount) return;
    const previous = this.routePath[this.routePath.length - 1];
    if (this.routeBlockedCells.has(row + "," + column)) {
      this.tracker.log("ASSESSMENT_ROUTE_STEP", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, row, column, accepted: false, reason: "blocked_cell" });
      const hint = typeof document !== "undefined" ? document.getElementById("pg-hint") : null;
      if (hint) hint.textContent = "این خانه دیوار است؛ یک خانه باز و مجاور مسیر را انتخاب کن.";
      return;
    }
    if (this.routePath.length === 0) {
      if (row !== this.routeStart[0] || column !== this.routeStart[1]) {
        this.tracker.log("ASSESSMENT_ROUTE_STEP", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, row, column, accepted: false, reason: "start_required" });
        const hint = typeof document !== "undefined" ? document.getElementById("pg-hint") : null;
        if (hint) hint.textContent = "مسیر را از خانه آبیِ شروع آغاز کن.";
        return;
      }
      this.routePath.push([row, column]);
    } else if (previous[0] === row && previous[1] === column) return;
    else if (this.routePath.length > 1 && this.routePath[this.routePath.length - 2][0] === row && this.routePath[this.routePath.length - 2][1] === column) {
      this.routePath.pop();
      this.refreshRouteBoard();
      this.tracker.log("ASSESSMENT_ROUTE_STEP", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, row, column, accepted: true, action: "backtrack", pathLength: this.routePath.length });
      return;
    } else if (Math.abs(previous[0] - row) + Math.abs(previous[1] - column) === 1) this.routePath.push([row, column]);
    else {
      this.tracker.log("ASSESSMENT_ROUTE_STEP", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, row, column, accepted: false, reason: "non_adjacent_step" });
      const hint = typeof document !== "undefined" ? document.getElementById("pg-hint") : null;
      if (hint) hint.textContent = "فقط خانه‌ای را انتخاب کن که از نظر افقی یا عمودی کنار خانه فعلی باشد.";
      return;
    }
    this.refreshRouteBoard();
    this.tracker.log("ASSESSMENT_ROUTE_STEP", { roomId: this.roomId, taskType: this.getTaskType(), taskVersion: this.taskVersion, trialIndex: this.trialIndex + 1, row, column, accepted: true, pathLength: this.routePath.length });
    if (row === this.routeGoal[0] && column === this.routeGoal[1]) {
      const routeLength = this.routePath.length - 1;
      const response = { trialIndex: this.trialIndex + 1, selectedOption: routeLength, expectedOption: null, correct: true,
        responseType: "spatial_path_completion", mazeId: this.routeLayoutId, pathValid: true, path: this.routePath.map(([pathRow, pathColumn]) => [pathRow, pathColumn]),
        routeLength, optimalRouteLength: this.routeOptimalLength, detourCount: Math.max(0, routeLength - this.routeOptimalLength),
        responseLatencyMs: Math.max(0, Math.round(performance.now() - this.routeStartedAt)) };
      this.responses.push(response);
      this.tracker.log("ASSESSMENT_RESPONSE", { roomId: this.roomId, investigationArea: this.spec.investigationArea, taskType: this.getTaskType(), taskVersion: this.taskVersion, ...response });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial(); else this.finishTrials();
    }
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
    if (this.completed || this.trialIndex >= this.trialCount) return;
    const now = performance.now();
    if (this.roomNumber === 1) {
      this.refreshRadarTargetStation();
    }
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
      this.documentVisibilityAtPresentation = typeof document !== "undefined" ? document.visibilityState || "unknown" : "unknown";
      this.tracker.log("ASSESSMENT_STIMULUS_PRESENTED", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "RESPONSE_LATENCY", taskVersion: this.taskVersion, stimulusDelayMs: this.stimulusDelayMs, foreperiodMs: this.responseLatencyTrial.foreperiodMs, responseLatencyTrialType: this.responseLatencyTrial.trialType, stimulusOnsetLatenessMs: this.stimulusOnsetLatenessMs,
       documentVisibilityAtPresentation: this.documentVisibilityAtPresentation,
       deviceTimingCalibration: "not_calibrated",
       catchWindow: this.noGo });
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
          flashPulseDurationMs: 120,
          flashIntervalMs: 300,
          stimulusAvailable: Boolean(this.distractorCue),
          documentVisibility: typeof document !== "undefined" ? document.visibilityState || "unknown" : "unknown"
        });
        if (this.secondaryPhase === 1) {
          const hint = document.getElementById("pg-hint");
          if (hint) hint.textContent = "حالا تعداد چشمک‌های نشانه کناری را انتخاب کن: یک، دو یا سه.";
        }
      }
    }
    if (this.noGo && !this.noGoRecorded && (this.roomNumber !== 14 || this.noGoDeadline > 0) && now >= this.noGoDeadline) {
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
    if (this.roomNumber === 1 && !this.noGo && this.responseDeadline > 0 && now >= this.responseDeadline) {
      this.recordMissedGoResponse();
      return;
    }
    if (this.roomNumber === 9 && !this.noGo && this.responseDeadline > 0 && now >= this.responseDeadline) {
      this.tracker.log("ASSESSMENT_NO_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "SUSTAINED_ATTENTION", taskVersion: this.taskVersion, stimulusClass: "target", responseType: "omitted_target_response", correct: false, responseLatencyMs: null });
      this.responses.push({ trialIndex: this.trialIndex + 1, selectedOption: null, expectedOption: this.expectedOption, correct: false, responseType: "omitted_target_response", stimulusClass: "target", responseLatencyMs: null });
      this.trialIndex += 1;
      if (this.trialIndex < this.trialCount) this.beginTrial();
      else this.finishTrials();
      return;
    }
    if (this.roomNumber === 15 && !this.noGo && this.responseDeadline > 0 && now >= this.responseDeadline) {
      this.tracker.log("ASSESSMENT_NO_RESPONSE", { roomId: this.roomId, trialIndex: this.trialIndex + 1, taskType: "RESPONSE_INHIBITION", taskVersion: this.taskVersion, responseInhibitionTrialType: "go", responseType: "omitted_go_response", correct: false, responseLatencyMs: null });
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
