# YOL Android — 20-room gameplay redesign

Status: implementation specification for the Android gameplay redesign. This document does not claim that the activities are clinically validated.

## Product and compatibility constraints

- Android is the only delivery target for this work. Do not spend effort expanding the web product.
- Preserve the existing Capacitor 7 Android packaging path; do not rewrite the app in Kotlin as part of this redesign.
- Keep room IDs, session event names, response payload fields, consent behavior, specialist reports, and existing session persistence backward-compatible unless a separately reviewed migration is added.
- Do not change the existing descriptive analysis into diagnosis, screening cut-offs, or disease likelihood.
- Keep activities usable on a phone in portrait and landscape, with large touch targets, readable Persian instructions, optional audio cues, pause/resume, and clear progress.
- The four fixed option panels must not remain the default interaction for every room. Each room must have a recognizable task loop, not merely a different wall color or decorative props.

## Room-by-room gameplay specification

| Room | Target activity | Distinct player experience | Primary observations |
|---|---|---|---|
| 01 | Response selection / inhibition | A radar-style target scan with three color beacons and matching touch pads; respond to the active target and withhold when no beacon is active. | Hits, omissions, commissions, response latency, anticipations |
| 02 | Selective attention | A 12-item visual search board with one ring among polyhedral distractors; target location is randomized across trials. | Accuracy, search latency, target-location effects |
| 03 | Working memory | A sequence gallery. Lights/shapes appear one by one; the player reproduces the sequence in order. Sequence length adapts only within predeclared limits. | Span reached, position accuracy, sequence errors, recall latency |
| 04 | Spatial planning | A touch-based 5×5 route maze. The player starts at a marked cell, moves only to adjacent open cells, can backtrack, and reaches a marked goal. | Path length, detours, planning time, invalid moves |
| 05 | Repeated information checking | An archive desk with inspectable evidence cards. The player can reopen evidence before committing to a decision. | Number and timing of rechecks, time to decision, final choice |
| 06 | Ambiguous information processing | A fog-of-information scene. Evidence is intentionally incomplete; the player can choose an option or explicitly mark “not enough information.” | Uncertainty acknowledgement, choice distribution, decision time |
| 07 | Social cue interpretation | Short neutral social vignettes with context cards. The player selects a response strategy such as asking for clarification, neutral interpretation, or inferring intent. | Strategy selection and consistency; do not score a single answer as clinically correct |
| 08 | Self-reported context | A calm check-in interface with clearly labeled scales and optional skip. This is self-report, not an observed cognitive task. | Self-report values, skipped items, completion time |
| 09 | Sustained attention | A continuous target-monitoring stream. Targets and non-targets appear at controlled intervals; the player responds only to the target. | Hits, omissions, commissions, response-time variability, time-on-task |
| 10 | Decision consistency | Repeated scenario cards presented in two counterbalanced forms, separated in the session. | Within-person agreement, response changes, item-level latency |
| 11 | Distractor resistance | A flanker-style task: identify the central direction while surrounding arrows may agree, conflict, or be neutral. Use large directional touch controls. | Congruency effect, accuracy, latency, conflict cost |
| 12 | Uncertainty and confidence | Evidence-quality trials followed by a separate confidence response. Make the confidence step visually distinct from the initial decision. | Accuracy by evidence quality, confidence, calibration descriptors |
| 13 | Repetitive response observation | A contingency-learning task in which the stimulus-response mapping changes once after a stable baseline. Announce the rule and record adaptation without punitive feedback. | Pre/post-change accuracy, switch latency, perseverative responses |
| 14 | Response latency | A reaction-time station with a variable foreperiod and catch trials. Prevent early responses and record device timing limitations. | Median/mean latency, variability, anticipations, catch-trial withholding |
| 15 | Response inhibition | A distinct stop/go challenge using a different visual context and a balanced go/no-go schedule from room 01. Avoid making this a duplicate of room 01. | Go hits/omissions, no-go commissions, response latency |
| 16 | Approach/avoidance preference | A route-choice scene with contextual trade-offs (distance, surface, crowding, waiting). The activity is preference-only; do not label a preference as pathology. | Option preference, consistency across matched scenarios, choice latency |
| 17 | Delay choice | A time-choice interface comparing hypothetical smaller-sooner and larger-later rewards. Clearly state that no real reward is delivered. | Choice by delay/amount, consistency, response latency; descriptive only |
| 18 | Divided attention | A dual-task control room. The player monitors a primary target while separately counting or reporting a secondary signal; include single-task baselines. | Primary and secondary accuracy, dual-task cost, latency |
| 19 | Cognitive flexibility | A rule-switching board. The current rule is visibly stated and changes in controlled blocks; the player must adapt to the new rule. | Switch cost, repeat/switch accuracy, perseverative errors |
| 20 | Integrated consistency check | A short mixed-task finale that reuses familiar task families in a new order and includes matched anchor trials. | Anchor agreement, task-family consistency, missing responses |

## Current implementation status (2026-12-25)

- PR #32 now contains distinct interaction prototypes for rooms 01–20: 12-item visual search; randomized color-sequence recall; a 5×5 route-planning maze; an evidence archive with inspectable cards and explicit recheck action; an ambiguity scene with three separately inspectable clues and an unscored uncertainty response; a social-dialogue scene with three interpretation strategies; a four-level self-report scale; a sustained-attention signal lane with target and withholding trials; a paired-card decision-consistency station; a five-arrow flanker task with directional touch pads; evidence-quality cards followed by a separate confidence response; a three-position contingency-mapping board; a variable-foreperiod reaction-time dial with catch trials; a single-button go/no-go signal station; three route-choice paths with different trade-offs; three hypothetical reward towers with different delay horizons; a dual-attention console with separate primary and secondary response phases; a rule-switching board with a visible rule indicator; and a three-zone integrated challenge station.
- The task versions for rooms 02–10 are 1.16.0 through 1.24.0; rooms 11–15 use 1.25.0 through 1.29.0, and rooms 16–20 use 1.30.0 through 1.34.0; room 01 uses 1.35.0. Existing room IDs and the `ASSESSMENT_RESPONSE` event family are retained; task-specific events and descriptive response metadata are appended. Room 08 self-reports are explicitly unscored; room 10 retains paired-item agreement observations.
- Unit and browser smoke coverage now exercises evidence-card review, ambiguity-clue inspection, and social interpretation responses, including report payload checks. CI and physical Android verification are still pending.

## Implementation phases

1. **Visual foundation:** finish and validate the existing room-specific environment work in PR #31. It adds 20 separate room profiles, architecture, cue shapes, and option geometry; it is a visual foundation only, not a complete gameplay redesign.
2. **Distinct interactions:** replace the common four-panel interaction where appropriate with room-specific controls and task loops. All 20 rooms now have bespoke task stations. Room 01 uses radar target selection with three color beacons; room 15 uses a single-button traffic-light go/no-go task, so their interaction layouts are distinct.
3. **Event compatibility:** retain the current event contract and append explicit fields for new mechanics. Do not silently rename or remove existing fields.
4. **Android validation:** run assessment tests and Android build in CI, then verify install, touch interaction, orientation, pause/resume, memory use, and 20-room completion on a physical Android device (Galaxy A34 target).
5. **Clinical review:** obtain qualified psychological/psychometric review before describing any task as a validated instrument or using thresholds for clinical decisions.

## Definition of done

- Every room has a distinct interaction loop and task-specific instructions; different scenery alone does not count.
- Every new mechanic has deterministic tests for correct responses, incorrect responses, omissions, premature input, completion, and event payloads.
- Existing session/report tests pass and old sessions remain readable.
- Android release build succeeds; no web-only work is included.
- A physical Android test is recorded separately from CI. A successful build is not reported as a successful device test.
- All outputs remain descriptive prototypes until reliability, validity, norms, and independent validation are established.
