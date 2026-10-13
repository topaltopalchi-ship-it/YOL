import assert from "node:assert/strict";
import { BehaviorProfile } from "../game/src/psychology/BehaviorProfile.js";

const empty = BehaviorProfile.build([]);
assert.equal(empty.status, "insufficient_data");
assert.ok(empty.observations.every(item => item.confidence === "insufficient"));
assert.ok(empty.limitations.length >= 3);

const events = [
  { type: "OBJECT_INTERACTION", roomId: "ROOM_01", objectId: "DESK" },
  { type: "CLUE_INSPECTED", roomId: "ROOM_01", objectId: "LETTER" },
  { type: "ROOM_EVIDENCE_REVISITED", roomId: "ROOM_01", objectId: "LETTER" },
  { type: "FAILURE", roomId: "ROOM_01" },
  { type: "RETRY_AFTER_FAILURE", roomId: "ROOM_01" },
  { type: "CHOICE_SWITCHED", roomId: "ROOM_02", choice: "LEFT" },
  { type: "HELP_REQUEST", roomId: "ROOM_03" },
  { type: "CHOICE_MADE", roomId: "ROOM_03", reactionTimeMs: 1800 }
];
const report = BehaviorProfile.build(events);
assert.equal(report.status, "observations_available");
assert.equal(report.eventCount, events.length);
assert.equal(report.observations.find(item => item.id === "evidence_review").evidence.length, 1);
assert.equal(report.observations.find(item => item.id === "persistence_after_difficulty").evidence.length, 2);
assert.equal(report.observations.find(item => item.id === "decision_timing").evidence.length, 1);
assert.ok(report.observations.every(item => typeof item.interpretation === "string"));
assert.ok(report.limitations.some(item => item.includes("تشخیص")));
console.log("BehaviorProfile tests passed.");
