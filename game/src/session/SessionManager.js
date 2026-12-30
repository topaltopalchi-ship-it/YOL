import { BehaviorTracker } from "../psychology/BehaviorTracker.js";
import { BehaviorAnalyzer } from "../psychology/BehaviorAnalyzer.js";
import { SpecialistReport } from "../psychology/SpecialistReport.js";
import { PsychGameConfig } from "../config/PsychGameConfig.js";

export class SessionManager {
  constructor() {
    this.tracker = new BehaviorTracker();
    this.context = null;
    this.interruptions = [];
    this.visibilityStartedAt = null;
    this.analyzer = new BehaviorAnalyzer();
    this.playerCode = this.resolvePlayerCode();
    this.sessionStart = new Date().toISOString();
    // One seed per session reproduces every randomized task schedule for review.
    this.assessmentSeed = this.tracker.getSessionId();
    // Consent is opt-in: telemetry stays disabled until the player explicitly accepts.
    this.playerConsent = false;
    this.storageKey = `psychgame_${this.playerCode}`;
    this.lastRemoteUpload = 0;
    this.completedUploadStarted = false;
    this.remoteUploadPromise = null;
    this.remoteUploadController = null;
    this.localSessionDeleted = false;
    this.tracker.onEvent = () => this.saveSession();
    window.addEventListener("pagehide", () => this.saveSession());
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

  setConsent(value = true) {
    this.playerConsent = !this.localSessionDeleted && Boolean(value) && PsychGameConfig.dataCollectionEnabled;
    this.tracker.setEnabled(this.playerConsent);
    if (this.playerConsent) {
      this.captureInterruptions();
      this.saveSession();
    } else {
      // Stop an in-flight transfer as soon as consent is withdrawn.
      this.remoteUploadController?.abort();
      if (this.interruptionListener) document.removeEventListener("visibilitychange", this.interruptionListener);
      this.interruptionListener = null;
      this.visibilityStartedAt = null;
    }
  }
  hasConsent() { return this.playerConsent; }
  getConsentPromise() { return Promise.resolve(this.playerConsent); }
  getPlayerCode() { return this.playerCode; }
  getSessionId() { return this.tracker.getSessionId(); }
  getAssessmentSeed() { return this.assessmentSeed; }
  getTracker() { return this.tracker; }

  getAnalysis() { this.analyzer = new BehaviorAnalyzer(this.tracker.getEvents()); return this.analyzer.getReport(); }
  getPhase1Profile() { return this.analyzer.buildPhase1Profile(); }

  captureContext() {
    const sessionDate = new Date().toISOString();
    let device = "unknown";
    let inputMethods = [];
    try {
      const ua = String(navigator.userAgent || "");
      const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 1);
      device = mobile ? "touch_device" : "desktop_device";
      if (navigator.userAgent.includes("Firefox")) inputMethods = ["keyboard", "mouse"];
      else if (navigator.userAgent.includes("Chrome") || navigator.userAgent.includes("Safari")) inputMethods = ["keyboard", "mouse", "touch"];
      else inputMethods = ["keyboard"];
      if (mobile) inputMethods = ["touch", "keyboard"];
    } catch (_) {}
    const language = typeof navigator.language === "string" ? navigator.language : null;
    const display = (() => {
      try {
        if (typeof window.devicePixelRatio !== "number") return null;
        return Math.round(window.innerWidth * window.devicePixelRatio) + "x" + Math.round(window.innerHeight * window.devicePixelRatio) + (" (" + window.innerWidth + "x" + window.innerHeight + " CSS px, dpr " + window.devicePixelRatio + ")");
      } catch (_) { return null; }
    })();
    return {
      sessionDate,
      device,
      language,
      displayPixels: display,
      inputMethods,
      browserContextNote: "Device, language and display size are recorded from the browser at report time. Input-method timing and interruptions are recorded only when events occur."
    };
  }

  captureInterruptions() {
    // Interruption metadata is collected only after explicit opt-in consent.
    if (!this.playerConsent || this.interruptionListener) return;
    this.interruptionListener = () => {
      if (document.visibilityState === "hidden") {
        this.visibilityStartedAt = performance.now();
      } else if (this.visibilityStartedAt !== null) {
        this.interruptions.push({
          eventIndex: null,
          type: "SESSION_TAB_HIDDEN",
          hiddenDurationMs: Math.round(performance.now() - this.visibilityStartedAt),
          at: new Date().toISOString()
        });
        this.visibilityStartedAt = null;
        this.saveSession();
      }
    };
    document.addEventListener("visibilitychange", this.interruptionListener);
  }

  getSessionData() {
    this.context = this.context || this.captureContext();
    return {playerCode:this.playerCode,sessionId:this.getSessionId(),sessionStart:this.sessionStart,sessionDate:this.context?.sessionDate ?? this.sessionStart,consent:this.playerConsent,device:this.context?.device ?? null,language:this.context?.language ?? null,displayPixels:this.context?.displayPixels ?? null,inputMethods:this.context?.inputMethods ?? [],browserContextNote:this.context?.browserContextNote ?? null,interruptions:this.interruptions,events:this.tracker.getEvents(),analysis:this.getAnalysis(),phase1Profile:this.getPhase1Profile()};
  }

  getReport(){return SpecialistReport.build(this.getSessionData());}
  saveSession({completed=false}={}) {
    if (!PsychGameConfig.dataCollectionEnabled || !this.playerConsent || this.localSessionDeleted) return;
    try {
      this.context = this.context || this.captureContext();

      const data = this.getSessionData();
      localStorage.setItem(this.storageKey, JSON.stringify(data));
      // Keep a small history on this device even when remote upload is enabled.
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
  deleteLocalSessionData() {
    // This removes only this session's browser copies; it cannot erase a remote upload.
    this.remoteUploadController?.abort();
    this.playerConsent = false;
    this.tracker.setEnabled(false);
    this.tracker.events.length = 0;
    this.interruptions = [];
    this.context = null;
    this.localSessionDeleted = true;
    const sessionId = this.getSessionId();
    let deletedCurrent = false;
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        try {
          const stored = JSON.parse(raw);
          if (stored?.sessionId === sessionId && stored?.playerCode === this.playerCode) {
            localStorage.removeItem(this.storageKey);
            deletedCurrent = true;
          }
        } catch {
          // Do not remove an unreadable record whose ownership cannot be verified.
        }
      }
      const historyKey = "yol_local_sessions_v1";
      const rawHistory = localStorage.getItem(historyKey);
      let deletedHistory = false;
      if (rawHistory !== null) {
        const history = JSON.parse(rawHistory);
        if (Array.isArray(history)) {
          const filtered = history.filter((entry) =>
            !(entry?.sessionId === sessionId && entry?.playerCode === this.playerCode)
          );
          deletedHistory = filtered.length !== history.length;
          if (deletedHistory) localStorage.setItem(historyKey, JSON.stringify(filtered));
        }
      }
      return { success: true, localOnly: true, deletedCurrent, deletedHistory };
    } catch (error) {
      console.warn("YOL local session deletion failed", error);
      return { success: false, localOnly: true, deletedCurrent, error: "local-storage-error" };
    }
  }

  async uploadCompletedSession() {
    if (this.localSessionDeleted) return { skipped: true, reason: "local-session-deleted" };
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
      this.remoteUploadController = controller;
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
        if (!this.playerConsent) {
          return { saved: true, uploaded: false, reason: "consent-revoked" };
        }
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
          reason: !this.playerConsent ? "consent-revoked" : error?.name === "AbortError" ? "upload-timeout" : "upload-failed",
          status: Number(error?.status) || null
        };
      } finally {
        clearTimeout(timeout);
        if (this.remoteUploadController === controller) this.remoteUploadController = null;
        this.remoteUploadPromise = null;
      }
    })();

    return this.remoteUploadPromise;
  }
  exportSession(){return JSON.stringify(this.getReport(),null,2);}
}
