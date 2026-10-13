import assert from "node:assert/strict";
import { LastLetterEncounter } from "../game/src/story/LastLetterEncounter.js";

let state = LastLetterEncounter.start();
assert.equal(state.stage, "inspect");
assert.equal(state.inspected.length, 0);
assert.equal(LastLetterEncounter.submitHypothesis(state, "accident"), state, "must inspect a clue first");

state = LastLetterEncounter.inspect(state, "letter");
assert.equal(state.firstClue, "letter");
assert.deepEqual(state.inspected, ["letter"]);
assert.equal(state.events.at(-1).type, "STORY_CLUE_INSPECTED");

state = LastLetterEncounter.inspect(state, "letter");
assert.equal(state.inspected.length, 1);
assert.equal(state.events.at(-1).type, "STORY_CLUE_REVISITED");

state = LastLetterEncounter.inspect(state, "watch");
assert.deepEqual(state.inspected, ["letter", "watch"]);
assert.equal(LastLetterEncounter.submitHypothesis(state, "maybe"), state, "unsupported hypothesis must be rejected");
state = LastLetterEncounter.submitHypothesis(state, "accident");
assert.equal(state.stage, "reveal");
assert.equal(state.events.at(-1).type, "STORY_HYPOTHESIS_SUBMITTED");

assert.equal(LastLetterEncounter.reviseHypothesis(state, "unsupported"), state, "unsupported revision must be rejected");
assert.equal(LastLetterEncounter.reviseHypothesis(state, "accident"), state, "same hypothesis must not count as revision");

state = LastLetterEncounter.reviseHypothesis(state, "unknown");
assert.equal(state.stage, "complete");
assert.equal(state.revisionCount, 1);
assert.equal(state.events.at(-2).type, "STORY_HYPOTHESIS_REVISED");
assert.equal(state.events.at(-1).type, "STORY_ENCOUNTER_COMPLETED");
assert.equal(LastLetterEncounter.reviseHypothesis(state, "deliberate"), state, "completed encounter is immutable");
assert.equal(LastLetterEncounter.inspect(state, "missing"), state);

let finished = LastLetterEncounter.start();
finished = LastLetterEncounter.inspect(finished, "photograph");
finished = LastLetterEncounter.submitHypothesis(finished, "deliberate");
finished = LastLetterEncounter.finishWithoutRevision(finished);
assert.equal(finished.stage, "complete");
assert.equal(finished.revisionCount, 0);
assert.equal(finished.events.at(-1).type, "STORY_ENCOUNTER_COMPLETED");

assert.equal(LastLetterEncounter.getClueText("watch", "later").id, "watch");
assert.equal(LastLetterEncounter.getClueText("missing"), null);
assert.deepEqual(LastLetterEncounter.getClueText("letter", "later"), {
  id: "letter",
  title: "نامهٔ آخر",
  text: "در پشت نامه، ردّی از جوهر دیده می‌شود که نشان می‌دهد بخشی از متن پیش از خشک‌شدن پاک شده است."
});

console.log("LastLetterEncounter tests passed.");
