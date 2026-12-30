import { SpecialistReport } from "../psychology/SpecialistReport.js";

export class SpecialistPanel {
  constructor(session) {
    this.session = session;
    this.root = null;
    this.report = null;
  }

  open() {
    if (this.root) return;
    this.report = SpecialistReport.build(this.session.getSessionData());
    const root = document.createElement("div");
    root.id = "pg-specialist-panel";
    Object.assign(root.style, {
      position: "fixed", inset: "0", zIndex: "20000",
      background: "#070a10", color: "#eef2f7",
      fontFamily: "Arial, sans-serif", direction: "ltr",
      overflow: "auto", padding: "18px", boxSizing: "border-box"
    });
    root.innerHTML = `
      <main style="max-width:1180px;margin:auto">
        <header style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px">
          <div>
            <div style="font-size:12px;opacity:.55">YOL · Specialist Workspace</div>
            <h2 style="margin:4px 0">Assessment Report</h2>
            <div style="font-size:12px;opacity:.65">Read-only descriptive observations · No treatment plan</div>
          </div>
          <button id="pg-specialist-close" type="button" style="padding:10px 16px">Close</button>
        </header>
        <div id="pg-specialist-body"></div>
      </main>`;
    document.body.appendChild(root);
    this.root = root;
    root.querySelector("#pg-specialist-close").onclick = () => this.close();
    root.querySelector("#pg-specialist-body").innerHTML = this.renderDashboard();
  }

  close() {
    this.root?.remove();
    this.root = null;
  }

  renderDashboard() {
    const report = this.report || {};
    const english = report.specialistReportEn || {};
    const quality = report.dataQuality || {};
    const allRoomRows = (english.roomObservations || []).map(room => `
      <tr><td>${this.escape(room.roomId)}</td><td>${room.observed ? "Observed" : "Not observed"}</td><td>${room.completed ? "Completed" : "Incomplete"}</td><td>${this.escape(room.eventCount ?? 0)}</td><td>${this.escape(room.durationMs ?? "—")}</td></tr>`).join("");
    const roomRows = Object.entries(report.assessmentRoomSummary || {}).map(([roomId, room]) => {
      const modality = room.inputModalityCounts || {};
      const hasModality = Object.values(modality).some(count => Number(count) > 0);
      const modalitySummary = hasModality
        ? `K ${modality.keyboard || 0} · M ${modality.mouse || 0} · T ${modality.touch || 0} · P ${modality.pen || 0} · B ${modality.browserSmoke || 0} · ? ${modality.unknown || 0}`
        : "—";
      const interruption = room.responseInhibitionSummary || {};
      const interruptionSummary = roomId === "ROOM_15"
        ? `${interruption.interruptedTrialCount || 0} / ${interruption.invalidatedTrialCount || 0}`
        : "—";
      return `
      <tr>
        <td>${this.escape(roomId)}</td>
        <td>${this.escape(room.investigationArea || "—")}</td>
        <td>${this.escape((room.taskTypes || []).join(", ") || "—")}</td>
        <td>${this.escape(room.responseCount ?? 0)}</td>
        <td>${this.escape(room.correctResponses ?? "—")}</td>
        <td>${this.escape(room.withheldResponses ?? 0)}</td>
        <td>${this.escape(room.recheckCount ?? 0)}</td>
        <td>${this.escape(room.meanResponseLatencyMs ?? "—")}</td>
        <td>${this.escape(modalitySummary)}</td>
        <td>${this.escape(interruptionSummary)}</td>
        <td>${this.escape(room.completionStatus || "not_observed")}</td>
      </tr>`;
    }).join("");

    return `
      <section style="padding:14px;border:1px solid #334155;border-radius:10px;margin-bottom:14px">
        <h3 style="margin-top:0">${this.escape(english.title || "YOL Specialist Assessment Report")}</h3>
        <p>${this.escape(english.purpose || "Structured description of observed task behavior.")}</p>
        <p style="color:#f3c77a;line-height:1.7">${this.escape(english.interpretationBoundary || "Not a diagnosis; clinical review is required.")}</p>
        <ul style="line-height:1.7;color:#cbd5e1">${(english.scopeLimitations || []).map(item => `<li>${this.escape(item)}</li>`).join("")}</ul>
        <div>Patient code: <b>${this.escape(report.playerCode || "—")}</b></div>
        <div>Session ID: <b>${this.escape(report.sessionId || "—")}</b></div>
        <div>Events: <b>${this.escape(report.eventCount ?? 0)}</b></div>
        <div>Completed rooms: <b>${this.escape((report.completedRooms || []).length)} / 20</b></div>
      </section>
      <section style="padding:14px;border:1px solid #334155;border-radius:10px;margin-bottom:14px">
        <h3 style="margin-top:0">All 20 rooms · Session coverage</h3>
        <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr><th>Room</th><th>Observed</th><th>Status</th><th>Events</th><th>Duration (ms)</th></tr></thead>
          <tbody>${allRoomRows || '<tr><td colspan="5">No room data recorded.</td></tr>'}</tbody>
        </table></div>
      </section>
      <section style="padding:14px;border:1px solid #334155;border-radius:10px;margin-bottom:14px">
        <h3 style="margin-top:0">Rooms 01–20 · Prototype task observations</h3>
        <p style="line-height:1.7;color:#cbd5e1">${this.escape(english.observedBehavior || "No room observations recorded.")}</p>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead><tr><th>Room</th><th>Investigation area</th><th>Task type</th><th>Responses</th><th>Matched</th><th>Withheld</th><th>Rechecks</th><th>Mean latency (ms)</th><th>Input modality (K/M/T/P/B/?)</th><th>Interrupted / invalidated (Room 15)</th><th>Status</th></tr></thead>
            <tbody>${roomRows || '<tr><td colspan="11">No assessment observations recorded.</td></tr>'}</tbody>
          </table>
        </div>
      </section>
      <section style="padding:14px;border:1px solid #334155;border-radius:10px">
        <h3 style="margin-top:0">Data quality</h3>
        <div>Observed rooms: ${this.escape((quality.observedRooms || []).join(", ") || "—")}</div>
        <div>Missing rooms: ${this.escape((quality.missingRooms || []).join(", ") || "None")}</div>
        <p style="opacity:.7;line-height:1.7">${this.escape(quality.note || "")}</p>
      </section>`;
  }

  escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[character]));
  }
}
