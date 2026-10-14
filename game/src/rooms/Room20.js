import * as THREE from "three";
import { TrainingEngine } from "../training/TrainingEngine.js";
import { PsychGameConfig } from "../config/PsychGameConfig.js";

export class Room20 {
  constructor(scene, tracker, plan, companion = null) {
    this.scene = scene;
    this.tracker = tracker;
    this.plan = plan;
    this.companion = companion;
    this.objects = {};
    this.completed = false;
    this.actions = 0;
    this.engine = null;
  }

  start(context = {}) {
    this.engine = new TrainingEngine(this.plan, {
      roomId: 20,
      onEvent: e => this.tracker.log(e.type, e)
    });
    this.create();
    this.tracker.log("ROOM_ENTER", {
      roomId: "ROOM_20",
      previousRoom: context.previousRoom || null
    });
  }

  create() {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 16),
      new THREE.MeshStandardMaterial({ color: 0x0e1319, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // Three faceted, jewel-like crystals. The crystal and its visible facets
    // are children of one registered object, so taps on any facet resolve to
    // the same collectible target.
    const jewelColors = [0x42d9ed, 0x9c67ff, 0xffc857];
    for (let i = 1; i <= 3; i++) {
      const jewel = new THREE.Group();
      jewel.position.set(-2 + i * 2, 1.25, -1);
      jewel.userData.objectId = `FINAL_${i}`;

      const color = jewelColors[i - 1];
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.78, 0),
        new THREE.MeshPhysicalMaterial({
          color,
          metalness: 0.18,
          roughness: 0.16,
          transmission: 0.12,
          transparent: true,
          opacity: 0.96,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          emissive: color,
          emissiveIntensity: 0.18,
          flatShading: true
        })
      );
      crystal.scale.set(0.82, 1.18, 0.62);
      crystal.userData.objectId = `FINAL_${i}`;
      jewel.add(crystal);

      const highlight = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xffffff,
          emissiveIntensity: 0.22,
          roughness: 0.2,
          flatShading: true
        })
      );
      highlight.position.set(-0.12, 0.18, 0.42);
      highlight.scale.set(0.35, 0.55, 0.2);
      highlight.userData.objectId = `FINAL_${i}`;
      jewel.add(highlight);

      this.objects[jewel.userData.objectId] = jewel;
      this.scene.add(jewel);
    }

    const exit = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x33252a, roughness: 0.75 })
    );
    exit.position.set(0, 1.6, 6.7);
    exit.userData.objectId = "TRAINING_EXIT";
    this.objects.TRAINING_EXIT = exit;
    this.scene.add(exit);
  }

  choose(id) {
    if (this.completed || !id.startsWith("FINAL_")) return;
    const jewel = this.objects[id];
    // A successful tap collects the entire group; registering the group and
    // its child facets with the same ID makes every visible facet tappable.
    if (!jewel || !jewel.visible) return;
    jewel.visible = false;
    this.actions++;
    this.tracker.log("TRAINING_FINAL_ACTION", {
      roomId: "ROOM_20",
      action: this.actions,
      objectId: id,
      collected: true
    });
    this.companion?.say("جواهر نهایی جمع‌آوری شد.", 0, "calm");
  }

  finish() {
    if (this.completed || !this.engine) return;
    const summary = this.engine.getSummary();
    const assignments = summary.assignments;
    if (!assignments.length) return;
    const completed = assignments.filter(x => x.completed);
    const exhausted = assignments.filter(x => x.exhausted && !x.completed);
    const aborted = assignments.filter(x => x.aborted && !x.completed && !x.exhausted);
    const terminal = assignments.filter(x => x.completed || x.exhausted || x.aborted);
    if (terminal.length !== assignments.length) return;
    const status = completed.length === assignments.length
      ? "completed"
      : (aborted.length === assignments.length ? "aborted" : "exhausted");
    const result = {
      version: 1,
      trainingSessionId: summary.sessionId || null,
      playerCode: this.plan?.playerCode || null,
      completedAt: new Date().toISOString(),
      status,
      finalActions: this.actions,
      assignments,
      rooms: [15, 16, 17, 18, 19, 20],
      summary: {
        completed: completed.length,
        exhausted: exhausted.length,
        aborted: aborted.length,
        total: assignments.length
      }
    };
    try {
      if (PsychGameConfig.dataCollectionEnabled && this.plan?.playerCode) {
        localStorage.setItem("psychgame_training_results_" + this.plan.playerCode, JSON.stringify(result));
      }
    } catch (_) {}
    this.completed = true;
    this.tracker.log("TRAINING_PHASE_COMPLETED", {
      roomId: "ROOM_20",
      finalActions: this.actions,
      status: result.status,
      assignments: summary.assignments
    });
    window.dispatchEvent(new CustomEvent("psychgame-training-room-complete", {
      detail: { roomId: "ROOM_20", final: true, trainingResult: result }
    }));
  }

  getInteractableObjects() { return Object.values(this.objects); }
  destroy() { this.objects = {}; }
}
