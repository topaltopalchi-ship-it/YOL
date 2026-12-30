# YOL room design audit — 2026-12-25

## Scope and evidence
This audit is based on the current default branch `fix/yol-agent-runner-20-rooms` at commit `3f0c16a5c2a01fecc45ea2df2654c4c1e24f2b3d`, specifically `game/src/rooms/AssessmentRoom.js` and `docs/YOL-20-ROOM-ASSESSMENT-PLAN.md`.

This is an engineering/design audit, not a clinical or psychometric validation. It does not claim that any task diagnoses or validly measures a disorder.

## Critical product finding
The current default-branch runtime creates one shared room shell: a single cue, three colored response panels plus an unknown panel, and one continue/exit panel. Room-specific behavior is mostly encoded as trial rules and event metadata. This is materially different from a set of 20 independently designed games and explains why rooms can feel like selecting colored shapes and leaving.

The separate branch `feature/yol-android-room-gameplay-redesign` contains visual-environment changes, but it is not the default branch and is not merged. Distinct scenery alone would not resolve the construct/design issues below.

## Room-by-room audit

| Room | Current task mechanism visible in source | Audit result / required correction |
|---|---|---|
| 01 | Target response with periodic no-go trials | Potentially meaningful simple response-selection task, but overlaps strongly with Rooms 09 and 15. Define a distinct purpose and stimulus schedule or consolidate. |
| 02 | Central cue plus irrelevant distractor in the default runtime | Overlaps with Room 11's flanker/distractor task. A search task should require locating a target among spatial distractors, not merely choosing a color panel. |
| 03 | Sequence presentation and ordered recall | A recognizable working-memory paradigm. Needs controlled sequence generation, balanced difficulty, practice rules, and auditable scoring. |
| 04 | Compare three displayed route costs and select the minimum | This is arithmetic/choice among displayed costs, not spatial planning/navigation. Replace with an actual route-planning task or rename the construct honestly. |
| 05 | Re-open information/recheck action | Can observe repeated inspection, but must ensure the evidence has a stable, meaningful state and that rechecking is not accidentally required to understand the task. |
| 06 | Ambiguous cue with an unknown option | Too thin if ambiguity is represented only by a grey cue. Needs balanced, interpretable evidence scenarios and explicit distinction between uncertainty and failure. |
| 07 | Social interpretation options | No objectively correct answer is appropriate, but abstract left/middle/right choices are not interpretable without realistic, context-balanced vignettes and neutral wording. |
| 08 | Optional self-report | Must remain clearly separate from performance tasks and never be scored as observed behavior. |
| 09 | Target-present/target-absent response stream | Potential sustained-attention task, but current shared-shell implementation and brief trial count need a genuine continuous stream and time-on-task analysis. Also overlaps with Room 01. |
| 10 | Repeated stimulus/choice consistency with six items repeated | Conceptually plausible, but item equivalence and counterbalancing must be verified; the mapping must not be arbitrary or visually revealed. |
| 11 | Central cue with congruent/incongruent/neutral distractor conditions | Flanker-like task is recognizable, but overlaps with Room 02. Use a standard, clearly instructed central-direction response and quantify congruency effects. |
| 12 | Complete/medium/insufficient cue conditions | Potential uncertainty task, but the evidence-quality manipulation must be understandable and the correct/unknown response logic must be pretested. |
| 13 | Rule changes from TARGET_A to TARGET_B after trial 9 | Reversal-learning concept is plausible, but participant instructions must explain whether a rule change is expected, and the cue must not contradict the active rule. |
| 14 | Simple, choice, and catch trials with variable foreperiod | A response-latency paradigm, but prompt, stimulus, response mapping, and event timing must agree. Device latency and missed-response windows must be recorded. |
| 15 | Balanced go/no-go schedule | Overlaps with Room 01. A second inhibition task is justified only if it tests a genuinely different mechanism (for example, stop-signal cancellation) and the timing can be measured reliably. |
| 16 | Repeated hypothetical route preferences with trade-offs | A preference task, not a direct approach/avoidance or clinical measure. Options must be matched and scenario order/forms validated for equivalence. |
| 17 | Immediate versus delayed hypothetical amounts | A delay-choice task. Amounts, delays, currency/context and comprehension need standardization; it is not a measure of a disorder. |
| 18 | Primary cue plus peripheral flash-count secondary task | A dual-task concept, but the two task streams and phase schedule must be visibly distinct, independently scored, and balanced. |
| 19 | Rule switching between match and reverse-match | Recognizable rule-switching prototype. Need clear rule cues, balanced switch/repeat trials, and switch-cost calculation. |
| 20 | Integrated mixture of anchor tasks | Not yet a reliability test merely because tasks are mixed. A reliability check requires preplanned equivalent repeats, stable conditions, and explicit agreement metrics. |

## Priority corrections before adding visual polish

1. **Resolve duplicate constructs:** Rooms 01/09/15 and 02/11 currently overlap. Keep only distinct paradigms; do not inflate the battery by counting near-duplicates as separate domains.
2. **Replace false construct labels:** Room 04's displayed-cost choice is not spatial planning. Rename or rebuild it as a navigable route task.
3. **Repair task instructions:** Ensure prompts describe exactly what the player sees and what action is required, especially Rooms 10, 13, 14, 18 and 20.
4. **Make every trial consequential:** Do not allow arbitrary tapping to advance the task. Each response must be recorded against a defined stimulus and rule; no-response windows must be intentional and timed.
5. **Separate task types:** Self-report and preference tasks must not be scored as objectively correct/incorrect.
6. **Instrument integrity:** Record task version, stimulus/trial ID, active rule, response, latency, omissions, premature responses, interruptions, input modality and completion/invalid status.
7. **Human comprehension gate:** Test instructions and task completion with representative users before treating automated expected-answer tests as evidence of usability.
8. **Scientific review gate:** For every proposed construct, document the intended population, paradigm source, confounders, accessibility considerations, reliability plan, validity plan and limits. Do not claim clinical validity before independent evidence exists.

## Release gate
No room should be described as a professional psychological test or diagnostic measure based only on this implementation. YOL may currently present these as experimental behavioral tasks for descriptive review. Clinical interpretation requires qualified review and appropriate independent validation.

## Non-goals
- Do not merge this branch into the default branch without explicit approval.
- Do not modify the existing Android packaging, patient/session persistence, or backend in this audit.
- Do not add therapy, coaching, treatment, or training flows.


## Room 01 / Room 15 separation — implementation acceptance criteria

The current source confirms that both rooms present an immediate target-present/target-absent (go/no-go) decision. Room 15's different trial ratio and a shorter withholding deadline do not create a distinct stopping paradigm.

### Room 01 — retain as immediate go/no-go prototype
- The target is either present from the start of the trial or absent for the full trial.
- Participants respond to target-present trials and withhold on target-absent trials.
- Log target presence, response, omission/commission classification, stimulus onset and response-window end.
- Do not describe this room as a stop-signal task.

### Room 15 — proposed delayed stop-cue prototype
- Every trial begins with a visible go stimulus and the same go response mapping.
- On a prespecified subset of go trials, a separate stop cue appears only after a measured stop-signal delay (SSD) from go-stimulus onset.
- A response before or after stop-cue onset on a stop trial is recorded as a failed stop; withholding through the defined response window is recorded as successful stopping.
- Go trials remain necessary to estimate baseline go-response performance and omissions.
- Log planned and actual go-stimulus onset, planned and actual stop-cue onset, SSD, response time, whether the response preceded or followed the stop cue, missed responses, interruptions, device/input modality, and task version.
- Keep the stop cue visually and semantically distinct from the go stimulus; do not encode stop trials as a dark cue present from trial onset.
- If an adaptive SSD staircase is used, log every SSD update and its rule. Do not calculate or display SSRT until the trial count, response distribution, trigger failures, go omissions, and integration-method assumptions meet a prespecified analysis protocol.
- A short pilot with the current 30-trial design is not enough to claim a reliable SSRT. Until an adequately powered protocol and independent psychometric validation exist, report only transparent descriptive trial counts and response timing; do not infer a disorder or individual inhibitory-control deficit.

### Release and regression gates
- Add tests proving the stop cue occurs after the go stimulus, that early and late stop-trial responses are both failed stops, that withholding is counted only after the complete stop window, and that go-trial omissions remain distinct.
- Add browser-level checks for cue visibility and timing under supported desktop/mobile conditions; record timing limitations caused by display refresh, browser scheduling, and input device.
- Increment Room 15's task version when the event contract changes. Preserve historical reports by version; do not silently reinterpret old Room 15 go/no-go sessions as stop-signal observations.
- Keep Room 01 and Room 15 names and report labels explicit about their different paradigms.
