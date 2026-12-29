# YOL Assessment Design Specification — Rooms 09–20

Status: design specification for implementation; **not evidence of clinical validity**.
Scope: assessment and structured observation only. No therapy, coaching, exposure, training, rewards, or improvement goals.
Population: adults aged 18–65, subject to future accessibility and validation work.
Interpretation: report observed task performance and data quality only. Do not infer a disorder, diagnosis, trait, or clinical probability.

## Required design contract for every room

Each room must have its own task engine and task version, not merely a different title over a shared color-choice loop. Each task must define:
- construct being sampled and explicit limits on what the task can represent;
- at least two balanced stimulus forms, randomized with a reproducible session seed;
- practice-free assessment trials or a separately logged comprehension check that is excluded from scoring;
- trial-level event schema: stimulus/form, rule, target, distractor, response, correctness where objectively defined, omission/commission, response latency, timeout, trial index, and task version;
- predeclared scoring rules, missing-data handling, and minimum usable trial count;
- device/browser timing and interruption metadata where available;
- neutral instructions and no performance feedback, coaching, or reward;
- accessible alternatives and an explicit flag when an accommodation changes comparability.

A room must not be marked as a completed usable assessment merely because the user reached its exit. Store completion separately from data sufficiency and task validity.

## Room specifications

### 09 — Sustained attention
Use a continuous-performance style sequence with target and non-target stimuli, variable inter-stimulus intervals, balanced target frequency, and multiple blocks. Record hits, misses, false alarms, correct rejections, reaction-time distribution, response-time variability, and time-on-task change. Do not use a fixed, easily memorized target sequence. Current prototype uses 32 trials generated from the recorded session seed: 24 target trials balanced across the three colors and 8 non-target trials, shuffled with no adjacent non-target trials and no target-color run longer than three. Target trials have an 1800 ms response window so misses are recorded as omitted responses. The sequence reproduces from the seed, but it is still a short single-block prototype; expand it with multiple blocks and variable inter-stimulus intervals before interpretation.

### 10 — Decision consistency
Present matched scenarios/items in repeated, counterbalanced forms with controlled changes in irrelevant surface details. Measure within-person response agreement, response switching, latency differences, and missing responses. Separate objective correctness from preference or judgment items. Current prototype uses 12 trials: six items presented once in a seeded random initial order (FORM_A), then the same six items repeated in a seeded random order (FORM_B). Both orders reproduce from the recorded session seed. This remains a small prototype; it lacks counterbalanced alternate forms and is not an adequate consistency measure by itself.

### 11 — Distractor resistance
Use a flanker-like or comparable selective-attention paradigm with congruent, incongruent, and neutral trials. Counterbalance target location and distractor direction. Record accuracy and latency separately by condition and derive interference contrasts only when sufficient valid trials exist. Room 02 uses 18 session-seeded trials balanced across three target colors (six each), with a fixed incongruent side distractor. The target order is randomized and reproducible from the session seed; trial and response events record the central target and distractor indices. Room 11 separately varies congruent, incongruent, and neutral distractor conditions. Room 02 is therefore a single-condition selective-attention task, not a complete flanker comparison. The small trial count, stimulus timing, and psychometric properties remain unvalidated; it is not a measure of a disorder or a validated clinical threshold.

### 12 — Uncertainty processing
Present graded information quality and collect a confidence rating after each decision. Keep task accuracy and mean confidence descriptive and separate by information condition; do not claim a confidence-calibration metric unless a defined analysis is implemented and independently validated. Do not score a cautious response as wrong where no objectively correct answer exists. The current prototype includes 18 trials across three information-quality levels and a three-level confidence rating. It remains a small prototype with a limited item bank; it does not establish a clinical uncertainty-tolerance construct.

### 13 — Rule reversal adaptation
Use a neutral, non-clinical task with one explicitly signaled change in the target rule. Describe responses before and after the change, including responses that continue to follow the previous target, without treating them as a symptom or stable trait. The current prototype uses 18 trials in two fixed 9-trial blocks: orange is the target in the first block, then green becomes the target in the second block. The single rule change is signaled at the start of trial 10. The report describes baseline and changed-rule responses, including the first three post-change trials. This fixed, single-reversal sequence is a small prototype: it lacks counterbalanced starting rules, randomized switch points, multiple reversals, alternate forms, and a validated minimum-trial basis. It does not measure compulsivity and cannot support an OCD inference.

### 14 — Response latency
Use randomized simple and choice reaction-time trials, variable foreperiods, catch trials, and enough repetitions to estimate median and variability. Record stimulus-onset timing, missed responses, anticipatory responses, and device timing quality. Exclude invalid timing sessions from latency interpretation. Current prototype uses 24 shuffled trials (8 simple, 12 choice, 4 catch) with shuffled 700/900/1200/1600 ms foreperiods, an 1800 ms response window, and recorded stimulus-onset scheduling lateness. It reports separate descriptive medians, means, dispersion, catch false alarms/withholding, omissions, anticipatory responses, and a provisional 100 ms engineering review flag. Trial count and timing threshold are not validated; browser/device/input latency remain open requirements. Trial order uses the recorded session seed.

### 15 — Response inhibition
Use a balanced go/no-go task with randomized go and no-go trials, adequate no-go frequency, and enough trials for interpretable commission/omission estimates. Record false alarms, misses, correct withholding, latency, and response variability. Keep task instructions distinct from Room 09 to avoid redundant measurement. Current prototype uses 30 shuffled trials (20 go, 10 no-go), a 1,800 ms go-response window and a 1,000 ms no-go withholding window. It records go hits, go omissions, no-go commission errors, correct withholding, response latency and variability. These are engineering prototype parameters, not validated minimum trial counts or clinical thresholds; the task still needs pilot timing/device checks, alternate forms and psychometric evaluation.

### 16 — Approach/avoidance choice patterns
Use hypothetical, ethically neutral choices with matched options and counterbalanced framing. Record choice, latency, consistency, and stated rationale or confidence if collected. Treat results as preference under the presented scenario only, not a measure of fear, avoidance pathology, or real-world behavior. Current prototype uses 12 shuffled trials across six neutral hypothetical route contexts, with two matched forms (A/B) per context. Form B shows the same three options in reverse screen order. It records the selected option, form, scenario, option position, option meaning, latency, and within-scenario agreement by option meaning (not screen position), descriptively. Choices are preference-only, never correct/incorrect, and cannot support an ability, fear, avoidance-pathology, or real-world-behavior score. Trial order uses the recorded session seed. The scenario bank, wording balance, accessibility, and psychometric properties remain unvalidated.

### 17 — Delay/reward choice
Use hypothetical, clearly disclosed choices with varied point amounts and waiting periods, randomized order, and comprehension checks. Record the chosen immediate, shorter-delay, or longer-delay option, displayed amounts/delays, response latency, and missing responses. Do not assume one preference is healthier or more correct; no real reward or deprivation. Current task version 1.12.0 uses 12 shuffled conditions and three hypothetical options. Report only the observed choice distribution; do not estimate a stable discounting parameter, impulsivity trait, diagnosis, or clinical probability from this short prototype. Schedule, wording, and psychometric properties remain unvalidated.

### 18 — Divided attention

Use concurrent primary and secondary tasks with independent difficulty calibration and counterbalanced task order. Record primary accuracy/latency, secondary accuracy/latency, dual-task cost against single-task baselines, and missed responses.

Current engineering prototype (task version 1.16.0): 18 trials in a randomized schedule (six primary-only baseline, six secondary-only baseline, six dual-task). Primary task is central target-color selection; secondary task is counting peripheral flashes. In both secondary-only and dual-task phases, one-, two-, and three-flash loads each occur twice per phase; primary-only trials contain no secondary flashes. This balances the secondary stimulus load across the two phases being compared. Primary response latency is measured from trial onset; secondary response latency is measured from the moment the flash sequence ends and the response prompt becomes available, excluding the flash-counting presentation interval. Trial events identify condition and expected flash count. The specialist report computes descriptive accuracy and latency differences between each single-task baseline and dual-task condition. Six trials per condition are a small prototype sample only; no validated dual-task cost, norm, clinical threshold, or diagnostic inference is supported. Independent difficulty calibration, sufficient trials, counterbalanced alternate forms, device timing checks, accessibility review, and psychometric evaluation remain required.

### 19 — Cognitive flexibility

Use explicit, signaled rule-switching blocks with repeat and switch trials. Counterbalance the initial rule across sessions, record every transition, and separate switch from repeat accuracy and latency.

Current engineering prototype: 18 trials in six three-trial blocks, alternating between match-cue and reversed-match rules. The starting rule is randomized. Five transitions are explicitly signaled. The report summarizes repeat/switch accuracy, mean latency, rule counts, and responses consistent with perseverating under the prior rule. With only 12 repeat and five switch trials, this is a descriptive prototype, not a validated cognitive-flexibility measure; no clinical threshold or diagnostic inference is supported. More trials, counterbalanced alternate forms, independent stimulus calibration, timing quality controls, and psychometric evaluation remain required.

### 20 — Integrated consistency check

Use alternate-form anchor items drawn from multiple task families. The goal is to inspect session integrity, missingness, cross-family response patterns, and within-session repeated-anchor agreement. Do not describe same-session agreement as test-retest reliability or a validated psychometric coefficient.

Current engineering prototype: 18 randomized trials across three simplified families: direct cue matching, reversed rule mapping, and distractor-context matching. Each family contains three anchor items, each presented twice with A/B presentation labels. The labels do not imply independently developed alternate forms. The specialist report summarizes family-level accuracy and latency plus same-session matched-anchor agreement. This is a prototype integrity check only: the task families are simplified shared-runtime probes, not validated reproductions of the earlier rooms. It cannot establish reliability, diagnosis, or a clinical threshold. A true integrated validation requires representative alternate forms from the finalized room-specific tasks, adequate repetitions, counterbalanced ordering, timing and missingness controls, and independent psychometric validation.


## Randomization and reproducibility

Every randomized schedule (Rooms 10, 11, 12, 14, 15, 16, 17, 18, 19, 20 and the Room 11/12 condition lists) is generated from one seed per session. The seed is written to each room's `ROOM_ENTER` event as `assessmentSeed` and copied to the room summary in both reports. The same seed and room ID always produce the same trial order. This supports audit and reproduction of presented stimuli; it does not replace independent alternate forms or validation.

## Cross-room reporting requirements

The specialist report must separate:
1. raw observations (trial-level records);
2. computed descriptive metrics and their formulas;
3. data-quality flags and missingness;
4. cautious interpretation limited to the task conditions;
5. confounders actually collected versus not collected.

Do not generate diagnostic labels, disorder probabilities, normative percentiles, or clinical cutoffs until independently validated for the intended population and device conditions. Cross-room summaries must not treat correlated or repeated tasks as independent evidence.

## Implementation and validation gates

- Gate A: task-specific engine and unit tests for each room.
- Gate B: browser/mobile interaction tests, randomized-form reproducibility, and timing-quality checks.
- Gate C: specialist review of instructions, construct coverage, accessibility, and confounders.
- Gate D: pilot testing and psychometric analysis (reliability, validity, measurement error, subgroup fairness, retest effects).
- Gate E: only after evidence and governance review, define any clinical use claims.

Passing software tests proves code behavior only; it does not prove that a task measures its intended construct.
