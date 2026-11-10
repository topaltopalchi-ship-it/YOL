import assert from "node:assert/strict";
import { BehaviorAnalyzer } from "../game/src/psychology/BehaviorAnalyzer.js";
import { SpecialistReport } from "../game/src/psychology/SpecialistReport.js";

const events = [];
for (let room = 1; room <= 20; room++) {
  const roomId = `ROOM_${String(room).padStart(2, "0")}`;
  events.push({ type: "ROOM_ENTER", roomId, elapsedMs: room * 1000 });
  if (room >= 9) {
    const assessmentRoomId = `ASSESSMENT_${String(room).padStart(2, "0")}`;
    const eventType = ({
      9: "ASSESSMENT_ETHICAL_CHOICE",
      10: "ASSESSMENT_PRESSURE_DECISION",
      11: "ASSESSMENT_RISK_CHOICE",
      12: "ASSESSMENT_COLLABORATION_CHOICE",
      13: "ASSESSMENT_SELF_REFLECTION",
      14: "ASSESSMENT_PROBLEM_SOLVING",
      15: "ASSESSMENT_DELAYED_REWARD",
      16: "ASSESSMENT_AMBIGUITY_DECISION",
      17: "ASSESSMENT_FAILURE_RESPONSE",
      18: "ASSESSMENT_NEGOTIATION",
      19: "ASSESSMENT_CREATIVE_SOLUTION",
      20: "ASSESSMENT_FINAL_DECISION"
    })[room];
    events.push({ type: eventType, roomId, assessmentRoomId, assessmentScore: 100, scoreMeaning: "TASK_COMPLETION_ONLY" });
  }
  events.push({ type: "ROOM_COMPLETED", roomId, elapsedMs: room * 1200 });
}
const analysis = new BehaviorAnalyzer(events).analyze();
const report = SpecialistReport.build({ playerCode: "TEST-PLAYER", consent: true, events, analysis });
assert.equal(report.dataQuality.expectedRooms.length, 20);
assert.equal(report.completedRooms.length, 20);
assert.equal(report.behavioralAssessment.expectedRoomCount, 12);
assert.equal(report.behavioralAssessment.observedRoomCount, 12);
assert.equal(report.behavioralAssessment.crossRoomPatterns.observedRooms, 12);
assert.equal(report.behavioralAssessment.dimensions.integrity.score, 100);
assert.equal(report.behavioralAssessment.dimensions.integrated_decision.score, 100);
console.log("SpecialistReport 20-room tests passed.");
