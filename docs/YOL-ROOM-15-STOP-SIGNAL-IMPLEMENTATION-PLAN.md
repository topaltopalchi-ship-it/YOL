# Room 15 delayed stop-signal pilot — implementation plan

**Status:** design specification only; no runtime behavior is changed by this document.  
**Purpose:** replace the current Room 15 go/no-go variant with a separately signalled delayed stop-cue pilot while preserving historical task versions.

## Current implementation finding

Room 15 currently schedules 20 `go` and 10 `no_go` trials. A no-go trial is represented by a dark cue from trial onset. This is a go/no-go task, not a stop-signal task, because no go response is initiated before a delayed stop signal.

## Proposed pilot contract

- Every trial begins with a visible, response-relevant go stimulus.
- The schedule contains 20 go trials and 10 stop trials, randomized from the session seed.
- On stop trials, a visually distinct stop signal appears only after a measured stop-signal delay (SSD) from the actual go-stimulus onset. It must not be present at trial onset.
- A response at any point on a stop trial is a failed stop, whether it occurs before or after the stop cue.
- Withholding through the entire predefined stop-trial observation window is recorded as a successful stop.
- On go trials, a response is a go hit; no response by the go deadline is a go omission.
- The pilot may use a bounded, logged SSD staircase (initial SSD 250 ms, 50 ms step, bounds 100–500 ms) to vary stop difficulty. The chosen SSD for each trial must be fixed before the trial and recorded. The staircase update must be deterministic and separately tested.
- A 30-trial pilot is not sufficient to claim a reliable SSRT. Do not calculate, label, or display SSRT or clinical thresholds from this task.

## Required event contract

Each `ASSESSMENT_TRIAL_STARTED` event for Room 15 must include:

- `taskVersion`, `trialIndex`, `trialType` (`go` or `stop`), and seeded schedule identity;
- planned go onset and timing clock;
- planned SSD on stop trials (null on go trials);
- stop-window duration and response-window/deadline contract.

Each stimulus event must record planned and actual onset plus onset lateness. Stop-signal presentation must be a distinct event with planned/actual onset and actual SSD. Each response/no-response event must record:

- whether it was a go or stop trial;
- selected option and response latency relative to actual go onset;
- whether the response occurred before or after the stop cue;
- actual SSD, if applicable;
- whether the outcome was `go_hit`, `go_omission`, `failed_stop`, or `successful_stop`;
- interruption/visibility state and input modality when available.

The existing generic `NO_GO` and `correct_withholding` labels must not be reused for Room 15 stop trials.

## Runtime and reporting dependencies

Repository audit completed on 2026-12-30: the current report consumer is `game/src/psychology/SpecialistReport.js` (Room 15 summary at the `responseInhibitionSummary` block), the generic analyzer is `game/src/psychology/BehaviorAnalyzer.js`, and regression coverage is in `tests/assessment-room.test.js`. The existing report currently derives `goTrialCount`, `noGoTrialCount`, `goHitCount`, `goCommissionErrorCount`, `goOmissionCount`, `noGoCommissionErrorCount`, `correctWithholdingCount`, go latency mean/SD, and a fixed 20:10 schedule-integrity label. The generic analyzer also aggregates all `correct_withholding` events as withheld outcomes. These consumers must be migrated without changing the interpretation of historical version `1.10.0` data.\n\nBefore implementation, update all consumers of Room 15 events, including:

- `AssessmentRoom.js` scheduling, visual cue lifecycle, response handling, timer/update loop, and cleanup;
- `SpecialistReport.js` room summaries and Persian/English interpretation text;
- `BehaviorAnalyzer.js` derived counts and data-quality checks (its current global withheld/omitted totals must not misclassify the new Room 15 outcome vocabulary);
- local session persistence and any event schemas/exports;
- tests that currently assert 20 go / 10 no-go trials and go/no-go event semantics.

Historical Room 15 records under task version `1.10.0` must remain interpretable as the previous go/no-go task. New records must use a new task version and a distinct task type; never reinterpret old events as stop-signal data.

## Acceptance tests

1. Every trial starts with the go stimulus visible; no stop signal is visible at trial start.
2. On stop trials, the stop cue appears after the configured SSD, and actual SSD/onset lateness are logged.
3. A response before the stop cue is a failed stop and advances exactly once.
4. A response after the stop cue is a failed stop and advances exactly once.
5. Withholding is not counted as successful until the full stop window has elapsed.
6. Go-trial response and omission behavior remain distinct from stop-trial outcomes.
7. SSD staircase boundaries, direction, and per-trial logged values are deterministic under a fixed seed.
8. Background-tab interruptions and delayed frames are recorded; timing-invalid trials are not silently treated as valid.
9. Specialist reports distinguish go hits, go omissions, failed stops, successful stops, and invalid/interrupted trials in both languages.
10. Regression tests prove Room 01 and the other 19 rooms retain their existing behavior.

## Scientific and release boundary

This is an experimental behavioral task prototype, not a validated clinical instrument. No diagnosis, disorder probability, norm-referenced score, reliable SSRT, or treatment recommendation may be produced. Clinical use requires a prespecified protocol, adequate trial counts, device/timing characterization, independent psychometric validation, and qualified clinical review.
