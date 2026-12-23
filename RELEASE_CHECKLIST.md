# YOL Release Checklist

## Current product scope
- [x] All 20 rooms run in one sequential assessment-only flow.
- [x] Legacy training engine, training plans, and training-room source modules are removed from this branch.
- [x] Task-level observations are descriptive only; no automated diagnosis or disorder probability is produced.
- [x] Participant-facing flow asks for consent before behavioral event collection when collection is enabled.
- [x] Remote upload is disabled by default and requires consent plus explicit deployment configuration.
- [x] Specialist report includes English and Persian structured summaries, room coverage, task outcomes, latency, and interpretation limits.
- [x] Current shared task runtime is documented as an engineering prototype, not a standardized or clinically validated battery.

## Latest verified CI and Android artifacts (commit `9318e1e2f7e2c85f34fe58448c62d57d26909910`)
- [x] Assessment runtime test for rooms 01–20: success (run 51281618298).
- [x] Session API/report ingestion test: success (run 51281618298).
- [x] Browser application production build: success (run 51281618298).
- [x] Full Playwright browser end-to-end suite, including sequential rooms 01–20 and individual clinician login: success (run 51281618298).
- [x] Push validation independently passed on the same commit (run 51281615876).
- [x] Android debug APK build and artifact upload: success (run 51281618341; artifact `YOL-Android-debug-APK`).
- [x] Public release APK, AAB, and Café Bazaar BIN build and artifact uploads: success (run 51281618563).
- [x] Clinician release APK, AAB, and Café Bazaar BIN build and artifact uploads: success (run 51281618563).
- [x] Both release jobs completed successfully, including signed APK/AAB build steps.
- [x] Release artifacts are attached to GitHub Actions run 51281618563: `YOL-Public-Release-APK`, `YOL-Public-Release-AAB`, `YOL-Public-Release-BIN`, `YOL-Clinic-Release-APK`, `YOL-Clinic-Release-AAB`, and `YOL-Clinic-Release-BIN`. Debug APK is attached to run 51281618341.
- [ ] Downloaded artifacts have not yet been independently installed/tested on physical Android devices or submitted to Café Bazaar. CI build success is not store approval.
- [ ] Dependency audit findings (four high-severity advisories reported during installation) have not yet been identified and remediated; do not treat dependency security as cleared.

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
