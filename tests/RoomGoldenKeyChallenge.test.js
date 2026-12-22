import assert from "node:assert/strict";
import { ROOM_GOLDEN_KEY_CHALLENGES } from "../game/src/config/RoomGoldenKeyChallenges.js";
import { ClinicalBehaviorMetrics } from "../game/src/psychology/ClinicalBehaviorMetrics.js";

assert.equal(Object.keys(ROOM_GOLDEN_KEY_CHALLENGES).length, 8);
const ids = new Set();
for (let room = 1; room <= 8; room++) {
  const tasks = ROOM_GOLDEN_KEY_CHALLENGES[room];
  assert.equal(tasks.length, 3, `room ${room} must have three golden-key tasks`);
  for (const task of tasks) {
    assert.ok(task.id && !ids.has(task.id), "challenge IDs must be unique");
    ids.add(task.id);
    assert.equal(task.choices.length, 3);
    assert.ok(Number.isInteger(task.correctIndex));
    assert.ok(task.correctIndex >= 0 && task.correctIndex < task.choices.length);
    assert.ok(task.prompt.length > 20);
  }
}

const metrics = new ClinicalBehaviorMetrics([
  { type: "CHOICE_MADE", roomId: "ROOM_01", reactionTimeMs: null },
  { type: "CHOICE_MADE", roomId: "ROOM_01", reactionTimeMs: 0 },
  { type: "ROOM_GOLDEN_KEY_CHALLENGE_ANSWERED", roomId: "ROOM_01", correct: true, reactionTimeMs: 750 },
  { type: "ROOM_GOLDEN_KEY_CHALLENGE_ANSWERED", roomId: "ROOM_01", correct: false, reactionTimeMs: 1250 },
  { type: "ROOM_GOLDEN_KEY_CHALLENGE_ANSWERED", roomId: "ROOM_02", correct: true, reactionTimeMs: null }
]).analyze();

assert.equal(metrics.impulsivityAndActionPacing.timedDecisions, 1, "null must not be treated as zero milliseconds");
assert.equal(metrics.goldenKeyChallenges.answered, 3);
assert.equal(metrics.goldenKeyChallenges.correctResponses, 2);
assert.equal(metrics.goldenKeyChallenges.accuracyPercent, 67);
assert.equal(metrics.goldenKeyChallenges.averageReactionTimeMs, 1000);
assert.equal(metrics.goldenKeyChallenges.roomsWithResponses, 2);
console.log("Golden key challenge tests passed.");
