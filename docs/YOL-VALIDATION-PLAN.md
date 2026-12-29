# YOL Validation Plan — Rooms 01–20

Status: plan only. No room in this repository is clinically validated, and no norms exist. Nothing in this document authorizes diagnostic use. A qualified clinician and an independent research team must complete these steps before any clinical claim.

## What the code can and cannot provide

The code provides structured tasks, event logging, data-sufficiency checks, and descriptive reports. The code cannot create reliability, validity, or norms by itself. Those require data from real participants and review by independent experts.

## Required steps before clinical use

1. **Protocol and ethics review**
   - Write the purpose and limits of each room.
   - Get approval from an ethics committee or institutional review board.
   - Prepare informed consent, data-retention, and deletion procedures.
   - Define inclusion and exclusion criteria and the target age range (current design: adults 18–65).

2. **Task and content review**
   - Have clinicians and subject experts review every instruction, scenario, and stimulus.
   - Check language, reading level, cultural fit, and accessibility.
   - Run comprehension checks with a small pilot group and log them separately from scored trials.

3. **Technical quality checks**
   - Measure device, browser, and input latency.
   - Check timer accuracy and stimulus-onset delays.
   - Test on desktop and Android devices, including touch input.
   - Repeat with the same seed to confirm that trial order is reproducible.

4. **Reliability study**
   - Recruit a pilot sample and repeat each room after a fixed interval.
   - Report internal consistency where the task allows it and same-person repeat agreement with confidence intervals.
   - Use alternate forms or counterbalanced orders; same-session repeated anchors are not test-retest reliability.

5. **Validity study**
   - Compare room outputs with established, independent measures of the same construct (for example, validated attention, memory, or inhibition tests).
   - Check whether scores separate known groups only after the task is stable, and report effect sizes with uncertainty.
   - Keep results descriptive until a pre-registered analysis supports a cutoff.

6. **Normative data**
   - After reliability and validity are acceptable, collect a representative sample for the target population and device conditions.
   - Publish age- and education-stratified descriptive statistics with sample sizes.
   - Do not create percentiles or clinical cutoffs from small or convenience samples.

7. **Release gate**
   - Independent review of the scoring, missing-data rules, and report text.
   - Approval by a licensed clinician before any diagnostic or screening claim.
   - Until then, keep `validationStatus: not_clinically_validated_prototype` and `normStatus: no_norms_available` in every report.

## Current prototype limits

- Room 01 uses task version 1.27.0 with 20 seeded trials (15 go, five no-go) shuffled without adjacent no-go trials; its previous predictable every-fourth no-go pattern has been removed. Rooms 02–08 use task version 1.16.0 with short trial counts: Room 02 has 18, Room 03 has six recall trials, Rooms 04–07 have 12 each, and Room 08 has six self-report items.
- Rooms 09–20 use 12–32 trials per room and remain short prototypes.
- Room 09 uses a seeded, balanced sequence (24 target trials, 8 non-target trials, shuffled target colors, no adjacent non-target trials) and Room 10 uses a seeded random initial item order and repeat order. Both orders reproduce from the recorded session seed, but each room is still a short single-block prototype.
- Device, session date, browser language, display size, available input methods, and page-hidden interruptions are now captured in the report as descriptive context; input-method reaction times, noise levels, and self-reported fatigue, sleep, or stress are still not collected. Stimulus banks and wording balance are incomplete.
- No room output is a diagnosis, a disorder probability, or a validated score.


## Room 14 scope clarification

Room 14 currently implements neutral simple-response and choice-response trials with varied foreperiods and catch trials. It does not implement affective stimuli. Any future affective variant requires a separate protocol, specialist/ethics review, stimulus validation, and an independent task version; it must not be inferred from current Room 14 data.


## Room-specific construct alignment audit

- **Room 13:** The implemented task is a one-time target-mapping reversal (nine baseline trials followed by nine changed-mapping trials). It is now labeled rule-reversal adaptation. It must not be described as repetitive checking, compulsivity, or a repetitive-behavior measure. The short fixed sequence supports only descriptive post-change response observations.
- **Room 16:** The implemented task presents six hypothetical route scenarios twice with reversed screen order. The route options combine multiple attributes (for example length, stairs, crowding, surface, waiting, and wayfinding); those attributes are not independently matched or randomized. The output is therefore neutral compound-route preference and same-scenario agreement only. It cannot isolate approach/avoidance, fear, mobility, or a clinical trait.


- **Room 06:** The revised task uses 12 balanced trials with two neutral cues: matching cues require the shared color; conflicting or insufficient cues require “unknown.” Only this explicit task rule is scored. This is a task-specific cue-integration observation, not a measure of clinical uncertainty tolerance.
- **Room 12:** Retains high, medium, and insufficient information conditions plus a confidence rating. It must remain distinct from Room 06: Room 12 describes confidence alongside information quality, while Room 06 tests responses to agreement, conflict, and missing cues.


## Related-room design boundaries

Rooms 01 and 15 both include response withholding, but their schedules differ (periodic no-target versus seeded randomized go/no-go). Rooms 02 and 11 differ in distractor design (fixed incongruent cue versus congruent/incongruent/neutral conditions). Rooms 06 and 12 differ in task demands (explicit cue integration versus confidence ratings under varied information quality). Rooms 10 and 20 both repeat items, but only within one session; neither supports test-retest claims.


- **Room 07:** Verify that all social interpretation choices remain unscored (`correct: null` and `responseScored: false`). Report only response distribution, missing responses, scenario coverage, and latency. Do not infer social competence, suspiciousness, paranoia, personality, or a diagnosis from these choices.


- **Room 05:** Verify that each of the 12 trials presents a stable information card, a factual question, and three explicit answer choices. Recheck events must be linked to the active item and counted per item. Correctness is a task-comprehension outcome only; recheck frequency alone must never be treated as evidence of obsessive-compulsive symptoms.


- **Room 04:** The implemented task is a three-option numeric route-cost comparison, not spatial navigation or a validated planning measure. Verify that only the explicit lowest-cost rule is scored and that reports do not infer real-world planning ability.


- **Room 10:** Verify that six hypothetical preference scenarios are each presented twice in a seed-reproducible shuffled order. Choices must remain unscored. Report only within-session matched-choice agreement and missing responses; do not describe the result as test-retest reliability, stable decision ability, or a clinical trait.
