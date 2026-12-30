# Session Upload Authorization Security Review

**Status:** Findings confirmed by source inspection; remediation not yet implemented.
**Reviewed base:** `3d2dbab61adb785e4e1ee055894f0613f64da618` (Room 15 pilot branch).
**Scope:** Browser game session identity, clinician portal patient selection, and Worker `POST /api/sessions`.

## Executive summary

The current session-upload path relies on a shared server-side `AUTHOR_TOKEN`. The browser game reads `VITE_AUTHOR_TOKEN` through `PsychGameConfig` and sends it as a bearer token. A `VITE_*` value is bundled into client assets when configured, so it must be treated as public and must never contain a server credential.

The upload endpoint validates the shared token, report shape, payload size, event count, and existence of the patient code. It does **not** authenticate a clinician session or verify that the caller is authorized to submit a report for that patient.

The game resolves `playerCode` from URL parameters (`patientCode` / `p`) or browser local storage. These values are identifiers, not authorization proofs.

## Confirmed findings

### F-01 — Server credential is wired into browser build configuration

- `game/src/config/PsychGameConfig.js`: `authorToken` reads `env.VITE_AUTHOR_TOKEN`.
- `game/src/session/SessionManager.js`: `uploadCompletedSession()` sends that value in `Authorization: Bearer ...`.
- Impact: if configured during a client build, the shared upload credential can be extracted from browser/Android client assets. Actual exposure in any specific published APK was not verified in this review.
- Severity: **High design risk**; confirm published artifact exposure separately.

### F-02 — Session upload is not bound to an authenticated clinician or assignment

- `workers/yol-api/src/index.js`, `POST /api/sessions`: validates `AUTHOR_TOKEN`, report fields, event count and patient existence.
- It does not call `WorkerAuthService.authenticate()`, and it does not check `patient_assignments`.
- Impact: possession of the shared token is sufficient to submit/update session reports for any existing patient code. This is not equivalent to clinician authorization.
- Severity: **High** for a system storing sensitive clinical-context data.

### F-03 — Patient code is client-controlled

- `game/src/session/SessionManager.js`: `resolvePlayerCode()` accepts URL query parameters `patientCode` or `p`, then falls back to local storage.
- `game/src/main.js`: clinician link construction places the patient code in the URL.
- Impact: patient code is a routing/record identifier and can be changed by the client. It cannot safely establish patient identity, consent, or access rights.
- Severity: **High when combined with F-01/F-02**.

### F-04 — Completed-session update semantics need explicit authorization and idempotency rules

- The endpoint upserts by client-provided `sessionId` and permits update when the stored row is incomplete or the incoming report is marked completed.
- The update predicate does not bind the session to an issued upload grant or authenticated actor.
- Impact: shared-token holders can potentially overwrite incomplete session records, subject to the existing SQL predicate.
- Severity: **High design risk**; verify exact abuse cases in isolated tests before release.

## Required target design

1. Remove `VITE_AUTHOR_TOKEN` and `PsychGameConfig.authorToken` from all browser and Android build paths.
2. Require an authenticated clinician/admin to create an upload grant for a specific patient and intended session.
3. Store only a cryptographic hash of a high-entropy grant token server-side; never store or log the raw token.
4. Bind each grant to patient code, session ID, issuing clinician, expiry, consent state, and a one-time or explicitly bounded upload policy.
5. On upload, atomically validate and consume the grant, confirm the patient still exists, and verify that the issuing clinician remains active and still has the required patient assignment (unless an explicitly authorized admin workflow applies).
6. Enforce immutable session identity: reject a grant used with a different patient code or session ID. Define safe retry semantics so a network retry does not create duplicate or conflicting reports.
7. Record audit events for grant issuance, accepted upload, rejected upload, revocation, and expiry without logging raw tokens or report contents.
8. Add negative tests: missing/expired/replayed grant, wrong patient, wrong session, deactivated clinician, revoked assignment, altered report identity, duplicate retry, oversized payload, and consent withdrawn before upload.
9. Inspect the built web bundle and APK/AAB for the old shared token name and known secret test fixtures. Artifact inspection is required; source inspection alone cannot prove a published artifact is clean.

## Release gate

Do not claim secure clinician-bound session upload until the Worker, browser game, clinician portal, database migration, and end-to-end tests implement and pass the controls above. Do not deploy a partial change that merely removes the client token while leaving no safe upload authorization path.

## Explicit non-claims

- This review did not prove that a real production APK currently contains a live token.
- This review did not perform penetration testing or test unauthorized uploads against production.
- This document does not establish clinical validity, diagnostic accuracy, or regulatory compliance.
- No production configuration or live data was changed.
