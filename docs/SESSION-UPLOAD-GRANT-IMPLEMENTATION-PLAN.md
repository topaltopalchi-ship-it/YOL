# Session Upload Grant Implementation Plan

**Status:** Design contract only. No runtime code or production settings changed.
**Design base:** `3d2dbab61adb785e4e1ee055894f0613f64da618`.
**Related review:** `SECURITY-SESSION-UPLOAD-AUTHORIZATION-REVIEW.md`.

## Why this is a separate implementation

The current flow creates a session ID inside `BehaviorTracker`, while the clinician portal launches the game with only `patientCode`. A secure grant must be bound to the exact session before the game starts. Adding only a grant endpoint without changing this hand-off would produce a broken or weakly-bound flow.

## Proposed API contract

### 1. Issue a grant

`POST /api/session-upload-grants`

Authenticated clinician bearer token required.

Request:
```json
{
  "patientCode": "PATIENT-CODE",
  "sessionId": "client-generated-cryptographically-random-id",
  "consentExpected": true
}
```

Rules:
- Validate a bounded, canonical patient code and session ID.
- Verify patient exists.
- For a clinician, verify an active `patient_assignments` row; an administrator may issue only under an explicitly audited admin workflow.
- Generate at least 256 bits of cryptographically secure randomness.
- Persist only SHA-256 token hash, patient code, session ID, issuing username, creation/expiry, status and consent expectation.
- Short expiry (initial proposal: 15 minutes); one successful upload only.
- Audit issuance without storing the raw grant.

Response returns the raw grant once, alongside the exact `sessionId`, expiry and patient code. Never return the stored hash.

### 2. Upload a report

`POST /api/sessions`

Use `Authorization: Bearer <upload-grant>`; no global `AUTHOR_TOKEN` in the browser or Android client.

Rules:
- Validate report size, event count and schema as today.
- Require exact match among grant patient, grant session, `report.playerCode`, and `report.sessionId`.
- Lock the grant row and verify it is unconsumed and unexpired.
- Recheck issuing clinician is still active and, for clinicians, patient assignment still exists.
- In the same database transaction, persist the report, mark grant consumed, and append audit event.
- A retry after a successful commit must return a non-mutating idempotent success only if the stored report identity and content digest match the original accepted upload. A different payload must be rejected.
- Wrong patient/session, expired, revoked, replayed or deactivated-issuer grants must be rejected.
- Never log the raw grant or report body.

### 3. Revoke a grant

`DELETE /api/session-upload-grants/:id`

Authenticated issuing clinician or administrator only. Revocation is audited. If the browser only has the raw token, it must not be able to revoke arbitrary grants.

## Proposed database migration

Add `session_upload_grants` with:
- `id uuid PRIMARY KEY`
- `token_hash char(64) UNIQUE NOT NULL`
- `patient_code varchar(64) REFERENCES patients(code)`
- `session_id varchar(128) NOT NULL`
- `issued_to_username varchar(40) REFERENCES clinicians(username)`
- `created_at timestamptz NOT NULL`
- `expires_at timestamptz NOT NULL`
- `consumed_at timestamptz`
- `revoked_at timestamptz`
- `consent_expected boolean NOT NULL`
- `report_digest char(64)`
- `CHECK (expires_at > created_at)`
- unique constraint on active session identity as appropriate to the final retry policy.

Add indexes for token hash, expiry and patient/session lookup. Expired and consumed grant cleanup must be bounded and must not remove audit records.

## Game and clinician portal hand-off

1. Clinician portal generates a session ID using `crypto.randomUUID()`.
2. Portal calls the issue endpoint with authenticated clinician token and selected patient.
3. Portal opens the game URL with the session ID and one-time grant. Prefer a short-lived URL fragment or an authenticated postMessage hand-off rather than a query parameter, to reduce server/proxy/referrer logging. If a fragment is used, game removes it from browser history immediately after reading it.
4. `BehaviorTracker` accepts an injected session ID; it must not independently generate a different one for a granted session.
5. `SessionManager` uses the grant only for the one upload and clears it from memory after completion/failure. Do not persist the raw grant in localStorage, session history, report JSON, logs or exports.
6. If the grant expires before upload, do not silently fall back to a shared token. Preserve the local report and require a new clinician-authorized upload flow.

## Required tests before release

### Positive
- Assigned active clinician issues a grant.
- Correct patient/session report is accepted once.
- Identical network retry is idempotent without rewriting the report.
- Admin workflow is audited and follows explicit policy.

### Negative
- Unauthenticated grant issuance.
- Clinician issuing for an unassigned patient.
- Unknown patient.
- Invalid/oversized patient or session identifiers.
- Missing, malformed, expired, revoked, consumed grant.
- Grant used with another patient or session.
- Issuer deactivated after issuance.
- Assignment revoked after issuance.
- Same grant concurrently submitted twice.
- Same grant retried with altered report digest.
- Consent not granted or withdrawn before upload.
- Grant token absent from persisted session, logs, exports and built web/Android artifacts.
- Existing legacy sessions remain readable and are not overwritten by an unauthorized request.

## Release sequencing

1. Add migration and Worker grant issuance/revocation endpoints behind tests.
2. Add transactional grant validation and report upload.
3. Add clinician portal session launch and grant hand-off.
4. Inject the grant session ID into game tracker and remove `VITE_AUTHOR_TOKEN` from all build paths.
5. Add route contract, PostgreSQL integration, Worker smoke and browser end-to-end tests.
6. Build web and Android artifacts; scan them for `VITE_AUTHOR_TOKEN`, configured secret fixtures and accidental grant persistence.
7. Deploy to staging, run authorized/unauthorized end-to-end tests, review audit logs, then seek explicit approval for production deployment.

Do not deploy an intermediate state where old upload authentication has been removed but the replacement path is incomplete. Do not keep the shared client credential as a compatibility fallback after the new flow is enabled.

## Open decisions before implementation

- Whether a session grant may be issued by an administrator for any patient, and what audit/reason fields are mandatory.
- Whether retry idempotency is based on canonical JSON digest or a separately versioned report digest.
- Exact consent lifecycle: whether upload consent is captured in game, portal, or both, and how withdrawal races with upload.
- URL fragment vs postMessage hand-off based on the actual deployment origins and browser/Android launch behavior.
- Whether one patient may have multiple concurrently issued grants for different session IDs.
