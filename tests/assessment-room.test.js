import assert from "node:assert/strict";
import * as THREE from "three";
import fs from "node:fs";
import vm from "node:vm";
import { AssessmentRoom, ASSESSMENT_ROOM_SPECS } from "../game/src/rooms/AssessmentRoom.js";
import { ROOM_ENVIRONMENT_THEMES, createAssessmentRoomEnvironment, createAssessmentCueGeometry, createAssessmentOptionGeometry } from "../game/src/rooms/AssessmentRoomVisuals.js";
import { SpecialistReport } from "../game/src/psychology/SpecialistReport.js";
import { BehaviorAnalyzer } from "../game/src/psychology/BehaviorAnalyzer.js";
import { YOLSpecialistAgent } from "../game/src/psychology/YOLSpecialistAgent.js";
import { InteractionSystem } from "../game/src/interaction/InteractionSystem.js";
const specialistPanelSource = fs.readFileSync(new URL("../game/src/ui/SpecialistPanel.js", import.meta.url), "utf8");
assert.match(specialistPanelSource, /@page\s*\{\s*size:A4 landscape;\s*margin:10mm;/, "Specialist report printing must use A4 paper with defined margins");
assert.match(specialistPanelSource, /body > \*:not\(#pg-specialist-panel\)\s*\{\s*display:none !important;/, "Printing the specialist report must hide the game and all other body-level content");
assert.match(specialistPanelSource, /#pg-specialist-panel \.report-actions\s*\{\s*display:none !important;/, "Print output must hide report controls");

const roomNumbers = Object.keys(ASSESSMENT_ROOM_SPECS).map(Number).sort((a, b) => a - b);
assert.deepEqual(roomNumbers, Array.from({ length: 20 }, (_, index) => index + 1));
const visualRoomNumbers = Object.keys(ROOM_ENVIRONMENT_THEMES).map(Number).sort((a, b) => a - b);
assert.deepEqual(visualRoomNumbers, roomNumbers, "Every assessment room must have a visual environment");
assert.equal(new Set(Object.values(ROOM_ENVIRONMENT_THEMES).map(theme => theme.id)).size, 20, "Every room environment must have a distinct theme");
assert.equal(createAssessmentCueGeometry(2).type, "RoundedBoxGeometry", "Box cues must use softened, rounded 3D edges");
assert.equal(createAssessmentOptionGeometry(5).type, "RoundedBoxGeometry", "Box response options must use softened, rounded 3D edges");
assert.equal(createAssessmentCueGeometry(1).parameters.radialSegments, 32, "Cylindrical cues must render with smooth geometry");
assert.equal(createAssessmentCueGeometry(4).parameters.tubularSegments, 48, "Torus cues must render with smooth geometry");
assert.equal(createAssessmentCueGeometry(7).type, "SphereGeometry", "Spherical cues must use a smooth sphere mesh");

for (const roomNumber of visualRoomNumbers) {
  const visualScene = new THREE.Scene();
  createAssessmentRoomEnvironment(visualScene, roomNumber);
  const tagged = visualScene.children.filter(object => object.userData?.visualLayer);
  const countLayer = layer => tagged.filter(object => object.userData.visualLayer === layer).length;
  assert.ok(countLayer("wall-panel") >= 4, `Room ${roomNumber} must include layered wall panels`);
  assert.ok(countLayer("wall-panel-frame") >= 16, `Room ${roomNumber} must include framed architectural details`);
  assert.equal(countLayer("ceiling-rail"), 4, `Room ${roomNumber} must include a finished ceiling perimeter`);
  assert.equal(countLayer("ceiling-sculpture"), 2, `Room ${roomNumber} must include the ceiling light sculpture`);
  assert.equal(countLayer("floor-joint"), 4, `Room ${roomNumber} must include subtle floor detailing`);
  assert.equal(countLayer("accent-light"), 2, `Room ${roomNumber} must include balanced accent lighting`);
  const translucentFloor = tagged.find(object => object.userData.visualLayer === "floor-inlay");
  assert.equal(translucentFloor?.material?.transparent, true, `Room ${roomNumber} must not use a solid accent slab as the floor`);
  assert.ok(translucentFloor.material.opacity <= 0.12, `Room ${roomNumber} floor inlay must remain subtle`);
}

const logged = [];
const dispatched = [];
globalThis.document = {
  getElementById() {
    return { textContent: "", style: {} };
  }
};
globalThis.window = {
  addEventListener() {},
  dispatchEvent(event) { dispatched.push(event); }
};

const scene = { add() {}, remove() {} };
const tracker = { log(type, payload) { logged.push({ type, ...payload }); } };
const polishedOrbScene = new THREE.Scene();
const polishedOrbRoom = new AssessmentRoom(polishedOrbScene, tracker, 5);
polishedOrbRoom.start();
assert.ok(polishedOrbRoom.objects.ASSESSMENT_OPTION_A, "Response options must remain interactive after visual polishing");
assert.equal(polishedOrbScene.children.filter(object => object.userData?.objectId === "ASSESSMENT_OPTION_A" && object.geometry?.type === "TorusGeometry").length, 1, "Response option halo must preserve its selectable object ID");

const clueHint = { textContent: "" };
const previousDocument = globalThis.document;
globalThis.document = { getElementById(id) { return id === "pg-hint" ? clueHint : null; } };
const readableClueEvents = [];
const readableClueRoom = new AssessmentRoom(new THREE.Scene(), { log(type, payload) { readableClueEvents.push({ type, ...payload }); } }, 6);
readableClueRoom.start();
readableClueRoom.ambiguityScenario = { scenarioId: "READABLE_CLUE_TEST", clues: ["سرنخ قابل خواندن برای آزمون", "سرنخ دوم", "سرنخ سوم"] };
readableClueRoom.recordAmbiguityClue(0);
assert.ok(clueHint.textContent.includes("سرنخ قابل خواندن برای آزمون"), "Room 6 must visibly reveal the inspected clue in Persian, not only log it");
assert.equal(readableClueEvents.at(-1).clueDescription, "سرنخ قابل خواندن برای آزمون");
globalThis.document = previousDocument;

const integrationEvents = [];
const integrationTracker = { log(type, payload) { integrationEvents.push({ type, ...payload }); } };
const dwellEvents = [];
const dwellTracker = { log(type, payload) { dwellEvents.push({ type, ...payload }); } };
const dwellInteraction = new InteractionSystem({}, dwellTracker);
dwellInteraction.roomNumber = 5;
dwellInteraction.lastLookedObject = "ASSESSMENT_EVIDENCE_CARD_0";
dwellInteraction.lookStartTime = performance.now() - 120;
dwellInteraction.setRoom({}, 6);
assert.equal(dwellEvents[0].type, "OBJECT_LOOK_END");
assert.equal(dwellEvents[0].roomId, "ROOM_05", "Dwell ending during a room transition must remain attributed to the previous room");
const dwellReport = SpecialistReport.build({ events: dwellEvents });
assert.equal(dwellReport.lookSummary[0].roomId, "ROOM_05", "Dwell duration must be attributable to the correct room in the report");

const evidenceReviewEvents = [];
const evidenceReviewRoom = new AssessmentRoom(scene, { log(type, payload) { evidenceReviewEvents.push({ type, ...payload }); } }, 5);
evidenceReviewRoom.start();
assert.ok(evidenceReviewRoom.objects.ASSESSMENT_OPTION_A && evidenceReviewRoom.objects.ASSESSMENT_OPTION_B && evidenceReviewRoom.objects.ASSESSMENT_OPTION_C, "Room 5 must expose its three evidence-based answer choices");
assert.equal(evidenceReviewRoom.objects.ASSESSMENT_OPTION_UNKNOWN, undefined, "Room 5 must not display an unused fourth answer pad");
assert.equal(evidenceReviewRoom.evidenceScenarioSchedule.length, 6);
for (const scenario of evidenceReviewRoom.evidenceScenarioSchedule) {
  assert.equal(scenario.cards.length, 3, "Room 5 must provide three complementary evidence cards");
  assert.ok(scenario.cards.every(card => !/بیشترین|بزرگ‌ترین|کوتاه‌ترین|کمترین|پاسخ درست/.test(card)), "No single Room 5 card may disclose the answer directly");
  assert.ok(scenario.question && scenario.choices.length === 3 && Number.isInteger(scenario.expectedOption));
}
const evidenceScenarioIds = [];
evidenceReviewRoom.choose("ASSESSMENT_OPTION_A");
assert.equal(evidenceReviewRoom.trialIndex, 0, "Room 5 must block answers until all three evidence cards are reviewed");
assert.ok(evidenceReviewEvents.some(event => event.type === "ASSESSMENT_RESPONSE_BLOCKED" && event.reason === "evidence_cards_not_all_reviewed"));
for (let trial = 0; trial < 6; trial += 1) {
  const scenario = evidenceReviewRoom.evidenceScenario;
  evidenceScenarioIds.push(scenario.scenarioId);
  for (let cardIndex = 0; cardIndex < 3; cardIndex += 1) evidenceReviewRoom.choose("ASSESSMENT_EVIDENCE_CARD_" + cardIndex);
  evidenceReviewRoom.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][scenario.expectedOption]);
}
assert.equal(new Set(evidenceScenarioIds).size, 6, "Room 5 must present six distinct evidence-review scenarios");
assert.ok(evidenceReviewRoom.responses.every(response => response.correct === true && response.evidenceScenarioId && response.evidenceQuestion && response.evidenceChoiceLabel === response.evidenceExpectedLabel), "Room 5 must score the answer against the presented evidence rather than a generic pattern");
assert.ok(evidenceReviewEvents.filter(event => event.type === "ASSESSMENT_EVIDENCE_CARD_VIEWED").every(event => event.evidenceContent && event.evidenceScenarioId), "Room 5 card views must record the actual evidence content and scenario");
const selfReportEvents = [];
const selfReportRoom = new AssessmentRoom(scene, { log(type, payload) { selfReportEvents.push({ type, ...payload }); } }, 8);
selfReportRoom.start();
for (const option of ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_UNKNOWN"]) selfReportRoom.choose(option);
const selfReportResponses = selfReportEvents.filter(event => event.type === "ASSESSMENT_RESPONSE");
assert.deepEqual(selfReportResponses.map(event => event.selfReportTimeframe), ["در همین لحظه", "در ۷ روز گذشته", "در ۷ شب گذشته"]);
assert.deepEqual(selfReportResponses.map(event => event.selectedOption), [0, 1, 3], "Room 8 must expose all four ordinal levels");
assert.ok(selfReportResponses.every(event => event.responseScored === false && event.correct === null && event.expectedOption === null && event.responseType === "self_report"), "Room 8 self-report must remain explicitly unscored");
const focusedReviewReport = SpecialistReport.build({ events: [...evidenceReviewEvents, ...selfReportEvents].map((event, eventIndex) => ({ ...event, eventIndex, elapsedMs: eventIndex * 100 })) });
assert.equal(focusedReviewReport.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.scenarioResponses.length, 6);
assert.ok(focusedReviewReport.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.scenarioResponses.every(item => item.question && item.selectedChoice && item.cardsViewed.length === 3));
assert.deepEqual(focusedReviewReport.assessmentRoomSummary.ROOM_08.selfReportSummary.dimensions.map(item => item.timeframe), ["در همین لحظه", "در ۷ روز گذشته", "در ۷ شب گذشته"]);
assert.deepEqual(focusedReviewReport.assessmentRoomSummary.ROOM_08.selfReportSummary.dimensions.map(item => item.selectedLevel), ["کم", "متوسط", "خیلی خوب"]);
assert.match(ASSESSMENT_ROOM_SPECS[8].prompt, /کم، متوسط، زیاد، خیلی زیاد/);
assert.match(ASSESSMENT_ROOM_SPECS[8].prompt, /خیلی ضعیف، ضعیف، خوب، خیلی خوب/);

const uncertaintyEvents = [];
const uncertaintyRoom = new AssessmentRoom(scene, { log(type, payload) { uncertaintyEvents.push({ type, ...payload }); } }, 12);
uncertaintyRoom.start();
const uncertaintyIds = [];
const uncertaintyQualityCounts = { high: 0, medium: 0, insufficient: 0 };
for (let trial = 0; trial < 18; trial += 1) {
  const scenario = uncertaintyRoom.uncertaintyTrial;
  uncertaintyIds.push(scenario.id);
  uncertaintyQualityCounts[scenario.quality] += 1;
  assert.ok(scenario.prompt && scenario.evidence.length === 3 && scenario.options.length === 3, "Room 12 must present a concrete question, three evidence items and three answer choices");
  const expectedId = scenario.expectedOption === 3 ? "ASSESSMENT_OPTION_UNKNOWN" : ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][scenario.expectedOption];
  uncertaintyRoom.choose(expectedId);
  assert.equal(uncertaintyRoom.uncertaintyPhase, "confidence", "Room 12 must collect confidence after the evidence-based decision");
  uncertaintyRoom.choose("ASSESSMENT_OPTION_B");
  const response = uncertaintyRoom.responses.at(-1);
  assert.equal(response.uncertaintyScenarioId, scenario.id);
  assert.equal(response.correct, true, "The expected answer must be derived from the presented evidence");
  assert.equal(response.confidenceRating, 2, "Confidence must be linked to the preceding decision");
}
assert.equal(new Set(uncertaintyIds).size, 18, "Room 12 must present 18 unique evidence scenarios");
assert.deepEqual(uncertaintyQualityCounts, { high: 6, medium: 6, insufficient: 6 }, "Room 12 must balance the three evidence-quality conditions");
assert.ok(uncertaintyEvents.some(event => event.type === "ASSESSMENT_TASK_TRIALS_FINISHED" && event.roomId === "ROOM_12" && event.trialCount === 18 && event.responseCount === 18), "Room 12 must record completion of all 18 decision-and-confidence trials before the user exits the room");
const uncertaintyConfidenceEvents = uncertaintyEvents.filter(event => event.type === "ASSESSMENT_CONFIDENCE_RATING");
assert.equal(uncertaintyConfidenceEvents.length, 18);
assert.ok(uncertaintyConfidenceEvents.every(event => event.uncertaintyScenarioId && event.correct === true && event.selectedOption !== null), "Confidence events must be linked to the exact decision and its correctness");

const sustainedAttentionEvents = [];
const sustainedAttentionRoom = new AssessmentRoom(scene, { log(type, payload) { sustainedAttentionEvents.push({ type, ...payload }); } }, 9);
sustainedAttentionRoom.start();
for (let trial = 0; trial < 32; trial += 1) {
  if (sustainedAttentionRoom.noGo) {
    sustainedAttentionRoom.choose("ASSESSMENT_OPTION_A");
    assert.equal(sustainedAttentionRoom.responses.at(-1).stimulusClass, "non_target", "Room 9 commission errors must be attributed to non-target trials");
  } else {
    sustainedAttentionRoom.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][sustainedAttentionRoom.expectedOption]);
    assert.equal(sustainedAttentionRoom.responses.at(-1).stimulusClass, "target");
  }
}
const sustainedClasses = sustainedAttentionEvents.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED").map(event => event.stimulusClass);
assert.equal(sustainedClasses.length, 32);
assert.equal(sustainedClasses.filter(value => value === "non_target").length, 8);
assert.equal(sustainedClasses.filter(value => value === "target").length, 24);

const flankerEvents = [];
const flankerRoom = new AssessmentRoom(scene, { log(type, payload) { flankerEvents.push({ type, ...payload }); } }, 11);
flankerRoom.start();
const flankerCounts = { congruent: 0, incongruent: 0, neutral: 0 };
for (let trial = 0; trial < 18; trial += 1) {
  const condition = flankerRoom.flankerCondition;
  flankerCounts[condition] += 1;
  const targetRotation = flankerRoom.flankerArrows[2].rotation.z;
  for (let arrowIndex = 0; arrowIndex < 5; arrowIndex += 1) {
    if (arrowIndex === 2) {
      assert.equal(flankerRoom.flankerArrows[arrowIndex].children[1].visible, true, "The central target arrow must always remain visible");
      continue;
    }
    const arrow = flankerRoom.flankerArrows[arrowIndex];
    if (condition === "neutral") {
      assert.equal(arrow.children[1].visible, false, "Neutral flankers must not point in a competing direction");
    } else {
      assert.equal(arrow.children[1].visible, true);
      assert.equal(arrow.rotation.z === targetRotation, condition === "congruent", "Flanker direction must match the declared condition");
    }
  }
  flankerRoom.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][flankerRoom.expectedOption]);
}
assert.deepEqual(flankerCounts, { congruent: 6, incongruent: 6, neutral: 6 });
const flankerResponses = flankerEvents.filter(event => event.type === "ASSESSMENT_RESPONSE");
assert.equal(flankerResponses.length, 18);
assert.ok(flankerResponses.every(event => ["congruent", "incongruent", "neutral"].includes(event.distractorCondition) && Number.isInteger(event.flankerTargetDirection)), "Room 11 responses must preserve the condition and target direction used for analysis");

const searchQualityEvents = [];
const searchQualityRoom = new AssessmentRoom(scene, { log(type, payload) { searchQualityEvents.push({ type, ...payload }); } }, 2);
assert.equal(searchQualityRoom.searchTargetSchedule.length, 10, "Room 2 must schedule all ten visual-search trials");
assert.equal(new Set(searchQualityRoom.searchTargetSchedule).size, 10, "Room 2 must not repeat a target location within the ten-trial set");
assert.ok(searchQualityRoom.searchTargetSchedule.every(index => Number.isInteger(index) && index >= 0 && index < 12), "Room 2 target locations must stay within the twelve visible items");
searchQualityRoom.start();
for (let trialIndex = 0; trialIndex < searchQualityRoom.trialCount; trialIndex += 1) {
  searchQualityRoom.trialIndex = trialIndex;
  searchQualityRoom.beginTrial();
  const visibleTargets = searchQualityRoom.searchItems.filter(item => item.geometry === searchQualityRoom.searchTargetGeometry);
  assert.equal(visibleTargets.length, 1, "each Room 2 trial must display exactly one target");
  assert.equal(searchQualityRoom.searchItems[searchQualityRoom.searchTargetIndex], visibleTargets[0], "the scheduled target index must match the only visible target");
}
searchQualityRoom.trialIndex = 0;
searchQualityRoom.beginTrial();
searchQualityRoom.choose("ASSESSMENT_SEARCH_ITEM_" + ((searchQualityRoom.searchTargetIndex + 1) % 12));
assert.equal(searchQualityRoom.responses[0].correct, false, "visual search must record an incorrect target selection");

const routeQualityEvents = [];
const routeQualityRoom = new AssessmentRoom(scene, { log(type, payload) { routeQualityEvents.push({ type, ...payload }); } }, 4);
routeQualityRoom.start();
assert.equal(routeQualityRoom.routeLayouts.length, 6, "Room 4 must provide six distinct maze layouts");
assert.equal(new Set(routeQualityRoom.routeLayouts.map(layout => layout.join("|"))).size, 6, "Room 4 maze layouts must not repeat");
assert.equal(routeQualityRoom.routeSolution[0].join(","), "4,0");
assert.equal(routeQualityRoom.routeSolution.at(-1).join(","), "0,4");
assert.ok(routeQualityRoom.routeSolution.every(([row, column]) => !routeQualityRoom.routeBlockedCells.has(row + "," + column)), "Room 4 computed route must avoid every wall");
assert.equal(routeQualityRoom.routeOptimalLength, 8, "Each generated maze must expose its computed shortest path length");
const spatialSolutions = [];
for (let layoutIndex = 0; layoutIndex < routeQualityRoom.routeLayouts.length; layoutIndex += 1) {
  routeQualityRoom.trialIndex = layoutIndex;
  routeQualityRoom.setSpatialRouteForTrial();
  spatialSolutions.push(routeQualityRoom.routeSolution.map(cell => cell.join(",")).join("|"));
  assert.equal(routeQualityRoom.routeSolution.length - 1, routeQualityRoom.routeOptimalLength, "Computed optimal route must match its path length");
  assert.ok(routeQualityRoom.routeSolution.every(([row, column]) => !routeQualityRoom.routeBlockedCells.has(row + "," + column)), "Every trial route must avoid blocked cells");
  assert.ok(routeQualityRoom.routeLayouts[layoutIndex].every(cell => routeQualityRoom.objects["ASSESSMENT_ROUTE_NODE_" + cell.replace(",", "_")]), "Wall tiles must remain represented as visible, non-traversable scene objects");
}
assert.equal(new Set(spatialSolutions).size, 6, "All six Room 4 trials must have distinct optimal routes");
routeQualityRoom.trialIndex = 0;
routeQualityRoom.setSpatialRouteForTrial();
routeQualityRoom.choose("ASSESSMENT_ROUTE_NODE_0_0");
assert.equal(routeQualityRoom.routePath.length, 0, "route planning must require the marked start cell");
const blockedCell = [...routeQualityRoom.routeBlockedCells][0].split(",").map(Number);
routeQualityRoom.choose("ASSESSMENT_ROUTE_NODE_" + blockedCell[0] + "_" + blockedCell[1]);
assert.equal(routeQualityRoom.routePath.length, 0, "blocked cells must not be added to the route");
assert.ok(routeQualityEvents.some(event => event.type === "ASSESSMENT_ROUTE_STEP" && event.reason === "blocked_cell"), "Room 4 must record blocked-cell attempts");
routeQualityRoom.choose("ASSESSMENT_ROUTE_NODE_4_0");
routeQualityRoom.choose("ASSESSMENT_ROUTE_NODE_2_0");
assert.deepEqual(routeQualityRoom.routePath, [[4, 0]], "route planning must reject non-adjacent moves");
const interaction = new InteractionSystem({}, integrationTracker);
const roomTwo = new AssessmentRoom(scene, integrationTracker, 2);
roomTwo.start();
interaction.setRoom(roomTwo, 2);
interaction.currentTarget = { userData: { objectId: "ASSESSMENT_SEARCH_ITEM_" + roomTwo.searchTargetIndex } };
interaction.interact();
assert.equal(roomTwo.responses.length, 1, "Room 02 assessment options must bypass legacy narrative handlers");
assert.equal(integrationEvents.some(event => String(event.type).startsWith("TRAINING_")), false);
roomTwo.trialIndex = roomTwo.trialCount;
interaction.currentTarget = { userData: { objectId: "ASSESSMENT_CONTINUE" } };
interaction.interact();
assert.equal(roomTwo.completed, true, "assessment continue action must complete the active room");

const roomOneCommissionEvents = [];
const roomOneCommissionRoom = new AssessmentRoom(scene, { log(type, payload) { roomOneCommissionEvents.push({ type, ...payload }); } }, 1);
roomOneCommissionRoom.start();
roomOneCommissionRoom.trialIndex = 3;
roomOneCommissionRoom.beginTrial();
assert.equal(roomOneCommissionRoom.noGo, true, "Room 1 must schedule a no-go signal in its fourth trial");
assert.equal(roomOneCommissionRoom.cue.visible, false, "Room 1 must hide the generic center cue so No-Go is visually dark");
assert.deepEqual(roomOneCommissionRoom.radarBeacons.map(beacon => beacon.position.x), [-0.82, 0, 0.82], "Room 1 signals must use the compact centered phone layout");
assert.deepEqual(
  [roomOneCommissionRoom.objects.ASSESSMENT_OPTION_A, roomOneCommissionRoom.objects.ASSESSMENT_OPTION_B, roomOneCommissionRoom.objects.ASSESSMENT_OPTION_C].map(pad => pad.position.x),
  [-0.82, 0, 0.82],
  "Each Room 1 response pad must align horizontally with its matching signal"
);
assert.deepEqual(
  roomOneCommissionRoom.radarBeacons.map((beacon, index) => beacon.name),
  ["ROOM_01_SIGNAL_0", "ROOM_01_SIGNAL_1", "ROOM_01_SIGNAL_2"],
  "Room 1 signal lenses must have stable IDs for mobile viewport verification"
);
roomOneCommissionRoom.choose("ASSESSMENT_OPTION_A");
assert.equal(roomOneCommissionRoom.responses.at(-1).responseType, "commission_error_on_no_go", "Responding to a no-go signal must be logged as a commission error");
assert.equal(roomOneCommissionRoom.responses.at(-1).correct, false);

for (let roomNumber = 1; roomNumber <= 20; roomNumber += 1) {
  const room = new AssessmentRoom(scene, tracker, roomNumber);
  room.start({ previousRoom: `ROOM_${String(roomNumber - 1).padStart(2, "0")}` });
  assert.equal(room.environmentProfile?.id, ROOM_ENVIRONMENT_THEMES[roomNumber].id, `Room ${roomNumber} must activate its own visual profile`);
  assert.ok(room.cue?.geometry, `Room ${roomNumber} must create a room-specific cue geometry`);
  for (let trial = 0; trial < room.trialCount; trial += 1) {
    if (roomNumber === 1) assert.equal(room.radarBeacons?.length, 3, "Room 01 must render three radar target beacons");
    if (roomNumber === 11) assert.equal(room.flankerArrows?.length, 5, "Room 11 must render a five-arrow flanker stimulus");
    if (roomNumber === 16) assert.equal(room.routeChoicePaths?.length, 3, "Room 16 must render three distinct route choices");
    if (roomNumber === 17) {
      assert.equal(room.delayChoiceTowers?.length, 3, "Room 17 must render three delay-reward towers");
      assert.deepEqual(room.delayChoiceTimeBars.map(bar => Number(bar.scale.x.toFixed(2))), room.delayChoiceTrial.options.map(option => ({ 0: 0.35, 1: 0.68, 2: 1 })[option.canonicalOptionIndex]), "Room 17 time bars must follow the actual randomized delay option, not its screen position");
    }
    if (roomNumber === 18) assert.equal(Boolean(room.objects.ASSESSMENT_OPTION_A && room.objects.ASSESSMENT_OPTION_B && room.objects.ASSESSMENT_OPTION_C), true, "Room 18 must render a three-control dual-task console");
    if (roomNumber === 19) assert.equal(room.ruleSwitchTokens?.length === 3 && Boolean(room.ruleSwitchIndicator), true, "Room 19 must render a rule-switching board");
    if (roomNumber === 20) assert.equal(room.integratedZones?.length, 3, "Room 20 must render three integrated challenge zones");
    if (roomNumber === 12) assert.equal(room.evidenceQualityCards?.length, 3, "Room 12 must render three evidence-quality cards");
    if (roomNumber === 13) { assert.equal(room.contingencyMarkers?.length, 3, "Room 13 must render a three-position rule-mapping board"); assert.ok(room.contingencyRuleBeacon, "Room 13 must show the current target cue without highlighting the correct response position"); assert.equal(room.contingencyMarkers.every(marker => marker.material.emissiveIntensity < 0.1), true); }
    if (roomNumber === 14) assert.equal(room.timingDialMarks?.length, 12, "Room 14 must render a timing dial");
    if (roomNumber === 15) assert.equal(Boolean(room.objects.ASSESSMENT_OPTION_B) && !room.objects.ASSESSMENT_OPTION_A && !room.objects.ASSESSMENT_OPTION_C, true, "Room 15 must use one central response button");
    if (roomNumber === 2) {
      room.choose("ASSESSMENT_SEARCH_ITEM_" + room.searchTargetIndex);
      continue;
    }
    if (roomNumber === 4) {
      for (const [row, column] of room.routeSolution) room.choose("ASSESSMENT_ROUTE_NODE_" + row + "_" + column);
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
      continue;
    }
    if (roomNumber === 1) {
      if (trial === 0) {
        const beforeTrial = room.trialIndex;
        room.responseDeadline = performance.now() - 1;
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
        assert.equal(room.trialIndex, beforeTrial + 1, "Room 1 must close an expired go trial before accepting a late tap");
        assert.equal(room.responses.at(-1).responseType, "omitted_go_response", "Room 1 must record a missed go response");
        assert.equal(room.responses.at(-1).selectedOption, null, "A late tap must not be recorded as a selected option");
      } else {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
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
      if (room.noGo) {
        const catchTrialIndex = room.trialIndex;
        room.trialInitiatedAt = performance.now();
        room.update();
        assert.equal(room.trialIndex, catchTrialIndex, "Room 14 catch trials must not finish before their foreperiod");
        assert.equal(room.stimulusVisible, false, "Room 14 catch trials must preserve the initial foreperiod");
        room.trialInitiatedAt = performance.now() - room.stimulusDelayMs;
        room.update();
        assert.equal(room.stimulusVisible, true, "Room 14 catch window begins only after the foreperiod");
        room.noGoDeadline = performance.now() - 1;
        room.update();
      } else {
        room.trialInitiatedAt = performance.now() - room.stimulusDelayMs;
        room.update();
        const option = room.expectedOption === 1 ? "ASSESSMENT_OPTION_B" : ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption];
        room.choose(option);
      }
      continue;
    }
    if (roomNumber === 8) assert.equal(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"].every(id => Boolean(room.objects[id])), true, "Room 08 must use a four-level tactile scale");
    if (roomNumber === 9) assert.equal(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"].every(id => Boolean(room.objects[id])), true, "Room 09 must use three signal response pads");
    if (roomNumber === 10) assert.equal(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"].every(id => Boolean(room.objects[id])), true, "Room 10 must use three comparison cards");
    if (roomNumber === 9) {
      if (trial === 0) {
        room.responseDeadline = performance.now() - 1;
        room.update();
      } else {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      }
      continue;
    }
    if (roomNumber === 11) {
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      continue;
    }
    if (roomNumber === 5) {
      assert.equal(room.objects.ASSESSMENT_OPTION_UNKNOWN, undefined, "Room 05 must not show a fourth answer button when only three answers exist");
      assert.equal(room.evidenceCardObjects.length, 3, "Room 05 must show three polished evidence cards");
      assert.ok(room.evidenceCardObjects.every(item => item.group.children.length >= 5), "Room 05 evidence cards must contain structured visual details");
      assert.ok(room.evidenceCardObjects.every(item => item.group.children[0].geometry.type === "RoundedBoxGeometry" && item.group.children[1].geometry.type === "RoundedBoxGeometry"), "Room 05 evidence cards must use rounded premium 3D frames");
      room.choose("ASSESSMENT_EVIDENCE_CARD_0");
      room.choose("ASSESSMENT_EVIDENCE_CARD_1");
      room.choose("ASSESSMENT_EVIDENCE_CARD_2");
      room.recordRecheck();
    }
    if (roomNumber === 6) {
      assert.ok(room.objects.ASSESSMENT_OPTION_UNKNOWN, "Room 06 must provide the fourth 'unknown' option");
      assert.equal(["ASSESSMENT_AMBIGUITY_CLUE_0","ASSESSMENT_AMBIGUITY_CLUE_1","ASSESSMENT_AMBIGUITY_CLUE_2"].every(id => room.objects[id]?.children?.length >= 4), true, "Room 06 must render recognizable clue-card visuals");
      assert.equal(room.objects.ASSESSMENT_AMBIGUITY_CLUE_0.geometry.type, "RoundedBoxGeometry", "Room 06 clue cards must use rounded premium 3D frames");
      const beforeUnreviewedChoice = room.trialIndex;
      room.choose("ASSESSMENT_OPTION_UNKNOWN");
      assert.equal(room.trialIndex, beforeUnreviewedChoice, "Room 6 must block interpretation until all three clues are reviewed");
      room.choose("ASSESSMENT_AMBIGUITY_CLUE_0");
      room.choose("ASSESSMENT_AMBIGUITY_CLUE_1");
      room.choose("ASSESSMENT_AMBIGUITY_CLUE_2");
    }
    if (roomNumber === 20) {
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      continue;
    }
    if (roomNumber === 19) {
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      continue;
    }
    if (roomNumber === 16) {
      const semanticPreference = room.approachAvoidanceTrial.canonicalOptionIndices.indexOf(0);
      room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][semanticPreference]);
      continue;
    }
    if (roomNumber === 15) {
      room.noGoDeadline = room.noGo ? 0 : room.noGoDeadline;
      if (room.noGo) room.update();
      else room.choose("ASSESSMENT_OPTION_B");
      continue;
    }
    if (roomNumber === 18) {
      while (!room.secondaryFlashSequenceDone) {
        room.nextSecondaryFlashAt = 0;
        room.update();
      }
      if (room.dividedAttentionPhase !== "secondary_only") {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.expectedOption]);
      }
      if (room.dividedAttentionPhase !== "primary_only") {
        room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][room.secondaryExpectedCount - 1]);
      }
      continue;
    }
    room.choose(["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C"][trial % 3]);
  }
  assert.equal(room.responses.length, roomNumber === 18 ? 24 : roomNumber === 3 ? 14 : room.trialCount, `room ${roomNumber} response ledger count`);
  assert.equal(room.completed, false, "room must not complete before explicit continue action");
  room.finish();
  assert.equal(room.completed, true);
}

assert.equal(dispatched.length, 21);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_RESPONSE").length, 272);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").length, 27);
assert.equal(logged.filter(event => event.roomId === "ROOM_09" && event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_target_response").length, 1, "Room 09 must record missed target responses instead of stalling the trial");
assert.equal(logged.filter(event => event.roomId === "ROOM_09" && event.type === "ASSESSMENT_NO_RESPONSE" && event.responseType === "omitted_target_response").every(event => event.stimulusClass === "target" && event.correct === false), true);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").filter(event => event.responseInhibitionTrialType === "no_go").every(event => event.correct === true && event.taskType === "RESPONSE_INHIBITION"), true);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_NO_RESPONSE").filter(event => event.responseType === "omitted_go_response").every(event => event.correct === false), true);
assert.deepEqual([...new Set(logged.filter(event => event.taskVersion).map(event => event.taskVersion))].sort(), ["1.16.0", "1.17.0", "1.18.0", "1.19.4", "1.20.1", "1.21.1", "1.22.3", "1.23.2", "1.24.0", "1.25.1", "1.26.2", "1.27.1", "1.28.1", "1.29.3", "1.30.1", "1.31.3", "1.32.1", "1.33.1", "1.34.2", "1.38.0"]);
assert.ok(logged.filter(event => event.roomId === "ROOM_12" && event.taskVersion).every(event => event.taskVersion === "1.26.2"));
assert.equal(logged.filter(event => event.type === "ROOM_COMPLETED").length, 20);
const stationEvents = logged.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.interactionStation);
assert.equal(new Set(stationEvents.map(event => event.roomId)).size, 20, "Every room must emit its own interaction station metadata");
assert.equal(new Set(stationEvents.map(event => event.interactionStation)).size, 20, "Every room must use a distinct interaction station identifier");
assert.equal(logged.some(event => String(event.type).startsWith("TRAINING_")), false);

const behaviorSummary = new BehaviorAnalyzer(logged).analyze();
assert.equal(behaviorSummary.roomCoverage.expectedRoomCount, 20);
assert.equal(behaviorSummary.roomCoverage.completedRoomCount, 20);
assert.equal(behaviorSummary.taskPerformance.trialOutcomeCount, 299);
assert.ok(Number.isFinite(behaviorSummary.rooms.ROOM_14.behavioralSignals.medianResponseLatencyMs), "Reaction-time room must expose a median latency");
assert.ok(behaviorSummary.rooms.ROOM_14.behavioralSignals.latencyStandardDeviationMs >= 0, "Reaction-time room must expose latency variability");
assert.equal(behaviorSummary.rooms.ROOM_15.behavioralSignals.commissionErrorCount, 0, "Correctly withheld no-go responses must not be counted as commission errors");
assert.equal(behaviorSummary.rooms.ROOM_15.behavioralSignals.omissionCount, 0, "Correctly withheld no-go responses must not be mislabeled as omissions");
assert.equal(behaviorSummary.rooms.ROOM_15.behavioralSignals.correctWithholdingCount, 10);
assert.ok(behaviorSummary.rooms.ROOM_06.behavioralSignals.interpretationBoundary.includes("تشخیصی"));
assert.equal(behaviorSummary.rooms.ROOM_10.behavioralSignals.repeatedItemPairCount, 6, "Repeated decision items must be grouped for within-session agreement");
assert.ok(behaviorSummary.rooms.ROOM_10.behavioralSignals.repeatedItemAgreementRate >= 0 && behaviorSummary.rooms.ROOM_10.behavioralSignals.repeatedItemAgreementRate <= 1);
assert.equal("clinicalScreeningSupport" in behaviorSummary, false);
assert.equal("impulsivity" in behaviorSummary, false);

const report = SpecialistReport.build({
  playerCode: "PLAYER-ASSESSMENT",
  sessionId: "assessment-smoke",
  events: logged.map((event, eventIndex) => ({ ...event, eventIndex, elapsedMs: eventIndex * 100 }))
});
assert.equal(report.dataQuality.expectedRooms.length, 20);
assert.equal(report.specialistReportEn.language, "en");
assert.equal(report.specialistReportEn.roomObservations.length, 20);
assert.equal(report.specialistReportEn.crossRoomSummary.trialOutcomeCount, 299);
assert.equal(report.specialistReportFa.schemaVersion, 2);
assert.equal(report.specialistReportFa.language, "fa-IR");
assert.match(report.specialistReportFa.title, /گزارش توصیفی/);
assert.match(report.specialistReportFa.interpretationBoundary, /تشخیص مستقل نیست/);

assert.match(specialistPanelSource, /direction: "rtl"/, "Specialist report UI must be right-to-left");
assert.match(specialistPanelSource, /گزارش فارسی ارزیابی رفتاری/, "Specialist report UI must be Persian-first");
assert.match(specialistPanelSource, /چاپ \/ ذخیره PDF/, "Persian specialist report must support print-to-PDF");
assert.match(specialistPanelSource, /size:A4 landscape/, "The eleven-column specialist report must use landscape A4 for legibility");
assert.match(specialistPanelSource, /thead \{ display:table-header-group; \}/, "Specialist report table headers must repeat on printed pages");
assert.match(specialistPanelSource, /tr \{ break-inside:avoid; page-break-inside:avoid; \}/, "Specialist report table rows must not split across printed pages");
assert.match(specialistPanelSource, /مکث روی هدف مرکزی/, "Persian report must include visual dwell observations");
assert.match(specialistPanelSource, /تعامل‌های تکرارشده/, "Persian report must include repeated interaction observations");
assert.match(specialistPanelSource, /کارت‌های بررسی‌شده/, "Persian report must show which evidence cards were reviewed");
assert.match(specialistPanelSource, /بازه زمانی ثبت‌نشده/, "Persian report must display explicit self-report timeframes");
assert.match(report.specialistReportFa.observationMethodFa, /ردیابی چشم یا اندازه‌گیری نگاه واقعی نیست/);
assert.equal(report.specialistReportEn.contextAndConfounders.collectionStatus, "not_systematically_collected");
assert.equal(report.specialistReportEn.contextAndConfounders.collected.length, 0);
assert.match(report.specialistReportFa.contextAndConfounders.interpretationNote, /اندازه‌گیری نشده‌اند/);
assert.ok(report.specialistReportFa.contextAndConfounders.notAssessed.some(item => item.includes("حدت بینایی")));
assert.ok(report.specialistReportFa.contextAndConfounders.notAssessed.some(item => item.includes("محدودیت حرکتی")));
assert.ok(report.specialistReportFa.contextAndConfounders.notAssessed.some(item => item.includes("داروها")));
assert.match(specialistPanelSource, /contextAndConfounders\?\.notAssessed/, "Persian report must visibly list unmeasured confounding factors");
assert.match(report.specialistReportEn.observedBehavior, /not clinically validated instruments|not clinically validated/i);
assert.equal(report.decisionCount, 272);
assert.equal(report.roomDetails.ROOM_01.taskVersion, "1.38.0");
assert.equal(report.assessmentRoomSummary.ROOM_01.taskVersion, "1.38.0");
assert.equal(report.assessmentRoomSummary.ROOM_02.taskVersion, "1.16.0");
assert.equal(report.assessmentRoomSummary.ROOM_03.taskVersion, "1.17.0");
assert.equal(report.assessmentRoomSummary.ROOM_04.taskVersion, "1.18.0");
assert.equal(report.assessmentRoomSummary.ROOM_05.taskVersion, "1.19.4");
assert.equal(report.assessmentRoomSummary.ROOM_06.taskVersion, "1.20.1");
assert.equal(report.assessmentRoomSummary.ROOM_07.taskVersion, "1.21.1");
assert.equal(report.assessmentRoomSummary.ROOM_08.taskVersion, "1.22.3");
assert.equal(report.assessmentRoomSummary.ROOM_09.taskVersion, "1.23.2");
assert.equal(report.assessmentRoomSummary.ROOM_10.taskVersion, "1.24.0");
assert.equal(report.assessmentRoomSummary.ROOM_02.responseCount, 10);
assert.equal(report.assessmentRoomSummary.ROOM_04.responseCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_04.spatialPlanningSummary.completedPathCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_04.spatialPlanningSummary.distinctMazeCount, 6, "Room 4 report must identify all six distinct mazes completed");
assert.equal(report.assessmentRoomSummary.ROOM_04.spatialPlanningSummary.mazeIds.length, 6);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.targetTrialCount, 24);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.nonTargetTrialCount, 8);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.hitRate, 0.958);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.targetOmissionCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.targetOmissionRate, 0.042);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.targetResponseCompletionRate, 1);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.falseAlarmCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_09.sustainedAttentionSummary.correctWithholdingCount, 8);
assert.deepEqual(Object.fromEntries(Object.entries(report.assessmentRoomSummary.ROOM_11.flankerConditionSummary).map(([key, value]) => [key, value.trialCount])), { congruent: 6, incongruent: 6, neutral: 6 });
assert.ok(Object.values(report.assessmentRoomSummary.ROOM_11.flankerConditionSummary).every(value => value.responseCount === 6 && value.correctCount === 6), "Room 11 report must compare responses separately for each flanker condition");
assert.equal(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.uniqueEvidenceCardCount, 3);
assert.equal(report.assessmentRoomSummary.ROOM_10.decisionConsistencySummary.itemPairCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_10.decisionConsistencySummary.completePairCount, 6);
assert.ok(report.assessmentRoomSummary.ROOM_10.decisionConsistencySummary.withinSessionAgreementRate >= 0 && report.assessmentRoomSummary.ROOM_10.decisionConsistencySummary.withinSessionAgreementRate <= 1);
assert.ok(report.assessmentRoomSummary.ROOM_10.decisionConsistencySummary.itemComparisons.every(item => item.firstForm === "FORM_A" && item.secondForm === "FORM_B" && typeof item.agreement === "boolean"));
assert.equal(report.assessmentRoomSummary.ROOM_06.ambiguityProcessingSummary.uniqueClueCount, 3);
assert.equal(report.assessmentRoomSummary.ROOM_06.ambiguityProcessingSummary.scoringStatus, "not_scored");
assert.equal(Object.keys(report.assessmentRoomSummary).length, 20);
assert.ok(Object.values(report.assessmentRoomSummary).every(room => typeof room.behavioralFocusFa === "string" && room.behavioralFocusFa.length > 10), "Every room must explain its measurable behavioral focus in Persian");
assert.ok(Object.values(report.assessmentRoomSummary).every(room => typeof room.roomTitleFa === "string" && room.roomTitleFa.length > 2), "Every room must have a Persian title in the specialist report");
assert.equal(report.assessmentRoomSummary.ROOM_06.ambiguityProcessingSummary.scenarioCount, 6);
assert.ok(report.assessmentRoomSummary.ROOM_06.ambiguityProcessingSummary.scenarioSummaries.every(scenario => scenario.prompt && scenario.clueDescriptions.length === 3 && scenario.selectedInterpretations.length === 1), "Persian report must preserve each ambiguity scenario, evidence and chosen interpretation");
const searchResponses = logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_02");
assert.equal(searchResponses.length, 10);
assert.ok(searchResponses.every(event => event.responseType === "visual_search_selection" && event.searchSetSize === 12 && event.targetFeature === "ring" && Number.isInteger(event.expectedOption)));
const routeResponses = logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_04");
assert.equal(routeResponses.length, 6);
assert.ok(routeResponses.every(event => event.pathValid === true && event.routeLength === 8 && event.optimalRouteLength === 8));
assert.equal(logged.filter(event => event.type === "ASSESSMENT_ROUTE_STEP" && event.roomId === "ROOM_04" && event.accepted === true).length, 54);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseCount, 8); // One of nine Go trials is correctly recorded as an omission, not a response.
assert.equal(report.assessmentRoomSummary.ROOM_09.responseCount, 23);
assert.equal(report.assessmentRoomSummary.ROOM_09.trialOutcomes, 32);
assert.equal(report.assessmentRoomSummary.ROOM_10.responseCount, 12);
assert.equal(logged.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_08").length, 3);
assert.ok(logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_08").every(event => event.responseScored === false && event.correct === null && event.selfReportScale === "four_level_ordinal"));
assert.ok(logged.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_09").every(event => event.sustainedAttentionLane === "continuous_signal_stream" && event.targetFrequency === 0.75));
assert.ok(logged.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_10").every(event => event.repeatedDecisionCard === true && event.comparisonForm));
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
assert.ok(report.assessmentRoomSummary.ROOM_13.taskTypes.includes("REPETITIVE_RESPONSE_OBSERVATION"));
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
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.baselineAccuracyRate, 0.333);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.postChangePerseverationRate, 0.333);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.nonPerseverativeChoiceRate, 0.667);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.firstCorrectTrialAfterChange, 12);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.trialsToFirstCorrectAfterChange, 3);
assert.equal(report.assessmentRoomSummary.ROOM_13.responsePatternSummary.postChangeTrialTrace.length, 9);

assert.ok(logged.some(event => event.type === "ASSESSMENT_INFORMATION_RECHECK" && event.roomId === "ROOM_05"));
assert.equal(report.assessmentRoomSummary.ROOM_05.recheckCount, 6);
const evidenceViews = logged.filter(event => event.type === "ASSESSMENT_EVIDENCE_CARD_VIEWED" && event.roomId === "ROOM_05");
assert.equal(evidenceViews.length, 18);
const room5Responses = logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_05");
assert.equal(room5Responses.length, 6);
assert.ok(room5Responses.every(event => event.uniqueEvidenceCardsViewed === 3 && event.evidenceCardViewCount === 3));
assert.ok(room5Responses.every(event => event.evidenceCardLabels.length === 3), "Room 05 must retain the semantic labels of reviewed evidence");
assert.deepEqual(report.assessmentRoomSummary.ROOM_05.repeatedCheckingSummary.cardViewCounts, { "معیار تصمیم": 6, "داده‌های اصلی": 6, "اطلاعات تکمیلی": 6 });
const ambiguityViews = logged.filter(event => event.type === "ASSESSMENT_AMBIGUITY_CLUE_INSPECTED" && event.roomId === "ROOM_06");
assert.equal(ambiguityViews.length, 18);
const room6Responses = logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_06");
assert.equal(room6Responses.length, 6);
assert.ok(room6Responses.every(event => event.uniqueAmbiguityCluesViewed === 3 && event.responseScored === false && event.correct === null));
assert.ok(room6Responses.every(event => event.ambiguityScenarioId && event.ambiguityPrompt && event.ambiguityChoiceLabel), "Room 06 must record the exact scenario and selected interpretation");
assert.ok(room6Responses.some(event => event.ambiguityPrompt.includes("پیش‌بینی هوا")) && room6Responses.every(event => !event.ambiguityPrompt.includes("همکار")), "Room 06 evidence ambiguity must remain distinct from Room 07 social interpretation");
assert.equal(new Set(room6Responses.map(event => event.ambiguityScenarioId)).size, 6, "Room 06 must use six distinct everyday ambiguity scenarios");
assert.ok(ambiguityViews.every(event => event.ambiguityScenarioId && event.clueDescription), "Room 06 must record the semantic clue inspected");
assert.match(ASSESSMENT_ROOM_SPECS[6].prompt, /موقعیت روزمره/);
assert.match(ASSESSMENT_ROOM_SPECS[13].prompt, /هدف نارنجی.*هدف سبز/);
const room7Responses = logged.filter(event => event.type === "ASSESSMENT_RESPONSE" && event.roomId === "ROOM_07");
assert.equal(room7Responses.length, 6);
assert.ok(room7Responses.every(event => event.responseType === "social_interpretation_choice" && event.responseScored === false && event.socialScenarioId));
assert.ok(room7Responses.every(event => event.socialScenarioText && event.socialScenarioText.startsWith("موقعیت:")));
assert.ok(room7Responses.every(event => event.socialPresentedOptions?.length === 3 && event.interpretationApproach === event.socialPresentedOptions[event.selectedOption]), "Room 07 must preserve the semantic choice after position counterbalancing");
for (let position = 0; position < 3; position += 1) {
  const counts = Object.fromEntries(["clarify", "neutral_interpretation", "infer_intention"].map(approach => [approach, room7Responses.filter(event => event.socialPresentedOptions[position] === approach).length]));
  assert.deepEqual(counts, { clarify: 2, neutral_interpretation: 2, infer_intention: 2 }, "Room 07 must balance each interpretation across left, middle and right positions");
}
assert.equal(report.assessmentRoomSummary.ROOM_07.socialInterpretationSummary.scenarioCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_07.socialInterpretationSummary.scoringStatus, "not_scored");
const room7Distribution = report.assessmentRoomSummary.ROOM_07.socialInterpretationSummary;
assert.equal(room7Distribution.clarificationCount + room7Distribution.neutralInterpretationCount + room7Distribution.inferredIntentionCount, 6);
assert.ok(Math.abs(room7Distribution.approachPercentages.clarification + room7Distribution.approachPercentages.neutralInterpretation + room7Distribution.approachPercentages.inferredIntention - 100) < 0.001, "Room 7 displayed percentages must total 100 within floating-point precision");
assert.ok(Object.values(room7Distribution.approachPercentages).every(value => Number.isFinite(value) && value >= 0 && value <= 100));
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportSummary.responseCount, 3);
assert.equal(report.assessmentRoomSummary.ROOM_08.selfReportSummary.dimensions.length, 3);
assert.ok(report.assessmentRoomSummary.ROOM_14.taskTypes.includes("RESPONSE_LATENCY"));
assert.equal(report.assessmentRoomSummary.ROOM_14.prematureResponseCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_14.meanStimulusDelayMs, 1100);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.simple.count, 8);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.choice.count, 12);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.catchTrialCount, 4);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.correctCatchWithholdingCount, 4);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.anticipatoryResponseCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.stimulusPresentationCount, 24);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.rawValidResponseCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.timingEligibleResponseCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.timingExcludedResponseCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.deviceTimingCalibration, "not_calibrated");
assert.ok(report.assessmentRoomSummary.ROOM_14.responseLatencySummary.timingThresholdNote.includes("کالیبره"));

assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.goTrialCount, 9);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.noGoTrialCount, 3);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.goHitCount, 8);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.goOmissionCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.noGoCommissionErrorCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.correctWithholdingCount, 3);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.goHitRate, 0.889);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.goOmissionRate, 0.111);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.noGoCommissionRate, 0);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.correctWithholdingRate, 1);
assert.equal(report.assessmentRoomSummary.ROOM_01.responseSelectionSummary.scheduleIntegrity, "expected_3_to_1_go_no_go_mix");
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.goTrialCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.noGoTrialCount, 10);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.goHitCount, 20);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.correctWithholdingCount, 10);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.noGoCommissionErrorCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.scheduleIntegrity, "expected_2_to_1_go_no_go_mix");
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.noGoCommissionErrorCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.goHitRate, 1);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.goOmissionRate, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.noGoCommissionRate, 0);
assert.equal(report.assessmentRoomSummary.ROOM_15.responseInhibitionSummary.correctWithholdingRate, 1);
const room15Trials = logged.filter(event => event.type === "ASSESSMENT_TRIAL_STARTED" && event.roomId === "ROOM_15");
assert.ok(room15Trials.filter(event => event.responseInhibitionTrialType === "go").every(event => event.expectedOption === 1 && event.responseWindowMs === 1800 && event.expectedResponse === "respond"));
assert.ok(room15Trials.filter(event => event.responseInhibitionTrialType === "no_go").every(event => event.expectedOption === null && event.responseWindowMs === 1000 && event.expectedResponse === "withhold"));
assert.equal(new Set(room15Trials.map(event => event.randomizedTrialIndex)).size, 30);
for (const trialType of ["go", "no_go"]) {
  let longestRun = 0, currentRun = 0, previousType = null;
  for (const trial of room15Trials) {
    currentRun = trial.responseInhibitionTrialType === trialType
      ? (previousType === trialType ? currentRun + 1 : 1)
      : 0;
    previousType = trial.responseInhibitionTrialType;
    longestRun = Math.max(longestRun, currentRun);
  }
  assert.ok(longestRun <= 3, `Room 15 must not present more than three consecutive ${trialType} trials`);
}
assert.ok(room15Trials.every(event => event.taskVersion === "1.29.3"));
assert.equal(report.assessmentRoomSummary.ROOM_16.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.scenarioCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.formACount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.formBCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.matchedScenarioPairCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.matchedPairAgreementCount, 6);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.scenarioOptionCounts.first + report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.scenarioOptionCounts.second + report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.scenarioOptionCounts.third, 12);
const room16Trials = logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_TRIAL_STARTED");
for (const scenarioId of new Set(room16Trials.map(event => event.scenarioId))) {
  const pair = room16Trials.filter(event => event.scenarioId === scenarioId);
  assert.equal(pair.length, 2);
  const formA = pair.find(event => event.formId === "FORM_A");
  const formB = pair.find(event => event.formId === "FORM_B");
  assert.deepEqual(formB.presentedOptions, [...formA.presentedOptions].reverse());
  assert.deepEqual(formB.canonicalOptionIndices, [2, 1, 0]);
}
const room16Responses = logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_RESPONSE");
assert.ok(room16Responses.every(event => Number.isInteger(event.selectedPreference) && Number.isInteger(event.presentedPosition) && event.selectedOptionLabel));
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.preferenceOnly, true);
assert.equal(report.assessmentRoomSummary.ROOM_16.approachAvoidanceSummary.scoringStatus, "not_scored");
assert.equal(logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_RESPONSE").every(event => event.correct === null && event.responseScored === false && event.scenarioId), true);
assert.equal(new Set(logged.filter(event => event.roomId === "ROOM_16" && event.type === "ASSESSMENT_TRIAL_STARTED").map(event => event.scenarioId)).size, 6);
assert.equal(report.assessmentRoomSummary.ROOM_17.responseCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.conditionCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.trialCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.hypotheticalOnly, true);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.scoringStatus, "not_scored");

assert.equal(Object.values(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.optionCounts).reduce((sum, count) => sum + count, 0), 12);
assert.equal(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.choiceTrace.length, 12);
assert.ok(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.meanSelectedAmount > 0);
assert.ok(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.choiceTrace.every(choice => Number.isFinite(choice.selectedAmount) && choice.selectedDelay && Number.isFinite(choice.premiumVsImmediatePercent)));
const room17Responses = logged.filter(event => event.roomId === "ROOM_17" && event.type === "ASSESSMENT_RESPONSE");
const room17Starts = logged.filter(event => event.roomId === "ROOM_17" && event.type === "ASSESSMENT_TRIAL_STARTED");
assert.equal(room17Starts.length, 12);
assert.ok(room17Starts.every(event => Array.isArray(event.presentedOptionOrder) && event.presentedOptionOrder.length === 3));
const room17OrderKeys = room17Starts.map(event => event.presentedOptionOrder.join(""));
assert.equal(new Set(room17OrderKeys).size, 6, "all six option positions should be counterbalanced");
for (const order of new Set(room17OrderKeys)) assert.equal(room17OrderKeys.filter(value => value === order).length, 2);
const room17PositionCounts = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
for (const event of room17Starts) event.presentedOptionOrder.forEach((canonicalIndex, position) => { if (canonicalIndex >= 0 && canonicalIndex < 3) room17PositionCounts[canonicalIndex][position] += 1; });
assert.deepEqual(room17PositionCounts, [[4, 4, 4], [4, 4, 4], [4, 4, 4]], "each choice type should appear four times in each screen position");
assert.ok(room17Responses.every(event => event.selectedPreference === event.presentedOptionOrder[event.presentedPosition]));
assert.ok(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.positionBalanceVerified);
assert.ok(report.assessmentRoomSummary.ROOM_17.delayChoiceSummary.choiceTrace.every(choice => Number.isInteger(choice.presentedPosition) && Number.isInteger(choice.canonicalOptionIndex)));
assert.ok(room17Responses.every(event => Number.isFinite(event.selectedAmount) && event.selectedOptionLabel && event.selectedDelay && Number.isFinite(event.premiumVsImmediatePercent)));
assert.ok(logged.filter(event => event.roomId === "ROOM_17" && event.type === "ASSESSMENT_TRIAL_STARTED").every(event => event.taskVersion === "1.31.3"));
assert.equal(logged.filter(event => event.roomId === "ROOM_17" && event.type === "ASSESSMENT_RESPONSE").every(event => event.correct === null && event.responseScored === false && event.hypotheticalOnly === true), true);
assert.ok(report.assessmentRoomSummary.ROOM_18.taskTypes.includes("DIVIDED_ATTENTION_PRIMARY_BASELINE"));
assert.ok(report.assessmentRoomSummary.ROOM_18.taskTypes.includes("DIVIDED_ATTENTION_SECONDARY"));
assert.equal(report.assessmentRoomSummary.ROOM_18.startedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_18.responseCount, 24);
assert.deepEqual(Object.fromEntries(["primary_only", "secondary_only", "dual"].map(phase => [phase, report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases[phase].trialCount])), { primary_only: 6, secondary_only: 6, dual: 6 });
for (const phase of ["secondary_only", "dual"]) {
  assert.deepEqual(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases[phase].expectedFlashCountDistribution, { 1: 2, 2: 2, 3: 2 });
}
assert.equal(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.flashCountBalanceVerified, true);
assert.equal(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.flashPresentationIntegrityVerified, true);
assert.equal(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.flashPresentationIncompleteCount, 0);
const degradedFlashEvents = logged.map(event => ({ ...event }));
const mismatchedFlashSequence = degradedFlashEvents.find(event =>
  event.roomId === "ROOM_18" &&
  event.type === "ASSESSMENT_SECONDARY_SEQUENCE_COMPLETED" &&
  Number(event.expectedFlashCount) === Number(event.shownFlashCount)
);
assert.ok(mismatchedFlashSequence, "room 18 should record completed secondary flash sequences");
mismatchedFlashSequence.shownFlashCount = Number(mismatchedFlashSequence.expectedFlashCount) + 1;
const degradedFlashReport = SpecialistReport.build({ events: degradedFlashEvents });
assert.equal(degradedFlashReport.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.flashPresentationIntegrityVerified, false);
assert.equal(degradedFlashReport.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.flashPresentationIncompleteCount, 1);

for (const phase of ["secondary_only", "dual"]) {
  const phaseSummary = report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.phases[phase];
  assert.equal(phaseSummary.observedFlashSequenceCount, 6);
  assert.equal(phaseSummary.flashCountMatchCount, 6);
  assert.equal(phaseSummary.visibleFlashSequenceCount, 6);
}
assert.deepEqual(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.flashStimulusTiming, { pulseDurationMs: 120, intervalMs: 300, startDelayMs: 180, displayCalibration: "not_calibrated" });
const room18Trials = logged.filter(event => event.roomId === "ROOM_18" && event.type === "ASSESSMENT_TRIAL_STARTED");
assert.equal(room18Trials.length, 18);
assert.ok(room18Trials.every(event => event.taskVersion === "1.32.1"));
for (const phase of ["secondary_only", "dual"]) {
  assert.deepEqual([1, 2, 3].map(count => room18Trials.filter(event => event.dividedAttentionPhase === phase && event.expectedFlashCount === count).length), [2, 2, 2]);
}
assert.equal(report.assessmentRoomSummary.ROOM_18.dividedAttentionSummary.interpretationStatus, "descriptive_prototype_only");
assert.equal(report.assessmentRoomSummary.ROOM_19.startedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_19.responseCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.ruleChangeSignalCount, 5);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.repeat.trialCount, 12);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.switch.trialCount, 5);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.ruleBalanceVerified, true);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.switchResponseClassificationComplete, true);
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.blockSummaries.length, 6);
assert.ok(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.blockSummaries.every(block => block.trialCount === 3 && block.responseCount === 3));
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.blockSummaries.filter(block => block.transition === "switch").length, 5);
const room19Trials = logged.filter(event => event.roomId === "ROOM_19" && event.type === "ASSESSMENT_TRIAL_STARTED");
const room19Responses = logged.filter(event => event.roomId === "ROOM_19" && event.type === "ASSESSMENT_RESPONSE");
assert.equal(room19Trials.filter(event => event.rule === "MATCH_CUE").length, 9);
assert.equal(room19Trials.filter(event => event.rule === "REVERSED_MATCH").length, 9);
assert.ok(room19Trials.every(event => event.taskVersion === "1.33.1"));
assert.equal(room19Trials.filter(event => event.ruleTransitionType === "switch").length, 5);
assert.ok(room19Responses.every(event => event.previousRuleExpectedOption === null || Number.isInteger(event.previousRuleExpectedOption)));
assert.ok(room19Responses.filter(event => event.ruleTransitionType === "switch" && event.correct === false).every(event => ["previous_rule_response", "other_incorrect_response"].includes(event.switchErrorType)));
assert.equal(report.assessmentRoomSummary.ROOM_19.cognitiveFlexibilitySummary.interpretationStatus, "descriptive_prototype_only");
assert.equal(report.assessmentRoomSummary.ROOM_20.startedTrialCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_20.responseCount, 18);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorPairCount, 9);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorIncompleteCount, 0);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorBalanceVerified, true);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorAgreementCount, 9);
const incompleteRoom20Events = logged.filter(event => !(event.roomId === "ROOM_20" && event.type === "ASSESSMENT_RESPONSE" && event.anchorItemId === "attention_anchor_A" && event.formId === "FORM_B"));
const incompleteRoom20Report = SpecialistReport.build({ events: incompleteRoom20Events });
assert.equal(incompleteRoom20Report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorBalanceVerified, false);
assert.equal(incompleteRoom20Report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.matchedAnchorIncompleteCount, 1);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.familyBalanceVerified, true);
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.distractorConditionBalanceVerified, true);
assert.deepEqual(Object.fromEntries(Object.entries(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.distractorConditions).map(([key, value]) => [key, value.trialCount])), { congruent: 2, incongruent: 2, neutral: 2 });
assert.equal(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.interpretationStatus, "descriptive_prototype_only");
assert.deepEqual(Object.keys(report.assessmentRoomSummary.ROOM_20.integratedConsistencySummary.families).sort(), ["attention_anchor", "distractor_anchor", "rule_mapping_anchor"]);
assert.equal(report.assessmentRoomSummary.ROOM_20.completionStatus, "completed");
assert.match(report.specialistReportEn.interpretationBoundary, /not a diagnosis/i);

const clinicianHtml = fs.readFileSync(new URL("../game/clinician.html", import.meta.url), "utf8");
const clinicianScript = clinicianHtml.match(/<script>([\s\S]*?)<\/script>/i);
assert.ok(clinicianScript, "clinician page must contain its application script");
new vm.Script(clinicianScript[1], { filename: "game/clinician.html" });
assert.match(clinicianHtml, /گزارش فارسی ارزیابی YOL/);
assert.match(clinicianHtml, /@page\{size:A4 portrait/);
assert.match(clinicianHtml, /class="yol-report-table"/);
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
assert.match(mainSource, /ASSESSMENT_OPTION_A: "کم".*ASSESSMENT_OPTION_B: "متوسط".*ASSESSMENT_OPTION_C: "زیاد".*ASSESSMENT_OPTION_UNKNOWN: "خیلی زیاد"/s, "Room 8 fatigue and stress labels must match the four-level response scale");
assert.match(mainSource, /activeRoom\.trialIndex === 2[\s\S]*ASSESSMENT_OPTION_A: "خیلی ضعیف"[\s\S]*ASSESSMENT_OPTION_UNKNOWN: "خیلی خوب"/, "Room 8 sleep labels must match the sleep-quality response scale");
assert.doesNotMatch(mainSource, /TrainingEngine|continueTraining|TREASURE_GEM_|ROOM_KEY_|KEY_CLUE_|ROOM_EVIDENCE_|RED_BUTTON|EXIT_DOOR|FOLLOW_COMPANION|GO_ALONE/);
assert.doesNotMatch(mainSource, /companion/i);
assert.doesNotMatch(interactionSource, /companion|TREASURE_GEM_|ROOM_KEY_|KEY_CLUE_|ROOM_EVIDENCE_|RED_BUTTON|EXIT_DOOR/i);
assert.doesNotMatch(interactionSource, /TRAINING_|handleTrainingGeneric/);
assert.doesNotMatch(interactionSource, /TREASURE_GEM_|TREASURE|ROOM_KEY_|KEY_CLUE_|ROOM_EVIDENCE_|RED_BUTTON|EXIT_DOOR|KEY_FOUND|FAILURE|REWARD|clueMessages/);
assert.match(interactionSource, /ASSESSMENT_OPTION_/);
assert.match(interactionSource, /ASSESSMENT_CONTINUE/);
assert.doesNotMatch(sessionSource, /Training|training/);
assert.doesNotMatch(specialistSource, /Training|training|برنامه تمرینی/);
assert.equal(fs.existsSync(new URL("../game/src/training", import.meta.url)), false);

const agentReview = YOLSpecialistAgent.analyze({
  specialistReportFa: {
    crossRoomSummary: { completedRoomCount: 1 },
    dataQuality: { observedRooms: ["ROOM_01"], missingRooms: [] },
    assessmentRooms: {
      ROOM_01: {
        completionStatus: "completed", startedTrialCount: 12, trialOutcomes: 12,
        correctResponses: 6, incorrectResponses: 6, responseCount: 9, prematureResponseCount: 1,
        responseInhibitionSummary: { noGoCommissionRate: 0.3, goHitRate: 0.8 }
      }
    }
  }
});
assert.equal(agentReview.rooms.length, 20, "specialist agent must review all 20 rooms");
assert.ok(agentReview.rooms.every(room => room.recommendations.length > 0), "every room must have game-design recommendations");
assert.ok(agentReview.rooms.every(room => room.methodAudit?.gameplay && room.methodAudit?.target && room.methodAudit?.fit && room.methodAudit?.result && room.methodAudit?.limits && room.methodAudit?.action), "every room must include a gameplay and measurement-validity audit");
assert.equal(agentReview.methodAuditSummary.auditedRoomCount, 20, "all 20 room mechanics must be audited");
assert.match(agentReview.rooms.find(room => room.roomId === "ROOM_08").methodAudit.gameplay, /خوداظهاری/);
assert.match(agentReview.rooms.find(room => room.roomId === "ROOM_17").methodAudit.limits, /پاداش واقعی/);
assert.ok(agentReview.rooms.find(room => room.roomId === "ROOM_01").observations.some(item => item.includes("پاسخ ناخواسته")));
assert.ok(agentReview.rooms.find(room => room.roomId === "ROOM_07").observations.some(item => item.includes("درست/غلط")));
assert.ok(agentReview.globalNotes.some(item => item.includes("بالینی")), "specialist agent must state its non-clinical limitation");
assert.match(specialistPanelSource, /YOLSpecialistAgent/);
assert.match(specialistPanelSource, /renderAgentReview/);
assert.match(specialistPanelSource, /ممیزی مکانیک بازی/);
assert.match(specialistPanelSource, /نتیجه قابل استخراج/);
console.log("YOL assessment room runtime tests passed");
