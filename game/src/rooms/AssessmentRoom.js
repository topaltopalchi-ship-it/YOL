import * as THREE from "three";

/**
 * Shared, non-therapeutic assessment task shell for rooms 09–20.
 * It records task-level observations only. It is not a validated clinical test.
 */
export const ASSESSMENT_ROOM_SPECS = Object.freeze({
  9:  { domain: "sustained_attention", title: "Sustained Attention", prompt: "به نشانه‌ای که بالای صفحه نمایش داده می‌شود توجه کن و گزینه همسان را انتخاب کن." },
  10: { domain: "decision_consistency", title: "Decision Consistency", prompt: "در هر نوبت، گزینه‌ای را که با نشانه نمایش‌داده‌شده مطابقت دارد انتخاب کن." },
  11: { domain: "distractor_resistance", title: "Distractor Resistance", prompt: "نشانه هدف را پیدا کن؛ رنگ و جای گزینه‌ها ممکن است تغییر کند." },
  12: { domain: "uncertainty_processing", title: "Uncertainty Processing", prompt: "اگر نشانه برای انتخاب کافی نیست، گزینه «نامشخص» را انتخاب کن." },
  13: { domain: "repetitive_response_observation", title: "Response Pattern Observation", prompt: "هر بار نشانه جدید را بررسی کن و پاسخ متناسب با همان نوبت را بده." },
  14: { domain: "affective_response_latency", title: "Response Latency Observation", prompt: "پس از مشاهده نشانه، گزینه متناظر را انتخاب کن؛ عجله لازم نیست." },
  15: { domain: "response_inhibition", title: "Response Inhibition", prompt: "فقط هنگامی پاسخ بده که نشانه هدف نمایش داده شده باشد؛ در غیر این صورت گزینه «عدم پاسخ» را انتخاب کن." },
  16: { domain: "approach_avoidance_choice", title: "Choice Pattern Observation", prompt: "یکی از گزینه‌ها را انتخاب کن؛ انتخاب‌ها و زمان پاسخ ثبت می‌شوند، نه خوب یا بد بودن آن‌ها." },
  17: { domain: "delay_choice", title: "Delay Choice Observation", prompt: "ترجیح خود را میان گزینه‌های نمایش‌داده‌شده انتخاب کن؛ پاسخ درست یا غلطی وجود ندارد." },
  18: { domain: "divided_attention", title: "Divided Attention", prompt: "نشانه را دنبال کن و گزینه متناظر را انتخاب کن؛ وقفه‌ها نیز ثبت می‌شوند." },
  19: { domain: "cognitive_flexibility", title: "Rule Switching", prompt: "قاعده انتخاب در طول این بخش تغییر می‌کند؛ به نشانه فعلی توجه کن." },
  20: { domain: "integrated_consistency_check", title: "Consistency Check", prompt: "این بخش چند نشانه آشنا را با ترتیب تازه ارائه می‌کند تا ثبات پاسخ‌ها بررسی شود." }
});

const COLORS = [0x4b91c8, 0xc28b48, 0x7d9b78];
const OPTION_IDS = ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"];

export class AssessmentRoom {
  constructor(scene, tracker, roomNumber) {
    this.scene = scene;
    this.tracker = tracker;
    this.roomNumber = Number(roomNumber);
    this.roomId = `ROOM_${String(this.roomNumber).padStart(2, "0")}`;
    this.spec = ASSESSMENT_ROOM_SPECS[this.roomNumber];
    if (!this.spec) throw new Error(`Unsupported assessment room: ${roomNumber}`);
    this.objects = {};
    this.completed = false;
    this.startedAt = 0;
    this.trialIndex = 0;
    this.trialStartedAt = 0;
    this.responses = [];
    this.expectedOption = 0;
    this.trialCount = 6;
    this.rule = "MATCH_CUE";
  }

  add(id, object) {
    object.userData.objectId = id;
    this.objects[id] = object;
    this.scene.add(object);
    return object;
  }

  start(context = {}) {
    this.startedAt = performance.now();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ color: 0x111923, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x202a36, roughness: 0.92 });
    for (const [geometry, position] of [
      [new THREE.BoxGeometry(18, 4, .3), [0, 2, -7]],
      [new THREE.BoxGeometry(18, 4, .3), [0, 2, 7]],
      [new THREE.BoxGeometry(.3, 4, 14), [-9, 2, 0]],
      [new THREE.BoxGeometry(.3, 4, 14), [9, 2, 0]]
    ]) {
      const wall = new THREE.Mesh(geometry, wallMaterial);
      wall.position.set(...position);
      this.scene.add(wall);
    }

    this.cue = new THREE.Mesh(new THREE.SphereGeometry(.48, 24, 16), new THREE.MeshStandardMaterial({ color: COLORS[0], emissive: COLORS[0], emissiveIntensity: .28 }));
    this.cue.position.set(0, 2.8, -2.2);
    this.scene.add(this.cue);

    OPTION_IDS.forEach((id, index) => {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.35, .35),
        new THREE.MeshStandardMaterial({ color: COLORS[index], roughness: .48, metalness: .08 })
      );
      panel.position.set((index - 1) * 2.2, 1.25, 0);
      this.add(id, panel);
    });

    const exit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, .35), new THREE.MeshStandardMaterial({ color: 0x34404d }));
    exit.position.set(0, 1.5, 6.7);
    this.add("ASSESSMENT_CONTINUE", exit);

    this.tracker.log("ROOM_ENTER", {
      roomId: this.roomId,
      roomName: this.spec.title,
      assessmentDomain: this.spec.domain,
      taskVersion: "1.0.0",
      previousRoom: context.previousRoom || (this.roomNumber === 9 ? "ROOM_08" : `ROOM_${String(this.roomNumber - 1).padStart(2, "0")}`)
    });
    this.beginTrial();
  }

  beginTrial() {
    if (this.trialIndex >= this.trialCount) return;
    this.trialStartedAt = performance.now();
    // Trial rules are explicit and repeatable. This shell records response
    // patterns and objective cue matching, not disorder scores.
    this.expectedOption = (this.trialIndex * 2 + this.roomNumber) % 3;
    this.rule = this.roomNumber === 19 && this.trialIndex >= 3 ? "REVERSED_MATCH" : "MATCH_CUE";
    const cueIndex = this.rule === "REVERSED_MATCH" ? (2 - this.expectedOption) : this.expectedOption;
    this.cue.material.color.setHex(COLORS[cueIndex]);
    this.cue.material.emissive.setHex(COLORS[cueIndex]);
    this.tracker.log("ASSESSMENT_TRIAL_STARTED", {
      roomId: this.roomId, trialIndex: this.trialIndex + 1, trialCount: this.trialCount,
      taskVersion: "1.0.0", rule: this.rule, cueIndex
    });
    const hint = document.getElementById("pg-hint");
    if (hint) hint.textContent = this.spec.prompt;
    const target = document.getElementById("pg-target");
    if (target) {
      target.textContent = `بخش ${this.roomNumber} · نوبت ${this.trialIndex + 1} از ${this.trialCount}`;
      target.style.display = "block";
    }
  }

  choose(objectId) {
    if (this.completed || !OPTION_IDS.includes(objectId) || this.trialIndex >= this.trialCount) return;
    const selectedOption = OPTION_IDS.indexOf(objectId);
    const responseLatencyMs = Math.max(0, Math.round(performance.now() - this.trialStartedAt));
    const correct = selectedOption === this.expectedOption;
    const response = {
      trialIndex: this.trialIndex + 1,
      selectedOption,
      expectedOption: this.expectedOption,
      correct,
      responseLatencyMs,
      rule: this.rule
    };
    this.responses.push(response);
    this.tracker.log("ASSESSMENT_RESPONSE", {
      roomId: this.roomId,
      assessmentDomain: this.spec.domain,
      taskVersion: "1.0.0",
      ...response
    });
    this.trialIndex += 1;
    if (this.trialIndex < this.trialCount) this.beginTrial();
    else {
      this.tracker.log("ASSESSMENT_TASK_TRIALS_FINISHED", {
        roomId: this.roomId, trialCount: this.trialCount,
        responseCount: this.responses.length,
        correctResponses: this.responses.filter(item => item.correct).length,
        meanResponseLatencyMs: Math.round(this.responses.reduce((sum, item) => sum + item.responseLatencyMs, 0) / this.responses.length)
      });
      const hint = document.getElementById("pg-hint");
      if (hint) hint.textContent = "پاسخ‌های این بخش ثبت شد. برای ادامه، در خروج را انتخاب کن.";
      const target = document.getElementById("pg-target");
      if (target) target.textContent = `بخش ${this.roomNumber} · پاسخ‌ها ثبت شد`;
    }
  }

  finish() {
    if (this.completed || this.trialIndex < this.trialCount) return;
    this.completed = true;
    this.tracker.log("ROOM_COMPLETED", {
      roomId: this.roomId, assessmentDomain: this.spec.domain,
      taskVersion: "1.0.0", responseCount: this.responses.length,
      durationMs: Math.round(performance.now() - this.startedAt),
      completionStatus: "completed"
    });
    window.dispatchEvent(new CustomEvent("psychgame-assessment-room-complete", {
      detail: { roomId: this.roomId, roomNumber: this.roomNumber }
    }));
  }

  getInteractableObjects() { return Object.values(this.objects); }
  update() {}
  destroy() { this.objects = {}; }
}
