import assert from "node:assert/strict";
import { AssessmentRoom, ASSESSMENT_ROOM_SPECS } from "../game/src/rooms/AssessmentRoom.js";

const roomNumbers = Object.keys(ASSESSMENT_ROOM_SPECS).map(Number).sort((a, b) => a - b);
assert.deepEqual(roomNumbers, Array.from({ length: 12 }, (_, index) => index + 9));

const logged = [];
const dispatched = [];
globalThis.document = {
  getElementById() {
    return { textContent: "", style: {} };
  }
};
globalThis.window = {
  dispatchEvent(event) { dispatched.push(event); }
};

const scene = { add() {} };
const tracker = { log(type, payload) { logged.push({ type, ...payload }); } };

for (let roomNumber = 9; roomNumber <= 20; roomNumber += 1) {
  const room = new AssessmentRoom(scene, tracker, roomNumber);
  room.start({ previousRoom: `ROOM_${String(roomNumber - 1).padStart(2, "0")}` });
  for (let trial = 0; trial < room.trialCount; trial += 1) {
    room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][trial % 3]);
  }
  assert.equal(room.responses.length, 6);
  assert.equal(room.completed, false, "room must not complete before explicit continue action");
  room.finish();
  assert.equal(room.completed, true);
}

assert.equal(dispatched.length, 12);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_RESPONSE").length, 72);
assert.equal(logged.filter(event => event.type === "ROOM_COMPLETED").length, 12);
assert.equal(logged.some(event => String(event.type).startsWith("TRAINING_")), false);
console.log("YOL assessment room runtime tests passed");
