# PsychGame audit — 2026-10-11

## Scope
Review of the current repository source, existing test coverage, and the latest available GitHub Actions results. This is a source/CI audit, not a claim that the game was manually tested on a physical phone or that production is ready.

## Priority findings

### P0 — Consent must disable collection until the player opts in
`game/src/session/SessionManager.js` previously enabled the tracker at construction when `VITE_DATA_COLLECTION_ENABLED` was true, even though `playerConsent` started false. Session persistence already checks consent, but collecting events in memory before consent is unnecessary. The tracker is now initialized disabled and is enabled only by the explicit consent action.

### P1 — Production clinician API check is failing
The latest available run on 2026-10-07 reported `GET /api/patients` as `Not found` during clinician authentication. The checked-in Worker source contains the expected route, so the evidence is consistent with production Worker/source drift or a deployment mismatch; the exact cause must be confirmed by a successful deployment and live verification. The Worker deployment workflow runs when `worker/**` changes on `main`.

### P1 — Cross-browser suite hit the 10-minute command timeout
The latest available browser run ended with exit code 124 while Firefox tests were still running. The workflow now runs Chromium, Firefox, and WebKit as separate matrix jobs rather than serially in one 10-minute command. This is a CI scheduling fix, not proof that all browser tests now pass.

### P1 — Production release configuration is incomplete
`RELEASE_CHECKLIST.md` still has unchecked items for production API deployment and HTTPS, exact CORS origin, persistent storage permissions/backups, retention policy, consent operations, server-only `ADMIN_TOKEN`, and the production `VITE_API_URL`. Do not treat the project as production-ready until these are verified in the target environment.

### P2 — Mobile control and room progression
The source contains touch joystick, touch-look, and interaction controls. Automated mobile smoke coverage checks that these controls appear, and the existing gameplay tests cover progression through Rooms 01–08. A real-device Android/iOS session is still needed to confirm touch feel, viewport behavior, and performance.

## Changes in this audit branch
- Initialize behavioral tracking as disabled until explicit consent is granted.
- Add a browser regression assertion that tracking stays disabled before consent and after consent is declined.
- Correct a literal escaped newline in the consent initialization comment/assignment so `playerConsent = false` is an actual constructor statement.
- Add `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` to Worker JSON responses.
- Run browser engines in parallel matrix jobs to avoid the previous serial 10-minute timeout.
- Preserve the production clinician authentication check rather than weakening it.

## Test status
- Existing historical CI evidence (2026-10-07): build passed; API smoke passed; clinician-auth failed; cross-browser run timed out.
- Changes in this branch have not yet been run by GitHub Actions. Their status must be read from the new branch/PR checks; no pass is claimed here.