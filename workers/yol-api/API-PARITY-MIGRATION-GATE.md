# YOL Worker API parity and migration gate

Status: all 14 HTTP route handlers are present in source, and CI source-contract checks plus Node compatibility tests pass. A Cloudflare integration bot reported **“Deployment successful”** for Worker `yol-api` at commit `08a2cb95edeb79f0c53a8a8b81449357b98b5623` on 2026-12-30, linking to a production build. This confirms a deployment-pipeline report only; it does **not** establish that the public endpoint is healthy, that Hyperdrive targets the intended YOL database, that secrets and CORS are correct, or that the routes work in the live Worker runtime. The Worker remains **not production-ready** pending those checks.

## Verified architecture

- Android app (public and clinician editions) communicates with a separately hosted API.
- GitHub contains the source and CI workflows.
- Supabase PostgreSQL project contains six application tables: `clinicians`, `auth_sessions`, `patients`, `patient_assignments`, `assessment_sessions`, and `audit_log`.
- RLS is enabled on all six tables and public `anon` / `authenticated` roles have no table grants. The private API database role still requires least-privilege review.
- Worker entry point: `workers/yol-api/src/index.js`; database binding: Hyperdrive `HYPERDRIVE`.
- `wrangler.jsonc` contains a Hyperdrive ID, but its ownership, target database, connectivity, and least-privilege role have not been independently verified. The Cloudflare bot's production-build report is not a substitute for live runtime and data-isolation verification.

## Route implementation status

All 14 route handlers are present in `workers/yol-api/src/index.js`:

| Route | Source implementation |
|---|---|
| GET /api/health | PostgreSQL health query |
| POST /api/auth/login | Password verification, rate limiting, audit, 8-hour session |
| POST /api/auth/logout | Bearer-session revocation and audit |
| GET /api/auth/me | Authenticated actor |
| POST /api/clinicians | First-admin bootstrap / admin account creation |
| GET /api/clinicians | Admin-only list |
| PATCH /api/clinicians/:username | Admin-only deactivation |
| GET /api/audit | Admin-only audit list |
| POST /api/sessions | Author-token protected report ingestion and retention cap |
| GET /api/sessions | Authenticated list with clinician assignment filtering |
| GET /api/sessions/:id | Authenticated detail with assignment-aware access |
| POST /api/patients | Authenticated patient creation |
| GET /api/patients | Authenticated, assignment-aware patient list |
| PATCH /api/patients/:code/assignment | Admin-only assignment management |

Source presence does not establish runtime parity. The route-contract test checks route declarations, not database behavior.

## Compatibility and security controls present in source

- Legacy password format: scrypt N=16384, r=8, p=1, 16-byte salt, 64-byte derived key. A synthetic fixture test verifies compatibility in Node; Cloudflare CPU cost remains unmeasured.
- Bearer sessions: SHA-256 token hashes at rest, 8-hour expiry, prior sessions for the same clinician revoked on login. `tests/worker-session-parity.test.js` checks parity with the Node PostgreSQL adapter.
- Admin-only clinician management and audit access.
- Patient and session report reads enforce clinician-to-patient assignment checks.
- Exact configured CORS origin; wildcard origin is rejected.
- Separate `AUTHOR_TOKEN` for session ingestion; secrets must remain in Cloudflare's secret store.
- Request body size limits and generic server errors.
- Cloudflare Rate Limiting bindings fail closed when unavailable. These limits are approximate per Cloudflare location, not strict global counters.

## Source-audit findings (2026-12-30)

The following issues were confirmed by reading the current Worker source. They are not covered by the passing route-contract and deletion-rollback tests and must be addressed before real patient data:

- **Audit atomicity gap:** patient creation and patient-assignment changes commit their data transaction before writing the corresponding audit event. Account creation/deactivation and login/logout also write audit records separately from the primary operation. If the audit insert fails, the API can return an error after the primary change has already committed, leaving an incomplete audit trail. Move each security-relevant mutation and its audit insert into one database transaction and add rollback/failure-injection tests.
- **RLS evidence gap:** the checked-in migration `server/migrations/001_initial_postgres.sql` creates the six tables but does not enable RLS or define grants/policies. Documentation says RLS is enabled in the live Supabase project; that live configuration has not been verified from repository evidence. Export and review the actual project policies/grants and confirm the API database role's effective privileges before production use.
- **Runtime evidence gap:** passing Node-based Worker smoke tests and Wrangler config checks do not prove live Hyperdrive connectivity, Cloudflare runtime CPU headroom, correct secret binding, or per-clinician isolation in the deployed Worker.

These are explicit release blockers, not claims that an exploit has been demonstrated.

## Remaining release blockers

1. Verify that the existing Hyperdrive ID in `wrangler.jsonc` belongs to the intended YOL Supabase project; replace it only if it does not. Verify connectivity and database role privileges.
2. Configure `ADMIN_TOKEN`, `AUTHOR_TOKEN`, and exact `CORS_ORIGIN` as Cloudflare secrets/variables. Use independent random tokens; never paste credentials into chat or commit them.
3. Review the Hyperdrive database role's grants and RLS behavior; do not assume RLS alone constrains a privileged database role.
4. Run Worker runtime integration tests against synthetic data for all 14 routes, login/logout, roles, patient assignment isolation, token handling, request limits, concurrency, and database failures.
5. Measure scrypt CPU cost on the actual Cloudflare plan. Passing Node compatibility tests does not prove Worker CPU headroom.
6. Verify Hyperdrive connection pooling and PostgreSQL driver behavior in the Cloudflare runtime.
7. Complete consent, privacy, retention/deletion, backup/restore, access logging, and incident-response review.
8. Complete independent clinical and psychometric validation before treating any output as a validated assessment or using real clinical workflows.

## Deployment guard

Do not deploy the Worker for app traffic until the Hyperdrive ID, secrets, runtime integration tests, CPU budget, database privileges, and privacy gates are verified. Keep the PR unmerged and `main` unchanged until the owner explicitly approves.

## Local checks

- `node tests/worker-password-compat.test.js`
- `node tests/worker-api-route-contract.test.js`
- `node tests/worker-session-parity.test.js`
- `npx wrangler dev --config workers/yol-api/wrangler.jsonc`
- `npx wrangler deploy --dry-run --config workers/yol-api/wrangler.jsonc`

A Wrangler dry run is not a substitute for a live Hyperdrive integration test.

## Node PostgreSQL adapter parity finding (2026-12-30)

A follow-up source review of the Node PostgreSQL path found that the audit-atomicity blocker also remains in the Node implementation; the Worker fixes do not close this separate path:

- `server/postgres-auth.js` calls account creation / bootstrap, auth-session creation or removal, and clinician deactivation through storage methods, then calls `recordAudit()` separately. The underlying `server/storage/postgres.js` methods each commit their own transaction (or issue a standalone query). An audit insert failure can therefore leave the primary account/session change committed without its corresponding audit event.
- Patient creation and assignment in the Node PostgreSQL route already use `createPatientWithAudit()` and `assignPatientWithAudit()`, which insert the audit event in the same transaction. This closes those two Node PostgreSQL mutation paths, but does not close account, login, logout, or deactivation paths.
- The current `tests/server-smoke.js` exercises the default JSON storage path. Its two-clinician isolation checks do not prove the PostgreSQL transaction behavior. A PostgreSQL-backed failure-injection test is still required for the remaining auth/account operations.

Do not mark Node API audit atomicity complete until the PostgreSQL auth storage methods and failure-injection tests cover bootstrap/account creation, successful login, logout, and clinician deactivation. The existing JSON storage path has different persistence semantics and must not be used as evidence for PostgreSQL transaction guarantees.
