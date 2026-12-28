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
      return {
        roomId, title, focus,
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
      scope: "تحلیل توصیفی داده‌های ۲۰ اتاق و ممیزی طراحی بازی؛ بدون تشخیص روان‌شناختی.",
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
