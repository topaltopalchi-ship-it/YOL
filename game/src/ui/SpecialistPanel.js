import { SpecialistReport } from "../psychology/SpecialistReport.js";
import { YOLSpecialistAgent } from "../psychology/YOLSpecialistAgent.js";

export class SpecialistPanel {
  constructor(session) {
    this.session = session;
    this.root = null;
    this.report = null;
    this.agentReview = null;
  }

  open() {
    if (this.root) return;
    this.report = SpecialistReport.build(this.session.getSessionData());
    this.agentReview = YOLSpecialistAgent.analyze(this.report);
    const root = document.createElement("div");
    root.id = "pg-specialist-panel";
    Object.assign(root.style, {
      position: "fixed", inset: "0", zIndex: "20000",
      background: "#f4f6f8", color: "#17212b",
      fontFamily: "Tahoma, Arial, sans-serif", direction: "rtl",
      overflow: "auto", padding: "18px", boxSizing: "border-box"
    });
    root.innerHTML = `
      <style>
        #pg-specialist-panel * { box-sizing: border-box; }
        #pg-specialist-panel .report-wrap { max-width: 1240px; margin: auto; }
        #pg-specialist-panel .report-section { background:#fff; border:1px solid #d9e0e6; border-radius:12px; padding:16px; margin-bottom:14px; }
        #pg-specialist-panel .report-section h3 { margin:0 0 12px; color:#172b3a; font-size:17px; }
        #pg-specialist-panel .report-muted { color:#526271; line-height:1.9; }
        #pg-specialist-panel .report-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:9px; margin-top:14px; }
        #pg-specialist-panel .report-stat { background:#f3f6f8; border:1px solid #e1e7ec; border-radius:9px; padding:10px; }
        #pg-specialist-panel .report-stat small { display:block; color:#5b6b78; margin-bottom:5px; }
        #pg-specialist-panel .report-stat strong { font-size:17px; color:#142d40; overflow-wrap:anywhere; }
        #pg-specialist-panel table { width:100%; border-collapse:collapse; font-size:12px; min-width:900px; }
        #pg-specialist-panel th, #pg-specialist-panel td { border-bottom:1px solid #e4e9ed; padding:9px 7px; text-align:right; vertical-align:top; }
        #pg-specialist-panel th { background:#edf2f5; color:#2b4354; position:sticky; top:0; }
        #pg-specialist-panel .table-wrap { overflow:auto; }
        #pg-specialist-panel .room-card { border:1px solid #dce3e8; border-radius:10px; padding:13px; margin:10px 0; background:#fff; break-inside:avoid; }
        #pg-specialist-panel .room-card h4 { margin:0 0 7px; font-size:15px; color:#17364a; }
        #pg-specialist-panel .room-card p { margin:5px 0; line-height:1.85; color:#435361; }
        #pg-specialist-panel .metric-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(145px,1fr)); gap:7px; margin-top:10px; }
        #pg-specialist-panel .metric { padding:8px; border-radius:7px; background:#f5f7f9; border:1px solid #e5eaee; font-size:12px; }
        #pg-specialist-panel .metric b { display:block; color:#1e3c50; font-size:14px; margin-top:4px; }
        #pg-specialist-panel .scenario { background:#f6f8fa; border-right:3px solid #8aa5b7; padding:9px 11px; margin:8px 0; border-radius:6px; line-height:1.8; }
        #pg-specialist-panel .warning { background:#fff8e9; border:1px solid #ead8ae; border-radius:9px; padding:12px; line-height:1.9; color:#634d24; }
        #pg-specialist-panel button { border:1px solid #b8c5ce; border-radius:8px; background:#fff; color:#1c3445; padding:9px 14px; font:inherit; cursor:pointer; }
        #pg-specialist-panel button.primary { background:#173b53; color:#fff; border-color:#173b53; }
        @media print {
          @page { size:A4 landscape; margin:10mm; }
          html, body { margin:0 !important; padding:0 !important; background:#fff !important; }
          body > *:not(#pg-specialist-panel) { display:none !important; }
          #pg-specialist-panel { position:static !important; overflow:visible !important; padding:0 !important; background:#fff !important; color:#111 !important; }
          #pg-specialist-panel .report-wrap { max-width:none; }
          #pg-specialist-panel .report-actions { display:none !important; }
          #pg-specialist-panel .report-section, #pg-specialist-panel .room-card { box-shadow:none; break-inside:avoid; }
          #pg-specialist-panel .table-wrap { overflow:visible; }
          #pg-specialist-panel table { min-width:0; font-size:8px; }
          #pg-specialist-panel thead { display:table-header-group; }
          #pg-specialist-panel tr { break-inside:avoid; page-break-inside:avoid; }
          #pg-specialist-panel th { position:static; }
          #pg-specialist-panel th, #pg-specialist-panel td { padding:4px 3px; }
        }
      </style>
      <main class="report-wrap">
        <header class="report-actions" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap">
          <div>
            <div style="font-size:12px;color:#617381">YOL · گزارش تخصصی</div>
            <h2 style="margin:5px 0;font-size:22px">گزارش فارسی ارزیابی رفتاری</h2>
          </div>
          <div style="display:flex;gap:8px">
            <button id="pg-specialist-print" class="primary" type="button">چاپ / ذخیره PDF</button>
            <button id="pg-specialist-close" type="button">بستن</button>
          </div>
        </header>
        <div id="pg-specialist-body"></div>
      </main>`;
    document.body.appendChild(root);
    this.root = root;
    root.querySelector("#pg-specialist-close").onclick = () => this.close();
    root.querySelector("#pg-specialist-print").onclick = () => window.print();
    root.querySelector("#pg-specialist-body").innerHTML = this.renderDashboard();
  }

  close() {
    this.root?.remove();
    this.root = null;
  }

  format(value, suffix = "") {
    if (value === null || value === undefined || value === "") return "ثبت نشده";
    if (typeof value === "number") return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(value)}${suffix}`;
    return `${this.escape(value)}${suffix}`;
  }

  statusLabel(status) {
    return ({ completed: "تکمیل‌شده", incomplete: "ناقص", not_observed: "ثبت‌نشده" })[status] || "نامشخص";
  }

  metric(label, value, suffix = "") {
    return `<div class="metric">${this.escape(label)}<b>${this.format(value, suffix)}</b></div>`;
  }

  renderRoomSpecific(room) {
    const sections = [];
    const attention = room.sustainedAttentionSummary;
    if (attention) sections.push(`<div class="scenario"><b>توجه پایدار و تشخیص هدف:</b> کشف درست ${this.format(attention.hitCount)} از ${this.format(attention.targetTrialCount)} هدف (${this.format(attention.hitRate === null ? null : attention.hitRate * 100, "%")})؛ پاسخ ازدست‌رفته به هدف ${this.format(attention.targetOmissionCount)} (${this.format(attention.targetOmissionRate === null ? null : attention.targetOmissionRate * 100, "%")})؛ پاسخ اشتباه به غیرهدف ${this.format(attention.falseAlarmCount)} از ${this.format(attention.nonTargetTrialCount)}؛ خودداری درست از پاسخ ${this.format(attention.correctWithholdingCount)}؛ میانه زمان پاسخ به هدف ${this.format(attention.medianTargetResponseLatencyMs, " میلی‌ثانیه")}. پنجره پاسخ به هدف ۱۸۰۰ میلی‌ثانیه است. این شاخص‌ها فقط عملکرد همین تکلیف را توصیف می‌کنند.</div>`);
    const spatial = room.spatialPlanningSummary;
    if (spatial) sections.push(`<div class="scenario"><b>برنامه‌ریزی مسیر:</b> تکمیل مسیر ${this.format(spatial.completedPathCount)} از ${this.format(spatial.attemptedPathCount)}؛ میانگین گام‌ها ${this.format(spatial.meanRouteLength)}؛ گام اضافه ${this.format(spatial.meanDetourCount)}؛ کارایی مسیر ${this.format(spatial.routeEfficiencyPercent, "%")}.</div>`);
    const checking = room.repeatedCheckingSummary;
    if (checking) {
      const reviewScenarios = (checking.scenarioResponses || []).map(item => `<div class="scenario"><b>${this.escape(item.scenarioId)}:</b> ${this.escape(item.question || "پرسش بازبینی")}<br>پاسخ انتخاب‌شده: ${this.escape(item.selectedChoice || "ثبت‌نشده")}؛ پاسخ مبتنی بر داده‌ها: ${this.escape(item.expectedChoice || "ثبت‌نشده")}؛ ${item.correct ? "پاسخ مطابق داده‌ها" : "پاسخ متفاوت با داده‌ها"}<br>کارت‌های بررسی‌شده: ${this.escape((item.cardsViewed || []).join("، ") || "ثبت نشده")}؛ تعداد مشاهده: ${this.format(item.viewCount)}.</div>`).join("");
      sections.push(`<div class="scenario"><b>بازبینی اطلاعات:</b> ${this.format(checking.totalReviewActions)} بار مشاهده کارت؛ ${this.format(checking.uniqueEvidenceCardCount)} کارت یکتا؛ میانگین ${this.format(checking.meanReviewActionsPerTrial)} بازبینی در هر موقعیت. توزیع مشاهده: ${Object.entries(checking.cardViewCounts || {}).map(([label, count]) => `${this.escape(label)} ${this.format(count)} بار`).join("؛ ")}.</div>${reviewScenarios}`);
    }
    const ambiguity = room.ambiguityProcessingSummary;
    if (ambiguity) {
      const scenarios = (ambiguity.scenarioSummaries || []).map(item => `<div class="scenario"><b>${this.escape(item.scenarioId)}:</b> ${this.escape(item.prompt || "سناریو")}<br><span>سرنخ‌های بررسی‌شده: ${this.escape((item.clueDescriptions || []).join("؛ ") || "ثبت نشده")}</span><br><span>انتخاب ثبت‌شده: ${this.escape((item.selectedInterpretations || []).join("، ") || "ثبت نشده")}</span></div>`).join("");
      sections.push(`<div><b>موقعیت‌های مبهم:</b> ${this.format(ambiguity.scenarioCount)} موقعیت؛ ${this.format(ambiguity.clueInspectionCount)} بار بررسی سرنخ؛ ${this.format(ambiguity.uncertaintyAcknowledgedCount)} انتخاب «نامشخص». ${scenarios}</div>`);
    }
    if (room.socialInterpretationSummary) {
      const labels = { clarify: "درخواست توضیح", neutral_interpretation: "برداشت خنثی", infer_intention: "حدس درباره نیت" };
      const scenarios = (room.socialInterpretationSummary.scenarios || []).map(item => `<div class="scenario">${this.escape(item.prompt || item.scenarioId)}<br>انتخاب: ${this.escape(labels[item.choice] || "ثبت‌نشده")}</div>`).join("");
      const percentages = room.socialInterpretationSummary.approachPercentages || {};
      sections.push(`<div><b>تفسیر موقعیت‌های اجتماعی:</b> درخواست توضیح ${this.format(room.socialInterpretationSummary.clarificationCount)} (${this.format(percentages.clarification)}٪)؛ برداشت خنثی ${this.format(room.socialInterpretationSummary.neutralInterpretationCount)} (${this.format(percentages.neutralInterpretation)}٪)؛ حدس درباره نیت ${this.format(room.socialInterpretationSummary.inferredIntentionCount)} (${this.format(percentages.inferredIntention)}٪). این درصدها فقط سهم هر نوع انتخاب در همین ۶ موقعیت را نشان می‌دهند و معیار تشخیصی یا ویژگی پایدار شخصیت نیستند. هیچ پاسخ درست یا غلطی وجود ندارد.${scenarios}</div>`);
    }
    if (room.selfReportSummary) {
      const dimensions = (room.selfReportSummary.dimensions || []).map(item => `${this.escape(item.dimension)} (${this.escape(item.timeframe || "بازه زمانی ثبت‌نشده")}): ${this.escape(item.selectedLevel || "ثبت‌نشده")}`).join("؛ ");
      sections.push(`<div class="scenario"><b>خوداظهاری:</b> ${dimensions || "پاسخی ثبت نشده است."} این داده‌ها خوداظهاری هستند.</div>`);
    }
    if (room.flankerConditionSummary) {
      const labels = { congruent: "همسو", incongruent: "ناهمسو", neutral: "خنثی" };
      sections.push(`<div class="scenario"><b>اثر محرک‌های کناری:</b> ${Object.entries(room.flankerConditionSummary).map(([key, value]) => `${labels[key]}: ${this.format(value.correctCount)} پاسخ درست از ${this.format(value.responseCount)}؛ میانگین زمان ${this.format(value.meanResponseLatencyMs, " میلی‌ثانیه")}`).join(" | ")}</div>`);
    }
    if (room.responsePatternSummary) sections.push(`<div class="scenario"><b>پس از تغییر قاعده:</b> ${this.format(room.responsePatternSummary.perseverativeErrorCount)} خطای ادامه قاعده قبلی؛ دقت پس از تغییر ${this.format(room.responsePatternSummary.postChangeAccuracyRate === null ? null : room.responsePatternSummary.postChangeAccuracyRate * 100, "%")}.</div>`);
    if (room.responseLatencySummary) sections.push(`<div class="scenario"><b>زمان واکنش:</b> پاسخ ساده: ${this.format(room.responseLatencySummary.simple?.count)} مورد، میانه ${this.format(room.responseLatencySummary.simple?.medianMs, " میلی‌ثانیه")}؛ پاسخ انتخابی: ${this.format(room.responseLatencySummary.choice?.count)} مورد، میانه ${this.format(room.responseLatencySummary.choice?.medianMs, " میلی‌ثانیه")}؛ آزمون‌های بدون محرک: ${this.format(room.responseLatencySummary.catchTrialCount)}، خودداری درست: ${this.format(room.responseLatencySummary.correctCatchWithholdingCount)}، پاسخ اشتباه در این آزمون‌ها: ${this.format(room.responseLatencySummary.catchFalseAlarmCount)}؛ پاسخ ازدست‌رفته پس از نمایش محرک: ${this.format(room.responseLatencySummary.omittedResponseCount)}؛ پاسخ پیش‌دستانه: ${this.format(room.responseLatencySummary.anticipatoryResponseCount)}. از ${this.format(room.responseLatencySummary.rawValidResponseCount)} زمان معتبر خام، ${this.format(room.responseLatencySummary.timingEligibleResponseCount)} مورد وارد شاخص اصلی و ${this.format(room.responseLatencySummary.timingExcludedResponseCount)} مورد به‌دلیل کیفیت زمان‌بندی کنار گذاشته شد. وضعیت فنی: ${this.escape(({ within_provisional_100ms_threshold: "در محدوده آستانه فنی اولیه", review_required_or_incomplete: "نیازمند بازبینی یا داده ناکافی" })[room.responseLatencySummary.timingQuality] || "نامشخص")}. زمان نمایش و تأخیر لمس دستگاه کالیبره نشده‌اند؛ این اعداد تشخیص پزشکی نیستند.</div>`);
    if (room.responseInhibitionSummary) sections.push(`<div class="scenario"><b>مهار پاسخ (Go/No-Go):</b> پاسخ درست به هدف ${this.format(room.responseInhibitionSummary.goHitCount)} از ${this.format(room.responseInhibitionSummary.goTrialCount)} (${this.format(room.responseInhibitionSummary.goHitRate === null ? null : room.responseInhibitionSummary.goHitRate * 100, "%")})؛ پاسخ ازدست‌رفته به هدف ${this.format(room.responseInhibitionSummary.goOmissionCount)}؛ خطای پاسخ در نوبت منع ${this.format(room.responseInhibitionSummary.noGoCommissionErrorCount)} از ${this.format(room.responseInhibitionSummary.noGoTrialCount)} (${this.format(room.responseInhibitionSummary.noGoCommissionRate === null ? null : room.responseInhibitionSummary.noGoCommissionRate * 100, "%")})؛ خودداری درست از پاسخ ${this.format(room.responseInhibitionSummary.correctWithholdingCount)} از ${this.format(room.responseInhibitionSummary.noGoTrialCount)}؛ میانه زمان پاسخ به هدف ${this.format(room.responseInhibitionSummary.goResponseLatencyMedianMs, " میلی‌ثانیه")}.</div>`);
    if (room.informationQualitySummary) {
      const labels = { high: "اطلاعات روشن", medium: "اطلاعات محدود", insufficient: "اطلاعات ناکافی" };
      sections.push(`<div class="scenario"><b>کیفیت اطلاعات و اطمینان:</b> ${Object.entries(room.informationQualitySummary).map(([key, value]) => `${labels[key]}: اطمینان میانگین ${this.format(value.meanConfidenceRating)}؛ دقت ${this.format(value.accuracyRate === null ? null : value.accuracyRate * 100, "%")}`).join(" | ")}</div>`);
    }
    if (room.cognitiveFlexibilitySummary) sections.push(`<div class="scenario"><b>انعطاف‌پذیری شناختی و تغییر قاعده:</b> تغییر قاعده ${this.format(room.cognitiveFlexibilitySummary.ruleChangeSignalCount)} بار؛ دقت در نوبت‌های تغییر ${this.format(room.cognitiveFlexibilitySummary.switch.accuracyRate === null ? null : room.cognitiveFlexibilitySummary.switch.accuracyRate * 100, "%")} و در نوبت‌های تکرار ${this.format(room.cognitiveFlexibilitySummary.repeat.accuracyRate === null ? null : room.cognitiveFlexibilitySummary.repeat.accuracyRate * 100, "%")}؛ هزینه زمانی تغییر نسبت به تکرار ${this.format(room.cognitiveFlexibilitySummary.switchLatencyCostMs, " میلی‌ثانیه")}؛ پاسخ بر اساس قاعده قبلی پس از تغییر ${this.format(room.cognitiveFlexibilitySummary.previousRulePerseverationCount)} مورد؛ تعادل دو قاعده ${room.cognitiveFlexibilitySummary.ruleBalanceVerified ? "تأیید شد" : "تأیید نشد"}؛ نتایج هر بلوک در داده‌های تفصیلی ثبت شده‌اند. این شاخص‌ها توصیفی و مقدماتی‌اند.</div>`);
    if (room.dividedAttentionSummary) sections.push(`<div class="scenario"><b>توجه تقسیم‌شده:</b> افت دقت تکلیف اصلی هنگام انجام هم‌زمان ${this.format(room.dividedAttentionSummary.primaryAccuracyCost === null ? null : room.dividedAttentionSummary.primaryAccuracyCost * 100, "%")}؛ افت دقت تکلیف فرعی ${this.format(room.dividedAttentionSummary.secondaryAccuracyCost === null ? null : room.dividedAttentionSummary.secondaryAccuracyCost * 100, "%")}. توزیع برنامه‌ریزی‌شدهٔ تعداد چشمک‌ها در هر وضعیت متوازن ${room.dividedAttentionSummary.flashCountBalanceVerified ? "است" : "نیست یا داده کافی نیست"}؛ هر وضعیت فرعی و هم‌زمان باید دو بار ۱، دو بار ۲ و دو بار ۳ چشمک داشته باشد. صحت ثبت نمایش دنباله‌ها ${room.dividedAttentionSummary.flashPresentationIntegrityVerified ? "تأیید شد" : "تأیید نشد یا دادهٔ نمایش ناقص است"}؛ دنباله‌های ناقص، پنهان یا با تعداد چشمک ناهماهنگ: ${this.format(room.dividedAttentionSummary.flashPresentationIncompleteCount)}. زمان‌بندی نمایشگر دستگاه کالیبره نشده و این مقایسه توصیفی و مقدماتی است.</div>`);
    if (room.integratedConsistencySummary) { const summary = room.integratedConsistencySummary; const familyLabels = { attention_anchor: "توجه مستقیم", rule_mapping_anchor: "قاعدهٔ معکوس", distractor_anchor: "حواس‌پرت‌کن" }; const familyText = Object.entries(summary.families || {}).map(([key, value]) => `${familyLabels[key] || key}: دقت ${this.format(value.accuracyRate === null ? null : value.accuracyRate * 100, "%")}، زمان میانگین ${this.format(value.meanResponseLatencyMs, " میلی‌ثانیه")}`).join("؛ "); sections.push(`<div class="scenario"><b>تحلیل یکپارچهٔ اتاق ۲۰:</b> ${familyText}. سه خانوادهٔ تکلیف ${summary.familyBalanceVerified ? "با تعداد برابر" : "با تعداد نابرابر یا دادهٔ ناقص"} اجرا شدند. توافق پاسخ در تکرار همان محرک ${this.format(summary.matchedAnchorAgreementRate === null ? null : summary.matchedAnchorAgreementRate * 100, "%")} (${this.format(summary.matchedAnchorPairCount)} جفت کامل) است؛ کامل‌بودن ۹ جفت تکراری ${summary.matchedAnchorBalanceVerified ? "تأیید شد" : "تأیید نشد یا داده ناقص است"} (${this.format(summary.matchedAnchorIncompleteCount)} جفت ناقص یا تکراری). در بخش حواس‌پرت‌کن، هزینهٔ دقت وضعیت ناسازگار نسبت به سازگار ${this.format(summary.incongruentAccuracyCost === null ? null : summary.incongruentAccuracyCost * 100, " واحد درصد")} و هزینهٔ زمانی ${this.format(summary.incongruentLatencyCostMs, " میلی‌ثانیه")} است. تعادل شرایط حواس‌پرت‌کن ${summary.distractorConditionBalanceVerified ? "تأیید شد" : "تأیید نشد"}. این مقایسه‌ها با تعداد کم نوبت، مقدماتی‌اند و پایایی یا تشخیص بالینی محسوب نمی‌شوند.</div>`); }
    if (room.approachAvoidanceSummary) sections.push(`<div class="scenario"><b>ترجیحات مسیر و اثر جایگاه گزینه:</b> توافق ترجیح محتوایی در سناریوهای تکراری با جابه‌جایی جای گزینه‌ها ${this.format(room.approachAvoidanceSummary.matchedPairAgreementRate === null ? null : room.approachAvoidanceSummary.matchedPairAgreementRate * 100, "%")}؛ توافق انتخاب همان جایگاه روی صفحه ${this.format(room.approachAvoidanceSummary.matchedPairPositionAgreementRate === null ? null : room.approachAvoidanceSummary.matchedPairPositionAgreementRate * 100, "%")}. این داده‌ها فقط ترجیح در سناریوهای فرضی را نشان می‌دهند و تشخیص یا سنجش قطعی رفتار واقعی نیستند.</div>`);
    if (room.delayChoiceSummary) sections.push(`<div class="scenario"><b>انتخاب با تأخیر (فرضی):</b> انتخاب فوری ${this.format(room.delayChoiceSummary.optionCounts?.immediate)}؛ انتظار کوتاه ${this.format(room.delayChoiceSummary.optionCounts?.shortDelay)}؛ انتظار طولانی ${this.format(room.delayChoiceSummary.optionCounts?.longDelay)}؛ میانگین مقدار انتخاب‌شده ${this.format(room.delayChoiceSummary.meanSelectedAmount)} امتیاز فرضی؛ میانگین افزایش مقدار نسبت به گزینه فوری ${this.format(room.delayChoiceSummary.meanPremiumVsImmediatePercent, "%")}.</div><div class="scenario">${room.delayChoiceSummary.positionBalanceVerified ? "جایگاه گزینه‌ها در سمت چپ، وسط و راست به‌صورت متوازن جابه‌جا شده است." : "توازن جایگاه گزینه‌ها کامل تأیید نشد؛ اثر محل نمایش باید در تفسیر انتخاب‌ها در نظر گرفته شود."}</div>`);
    return sections.join("");
  }

  renderAgentReview() {
    const review = this.agentReview || {};
    const priorities = (review.priorities || []).map(item => `<li>${this.escape(item)}</li>`).join("");
    const cards = (review.rooms || []).map(room => {
      const evidence = room.evidence?.length ? room.evidence.map(item => this.escape(item)).join("؛ ") : "شاخص عددی کافی برای این جلسه ثبت نشده است.";
      const observations = (room.observations || []).map(item => `<li>${this.escape(item)}</li>`).join("");
      const recommendations = (room.recommendations || []).map(item => `<li>${this.escape(item)}</li>`).join("");
      const status = room.status === "completed" ? "تکمیل‌شده" : room.status === "incomplete" ? "ناقص" : "ثبت‌نشده";
      return `<details class="room-card">
        <summary style="cursor:pointer;font-weight:700;color:#17364a">${this.escape(room.roomId)} · ${this.escape(room.title)} — ${status}</summary>
        <p><b>محور بازی:</b> ${this.escape(room.focus)}</p>
        <p><b>ممیزی مکانیک بازی:</b> ${this.escape(room.methodAudit?.gameplay || "در ممیزی ثبت نشده")}</p>
        <p><b>ویژگی قابل بررسی:</b> ${this.escape(room.methodAudit?.target || "ثبت نشده")} · <b>تناسب بازی با هدف:</b> ${this.escape(room.methodAudit?.fit || "نامشخص")}</p>
        <p><b>نتیجه قابل استخراج:</b> ${this.escape(room.methodAudit?.result || "ثبت نشده")}</p>
        <p><b>محدودیت و خطر برداشت نادرست:</b> ${this.escape(room.methodAudit?.limits || "ثبت نشده")}</p>
        <p><b>راهکار تخصصی:</b> ${this.escape(room.methodAudit?.action || "ثبت نشده")}</p>
        <p><b>شواهد ثبت‌شده در این جلسه:</b> ${evidence}</p>
        <p><b>برداشت ایجنت:</b></p><ul>${observations}</ul>
        <p><b>پیشنهاد برای بهبود بازی:</b></p><ul>${recommendations}</ul>
      </details>`;
    }).join("");
    const notes = (review.globalNotes || []).map(item => `<li>${this.escape(item)}</li>`).join("");
    return `
      <section class="report-section">
        <h3>ایجنت تحلیل روان‌شناختی و طراحی بازی YOL</h3>
        <p class="report-muted">تحلیل ۲۰ اتاق، بررسی کیفیت داده و پیشنهادهای فنی برای بهبود تجربه و اعتبار تکلیف‌ها.</p>
        <div class="warning">این نسخه، ایجنت قاعده‌محور و توصیفی است؛ تشخیص روان‌شناختی نمی‌دهد و جایگزین نظر روان‌شناس یا متخصص بازی نیست.</div>
        <h4>اولویت‌های پیشنهادی</h4>
        <ol>${priorities}</ol>
        <h4>بازبینی جداگانه همه اتاق‌ها</h4>
        <p class="report-muted">برای دیدن شواهد، برداشت و راهکار هر اتاق، آن را باز کنید.</p>
        ${cards}
        <h4>محدودیت‌های تحلیل</h4><ul class="report-muted">${notes}</ul>
      </section>`;
  }

  renderDashboard() {
    const report = this.report || {};
    const fa = report.specialistReportFa || {};
    const summary = fa.crossRoomSummary || {};
    const quality = fa.dataQuality || report.dataQuality || {};
    const rooms = fa.assessmentRooms || report.assessmentRoomSummary || {};
    const roomRows = Object.entries(rooms).map(([roomId, room]) => {
      const signals = room.behavioralSignals || {};
      return `<tr>
        <td>${this.escape(roomId)}</td>
        <td>${this.escape(room.behavioralFocusFa || room.investigationArea || "—")}</td>
        <td>${this.escape(this.statusLabel(room.completionStatus))}</td>
        <td>${this.format(room.startedTrialCount)}</td>
        <td>${this.format(room.responseCount)}</td>
        <td>${this.format(room.correctResponses)}</td>
        <td>${this.format(room.incorrectResponses)}</td>
        <td>${this.format(room.unscoredResponses)}</td>
        <td>${this.format(room.withheldResponses)}</td>
        <td>${this.format(room.meanResponseLatencyMs, " میلی‌ثانیه")}</td>
        <td>${this.format(signals.medianResponseLatencyMs, " میلی‌ثانیه")}</td>
      </tr>`;
    }).join("");
    const roomCards = Object.entries(rooms).map(([roomId, room]) => {
      const signals = room.behavioralSignals || {};
      const looks = (report.lookSummary || []).filter(item => item.roomId === roomId);
      const repeated = (report.repeatedInteractions || []).filter(item => item.roomId === roomId);
      const lookDetails = looks.map(item => `${this.escape(item.objectId || "هدف")} : ${this.format(item.looks)} بار؛ میانگین مکث ${this.format(item.averageLookMs, " میلی‌ثانیه")}`).join(" | ");
      const repeatedDetails = repeated.map(item => `${this.escape(item.objectId || "هدف")} (${this.format(item.attempts)} بار)`).join("، ");
      return `<article class="room-card">
        <h4>${this.escape(roomId)} · ${this.escape(room.roomTitleFa || "اتاق ارزیابی")}</h4>
        <p><b>محور رفتاری:</b> ${this.escape(room.behavioralFocusFa || "در این نسخه تعریف نشده است.")}</p>
        <p>${this.escape(room.measurementBoundaryFa || "نتایج فقط توصیف رفتار ثبت‌شده در این تکلیف هستند.")}</p>
        <div class="metric-list">
          ${this.metric("تعداد کوشش", room.startedTrialCount)}
          ${this.metric("پاسخ ثبت‌شده", room.responseCount)}
          ${this.metric("پاسخ درست", room.correctResponses)}
          ${this.metric("درصد دقت", signals.accuracyRate === null ? null : signals.accuracyRate * 100, "%")}
          ${this.metric("پاسخ نادرست", room.incorrectResponses)}
          ${this.metric("پاسخ بدون امتیاز", room.unscoredResponses)}
          ${this.metric("عدم پاسخ", room.withheldResponses)}
          ${this.metric("خودداری درست در نوبت منع", signals.correctWithholdingCount)}
          ${this.metric("پاسخ حذف‌شده", signals.omissionCount)}
          ${this.metric("پاسخ پیش‌دستانه", room.prematureResponseCount)}
          ${this.metric("میانگین زمان پاسخ", room.meanResponseLatencyMs, " میلی‌ثانیه")}
          ${this.metric("میانه زمان پاسخ", signals.medianResponseLatencyMs, " میلی‌ثانیه")}
          ${this.metric("پراکندگی زمان پاسخ", signals.latencyStandardDeviationMs, " میلی‌ثانیه")}
          ${this.metric("تغییر زمان در نیمه دوم نسبت به اول", signals.lateMinusEarlyLatencyMs, " میلی‌ثانیه")}
          ${this.metric("تغییر انتخاب متوالی", signals.choiceChangeCount)}
          ${this.metric("توافق موارد تکراری", signals.repeatedItemAgreementRate === null ? null : signals.repeatedItemAgreementRate * 100, "%")}
          ${this.metric("خطای پاسخ در نوبت منع", signals.commissionErrorCount)}
        </div>
        ${this.renderRoomSpecific(room)}
        ${looks.length ? `<div class="scenario"><b>مکث روی هدف مرکزی:</b> ${lookDetails}</div>` : ""}
        ${repeated.length ? `<div class="scenario"><b>تعامل‌های تکرارشده:</b> ${repeatedDetails}</div>` : ""}
      </article>`;
    }).join("");
    const notAssessed = (fa.contextAndConfounders?.notAssessed || []).map(item => `<li>${this.escape(item)}</li>`).join("");
    return `
      ${this.renderAgentReview()}
      <section class="report-section">
        <h3>${this.escape(fa.title || "گزارش توصیفی ارزیابی YOL")}</h3>
        <p class="report-muted">${this.escape(fa.scope || "خلاصه عملکرد ثبت‌شده در اتاق‌های ارزیابی.")}</p>
        <p class="report-muted">${this.escape(fa.observationMethodFa || "")}</p>
        <div class="warning">${this.escape(fa.interpretationBoundary || "این گزارش تشخیص پزشکی یا روان‌شناختی ارائه نمی‌کند.")}</div>
        <div class="report-grid">
          <div class="report-stat"><small>اتاق‌های تکمیل‌شده</small><strong>${this.format(summary.completedRoomCount)} / ${this.format(summary.expectedRoomCount || 20)}</strong></div>
          <div class="report-stat"><small>کل کوشش‌ها / پاسخ‌ها</small><strong>${this.format(summary.trialOutcomeCount)}</strong></div>
          <div class="report-stat"><small>پاسخ‌های امتیازدار</small><strong>${this.format(summary.scoredOutcomeCount)}</strong></div>
          <div class="report-stat"><small>پاسخ درست</small><strong>${this.format(summary.correctResponses)}</strong></div>
          <div class="report-stat"><small>پاسخ نادرست</small><strong>${this.format(summary.incorrectResponses)}</strong></div>
          <div class="report-stat"><small>پاسخ بدون امتیاز</small><strong>${this.format(summary.unscoredOutcomes)}</strong></div>
        </div>
        <div class="report-grid">
          <div class="report-stat"><small>شناسه مراجعه‌کننده</small><strong>${this.format(fa.session?.playerCode)}</strong></div>
          <div class="report-stat"><small>شناسه جلسه</small><strong>${this.format(fa.session?.sessionId)}</strong></div>
          <div class="report-stat"><small>تعداد رویدادهای ثبت‌شده</small><strong>${this.format(fa.session?.eventCount)}</strong></div>
        </div>
      </section>
      <section class="report-section">
        <h3>خلاصه رفتاری ۲۰ اتاق</h3>
        <p class="report-muted">اعداد زیر فقط مشاهدات ثبت‌شده در همین جلسه هستند. «بدون امتیاز» برای انتخاب‌هایی است که پاسخ درست یا غلط ندارند.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>اتاق</th><th>محور رفتاری</th><th>وضعیت</th><th>کوشش</th><th>پاسخ</th><th>درست</th><th>نادرست</th><th>بدون امتیاز</th><th>عدم پاسخ</th><th>میانگین زمان</th><th>میانه زمان</th></tr></thead>
          <tbody>${roomRows || '<tr><td colspan="11">هنوز داده‌ای ثبت نشده است.</td></tr>'}</tbody>
        </table></div>
      </section>
      <section class="report-section">
        <h3>شرح جزئیات و شاخص‌های هر اتاق</h3>
        ${roomCards || '<p>هنوز داده‌ای ثبت نشده است.</p>'}
      </section>
      <section class="report-section">
        <h3>کیفیت داده و مواردی که اندازه‌گیری نشده‌اند</h3>
        <p class="report-muted">اتاق‌های ثبت‌شده: ${this.escape((quality.observedRooms || []).join("، ") || "—")}</p>
        <p class="report-muted">اتاق‌های فاقد داده: ${this.escape((quality.missingRooms || []).join("، ") || "هیچ‌کدام")}</p>
        <p class="report-muted">${this.escape(quality.note || "")}</p>
        <ul class="report-muted">${notAssessed}</ul>
        <p class="report-muted">${this.escape(fa.contextAndConfounders?.interpretationNote || "شرایط دستگاه، محیط، خواب و خستگی می‌توانند بر عملکرد اثر بگذارند.")}</p>
      </section>`;
  }

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[character]));
  }
}
