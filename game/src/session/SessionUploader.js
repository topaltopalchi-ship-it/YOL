export class SessionUploader {
  constructor({ endpoint = "", projectId = "", functionId = "yol-api" } = {}) {
    this.endpoint = String(endpoint || "").replace(/\/$/, "");
    this.projectId = String(projectId || "");
    this.functionId = String(functionId || "yol-api");
    this.queueKey = "psychgame_upload_queue_v1";
    this.flushing = false;
    this.uploadChain = Promise.resolve();
    this.pendingUploads = 0;
  }
  isConfigured() { return Boolean(this.endpoint && this.projectId && this.functionId); }
  async requestApi(path, method, body = {}) {
    if (!this.isConfigured()) return { skipped: true, reason: "appwrite-not-configured" };
    const response = await fetch(this.endpoint + "/functions/" + encodeURIComponent(this.functionId) + "/executions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Appwrite-Project": this.projectId },
      body: JSON.stringify({ async: false, method: "POST", path: "/", body: JSON.stringify({ path, method, headers: {}, body }) })
    });
    let execution = {};
    try { execution = await response.json(); } catch {}
    if (!response.ok) throw new Error("Appwrite execution failed: " + response.status);
    let result = {};
    try { result = typeof execution.responseBody === "string" ? JSON.parse(execution.responseBody) : (execution.responseBody || {}); } catch {}
    const status = Number(execution.responseStatusCode || 200);
    if (status < 200 || status >= 300) throw new Error(result.error || ("API request failed: " + status));
    return result;
  }
  upload(report, { completed = false } = {}) {
    const flushBeforeUpload = this.pendingUploads === 0;
    this.pendingUploads += 1;
    const task = async () => {
      try { if (flushBeforeUpload) await this.flushQueue(); return await this._upload(report, { completed }); }
      finally { this.pendingUploads -= 1; }
    };
    this.uploadChain = this.uploadChain.then(task, task);
    return this.uploadChain;
  }
  async _upload(report, { completed = false } = {}) {
    if (!this.isConfigured() || !report) return { skipped: true, reason: "appwrite-not-configured" };
    const payload = { version: 1, completed: Boolean(completed), uploadedAt: new Date().toISOString(), report };
    try { await this.requestApi("/api/sessions", "POST", payload); return { uploaded: true }; }
    catch (error) { const queued = this.queue(payload); console.warn("YOL Appwrite upload failed; queued locally.", error); return { uploaded: false, queued }; }
  }
  queue(payload) {
    try {
      let current = [];
      try { const parsed = JSON.parse(localStorage.getItem(this.queueKey) || "[]"); current = Array.isArray(parsed) ? parsed : []; } catch { current = []; }
      const sessionId = payload?.report?.sessionId, isCompleted = Boolean(payload?.completed);
      if (sessionId) {
        const sameSession = current.filter(item => item?.report?.sessionId === sessionId);
        const completedItem = sameSession.find(item => Boolean(item.completed));
        if (!isCompleted && completedItem) {
          const normalized = current.filter(item => item?.report?.sessionId !== sessionId);
          normalized.push(completedItem); localStorage.setItem(this.queueKey, JSON.stringify(normalized.slice(-20))); return true;
        }
        current = current.filter(item => item?.report?.sessionId !== sessionId);
      }
      current.push(payload); localStorage.setItem(this.queueKey, JSON.stringify(current.slice(-20))); return true;
    } catch { return false; }
  }
  async flushQueue() {
    if (this.flushing || !this.isConfigured()) return;
    this.flushing = true;
    try {
      const queue = this.readQueue(); if (!queue.length) return;
      const remaining = [];
      for (const payload of queue) { try { await this.requestApi("/api/sessions", "POST", payload); } catch { remaining.push(payload); } }
      localStorage.setItem(this.queueKey, JSON.stringify(remaining.slice(-20)));
    } catch {} finally { this.flushing = false; }
  }
  readQueue() { try { const value = JSON.parse(localStorage.getItem(this.queueKey) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } }
  clearQueue() { try { localStorage.removeItem(this.queueKey); } catch {} }
}
