import assert from "node:assert/strict";
import { ADULT_ASSESSMENT_ROOMS, getAdultRoomAssessment } from "../game/src/config/AdultAssessmentBlueprint.js";
import { AdultAssessmentSession } from "../game/src/psychology/AdultAssessmentSession.js";

assert.equal(Object.keys(ADULT_ASSESSMENT_ROOMS).length, 20);
const ids = new Set();
for (let room = 1; room <= 20; room++) {
  const config = getAdultRoomAssessment(room);
  assert.ok(config, `missing room ${room}`);
  assert.equal(config.tasks.length, 3, `room ${room} must have three tasks`);
  for (const item of config.tasks) {
    assert.ok(item.id && !ids.has(item.id), "task IDs must be unique");
    ids.add(item.id);
    assert.ok(item.domain && item.modality && item.metrics.length);
    assert.ok(item.trials > 0);
  }
}
assert.equal(getAdultRoomAssessment(21), null);

let now = 100;
const events = [];
const session = new AdultAssessmentSession({ clock: () => now, tracker: { log: (type, data) => events.push({ type, ...data }) } });
session.startRoom(1, getAdultRoomAssessment(1));
session.startTask("R01_GO_NO_GO");
now += 400;
session.recordTrial("R01_GO_NO_GO", { correct: true, reactionTimeMs: 350, blockId: "A" });
now += 500;
session.recordTrial("R01_GO_NO_GO", { correct: false, omission: true, reactionTimeMs: null });
now += 100;
const taskSummary = session.completeTask("R01_GO_NO_GO");
assert.equal(taskSummary.trialCount, 2);
assert.equal(taskSummary.correctCount, 1);
assert.equal(taskSummary.accuracyPercent, 50);
assert.equal(taskSummary.omissions, 1);
assert.equal(taskSummary.meanReactionTimeMs, 350, "missing latency must not be converted to zero");
now += 200;
const room = session.finishRoom({ context: { fatigueRating: 2 } });
assert.equal(room.tasks.length, 3);
assert.equal(session.getSummary().completedRoomCount, 1);
assert.ok(events.some(e => e.type === "ADULT_ASSESSMENT_TRIAL_RECORDED"));
assert.throws(() => session.recordTrial("R01_GO_NO_GO", {}), /Unknown task|no active/);
console.log("Adult assessment blueprint tests passed.");
