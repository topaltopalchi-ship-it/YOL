// Original, optional self-report check-ins for YOL. These are not validated diagnostic instruments.
export const CHECKIN_SCALE = [
  { value: 0, label: "هرگز" },
  { value: 1, label: "به‌ندرت" },
  { value: 2, label: "گاهی" },
  { value: 3, label: "اغلب" },
  { value: 4, label: "تقریباً همیشه" }
];

export const ROOM_CHECKINS = {
  1: {
    title: "توجه و شروع کار",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r1_attention", domain: "attention", text: "حفظ توجه روی کاری که شروع کرده‌ام برایم دشوار بوده است." },
      { id: "r1_distraction", domain: "attention", text: "صداها، حرکت‌ها یا فکرهای دیگر باعث شده‌اند رشتهٔ کارم را گم کنم." },
      { id: "r1_impulse", domain: "impulsivity", text: "پیش از آنکه پیامد کاری را بسنجَم، دست به انجام آن زده‌ام." },
      { id: "r1_completion", domain: "daily_functioning", text: "تمام کردن کاری که شروع کرده‌ام برایم دشوار بوده است." },
      { id: "r1_stress", domain: "stress", text: "وقتی کاری سخت می‌شود، تنش یا فشار درونی زیادی احساس می‌کنم." }
    ]
  },
  2: {
    title: "تصمیم‌گیری و عدم‌قطعیت",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r2_decision", domain: "decision_making", text: "انتخاب میان چند گزینه برایم بیش از حد معمول زمان برده است." },
      { id: "r2_uncertainty", domain: "uncertainty", text: "وقتی از نتیجه مطمئن نیستم، کنار آمدن با این ابهام برایم دشوار است." },
      { id: "r2_recheck", domain: "repetitive_checking", text: "برای اطمینان خاطر، موضوعی را که بررسی کرده‌ام دوباره بررسی می‌کنم." },
      { id: "r2_worry", domain: "anxiety", text: "نگرانی‌هایم تمرکز روی کارهای روزمره را مختل کرده‌اند." },
      { id: "r2_switch", domain: "cognitive_flexibility", text: "وقتی راهی جواب نمی‌دهد، تغییر دادن روش برایم دشوار است." }
    ]
  },
  3: {
    title: "انتظار، فشار و بازیابی",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r3_wait", domain: "stress", text: "منتظر ماندن برای روشن شدن نتیجه، مرا بی‌قرار کرده است." },
      { id: "r3_frustration", domain: "emotion_regulation", text: "پس از اشتباه یا ناکامی، آرام شدن برایم دشوار بوده است." },
      { id: "r3_reassurance", domain: "reassurance", text: "برای کم شدن نگرانی، بارها از دیگران اطمینان‌خواهی کرده‌ام." },
      { id: "r3_body", domain: "stress", text: "هنگام فشار روانی، نشانه‌هایی مانند تپش قلب، گرفتگی یا بی‌قراری بدنی داشته‌ام." },
      { id: "r3_recovery", domain: "recovery", text: "بعد از یک موقعیت پراسترس، برگشتن به حالت معمول برایم زمان‌بر بوده است." }
    ]
  },
  4: {
    title: "توجه، حافظه و تکرار",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r4_memory", domain: "attention", text: "کارها یا قرارهایی را که قصد انجامشان را داشتم فراموش کرده‌ام." },
      { id: "r4_detail", domain: "attention", text: "از روی عجله، جزئیات مهم دستورها یا کارها را از دست داده‌ام." },
      { id: "r4_repeat", domain: "repetitive_checking", text: "احساس کرده‌ام باید کاری را دوباره انجام دهم، حتی وقتی بار اول درست انجام شده بود." },
      { id: "r4_intrusive", domain: "intrusive_thoughts", text: "فکرهای ناخواسته‌ای سراغم آمده‌اند که کنار گذاشتنشان دشوار بوده است." },
      { id: "r4_impact", domain: "daily_functioning", text: "مشکل تمرکز یا تکرار کارها در مسئولیت‌های روزمره‌ام اختلال ایجاد کرده است." }
    ]
  },
  5: {
    title: "ترس، برداشت و اجتناب",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r5_fear", domain: "fear", text: "در موقعیتی مشخص، ترسی شدیدتر از خطری که واقعاً وجود داشت احساس کرده‌ام." },
      { id: "r5_avoidance", domain: "avoidance", text: "برای دوری از یک موقعیت یا محرک ترس‌آور، برنامه‌هایم را تغییر داده‌ام." },
      { id: "r5_threat", domain: "threat_sensitivity", text: "در موقعیت‌های مبهم، احتمال خطر را زیاد ارزیابی کرده‌ام." },
      { id: "r5_reality_check", domain: "uncertainty", text: "وقتی برداشت من از یک موقعیت با نظر دیگران متفاوت بوده، توانسته‌ام احتمال اشتباه خودم را هم بررسی کنم." },
      { id: "r5_impact", domain: "daily_functioning", text: "ترس یا اجتناب باعث شده از کاری مهم یا فعالیتی معمول صرف‌نظر کنم." }
    ]
  },
  6: {
    title: "خواب، انرژی و تغییرات خلق",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r6_sleep", domain: "sleep", text: "خوابم نسبت به حالت معمول به‌طور محسوس تغییر کرده است." },
      { id: "r6_energy", domain: "energy", text: "سطح انرژی‌ام نسبت به حالت معمول تغییر چشمگیری داشته است." },
      { id: "r6_mood", domain: "mood", text: "خلق یا تحریک‌پذیری‌ام تغییرهایی داشته که برایم غیرمعمول بوده است." },
      { id: "r6_activity", domain: "activity", text: "دوره‌هایی داشته‌ام که فعالیت یا سرعت فکرهایم به‌طور محسوسی بیشتر یا کمتر از معمول بوده است." },
      { id: "r6_impact", domain: "daily_functioning", text: "تغییرات خواب، انرژی یا خلق روی روابط یا کارهای روزانه‌ام اثر گذاشته‌اند." }
    ]
  },
  7: {
    title: "روابط، اعتماد و تجربه‌های دشوار",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r7_trust", domain: "social_functioning", text: "اعتماد کردن به دیگران در موقعیت‌های معمول برایم دشوار بوده است." },
      { id: "r7_isolation", domain: "social_functioning", text: "به دلیل فشار روانی یا نگرانی، از ارتباط با دیگران فاصله گرفته‌ام." },
      { id: "r7_interpretation", domain: "interpretation", text: "گاهی دربارهٔ منظور یا نیت دیگران مطمئن نبوده‌ام و این موضوع ناراحتم کرده است." },
      { id: "r7_support", domain: "support", text: "وقتی به کمک نیاز داشته‌ام، درخواست کمک برایم دشوار بوده است." },
      { id: "r7_impact", domain: "daily_functioning", text: "نگرانی‌های بین‌فردی در روابط یا مسئولیت‌هایم مشکل ایجاد کرده‌اند." }
    ]
  },
  8: {
    title: "تجربه‌های شخصی و اثر بر زندگی",
    timeframe: "در دو هفتهٔ گذشته",
    questions: [
      { id: "r8_unusual", domain: "unusual_experiences", text: "تجربه‌ای داشته‌ام که برایم گیج‌کننده بوده یا توضیح دادنش دشوار بوده است." },
      { id: "r8_distress", domain: "distress", text: "تجربه‌ها یا فکرهای دشوار، ناراحتی قابل‌توجهی برایم ایجاد کرده‌اند." },
      { id: "r8_daily", domain: "daily_functioning", text: "حالت روانی‌ام انجام کارهای معمول روزانه را دشوار کرده است." },
      { id: "r8_duration", domain: "duration", text: "این دشواری‌ها در بیش از یک موقعیت یا در چند روز مختلف رخ داده‌اند." },
      { id: "r8_help", domain: "help_seeking", text: "در صورت ادامه یافتن این دشواری‌ها، مایل هستم با متخصص واجد صلاحیت صحبت کنم." }
    ]
  }
};

export function getRoomCheckIn(roomNumber) {
  return ROOM_CHECKINS[Number(roomNumber)] || null;
}
