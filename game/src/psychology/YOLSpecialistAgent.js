const ROOM_BLUEPRINTS = [
  ["ROOM_01","چراغ تصمیم","مهار پاسخ و انتخاب هدف","زمان‌بندی محرک و دکمه‌ها را دقیق ثبت کن؛ نوبت‌های منع پاسخ را واضح و متوازن نگه دار؛ هدف‌های لمسی را در موبایل در دسترس قرار بده."],
  ["ROOM_02","جست‌وجوی دیداری","یافتن هدف میان محرک‌ها","تراکم حواس‌پرت‌کن‌ها را مرحله‌ای افزایش بده؛ اندازه و کنتراست هدف را ثابت و قابل‌دیدن نگه دار."],
  ["ROOM_03","حافظه کاری","یادآوری و بازسازی دنباله","طول دنباله را تدریجی افزایش بده؛ خطای جایگاه و خطای فراموشی را جداگانه ثبت کن."],
  ["ROOM_04","برنامه‌ریزی فضایی","انتخاب مسیر و گام‌های رسیدن","مسیر کوتاه و مسیر جایگزین را قابل‌مقایسه کن؛ تعداد گام اضافه و برخورد با مانع را جدا ثبت کن."],
  ["ROOM_05","بازبینی اطلاعات","بررسی شواهد پیش از تصمیم","اطلاعات لازم برای پاسخ را کامل و یکسان ارائه کن؛ بازبینی مفید را از تکرار بی‌هدف جدا کن."],
  ["ROOM_06","موقعیت‌های مبهم","بررسی سرنخ و تحمل ابهام","گزینه «اطلاعات کافی نیست» را معتبر نگه دار؛ از امتیازدهی قطعی به موقعیت‌های چندبرداشتی پرهیز کن."],
  ["ROOM_07","تفسیر نشانه اجتماعی","نوع برداشت و درخواست شفاف‌سازی","سناریوها را از نظر فرهنگی بازبینی کن؛ درخواست توضیح و برداشت خنثی را پاسخ‌های معتبر بدان، نه خطا."],
  ["ROOM_08","خوداظهاری وضعیت","گزارش شخصی وضعیت و تجربه","پاسخ‌ها را محرمانه و بدون برچسب نگه دار؛ سؤال‌ها و بازه زمانی را کوتاه و روشن بنویس."],
  ["ROOM_09","توجه پایدار","تشخیص هدف و نادیده‌گرفتن غیرهدف","نسبت هدف به غیرهدف و فاصله محرک‌ها را متوازن کن؛ حذف پاسخ و هشدار کاذب را جداگانه نشان بده."],
  ["ROOM_10","ثبات تصمیم","مقایسه انتخاب در موارد تکراری","موارد تکراری را با فاصله مناسب نمایش بده؛ تغییر متن یا ظاهر ناخواسته را کنترل کن."],
  ["ROOM_11","حواس‌پرت‌کن","اثر محرک‌های همسو و ناهمسو","شرایط همسو، ناهمسو و خنثی را از نظر تعداد و دشواری متوازن کن؛ تفاوت زمان و دقت را هم‌زمان بررسی کن."],
  ["ROOM_12","اطلاعات و اطمینان","هماهنگی اطمینان با کیفیت اطلاعات","مقیاس اطمینان را ثابت نگه دار؛ اطمینان بالا با پاسخ نادرست را جدا از اطمینان پایین بررسی کن."],
  ["ROOM_13","تغییر قاعده","تطبیق پاسخ پس از تغییر قانون","تغییر قانون را واضح اما بدون افشای پاسخ علامت‌گذاری کن؛ خطای ادامه قانون قبلی را مستقل ثبت کن."],
  ["ROOM_14","زمان واکنش","سرعت و پایداری پاسخ","تأخیر دستگاه و لمس را جدا از زمان تصمیم در نظر بگیر؛ پاسخ‌های پیش‌دستانه و داده‌های نامعتبر را حذف یا علامت‌گذاری کن."],
  ["ROOM_15","مهار پاسخ","پاسخ به هدف و خودداری در نوبت منع","تعداد Go و No-Go را متوازن کن؛ پاسخ ازدست‌رفته به هدف را با خودداری درست در No-Go یکی نکن."],
  ["ROOM_16","ترجیح مسیر","انتخاب در سناریوهای فرضی","گزینه‌ها را از نظر جذابیت و پیامد هم‌تراز کن؛ ترجیح انتخابی را ویژگی شخصیتی یا تشخیص تلقی نکن."],
  ["ROOM_17","انتخاب با تأخیر","مقایسه پاداش فوری و دیرهنگام","مقدار و زمان پاداش را شفاف کن؛ سناریوها را متنوع و ترتیب نمایش را متوازن نگه دار."],
  ["ROOM_18","توجه تقسیم‌شده","عملکرد تکلیف اصلی و فرعی هم‌زمان","پیش از تفسیر افت عملکرد، صحت نمایش محرک فرعی را تأیید کن؛ وضعیت تک‌وظیفه‌ای و دوگانه را هم‌تراز نگه دار."],
  ["ROOM_19","تغییر قاعده","هزینه تغییر و تداوم قانون قبلی","تعداد تکرار و تغییر را متوازن کن؛ خطای قاعده قبلی را از خطای عمومی پاسخ جدا نگه دار."],
  ["ROOM_20","یکپارچگی عملکرد","مقایسه الگوهای مشترک در چند تکلیف","موارد لنگر را واقعاً هم‌ارز نگه دار؛ اختلاف خانواده‌های تکلیف را به یک نمره کلی تقلیل نده."]
];

const ROOM_METHOD_AUDITS = {
  ROOM_01: { gameplay: "بازی رنگ‌یابی هدف با نوبت‌های Go/No-Go؛ ۱۲ کوشش و فقط ۳ نوبت منع", target: "انتخاب هدف و مهار پاسخ", fit: "متوسط رو به ضعیف", result: "خطای پاسخ ناخواسته و پاسخ به هدف قابل شمارش است؛ برای غربال مقدماتی، نه نتیجه پایدار", limits: "سه نوبت No-Go برای برآورد مهار پاسخ بسیار کم است؛ خطای لمس و فهم دستور نیز اثر دارد.", action: "تعداد کوشش و نوبت‌های No-Go را افزایش بده و پس از آموزش، آزمون را دوباره اجرا کن." },
  ROOM_02: { gameplay: "جست‌وجوی حلقه میان ۱۲ شکل؛ ۱۰ کوشش", target: "توجه انتخابی و جست‌وجوی دیداری", fit: "متوسط", result: "درستی انتخاب هدف و زمان پاسخ قابل ثبت است.", limits: "۱۰ کوشش برای نتیجه پایدار کم است؛ اندازه هدف، شلوغی صفحه و سرعت لمس بر نتیجه اثر می‌گذارند.", action: "تعداد کوشش‌ها و تنوع جایگاه هدف را بیشتر و دشواری را مرحله‌ای کن." },
  ROOM_03: { gameplay: "مشاهده دنباله رنگ‌ها و بازسازی آن؛ ۴ کوشش", target: "حافظه کاری دیداری و ترتیب", fit: "ضعیف تا متوسط", result: "خطای رنگ و جایگاه در همان تکلیف قابل ثبت است.", limits: "چهار دنباله برای برآورد ظرفیت حافظه کافی نیست؛ طول و دشواری دنباله باید دقیقاً گزارش شود.", action: "تعداد دنباله‌ها و طول‌های متفاوت را افزایش بده و خطای جایگاه را از خطای رنگ جدا کن." },
  ROOM_04: { gameplay: "حل مسیر شبکه‌ای ۵×۵ با لمس خانه‌های مجاور؛ ۶ کوشش", target: "برنامه‌ریزی فضایی و کارایی مسیر", fit: "متوسط", result: "گام‌های اضافه، برگشت، خطای حرکت و تکمیل مسیر قابل سنجش‌اند.", limits: "شش مسیر کم است و آشنایی با کنترل لمسی ممکن است با برنامه‌ریزی اشتباه شود.", action: "تمرین کنترل جداگانه، چند مسیر با دشواری هم‌تراز و ثبت زمان/گام اضافه را حفظ کن." },
  ROOM_05: { gameplay: "حل مسئله با سه کارت اطلاعات مکمل و امکان بازبینی؛ ۶ موقعیت", target: "ادغام شواهد، دقت تصمیم و راهبرد بازبینی", fit: "متوسط", result: "درستی پاسخ، کارت‌های دیده‌شده و دفعات بازبینی ثبت می‌شود.", limits: "بازبینی زیاد به‌تنهایی نشانه وسواس یا اضطراب نیست؛ ممکن است ناشی از ابهام یا طراحی کارت باشد.", action: "کامل‌بودن اطلاعات و وضوح کارت‌ها را کنترل کن و بازبینی مفید را از تکرار بی‌هدف جدا نگه دار." },
  ROOM_06: { gameplay: "بررسی سه سرنخ در موقعیت مبهم و انتخاب برداشت یا «نامشخص»؛ ۶ موقعیت", target: "نحوه مواجهه با ابهام و تشخیص ناکافی‌بودن شواهد", fit: "ضعیف تا متوسط", result: "نوع برداشت و پذیرش نامشخص‌بودن ثبت می‌شود؛ نمره درست/غلط ندارد.", limits: "سناریوها وابسته به فرهنگ و تجربه‌اند؛ شش موقعیت برای صفت پایدار کافی نیست.", action: "سناریوهای متنوع و بازبینی‌شده با متخصص اضافه کن و نتایج را فقط توصیفی گزارش بده." },
  ROOM_07: { gameplay: "سناریوهای اجتماعی با انتخاب درخواست توضیح، برداشت خنثی یا حدس نیت؛ ۶ موقعیت", target: "سبک پاسخ به ابهام اجتماعی", fit: "ضعیف", result: "فراوانی سه رویکرد انتخابی قابل گزارش است؛ پاسخ درست/غلط ندارد.", limits: "این بازی توانایی اجتماعی، همدلی یا اختلال را نمی‌سنجد؛ تفسیر فرهنگی و متن سناریو اثر زیادی دارد.", action: "آن را فقط خودکاوی توصیفی نگه دار؛ برای سنجش معتبر به سناریوهای استاندارد و اعتبارسنجی نیاز است." },
  ROOM_08: { gameplay: "سه پرسش خوداظهاری درباره خستگی، فشار روانی و کیفیت خواب؛ بازی عملکردی نیست", target: "زمینه ذهنی گزارش‌شده توسط فرد", fit: "مناسب برای ثبت زمینه، نامناسب برای سنجش شناختی", result: "سه پاسخ رتبه‌ای خوداظهاری ثبت می‌شود.", limits: "اندازه‌گیری عینی، تشخیص یا سنجش شخصیت نیست و به صداقت/درک سؤال وابسته است.", action: "به‌عنوان اطلاعات زمینه‌ای و اختیاری نگه دار؛ از امتیاز کل شناختی حذف کن." },
  ROOM_09: { gameplay: "جریان ۳۲ نوبتی هدف/غیرهدف با پاسخ و خودداری", target: "توجه پایدار، حذف پاسخ و هشدار کاذب", fit: "متوسط", result: "کشف هدف، حذف هدف، هشدار کاذب و زمان پاسخ ثبت می‌شود.", limits: "۳۲ نوبت برای سنجش طولانی‌مدت کوتاه است؛ نسبت بالای اهداف می‌تواند راهبرد پاسخ را تغییر دهد.", action: "مدت و تعداد نوبت‌ها را افزایش بده و توازن محرک‌ها را در چند نسخه آزمایش کن." },
  ROOM_10: { gameplay: "۱۲ انتخاب از کارت‌های تکرارشونده", target: "ثبات پاسخ در مواجهه دوباره با محرک مشابه", fit: "متوسط", result: "توافق انتخاب در جفت‌های تکراری قابل محاسبه است.", limits: "توافق کم ممکن است از تغییر فهم، خستگی یا تفاوت فرم ناشی شود؛ تکرارها کم‌اند.", action: "فاصله تکرارها، هم‌ارزی فرم‌ها و تعداد جفت‌های کامل را کنترل کن." },
  ROOM_11: { gameplay: "آزمون پیکان مرکزی با محرک‌های کناری همسو، ناهمسو و خنثی؛ ۱۸ کوشش", target: "کنترل تداخل و توجه انتخابی", fit: "متوسط", result: "تفاوت دقت و زمان پاسخ میان شرایط قابل محاسبه است.", limits: "تعداد کم هر شرط و تفاوت جهت/جایگاه می‌تواند نتیجه را منحرف کند.", action: "توازن شرایط و جهت‌ها را آزمون کن و تعداد کوشش هر شرط را افزایش بده." },
  ROOM_12: { gameplay: "پاسخ به سناریوهای اطلاعات روشن، محدود و ناکافی همراه با رتبه اطمینان؛ ۱۸ کوشش", target: "تصمیم‌گیری بر پایه کیفیت اطلاعات و کالیبراسیون اطمینان", fit: "متوسط", result: "دقت و اطمینان در سه سطح کیفیت اطلاعات قابل مقایسه است.", limits: "سناریوهای محدود و پاسخ‌های کم در هر سطح، برآورد کالیبراسیون را ناپایدار می‌کند.", action: "تعداد سناریوهای هم‌ارز در هر سطح را افزایش بده و اطمینان را بعد از پاسخ ثبت کن." },
  ROOM_13: { gameplay: "یادگیری نگاشت هدف و یک بار تغییر قاعده پس از ۹ کوشش؛ مجموع ۱۸", target: "یادگیری قاعده و خطای تداوم قاعده قبلی", fit: "متوسط رو به ضعیف", result: "دقت پیش/پس از تغییر و پاسخ‌های ادامه‌دهنده قاعده قبلی ثبت می‌شود.", limits: "یک تغییر قاعده اثر یادگیری، غافلگیری و دشواری را از انعطاف‌پذیری جدا نمی‌کند.", action: "چند تغییر قاعده با ترتیب متوازن و بازه تمرین اضافه کن." },
  ROOM_14: { gameplay: "۲۴ کوشش زمان واکنش با محرک ساده، انتخابی و نوبت‌های بدون محرک", target: "سرعت و پایداری پاسخ", fit: "متوسط مشروط به کنترل فنی", result: "میانه زمان، پاسخ پیش‌دستانه، حذف پاسخ و خطای نوبت بدون محرک ثبت می‌شود.", limits: "تأخیر نمایشگر، سیستم‌عامل و لمس موبایل زمان را مخدوش می‌کند؛ کالیبراسیون دستگاه ضروری است.", action: "زمان‌سنجی را روی دستگاه‌های هدف کالیبره و فقط پاسخ‌های واجد کیفیت را تحلیل کن." },
  ROOM_15: { gameplay: "۳۰ کوشش Go/No-Go با چراغ هدف و منع پاسخ", target: "مهار پاسخ و تشخیص هدف", fit: "متوسط رو به خوب برای تکلیف مقدماتی", result: "نرخ پاسخ به هدف، حذف هدف و خطای No-Go قابل محاسبه است.", limits: "یک جلسه کوتاه و نسبت محرک‌ها برای نتیجه فردی پایدار کافی نیست.", action: "توازن Go/No-Go، تمرین، زمان‌بندی و تکرار جلسه را بررسی کن." },
  ROOM_16: { gameplay: "۱۲ انتخاب ترجیحی میان مسیرهای کوتاه، متوسط و طولانی در سناریوهای فرضی", target: "ترجیح انتخاب در موقعیت فرضی", fit: "ضعیف برای استنباط ویژگی شخصیتی", result: "توزیع انتخاب و اثر جابه‌جایی جایگاه گزینه‌ها قابل گزارش است.", limits: "انتخاب فرضی معادل رفتار واقعی، اجتناب یا شخصیت نیست.", action: "نتیجه را فقط ترجیح سناریویی بنام و از برچسب شخصیتی خودداری کن." },
  ROOM_17: { gameplay: "۱۲ انتخاب فرضی میان پاداش فوری و پاداش دیرتر", target: "ترجیح پاداش فوری در سناریوی فرضی", fit: "ضعیف تا متوسط", result: "فراوانی انتخاب‌ها و حساسیت به مقدار/تأخیر قابل توصیف است.", limits: "بدون پاداش واقعی، انتخاب فرضی معادل رفتار مالی یا خودکنترلی واقعی نیست.", action: "مقادیر و زمان‌ها را متوازن کن و نتیجه را صرفاً ترجیح فرضی گزارش بده." },
  ROOM_18: { gameplay: "۱۸ کوشش در وضعیت تک‌وظیفه‌ای و دوگانه؛ پاسخ رنگ مرکزی و شمارش چشمک‌ها", target: "توجه تقسیم‌شده و هزینه تکلیف دوگانه", fit: "متوسط مشروط به صحت نمایش", result: "افت دقت تکلیف اصلی/فرعی و صحت شمارش چشمک‌ها قابل مقایسه است.", limits: "خطای نمایش چشمک یا شمارش، نتیجه را بی‌اعتبار می‌کند؛ تعداد کوشش‌ها کم است.", action: "صحت نمایش هر چشمک و توازن تعدادها را روی موبایل واقعی تأیید و ثبت کن." },
  ROOM_19: { gameplay: "۱۸ کوشش در ۶ بلوک سه‌تایی با تکرار و تغییر دو قاعده", target: "هزینه تغییر قاعده و تداوم پاسخ قبلی", fit: "متوسط", result: "تفاوت دقت/زمان در تکرار و تغییر و خطای قاعده قبلی قابل محاسبه است.", limits: "بلوک‌های سه‌تایی کوتاه‌اند و فقط دو قاعده/نمونه محدود دارند.", action: "تعداد بلوک‌ها و کوشش‌های هر شرط را افزایش بده و ترتیب قاعده‌ها را متوازن کن." },
  ROOM_20: { gameplay: "۱۸ کوشش از سه خانواده تکلیف لنگر: توجه، نگاشت معکوس و حواس‌پرت‌کن", target: "مقایسه سازگاری عملکرد بین چند خانواده تکلیف", fit: "ضعیف تا متوسط", result: "دقت/زمان هر خانواده و توافق محرک‌های تکراری قابل گزارش است.", limits: "سه خانواده کوچک برای نمره کلی شناختی کافی نیستند؛ تفاوت دشواری خانواده‌ها ممکن است عامل مخدوش‌کننده باشد.", action: "هم‌ارزی دشواری، تعداد جفت‌های تکراری و توازن هر خانواده را پیش از ساخت شاخص کلی تأیید کن." }
};

const pct = value => Number.isFinite(value) ? Math.round(value * 1000) / 10 : null;
const metricText = (value, suffix = "") => Number.isFinite(value) ? `${value}${suffix}` : null;

export class YOLSpecialistAgent {
  static analyze(report = {}) {
    const rooms = report.specialistReportFa?.assessmentRooms || report.assessmentRoomSummary || report.roomDetails || {};
    const quality = report.specialistReportFa?.dataQuality || report.dataQuality || {};
    const summary = report.specialistReportFa?.crossRoomSummary || {};
    const reviews = ROOM_BLUEPRINTS.map(([roomId, title, focus, designAdvice]) => {
      const room = rooms[roomId] || {};
      const signals = room.behavioralSignals || {};
      const evidence = [];
      const observations = [];
      const actions = [designAdvice];
      const count = Number(room.startedTrialCount ?? room.trialOutcomes ?? signals.trialOutcomeCount ?? 0);
      const scored = Number(room.correctResponses ?? 0) + Number(room.incorrectResponses ?? 0);
      const accuracy = scored >= 5 ? (Number(room.correctResponses || 0) / scored) : null;
      const omissions = Number(signals.omissionCount ?? room.sustainedAttentionSummary?.targetOmissionCount ?? room.responseInhibitionSummary?.goOmissionCount ?? 0);
      const premature = Number(room.prematureResponseCount ?? signals.prematureResponseCount ?? 0);
      const latency = Number(signals.medianResponseLatencyMs ?? room.responseLatencySummary?.simple?.medianMs ?? room.responseInhibitionSummary?.goResponseLatencyMedianMs);
      if (room.completionStatus === "not_observed" || (!room.completionStatus && !count && !room.trialOutcomes)) {
        observations.push("برای این اتاق هنوز داده‌ای ثبت نشده است؛ تحلیل عملکرد ممکن نیست.");
        actions.push("ابتدا اجرای فنی اتاق و ثبت رویدادهای شروع، پاسخ و پایان را آزمایش کن.");
      } else if (room.completionStatus === "incomplete") {
        observations.push("داده‌ها ناقص‌اند؛ نتیجه‌گیری درباره عملکرد این اتاق زود است.");
        actions.push("علت خروج زودهنگام یا قطع ثبت رویداد را پیدا کن و آزمون را با داده کامل تکرار کن.");
      } else {
        observations.push(`وضعیت اجرا: ${room.completionStatus === "completed" ? "تکمیل‌شده" : "داده ثبت‌شده"}؛ ${count || room.trialOutcomes || "تعداد نامشخص"} کوشش ثبت شده است.`);
      }
      if (accuracy !== null) {
        evidence.push(`دقت توصیفی ${pct(accuracy)}٪ از ${scored} پاسخ امتیازدار`);
        if (accuracy < 0.65) {
          observations.push("در این نمونه، خطاها نسبتاً زیادند؛ علت می‌تواند دشواری، ابهام دستور یا مشکل رابط باشد.");
          actions.push("نسخه ساده‌تر با آموزش کوتاه و بازخورد فوری اضافه کن؛ سپس سختی را مرحله‌ای بالا ببر.");
        } else if (accuracy > 0.95 && scored >= 10) {
          observations.push("دقت این جلسه بسیار بالا بوده است؛ هنوز برای نتیجه‌گیری درباره تسلط پایدار کافی نیست.");
          actions.push("در صورت تکرار همین الگو در چند جلسه، یک سطح دشواری بالاتر را آزمایش کن.");
        }
      }
      if (omissions > 0) {
        evidence.push(`${omissions} مورد حذف پاسخ`);
        observations.push("موارد بدون پاسخ وجود دارد؛ باید از پاسخ اشتباه و خودداری درست تفکیک شوند.");
        actions.push("نمایش محرک، زمان مجاز، اندازه هدف و عملکرد لمس/ماوس را بازبینی کن.");
      }
      if (premature > 0) {
        evidence.push(`${premature} پاسخ پیش‌دستانه`);
        observations.push("پاسخ پیش از زمان مجاز ثبت شده است.");
        actions.push("نشانه شروع پاسخ را واضح‌تر کن و فاصله زمانی پیش از محرک را قابل‌پیش‌بینیِ بیش‌ازحد نکن.");
      }
      if (Number.isFinite(latency)) evidence.push(`میانه زمان پاسخ ${latency} میلی‌ثانیه`);

      if (roomId === "ROOM_01" || roomId === "ROOM_15") {
        const inhibition = roomId === "ROOM_01"
          ? (room.responseSelectionSummary || room.responseInhibitionSummary || {})
          : (room.responseInhibitionSummary || {});
        if (Number.isFinite(inhibition.noGoCommissionRate)) {
          evidence.push(`خطای پاسخ در No-Go: ${pct(inhibition.noGoCommissionRate)}٪`);
          if (inhibition.noGoCommissionRate > 0.25) observations.push("در این تکلیف، پاسخ ناخواسته در نوبت‌های منع نسبتاً پرتکرار بوده است.");
        }
        if (Number.isFinite(inhibition.goHitRate)) evidence.push(`پاسخ درست به Go: ${pct(inhibition.goHitRate)}٪`);
      }
      if (roomId === "ROOM_04" && room.spatialPlanningSummary) {
        const s = room.spatialPlanningSummary;
        if (Number.isFinite(s.routeEfficiencyPercent)) evidence.push(`کارایی مسیر ${s.routeEfficiencyPercent}٪`);
        if (Number(s.meanDetourCount) > 1) observations.push("میانگین گام‌های اضافه قابل بررسی است؛ مسیر یا نشانه مقصد ممکن است مبهم باشد.");
      }
      if (roomId === "ROOM_05" && room.repeatedCheckingSummary) {
        evidence.push(`${room.repeatedCheckingSummary.totalReviewActions ?? 0} بازبینی اطلاعات`);
        if (Number(room.repeatedCheckingSummary.meanReviewActionsPerTrial) > 3) observations.push("بازبینی‌های متعدد دیده می‌شود؛ بررسی کن آیا اطلاعات لازم به‌راحتی پیدا می‌شوند.");
      }
      if (roomId === "ROOM_07") observations.push("این اتاق درباره برداشت‌های اجتماعی است؛ انتخاب‌ها نباید درست/غلط یا نشانه اختلال تلقی شوند.");
      if (roomId === "ROOM_08") observations.push("این اتاق خوداظهاری است؛ پاسخ آن بازتاب گزارش شخصی در همان لحظه است، نه سنجش عینی یا تشخیص.");
      if (roomId === "ROOM_09" && room.sustainedAttentionSummary) {
        const s = room.sustainedAttentionSummary;
        if (Number.isFinite(s.falseAlarmCount)) evidence.push(`هشدار کاذب ${s.falseAlarmCount}`);
        if (Number.isFinite(s.hitRate)) evidence.push(`کشف هدف ${pct(s.hitRate)}٪`);
      }
      if (roomId === "ROOM_10" && Number.isFinite(room.matchedPairAgreementRate)) evidence.push(`توافق موارد تکراری ${pct(room.matchedPairAgreementRate)}٪`);
      if (roomId === "ROOM_11" && room.flankerConditionSummary) {
        const a = room.flankerConditionSummary;
        if (Number.isFinite(a.congruent?.meanResponseLatencyMs) && Number.isFinite(a.incongruent?.meanResponseLatencyMs)) evidence.push(`اختلاف زمان همسو/ناهمسو ${a.incongruent.meanResponseLatencyMs - a.congruent.meanResponseLatencyMs} میلی‌ثانیه`);
      }
      if (roomId === "ROOM_12" && room.informationQualitySummary) observations.push("اطمینان باید در کنار دقت و کیفیت اطلاعات بررسی شود، نه به‌تنهایی.");
      if (roomId === "ROOM_13" && room.responsePatternSummary) evidence.push(`خطای ادامه قاعده قبلی ${room.responsePatternSummary.perseverativeErrorCount ?? "ثبت‌نشده"}`);
      if (roomId === "ROOM_14" && room.responseLatencySummary?.timingQuality) {
        evidence.push(`کیفیت زمان‌سنجی: ${room.responseLatencySummary.timingQuality}`);
        if (room.responseLatencySummary.timingQuality !== "within_provisional_100ms_threshold") observations.push("پیش از تحلیل زمان واکنش، کیفیت زمان‌سنجی و تأخیر دستگاه باید بررسی شود.");
      }
      if (roomId === "ROOM_16") observations.push("ترجیح مسیر در سناریوی فرضی را نباید به اجتناب واقعی یا ویژگی شخصیتی تعمیم داد.");
      if (roomId === "ROOM_17") observations.push("انتخاب پاداش فوری/با تأخیر فقط انتخاب در سناریوی طراحی‌شده را توصیف می‌کند.");
      if (roomId === "ROOM_18" && room.dividedAttentionSummary) {
        const s = room.dividedAttentionSummary;
        evidence.push(`سلامت نمایش محرک فرعی: ${s.flashPresentationIntegrityVerified ? "تأییدشده" : "تأییدنشده"}`);
        if (!s.flashPresentationIntegrityVerified) observations.push("پیش از تفسیر عملکرد دوگانه، صحت نمایش همه محرک‌های فرعی باید تأیید شود.");
        if (Number.isFinite(s.primaryAccuracyCost)) evidence.push(`هزینه دقت تکلیف اصلی ${pct(s.primaryAccuracyCost)} واحد درصد`);
      }
      if (roomId === "ROOM_19" && room.cognitiveFlexibilitySummary) {
        const s = room.cognitiveFlexibilitySummary;
        if (Number.isFinite(s.switchLatencyCostMs)) evidence.push(`هزینه زمانی تغییر قاعده ${s.switchLatencyCostMs} میلی‌ثانیه`);
        evidence.push(`خطای تداوم قاعده قبلی ${s.previousRulePerseverationCount ?? 0}`);
      }
      if (roomId === "ROOM_20" && room.integratedConsistencySummary) {
        const families = Object.values(room.integratedConsistencySummary.families || {});
        evidence.push(`${families.length} خانواده تکلیف در تحلیل یکپارچه`);
        if (families.length < 3) observations.push("داده همه خانواده‌های تکلیف برای مقایسه یکپارچه در دسترس نیست.");
      }

      if (scored < 5 && room.completionStatus === "completed") {
        observations.push("تعداد پاسخ‌های امتیازدار برای مقایسه عددی محدود است.");
        actions.push("برای تحلیل پایدارتر، نمونه‌های بیشتری جمع‌آوری کن و نتایج چند جلسه را مقایسه کن.");
      }
      const methodAudit = ROOM_METHOD_AUDITS[roomId];
      return {
        roomId, title, focus,
        methodAudit,
        status: room.completionStatus || (count ? "incomplete" : "not_observed"),
        evidence, observations: [...new Set(observations)], recommendations: [...new Set(actions)]
      };
    });

    const priorities = [];
    const missing = reviews.filter(item => item.status !== "completed");
    if (missing.length) priorities.push(`تکمیل داده‌های ${missing.length} اتاق ناقص یا ثبت‌نشده پیش از هر تحلیل کلی.`);
    const technical = reviews.filter(item => item.observations.some(x => /زمان‌سنجی|نمایش همه محرک‌های فرعی|مشکل رابط/.test(x)));
    if (technical.length) priorities.push(`بازبینی فنی ${technical.map(x => x.roomId).join("، ")}؛ خطای دستگاه را با عملکرد بازیکن اشتباه نگیریم.`);
    const lowAccuracy = reviews.filter(item => item.observations.some(x => /خطاها نسبتاً زیادند/.test(x)));
    if (lowAccuracy.length) priorities.push(`بازتنظیم تدریجی سختی و دستور در ${lowAccuracy.map(x => x.roomId).join("، ")}.`);
    if (!priorities.length) priorities.push("فعلاً مسئله برجسته‌ای از داده‌های در دسترس شناسایی نشد؛ برای قضاوت درباره پایداری، چند جلسه مستقل لازم است.");
    return {
      role: "YOL Cognitive Game & Behavioral Review Agent",
      generatedAt: new Date().toISOString(),
      scope: "تحلیل توصیفی داده‌های ۲۰ اتاق و ممیزی کدِ مکانیک بازی، تناسب سازه و محدودیت نتیجه؛ بدون تشخیص روان‌شناختی.",
      methodAuditSummary: { auditedRoomCount: Object.keys(ROOM_METHOD_AUDITS).length, source: "بازبینی ایستای AssessmentRoom.js؛ اجرای واقعی و اعتبارسنجی بالینی جداگانه لازم است." },
      dataQuality: {
        completedRoomCount: Number(summary.completedRoomCount ?? quality.completeRoomCount ?? 0),
        expectedRoomCount: 20,
        observedRoomCount: (quality.observedRooms || []).length,
        missingRooms: quality.missingRooms || []
      },
      priorities,
      rooms: reviews,
      globalNotes: [
        "این ایجنت فعلاً موتور تحلیل قاعده‌محور است؛ ادعای هوش مصنوعی مولد یا ارزیابی بالینی ندارد.",
        "یک جلسه کوتاه و یک دستگاه نمی‌توانند ویژگی پایدار فرد یا اختلال روان‌شناختی را اثبات کنند.",
        "تغییرات پیشنهادی بازی باید ابتدا در نسخه آزمایشی و با آزمون فنی و نظر متخصص انسانی ارزیابی شوند."
      ]
    };
  }
}
