import assert from "node:assert/strict";
import { BehaviorAnalyzer } from "../game/src/psychology/BehaviorAnalyzer.js";

const switched = new BehaviorAnalyzer([
  { type: "ROOM_06_EXIT_CHECKED", roomId: "ROOM_06", firstChoice: "REC_FAMILIAR", lastChoice: "REC_UNKNOWN", switchCount: 1 }
]).analyze();
assert.equal(switched.strategyChange, "OBSERVED");

const changedPath = new BehaviorAnalyzer([
  { type: "PATH_CHOICE", roomId: "ROOM_02", path: "PATH_LEFT", reactionTimeMs: 700 },
  { type: "PATH_CHOICE", roomId: "ROOM_02", path: "PATH_CENTER", reactionTimeMs: 3100 }
]).analyze();
assert.equal(changedPath.strategyChange, "OBSERVED");
assert.equal(changedPath.decisionLatency, "MODERATE");

const longLatency = new BehaviorAnalyzer([
  { type: "RED_BUTTON_PRESS", reactionTimeMs: 6200 },
  { type: "PATH_CHOICE", roomId: "ROOM_02", path: "PATH_CENTER", reactionTimeMs: 7000 }
]).analyze();
assert.equal(longLatency.decisionLatency, "LONG");

const help = new BehaviorAnalyzer([
  { type: "HELP_REQUEST", roomId: "ROOM_03" }
]).analyze();
assert.equal(help.helpSeeking, "OBSERVED");

const insufficient = new BehaviorAnalyzer([
  { type: "ROOM_ENTER", roomId: "ROOM_01" }
]).analyze();
assert.equal(insufficient.strategyChange, "NOT_OBSERVED");
assert.equal(insufficient.decisionLatency, "NOT_OBSERVED");
assert.equal(insufficient.helpSeeking, "NOT_OBSERVED");

console.log("BehaviorAnalyzer tests passed.");
