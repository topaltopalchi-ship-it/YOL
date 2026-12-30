# Room 15 delayed stop-signal pilot — implementation plan

**Status:** partial pilot implementation on this branch; not release-ready. The runtime uses a fixed 250 ms stop-signal delay and a 1,000 ms post-cue observation window. No SSRT is calculated.  
**Purpose:** replace the current Room 15 go/no-go variant with a separately signalled delayed stop-cue pilot while preserving historical task versions.

## Current implementation finding

The historical task version `1.10.0` schedules 20 `go` and 10 `no_go` trials with a dark cue from trial onset. That is a go/no-go task, not a stop-signal task. The new pilot version `1.31.0` schedules 20 `go` and 10 `stop` trials; every stop trial begins with the colored go cue and later presents a separate stop cue.

## Proposed pilot contract

- Every trial begins with a visible, response-relevant go stimulus.
- The schedule contains 20 go trials and 10 stop trials, randomized from the session seed.
- On stop trials, a visually distinct stop signal appears only after a measured stop-signal delay (SSD) from the actual go-stimulus onset. It must not be present at trial onset.
- A response at any point on a stop trial is a failed stop, whether it occurs before or after the stop cue.
- Withholding through the entire predefined stop-trial observation window is recorded as a successful stop.
- On go trials, a response is a go hit; no response by the go deadline is a go omission.
- Current implementation uses a fixed planned SSD of 250 ms and a 1,000 ms observation window after the actual stop-cue presentation. It does not implement an adaptive staircase. This is an engineering pilot parameter, not a clinically justified or validated setting; do not compare or interpret performance thresholds.
- A 30-trial pilot is not sufficient to claim a reliable SSRT. Do not calculate, label, or display SSRT or clinical thresholds from this task.

## Required event contract

Each `ASSESSMENT_TRIAL_STARTED` event for new Room 15 records includes:

- `taskVersion`, `trialIndex`, `trialType` (`go` or `stop`), `scheduleSeed`, and randomized trial index;
- planned go onset (`0` relative to trial start) and `performance.now` clock;
- planned SSD on stop trials (`250 ms`; null on go trials);
- stop-window duration (`1,000 ms` after actual cue onset on stop trials).

Stop-signal presentation is recorded as a distinct `ASSESSMENT_STIMULUS_PRESENTED` event with planned/actual onset and onset lateness. Each response/no-response event records:

- whether it was a go or stop trial;
- selected option and response latency relative to actual go onset;
- whether the response occurred before or after the stop cue;
- actual SSD, if applicable;
- whether the outcome was `go_hit`, `go_omission`, `stop_trial_response_before_cue`, `stop_trial_response_after_cue`, or `successful_stop_withholding`.

The pilot now listens for document visibility changes. If the page becomes hidden during a Room 15 trial, it records an interruption; on return, it invalidates and skips that trial without scoring a response. The clinician report exposes interruption and invalidation counts in Persian and English. Interaction events now record keyboard, mouse, touch, pen, browser-smoke, or unknown modality, and the specialist report summarizes those counts. This detects page visibility changes only; it does not detect every frame stall, device suspension, input-method latency, or calibrated device timing.

The legacy `NO_GO` and `correct_withholding` labels remain valid only for historical go/no-go records; new Room 15 stop trials use `stop_trial_response_before_cue`, `stop_trial_response_after_cue`, and `successful_stop_withholding`.

## Runtime and reporting dependencies

Repository audit completed on 2026-12-30: the report consumer is `game/src/psychology/SpecialistReport.js` (Room 15 summary at the `responseInhibitionSummary` block), the generic analyzer is `game/src/psychology/BehaviorAnalyzer.js`, and regression coverage is in `tests/assessment-room.test.js`. The existing report currently derives `goTrialCount`, `noGoTrialCount`, `goHitCount`, `goCommissionErrorCount`, `goOmissionCount`, `noGoCommissionErrorCount`, `correctWithholdingCount`, go latency mean/SD, and a fixed 20:10 schedule-integrity label. The generic analyzer also aggregates all `correct_withholding` events as withheld outcomes. These consumers must be migrated without changing the interpretation of historical version `1.10.0` data.\n\nThe first implementation slice now updates:
- `AssessmentRoom.js`: distinct delayed stop cue, fixed 250 ms planned SSD, actual cue-onset logging, pre-cue/post-cue response classification, successful withholding after the full 1,000 ms post-cue window, and task version `1.31.0`.
- `SpecialistReport.js`: separate go/stop counts and outcomes, actual SSD/onset-lateness summary, explicit `ssrt: null`, historical go/no-go compatibility, and correctly labelled Persian/English stop-withholding summaries.
- `BehaviorAnalyzer.js`: successful stop withholding is no longer misclassified as a generic omission.
- `tests/assessment-room.test.js`: schedule/version checks, cue visibility, successful withholding, and early/late response fixtures.

Room 15 input-modality and visibility-interruption events are included in the specialist report's event stream. Regression tests now verify that these fields survive local browser storage/history, PostgreSQL JSONB storage/retrieval, and the Worker API upload/retrieval path. Still outstanding: exported-file format review, frame/device timing characterization beyond the visibility API, input-method latency characterization, full report UI review in the running app, and independent clinical/psychometric validation.

Historical version `1.10.0` remains interpreted as the previous go/no-go task. New version `1.31.0` uses the distinct `go`/`stop` vocabulary. Do not reinterpret old events as stop-signal data.

## Acceptance tests

1. Every trial starts with the go stimulus visible; no stop signal is visible at trial start.
2. On stop trials, the stop cue appears after the configured SSD, and actual SSD/onset lateness are logged.
3. A response before the stop cue is a failed stop and advances exactly once.
4. A response after the stop cue is a failed stop and advances exactly once.
5. Withholding is not counted as successful until the full stop window has elapsed.
6. Go-trial response and omission behavior remain distinct from stop-trial outcomes.
7. Fixed planned SSD and actual cue onset/lateness are recorded; no adaptive staircase or SSRT is claimed.
8. Background-tab visibility interruptions are recorded and the affected trial is invalidated on resume. **Implemented with unit coverage; frame stalls/device suspension remain unhandled.**
9. Specialist reports distinguish go hits, go omissions, failed stops, successful stops, and visibility-invalidated trials in Persian and English. **Source implementation complete; running-app review remains.**
10. Regression tests prove Room 01 and the other 19 rooms retain their existing behavior. **CI verification remains pending for the latest head.**
11. Object interaction events record keyboard, mouse, touch, pen, browser-smoke, or unknown modality; the specialist report summarizes observed modality counts. **Implemented with unit coverage; device latency is not calibrated.**
12. Room 15 input-modality and visibility-interruption events survive local browser storage/history and server persistence/retrieval. **Local storage, PostgreSQL JSONB, and Worker API round-trip regression fixtures added.**
13. Clinician report table and text export display Room 15 input modality and interruption/invalidation counts; full JSON retains original event payload. **Browser regression assertions added; current-head CI pending.**

## Scientific and release boundary

This is an experimental behavioral task prototype, not a validated clinical instrument. No diagnosis, disorder probability, norm-referenced score, reliable SSRT, or treatment recommendation may be produced. Clinical use requires a prespecified protocol, adequate trial counts, device/timing characterization, independent psychometric validation, and qualified clinical review.
