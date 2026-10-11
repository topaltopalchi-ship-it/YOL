# PsychGame audit — 2026-10-11

## Scope
Review of repository source, test coverage, and GitHub Actions. This is a source/CI audit, not a claim that the game was manually tested on a physical phone or that production is ready.

## Priority findings

### P0 — Consent must disable collection until the player opts in
The tracker is initialized disabled and is enabled only after the explicit consent action. Regression coverage checks that tracking is disabled before consent and after consent is declined, and that declining consent does not create the session storage key.

### P1 — Production clinician API check is failing
A historical run on 2026-10-07 reported `GET /api/patients` as `Not found` during clinician authentication. The checked-in Worker source contains the expected route, so this is consistent with production Worker/source drift or a deployment mismatch; the exact cause remains unconfirmed. The production route must be verified after a deployment. The clinician-auth check remains enabled outside pull-request runs and has not been claimed as passing.

### P1 — Browser CI concurrency was too broad
The workflow previously used a single static concurrency group (`browser-smoke`) for every ref. That allowed unrelated refs, including a pull request and `main`, to cancel one another. The group now includes both workflow and ref, so independent refs do not cancel each other's runs; newer runs on the same ref may still supersede older ones.

### P1 — Cross-browser suite needs a completed result
The latest inspected run (`38170292783`, commit `ba14ec6e7140cbc151d76a2c80090ea6b1ef9fd1`) had completed the dependency installation, game build, and preview-server setup for Chromium, Firefox, and WebKit, while browser tests were still in progress. No final pass/fail result was available at that inspection point. The concurrency correction is now committed and requires a fresh completed run to validate it.

### P1 — Production release configuration is incomplete
`RELEASE_CHECKLIST.md` still has unchecked items for production API deployment and HTTPS, exact CORS origin, persistent storage permissions/backups, retention policy, consent operations, server-only `ADMIN_TOKEN`, and the production `VITE_API_URL`. Do not treat the project as production-ready until these are verified in the target environment.

### P2 — Mobile controls and room progression
The source contains touch joystick, touch-look, and interaction controls. Automated smoke coverage checks that these controls appear, and gameplay tests cover progression through Rooms 01–08. The room-completion tests use stable object IDs for deterministic transitions; they do not prove that a person can complete every room using only natural movement and camera controls. A real-device Android/iOS session is still needed to confirm touch feel, viewport behavior, and performance.

## Changes in this audit branch
- Initialize behavioral tracking as disabled until explicit consent is granted.
- Add browser regression checks for the consent gate and no session persistence after consent is declined.
- Correct the consent initialization statement.
- Add `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` to Worker JSON responses.
- Add matching security-header assertions to the server API smoke test.
- Run Chromium, Firefox, and WebKit in separate matrix jobs.
- Scope Actions concurrency by workflow and ref to prevent unrelated refs from cancelling each other.
- Preserve the production clinician authentication check rather than weakening it.

## Test status
- Historical CI evidence (2026-10-07): build passed; API smoke passed; clinician-auth failed; the serial cross-browser run timed out.
- At the latest inspection before the concurrency fix, the build and preview-server steps had passed in all three browser jobs, but the browser smoke tests had not finished. No overall pass is claimed.
- The concurrency change itself needs a fresh completed Actions run. The PR remains open and unmerged; no production deployment or physical-device test is claimed.
