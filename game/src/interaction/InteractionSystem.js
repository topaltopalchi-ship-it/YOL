import * as THREE from "three";

export class InteractionSystem {
  constructor(camera, tracker) {
    this.camera = camera;
    this.tracker = tracker;
    this.raycaster = new THREE.Raycaster();
    this.center = new THREE.Vector2(0, 0);
    this.interactables = [];
    this.currentTarget = null;
    this.room = null;
    this.roomNumber = 1;
    this.completed = false;
    this.gameFinished = false;
    this.lastLookedObject = null;
    this.lookStartTime = null;
    this.interactionCounts = {};

    window.addEventListener("keydown", (event) => {
      if (event.code === "KeyE") this.interact();
    });
    window.addEventListener("psychgame-game-complete", () => {
      this.currentTarget = null;
      this.finishLook();
      window.dispatchEvent(new CustomEvent("psychgame-target", { detail: { objectId: null } }));
    });
  }

  setRoom(room, roomNumber = 1) {
    // Close the previous room's dwell interval before changing its room identity.
    this.clearTargets();
    this.room = room;
    this.roomNumber = roomNumber;
    this.gameFinished = false;
    if (room?.getInteractableObjects) {
      room.getInteractableObjects().forEach((object) => {
        this.register(object, object.userData.objectId);
      });
    }
  }

  clearTargets() {
    this.finishLook();
    this.interactables = [];
    this.currentTarget = null;
    this.completed = false;
    this.lastLookedObject = null;
    this.lookStartTime = null;
    this.interactionCounts = {};
  }

  register(object, objectId) {
    if (!object || !objectId) return;
    object.userData.interactable = true;
    object.userData.objectId = objectId;
    this.interactables.push(object);
  }

  resolveTarget(object) {
    let node = object;
    while (node) {
      if (node.userData?.objectId) return node;
      node = node.parent;
    }
    return null;
  }

  update() {
    if (this.gameFinished || this.completed || this.room?.completed) {
      this.finishLook();
      this.currentTarget = null;
      window.dispatchEvent(new CustomEvent("psychgame-target", { detail: { objectId: null } }));
      return;
    }

    this.raycaster.setFromCamera(this.center, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, true);
    const target = hits.map((hit) => this.resolveTarget(hit.object)).find(Boolean);

    if (!target) {
      this.finishLook();
      this.currentTarget = null;
      window.dispatchEvent(new CustomEvent("psychgame-target", { detail: { objectId: null } }));
      return;
    }

    const objectId = target.userData.objectId;
    if (this.lastLookedObject !== objectId) {
      this.finishLook();
      this.lastLookedObject = objectId;
      this.lookStartTime = performance.now();
      this.tracker.log("OBJECT_LOOK_START", {
        objectId,
        roomId: `ROOM_${String(this.roomNumber).padStart(2, "0")}`
      });
    }

    this.currentTarget = target;
    window.dispatchEvent(new CustomEvent("psychgame-target", { detail: { objectId } }));
  }

  finishLook() {
    if (this.lastLookedObject === null || this.lookStartTime === null) return;
    this.tracker.log("OBJECT_LOOK_END", {
      objectId: this.lastLookedObject,
      roomId: `ROOM_${String(this.roomNumber).padStart(2, "0")}`,
      durationMs: Math.max(0, Math.round(performance.now() - this.lookStartTime))
    });
    this.lastLookedObject = null;
    this.lookStartTime = null;
  }

  interactAt(clientX, clientY) {
    if (this.gameFinished || this.completed || this.room?.completed) return false;
    const x = (clientX / window.innerWidth) * 2 - 1;
    const y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const hits = this.raycaster.intersectObjects(this.interactables, true);
    const target = hits.map((hit) => this.resolveTarget(hit.object)).find(Boolean);
    if (!target) return false;

    this.currentTarget = target;
    window.dispatchEvent(new CustomEvent("psychgame-target", {
      detail: { objectId: target.userData.objectId }
    }));
    this.interact({ source: "POINTER" });
    return true;
  }

  interact(options = {}) {
    if (this.completed || this.gameFinished || this.room?.completed) return;
    const objectId = this.currentTarget?.userData?.objectId;
    if (!objectId || !this.room) return;

    const attempt = (this.interactionCounts[objectId] || 0) + 1;
    this.interactionCounts[objectId] = attempt;
    const reactionTimeMs = this.lastLookedObject === objectId && this.lookStartTime !== null
      ? Math.max(0, Math.round(performance.now() - this.lookStartTime))
      : null;

    this.tracker.log("OBJECT_INTERACTION", {
      objectId,
      attempt,
      reactionTimeMs,
      roomId: `ROOM_${String(this.roomNumber).padStart(2, "0")}`,
      source: options.source || "KEYBOARD_OR_CENTER"
    });

    if (objectId === "ASSESSMENT_RECHECK") {
      this.room.recordRecheck?.();
      return;
    }

    if (objectId.startsWith("ASSESSMENT_OPTION_") || objectId.startsWith("ASSESSMENT_SEARCH_ITEM_") || objectId.startsWith("ASSESSMENT_ROUTE_NODE_") || objectId.startsWith("ASSESSMENT_EVIDENCE_CARD_") || objectId.startsWith("ASSESSMENT_AMBIGUITY_CLUE_")) {
      this.room.choose?.(objectId);
      return;
    }

    if (objectId === "ASSESSMENT_CONTINUE") {
      this.room.finish?.();
      if (this.room.completed) this.completed = true;
    }
  }
}
