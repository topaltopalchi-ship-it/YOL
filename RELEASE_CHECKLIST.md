# YOL Release Checklist

## Latest verified PR validation (commit `3fac414081e80fc52e48a4f19a90d3180bfe2bec`)
- [x] YOL API and application validation completed successfully (run `52692577245`), including PostgreSQL storage, Worker deletion/rollback, 20-room assessment tests, browser build, and API Docker build.
- [x] Browser Smoke Tests completed successfully (run `52692577077`), including the administrator remote-session deletion test and clinician-auth check.
- [ ] Android APK/AAB PR workflows are skipped by workflow conditions; release builds and physical-device installation still require separate verification.

## Current product scope
- [x] All 20 rooms run in one sequential assessment-only flow.
- [x] Legacy training engine, training plans, and training-room source modules are removed from this branch.
- [x] Task-level observations are descriptive only; no automated diagnosis or disorder probability is produced.
- [x] Participant-facing flow asks for consent before behavioral event collection when collection is enabled.
- [x] Remote upload is disabled by default and requires consent plus explicit deployment configuration.
- [x] Specialist report includes English and Persian structured summaries, room coverage, task outcomes, latency, and interpretation limits.
- [x] Current shared task runtime is documented as an engineering prototype, not a standardized or clinically validated battery.

## Latest verified CI and Android artifacts (commit `83ceb99cd1a79f39715b98c5398995a04e8402fb`)
- [x] Push validation completed successfully after dependency remediation (run 51339472107).
- [x] Pull-request validation completed successfully after dependency remediation (run 51339483741).
- [x] PostgreSQL schema migration validation and PostgreSQL storage/auth/API tests passed in CI.
- [x] Assessment-room tests for rooms 01–20 passed.
- [x] Session API and report-ingestion smoke tests passed.
- [x] Browser application production build passed.
- [x] Production API Docker image built successfully using `npm install --omit=dev` (push and PR validation).
- [x] Playwright browser end-to-end suite passed (see run 51333402995).
- [x] Android debug APK built and uploaded successfully after dependency remediation (run 51339483814).
- [x] Public and clinic signed release APK, AAB, and Café Bazaar BIN outputs built and uploaded successfully after dependency remediation (run 51339483747).
- [x] Latest verified release artifacts from run 51344606871 on commit `dad13d36a937a5685a4561a739c7fecd879d67f6`: `YOL-Public-Release-APK` (17667014924), `YOL-Public-Release-AAB` (17668540098), `YOL-Public-Release-BIN` (17667871350), `YOL-Clinic-Release-APK` (17668106836), `YOL-Clinic-Release-AAB` (17667279677), and `YOL-Clinic-Release-BIN` (17668366090). Debug APK from run 51344607107 is artifact 17666984893. All seven artifacts were checked and were not expired at verification time.
- [x] Full dependency audit completed with zero reported vulnerabilities after remediation (`npm audit`: 0 info, 0 low, 0 moderate, 0 high, 0 critical; run 51339472107).
- [x] Production-only dependency audit completed with zero reported vulnerabilities (`npm audit --omit=dev`; run 51339472107).
- [x] Updated Capacitor packages to 7.6.11 and pinned transitive `plist` 5.0.1 and `tar` 8.0.2 via npm overrides; all API/browser, Docker, Android debug, public/clinic release and Bazaar BIN CI builds passed on commit `83ceb99cd1a79f39715b98c5398995a04e8402fb`.
- [ ] Downloaded artifacts have not yet been independently installed/tested on physical Android devices or submitted to Café Bazaar. CI build success is not store approval.
- [x] On commit `44422b40015ed91eecbd5fca75bc632aa49417b7`, release APK/AAB/BIN jobs succeeded for both public and clinic variants (run 51343681659); Android debug APK build succeeded (run 51343681625).
- [x] On commit `44422b40015ed91eecbd5fca75bc632aa49417b7`, push validation run 51343670393 completed successfully, including all 11 Playwright browser end-to-end tests.
- [x] On commit `dad13d36a937a5685a4561a739c7fecd879d67f6`, PostgreSQL schema/storage tests, room 01–20 tests, API/report-ingestion tests, browser build, and API Docker image build passed; browser end-to-end tests are the final pending step in PR validation run 51344606930.
- [ ] PR validation run 51344606930 has not yet reported a final conclusion; wait for its Playwright browser end-to-end result.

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
- [x] An administrator-only session deletion endpoint is implemented in the Node API and Worker API; it requires a reason and writes audit events before and after deletion.
- [x] Participant can delete the current session's local browser copy from the completion screen; the action is scoped to that session and does not claim remote deletion.
- [x] Administrator dashboard exposes per-session remote deletion with a required reason; dedicated Playwright workflow test passed on commit `3fac414081e80fc52e48a4f19a90d3180bfe2bec` (run `52692577077`).
- [ ] Patient-wide/local-history deletion UI, retention schedules, export/correction workflows, backup-expiry handling, and deployment-specific legal/privacy review remain outstanding.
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
