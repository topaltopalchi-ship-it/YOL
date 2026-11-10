import { SpecialistReport } from "../psychology/SpecialistReport.js";
import { createTrainingPlan, addTrainingAssignment, setTrainingAssignmentLevel } from "../training/TrainingAssignment.js";
import { TRAINING_TARGETS } from "../training/TrainingTargets.js";

export class SpecialistPanel {
  constructor(session) {
    this.session = session;
    this.root = null;
    this.trainingPlan = this.session.getTrainingPlan();
    this.pendingAssignments = [];
    this.report = null;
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
      fontFamily: "Arial, sans-serif",
      direction: "ltr",
      overflow: "auto",
      padding: "18px",
      boxSizing: "border-box"
    });

    root.innerHTML = `
      <div style="max-width:1180px;margin:auto">
        <header style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px">
          <div>
            <div style="font-size:12px;opacity:.55">PsychGame</div>
            <h2 style="margin:4px 0">Specialist Dashboard</h2>
            <div style="font-size:12px;opacity:.65">Session Report and Training Plan</div>
          </div>
          <button id="pg-specialist-close" style="padding:10px 16px">Close</button>
        </header>

        <div id="pg-specialist-body"></div>
      </div>
    `;

    document.body.appendChild(root);
    this.root = root;

    root.querySelector("#pg-specialist-close").onclick = () => this.close();

    const body = root.querySelector("#pg-specialist-body");
    body.innerHTML = this.renderDashboard(recommendations);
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
        ${this.statCard("Player ID", r.playerCode || "—")}
        ${this.statCard("Events", r.eventCount ?? 0)}
        ${this.statCard("Completed Rooms", completed + " / 20")}
        ${this.statCard("Session Duration", duration)}
        ${this.statCard("Decisions", r.decisionCount ?? 0)}
        ${this.statCard("First Decision", firstDecision)}
      </div>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("Behavioral Indicators")}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
          ${this.metricCard("Exploration", analysis.exploration)}
          ${this.metricCard("Risk-Taking", analysis.riskTaking)}
          ${this.metricCard("Persistence", analysis.persistence)}
          ${this.metricCard("Strategy Change", analysis.strategyChange)}
          ${this.metricCard("Decision Time", analysis.decisionLatency)}
          ${this.metricCard("Help-Seeking", analysis.helpSeeking)}
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("Room Progress")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          <div style="margin-bottom:10px">Recorded Path: <b>${this.escape((r.path || []).join(" ← ") || "Not recorded")}</b></div>
          <div style="display:flex;flex-wrap:wrap;gap:7px">
            ${Array.from({length:20},(_,i)=>{
              const id=`ROOM_${String(i+1).padStart(2,"0")}`;
              const done=(r.completedRooms||[]).includes(id);
              return `<span style="padding:6px 9px;border-radius:7px;background:${done ? "#173d2c" : "#242b36"};font-size:12px">${id} · ${done ? "Complete" : "Not Recorded / Incomplete"}</span>`;
            }).join("")}
          </div>
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("Descriptive Summary")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          ${this.narrativeSummary(analysis).map(x=>`<div style="margin:7px 0">• ${this.escape(x)}</div>`).join("")}
          <div style="margin-top:12px;font-size:11px;opacity:.55">${this.escape("This report describes gameplay observations only and is not a clinical diagnosis.")}</div>
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("Assessment Results: Rooms 09–20")}
        ${this.assessmentSummary(r.behavioralAssessment)}
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("Data Quality")}
        <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
          <div>Observed Rooms: <b>${(quality.observedRooms || []).join(", ") || "—"}</b></div>
          <div style="margin-top:6px">Missing Rooms: <b>${(quality.missingRooms || []).join(", ") || "None"}</b></div>
          <div style="margin-top:6px;opacity:.7">${this.escape(quality.note || "")}</div>
        </div>
      </section>

      <section style="margin-bottom:16px">
        ${this.sectionTitle("Training Recommendations for Specialist Review")}
        <div>${this.trainingRecommendations(recommendations)}</div>
      </section>

      <section>
        ${this.sectionTitle("Selected Training Plan")}
        <div id="pg-training-plan">${this.trainingPlanView()}</div>
        <div style="margin-top:14px;display:flex;gap:10px;align-items:center">
          <button id="pg-approve-training" ${this.pendingAssignments.length ? "" : "disabled"}>Approve Training Plan</button>
          <span style="font-size:11px;opacity:.55">Final approval must be provided by a specialist.</span>
        </div>
      </section>
    `;
  }

  crossRoomSummary(data) {
    if (!data) return "";
    const percent = value => value === null || value === undefined ? "—" : this.escape(String(value) + "%");
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin:10px 0 14px">
        <div style="padding:10px;background:#151f2b;border-radius:8px">Clue Review Rate: <b>${percent(data.evidenceReviewRatePercent)}</b></div>
        <div style="padding:10px;background:#151f2b;border-radius:8px">Choice Revision Rate: <b>${percent(data.choiceRevisionRatePercent)}</b></div>
        <div style="padding:10px;background:#151f2b;border-radius:8px">Choice Switches: <b>${this.escape(String(data.totalChoiceSwitches || 0))}</b></div>
      </div>
      <div style="font-size:11px;opacity:.6;margin-bottom:8px">${this.escape("Cross-room patterns describe actions in these tasks only; they are not personality traits or clinical findings.")}</div>`;
  }

  assessmentSummary(data) {
    if (!data) return `<div style="padding:14px;background:#101620;border-radius:10px;opacity:.7">No assessment data for the 12 new rooms is available in this session.</div>`;
    const confidence = value => ({ HIGH: "High", MODERATE: "Moderate", LOW: "Low", NOT_AVAILABLE: "Not Available" }[value] || "Unknown");
    const dimensions = Object.values(data.dimensions || {});
    return `
      <div style="padding:14px;background:#101620;border:1px solid #202a38;border-radius:10px">
        <div style="margin-bottom:10px">Rooms with Data: <b>${data.observedRoomCount || 0} of 12</b> · Scored events: <b>${data.scoredEventCount || 0}</b></div>
        <div style="font-size:11px;opacity:.7;margin-bottom:10px">The 0–100 score reflects task completion only (clue review and decision recording). It does not rate the morality of a choice or a personality trait.</div>
        ${this.crossRoomSummary(data.crossRoomPatterns)}
        ${this.dimensionChart(dimensions)}\n        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px">
          ${dimensions.map(item => `
            <div style="padding:10px;border:1px solid #283342;border-radius:8px">
              <div style="font-weight:bold">${this.escape(item.label || "Dimension")}</div>
              <div style="font-size:20px;margin:5px 0">${item.score === null || item.score === undefined ? "—" : this.escape(String(item.score) + " / 100")}</div>
              <div style="font-size:11px;opacity:.65">Confidence based on sample size: ${confidence(item.confidence)} · ${item.scoredEventCount || 0} events</div>
            </div>`).join("")}
        </div>
        <div style="font-size:11px;opacity:.6;margin-top:12px;line-height:1.8">${(data.limitations || []).map(x => this.escape(x)).join("<br>")}</div>
      </div>`;
  }


  dimensionChart(dimensions) {
    const rows = dimensions.filter(item => Number.isFinite(item.score)).map(item => {
      const value = Math.max(0, Math.min(100, Number(item.score)));
      return `<div style="display:grid;grid-template-columns:minmax(120px,1fr) 3fr 44px;gap:10px;align-items:center;margin:9px 0">
        <span style="font-size:12px">${this.escape(item.label || "Dimension")}</span>
        <div role="img" aria-label="${value} out of 100" style="height:10px;background:#263140;border-radius:8px;overflow:hidden"><div style="width:${value}%;height:100%;background:#7ba6c9;border-radius:8px"></div></div>
        <b style="font-size:12px;text-align:right">${value}%</b></div>`;
    }).join("");
    return rows ? `<div style="margin:14px 0;padding:12px;background:#0d141e;border:1px solid #253143;border-radius:9px"><div style="font-weight:bold;margin-bottom:8px">Task Completion by Dimension</div>${rows}<div style="font-size:10px;opacity:.55;margin-top:8px">Only observed task-completion scores are shown. Missing values are not treated as zero.</div></div>` : "";
  }

  narrativeSummary(analysis) {
    const lines = [];
    const levels = { HIGH: "high", MODERATE: "moderate", LOW: "low" };
    if (analysis.exploration) lines.push(`Exploration in the recorded tasks was ${levels[analysis.exploration] || String(analysis.exploration).toLowerCase()}.`);
    if (analysis.persistence) lines.push(`Retry behavior after setbacks was recorded as ${levels[analysis.persistence] || String(analysis.persistence).toLowerCase()}.`);
    if (analysis.strategyChange === "OBSERVED") lines.push("A change in interaction pattern after a failure event was observed.");
    if (analysis.helpSeeking === "OBSERVED") lines.push("At least one help-seeking event was recorded.");
    if (analysis.decisionLatency && analysis.decisionLatency !== "NOT_OBSERVED") lines.push(`The first measured decision latency was classified as ${String(analysis.decisionLatency).toLowerCase()}.`);
    if (!lines.length) lines.push("There is not enough recorded evidence to generate a descriptive summary.");
    return lines;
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
      return `<div style="padding:14px;background:#101620;border-radius:10px;opacity:.65">No specific training recommendation was generated from the available data.</div>`;
    }

    return data.recommendations.map(item => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #202633">
        <div>
          <div style="font-weight:bold">${this.escape(item.label)}</div>
          <div style="opacity:.55;font-size:11px;margin-top:4px">
            ${this.escape(item.targetId)} · Suggested level ${this.escape(String(item.suggestedLevel ?? 1))} · Requires specialist review
          </div>
        </div>
        <button data-training-target="${this.escape(item.targetId)}" data-training-suggested-level="${this.escape(String(item.suggestedLevel ?? 1))}">Add</button>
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
          alert("Could not add the training target.");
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
      alert("Training plan approved.");
    };
  }

  trainingPlanView() {
    const assignments = [...(this.trainingPlan?.assignments || []), ...this.pendingAssignments];

    if (!assignments.length) {
      return `<div style="padding:14px;background:#101620;border-radius:10px;opacity:.6">No training targets have been selected yet.</div>`;
    }

    return assignments.map(item => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid #202633">
        <div>
          <b>${this.escape(item.targetId)}</b>
          <span style="opacity:.65;margin-right:8px">
            · ${this.pendingAssignments.some(p => p.targetId === item.targetId) ? "Pending approval" : (this.trainingPlan?.status === "APPROVED" ? "Approved by specialist" : "Saved")}
          </span>
        </div>
        <select data-training-level="${this.escape(item.targetId)}">
          ${Array.from({length:TRAINING_TARGETS[item.targetId]?.progression?.length || 1},(_,i)=>{
            const level=i+1;
            return `<option value="${level}" ${level===Number(item.level)?"selected":""}>Level ${level}</option>`;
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
    if (seconds < 60) return `${seconds} sec`;
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return `${minutes} min ${rest ? rest + " sec" : ""}`.trim();
  }

  translateValue(value) {
    const map = {
      HIGH: "High",
      MODERATE: "Moderate",
      LOW: "Low",
      OBSERVED: "Observed",
      NOT_OBSERVED: "Not observed",
      SHORT: "Short",
      LONG: "Long"
    };
    return map[value] || (value == null || value === "" ? "Not observed" : String(value));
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
