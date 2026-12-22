import { BehaviorTracker } from "../psychology/BehaviorTracker.js";
import { BehaviorAnalyzer } from "../psychology/BehaviorAnalyzer.js";
import { SpecialistReport } from "../psychology/SpecialistReport.js";
import { buildTrainingRecommendations } from "../training/TrainingRecommendations.js";
import { PsychGameConfig } from "../config/PsychGameConfig.js";

export class SessionManager {
  constructor() {
    this.tracker = new BehaviorTracker();
    this.tracker.setEnabled(PsychGameConfig.dataCollectionEnabled);
    this.analyzer = new BehaviorAnalyzer();
    this.playerCode = this.resolvePlayerCode();
    this.sessionStart = new Date().toISOString();
    // Consent is opt-in: telemetry stays disabled until the player explicitly accepts.\n    this.playerConsent = false;
    this.storageKey = `psychgame_${this.playerCode}`;
    this.trainingPlanKey = `psychgame_training_${this.playerCode}`;
    this.lastRemoteUpload = 0;
    this.completedUploadStarted = false;
    this.remoteUploadPromise = null;
    this.tracker.onEvent = () => this.saveSession();
    window.addEventListener("pagehide", () => this.saveSession());
    window.addEventListener("psychgame-training-phase-completed", () => this.saveSession({ completed: true }));
    window.addEventListener("psychgame-training-room-complete", (event) => {
      if (event?.detail?.trainingResult) this.saveSession({ completed: true });
    });
  }

  resolvePlayerCode() {
    try {
      const params = new URLSearchParams(window.location.search);
      const requested = String(params.get("patientCode") || params.get("p") || "").trim().toUpperCase();
      if (requested && /^[A-Z0-9_-]{4,64}$/.test(requested)) {
        localStorage.setItem("psychgame_patient_code_v1", requested);
        return requested;
      }
      const stored = String(localStorage.getItem("psychgame_patient_code_v1") || "").trim().toUpperCase();
      if (stored && /^[A-Z0-9_-]{4,64}$/.test(stored)) return stored;
    } catch (_) {}
    return this.generatePlayerCode();
  }

  generatePlayerCode() {
    const key = "psychgame_player_code_v1";
    try {
      const existing = localStorage.getItem(key);
      if (existing) return existing;
      const code = `PLAYER-${Math.floor(10000 + Math.random() * 90000)}`;
      localStorage.setItem(key, code);
      return code;
    } catch (_) {
      return `PLAYER-${Math.floor(10000 + Math.random() * 90000)}`;
    }
  }

  setConsent(value = true) { this.playerConsent = Boolean(value) && PsychGameConfig.dataCollectionEnabled; this.tracker.setEnabled(this.playerConsent); if (this.playerConsent) this.saveSession(); }
  hasConsent() { return this.playerConsent; }
  getConsentPromise() { return Promise.resolve(this.playerConsent); }
  getPlayerCode() { return this.playerCode; }
  getSessionId() { return this.tracker.getSessionId(); }
  getTracker() { return this.tracker; }

  getAnalysis() { this.analyzer = new BehaviorAnalyzer(this.tracker.getEvents()); return this.analyzer.getReport(); }
  getPhase1Profile() { return this.analyzer.buildPhase1Profile(); }

  getTrainingRecommendations() {
    const analysis = this.getAnalysis();
    const phase1Profile = this.getPhase1Profile();
    const report = SpecialistReport.build({playerCode:this.playerCode,sessionId:this.getSessionId(),sessionStart:this.sessionStart,events:this.tracker.getEvents(),analysis,phase1Profile});
    return buildTrainingRecommendations({...report,playerCode:this.playerCode,sessionId:this.getSessionId(),phase1Profile});
  }

  getTrainingPlan() {
    try {
      const raw = localStorage.getItem(this.trainingPlanKey);
      if (!raw) return null;
      const plan = JSON.parse(raw);
      if (!plan || plan.playerCode !== this.playerCode) return null;
      return plan;
    } catch (_) { return null; }
  }

  saveTrainingPlan(plan) {
    if (!plan || plan.playerCode !== this.playerCode) return false;
    try {
      localStorage.setItem(this.trainingPlanKey, JSON.stringify(plan));
      this.saveSession();
      return true;
    } catch (_) { return false; }
  }

  isTrainingPlanApproved() {
    return this.getTrainingPlan()?.status === "APPROVED" && this.getTrainingPlan()?.approvedBy === "specialist";
  }

  getTrainingResult() {
    try { const raw=localStorage.getItem(`psychgame_training_results_${this.playerCode}`); return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
  }

  getTrainingProgress() {
    try {
      const runtimeKey=`psychgame_training_runtime_${this.playerCode}`;
      const recoveryKey=`psychgame_training_recovery_${this.playerCode}`;
      const raw=sessionStorage.getItem(runtimeKey)||localStorage.getItem(recoveryKey);
      if(!raw)return null;
      const runtime=JSON.parse(raw);
      return {sessionId:runtime?.sessionId??null,startedAt:runtime?.startedAt??null,roomId:runtime?.roomId??null,assignments:Array.isArray(runtime?.assignments)?runtime.assignments.map(item=>({targetId:item.targetId,level:item.level,attempts:item.attempts||0,successes:item.successes||0,failures:item.failures||0,completed:Boolean(item.completed),exhausted:Boolean(item.exhausted),aborted:Boolean(item.aborted)})):[]};
    } catch (_) { return null; }
  }

  getTrainingConsistency() {
    const result=this.getTrainingResult(); const progress=this.getTrainingProgress();
    if(!result)return {status:"running",consistent:true,mismatches:[]};
    if(!progress)return {status:"missing_runtime",consistent:false,mismatches:["runtime"]};
    const mismatches=[]; if(result.trainingSessionId&&progress.sessionId!==result.trainingSessionId)mismatches.push("sessionId");
    const resultAssignments=Array.isArray(result.assignments)?result.assignments:[]; const runtimeAssignments=Array.isArray(progress.assignments)?progress.assignments:[];
    if(resultAssignments.length!==runtimeAssignments.length)mismatches.push("assignmentCount");
    const runtimeByTarget=new Map(runtimeAssignments.map(item=>[item.targetId,item]));
    for(const expected of resultAssignments){const actual=runtimeByTarget.get(expected.targetId);if(!actual){mismatches.push(`assignment:${expected.targetId}`);continue;}for(const field of ["targetId","level","attempts","successes","failures","completed","exhausted","aborted"]){if(actual[field]!==expected[field]){mismatches.push(`assignment:${expected.targetId}:${field}`);break;}}}
    return {status:result.status||"completed",consistent:mismatches.length===0,mismatches};
  }

  getSessionData() {
    return {playerCode:this.playerCode,sessionId:this.getSessionId(),sessionStart:this.sessionStart,consent:this.playerConsent,events:this.tracker.getEvents(),analysis:this.getAnalysis(),phase1Profile:this.getPhase1Profile(),trainingRecommendations:this.getTrainingRecommendations(),trainingPlan:this.getTrainingPlan(),trainingPlanApproved:this.isTrainingPlanApproved(),trainingResult:this.getTrainingResult(),trainingProgress:this.getTrainingProgress(),trainingConsistency:this.getTrainingConsistency()};
  }

  getReport(){return SpecialistReport.build(this.getSessionData());}
  saveSession({completed=false}={}) {
    if (!PsychGameConfig.dataCollectionEnabled || !this.playerConsent) return;
    try {
      const data = this.getSessionData();
      localStorage.setItem(this.storageKey, JSON.stringify(data));
      // Keep a small history on this device only; no remote upload is performed.
      try {
        const historyKey = "yol_local_sessions_v1";
        let history = [];
        try {
          const parsed = JSON.parse(localStorage.getItem(historyKey) || "[]");
          if (Array.isArray(parsed)) history = parsed;
        } catch {}
        const item = { ...data, completed: Boolean(completed) };
        const existing = history.findIndex((entry) => entry?.sessionId === data.sessionId && entry?.playerCode === data.playerCode);
        if (existing >= 0) history[existing] = item;
        else history.push(item);
        localStorage.setItem(historyKey, JSON.stringify(history.slice(-20)));
      } catch (historyError) {
        console.warn("YOL local session history could not be saved", historyError);
      }
    } catch(error) {
      console.warn("PsychGame session save failed", error);
    }
  }
  resetTrainingUploadState(){this.completedUploadStarted=false;this.lastRemoteUpload=0;}
  async uploadCompletedSession() {
    if (!PsychGameConfig.dataCollectionEnabled || !this.playerConsent) {
      return { skipped: true, reason: "consent-not-granted" };
    }

    this.saveSession({ completed: true });

    if (!PsychGameConfig.dataUploadEnabled) {
      return { saved: true, localOnly: true, reason: "remote-upload-disabled" };
    }
    if (!PsychGameConfig.apiUrl) {
      return { saved: true, localOnly: true, reason: "api-url-not-configured" };
    }
    if (this.completedUploadStarted) {
      return { saved: true, uploaded: true, duplicate: true };
    }
    if (this.remoteUploadPromise) return this.remoteUploadPromise;

    this.remoteUploadPromise = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const headers = { "Content-Type": "application/json" };
        if (PsychGameConfig.authorToken) {
          headers.Authorization = `Bearer ${PsychGameConfig.authorToken}`;
        }
        const response = await fetch(`${PsychGameConfig.apiUrl}/api/sessions`, {
          method: "POST",
          headers,
          body: JSON.stringify({ report: this.getReport(), completed: true }),
          credentials: "omit",
          signal: controller.signal
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(payload.error || `Session upload failed (HTTP ${response.status})`);
          error.status = response.status;
          throw error;
        }
        this.completedUploadStarted = true;
        return { saved: true, uploaded: true, id: payload.id || this.getSessionId() };
      } catch (error) {
        console.warn("[YOL] Completed session upload failed; local copy was preserved.", error);
        return {
          saved: true,
          uploaded: false,
          reason: error?.name === "AbortError" ? "upload-timeout" : "upload-failed",
          status: Number(error?.status) || null
        };
      } finally {
        clearTimeout(timeout);
        this.remoteUploadPromise = null;
      }
    })();

    return this.remoteUploadPromise;
  }
  exportSession(){return JSON.stringify(this.getReport(),null,2);}
}
