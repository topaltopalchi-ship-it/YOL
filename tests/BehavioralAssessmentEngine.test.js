import assert from "node:assert/strict";
import { BehavioralAssessmentEngine } from "../game/src/psychology/BehavioralAssessmentEngine.js";

const empty = new BehavioralAssessmentEngine([]).analyze();
assert.equal(empty.expectedRoomCount, 12);
assert.equal(empty.observedRoomCount, 0);
assert.equal(empty.dimensions.integrity.score, null);
assert.equal(empty.rooms.ASSESSMENT_09.status, "NOT_OBSERVED");

const events = [
  { eventIndex: 1, type: "ASSESSMENT_ETHICAL_CHOICE", roomId: "ASSESSMENT_09", assessmentScore: 80, evidenceInspected: true, choiceSwitches: 1, observation: "clue reviewed and decision recorded" },
  { eventIndex: 2, type: "ASSESSMENT_ETHICAL_CHOICE", roomId: "ASSESSMENT_09", assessmentScore: 60, choiceSwitches: 1 },
  { eventIndex: 3, type: "ASSESSMENT_ETHICAL_CHOICE", roomId: "ASSESSMENT_09", assessmentScore: 70 },
  { eventIndex: 4, type: "ASSESSMENT_ETHICAL_CHOICE", roomId: "ASSESSMENT_09", assessmentScore: 1000 },
  { eventIndex: 5, type: "ASSESSMENT_ETHICAL_CHOICE", roomId: "ASSESSMENT_09", assessmentScore: null },
  { eventIndex: 6, type: "UNRELATED_EVENT", roomId: "ASSESSMENT_09", assessmentScore: 99 },
  { eventIndex: 7, type: "ASSESSMENT_RISK_CHOICE", roomId: "ASSESSMENT_11", assessmentScore: 40 }
];
const result = new BehavioralAssessmentEngine(events).analyze();
assert.equal(result.scoredEventCount, 4);
assert.equal(result.observedRoomCount, 2);
assert.equal(result.rooms.ASSESSMENT_09.score, 70);
assert.equal(result.rooms.ASSESSMENT_09.confidence, "MODERATE");
assert.equal(result.rooms.ASSESSMENT_11.score, 40);
assert.equal(result.dimensions.integrity.score, 70);
assert.equal(result.dimensions.risk_assessment.score, 40);
assert.equal(result.dimensions.collaboration.score, null);
assert.equal(result.crossRoomPatterns.observedRooms, 2);
assert.equal(result.crossRoomPatterns.evidenceReviewedRooms, 1);
assert.equal(result.crossRoomPatterns.totalChoiceSwitches, 2);
assert.ok(result.limitations.some(item => item.toLowerCase().includes("diagnos")));
console.log("BehavioralAssessmentEngine tests passed.");
