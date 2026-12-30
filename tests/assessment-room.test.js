import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { AssessmentRoom, ASSESSMENT_ROOM_SPECS } from "../game/src/rooms/AssessmentRoom.js";
import { ROOM_ENVIRONMENT_THEMES } from "../game/src/rooms/AssessmentRoomVisuals.js";
import { SpecialistReport } from "../game/src/psychology/SpecialistReport.js";
import { BehaviorAnalyzer } from "../game/src/psychology/BehaviorAnalyzer.js";
import { InteractionSystem } from "../game/src/interaction/InteractionSystem.js";
import { SessionManager } from "../game/src/session/SessionManager.js";
import { SpecialistPanel } from "../game/src/ui/SpecialistPanel.js";

const roomNumbers = Object.keys(ASSESSMENT_ROOM_SPECS).map(Number).sort((a, b) => a - b);
assert.deepEqual(roomNumbers, Array.from({ length: 20 }, (_, index) => index + 1));
assert.deepEqual(Object.keys(ROOM_ENVIRONMENT_THEMES).map(Number).sort((a, b) => a - b), roomNumbers, "each assessment room must have its own visual environment theme");

const logged = [];
const dispatched = [];
const windowListeners = {};
globalThis.document = {
  getElementById() {
    return { textContent: "", style: {} };
  }
};
globalThis.window = {
  innerWidth: 360,
  innerHeight: 800,
  addEventListener(type, handler) { (windowListeners[type] ||= []).push(handler); },
  dispatchEvent(event) { dispatched.push(event); }
};
globalThis.localStorage = {
  values: new Map(),
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; },
  setItem(key, value) { this.values.set(key, String(value)); },
  removeItem(key) { this.values.delete(key); }
};

const specialistPanel = new SpecialistPanel({});
specialistPanel.report = {
  specialistReportEn: { title: "YOL Specialist Assessment Report", roomObservations: [], scopeLimitations: [] },
  dataQuality: { observedRooms: ["ROOM_15"], missingRooms: [], note: "" },
  assessmentRoomSummary: {
    ROOM_15: {
      inputModalityCounts: { keyboard: 1, mouse: 2, touch: 3, pen: 0, browserSmoke: 5, unknown: 4 },
      responseInhibitionSummary: { interruptedTrialCount: 2, invalidatedTrialCount: 1 }
    }
  }
};
const specialistDashboard = specialistPanel.renderDashboard();
assert.match(specialistDashboard, /Input modality/);
assert.match(specialistDashboard, /K 1 · M 2 · T 3 · P 0 · B 5 · \? 4/);
assert.match(specialistDashboard, /2 \/ 1/, "Room 15 interruption and invalidation counts must be visible to clinicians");

const scene = { add() {}, remove() {} };
const tracker = { log(type, payload) { logged.push({ type, ...payload }); } };

const integrationEvents = [];
const integrationTracker = { log(type, payload) { integrationEvents.push({ type, ...payload }); } };
const interaction = new InteractionSystem({}, integrationTracker);
const roomTwo = new AssessmentRoom(scene, integrationTracker, 2);
roomTwo.start();
interaction.setRoom(roomTwo, 2);
interaction.currentTarget = { userData: { objectId: "ASSESSMENT_OPTION_A" } };
interaction.interact();
assert.equal(roomTwo.responses.length, 1, "Room 02 assessment options must bypass legacy narrative handlers");
assert.equal(dispatched.some(event => event.type === "psychgame-answer-recorded" && event.detail?.roomNumber === 2), true, "recorded answers must emit visible progress feedback");
assert.equal(roomTwo.taskVersion, "1.28.0");
assert.equal(roomTwo.selectiveAttentionSchedule.length, 18);
assert.deepEqual([0, 1, 2].map(option => roomTwo.selectiveAttentionSchedule.filter(value => value === option).length), [6, 6, 6], "Room 02 must balance target colors");
const repeatedRoomTwo = new AssessmentRoom(scene, integrationTracker, 2, { seed: roomTwo.assessmentSeed });
assert.deepEqual(repeatedRoomTwo.selectiveAttentionSchedule, roomTwo.selectiveAttentionSchedule, "Room 02 target order must reproduce from the same seed");
const roomTwoTrial = integrationEvents.find(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_02");
assert.equal(roomTwoTrial.cueIndex, roomTwo.selectiveAttentionSchedule[0]);
assert.equal(roomTwoTrial.distractorIndex, (roomTwoTrial.cueIndex + 1) % 3);
assert.equal(roomTwoTrial.distractorCondition, "fixed_incongruent");
assert.equal(roomTwo.distractorCue.visible, true, "Room 02 must show the competing side cue");
assert.notEqual(roomTwo.cue.material.color.getHex(), roomTwo.distractorCue.material.color.getHex(), "Room 02 central and distractor cues must be different colors");
for (let index = 0; index < 4; index += 1) {
  const panel = roomTwo.objects[["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"][index]];
  assert.ok(Math.abs(panel.position.x) <= 0.6, "Room 02 mobile response options must fit the portrait screen width");
}
assert.notEqual(roomTwo.objects.ASSESSMENT_OPTION_A.position.y, roomTwo.objects.ASSESSMENT_OPTION_C.position.y, "Room 02 mobile options must use two visible rows");
assert.equal(integrationEvents.some(event => String(event.type).startsWith("TRAINING_")), false);

const roomThree = new AssessmentRoom(scene, integrationTracker, 3);
roomThree.start();
for (let index = 0; index < 4; index += 1) {
  const panel = roomThree.objects[["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"][index]];
  assert.ok(Math.abs(panel.position.x) <= 0.6, "Room 03 mobile response options must fit the portrait screen width");
}
assert.notEqual(roomThree.objects.ASSESSMENT_OPTION_A.position.y, roomThree.objects.ASSESSMENT_OPTION_C.position.y, "Room 03 mobile options must use two visible rows");
assert.equal(roomThree.taskVersion, "1.29.0");
assert.equal(roomThree.memorySequenceSchedule.length, 6);
assert.deepEqual(roomThree.memorySequenceSchedule.map(sequence => sequence.length), [2, 3, 4, 5, 6, 7]);
assert.ok(roomThree.memorySequenceSchedule.every(sequence => sequence.every((value, index) => value >= 0 && value <= 2 && (index === 0 || value !== sequence[index - 1]))), "Room 03 sequences must use valid colors without immediate repeats");
const repeatedRoomThree = new AssessmentRoom(scene, integrationTracker, 3, { seed: roomThree.assessmentSeed });
assert.deepEqual(repeatedRoomThree.memorySequenceSchedule, roomThree.memorySequenceSchedule, "Room 03 sequence schedule must reproduce from the same seed");
assert.equal(roomThree.memoryPhase, "presenting", "Room 03 must begin by presenting its sequence");
assert.equal(roomThree.memoryIndex, 0);
roomThree.memoryNextAt = 0;
roomThree.update();
assert.equal(roomThree.cue.visible, true, "Room 03 must visibly show the first memory cue");
roomThree.memoryNextAt = 0;
roomThree.update();
assert.equal(roomThree.cue.visible, false, "Room 03 must hide the cue between sequence items");
assert.equal(roomThree.memoryIndex, 1, "Room 03 must advance after the first cue");
roomThree.memoryNextAt = 0;
roomThree.update();
assert.equal(roomThree.cue.visible, true, "Room 03 must show the next memory cue");
roomThree.memoryNextAt = 0;
roomThree.update();
assert.equal(roomThree.cue.visible, false, "Room 03 must hide the final cue before recall");
assert.equal(roomThree.memoryPhase, "recall", "Room 03 must enter recall only after the full sequence is shown");
assert.equal(roomThree.memoryIndex, roomThree.memorySequence.length);
for (const expected of roomThree.memorySequence) {
  roomThree.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][expected]);
}
while (roomThree.trialIndex < roomThree.trialCount) {
  assert.equal(roomThree.memoryPhase, "presenting", "each Room 03 trial must present its sequence before recall");
  const expectedSequence = [...roomThree.memorySequence];
  for (let index = 0; index < expectedSequence.length; index += 1) {
    roomThree.memoryNextAt = 0;
    roomThree.update();
    assert.equal(roomThree.cue.visible, true, "each memory item must be shown");
    roomThree.memoryNextAt = 0;
    roomThree.update();
    assert.equal(roomThree.cue.visible, false, "each memory item must be hidden before the next item");
    assert.equal(roomThree.memoryIndex, index + 1);
  }
  assert.equal(roomThree.memoryPhase, "recall");
  for (const expected of expectedSequence) {
    roomThree.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][expected]);
  }
}
assert.equal(roomThree.responses.length, 27, "Room 03 must record all sequence positions across six trials");
assert.equal(roomThree.trialIndex, roomThree.trialCount);
roomThree.finish();
roomThree.destroy();

roomTwo.trialIndex = roomTwo.trialCount;
interaction.currentTarget = { userData: { objectId: "ASSESSMENT_CONTINUE" } };
interaction.interact();
assert.equal(roomTwo.completed, true, "assessment continue action must complete the active room");
assert.doesNotMatch(ASSESSMENT_ROOM_SPECS[13].prompt, /ثابت می‌ماند/, "Room 13 instructions must describe the target change");
assert.match(ASSESSMENT_ROOM_SPECS[13].prompt, /عوض می‌شود/);

const room18Sequence = new AssessmentRoom(scene, integrationTracker, 18);
room18Sequence.start();
const secondaryOnlyIndex = room18Sequence.dividedAttentionSchedule.findIndex(item => item.phase === "secondary_only" && item.secondaryExpectedCount >= 2);
assert.ok(secondaryOnlyIndex >= 0, "Room 18 must include secondary-only trials");
room18Sequence.trialIndex = secondaryOnlyIndex;
room18Sequence.beginTrial();
room18Sequence.secondaryFlashSequenceStartedAt = performance.now() - 150;
room18Sequence.update();
assert.equal(room18Sequence.secondaryFlashSequenceDone, false, "Room 18 must not complete the flash sequence early");
assert.equal(room18Sequence.secondaryFlashesShown, 1, "Room 18 must show the first flash in the sequence");
room18Sequence.secondaryFlashSequenceStartedAt = performance.now() - 330;
room18Sequence.update();
assert.equal(room18Sequence.secondaryFlashesShown, 2, "Room 18 must advance the flash count as time elapses");
room18Sequence.secondaryFlashSequenceStartedAt = performance.now() - room18Sequence.secondaryFlashSequenceDurationMs - 1;
room18Sequence.update();
assert.equal(room18Sequence.secondaryFlashSequenceDone, true, "Room 18 must complete the sequence after its full duration");
assert.equal(room18Sequence.secondaryFlashesShown, room18Sequence.secondaryExpectedCount, "Room 18 must record the complete number of displayed flashes");
assert.equal(integrationEvents.some(event => event.type === "ASSESSMENT_SECONDARY_SEQUENCE_COMPLETED" && event.roomId === "ROOM_18" && event.trialIndex === secondaryOnlyIndex + 1), true, "Room 18 must log secondary sequence completion");
room18Sequence.destroy();

for (let roomNumber = 1; roomNumber <= 20; roomNumber += 1) {
  const room = new AssessmentRoom(scene, tracker, roomNumber);
  room.start({ previousRoom: `ROOM_${String(roomNumber - 1).padStart(2, "0")}` });
  assert.equal(room.environmentProfile.id, ROOM_ENVIRONMENT_THEMES[roomNumber].id, `room ${roomNumber} must activate its dedicated visual environment`);
  if (roomNumber === 1) {
    const optionA = room.objects.ASSESSMENT_OPTION_A.position;
    const optionB = room.objects.ASSESSMENT_OPTION_B.position;
    const optionC = room.objects.ASSESSMENT_OPTION_C.position;
    const optionUnknown = room.objects.ASSESSMENT_OPTION_UNKNOWN.position;
    assert.ok(Math.abs(optionA.x) <= 0.6 && Math.abs(optionB.x) <= 0.6 && Math.abs(optionC.x) <= 0.6 && Math.abs(optionUnknown.x) <= 0.6, "Room 01 mobile options must fit within the portrait screen width");
    assert.notEqual(optionA.y, optionC.y, "Room 01 mobile options must use two visible rows");
    assert.equal(room.taskVersion, "1.27.0");
    assert.equal(room.responseSelectionSchedule.length, 20);
    assert.equal(room.responseSelectionSchedule.filter(trial => trial.noGo).length, 5);
    assert.equal(room.responseSelectionSchedule.filter(trial => !trial.noGo).length, 15);
    assert.ok(room.responseSelectionSchedule.every((trial, index, schedule) => !(trial.noGo && schedule[index - 1]?.noGo)), "Room 01 no-go trials must not be adjacent");
    const repeatedRoom = new AssessmentRoom(scene, tracker, 1, { seed: room.assessmentSeed });
    assert.deepEqual(repeatedRoom.responseSelectionSchedule, room.responseSelectionSchedule, "Room 01 schedule must reproduce from the same seed");
  }
  if (roomNumber === 10) {
    assert.equal(room.taskVersion, "1.25.0");
    assert.equal(room.getTaskType(), "SAME_SESSION_CHOICE_CONSISTENCY");
    assert.equal(room.expectedOption, null);
    assert.equal(room.cue.material.color.getHex(), 0x89919a);
    assert.equal(room.consistencyTrial.options.length, 3);
  }
  if (roomNumber === 20) {
    assert.equal(room.taskVersion, "1.24.0");
    assert.equal(room.getTaskType(), "INTEGRATED_CONSISTENCY_CHECK");
  }
  if (roomNumber === 4) {
    assert.equal(room.taskVersion, "1.30.0");
    assert.equal(room.getTaskType(), "ROUTE_COST_COMPARISON");
    assert.equal(room.cue.material.color.getHex(), 0x89919a);
    assert.equal(room.routeCostSchedule.length, 12);
    assert.ok(room.routeCostSchedule.every(costs => costs.length === 3 && new Set(costs).size === 3), "each route trial must have three distinct displayed costs");
    assert.ok(room.routeCostSchedule.every(costs => costs.filter(cost => cost === Math.min(...costs)).length === 1), "each route trial must have one unambiguous lowest-cost option");
    const sameSeedRoom = new AssessmentRoom(scene, tracker, 4, { seed: room.assessmentSeed });
    assert.deepEqual(sameSeedRoom.routeCostSchedule, room.routeCostSchedule, "Room 04 route order must reproduce from the same seed");
  }
  if (roomNumber === 5) {
    assert.equal(room.taskVersion, "1.21.0");
    assert.equal(room.checkingSchedule.length, 12);
    const sameSeedRoom = new AssessmentRoom(scene, tracker, 5, { seed: room.assessmentSeed });
    assert.deepEqual(sameSeedRoom.checkingSchedule, room.checkingSchedule, "Room 05 item order must reproduce from the same seed");
    assert.equal(new Set(room.checkingSchedule.map(item => item.itemId)).size, 12, "Room 05 must present every factual item exactly once");
    assert.equal(room.expectedOption, room.checkingTrial.expectedOption);
    assert.equal(room.cue.material.color.getHex(), 0x89919a, "Room 05 must not reveal the correct answer through cue color");
  }
  if (roomNumber === 7) {
    assert.equal(room.taskVersion, "1.23.0");
    assert.equal(room.expectedOption, null, "Room 07 must not define a correct social interpretation");
    assert.equal(room.cue.material.color.getHex(), 0x89919a, "Room 07 must not display a correct-answer cue");
    assert.equal(room.socialCueSchedule.length, 12);
  }
  if (roomNumber === 6) {
    assert.equal(room.taskVersion, "1.19.0");
    assert.equal(room.distractorCue.visible, room.ambiguityTrial.condition !== "insufficient");
    if (room.ambiguityTrial.condition === "consistent") assert.equal(room.cue.material.color.getHex(), room.distractorCue.material.color.getHex());
    if (room.ambiguityTrial.condition === "conflicting") assert.notEqual(room.cue.material.color.getHex(), room.distractorCue.material.color.getHex());
    assert.equal(room.ambiguitySchedule.filter(item => item.condition === "consistent").length, 4);
    assert.equal(room.ambiguitySchedule.filter(item => item.condition === "conflicting").length, 4);
    assert.equal(room.ambiguitySchedule.filter(item => item.condition === "insufficient").length, 4);
  }
  if (roomNumber === 4) {
    assert.equal(room.cue.material.color.getHex(), 0x89919a, "Room 04 cue must be neutral and must not show the correct route color");
  }
  if (roomNumber === 13) {
    assert.equal(room.taskVersion, "1.18.0");
    assert.equal(room.getTaskType(), "RULE_REVERSAL_ADAPTATION");
  }
  if (roomNumber === 16) {
    assert.equal(room.taskVersion, "1.18.0");
    assert.equal(room.getTaskType(), "NEUTRAL_ROUTE_PREFERENCE");
    for (const scenarioId of new Set(room.neutralRoutePreferenceSchedule.map(entry => entry.scenarioId))) {
      const formA = room.neutralRoutePreferenceSchedule.find(entry => entry.scenarioId === scenarioId && entry.formId === "FORM_A");
      const formB = room.neutralRoutePreferenceSchedule.find(entry => entry.scenarioId === scenarioId && entry.formId === "FORM_B");
      assert.equal(formA.presentationOrder, "forward");
      assert.equal(formB.presentationOrder, "reversed");
      assert.deepEqual(formB.options, [...formA.options].reverse(), "Room 16 form B must show the same options in reverse order");
    }
  }
  for (let trial = 0; trial < room.trialCount; trial += 1) {
    if (roomNumber === 6) {
      room.choose(room.expectedOption === 3 ? "ASSESSMENT_OPTION_UNKNOWN" : ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      continue;
    }
    if (roomNumber === 12) {
      const decisionOption = room.expectedOption === 3 ? "ASSESSMENT_OPTION_UNKNOWN" : ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption];
      room.choose(decisionOption);
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][trial % 3]);
      continue;
    }
    if (room.noGo && roomNumber !== 14) {
      room.noGoDeadline = 0;
      room.update();
      if (roomNumber === 1 && room.trialIndex < room.trialCount) {
        assert.equal(room.cue.visible, true, "Room 01 cue must return after each no-go interval");
        assert.notEqual(room.cue.material.color.getHex(), 0x252b32, "Room 01 cue must not remain dark after a no-go interval");
      }
      continue;
    }
    if (roomNumber === 3) {
      room.memoryPhase = "recall";
      room.memoryRecallStartedAt = performance.now();
      for (const expected of room.memorySequence) {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][expected]);
      }
      continue;
    }
    if (roomNumber === 14) {
      if (trial === 0) room.choose("ASSESSMENT_OPTION_A");
      room.trialInitiatedAt = performance.now() - room.stimulusDelayMs;
      room.update();
      if (room.noGo) {
        room.noGoDeadline = 0;
        room.update();
      } else {
        const option = room.expectedOption === 1 ? "ASSESSMENT_OPTION_B" : ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption];
        room.choose(option);
      }
      continue;
    }
    if (roomNumber === 5) {
      room.recordRecheck();
      if (trial === 0) {
        assert.equal(logged.filter(event => event.type === "ASSESSMENT_INFORMATION_RECHECK" && event.roomId === "ROOM_05").at(-1).itemId, room.checkingTrial.itemId);
        room.choose("ASSESSMENT_OPTION_UNKNOWN");
        continue;
      }
    }
    if (roomNumber === 7 && trial === 0) { room.choose("ASSESSMENT_OPTION_UNKNOWN"); continue; }
    if (roomNumber === 20) {
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      continue;
    }
    if (roomNumber === 19) {
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      continue;
    }
    if (roomNumber === 15) {
      if (room.responseInhibitionTrial.trialType === "stop") {
        room.stopSignalCuePlannedAt = 0;
        room.update();
        assert.equal(room.stopSignalCue.visible, true, "Room 15 stop cue must appear as a separate delayed cue");
        room.stopSignalDeadline = 0;
        room.update();
      } else {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      }
      continue;
    }
    if (roomNumber === 18) {
      if (room.dividedAttentionPhase === "primary_only") {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
        continue;
      }
      if (room.dividedAttentionPhase === "dual") {
        // Record the primary response before the secondary prompt becomes available.
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
        assert.equal(room.secondaryPhase, 1, "Room 18 dual-task primary response must advance to the secondary phase");
      }
      // The secondary response is accepted only after the flash sequence has ended.
      // Keep this latency fixture independent from the visual timer, whose progression
      // is covered by the dedicated sequence test above.
      room.secondaryFlashSequenceDone = true;
      room.secondaryResponseStartedAt = performance.now() - 321;
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.secondaryExpectedCount - 1]);
      const secondaryResponse = logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_18" && event.taskType === "DIVIDED_ATTENTION_SECONDARY" && event.trialIndex === trial + 1).at(-1);
      assert.ok(secondaryResponse, `Room 18 must record each secondary-task response (phase=${room.dividedAttentionPhase}, secondaryPhase=${room.secondaryPhase}, sequenceDone=${room.secondaryFlashSequenceDone}, stimulusVisible=${room.stimulusVisible}, responses=${JSON.stringify(room.responses.slice(-3))}, events=${JSON.stringify(logged.filter(event => event.roomId === "ROOM_18").slice(-5))})`);
      assert.ok(Math.abs(secondaryResponse.responseLatencyMs - 321) <= 3, "Room 18 secondary latency must be measured from the response prompt, not trial onset");
      continue;
    }
    room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][trial % 3]);
  }
  assert.equal(room.responses.length, roomNumber === 18 ? 24 : roomNumber === 3 ? 27 : room.trialCount, `room ${roomNumber} response ledger count`);
  assert.equal(room.completed, false, "room must not complete before explicit continue action");
  room.finish();
  assert.equal(room.completed, true);
  if (roomNumber === 1) {
    assert.equal(room.cue.visible, true, "Room 01 must not finish with a permanently dark cue");
    assert.equal(room.cue.material.color.getHex(), 0x89919a, "Room 01 must finish on a neutral cue");
  }
}

// Two focused integration fixtures, one visible answer acknowledgement, and the 20-room route dispatch expected events.
assert.equal(dispatched.length, 23);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_RESPONSE").length, 328);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length, 27);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").filter(event => event.responseInhibitionTrialType === "stop").every(event => event.correct === true && event.responseType === "successful_stop_withholding" && event.taskType === "RESPONSE_INHIBITION"), true);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").filter(event => event.responseType === "omitted_go_response").every(event => event.correct === false), true);
assert.deepEqual([...new Set(logged.filter(event => event.taskVersion).map(event => event.taskVersion))].sort(), ["1.12.0", "1.14.0", "1.16.0", "1.17.0", "1.18.0", "1.19.0", "1.21.0", "1.23.0", "1.24.0", "1.25.0", "1.26.0", "1.27.0", "1.28.0", "1.29.0", "1.30.0", "1.31.0", "1.7.0", "1.8.0", "1.9.0"]);
assert.ok(logged.filter(event => event.roomId === "ROOM_09" && event.taskVersion).every(event => event.taskVersion === "1.17.0"));
assert.ok(logged.filter(event => event.roomId === "ROOM_10" && event.taskVersion).every(event => event.taskVersion === "1.25.0"));
assert.ok(logged.filter(event => event.roomId === "ROOM_12" && event.taskVersion).every(event => event.taskVersion === "1.8.0"));
assert.equal(logged.filter(event => event.type === "ROOM_COMPLETED").length, 20);
assert.ok(logged.filter(event => event.roomId === "ROOM_10" && event.type === "ASSESSMENT_RESPONSE").every(event => event.correct === null && event.responseType === "preference_choice" && event.responseScored === false && typeof event.scenarioText === "string"));
assert.ok(logged.filter(event => event.roomId === "ROOM_07" && event.type === "ASSESSMENT_RESPONSE").every(event => event.correct === null && event.responseType === "preference_choice" && event.responseScored === false && typeof event.scenarioText === "string" && event.interpretationOptions?.length === 4 && event.interpretationOptions[3] === "unsure_or_skip"));
assert.ok(logged.filter(event => event.roomId === "ROOM_13" && event.type === "ASSESSMENT_RESPONSE").every(event => event.taskType === "RULE_REVERSAL_ADAPTATION"));
assert.ok(logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_TRIAL_STARTED").every(event => Array.isArray(event.routeOptions) && event.routeOptions.length === 3 && typeof event.scenarioContext === "string"));
assert.ok(logged.filter(event => event.type === "ROOM_ENTER").every(event => typeof event.assessmentSeed === "string" && event.assessmentSeed.length > 0), "every room enter event must record the assessment seed");
const seededRoomA = new AssessmentRoom(scene, tracker, 15, { seed: "REPRO-SEED" });
const seededRoomB = new AssessmentRoom(scene, tracker, 15, { seed: "REPRO-SEED" });
const seededRoomC = new AssessmentRoom(scene, tracker, 15, { seed: "OTHER-SEED" });
assert.deepEqual(seededRoomA.responseInhibitionSchedule, seededRoomB.responseInhibitionSchedule, "the same seed must reproduce the same trial order");
assert.notDeepEqual(seededRoomA.responseInhibitionSchedule, seededRoomC.responseInhibitionSchedule, "a different seed must produce a different trial order");
assert.equal(seededRoomA.responseInhibitionSchedule.filter(trial => trial.trialType === "go").length, 20);
assert.equal(seededRoomA.responseInhibitionSchedule.filter(trial => trial.trialType === "stop").length, 10);
assert.equal(seededRoomA.assessmentSeed, "REPRO-SEED");

const preCueEvents = [];
const preCueRoom = new AssessmentRoom(scene, { log(type, payload) { preCueEvents.push({ type, ...payload }); } }, 15, { seed: "STOP-PRE-CUE" });
preCueRoom.responseInhibitionSchedule[0] = { trialType: "stop" };
preCueRoom.start();
assert.equal(preCueRoom.stopSignalCue.visible, false, "the separate stop cue must be hidden at go-stimulus onset");
assert.notEqual(preCueRoom.cue.material.color.getHex(), 0x252b32, "stop trials must begin with a visible go stimulus, not a dark no-go cue");
preCueRoom.choose("ASSESSMENT_OPTION_A");
const preCueResponse = preCueEvents.find(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_15");
assert.equal(preCueResponse.responseType, "stop_trial_response_before_cue");
assert.equal(preCueResponse.stopCuePresented, false);
assert.equal(preCueResponse.correct, false);

const postCueEvents = [];
const postCueRoom = new AssessmentRoom(scene, { log(type, payload) { postCueEvents.push({ type, ...payload }); } }, 15, { seed: "STOP-POST-CUE" });
postCueRoom.responseInhibitionSchedule[0] = { trialType: "stop" };
postCueRoom.start();
postCueRoom.stopSignalCuePlannedAt = 0;
postCueRoom.update();
assert.equal(postCueRoom.stopSignalCue.visible, true, "the separate stop cue must become visible after its planned delay");
postCueRoom.choose("ASSESSMENT_OPTION_A");
const postCueResponse = postCueEvents.find(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_15");
assert.equal(postCueResponse.responseType, "stop_trial_response_after_cue");
assert.equal(postCueResponse.stopCuePresented, true);
assert.equal(postCueResponse.correct, false);

const interruptedEvents = [];
const interruptedRoom = new AssessmentRoom(scene, { log(type, payload) { interruptedEvents.push({ type, ...payload }); } }, 15, { seed: "STOP-VISIBILITY-INTERRUPTION" });
interruptedRoom.responseInhibitionSchedule[0] = { trialType: "stop" };
interruptedRoom.start();
interruptedRoom.handleVisibilityChange("hidden");
assert.equal(interruptedRoom.room15TrialInterrupted, true, "hidden-tab interruption must suspend the active Room 15 trial");
interruptedRoom.choose("ASSESSMENT_OPTION_A");
assert.equal(interruptedEvents.some(event => event.type === "ASSESSMENT_RESPONSE" && event.trialIndex === 1), false, "responses during a hidden-tab interruption must be ignored");
interruptedRoom.handleVisibilityChange("visible");
assert.equal(interruptedRoom.trialIndex, 1, "the interrupted trial must be invalidated and skipped on resume");
assert.equal(interruptedRoom.room15TrialInterrupted, false);
assert.ok(interruptedEvents.some(event => event.type === "ASSESSMENT_TRIAL_INTERRUPTED" && event.trialIndex === 1));
assert.ok(interruptedEvents.some(event => event.type === "ASSESSMENT_TRIAL_INVALIDATED" && event.trialIndex === 1));
assert.equal(interruptedEvents.some(event => event.type === "ASSESSMENT_RESPONSE" && event.trialIndex === 1), false);

const interruptedReport = SpecialistReport.build({
  playerCode: "PLAYER-ROOM15-INTERRUPTED",
  sessionId: "room15-interrupted",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_15" },
    { type: "OBJECT_INTERACTION", roomId: "ROOM_15", objectId: "ASSESSMENT_OPTION_A", inputModality: "keyboard" },
    { type: "OBJECT_INTERACTION", roomId: "ROOM_15", objectId: "ASSESSMENT_OPTION_B", inputModality: "mouse" },
    { type: "OBJECT_INTERACTION", roomId: "ROOM_15", objectId: "ASSESSMENT_OPTION_C", inputModality: "touch" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_15", trialIndex: 1, responseInhibitionTrialType: "stop" },
    { type: "ASSESSMENT_TRIAL_INTERRUPTED", roomId: "ROOM_15", trialIndex: 1, interruptionReason: "document_hidden" },
    { type: "ASSESSMENT_TRIAL_INVALIDATED", roomId: "ROOM_15", trialIndex: 1, invalidationReason: "visibility_interruption" }
  ]
});
assert.equal(interruptedReport.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.interruptedTrialCount, 1);
assert.equal(interruptedReport.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.invalidatedTrialCount, 1);
assert.deepEqual(interruptedReport.assessmentRoomSummary.ROOM_15.inputModalityCounts, { keyboard: 1, mouse: 1, touch: 1, pen: 0, browserSmoke: 0, unknown: 0 });

const modalityEvents = [];
const modalityRoom = { choose() {} };
const modalityInteraction = new InteractionSystem({}, { log(type, payload) { modalityEvents.push({ type, ...payload }); } });
modalityInteraction.room = modalityRoom;
modalityInteraction.roomNumber = 15;
modalityInteraction.currentTarget = { userData: { objectId: "ASSESSMENT_OPTION_A" } };
for (const handler of windowListeners.keydown || []) handler({ code: "KeyE" });
assert.equal(modalityEvents.at(-1).inputModality, "keyboard", "KeyE interactions must be tagged as keyboard input");
const pointerTarget = { userData: { objectId: "ASSESSMENT_OPTION_B" } };
modalityInteraction.interactables = [pointerTarget];
modalityInteraction.raycaster = { setFromCamera() {}, intersectObjects() { return [{ object: pointerTarget }]; } };
assert.equal(modalityInteraction.interactAt(100, 100, "touch"), true);
assert.equal(modalityEvents.at(-1).inputModality, "touch", "touch pointer interactions must preserve their modality");
assert.equal(modalityInteraction.interactAt(100, 100, "mouse"), true);
assert.equal(modalityEvents.at(-1).inputModality, "mouse", "mouse pointer interactions must preserve their modality");

const room18SeedA = new AssessmentRoom(scene, tracker, 18, { seed: "DIVIDED-ATTENTION-SEED" });
const room18SeedB = new AssessmentRoom(scene, tracker, 18, { seed: "DIVIDED-ATTENTION-SEED" });
const room18SeedC = new AssessmentRoom(scene, tracker, 18, { seed: "OTHER-DIVIDED-ATTENTION-SEED" });
assert.deepEqual(room18SeedA.dividedAttentionSchedule, room18SeedB.dividedAttentionSchedule, "Room 18 phase and load schedule must reproduce from the seed");
assert.notDeepEqual(room18SeedA.dividedAttentionSchedule, room18SeedC.dividedAttentionSchedule, "Room 18 schedule must vary with a different seed");
for (const phase of ["primary_only", "secondary_only", "dual"]) {
  const phaseTrials = room18SeedA.dividedAttentionSchedule.filter(trial => trial.phase === phase);
  assert.equal(phaseTrials.length, 6, `Room 18 must have six ${phase} trials`);
  if (phase === "primary_only") {
    assert.ok(phaseTrials.every(trial => trial.secondaryExpectedCount === null), "primary-only baseline must not present secondary flashes");
  } else {
    assert.deepEqual(phaseTrials.map(trial => trial.secondaryExpectedCount).sort(), [1, 1, 2, 2, 3, 3], `Room 18 ${phase} load must be balanced across one, two, and three flashes`);
  }
}
const room9SeedA = new AssessmentRoom(scene, tracker, 9, { seed: "REPRO-SEED" });
const room9SeedB = new AssessmentRoom(scene, tracker, 9, { seed: "REPRO-SEED" });
const room9SeedC = new AssessmentRoom(scene, tracker, 9, { seed: "OTHER-SEED" });
assert.deepEqual(room9SeedA.sustainedAttentionSchedule, room9SeedB.sustainedAttentionSchedule, "the same seed must reproduce the Room 09 sequence");
assert.notDeepEqual(room9SeedA.sustainedAttentionSchedule, room9SeedC.sustainedAttentionSchedule, "a different seed must produce a different Room 09 sequence");
assert.equal(room9SeedA.sustainedAttentionSchedule.filter(trial => trial.noGo).length, 8);
assert.equal(room9SeedA.sustainedAttentionSchedule.filter(trial => !trial.noGo).length, 24);
assert.equal(room9SeedA.sustainedAttentionSchedule[0].noGo, false, "Room 09 must start on a target trial");
assert.ok(room9SeedA.sustainedAttentionSchedule.every((trial, index, schedule) => !(trial.noGo && index > 0 && schedule[index - 1].noGo)), "Room 09 non-target trials must not be adjacent");
assert.deepEqual([0, 1, 2].map(option => room9SeedA.sustainedAttentionSchedule.filter(trial => !trial.noGo && trial.expectedOption === option).length), [8, 8, 8], "Room 09 target colors must stay balanced");
const room6SeedA = new AssessmentRoom(scene, tracker, 6, { seed: "REPRO-SEED" });
const room6SeedB = new AssessmentRoom(scene, tracker, 6, { seed: "REPRO-SEED" });
const room6SeedC = new AssessmentRoom(scene, tracker, 6, { seed: "OTHER-SEED" });
assert.deepEqual(room6SeedA.ambiguitySchedule, room6SeedB.ambiguitySchedule, "the same seed must reproduce Room 06 condition and cue order");
assert.notDeepEqual(room6SeedA.ambiguitySchedule, room6SeedC.ambiguitySchedule, "a different seed must change Room 06 condition order");
assert.deepEqual(["consistent", "conflicting", "insufficient"].map(condition => room6SeedA.ambiguitySchedule.filter(trial => trial.condition === condition).length), [4, 4, 4]);
assert.ok(room6SeedA.ambiguitySchedule.filter(trial => trial.condition === "consistent").every(trial => trial.primaryCueIndex === trial.secondaryCueIndex));
assert.ok(room6SeedA.ambiguitySchedule.filter(trial => trial.condition === "conflicting").every(trial => trial.primaryCueIndex !== trial.secondaryCueIndex));
assert.ok(room6SeedA.ambiguitySchedule.filter(trial => trial.condition === "insufficient").every(trial => trial.primaryCueIndex === null && trial.secondaryCueIndex === null));
const room7SeedA = new AssessmentRoom(scene, tracker, 7, { seed: "REPRO-SEED" });
const room7SeedB = new AssessmentRoom(scene, tracker, 7, { seed: "REPRO-SEED" });
const room7SeedC = new AssessmentRoom(scene, tracker, 7, { seed: "OTHER-SEED" });
assert.deepEqual(room7SeedA.socialCueSchedule, room7SeedB.socialCueSchedule, "the same seed must reproduce Room 07 scenario order");
assert.notDeepEqual(room7SeedA.socialCueSchedule, room7SeedC.socialCueSchedule, "a different seed must change Room 07 scenario order");
const room10SeedA = new AssessmentRoom(scene, tracker, 10, { seed: "REPRO-SEED" });
const room10SeedB = new AssessmentRoom(scene, tracker, 10, { seed: "REPRO-SEED" });
const room10SeedC = new AssessmentRoom(scene, tracker, 10, { seed: "OTHER-SEED" });
assert.deepEqual(room10SeedA.consistencyOrder, room10SeedB.consistencyOrder, "the same seed must reproduce the Room 10 order");
assert.notDeepEqual(room10SeedA.consistencyOrder, room10SeedC.consistencyOrder, "a different seed must produce a different Room 10 order");
assert.notDeepEqual(room10SeedA.consistencyOrder.slice(0, 6), [0, 1, 2, 3, 4, 5], "Room 10 initial presentation order must not be fixed");
assert.equal(new Set(room10SeedA.consistencyOrder).size, 6, "Room 10 must present every item twice");
assert.deepEqual([0, 1, 2, 3, 4, 5].map(item => room10SeedA.consistencyOrder.filter(value => value === item).length), [2, 2, 2, 2, 2, 2], "Room 10 must repeat each item exactly once in the second form");
assert.deepEqual(new Set(room10SeedA.consistencyOrder.slice(0, 6)), new Set([0, 1, 2, 3, 4, 5]));
assert.deepEqual(new Set(room10SeedA.consistencyOrder.slice(6)), new Set([0, 1, 2, 3, 4, 5]));
assert.equal(logged.some(event => String(event.type).startsWith("TRAINING_")), false);

const behaviorSummary = new BehaviorAnalyzer(logged).analyze();
assert.equal(behaviorSummary.roomCoverage.expectedRoomCount, 20);
assert.equal(behaviorSummary.roomCoverage.completedRoomCount, 20);
assert.equal(behaviorSummary.taskPerformance.trialOutcomeCount, 355);
assert.equal("clinicalScreeningSupport" in behaviorSummary, false);
assert.equal("impulsivity" in behaviorSummary, false);

const report = SpecialistReport.build({
  playerCode: "PLAYER-ASSESSMENT",
  sessionId: "assessment-smoke",
  events: logged.map((event, eventIndex) => ({ ...event, eventIndex, elapsedMs: eventIndex * 100 }))
});
assert.equal(report.dataQuality.expectedRooms.length, 20);
const unexpectedRoomReport = SpecialistReport.build({
  playerCode: "PLAYER-UNEXPECTED-ROOM",
  sessionId: "unexpected-room-test",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_21", elapsedMs: 0 },
    { type: "ROOM_COMPLETED", roomId: "ROOM_21", elapsedMs: 500 }
  ]
});
assert.deepEqual(unexpectedRoomReport.dataQuality.unexpectedRoomIds, ["ROOM_21"]);
assert.equal(unexpectedRoomReport.dataQuality.completeRoomCount, 0);
assert.equal(unexpectedRoomReport.crossRoomSummary.completedRoomCount, 0);
assert.deepEqual(unexpectedRoomReport.path, []);
assert.deepEqual(unexpectedRoomReport.specialistReportFa.roomSequence, []);
assert.equal(unexpectedRoomReport.dataQuality.missingRooms.length, 20);
assert.equal(report.specialistReportEn.language, "en");
assert.equal(report.specialistReportEn.roomObservations.length, 20);
assert.equal(report.specialistReportEn.crossRoomSummary.trialOutcomeCount, 355);
assert.equal(report.specialistReportFa.schemaVersion, 3);
assert.equal(report.specialistReportEn.schemaVersion, 3);
assert.equal(report.specialistReportEn.contextAndConfounders.collected.length, 7);
assert.ok(report.specialistReportEn.contextAndConfounders.collected.some(text => text.includes("device")));
assert.ok(report.specialistReportEn.contextAndConfounders.collected.some(text => text.includes("session date")));
assert.ok(report.specialistReportEn.contextAndConfounders.collected.some(text => text.includes("interruptions")));
assert.equal(report.specialistReportEn.contextAndConfounders.notCollected.length > 0, true);
assert.equal(report.specialistReportFa.contextAndConfounders.collected.length, 7);
assert.ok(report.specialistReportFa.contextAndConfounders.notCollected.length > 0);
assert.match(report.specialistReportEn.interpretationBoundary, /screening/i);
assert.match(report.specialistReportEn.purpose, /does not diagnose, screen, guide, or predict treatment/);
assert.match(report.specialistReportEn.scopeLimitations.join(" "), /screening result, a treatment recommendation/);
assert.match(report.specialistReportFa.scope, /بدون پیش‌بینی درمان/);
assert.match(report.specialistReportFa.interpretationBoundary, /غربالگری/);
assert.ok(Array.isArray(report.specialistReportFa.roomSequence), "Persian report must include the observed room sequence");
assert.match(report.specialistReportFa.observedBehavior, /ابزار بالینی اعتبارسنجی‌شده نیستند/);
assert.equal(report.specialistReportFa.scopeLimitations.length, report.specialistReportEn.scopeLimitations.length);
assert.match(report.specialistReportFa.scopeLimitations.join(" "), /نتیجهٔ غربالگری/);
assert.match(report.specialistReportFa.scopeLimitations.join(" "), /ابزارهای مستقلِ اعتبارسنجی‌شده/);
const contextReport = SpecialistReport.build({
  playerCode: "PLAYER-CONTEXT",
  sessionId: "context-test",
  sessionStart: new Date().toISOString(),
  sessionDate: "2026-12-29T11:30:00.000Z",
  consent: true,
  device: "touch_device",
  language: "fa-IR",
  displayPixels: "1080x2400 (390x844 CSS px, dpr 3)",
  inputMethods: ["touch", "keyboard"],
  interruptions: [
    { type: "SESSION_TAB_HIDDEN", hiddenDurationMs: 2500, at: new Date().toISOString() },
    { type: "SESSION_TAB_HIDDEN", hiddenDurationMs: 1000, at: new Date().toISOString() }
  ],
  events: logged
});
assert.equal(contextReport.specialistReportEn.contextAndConfounders.collected.length, 7);
assert.equal(contextReport.specialistReportFa.contextAndConfounders.collected.length, 7);
assert.match(contextReport.specialistReportEn.interpretationBoundary, /screening/i);
assert.match(contextReport.specialistReportFa.interpretationBoundary, /غربالگری/);

assert.equal(report.specialistReportEn.contextAndConfounders.collectionStatus, "not_systematically_collected");
assert.equal(report.specialistReportEn.contextAndConfounders.collected.length, 7);
assert.ok(report.specialistReportEn.contextAndConfounders.collected.some(text => text.includes("device")));
assert.ok(report.specialistReportEn.contextAndConfounders.collected.some(text => text.includes("session date")));
assert.ok(report.specialistReportEn.contextAndConfounders.collected.some(text => text.includes("interruptions")));
assert.equal(report.specialistReportEn.contextAndConfounders.notCollected.length > 0, true);
assert.equal(report.specialistReportFa.contextAndConfounders.collected.length, 7);
assert.equal(report.specialistReportFa.contextAndConfounders.notCollected.length > 0, true);
assert.match(report.specialistReportFa.contextAndConfounders.interpretationNote, /اندازه‌گیری نشده‌اند/);
assert.match(report.specialistReportEn.observedBehavior, /not clinically validated instruments|not clinically validated/i);
assert.equal(report.decisionCount, 328);
assert.equal(report.roomDetails.ROOM_01.taskVersion, "1.27.0");
assert.equal(report.assessmentRoomSummary.ROOM_01.taskVersion, "1.27.0");
assert.equal(report.assessmentRoomSummary.ROOM_01.assessmentSeed, logged.find(event => event.type === "ROOM_ENTER" && event.roomId === "ROOM_01").assessmentSeed);
assert.ok(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.preferenceOnly, true);
assert.ok(report.assessmentRoomSummary.ROOM_10.sameSessionChoiceConsistencySummary);
assert.equal(report.assessmentRoomSummary.ROOM_10.sameSessionChoiceConsistencySummary.itemCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_10.sameSessionChoiceConsistencySummary.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_10.sameSessionChoiceConsistencySummary.scoringStatus, "not_scored");
assert.equal(report.assessmentRoomSummary.ROOM_10.sameSessionChoiceConsistencySummary.perItem.length, 6);
assert.ok(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary);
assert.equal(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.totalRecheckCount, 12);
assert.ok(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.perItem.every(item => item.recheckCount === 1 && item.responseRecorded), "Room 05 must report each item review count separately");
assert.equal(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.meanRechecksPerRespondedItem, 1);
assert.equal(report.assessmentRoomSummary.ROOM_04.taskVersion, "1.30.0");
assert.ok(report.assessmentRoomSummary.ROOM_04.routeCostComparisonSummary);
assert.equal(report.assessmentRoomSummary.ROOM_04.routeCostComparisonSummary.trialCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_04.routeCostComparisonSummary.responseCount, 12);
assert.ok(report.assessmentRoomSummary.ROOM_04.routeCostComparisonSummary.perTrial.every(item => Array.isArray(item.routeCosts) && item.routeCosts.length === 3 && item.minimumCost === Math.min(...item.routeCosts)));
assert.equal(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.itemCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.unknownResponseCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.scoredResponseCount, 11);
assert.equal(report.assessmentRoomSummary.ROOM_08.taskVersion, "1.26.0");
assert.ok(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary);
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary.itemCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary.responseCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary.missingResponseCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary.scoringStatus, "not_scored");
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary.dataType, "participant_self_report");
assert.deepEqual(report.assessmentRoomSummary.ROOM_08.selfReportedContextSummary.items.map(item => item.domain), ["fatigue", "perceived_stress", "recent_sleep_quality", "current_physical_discomfort", "perceived_environmental_noise", "motivation_to_continue"]);
assert.match(report.specialistReportFa.contextAndConfounders.room08SelfReportNote, /خوداظهاری شرکت‌کننده/);
assert.ok(!report.specialistReportFa.contextAndConfounders.notCollected.some(item => ["خوداظهاری", "فشار روانی احساس‌شده", "کیفیت خواب اخیر", "ناراحتی جسمی", "سر و صدای محیط", "انگیزه ادامه"].some(label => item.includes(label))), "room 08 self-reported context items must not be described as uncollected");
assert.ok(report.specialistReportFa.contextAndConfounders.notCollected.some(item => item.includes("اندازه‌گیری عینی خواب یا خستگی")), "objective sleep/fatigue measurements must remain clearly uncollected");
const room08Guide = report.specialistReportFa.specialistReviewGuide.rooms.find(room => room.roomId === "ROOM_08");
assert.ok(room08Guide.observations.some(item => item.includes("خوداظهاری زمینه‌ای")));
assert.ok(report.specialistReportEn.specialistReviewGuide.rooms.find(room => room.roomId === "ROOM_08").observations.some(item => item.includes("Self-reported context")));

const duplicateSelfReportSummary = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_08" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_08", trialIndex: 1, selfReported: true, contextItemId: "CONTEXT_FATIGUE", selectedRating: 1, ratingLabel: "low" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_08", trialIndex: 1, selfReported: true, contextItemId: "CONTEXT_FATIGUE", selectedRating: 3, ratingLabel: "high" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_08", trialIndex: 2, selfReported: true, contextItemId: "CONTEXT_STRESS", selectedRating: null, ratingLabel: "unsure_or_skip" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_08", trialIndex: 3, selfReported: true, contextItemId: "CONTEXT_UNKNOWN", selectedRating: 2, ratingLabel: "moderate" }
  ]
}).assessmentRoomSummary.ROOM_08.selfReportedContextSummary;
assert.equal(duplicateSelfReportSummary.responseCount, 3, "only recognized self-report items should contribute to the item response count");
assert.equal(duplicateSelfReportSummary.missingResponseCount, 4);
assert.equal(duplicateSelfReportSummary.skippedResponseCount, 1);
assert.equal(duplicateSelfReportSummary.validRatingCount, 1);
assert.equal(duplicateSelfReportSummary.items[1].responseStatus, "skipped");
assert.equal(duplicateSelfReportSummary.duplicateResponseCount, 1);
assert.equal(duplicateSelfReportSummary.unrecognizedItemResponseCount, 1);
assert.equal(duplicateSelfReportSummary.items[0].responseStatus, "multiple_responses");
assert.equal(duplicateSelfReportSummary.items[0].duplicateResponseCount, 1);
assert.equal(duplicateSelfReportSummary.items[0].selectedRating, 3, "the latest response remains visible while duplicate data is flagged");
assert.ok(report.assessmentRoomSummary.ROOM_07.socialCueInterpretationSummary);
assert.equal(report.assessmentRoomSummary.ROOM_07.socialCueInterpretationSummary.scoringStatus, "not_scored");
assert.equal(report.assessmentRoomSummary.ROOM_07.socialCueInterpretationSummary.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_07.socialCueInterpretationSummary.optionCounts.unsureOrSkip, 1);
assert.equal(report.assessmentRoomSummary.ROOM_07.socialCueInterpretationSummary.perScenario.length, 12);
assert.ok(report.assessmentRoomSummary.ROOM_06.ambiguityIntegrationSummary);
assert.equal(report.assessmentRoomSummary.ROOM_06.ambiguityIntegrationSummary.consistent.accuracyRate, 1);
assert.equal(report.assessmentRoomSummary.ROOM_06.ambiguityIntegrationSummary.conflicting.accuracyRate, 1);
assert.equal(report.assessmentRoomSummary.ROOM_06.ambiguityIntegrationSummary.insufficient.accuracyRate, 1);
assert.equal(report.assessmentRoomSummary.ROOM_01.dataSufficiency.status, "sufficient_for_descriptive_review");
assert.equal(report.assessmentRoomSummary.ROOM_01.dataSufficiency.plannedTrialCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_01.dataSufficiency.recordedOutcomeCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_01.dataSufficiency.missingOutcomeCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_03.dataSufficiency.expectedOutcomeCount, 27);
assert.equal(report.assessmentRoomSummary.ROOM_03.dataSufficiency.recordedOutcomeCount, 27);
assert.equal(report.assessmentRoomSummary.ROOM_18.dataSufficiency.expectedOutcomeCount, 24);
assert.equal(report.assessmentRoomSummary.ROOM_18.dataSufficiency.recordedOutcomeCount, 24);
const malformedTrialMetadataReport = SpecialistReport.build({
  playerCode: "PLAYER-MALFORMED-TRIALS",
  sessionId: "malformed-trial-metadata",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_01" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_01", trialIndex: 1, trialCount: null },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_01", trialIndex: 1.5, trialCount: 0 }
  ]
});
assert.equal(malformedTrialMetadataReport.assessmentRoomSummary.ROOM_01.dataSufficiency.status, "unknown_planned_trials");
assert.equal(malformedTrialMetadataReport.assessmentRoomSummary.ROOM_01.dataSufficiency.plannedTrialCount, null);
assert.equal(malformedTrialMetadataReport.assessmentRoomSummary.ROOM_01.dataSufficiency.startedTrialCount, 1);
const duplicateOutcomeReport = SpecialistReport.build({
  playerCode: "PLAYER-DUPLICATE-OUTCOME",
  sessionId: "duplicate-outcome",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_01" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_01", trialIndex: 1, trialCount: 2 },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_01", trialIndex: 2, trialCount: 2 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_01", trialIndex: 1, selectedOption: 0, correct: true },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_01", trialIndex: 1, selectedOption: 0, correct: true },
    { type: "ROOM_COMPLETED", roomId: "ROOM_01" }
  ]
});
assert.equal(duplicateOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.rawOutcomeEventCount, 2);
assert.equal(duplicateOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.recordedOutcomeCount, 1);
assert.equal(duplicateOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.duplicateOutcomeEventCount, 1);
assert.equal(duplicateOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.missingOutcomeCount, 1);
assert.equal(duplicateOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.status, "partial_outcomes");
const unkeyedOutcomeReport = SpecialistReport.build({
  playerCode: "PLAYER-UNKEYED-OUTCOME",
  sessionId: "unkeyed-outcome",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_01" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_01", trialIndex: 1, trialCount: 1 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_01", selectedOption: 0, correct: true },
    { type: "ROOM_COMPLETED", roomId: "ROOM_01" }
  ]
});
assert.equal(unkeyedOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.unkeyedOutcomeCount, 1);
assert.equal(unkeyedOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.recordedOutcomeCount, 0);
assert.equal(unkeyedOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.missingOutcomeCount, 1);
assert.equal(unkeyedOutcomeReport.assessmentRoomSummary.ROOM_01.dataSufficiency.status, "partial_outcomes");
const multiOutcomeKeyReport = SpecialistReport.build({
  playerCode: "PLAYER-MULTI-OUTCOME-KEYS",
  sessionId: "multi-outcome-keys",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_03" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_03", trialIndex: 1, trialCount: 2, sequenceLength: 2 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, sequencePosition: 1, selectedOption: 0, responseType: "sequence_recall" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, sequencePosition: 2, selectedOption: 1, responseType: "sequence_recall" },
    { type: "ROOM_ENTER", roomId: "ROOM_18" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_18", trialIndex: 1, trialCount: 3, dividedAttentionPhase: "dual" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_18", trialIndex: 2, trialCount: 3, dividedAttentionPhase: "primary_only" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_18", trialIndex: 3, trialCount: 3, dividedAttentionPhase: "secondary_only" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_18", trialIndex: 1, dividedAttentionPhase: "dual", taskType: "DIVIDED_ATTENTION_PRIMARY" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_18", trialIndex: 1, dividedAttentionPhase: "dual", taskType: "DIVIDED_ATTENTION_SECONDARY" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_18", trialIndex: 2, dividedAttentionPhase: "primary_only", taskType: "DIVIDED_ATTENTION_PRIMARY_BASELINE" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_18", trialIndex: 3, dividedAttentionPhase: "secondary_only", taskType: "DIVIDED_ATTENTION_SECONDARY" }
  ]
});
assert.equal(multiOutcomeKeyReport.assessmentRoomSummary.ROOM_03.dataSufficiency.recordedOutcomeCount, 2);
assert.equal(multiOutcomeKeyReport.assessmentRoomSummary.ROOM_03.dataSufficiency.duplicateOutcomeEventCount, 0);
assert.equal(multiOutcomeKeyReport.assessmentRoomSummary.ROOM_18.dataSufficiency.expectedOutcomeCount, 4);
assert.equal(multiOutcomeKeyReport.assessmentRoomSummary.ROOM_18.dataSufficiency.recordedOutcomeCount, 4);
assert.equal(multiOutcomeKeyReport.assessmentRoomSummary.ROOM_18.dataSufficiency.duplicateOutcomeEventCount, 0);
const invalidRoom03DetailKeysReport = SpecialistReport.build({
  playerCode: "PLAYER-INVALID-ROOM03-KEYS",
  sessionId: "invalid-room03-keys",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_03" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_03", trialIndex: 1, trialCount: 1, sequenceLength: 2 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, selectedOption: 0 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, sequencePosition: 3, selectedOption: 1 }
  ]
});
assert.equal(invalidRoom03DetailKeysReport.assessmentRoomSummary.ROOM_03.dataSufficiency.recordedOutcomeCount, 0);
assert.equal(invalidRoom03DetailKeysReport.assessmentRoomSummary.ROOM_03.dataSufficiency.unkeyedOutcomeCount, 2);
assert.equal(invalidRoom03DetailKeysReport.assessmentRoomSummary.ROOM_03.dataSufficiency.status, "partial_outcomes");
const duplicateRoom03PositionReport = SpecialistReport.build({
  playerCode: "PLAYER-DUPLICATE-ROOM03-POSITION",
  sessionId: "duplicate-room03-position",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_03" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_03", trialIndex: 1, trialCount: 1, sequenceLength: 2 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, sequencePosition: 1, responseType: "sequence_recall", correct: true },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, sequencePosition: 1, responseType: "sequence_recall", correct: true }
  ]
});
const duplicateRoom03Trial = duplicateRoom03PositionReport.assessmentRoomSummary.ROOM_03.workingMemorySequenceSummary.perTrial[0];
assert.equal(duplicateRoom03Trial.responseCount, 2);
assert.equal(duplicateRoom03Trial.duplicatePositionResponseCount, 1);
assert.equal(duplicateRoom03Trial.correctPositionCount, 1);
assert.equal(duplicateRoom03Trial.missingPositionCount, 1);
assert.equal(duplicateRoom03Trial.fullyCorrect, false);
const invalidRoom03ResponseTypeReport = SpecialistReport.build({
  playerCode: "PLAYER-INVALID-ROOM03-RESPONSE-TYPE",
  sessionId: "invalid-room03-response-type",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_03" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_03", trialIndex: 1, trialCount: 1, sequenceLength: 1 },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_03", trialIndex: 1, sequencePosition: 1, responseType: "unknown_response" }
  ]
});
assert.equal(invalidRoom03ResponseTypeReport.assessmentRoomSummary.ROOM_03.dataSufficiency.recordedOutcomeCount, 0);
assert.equal(invalidRoom03ResponseTypeReport.assessmentRoomSummary.ROOM_03.dataSufficiency.unkeyedOutcomeCount, 1);
const invalidRoom18DetailKeysReport = SpecialistReport.build({
  playerCode: "PLAYER-INVALID-ROOM18-KEYS",
  sessionId: "invalid-room18-keys",
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_18" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_18", trialIndex: 1, trialCount: 1, dividedAttentionPhase: "dual" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_18", trialIndex: 1, dividedAttentionPhase: "dual", taskType: "UNKNOWN_TASK" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_18", trialIndex: 1, taskType: "DIVIDED_ATTENTION_PRIMARY" }
  ]
});
assert.equal(invalidRoom18DetailKeysReport.assessmentRoomSummary.ROOM_18.dataSufficiency.recordedOutcomeCount, 0);
assert.equal(invalidRoom18DetailKeysReport.assessmentRoomSummary.ROOM_18.dataSufficiency.unkeyedOutcomeCount, 2);
assert.equal(invalidRoom18DetailKeysReport.assessmentRoomSummary.ROOM_18.dataSufficiency.missingOutcomeCount, 2);
assert.equal(invalidRoom18DetailKeysReport.assessmentRoomSummary.ROOM_18.dataSufficiency.status, "partial_outcomes");
assert.equal(report.specialistReportEn.crossRoomSummary.roomsWithSufficientDataCount, 20);
assert.equal(report.specialistReportEn.crossRoomSummary.roomsNotObservedCount, 0);
assert.equal(report.specialistReportEn.crossRoomSummary.roomsIncompleteCount, 0);
assert.equal(report.specialistReportEn.crossRoomSummary.roomsWithUnknownTrialPlanCount, 0);
assert.equal(report.specialistReportEn.crossRoomSummary.roomsWithDuplicateOutcomeEventsCount, 0);
assert.equal(report.specialistReportEn.crossRoomSummary.duplicateOutcomeEventCount, 0);
assert.equal(report.specialistReportEn.crossRoomSummary.accuracyPercent, null);
assert.equal(report.specialistReportEn.crossRoomSummary.accuracyStatus, "not_aggregated_across_heterogeneous_tasks");
assert.match(report.specialistReportEn.crossRoomSummary.accuracyScopeNote, /not calculated/i);
const partialEvents = logged.filter(event => event.roomId === "ROOM_05" && !["ROOM_COMPLETED", "ASSESSMENT_RESPONSE", "ASSESSMENT_NO_RESPONSE"].includes(event.type));
const partialReport = SpecialistReport.build({ playerCode: "PLAYER-PARTIAL", sessionId: "partial-smoke", events: partialEvents.map((event, eventIndex) => ({ ...event, eventIndex, elapsedMs: eventIndex * 100 })) });
assert.equal(partialReport.assessmentRoomSummary.ROOM_05.dataSufficiency.status, "partial_outcomes");
assert.equal(partialReport.assessmentRoomSummary.ROOM_05.dataSufficiency.missingOutcomeCount, 12);
assert.equal(partialReport.assessmentRoomSummary.ROOM_05.completionStatus, "incomplete");
assert.ok(partialReport.specialistReportFa.specialistReviewGuide.rooms.find(entry => entry.roomId === "ROOM_05").observations.some(text => /کفایت داده ناقص/.test(text)));
assert.equal(partialReport.specialistReportEn.crossRoomSummary.roomsWithSufficientDataCount, 0);
const correctWithholdingCount = logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && ((event.responseType === "correct_withholding" && event.correct === true) || (event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true))).length;
const omissionCount = logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE" && !((event.responseType === "correct_withholding" && event.correct === true) || (event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true))).length;
assert.equal(correctWithholdingCount, 27);
assert.equal(omissionCount, 0);
assert.equal(report.specialistReportEn.crossRoomSummary.withheldResponses, correctWithholdingCount);
assert.equal(report.specialistReportEn.crossRoomSummary.omittedResponses, 0);
assert.equal(report.assessmentRoomSummary.ROOM_01.withheldResponses, 5);
assert.equal(report.assessmentRoomSummary.ROOM_01.omittedResponses, 0);
const room09Guide = report.specialistReportEn.specialistReviewGuide.rooms.find(entry => entry.roomId === "ROOM_09");
assert.ok(room09Guide.observations.some(text => /Withheld responses on no-target trials/.test(text)));
const omittedGoEvent = logged.find(event => event.roomId === "ROOM_15" && event.type === "ASSESSMENT_RESPONSE" && event.responseInhibitionTrialType === "go");
const omittedEvents = logged.map(event => event === omittedGoEvent ? { ...event, type: "ASSESSMENT_NO_RESPONSE", selectedOption: null, correct: false, responseType: "omitted_go_response", responseLatencyMs: null } : event);
const omittedReport = SpecialistReport.build({ playerCode: "PLAYER-OMITTED", sessionId: "omitted-smoke", events: omittedEvents.map((event, eventIndex) => ({ ...event, eventIndex, elapsedMs: eventIndex * 100 })) });
const room15Summary = omittedReport.assessmentRoomSummary.ROOM_15;
assert.equal(room15Summary.withheldResponses, logged.filter(event => event.roomId === "ROOM_15" && event.type === "ASSESSMENT_NO_RESPONSE" && ((event.responseType === "correct_withholding" && event.correct === true) || (event.responseType === "successful_stop_withholding" && event.responseInhibitionTrialType === "stop" && event.correct === true))).length);
assert.equal(room15Summary.omittedResponses, 1);
assert.equal(omittedReport.specialistReportEn.crossRoomSummary.withheldResponses, correctWithholdingCount);
assert.equal(omittedReport.specialistReportEn.crossRoomSummary.omittedResponses, 1);
const room15Guide = omittedReport.specialistReportEn.specialistReviewGuide.rooms.find(entry => entry.roomId === "ROOM_15");
assert.ok(room15Guide.observations.some(text => /No response recorded \(omission or timeout\): 1/.test(text)));
assert.ok(omittedReport.specialistReportFa.specialistReviewGuide.rooms.find(entry => entry.roomId === "ROOM_15").observations.some(text => /پاسخ ثبت‌نشده/.test(text)));
assert.equal(report.assessmentRoomSummary.ROOM_01.responseCount, 15);
assert.equal(report.assessmentRoomSummary.ROOM_09.responseCount, 24);
assert.equal(report.assessmentRoomSummary.ROOM_09.trialOutcomes, 32);
assert.equal(report.assessmentRoomSummary.ROOM_10.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_10.repeatedItemCount, 6);
assert.ok(report.assessmentRoomSummary.ROOM_10.matchedPairAgreementCount >= 0);
assert.ok(report.assessmentRoomSummary.ROOM_10.matchedPairAgreementCount <= 6);
const room10Trials = logged.filter(event => event.roomId === "ROOM_10" && event.type === "ASSESSMENT_TRIAL_STARTED");
assert.equal(room10Trials.length, 12);
assert.equal(new Set(room10Trials.map(event => event.itemId)).size, 6);
assert.equal(room10Trials.filter(event => event.formId === "FORM_A").length, 6);
assert.equal(room10Trials.filter(event => event.formId === "FORM_B").length, 6);
assert.ok(room10Trials.every(event => event.repetitionIndex === 1 || event.repetitionIndex === 2));
assert.deepEqual(report.assessmentRoomSummary.ROOM_09.stimulusClassCounts, { target: 24, nonTarget: 8 });
assert.equal(logged.filter(event => event.roomId === "ROOM_09" && event.type === "ASSESSMENT_TRIAL_STARTED" && event.stimulusClass === "non_target").length, 8);
assert.equal(logged.filter(event => event.roomId === "ROOM_09" && event.type === "ASSESSMENT_TRIAL_STARTED" && event.stimulusClass === "target").length, 24);
assert.ok(logged.filter(event => event.roomId === "ROOM_09" && event.type === "ASSESSMENT_TRIAL_STARTED").every(event => event.targetFrequency === 0.75));
assert.ok(report.assessmentRoomSummary.ROOM_03.taskTypes.includes("WORKING_MEMORY"));
assert.ok(report.assessmentRoomSummary.ROOM_11.taskTypes.includes("DISTRACTOR_RESISTANCE"));
assert.equal(report.assessmentRoomSummary.ROOM_11.responseCount, 18);
assert.deepEqual(
  Object.fromEntries(Object.entries(report.assessmentRoomSummary.ROOM_11.flankerConditionSummary).map(([key, value]) => [key, value.trialCount])),
  { congruent: 6, incongruent: 6, neutral: 6 }
);
assert.ok(logged.filter(event => event.roomId === "ROOM_11" && event.type === "ASSESSMENT_TRIAL_STARTED").every(event => ["congruent", "incongruent", "neutral"].includes(event.distractorCondition)));
assert.ok(report.assessmentRoomSummary.ROOM_12.taskTypes.includes("UNCERTAINTY_PROCESSING"));
assert.equal(report.assessmentRoomSummary.ROOM_12.responseCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_12.confidenceRatingCount, 18);
assert.deepEqual(Object.fromEntries(Object.entries(report.assessmentRoomSummary.ROOM_12.informationQualitySummary).map(([key, value]) => [key, value.trialCount])), { high: 6, medium: 6, insufficient: 6 });
assert.ok(logged.filter(event => event.type === "ASSESSMENT_CONFIDENCE_RATING" && event.roomId === "ROOM_12").every(event => [1, 2, 3].includes(event.confidenceRating)));
assert.equal(logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_12" && event.correct === true).length, 18);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_12" && event.responseType === "insufficient_information_choice").length, 6);
assert.ok(report.assessmentRoomSummary.ROOM_13.taskTypes.includes("RULE_REVERSAL_ADAPTATION"));
assert.equal(report.assessmentRoomSummary.ROOM_13.responseCount, 18);
assert.deepEqual(
  Object.fromEntries(["baseline", "changed"].map(phase => [phase, logged.filter(event => event.roomId === "ROOM_13" && event.type === "ASSESSMENT_TRIAL_STARTED" && event.contingencyPhase === phase).length])),
  { baseline: 9, changed: 9 }
);
assert.equal(logged.filter(event => event.roomId === "ROOM_13" && event.type === "ASSESSMENT_RULE_CHANGE_SIGNALLED").length, 1);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.ruleChangeSignalCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.baselineTrialCount, 9);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.changedRuleTrialCount, 9);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.perseverativeErrorsFirstThreeTrials, 1);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.postChangeAccuracyRate, 0.333);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.postChangeResponseSwitchRate, 0.667);
assert.ok(logged.some(event => event.type === "ASSESSMENT_INFORMATION_RECHECK" && event.roomId === "ROOM_05"));
assert.equal(logged.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_04").every(event => Array.isArray(event.routeCosts) && event.routeCosts.length === 3), true);
assert.equal(report.assessmentRoomSummary.ROOM_05.recheckCount, 12);
assert.ok(report.assessmentRoomSummary.ROOM_14.taskTypes.includes("RESPONSE_LATENCY"));
assert.equal(report.assessmentRoomSummary.ROOM_14.prematureResponseCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_14.meanStimulusDelayMs, 1100);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.simple.count, 8);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.choice.count, 12);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.catchTrialCount, 4);
const firstRoom14Trial = logged.find(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_14" && event.trialIndex === 1);
const firstRoom14TrialWasCatch = firstRoom14Trial.responseLatencyTrialType === "catch";
assert.equal(
  report.assessmentRoomSummary.ROOM_14.responseLatencySummary.correctCatchWithholdingCount,
  firstRoom14TrialWasCatch ? 3 : 4,
  "the anticipatory response reduces correct catch withholding only when the first trial is a catch trial"
);
assert.equal(
  report.assessmentRoomSummary.ROOM_14.responseLatencySummary.catchFalseAlarmCount,
  firstRoom14TrialWasCatch ? 1 : 0,
  "the anticipatory response is a catch false alarm only when the first trial is a catch trial"
);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.anticipatoryResponseCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.stimulusPresentationCount, 24);
const catchTrialForPrematureTest = logged.find(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_14" && event.responseLatencyTrialType === "catch");
const catchPrematureReport = SpecialistReport.build({
  playerCode: "PLAYER-CATCH-PREMATURE",
  sessionId: "catch-premature-test",
  events: [
    ...logged,
    { type: "ASSESSMENT_PREMATURE_RESPONSE", roomId: "ROOM_14", trialIndex: catchTrialForPrematureTest.trialIndex, responseLatencyTrialType: "catch", foreperiodMs: catchTrialForPrematureTest.foreperiodMs }
  ]
});
assert.equal(catchPrematureReport.assessmentRoomSummary.ROOM_14.responseLatencySummary.catchFalseAlarmCount, 1);
assert.equal(catchPrematureReport.assessmentRoomSummary.ROOM_14.responseLatencySummary.correctCatchWithholdingCount, 3);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.goTrialCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.stopTrialCount, 10);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.goHitCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.successfulStopCount, 10);
assert.equal(report.assessmentRoomSummary.ROOM_15.withheldResponses, 10);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.actualStopSignalDelayCount, 10, "actual SSD must be counted once per stop trial");
const preCueReport = SpecialistReport.build({ events: preCueEvents });
assert.equal(preCueReport.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.stopResponseBeforeCueCount, 1);
const postCueReport = SpecialistReport.build({ events: postCueEvents });
assert.equal(postCueReport.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.stopResponseAfterCueCount, 1);
const successfulStopAnalysis = new BehaviorAnalyzer([
  { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", responseInhibitionTrialType: "stop", responseType: "successful_stop_withholding", correct: true }
]).analyze();
assert.equal(successfulStopAnalysis.rooms.ROOM_15.successfulStopCount, 1);
assert.equal(successfulStopAnalysis.rooms.ROOM_15.omittedCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.stopResponseBeforeCueCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.stopResponseAfterCueCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.scheduleIntegrity, "expected_2_to_1_go_stop_mix");
assert.equal(report.assessmentRoomSummary.ROOM_16.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.scenarioCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.formACount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.formBCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.matchedScenarioPairCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.preferenceOnly, true);
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.scoringStatus, "not_scored");
assert.equal(logged.filter(event => event.taskType === "GO_NO_GO").length, 0, "Room 01 no-go trials must keep the room task type");
assert.equal(report.assessmentRoomSummary.ROOM_01.taskTypes.includes("GO_NO_GO"), false);
const room16Responses = logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_RESPONSE");
assert.equal(room16Responses.length, 12);
assert.ok(room16Responses.every(event => Number.isInteger(event.selectedPreference)), "Room 16 responses must record the option meaning");
assert.ok(room16Responses.filter(event => event.formId === "FORM_A").every(event => event.selectedPreference === event.selectedOption));
assert.ok(room16Responses.filter(event => event.formId === "FORM_B").every(event => event.selectedPreference === 2 - event.selectedOption));
const room16Pairs = new Map();
for (const response of room16Responses) { const group = room16Pairs.get(response.scenarioId) || []; group.push(response); room16Pairs.set(response.scenarioId, group); }
const expectedRoom16Agreement = [...room16Pairs.values()].filter(group => group.length >= 2 && group[0].selectedPreference === group[1].selectedPreference).length;
assert.equal(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.matchedPairAgreementCount, expectedRoom16Agreement);
assert.equal(Object.values(report.assessmentRoomSummary.ROOM_16.neutralRoutePreferenceSummary.optionCounts).reduce((sum, count) => sum + count, 0), 12);
assert.equal(logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_RESPONSE").every(event => event.correct === null && event.responseScored === false && event.scenarioId), true);
assert.equal(new Set(logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_TRIAL_STARTED").map(event => event.scenarioId)).size, 6);
assert.equal(report.assessmentRoomSummary.ROOM_17.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.conditionCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.trialCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.hypotheticalOnly, true);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.scoringStatus, "not_scored");
assert.equal(Object.values(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.optionCounts).reduce((sum, count) => sum + count, 0), 12);
assert.equal(logged.filter(event => event.roomId === "ROOM_17" && event.type === "ASSESSMENT_RESPONSE").every(event => event.correct === null && event.responseScored === false && event.hypotheticalOnly === true), true);
assert.ok(report.assessmentRoomSummary.ROOM_18.taskTypes.includes("DIVIDED_ATTENTION_PRIMARY_BASELINE"));
assert.ok(report.assessmentRoomSummary.ROOM_18.taskTypes.includes("DIVIDED_ATTENTION_SECONDARY"));
assert.equal(report.assessmentRoomSummary.ROOM_18.startedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_18.responseCount, 24);
assert.deepEqual(Object.fromEntries(["primary_only", "secondary_only", "dual"].map(phase => [phase, report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases[phase].trialCount])), { primary_only: 6, secondary_only: 6, dual: 6 });
assert.deepEqual(
  Object.fromEntries(["primary_only", "secondary_only", "dual"].map(phase => {
    const stats = report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases[phase];
    return [phase, {
      primaryExpectedResponseCount: stats.primaryExpectedResponseCount,
      primaryResponseCount: stats.primaryResponseCount,
      primaryMissingResponseCount: stats.primaryMissingResponseCount,
      secondaryExpectedResponseCount: stats.secondaryExpectedResponseCount,
      secondaryResponseCount: stats.secondaryResponseCount,
      secondaryMissingResponseCount: stats.secondaryMissingResponseCount
    }];
  })),
  {
    primary_only: { primaryExpectedResponseCount: 6, primaryResponseCount: 6, primaryMissingResponseCount: 0, secondaryExpectedResponseCount: 0, secondaryResponseCount: 0, secondaryMissingResponseCount: 0 },
    secondary_only: { primaryExpectedResponseCount: 0, primaryResponseCount: 0, primaryMissingResponseCount: 0, secondaryExpectedResponseCount: 6, secondaryResponseCount: 6, secondaryMissingResponseCount: 0 },
    dual: { primaryExpectedResponseCount: 6, primaryResponseCount: 6, primaryMissingResponseCount: 0, secondaryExpectedResponseCount: 6, secondaryResponseCount: 6, secondaryMissingResponseCount: 0 }
  },
  "Room 18 must distinguish expected, recorded, and missing task responses by phase"
);
const missingSecondaryOnlyTrialIndex = logged.find(event => event.roomId === "ROOM_18" && event.type === "ASSESSMENT_TRIAL_STARTED" && event.dividedAttentionPhase === "secondary_only")?.trialIndex;
assert.ok(Number.isInteger(missingSecondaryOnlyTrialIndex), "Room 18 missing-response fixture must identify one secondary-only trial");
let removedOneSecondaryResponse = false;
const room18EventsWithoutOneSecondaryResponse = logged.filter(event => {
  if (!removedOneSecondaryResponse && event.roomId === "ROOM_18" && event.type === "ASSESSMENT_RESPONSE" && event.taskType === "DIVIDED_ATTENTION_SECONDARY" && event.trialIndex === missingSecondaryOnlyTrialIndex) {
    removedOneSecondaryResponse = true;
    return false;
  }
  return true;
});
assert.equal(removedOneSecondaryResponse, true, "Room 18 missing-response fixture must remove exactly one secondary-only response");
const room18MissingResponseReport = SpecialistReport.build({
  playerCode: "PLAYER-ROOM18-MISSING",
  sessionId: "room18-missing-response-test",
  events: room18EventsWithoutOneSecondaryResponse
});
const room18MissingPhases = room18MissingResponseReport.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases;
assert.equal(room18MissingPhases.secondary_only.secondaryResponseCount, 5);
assert.equal(room18MissingPhases.secondary_only.secondaryMissingResponseCount, 1, "Room 18 must expose a missing secondary response without scoring it as incorrect");
assert.equal(room18MissingPhases.secondary_only.secondaryAccuracyRate, 1, "Room 18 accuracy must use recorded responses only, not missing responses");
const missingDualTrialIndex = logged.find(event => event.roomId === "ROOM_18" && event.type === "ASSESSMENT_TRIAL_STARTED" && event.dividedAttentionPhase === "dual")?.trialIndex;
assert.ok(Number.isInteger(missingDualTrialIndex), "Room 18 missing dual-response fixture must identify a dual-task trial");
const room18EventsWithoutDualResponses = logged.filter(event => !(
  event.roomId === "ROOM_18" &&
  event.type === "ASSESSMENT_RESPONSE" &&
  event.trialIndex === missingDualTrialIndex &&
  ["DIVIDED_ATTENTION_PRIMARY", "DIVIDED_ATTENTION_SECONDARY"].includes(event.taskType)
));
const room18DualMissingResponseReport = SpecialistReport.build({
  playerCode: "PLAYER-ROOM18-DUAL-MISSING",
  sessionId: "room18-dual-missing-response-test",
  events: room18EventsWithoutDualResponses
});
const room18DualMissing = room18DualMissingResponseReport.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases.dual;
assert.equal(room18DualMissing.primaryResponseCount, 5);
assert.equal(room18DualMissing.primaryMissingResponseCount, 1, "Room 18 must expose a missing primary response in a dual-task trial");
assert.equal(room18DualMissing.secondaryResponseCount, 5);
assert.equal(room18DualMissing.secondaryMissingResponseCount, 1, "Room 18 must expose a missing secondary response in a dual-task trial");
assert.equal(room18DualMissing.primaryAccuracyRate, 1, "Missing primary responses must not be scored as incorrect");
assert.equal(room18DualMissing.secondaryAccuracyRate, 1, "Missing secondary responses must not be scored as incorrect");
const room18StartedTrials = logged.filter(event => event.roomId === "ROOM_18" && event.type === "ASSESSMENT_TRIAL_STARTED");
for (const phase of ["primary_only", "secondary_only", "dual"]) {
  const phaseTrials = room18StartedTrials.filter(event => event.dividedAttentionPhase === phase);
  assert.equal(phaseTrials.length, 6);
  if (phase === "primary_only") assert.ok(phaseTrials.every(event => event.secondaryExpectedCount === null));
  else assert.deepEqual(phaseTrials.map(event => event.secondaryExpectedCount).sort(), [1, 1, 2, 2, 3, 3]);
}
assert.equal(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.interpretationStatus, "descriptive_prototype_only");
assert.equal(report.assessmentRoomSummary.ROOM_19.startedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_19.responseCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.ruleChangeSignalCount, 5);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.repeat.trialCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.switch.trialCount, 5);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.interpretationStatus, "descriptive_prototype_only");
const room19Response = logged.find(event => event.roomId === "ROOM_19" && event.type === "ASSESSMENT_RESPONSE" && ["repeat", "switch"].includes(event.ruleTransitionType));
assert.ok(room19Response && Number.isInteger(room19Response.trialIndex), "Room 19 fixture must include a response with a trial index");
const room19Trial = logged.find(event => event.roomId === "ROOM_19" && event.type === "ASSESSMENT_TRIAL_STARTED" && event.trialIndex === room19Response.trialIndex);
assert.ok(room19Trial && ["repeat", "switch"].includes(room19Trial.ruleTransitionType), "Room 19 trial fixture must expose its transition type");
const room19WithoutResponse = logged.filter(event => !(event.roomId === "ROOM_19" && event.type === "ASSESSMENT_RESPONSE" && event.trialIndex === room19Response.trialIndex));
const room19MissingReport = SpecialistReport.build({ playerCode: "PLAYER-ROOM19-MISSING", sessionId: "room19-missing", events: room19WithoutResponse });
assert.equal(room19MissingReport.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary[room19Trial.ruleTransitionType].missingResponseCount, 1, "Room 19 must report a missing response separately");
const room19DuplicateReport = SpecialistReport.build({ playerCode: "PLAYER-ROOM19-DUPLICATE", sessionId: "room19-duplicate", events: [...logged, { ...room19Response }] });
assert.equal(room19DuplicateReport.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary[room19Trial.ruleTransitionType].duplicateResponseCount, 1, "Room 19 must not silently count duplicate responses as separate trials");
assert.equal(report.assessmentRoomSummary.ROOM_20.startedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_20.responseCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorPairCount, 9);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorAgreementCount, 9);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.interpretationStatus, "descriptive_prototype_only");
const room20Response = logged.find(event => event.roomId === "ROOM_20" && event.type === "ASSESSMENT_RESPONSE" && event.integratedTaskFamily);
assert.ok(room20Response && Number.isInteger(room20Response.trialIndex), "Room 20 fixture must include an integrated response with a trial index");
const room20WithoutResponse = logged.filter(event => !(event.roomId === "ROOM_20" && event.type === "ASSESSMENT_RESPONSE" && event.trialIndex === room20Response.trialIndex));
const room20MissingReport = SpecialistReport.build({ playerCode: "PLAYER-ROOM20-MISSING", sessionId: "room20-missing", events: room20WithoutResponse });
assert.equal(room20MissingReport.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.missingResponseCount, 1, "Room 20 must expose missing responses");
const room20DuplicateReport = SpecialistReport.build({ playerCode: "PLAYER-ROOM20-DUPLICATE", sessionId: "room20-duplicate", events: [...logged, { ...room20Response }] });
assert.equal(room20DuplicateReport.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.duplicateResponseCount, 1, "Room 20 must expose duplicate responses");
assert.equal(room20DuplicateReport.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.malformedAnchorGroupCount, 1, "Room 20 must not treat a three-response anchor as a valid matched pair");
assert.deepEqual(Object.keys(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.families).sort(), ["attention_anchor", "distractor_anchor", "rule_mapping_anchor"]);
assert.equal(report.assessmentRoomSummary.ROOM_20.completionStatus, "completed");
assert.match(report.specialistReportEn.interpretationBoundary, /not a diagnosis/i);
assert.equal(report.specialistReportEn.validationStatus, "not_clinically_validated_prototype");
assert.equal(report.specialistReportEn.normStatus, "no_norms_available");
assert.equal(report.specialistReportFa.validationStatus, "not_clinically_validated_prototype");
assert.equal(report.specialistReportFa.normStatus, "no_norms_available");
assert.equal(report.assessmentRoomSummary.ROOM_04.dataSufficiency.plannedTrialCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_07.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_08.responseCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_02.dataSufficiency.plannedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_02.taskVersion, "1.28.0");
assert.equal(report.assessmentRoomSummary.ROOM_03.taskVersion, "1.29.0");
assert.ok(report.assessmentRoomSummary.ROOM_03.workingMemorySequenceSummary);
assert.equal(report.assessmentRoomSummary.ROOM_03.workingMemorySequenceSummary.sequenceTrialCount, 6);
assert.match(report.assessmentRoomSummary.ROOM_03.workingMemorySequenceSummary.interpretationNote, /not a standardized working-memory span/);
assert.equal(fs.existsSync(new URL("../game/src/rooms/Room01.js", import.meta.url)), false);
assert.ok(fs.existsSync(new URL("../game/src/rooms/AssessmentRoom.js", import.meta.url)));

const clinicianHtml = fs.readFileSync(new URL("../game/clinician.html", import.meta.url), "utf8");
const clinicianScript = clinicianHtml.match(/<script>([\s\S]*?)<\/script>/i);
assert.ok(clinicianScript, "clinician page must contain its application script");
new vm.Script(clinicianScript[1], { filename: "game/clinician.html" });
assert.match(clinicianHtml, /YOL Specialist Assessment Report/);
assert.match(clinicianHtml, /id="apiUrl"/);
assert.match(clinicianScript[1], /async function remoteLogin/);
assert.match(clinicianScript[1], /async function openRemoteReport/);
assert.doesNotMatch(clinicianHtml, /trainingPlan|trainingResult/);

const mainSource = fs.readFileSync(new URL("../game/src/main.js", import.meta.url), "utf8");
const interactionSource = fs.readFileSync(new URL("../game/src/interaction/InteractionSystem.js", import.meta.url), "utf8");
const sessionSource = fs.readFileSync(new URL("../game/src/session/SessionManager.js", import.meta.url), "utf8");
const specialistSource = fs.readFileSync(new URL("../game/src/ui/SpecialistPanel.js", import.meta.url), "utf8");
assert.match(mainSource, /startAssessmentRoom\(1, null\)/);
assert.match(mainSource, /startAssessmentRoom\(roomNumber \+ 1/);
assert.doesNotMatch(mainSource, /TrainingEngine|continueTraining|TREASURE_GEM_|ROOM_KEY_|KEY_CLUE_|ROOM_EVIDENCE_|RED_BUTTON|EXIT_DOOR|FOLLOW_COMPANION|GO_ALONE/);
assert.doesNotMatch(mainSource, /companion/i);
assert.doesNotMatch(interactionSource, /companion|TREASURE_GEM_|ROOM_KEY_|KEY_CLUE_|ROOM_EVIDENCE_|RED_BUTTON|EXIT_DOOR/i);
assert.doesNotMatch(interactionSource, /TRAINING_|handleTrainingGeneric/);
assert.doesNotMatch(interactionSource, /TREASURE_GEM_|TREASURE|ROOM_KEY_|KEY_CLUE_|ROOM_EVIDENCE_|RED_BUTTON|EXIT_DOOR|KEY_FOUND|FAILURE|REWARD|clueMessages/);
assert.match(interactionSource, /ASSESSMENT_OPTION_/);
assert.match(interactionSource, /ASSESSMENT_CONTINUE/);
assert.doesNotMatch(sessionSource, /Training|training/);
assert.match(sessionSource, /this\.playerConsent = false;/, "session consent must start as opt-out");
assert.doesNotMatch(sessionSource, /tracker\.setEnabled\(PsychGameConfig\.dataCollectionEnabled\)/, "configured data collection must not enable telemetry before explicit player consent");
assert.doesNotMatch(specialistSource, /Training|training|برنامه تمرینی/);
assert.equal(fs.existsSync(new URL("../game/src/training", import.meta.url)), false);

const timeoutEvents = [];
const timeoutTracker = { log(type, payload) { timeoutEvents.push({ type, ...payload }); } };
const room1Timeout = new AssessmentRoom(scene, timeoutTracker, 1, { seed: "ROOM-01-TIMEOUT-FIXTURE" });
const firstTargetIndex = room1Timeout.responseSelectionSchedule.findIndex(trial => !trial.noGo);
assert.ok(firstTargetIndex >= 0, "Room 01 schedule must contain target trials");
[room1Timeout.responseSelectionSchedule[0], room1Timeout.responseSelectionSchedule[firstTargetIndex]] = [room1Timeout.responseSelectionSchedule[firstTargetIndex], room1Timeout.responseSelectionSchedule[0]];
room1Timeout.start();
assert.ok(room1Timeout.responseDeadline > 0, "Room 01 target trials must have a response window");
room1Timeout.responseDeadline = performance.now() - 1;
room1Timeout.update();
const room1Omission = timeoutEvents.find(event => event.type === "ASSESSMENT_NO_RESPONSE");
assert.ok(room1Omission, "Room 01 must record an omitted target response");
assert.equal(room1Omission.responseType, "omitted_go_response");
assert.equal(room1Omission.taskType, "RESPONSE_SELECTION_INHIBITION");
assert.equal(room1Omission.correct, false);
assert.equal(room1Omission.responseLatencyMs, null);
assert.equal(room1Timeout.trialIndex, 1);
assert.equal(room1Timeout.responses.length, 1);
const room9Timeout = new AssessmentRoom(scene, timeoutTracker, 9);
room9Timeout.start();
assert.ok(room9Timeout.responseDeadline > 0, "Room 09 target trials must have a response window");
room9Timeout.responseDeadline = performance.now() - 1;
room9Timeout.update();
const room9Omission = timeoutEvents.find(event => event.type === "ASSESSMENT_NO_RESPONSE" && event.taskType === "SUSTAINED_ATTENTION");
assert.ok(room9Omission, "Room 09 must record an omitted target response");
assert.equal(room9Omission.responseType, "omitted_go_response");
assert.equal(room9Omission.stimulusClass, "target");
assert.equal(room9Omission.correct, false);
assert.equal(room9Timeout.responses.length, 1);
console.log("YOL assessment room runtime tests passed");

const negativeStimulusTimingReport = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_14", roomName: "Response latency" },
    { type: "ASSESSMENT_STIMULUS_PRESENTED", roomId: "ROOM_14", stimulusOnsetLatenessMs: -5 }
  ]
});
assert.equal(
  negativeStimulusTimingReport.assessmentRoomSummary.ROOM_14.responseLatencySummary.timingQuality,
  "review_required_or_incomplete",
  "negative stimulus onset lateness must not be accepted as valid timing"
);

const missingStimulusTimingReport = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_14", roomName: "Response latency" },
    { type: "ASSESSMENT_STIMULUS_PRESENTED", roomId: "ROOM_14", stimulusOnsetLatenessMs: null, stimulusDelayMs: null },
    { type: "ROOM_COMPLETED", roomId: "ROOM_14" }
  ]
});
assert.equal(
  missingStimulusTimingReport.assessmentRoomSummary.ROOM_14.responseLatencySummary.timingQuality,
  "review_required_or_incomplete",
  "missing stimulus timing must not be converted to zero milliseconds"
);
assert.equal(missingStimulusTimingReport.assessmentRoomSummary.ROOM_14.meanStimulusDelayMs, null);

const responseClassificationReport = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_15", roomName: "Response inhibition" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_15", correct: true, responseType: "go_hit" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_15", correct: false, responseType: "commission_error_on_no_go" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_15", correct: null, responseType: "unscored_preference" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", correct: true, responseType: "correct_withholding" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", correct: false, responseType: "omitted_go_response" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", correct: null, responseType: "omitted_response_timeout" },
    { type: "ROOM_COMPLETED", roomId: "ROOM_15" }
  ]
});
const room15Classification = responseClassificationReport.assessmentRoomSummary.ROOM_15;
assert.equal(room15Classification.noResponseEventCount, 3);
assert.equal(room15Classification.withheldResponses, 1);
assert.equal(room15Classification.omittedGoResponseCount, 1);
assert.equal(room15Classification.unscoredTimeoutCount, 1);
assert.equal(room15Classification.correctResponses, 2);
assert.equal(room15Classification.incorrectResponses, 2);
assert.equal(room15Classification.unscoredResponses, 2);
assert.equal(responseClassificationReport.crossRoomSummary.noResponseEventCount, 3);
assert.equal(responseClassificationReport.crossRoomSummary.correctResponses, 2);
assert.equal(responseClassificationReport.crossRoomSummary.incorrectResponses, 2);
assert.equal(responseClassificationReport.crossRoomSummary.unscoredOutcomes, 2);
assert.equal(responseClassificationReport.crossRoomSummary.accuracyScopeNote.includes("different task types"), true);
assert.equal(responseClassificationReport.crossRoomSummary.accuracyPercent, null);

const malformedNoGoWithholdingReport = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_15", roomName: "Response inhibition" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_15", trialIndex: 0, responseInhibitionTrialType: "no_go" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", trialIndex: 0, responseInhibitionTrialType: "no_go", responseType: "correct_withholding", correct: true },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_15", trialIndex: 1, responseInhibitionTrialType: "no_go" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", trialIndex: 1, responseInhibitionTrialType: "no_go", responseType: "omitted_response_timeout", correct: null },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_15", trialIndex: 2, responseInhibitionTrialType: "no_go" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_15", trialIndex: 2, responseInhibitionTrialType: "no_go", responseType: "correct_withholding", correct: false },
    { type: "ROOM_COMPLETED", roomId: "ROOM_15" }
  ]
});
assert.equal(
  malformedNoGoWithholdingReport.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.correctWithholdingCount,
  1,
  "only explicitly correct withholding events may count as correct no-go withholding"
);
assert.equal(malformedNoGoWithholdingReport.assessmentRoomSummary.ROOM_15.withheldResponses, 1, "incorrect withholding must not inflate the correct withholding count");
assert.equal(malformedNoGoWithholdingReport.assessmentRoomSummary.ROOM_15.omittedResponses, 2, "incorrect withholding must remain visible as an omission/malformed no-response event");

const malformedWithholdingAnalysis = new BehaviorAnalyzer(malformedNoGoWithholdingReport.events).analyze();
assert.equal(malformedWithholdingAnalysis.rooms.ROOM_15.withheldCount, 1, "BehaviorAnalyzer must count only explicitly correct withholding");
assert.equal(malformedWithholdingAnalysis.rooms.ROOM_15.omittedCount, 2, "incorrect withholding and unscored timeout must remain omissions");
assert.equal(malformedWithholdingAnalysis.taskPerformance.withheldCount, 1);
assert.equal(malformedWithholdingAnalysis.taskPerformance.omittedCount, 2);

const invalidResponseLatencyReport = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_14", roomName: "Response latency" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_14", trialIndex: 0, trialCount: 3, responseLatencyTrialType: "simple" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_14", trialIndex: 0, responseLatencyTrialType: "simple", responseLatencyMs: "", correct: true },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_14", trialIndex: 1, trialCount: 3, responseLatencyTrialType: "simple" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_14", trialIndex: 1, responseLatencyTrialType: "simple", responseLatencyMs: -12, correct: true },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_14", trialIndex: 2, trialCount: 3, responseLatencyTrialType: "simple" },
    { type: "ASSESSMENT_RESPONSE", roomId: "ROOM_14", trialIndex: 2, responseLatencyTrialType: "simple", responseLatencyMs: 240, correct: true },
    { type: "ROOM_COMPLETED", roomId: "ROOM_14" }
  ]
});
assert.equal(
  invalidResponseLatencyReport.assessmentRoomSummary.ROOM_14.responseLatencySummary.simple.count,
  1,
  "empty and negative response latencies must be excluded from room-level timing statistics"
);
assert.equal(invalidResponseLatencyReport.assessmentRoomSummary.ROOM_14.meanResponseLatencyMs, 240);

assert.equal(invalidResponseLatencyReport.crossRoomSummary.meanResponseLatencyMs, 240);

const invalidBehaviorAnalyzer = new BehaviorAnalyzer(invalidResponseLatencyReport.events);
const invalidBehaviorAnalysis = invalidBehaviorAnalyzer.analyze();
assert.equal(invalidBehaviorAnalysis.rooms.ROOM_14.meanResponseLatencyMs, 240, "BehaviorAnalyzer room summaries must exclude empty and negative response latencies");
assert.equal(invalidBehaviorAnalysis.taskPerformance.meanResponseLatencyMs, 240, "cross-room BehaviorAnalyzer latency must exclude empty and negative values");
assert.equal(invalidBehaviorAnalysis.rooms.ROOM_14.responseCount, 3, "invalid latency values must not erase the underlying response count");

const malformedCatchWithholdingReport = SpecialistReport.build({
  events: [
    { type: "ROOM_ENTER", roomId: "ROOM_14", roomName: "Response latency" },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_14", trialIndex: 0, responseLatencyTrialType: "catch" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_14", trialIndex: 0, responseLatencyTrialType: "catch", responseType: "correct_withholding", correct: true },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_14", trialIndex: 1, responseLatencyTrialType: "catch" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_14", trialIndex: 1, responseLatencyTrialType: "catch", responseType: "omitted_response_timeout", correct: null },
    { type: "ASSESSMENT_TRIAL_STARTED", roomId: "ROOM_14", trialIndex: 2, responseLatencyTrialType: "catch" },
    { type: "ASSESSMENT_NO_RESPONSE", roomId: "ROOM_14", trialIndex: 2, responseLatencyTrialType: "catch", responseType: "correct_withholding", correct: false },
    { type: "ROOM_COMPLETED", roomId: "ROOM_14" }
  ]
});
assert.equal(
  malformedCatchWithholdingReport.assessmentRoomSummary.ROOM_14.responseLatencySummary.correctCatchWithholdingCount,
  1,
  "only explicitly correct catch-trial withholding events may count as correct"
);


// Room 15 event metadata must survive local browser-session persistence.
const localPersistenceSession = new SessionManager();
localPersistenceSession.context = { sessionDate: "2026-12-30T00:00:00.000Z", device: "test_device", language: "en", displayPixels: "360x800", inputMethods: ["keyboard", "touch"], browserContextNote: "test fixture" };
localPersistenceSession.playerConsent = true;
localPersistenceSession.tracker.setEnabled(true);
localPersistenceSession.tracker.log("OBJECT_INTERACTION", {
  roomId: "ROOM_15", taskVersion: "1.31.0", inputModality: "touch"
});
localPersistenceSession.tracker.log("ASSESSMENT_TRIAL_INTERRUPTED", {
  roomId: "ROOM_15", interruptionReason: "document_hidden", elapsedTrialMs: 420
});
localPersistenceSession.tracker.log("ASSESSMENT_TRIAL_INVALIDATED", {
  roomId: "ROOM_15", invalidationReason: "visibility_interruption", interruptionDurationMs: 830
});
const localStoredSession = JSON.parse(localStorage.getItem(localPersistenceSession.storageKey));
assert.deepEqual(
  localStoredSession.events.map(({ type, roomId, taskVersion, inputModality, interruptionReason, invalidationReason, interruptionDurationMs }) =>
    ({ type, roomId, taskVersion, inputModality, interruptionReason, invalidationReason, interruptionDurationMs })),
  [
    { type: "OBJECT_INTERACTION", roomId: "ROOM_15", taskVersion: "1.31.0", inputModality: "touch", interruptionReason: undefined, invalidationReason: undefined, interruptionDurationMs: undefined },
    { type: "ASSESSMENT_TRIAL_INTERRUPTED", roomId: "ROOM_15", taskVersion: undefined, inputModality: undefined, interruptionReason: "document_hidden", invalidationReason: undefined, interruptionDurationMs: undefined },
    { type: "ASSESSMENT_TRIAL_INVALIDATED", roomId: "ROOM_15", taskVersion: undefined, inputModality: undefined, interruptionReason: undefined, invalidationReason: "visibility_interruption", interruptionDurationMs: 830 }
  ],
  "Room 15 modality and interruption fields must survive localStorage serialization"
);
const localHistory = JSON.parse(localStorage.getItem("yol_local_sessions_v1"));
assert.ok(localHistory.some(entry => entry.sessionId === localPersistenceSession.getSessionId() && entry.events.length === 3),
  "Room 15 event metadata must also survive local session history persistence");

// Consent revocation must abort an active remote session transfer immediately.
const consentSession = new SessionManager();
consentSession.playerConsent = true;
consentSession.tracker.setEnabled(true);
const activeUploadController = new AbortController();
consentSession.remoteUploadController = activeUploadController;
consentSession.setConsent(false);
assert.equal(activeUploadController.signal.aborted, true, "revoking consent must abort the active remote upload");
assert.equal(consentSession.hasConsent(), false, "revoking consent must update the session consent state");
assert.equal(consentSession.tracker.isEnabled(), false, "revoking consent must disable future behavior tracking");
assert.equal(consentSession.remoteUploadController, activeUploadController, "the upload promise owns controller cleanup after abort");
