import assert from "node:assert/strict";
import { ClinicalBehaviorMetrics } from "../game/src/psychology/ClinicalBehaviorMetrics.js";

const metrics = new ClinicalBehaviorMetrics([
  { type: "CHOICE_MADE", reactionTimeMs: 500, roomId: "ROOM_01" },
  { type: "CHOICE_MADE", reactionTimeMs: 3000, roomId: "ROOM_01" },
  { type: "CLUE_MISSED", roomId: "ROOM_01" },
  { type: "ROOM_EVIDENCE_REVISITED", objectId: "note-1", attempt: 2, newInformationSinceLastCheck: false, roomId: "ROOM_02" },
  { type: "FAILURE", roomId: "ROOM_02" },
  { type: "RETRY_AFTER_FAILURE", roomId: "ROOM_02" },
  { type: "PATH_RETURN", roomId: "ROOM_02" }
]).analyze();

assert.equal(metrics.schemaVersion, 1);
assert.equal(metrics.impulsivityAndActionPacing.veryFastDecisions, 1);
assert.equal(metrics.impulsivityAndActionPacing.timedDecisions, 2);
assert.equal(metrics.attentionAndClueReview.missedClues, 1);
assert.equal(metrics.repetitiveCheckingAndUncertainty.repeatedCheckEvents, 1);
assert.equal(metrics.repetitiveCheckingAndUncertainty.rechecksWithoutRecordedNewInformation, 1);
assert.equal(metrics.stressAndRecovery.failures, 1);
assert.equal(metrics.stressAndRecovery.retries, 1);
assert.equal(metrics.avoidanceAndThreatResponse.retreatEvents, 1);
assert.match(metrics.limitations[0], /تشخیص/);
console.log("ClinicalBehaviorMetrics tests passed.");
