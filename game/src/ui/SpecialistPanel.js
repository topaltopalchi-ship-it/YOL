import { SpecialistReport } from "../psychology/SpecialistReport.js";
import { createTrainingPlan, addTrainingAssignment, setTrainingAssignmentLevel } from "../training/TrainingAssignment.js";
import { TRAINING_TARGETS } from "../training/TrainingTargets.js";
import { CLINICAL_CHALLENGE_PROTOCOLS } from "../psychology/ClinicalChallengeProtocols.js";

export class SpecialistPanel {
  constructor(session) {
    this.session = session;
    this.root = null;
    this.trainingPlan = this.session.getTrainingPlan();
    this.pendingAssignments = [];
    this.report = null;
    this.selectedClinicalFactors = new Set(["impulsivityAndActionPacing", "attentionAndClueReview", "repetitiveCheckingAndUncertainty", "stressAndRecovery", "avoidanceAndThreatResponse", "decisionFlexibility"]);
    this.selectedChallengeProtocols = new Set(CLINICAL_CHALLENGE_PROTOCOLS.map(item => item.id));
  }

  open() {
    if (this.root) return;

    const sessionData = this.session.getSessionData();
    this.report = SpecialistReport.build(sessionData);
    const recommendations = this.session.getTrainingRecommendations();

    const root = document.createElement("div");
    root.id = "pg-specialist-panel";
    Object.assign(root.style, {
      position: "fixed",
      inset: "0",
      zIndex: "20000",
      background: "#070a10",
      color: "#eef2f7",
      fontFamily: "Tahoma, Arial, sans-serif",
      direction: "rtl",
      overflow: "auto",
      padding: "18px",
      boxSizing: "border-box"
    });

    root.innerHTML = `
      <div style="max-width:1180px;margin:auto">
        <header style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px">
          <div>
            <div style="font-size:12px;opacity:.55">PsychGame</div>
            <h2 style="margin:4px 0">پنل متخصص</h2>
            <div style="font-size:12px;opacity:.65">گزارش توصیفی جلسه و برنامه تمرینی</div>
          </div>
          <button id="pg-specialist-close" style="padding:10px 16px">بستن</button>
        </header>

        <div id="pg-specialist-body"></div>
      </div>
    `;

    document.body.appendChild(root);
    this.root = root;

    root.querySelector("#pg-specialist-close").onclick = () => this.close();

    const body = root.querySelector("#pg-specialist-body");
    body.innerHTML = this.renderDashboard(recommendations);
    this.bindClinicalFactorSelectors();
    this.bindClinicalChallengeSelectors();
    this.bindTrainingButtons();
    this.bindTrainingLevelSelectors();
    this.bindApproveButton();
  }

  close() {
    if (this.root) this.root.remove();
    this.root = null;
    this.pendingAssignments = [];
  }

  renderDashboard(recommendations) {
    const r = this.report || {};
    const analysis = r.analysis || {};
    const quality = r.dataQuality || {};
    const completed = Array.isArray(r.completedRooms) ? r.completedRooms.length : 0;
    const duration = this.formatDuration(r.sessionDurationMs);
    const firstDecision = this.formatDuration(r.timeToFirstDecisionMs);

    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:16px">
        ${this.statCard("کد بازیکن", r.playerCode || "—")}
        ${this.statCard("رویدادها", r.eventCount ?? 0)}
        ${this.statCard("اتاق‌های تکمیل‌شده", completed + " / 8")}
        ${this.statCard("مدت جلسه", duration)}
        ${this.statCard("تعداد تصمیم‌ها", r.decisionCount ?? 0)}
        ${this.statCard("اولین تصمیم", firstDecision)}
      </div>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("شاخص‌های رفتاری")}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
          ${this.metricCard("اکتشاف", analysis.exploration)}
          ${this.metricCard("ریسک‌پذیری", analysis.riskTaking)}
          ${this.metricCard("پشتکار", analysis.persistence)}
          ${this.metricCard("تغییر راهبرد", analysis.strategyChange)}
          ${this.metricCard("زمان تصمیم‌گیری", analysis.decisionLatency)}
          ${this.metricCard("کمک‌خواهی", analysis.helpSeeking)}
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("انتخاب شاخص‌های تحلیل رفتاری")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          <div style="font-size:12px;opacity:.7;margin-bottom:12px">شاخص‌هایی را که می‌خواهید در گزارش بررسی کنید انتخاب کنید. این موارد الگوهای ثبت‌شده در بازی‌اند و آزمون شخصیت یا تشخیص بالینی محسوب نمی‌شوند.</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
            ${this.clinicalFactorOptions().map(item => `
              <label style="display:flex;gap:9px;align-items:flex-start;padding:10px;border:1px solid #293445;border-radius:8px;cursor:pointer">
                <input type="checkbox" data-clinical-factor="${item.id}" ${this.selectedClinicalFactors.has(item.id) ? "checked" : ""} style="margin-top:3px;accent-color:#8bb8ff">
                <span><b style="display:block;font-size:13px">${this.escape(item.label)}</b><span style="display:block;font-size:11px;opacity:.6;margin-top:4px">${this.escape(item.description)}</span></span>
              </label>
            `).join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button id="pg-clinical-select-all" type="button">انتخاب همه</button><button id="pg-clinical-clear-all" type="button">پاک‌کردن انتخاب‌ها</button></div>
        </div>
        <div id="pg-clinical-selected-results" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:10px">${this.renderSelectedClinicalFactors()}</div>
      </section>

      <section style="margin-bottom:16px">
      <section style="margin-bottom:16px">
        ${this.sectionTitle("طراحی چالش‌های رفتاری")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          <div style="font-size:12px;opacity:.75;line-height:1.9;margin-bottom:12px">پروتکل‌های زیر طرح آزمایش را مشخص می‌کنند. اجرای واقعی نیازمند اتصال رویدادهای اتاق بازی به ثبت فاز پایه، چالش و بازیابی است. این نتایج ابزار تشخیص بالینی نیستند.</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px">
            ${CLINICAL_CHALLENGE_PROTOCOLS.map(item => `
              <label style="display:flex;gap:9px;align-items:flex-start;padding:12px;border:1px solid #293445;border-radius:8px;cursor:pointer">
                <input type="checkbox" data-clinical-protocol="${item.id}" ${this.selectedChallengeProtocols.has(item.id) ? "checked" : ""} style="margin-top:3px;accent-color:#8bb8ff">
                <span><b style="display:block;font-size:13px">${this.escape(item.title)}</b><span style="display:block;font-size:11px;opacity:.7;margin-top:5px;line-height:1.8">${this.escape(item.purpose)}</span><span style="display:block;font-size:10px;opacity:.55;margin-top:5px">فازها: ${this.escape(item.phases.join(" ← "))}</span></span>
              </label>
            `).join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button id="pg-clinical-protocol-all" type="button">انتخاب همهٔ پروتکل‌ها</button><button id="pg-clinical-protocol-none" type="button">پاک‌کردن انتخاب‌ها</button></div>
          <div id="pg-clinical-protocol-note" style="font-size:12px;line-height:1.9;opacity:.7;margin-top:12px"></div>
        </div>
      </section>

        ${this.sectionTitle("مسیر و وضعیت اتاق‌ها")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          <div style="margin-bottom:10px">مسیر ثبت‌شده: <b>${this.escape((r.path || []).join(" ← ") || "ثبت نشده")}</b></div>
          <div style="display:flex;flex-wrap:wrap;gap:7px">
            ${Array.from({length:8},(_,i)=>{
              const id=`ROOM_${String(i+1).padStart(2,"0")}`;
              const done=(r.completedRooms||[]).includes(id);
              return `<span style="padding:6px 9px;border-radius:7px;background:${done ? "#173d2c" : "#242b36"};font-size:12px">${id} · ${done ? "تکمیل" : "ثبت‌نشده/ناقص"}</span>`;
            }).join("")}
          </div>
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("برداشت توصیفی متخصص")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          ${(r.specialistReportFa?.برداشت_متخصص || ["داده کافی برای برداشت توصیفی وجود ندارد."]).map(x=>`<div style="margin:7px 0">• ${this.escape(x)}</div>`).join("")}
          <div style="margin-top:12px;font-size:11px;opacity:.55">${this.escape(r.specialistReportFa?.methodology || "این گزارش تشخیص بالینی نیست.")}</div>
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("کیفیت داده")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          <div>اتاق‌های مشاهده‌شده: <b>${(quality.observedRooms || []).join(", ") || "—"}</b></div>
          <div style="margin-top:6px">اتاق‌های ثبت‌نشده: <b>${(quality.missingRooms || []).join(", ") || "هیچ‌کدام"}</b></div>
          <div style="margin-top:6px;opacity:.7">${this.escape(quality.note || "")}</div>
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("پیشنهادهای تمرینی برای بررسی متخصص")}
        <div>${this.trainingRecommendations(recommendations)}</div>
      </section>

      <section>
        ${this.sectionTitle("برنامه تمرینی انتخاب‌شده")}
        <div id="pg-training-plan">${this.trainingPlanView()}</div>
        <div style="margin-top:14px;display:flex;gap:10px;align-items:center">
          <button id="pg-approve-training" ${this.pendingAssignments.length ? "" : "disabled"}>تأیید برنامه تمرینی</button>
          <span style="font-size:11px;opacity:.55">تأیید نهایی با متخصص است.</span>
        </div>
      </section>
    `;
  }



  bindClinicalChallengeSelectors() {
    if (!this.root) return;
    const refresh = () => {
      this.selectedChallengeProtocols = new Set([...this.root.querySelectorAll("[data-clinical-protocol]:checked")].map(input => input.getAttribute("data-clinical-protocol")));
      const note = this.root.querySelector("#pg-clinical-protocol-note");
      if (note) note.textContent = this.selectedChallengeProtocols.size
        ? this.selectedChallengeProtocols.size + " پروتکل انتخاب شده است. قبل از اجرا رضایت و امکان رد کردن مرحله فراهم شود؛ تحلیل فقط پس از ثبت رویدادهای واقعی ممکن است."
        : "هیچ پروتکلی انتخاب نشده است.";
    };
    this.root.querySelectorAll("[data-clinical-protocol]").forEach(input => { input.onchange = refresh; });
    this.root.querySelector("#pg-clinical-protocol-all")?.addEventListener("click", () => {
      this.root.querySelectorAll("[data-clinical-protocol]").forEach(input => { input.checked = true; });
      refresh();
    });
    this.root.querySelector("#pg-clinical-protocol-none")?.addEventListener("click", () => {
      this.root.querySelectorAll("[data-clinical-protocol]").forEach(input => { input.checked = false; });
      refresh();
    });
    refresh();
  }

  clinicalFactorOptions() {
    return [
      { id: "impulsivityAndActionPacing", label: "سرعت عمل و تصمیم‌گیری", description: "زمان واکنش و کنش‌های سریع" },
      { id: "attentionAndClueReview", label: "توجه به سرنخ‌ها", description: "بررسی سرنخ‌ها و اقدام بدون بررسی ثبت‌شده" },
      { id: "repetitiveCheckingAndUncertainty", label: "بازبینی و عدم‌قطعیت", description: "بررسی تکراری اشیا و برگشت به مسیرها" },
      { id: "stressAndRecovery", label: "واکنش به دشواری و بازیابی", description: "شکست‌ها و تلاش دوباره" },
      { id: "avoidanceAndThreatResponse", label: "واکنش به تهدید در بازی", description: "عقب‌نشینی‌ها و بررسی تهدید" },
      { id: "decisionFlexibility", label: "انعطاف در انتخاب", description: "تغییر مسیر یا انتخاب ثبت‌شده" }
    ];
  }

  bindClinicalFactorSelectors() {
    if (!this.root) return;
    const refresh = () => {
      this.selectedClinicalFactors = new Set([...this.root.querySelectorAll("[data-clinical-factor]:checked")].map(input => input.getAttribute("data-clinical-factor")));
      const results = this.root.querySelector("#pg-clinical-selected-results");
      if (results) results.innerHTML = this.renderSelectedClinicalFactors();
    };
    this.root.querySelectorAll("[data-clinical-factor]").forEach(input => { input.onchange = refresh; });
    this.root.querySelector("#pg-clinical-select-all")?.addEventListener("click", () => {
      this.root.querySelectorAll("[data-clinical-factor]").forEach(input => { input.checked = true; });
      refresh();
    });
    this.root.querySelector("#pg-clinical-clear-all")?.addEventListener("click", () => {
      this.root.querySelectorAll("[data-clinical-factor]").forEach(input => { input.checked = false; });
      refresh();
    });
  }

  renderSelectedClinicalFactors() {
    const metrics = this.report?.analysis?.clinicalBehaviorMetrics || {};
    const options = this.clinicalFactorOptions().filter(item => this.selectedClinicalFactors.has(item.id));
    if (!options.length) return '<div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px;opacity:.7">شاخصی انتخاب نشده است. برای نمایش نتایج، یک یا چند شاخص را انتخاب کنید.</div>';
    const labels = {
      veryFastDecisions: "تصمیم‌های بسیار سریع", timedDecisions: "تصمیم‌های زمان‌دار",
      veryFastDecisionRatePercent: "درصد تصمیم‌های بسیار سریع", actionsWithoutRecordedInspection: "اقدام بدون بررسی ثبت‌شده",
      averageDecisionReactionMs: "میانگین زمان واکنش (میلی‌ثانیه)", missedClues: "سرنخ‌های ازدست‌رفته",
      recordedInspections: "بررسی‌های ثبت‌شده", actionWithoutInspection: "اقدام بدون بررسی",
      repeatedCheckEvents: "رویدادهای بررسی تکراری", distinctRepeatedTargets: "هدف‌های تکراری متفاوت",
      backtracks: "برگشت به مسیر قبلی", rechecksWithoutRecordedNewInformation: "بازبینی بدون اطلاعات جدید ثبت‌شده",
      failures: "شکست‌ها", retries: "تلاش‌های دوباره", failuresPerRetryOpportunity: "نسبت شکست به فرصت تلاش دوباره",
      decisionsAfterFailure: "تصمیم‌ها پس از شکست", retreatEvents: "رویدادهای عقب‌نشینی", threatChecks: "بررسی تهدید",
      blockedExits: "خروجی‌های مسدود", choiceSwitches: "تغییر انتخاب‌های ثبت‌شده", strategyChangeEvents: "رویدادهای تغییر راهبرد"
    };
    return options.map(item => {
      const data = metrics[item.id];
      if (!data) return '<div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">داده‌ای برای این شاخص در گزارش فعلی موجود نیست.</div>';
      const rows = Object.entries(data).filter(([key,value]) => key !== "interpretation" && value !== null && value !== undefined);
      return `<div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
        <b style="display:block;margin-bottom:10px">${this.escape(item.label)}</b>
        ${rows.map(([key,value]) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid #202633;font-size:12px"><span style="opacity:.7">${this.escape(labels[key] || key)}</span><b>${this.escape(String(value))}</b></div>`).join("")}
        <div style="font-size:11px;opacity:.6;margin-top:10px;line-height:1.8">${this.escape(data.interpretation || item.description)}</div>
      </div>`;
    }).join("");
  }

  sectionTitle(title) {
    return `<h3 style="margin:0 0 9px;font-size:16px">${this.escape(title)}</h3>`;
  }

  statCard(label, value) {
    return `<div style="padding:12px;background:#101620;border:1px solid #202a38;border-radius:10px"><div style="font-size:11px;opacity:.55">${this.escape(label)}</div><div style="font-size:18px;font-weight:bold;margin-top:5px">${this.escape(String(value))}</div></div>`;
  }

  metricCard(label, value) {
    return this.statCard(label, this.translateValue(value));
  }

  trainingRecommendations(data) {
    if (!data?.recommendations?.length) {
      return `<div style="padding:14px;background:#101620;border-radius:10px;opacity:.65">بر اساس داده فعلی، پیشنهاد تمرینی مشخصی تولید نشده است.</div>`;
    }

    return data.recommendations.map(item => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #202633">
        <div>
          <div style="font-weight:bold">${this.escape(item.label)}</div>
          <div style="opacity:.55;font-size:11px;margin-top:4px">
            ${this.escape(item.targetId)} · سطح پیشنهادی ${this.escape(String(item.suggestedLevel ?? 1))} · نیازمند بررسی متخصص
          </div>
        </div>
        <button data-training-target="${this.escape(item.targetId)}" data-training-suggested-level="${this.escape(String(item.suggestedLevel ?? 1))}">انتخاب</button>
      </div>
    `).join("");
  }

  bindTrainingButtons() {
    this.root?.querySelectorAll("[data-training-target]").forEach(button => {
      button.onclick = () => {
        const targetId = button.getAttribute("data-training-target");
        const suggestedLevel = Number(button.getAttribute("data-training-suggested-level"));
        if (!targetId) return;
        if (this.pendingAssignments.some(i => i.targetId === targetId) || this.trainingPlan?.assignments?.some(i => i.targetId === targetId)) return;

        try {
          const temp = this.trainingPlan || createTrainingPlan({
            playerCode: this.session.getPlayerCode(),
            sourceSessionId: this.session.getSessionId()
          });
          const next = addTrainingAssignment(temp, {
            targetId,
            level: Number.isFinite(suggestedLevel) ? suggestedLevel : 1,
            assignedBy: "specialist"
          });
          const added = next.assignments.find(i => i.targetId === targetId);
          if (added) this.pendingAssignments.push(added);
          this.refreshTrainingPlan();
        } catch (error) {
          console.warn("PsychGame pending training assignment failed", error);
          alert("افزودن هدف تمرینی ناموفق بود.");
        }
      };
    });
  }

  bindTrainingLevelSelectors() {
    this.root?.querySelectorAll("[data-training-level]").forEach(select => {
      select.onchange = () => {
        const targetId = select.getAttribute("data-training-level");
        const level = Number(select.value);
        if (!targetId || !Number.isFinite(level)) return;

        if (this.pendingAssignments.some(i => i.targetId === targetId)) {
          this.pendingAssignments = this.pendingAssignments.map(i =>
            i.targetId === targetId
              ? { ...i, level, levelChangedBy: "specialist", levelChangedAt: new Date().toISOString() }
              : i
          );
        } else {
          this.trainingPlan = setTrainingAssignmentLevel(this.trainingPlan, targetId, level);
          this.saveTrainingPlan();
        }
        this.refreshTrainingPlan();
      };
    });
  }

  bindApproveButton() {
    const button = this.root?.querySelector("#pg-approve-training");
    if (!button) return;

    button.onclick = () => {
      if (!this.pendingAssignments.length) return;

      if (!this.trainingPlan) {
        this.trainingPlan = createTrainingPlan({
          playerCode: this.session.getPlayerCode(),
          sourceSessionId: this.session.getSessionId()
        });
      }

      for (const assignment of this.pendingAssignments) {
        this.trainingPlan = addTrainingAssignment(this.trainingPlan, {
          ...assignment,
          assignedBy: "specialist"
        });
      }

      this.trainingPlan = {
        ...this.trainingPlan,
        status: "APPROVED",
        approvedAt: new Date().toISOString(),
        approvedBy: "specialist",
        auditLog: [
          ...(this.trainingPlan.auditLog || []),
          { action: "APPROVE_PLAN", by: "specialist", at: new Date().toISOString() }
        ]
      };

      this.pendingAssignments = [];
      this.saveTrainingPlan();
      this.refreshTrainingPlan();
      alert("برنامه تمرینی تأیید شد.");
    };
  }

  trainingPlanView() {
    const assignments = [...(this.trainingPlan?.assignments || []), ...this.pendingAssignments];

    if (!assignments.length) {
      return `<div style="padding:14px;background:#101620;border-radius:10px;opacity:.6">هنوز هدفی توسط متخصص انتخاب نشده است.</div>`;
    }

    return assignments.map(item => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid #202633">
        <div>
          <b>${this.escape(item.targetId)}</b>
          <span style="opacity:.65;margin-right:8px">
            · ${this.pendingAssignments.some(p => p.targetId === item.targetId) ? "در انتظار تأیید" : (this.trainingPlan?.status === "APPROVED" ? "تأییدشده توسط متخصص" : "ذخیره‌شده")}
          </span>
        </div>
        <select data-training-level="${this.escape(item.targetId)}">
          ${Array.from({length:TRAINING_TARGETS[item.targetId]?.progression?.length || 1},(_,i)=>{
            const level=i+1;
            return `<option value="${level}" ${level===Number(item.level)?"selected":""}>سطح ${level}</option>`;
          }).join("")}
        </select>
      </div>
    `).join("");
  }

  refreshTrainingPlan() {
    const block = this.root?.querySelector("#pg-training-plan");
    if (!block) return;
    block.innerHTML = this.trainingPlanView();
    this.bindTrainingLevelSelectors();

    const button = this.root?.querySelector("#pg-approve-training");
    if (button) button.disabled = !this.pendingAssignments.length;
  }

  saveTrainingPlan() {
    this.session.saveTrainingPlan(this.trainingPlan);
  }

  formatDuration(ms) {
    if (!Number.isFinite(ms)) return "—";
    const seconds = Math.max(0, Math.round(ms / 1000));
    if (seconds < 60) return `${seconds} ثانیه`;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return `${minutes} دقیقه ${rest ? rest + " ثانیه" : ""}`.trim();
  }

  translateValue(value) {
    const map = {
      HIGH: "بالا",
      MODERATE: "متوسط",
      LOW: "پایین",
      OBSERVED: "مشاهده شد",
      NOT_OBSERVED: "مشاهده نشد",
      SHORT: "کوتاه",
      LONG: "طولانی"
    };
    return map[value] || (value == null || value === "" ? "مشاهده‌نشده" : String(value));
  }

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&":"&amp;",
      "<":"&lt;",
      ">":"&gt;",
      "\"":"&quot;",
      "'":"&#39;"
    }[c]));
  }
}
