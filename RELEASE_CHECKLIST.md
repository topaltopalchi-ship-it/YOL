# YOL Release Checklist

## Current product scope
- [x] All 20 rooms run in one sequential assessment-only flow.
- [x] Legacy training engine, training plans, and training-room source modules are removed from this branch.
- [x] Task-level observations are descriptive only; no automated diagnosis or disorder probability is produced.
- [x] Participant-facing flow asks for consent before behavioral event collection when collection is enabled.
- [x] Remote upload is disabled by default and requires consent plus explicit deployment configuration.
- [x] Specialist report includes English and Persian structured summaries, room coverage, task outcomes, latency, and interpretation limits.
- [x] Current shared task runtime is documented as an engineering prototype, not a standardized or clinically validated battery.

## Latest verified CI and Android artifacts (commit `2e4e464130c11b3b77807e88bf96d8a742c4fa25`)
- [x] Push validation completed successfully (run 51331131550).
- [x] Pull-request validation completed successfully (run 51331145717).
- [x] PostgreSQL schema, storage, authentication, API, and JSON-to-PostgreSQL migration tests passed in CI.
- [x] Assessment-room test for rooms 01–20 passed.
- [x] Browser application production build passed.
- [x] Playwright browser end-to-end suite passed: 10 tests, including the complete sequential 20-room flow and clinician dashboard/authentication.
- [x] Android debug APK build and artifact upload succeeded (run 51331145677; artifact `YOL-Android-debug-APK`, artifact ID 17660937886).
- [x] Public release APK, AAB, and Café Bazaar BIN build and artifact uploads succeeded (run 51331145703).
- [x] Clinic release APK, AAB, and Café Bazaar BIN build and artifact uploads succeeded (run 51331145703).
- [x] Release artifacts are attached to GitHub Actions run 51331145703: `YOL-Public-Release-APK` (17661282430), `YOL-Public-Release-AAB` (17660513802), `YOL-Public-Release-BIN` (17662091122), `YOL-Clinic-Release-APK` (17661607680), `YOL-Clinic-Release-AAB` (17661449577), and `YOL-Clinic-Release-BIN` (17661383020). Debug APK is attached to run 51331145677.
- [ ] Downloaded artifacts have not yet been independently installed/tested on physical Android devices or submitted to Café Bazaar. CI build success is not store approval.
- [ ] Dependency audit on this commit reports 4 high-severity findings involving `@capacitor/cli`, `native-run`, `plist`, and `tar`. The findings were reported but not remediated; dependency security is not cleared.

## Individual clinician authentication implemented (deployment verification pending)
- [x] First administrator can be bootstrapped once using the server-only `ADMIN_TOKEN`; subsequent account creation requires an authenticated administrator.
- [x] Individual clinician passwords are stored as scrypt-derived hashes; bearer session tokens are random and only their hashes are persisted.
- [x] Eight-hour login sessions, explicit logout, and immediate session revocation on account deactivation.
- [x] Administrator/clinician role checks; only administrators can manage accounts or inspect audit logs.
- [x] Audit events for login success/failure, logout, patient-list access, report views, account creation/deactivation, and patient creation.
- [x] Login attempts are rate-limited per IP; account and API access use the existing API limiter.
- [x] Per-patient assignment enforcement on patient lists, session lists, and individual report retrieval; administrators can grant/revoke assignments.
- [ ] Fine-grained actions within patient files and organizational/clinic-level tenancy.
- [ ] Migrate JSON-file auth/session/audit storage to a managed database with tested backups and restore.
- [ ] Independent security review and production deployment verification.

## API hardening implemented in this branch (deployment verification pending)
- [x] Exact configured-origin check rejects browser requests from a different Origin.
- [x] In-memory per-IP API request window limits bursts to 120 requests per minute.
- [x] Patient and session collection routes use exact path matching.
- [x] Session IDs are decoded and checked before lookup.
- [x] Oversized patient payloads receive a controlled HTTP 413 response.
- [ ] Replace the in-memory limiter with an edge/reverse-proxy or shared-store limiter for multi-instance production.
- [ ] Verify proxy-aware client IP handling and operational alerting before public exposure.

## Deployment and security gates — NOT YET VERIFIED
- [ ] Production API is deployed at a stable HTTPS origin.
- [ ] `NODE_ENV=production` is set on the API host.
- [ ] `AUTHOR_TOKEN` and `ADMIN_TOKEN` are distinct, strong server environment secrets (at least 32 characters).
- [ ] `ADMIN_TOKEN` is never exposed in the game bundle or any `VITE_*` variable.
- [ ] `CORS_ORIGIN` is configured to the exact production game origin.
- [ ] API data directory is a persistent, access-controlled volume; backup and restore have been tested.
- [x] Individual clinician identities, admin/clinician roles, account deactivation/session revocation, and access audit logs are implemented in the prototype API.
- [ ] Per-patient assignments, granular permissions, managed database storage, and independent security review remain release blockers.
- [ ] Retention, export, correction, and deletion procedures for behavioral data are defined and tested.
- [ ] Consent wording and privacy/legal requirements have been reviewed for the deployment jurisdiction.
- [ ] Security review includes rate limiting, operational monitoring, and protection of sensitive session records.

## Clinical and psychometric gates — NOT YET VERIFIED
- [ ] Each task has a finalized protocol, operational definition, scoring rules, and documented confounders.
- [ ] Independent psychometric validation, reliability, and test–retest studies are completed.
- [ ] Normative data and population-appropriate interpretation boundaries are established where applicable.
- [ ] Qualified specialists review the report format and interpretation guidance.
- [ ] No diagnostic or treatment claims are made before the relevant evidence and approvals exist.

## Repository safety
- [x] Changes remain on `fix/yol-agent-runner-20-rooms`.
- [x] PR #22 remains open and unmerged.
- [x] `main` has not been modified by this work.

## Release decision
**Not approved for real-patient or clinical production use yet.** The current branch has a working assessment-flow prototype and passing software CI, but production identity/security, durable data infrastructure, privacy operations, and independent clinical/psychometric validation remain release blockers. Use synthetic/test data until those gates are completed.
