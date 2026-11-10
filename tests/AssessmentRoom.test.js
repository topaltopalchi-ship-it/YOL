import assert from "node:assert/strict";
import { AssessmentRoom } from "../game/src/rooms/AssessmentRoom.js";
import { BehavioralAssessmentConfig } from "../game/src/config/BehavioralAssessmentConfig.js";

const logged = [];
globalThis.CustomEvent = globalThis.CustomEvent || class { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } };
globalThis.window = { dispatchEvent(event) { this.lastEvent = event; return true; } };
assert.equal(BehavioralAssessmentConfig.assessmentRooms.length, 12);

for (let roomNumber = 9; roomNumber <= 20; roomNumber++) {
  const scene = { add() {} };
  const tracker = { log(type, data) { logged.push({ type, ...data }); } };
  const room = new AssessmentRoom(scene, tracker, roomNumber);
  room.start({ previousRoom: roomNumber === 9 ? "ROOM_08" : `ROOM_${String(roomNumber - 1).padStart(2, "0")}` });
  assert.equal(room.isBehavioralAssessment, true);
  assert.equal(room.scenario.choices.length, 3);
  assert.equal(room.finish(), false, "room must require a choice");
  room.choose("ASSESSMENT_EVIDENCE");
  room.choose("ASSESSMENT_CHOICE_B", 1200);
  assert.equal(room.finish(), true);
  assert.equal(room.completed, true);
  const result = logged.findLast(event => event.type === room.scenario.eventType);
  assert.equal(result.assessmentRoomId, room.assessmentRoomId);
  assert.equal(result.assessmentScore, 100);
  assert.equal(result.scoreMeaning, "TASK_COMPLETION_ONLY");
  assert.equal(result.choiceIndex, "B");
}
assert.equal(logged.filter(event => event.type === "ROOM_COMPLETED").length, 12);
console.log("AssessmentRoom tests passed.");
