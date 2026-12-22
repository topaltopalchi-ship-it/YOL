# YOL — 20-Room Assessment Blueprint

**Status:** design specification; not a validated clinical instrument  
**Product boundary:** assessment and structured observation only. No treatment, therapy, coaching, exposure assignments, rehabilitation, or training pathway.

## Clinical and scientific boundary

YOL records task performance and observable interaction patterns. A room may describe a construct to investigate, but it must not diagnose a disorder, calculate a disorder probability, or infer a clinical symptom from one game behavior. All findings are hypotheses for a qualified clinician to interpret alongside interview, history, context, and validated instruments.

The proposed room sequence below is a product-design blueprint, not evidence that the tasks are clinically valid. Before clinical use, each task needs expert review, usability testing, reliability testing, construct validation, bias analysis, and an explicitly defined intended-use population.

## Shared assessment protocol

Every room must:
1. Present a neutral, consistent task with no therapeutic instruction or corrective feedback.
2. Record raw task events with timestamps, task version, difficulty, completion state, and relevant context.
3. Separate observed values from derived summaries and clinician interpretation.
4. Record missingness, interruptions, device/input modality, and environmental confounders where available.
5. Avoid normative labels such as normal/abnormal until appropriate reference data exist.
6. Permit a room to be marked incomplete or technically invalid; never silently treat a skipped room as a negative finding.

Suggested common event envelope:
- `eventType`, `roomId`, `taskVersion`, `timestamp`, `elapsedMs`
- `trialId` where applicable, `stimulusId`, `response`, `isCorrect` only when the task has an objectively correct answer
- `responseLatencyMs`, `attemptIndex`, `completionStatus`
- `inputMode`, `interruptionCount`, `taskConfiguration`

Do not store unnecessary free text or infer protected/sensitive attributes from behavior.

## Proposed 20-room sequence

| Room | Assessment domain | Proposed task / observation | Primary descriptive outputs |
|---|---|---|---|
| 01 | Response selection and inhibition | Respond to a simple target rule with occasional no-go signals | omission/commission counts, latency distribution, premature responses |
| 02 | Selective attention | Locate relevant cues among neutral competing visual cues | target detection, distractor selections, search time |
| 03 | Working memory | Briefly retain and reproduce a sequence with controlled length | span reached, order errors, latency |
| 04 | Spatial planning and navigation | Navigate a neutral route with a small number of rule-based constraints | route efficiency, backtracking, rule violations |
| 05 | Repeated checking behavior | Inspect a set of neutral information panels where each panel has a stable state | repeat-inspection count, interval between checks, information already viewed |
| 06 | Ambiguous information processing | Compare incomplete but non-threatening signals and choose “insufficient information” when appropriate | choice distribution, confidence if explicitly requested, switching |
| 07 | Social cue interpretation | Interpret brief, non-stereotyped, context-balanced social scenarios | response distribution, response time, uncertainty selections |
| 08 | Self-observation and context | Structured optional report of task context, fatigue, sleep, stress, and accessibility needs | self-reported context only; never treated as objective behavior |
| 09 | Sustained attention | Monitor a continuous neutral stream for infrequent target events | time-on-task changes, omissions, false alarms, response variability |
| 10 | Decision consistency | Make choices across equivalent trials with order randomized | within-task consistency, switching, response latency |
| 11 | Distractor resistance | Complete a primary task while irrelevant neutral cues appear | distractor response rate, task accuracy, latency cost |
| 12 | Tolerance of uncertainty | Choose among options with explicitly varied information completeness, including “cannot determine” | information-seeking, premature commitment, uncertainty choices |
| 13 | Repetitive response patterns | Complete a finite classification task with no reward for repeated confirmation | redundant actions, return frequency, completion time |
| 14 | Affective response latency | Respond to ethically reviewed, low-intensity affective stimuli with neutral control trials | latency differences and response distribution; no emotion diagnosis |
| 15 | Motor response inhibition | Alternate go/no-go and stop-signal style trials where technically feasible | commission errors, stop success, reaction-time distribution |
| 16 | Approach/avoidance choice patterns | Choose routes through neutral environments with matched effort and information | route preference, delay, reversals; not exposure therapy |
| 17 | Delay and reward choice | Choose between small immediate and larger delayed neutral rewards with transparent hypothetical framing | preference pattern, consistency, response latency |
| 18 | Divided attention | Perform two simple concurrent tasks with balanced load | single/dual-task performance difference, omissions |
| 19 | Cognitive flexibility | Switch between clearly signaled sorting or response rules | switch cost, perseveration errors, adaptation latency |
| 20 | Integrated reliability check | Repeat a subset of earlier task types with alternate stimuli and counterbalanced order | test-retest consistency indicators, missingness, cross-task convergence; no composite diagnosis |

## Mapping to specialist questions

These rooms may contribute descriptive information relevant to clinical questions involving attention, memory, executive functioning, decision-making, repetitive checking, uncertainty processing, affective response, and social interpretation. They do not establish ADHD, OCD, anxiety disorders, mood disorders, psychosis, personality disorders, or any other diagnosis.

A clinician-facing report must include:
- session integrity and room completion status;
- task-level raw observations and descriptive summaries;
- context and potential confounders;
- repeated patterns across tasks, with uncertainty and contradictory observations preserved;
- clear distinction between direct observation, computed metric, and clinician interpretation;
- an explicit statement that the platform does not provide a diagnosis or validated disorder probability.

## Legacy code migration rules

Rooms 09–20 currently depend on legacy `TrainingEngine` flows and training event names. They must be rebuilt as assessment tasks; renaming `TRAINING_*` events is not sufficient. Remove the following product concepts from the user journey and report:
- training plans, training assignments, training recommendations, training progress/results;
- therapeutic exercises, exposure progression, behavioral coaching, recovery plans;
- pass/fail language that rewards improvement or treats a task as treatment.

Do not delete legacy source modules until all imports, persistence keys, tests, and report consumers have been migrated. Do not reinterpret historical training records as assessment evidence.


## Implementation status — shared prototype runtime

The current branch now routes Rooms 09–20 through a shared assessment-only runtime and records six visual cue-selection responses per room, response latency, option selection, task version, and room completion. Room 19 includes a rule-reversal segment. Rooms 01–08 still use the legacy narrative/gameplay tasks and have not yet been redesigned as dedicated assessment instruments. This is a working route and event-capture prototype, **not** a completed 20-domain assessment battery.

The `investigationArea` labels identify the intended future design focus only. The current task mechanic is visual cue selection across these rooms; it must not be interpreted as a direct measure of sustained attention, uncertainty tolerance, affect, inhibition, divided attention, or any disorder. Room-specific task designs, stimulus review, accessibility review, and psychometric validation remain required before clinical interpretation.


## Current implementation status — room-specific prototype progress

The shared runtime now includes distinct engineering prototypes for sustained-attention target-present/target-absent trials (Room 09), repeated-stimulus consistency (Room 10), a visual distractor (Room 11), ambiguous-cue/unknown responses (Room 12), repeated fixed-rule responses (Room 13), delayed stimulus onset and premature-response logging (Room 14), go/no-go withholding (Room 15), unscored neutral route preference (Room 16), hypothetical delay choice (Room 17), a two-part central cue/peripheral flash-count task (Room 18), rule switching (Room 19), and a repeated rule-switching consistency check (Room 20). Rooms 01–08 remain legacy narrative tasks and need conversion to the proposed assessment tasks. These mechanics are engineering prototypes, not clinically validated measures.

## Current implementation audit

The current route in `game/src/main.js` does **not** run all 20 room classes:
- Rooms 01–08 are the current sequential core route.
- After Room 08, the game either enters the legacy training route or the separate treasure completion route.
- Room classes 09–14 are imported but are not instantiated by the current route.
- Rooms 15–20 are dynamically instantiated by the legacy training route and depend on training plans/assignments.
- The current final completion path still emits training-phase events and presents training completion language.

This means the current implementation is not a 20-room assessment. The next code migration must replace the post-Room-08 branch with a deterministic assessment route through Rooms 09–20, implement each room against the shared assessment protocol, and remove the training-plan dependency from session completion. This must be done as a staged migration with tests; do not simply force existing legacy room classes into the route.

## Acceptance criteria for each room

- It is reachable in the single 20-room assessment route and cannot be skipped silently.
- It has a documented purpose, task version, event schema, and completion/invalidation rules.
- It emits only assessment events; no `TRAINING_*` events or training completion events.
- It does not give therapeutic advice, corrective coaching, or graded practice.
- Its outputs can be traced to raw events and reproduced by tests.
- It documents device, accessibility, fatigue, language, and other relevant confounders.
- A specialist report labels outputs as descriptive observations, not diagnoses.

## Release gates

1. Complete and test the 20-room assessment route.
2. Migrate session schema and reports away from training fields.
3. Validate data minimization, informed consent, access controls, retention, and deletion.
4. Complete expert review and independent validation before any clinical claims or diagnostic use.
