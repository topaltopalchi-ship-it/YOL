/**
 * Event-oriented recorder for the adult YOL assessment tasks.
 * It records task observations only; it never scores or diagnoses a disorder.
 */
export class AdultAssessmentSession {
  constructor({ tracker, clock = () => performance.now() } = {}) {
    this.tracker = tracker || null;
    this.clock = clock;
    this.active = null;
    this.rooms = {};
  }

  startRoom(roomNumber, roomConfig) {
    if (this.active) throw new Error("Finish the active assessment room before starting another.");
    if (!Number.isInteger(Number(roomNumber)) || Number(roomNumber) < 1 || Number(roomNumber) > 20 || !roomConfig?.tasks?.length) {
      throw new Error("A valid room number and room assessment config are required.");
    }
    const roomId = `ROOM_${String(roomNumber).padStart(2, "0")}`;
    this.active = { roomNumber: Number(roomNumber), roomId, startedAt: this.clock(), tasks: {}, ended: false };
    for (const task of roomConfig.tasks) this.active.tasks[task.id] = { taskId: task.id, trials: [], startedAt: null, completed: false };
    this.emit("ADULT_ASSESSMENT_ROOM_STARTED", { roomId, taskIds: roomConfig.tasks.map(t => t.id), assessmentVersion: "adult-18-65-v1" });
    return roomId;
  }

  startTask(taskId) {
    const task = this.requireTask(taskId);
    if (task.startedAt !== null) throw new Error("Task has already started.");
    task.startedAt = this.clock();
    this.emit("ADULT_ASSESSMENT_TASK_STARTED", { roomId: this.active.roomId, taskId });
  }

  recordTrial(taskId, observation = {}) {
    const task = this.requireTask(taskId);
    if (task.startedAt === null || task.completed) throw new Error("Start an unfinished task before recording trials.");
    const allowed = ["correct","omission","commission","reactionTimeMs","choice","confidence","attempt","stimulusId","responseId","ruleId","blockId","assistanceUsed","metadata"];
    const trial = { trialIndex: task.trials.length, elapsedMs: Math.max(0, Math.round(this.clock() - task.startedAt)) };
    for (const key of allowed) if (Object.prototype.hasOwnProperty.call(observation, key)) trial[key] = observation[key];
    task.trials.push(trial);
    this.emit("ADULT_ASSESSMENT_TRIAL_RECORDED", { roomId: this.active.roomId, taskId, ...trial });
    return trial;
  }

  completeTask(taskId, { status = "completed", note = null } = {}) {
    const task = this.requireTask(taskId);
    if (task.startedAt === null || task.completed) throw new Error("Task must be started and not already completed.");
    task.completed = true;
    task.status = status;
    task.note = note;
    task.durationMs = Math.max(0, Math.round(this.clock() - task.startedAt));
    this.emit("ADULT_ASSESSMENT_TASK_COMPLETED", { roomId: this.active.roomId, taskId, status, trialCount: task.trials.length, durationMs: task.durationMs, note });
    return this.summarizeTask(task);
  }

  finishRoom({ status = "completed", context = {} } = {}) {
    if (!this.active) throw new Error("No active assessment room.");
    const room = this.active;
    room.ended = true;
    room.status = status;
    room.durationMs = Math.max(0, Math.round(this.clock() - room.startedAt));
    room.context = { ...context };
    const summary = this.summarizeRoom(room);
    this.rooms[room.roomId] = summary;
    this.emit("ADULT_ASSESSMENT_ROOM_COMPLETED", { roomId: room.roomId, status, durationMs: room.durationMs, taskCount: Object.keys(room.tasks).length, completedTaskCount: Object.values(room.tasks).filter(t => t.completed).length });
    this.active = null;
    return summary;
  }

  getSummary() {
    return { version: "adult-18-65-v1", purpose: "DESCRIPTIVE_GAMEPLAY_OBSERVATIONS_ONLY", rooms: { ...this.rooms }, completedRoomCount: Object.keys(this.rooms).length };
  }

  requireTask(taskId) {
    if (!this.active || this.active.ended || !this.active.tasks[taskId]) throw new Error("Unknown task or no active assessment room.");
    return this.active.tasks[taskId];
  }

  summarizeTask(task) {
    const trials = task.trials;
    const timed = trials.map(t => t.reactionTimeMs).filter(v => Number.isFinite(v) && v >= 0);
    const correct = trials.filter(t => t.correct === true).length;
    const omissions = trials.filter(t => t.omission === true).length;
    const commissions = trials.filter(t => t.commission === true).length;
    return { taskId: task.taskId, status: task.status || (task.completed ? "completed" : "in_progress"), trialCount: trials.length, correctCount: correct, accuracyPercent: trials.length ? Math.round(correct / trials.length * 100) : null, omissions, commissions, meanReactionTimeMs: timed.length ? Math.round(timed.reduce((a,b)=>a+b,0)/timed.length) : null, timedTrialCount: timed.length, durationMs: task.durationMs ?? null };
  }

  summarizeRoom(room) {
    return { roomId: room.roomId, status: room.status, durationMs: room.durationMs, context: room.context, tasks: Object.values(room.tasks).map(t => ({ ...this.summarizeTask(t), note: t.note ?? null })) };
  }

  emit(type, data) {
    this.tracker?.log?.(type, data);
  }
}
