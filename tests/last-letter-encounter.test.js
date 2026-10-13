import assert from "node:assert/strict";
import { LastLetterEncounter } from "../game/src/story/LastLetterEncounter.js";

let state = LastLetterEncounter.start();
assert.equal(state.stage, "inspect");
assert.equal(state.inspected.length, 0);

state = LastLetterEncounter.inspect(state, "letter");
assert.equal(state.firstClue, "letter");
assert.deepEqual(state.inspected, ["letter"]);
assert.equal(state.events.at(-1).type, "STORY_CLUE_INSPECTED");

state = LastLetterEncounter.inspect(state, "letter");
assert.equal(state.inspected.length, 1);
assert.equal(state.events.at(-1).type, "STORY_CLUE_REVISITED");

state = LastLetterEncounter.inspect(state, "watch");
assert.deepEqual(state.inspected, ["letter", "watch"]);
state = LastLetterEncounter.submitHypothesis(state, "accident");
assert.equal(state.stage, "reveal");
assert.equal(state.events.at(-1).type, "STORY_HYPOTHESIS_SUBMITTED");

const unchanged = LastLetterEncounter.reviseHypothesis(state, "accident");
assert.equal(unchanged, state, "same hypothesis must not count as revision");

state = LastLetterEncounter.reviseHypothesis(state, "unknown");
assert.equal(state.stage, "complete");
assert.equal(state.revisionCount, 1);
assert.equal(state.events.at(-2).type, "STORY_HYPOTHESIS_REVISED");
assert.equal(state.events.at(-1).type, "STORY_ENCOUNTER_COMPLETED");

assert.equal(LastLetterEncounter.getClueText("watch", "later").id, "watch");
assert.equal(LastLetterEncounter.getClueText("missing"), null);
assert.equal(LastLetterEncounter.inspect(state, "missing"), state);

console.log("LastLetterEncounter tests passed.");
