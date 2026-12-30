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
| 01 | Basic target selection with randomized withholding | Respond to a simple color target; 20 seeded trials include 15 target and five no-target trials shuffled without adjacent no-target intervals | target-selection accuracy, omissions, commissions, and correct withholding; descriptive prototype only, not a validated inhibition measure |
| 02 | Selective attention | Select the central target in 18 seeded trials with six presentations of each target color; a consistently irrelevant, non-matching side cue is present | target selection and distractor interference under one fixed incongruent condition; target order is balanced and reproducible by session seed |
| 03 | Sequence recall / working-memory task | Reproduce six session-seeded color sequences with lengths 2–7; each sequence has no immediate repeated color | response accuracy by sequence position and length, completed sequences, and observed maximum fully correct length (descriptive only; not a standardized span) |
| 04 | Route cost comparison | Compare three hypothetical routes by their displayed numeric costs and select the lowest-cost option | lowest-cost selection and response latency; this is not a navigation or spatial-planning task |
| 05 | Repeated information checking | Review a fixed factual information card as needed, then answer a factual question about it | per-item recheck count, response accuracy, and decision latency; rechecking is not itself a symptom score |
| 06 | Ambiguous cue integration | Compare two independent neutral cues: select their shared color when they agree and “unknown” when they conflict or are insufficient | condition-specific response accuracy and unknown selections; no confidence rating in this room |
| 07 | Social cue interpretation | Choose among asking for clarification, a neutral interpretation, or inferring intent in brief ambiguous scenarios | unscored interpretation distribution, scenario coverage, and response time; no correct/incorrect key or clinical trait inference |
| 08 | Self-observation and context | Structured optional report of task context, fatigue, sleep, stress, and accessibility needs | self-reported context only; never treated as objective behavior |
| 09 | Sustained attention | Monitor a continuous neutral stream for infrequent target events | time-on-task changes, omissions, false alarms, response variability |
| 10 | Same-session choice consistency | Choose among three options for six hypothetical preference scenarios, each repeated once in a shuffled order | same-session matched-choice agreement and response latency; no correct/incorrect scoring and no test-retest claim |
| 11 | Distractor resistance / flanker conditions | Complete the central-cue task across congruent, incongruent, and neutral side-cue conditions | condition-specific accuracy and latency; extends Room 02 by varying distractor congruency |
| 12 | Information quality and confidence observation | Choose among options with high, medium, or insufficient information, then record a confidence rating | condition-specific choices, accuracy, and mean confidence reported separately; no confidence-calibration metric or clinical uncertainty-tolerance score is established |
| 13 | Rule-reversal adaptation | Respond to a stable color-to-option mapping, then adapt when the target mapping changes once | baseline and post-change accuracy, perseverative responses, adaptation pattern; not a measure of compulsivity |
| 14 | Response latency and premature-response observation | Respond to neutral simple/choice cues after varied foreperiods, with catch trials where withholding is expected | simple/choice response latency, premature responses, omissions, catch-trial withholding; no affective or emotion inference |
| 15 | Randomized go/no-go response inhibition | Respond to 20 go trials and withhold on 10 no-go trials in a seeded randomized order | go hits, go omissions, no-go commissions, correct withholding, and response latency; no stop-signal paradigm is implemented |
| 16 | Neutral route preference | Choose among hypothetical compound route profiles that vary across length, surface, crowding, stairs, waiting, or wayfinding | option preference and same-scenario choice agreement only; route attributes are confounded, so no isolated avoidance or approach construct is inferred |
| 17 | Delay and reward choice | Choose between small immediate and larger delayed neutral rewards with transparent hypothetical framing | preference pattern, consistency, response latency |
| 18 | Divided attention | Perform two simple concurrent tasks with balanced load | single/dual-task performance difference, omissions |
| 19 | Cognitive flexibility | Switch between clearly signaled sorting or response rules | switch cost, perseveration errors, adaptation latency |
| 20 | Integrated same-session consistency observation | Repeat selected attention, rule-mapping, and distractor task anchors with alternate presentation order within the same session | same-session anchor agreement, missingness, and descriptive cross-task patterns; not test-retest reliability and no composite diagnosis |

## Mapping to specialist questions

These rooms may contribute descriptive information relevant to clinical questions involving attention, memory, executive functioning, decision-making, repeated information checking, information-quality decisions, and social interpretation. They do not establish ADHD, OCD, anxiety disorders, mood disorders, psychosis, personality disorders, or any other diagnosis.

A clinician-facing report must include:
- session integrity and room completion status;
- task-level raw observations and descriptive summaries;
- context and potential confounders;
- repeated patterns across tasks, with uncertainty and contradictory observations preserved;
- clear distinction between direct observation, computed metric, and clinician interpretation;
- an explicit statement that the platform does not provide a diagnosis or validated disorder probability.

## Legacy code migration rules

Rooms 09–20 previously depended on legacy `TrainingEngine` flows and training event names. They have been rebuilt as assessment tasks; renaming `TRAINING_*` events is not sufficient. Remove the following product concepts from the user journey and report:
- training plans, training assignments, training recommendations, training progress/results;
- therapeutic exercises, exposure progression, behavioral coaching, recovery plans;
- pass/fail language that rewards improvement or treats a task as treatment.

Legacy room source modules (`Room01.js`–`Room08.js` and `RoomKeyChallenge.js`) were removed from `game/src/rooms/` after confirming that no imports, persistence keys, tests, or report consumers depended on them. Historical training records remain excluded from assessment evidence.


## Implementation status — shared prototype runtime

All 20 rooms use the shared assessment-only runtime. Room 01 uses task version 1.27.0 with 20 seeded trials (15 target, five no-target), shuffled without adjacent no-target trials. Room 02 uses task version 1.28.0 with 18 seeded trials balanced across three target colors (six each) and a fixed incongruent distractor. Room 03 uses task version 1.29.0 with six seeded sequences of lengths 2–7, no immediate repeated colors, and descriptive response summaries by sequence length; this is not a standardized span measure. Room 04 uses task version 1.30.0 with 12 seeded, shuffled hypothetical three-route cost comparisons and reports the displayed costs, selected option, and lowest-cost selection descriptively. Room 05 uses task version 1.21.0 with 12 factual information items in a session-seeded shuffled order and records each explicit recheck action. Room 06 uses task version 1.19.0 with 12 ambiguous-cue trials; Room 07 uses task version 1.23.0 with 12 unscored social-cue scenarios; Room 08 uses task version 1.26.0 with six optional self-report context items. Room 09 (32-trial sustained-attention prototype) uses task version 1.17.0. Room 10 (12-trial same-session choice-consistency prototype) uses task version 1.25.0 and presents two independently shuffled forms, each containing all six items exactly once; the session seed reproduces both orders. Every room records response latency, option selection, task version, and assessment seed, and room completion. This is a working event-capture prototype, **not** a completed 20-domain assessment battery.

The `investigationArea` labels identify the intended design focus only. The prototype tasks must not be interpreted as direct measures of sustained attention, uncertainty tolerance, affect, inhibition, or any disorder. Stimulus review, accessibility review, reliability and validity studies, and normative data remain required before clinical interpretation.


## Current implementation status — assessment runtime prototype

All 20 rooms now enter through a single sequential assessment route in `game/src/main.js`. The old training/treasure branch and its unreachable legacy room progression were removed from the active route. All 20 rooms use `AssessmentRoom` with room-specific task mechanics and structured assessment events.

Implemented task prototypes:
- 01 response selection/inhibition with target-present and target-absent trials.
- 02 selective attention with a central cue and irrelevant visual distractor.
- 03 working-memory sequence presentation and ordered recall.
- 04 numeric route-cost comparison: choose the option with the lowest displayed cost; this is not spatial navigation or a validated planning measure.
- 05 repeated information checking with explicit recheck event counts.
- 06 ambiguous cue integration: 12 trials split across consistent, conflicting, and insufficient two-cue conditions; objective scoring applies only to the explicit cue rule.
- 07 social-cue interpretation choices with no correct/incorrect score.
- 08 optional self-reported context items; kept separate from observed task performance, with missing answers, explicit skips, and valid ratings distinguished in the report.
- 09 sustained-attention target-present/target-absent trials.
- 10 six preference items repeated once in a second independently shuffled form; same-session agreement is descriptive only and is not test-retest reliability.
- 11 distractor resistance.
- 12 information-quality decisions with high, medium, and insufficient information conditions plus a confidence rating after each decision; distinct from Room 06 because it records mean confidence and task accuracy separately by information condition, without a validated confidence-calibration score.
- 13 rule-reversal adaptation: nine trials use one target mapping, followed by nine trials with the target mapping changed; this is a short reversal task, not a repetitive-checking or compulsivity measure.
- 14 neutral simple-response and choice-response trials with varied foreperiods, catch trials, stimulus-onset timing, and premature-response logging. This is not an affective-response task.
- 15 go/no-go response inhibition.
- 16 unscored neutral route preference across compound hypothetical route profiles; route attributes are not independently controlled, so no approach/avoidance inference is supported.
- 17 hypothetical delay/reward preference without a real reward.
- 18 two-part central cue and peripheral flash-count task.
- 19 rule switching.
- 20 integrated repeat of rule-switching trials as a consistency observation.

The runtime emits versioned room/trial/response events, records withheld no-go trials separately, and builds an English report with per-room counts, outcomes, latency, and completion status. The clinician page can connect to the protected API using an admin bearer token entered at login; the token remains in page memory and is not written to browser storage.

Each room summary now includes `dataSufficiency`, which compares planned trials with recorded outcomes. It is kept separate from `completionStatus`: reaching the exit does not show that a room has usable data. Data sufficiency is a completeness check only, not task validity.

Both reports now carry `validationStatus: "not_clinically_validated_prototype"` and `normStatus: "no_norms_available"` so no consumer can mistake the output for a validated or normed measure. The steps required to obtain reliability, validity, and norms are listed in `docs/YOL-VALIDATION-PLAN.md`.

Randomized trial schedules now come from one seed per session. The seed is recorded as `assessmentSeed` on each room's `ROOM_ENTER` event and in the report room summary, so the presented order can be reproduced during review.

These are engineering prototypes, not standardized or clinically validated measures. A room's name or task type does not prove it measures a clinical construct or identifies a disorder. The shared task shell, game interface, accessibility, device effects, language, fatigue, and repeated exposure still require expert review and independent validation.

## Current implementation audit

The active route now starts at Room 01, advances sequentially through Rooms 02–20, and finishes only after Room 20. The route no longer uses the old training plan, TrainingEngine, or treasure completion path. Legacy room source files were removed from `game/src/rooms/`.

The specialist report now summarizes all 20 rooms. The API validation workflow exercises the assessment runtime, report ingestion, and browser build. Android builds are still separate release checks and must pass on the latest branch head before the application can be called build-verified.

Remaining release-critical work includes:
- Real-world playtesting on Android and desktop, including touch interaction and room transitions.
- Review of all task instructions, timing, stimulus balance, accessibility and confounders.
- Proper individual clinician identity, role-based authorization, audit logging, encrypted database/storage, backup, retention and deletion; the current shared admin-token and JSON-file server are prototype infrastructure, not production clinical security.
- Independent psychometric validation and professional approval before clinical or diagnostic claims.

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


## Room 14 specification alignment

The implemented Room 14 prototype is a neutral response-latency task (simple and choice responses, varied foreperiods, and catch trials). It does not present affective stimuli and must not be described as measuring affective response latency. The earlier affective wording in the proposed sequence is superseded until a separate ethically reviewed stimulus protocol is designed and approved. No emotion-related interpretation is supported by this room.


## Room 20 interpretation boundary

Room 20 combines attention, rule-mapping, and distractor anchors and repeats selected anchors within one session. Its agreement values are same-session descriptive observations only. They are not test-retest reliability, alternate-form reliability, or a validated psychometric coefficient. A separate repeat-session study is required for reliability evidence.


## Distinctions between related rooms

- **Rooms 01 and 15:** Room 01 is a basic target-selection task with a seeded randomized 15:5 target/no-target schedule and no adjacent no-target trials. Room 15 uses a seeded randomized 20:10 go/no-go schedule and a separate response deadline. They both involve withholding, but they are not independent validated measures of different clinical traits.
- **Rooms 04 and 05:** Room 04 presents three hypothetical route costs and asks for the numerically lowest option; all 12 cost triplets are shuffled by the session seed and have a unique minimum. Room 05 presents 12 factual information items in a seeded shuffled order and records explicit review-button activations. Recheck frequency is a task behavior only, not a symptom or compulsivity score.
- **Rooms 02 and 11:** Room 02 presents a fixed incongruent side cue while attention remains on the center. Room 11 varies congruent, incongruent, and neutral distractor conditions so descriptive condition comparisons are possible.
- **Rooms 06 and 12:** Room 06 tests an explicit two-cue agreement/conflict/missing-information rule. Room 12 varies information quality and records a confidence rating after each decision.
- **Rooms 10 and 20:** Room 10 repeats six items within one dedicated consistency task; each form contains every item once and the two forms are independently shuffled. Room 20 repeats anchors across three simplified task families in the same session. Neither produces test-retest reliability.


- **Room 07:** All four interpretations, including unsure/skip, are intentionally unscored. The report may describe choice distribution by scenario, but must not label a response as accurate, distorted, suspicious, socially competent, or symptomatic. A clinician may ask the participant to explain their reasoning; the game output alone supports no trait or diagnosis.
