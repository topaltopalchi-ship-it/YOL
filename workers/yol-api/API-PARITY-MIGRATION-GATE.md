# YOL Worker API parity and migration gate

Status (2026-12-30): PR #22 has been merged into `main` at merge commit `77aa321981c3eebb16377e5d33e2149db60e30b7`. The PR API validation and browser smoke workflows passed before merge. Post-merge Chromium smoke testing is still running; the GitHub Pages build succeeded but deployment failed because Pages is not enabled/configured for this repository. Live Cloudflare/Hyperdrive operation and production configuration remain unverified. A Cloudflare integration bot reported **“Deployment successful”** for Worker `yol-api` at commit `08a2cb95edeb79f0c53a8a8b81449357b98b5623` on 2026-12-30, linking to a production build. This confirms a deployment-pipeline report only; it does **not** establish that the public endpoint is healthy, that Hyperdrive targets the intended YOL database, that secrets and CORS are correct, or that the routes work in the live Worker runtime. The Worker remains **not production-ready** pending those checks.

## Verified architecture

- Android app (public and clinician editions) communicates with a separately hosted API.
- GitHub contains the source and CI workflows.
- Supabase PostgreSQL project contains six application tables: `clinicians`, `auth_sessions`, `patients`, `patient_assignments`, `assessment_sessions`, and `audit_log`.
- RLS is enabled on all six tables and public `anon` / `authenticated` roles have no table grants. The private API database role still requires least-privilege review.
- Worker entry point: `workers/yol-api/src/index.js`; database binding: Hyperdrive `HYPERDRIVE`.
- `wrangler.jsonc` contains a Hyperdrive ID, but its ownership, target database, connectivity, and least-privilege role have not been independently verified. The Cloudflare bot's production-build report is not a substitute for live runtime and data-isolation verification.

## Route implementation status

All 16 route handlers are present in `workers/yol-api/src/index.js`:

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
| POST /api/sessions | Author-token protected report ingestion; requires an existing patient and shares a per-patient transaction lock with deletion to prevent post-deletion resurrection |
| GET /api/sessions | Authenticated list with clinician assignment filtering |
| GET /api/sessions/:id | Authenticated detail with assignment-aware access |
| DELETE /api/sessions/:id | Admin-only deletion with required reason and transactional request/completion audit events |
| POST /api/patients | Authenticated patient creation |
| GET /api/patients | Authenticated, assignment-aware patient list |
| PATCH /api/patients/:code/assignment | Admin-only assignment management |
| DELETE /api/patients/:code | Admin-only transactional deletion of patient, all linked assessment sessions, and cascading clinician assignments; immutable audit events record the reason and session count |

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

## Source-audit findings and current disposition (2026-12-30)

- **Audit atomicity:** the earlier Worker and Node PostgreSQL audit-atomicity gaps have been fixed in source for account bootstrap/creation, login/logout, clinician deactivation, patient creation/assignment, and session deletion. PostgreSQL/Worker failure-injection tests verify rollback when audit insertion fails; the current PR validation workflow passed. This is CI evidence against the test database, not proof of live production behavior. The Node JSON-file adapter still does not provide cross-file transactional guarantees and is not the documented production storage mode.
- **RLS migration:** migration `server/migrations/002_enable_rls.sql` enables RLS on all six tables and conditionally revokes table privileges from Supabase `anon` and `authenticated` roles. CI validates those migration effects. The actual production connection role, table ownership, `BYPASSRLS`/superuser status, and effective grants remain deployment-specific and must be independently verified.
- **Runtime evidence:** passing Node-based Worker smoke tests and Wrangler config checks do not prove live Hyperdrive connectivity, Cloudflare runtime CPU headroom, correct secret binding, or the behavior of the deployed Worker endpoint.

These remaining deployment and runtime gaps are explicit release blockers, not claims that an exploit has been demonstrated.

## Remaining release blockers

1. Verify that the existing Hyperdrive ID in `wrangler.jsonc` belongs to the intended YOL Supabase project; replace it only if it does not. Verify connectivity and database role privileges.
2. Configure `ADMIN_TOKEN`, `AUTHOR_TOKEN`, and exact `CORS_ORIGIN` as Cloudflare secrets/variables. Use independent random tokens; never paste credentials into chat or commit them.
3. Review the Hyperdrive database role's grants and RLS behavior; do not assume RLS alone constrains a privileged database role.
4. Run Worker runtime integration tests against synthetic data for all 15 routes, login/logout, roles, patient assignment isolation, token handling, request limits, concurrency, and database failures.
5. Measure scrypt CPU cost on the actual Cloudflare plan. Passing Node compatibility tests does not prove Worker CPU headroom.
6. Verify Hyperdrive connection pooling and PostgreSQL driver behavior in the Cloudflare runtime.
7. Complete consent, privacy, retention/deletion, backup/restore, access logging, and incident-response review.
8. Complete independent clinical and psychometric validation before treating any output as a validated assessment or using real clinical workflows.

## Deployment guard

Do not deploy the Worker for app traffic until the Hyperdrive ID, secrets, runtime integration tests, CPU budget, database privileges, and privacy gates are verified. PR #22 is merged, but merging source code does not authorize production traffic or clear these release blockers.

## Local checks

- `node tests/worker-password-compat.test.js`
- `node tests/worker-api-route-contract.test.js`
- `node tests/worker-session-parity.test.js`
- `npx wrangler dev --config workers/yol-api/wrangler.jsonc`
- `npx wrangler deploy --dry-run --config workers/yol-api/wrangler.jsonc`

A Wrangler dry run is not a substitute for a live Hyperdrive integration test.

## Node PostgreSQL adapter parity finding — resolved in source and CI (2026-12-30)

The Node PostgreSQL auth/audit atomicity gap identified earlier has been addressed on this branch:

- `server/storage/postgres.js` now provides transaction-scoped methods for initial-admin bootstrap, account creation, clinician deactivation, login-session creation, and logout-session removal, each inserting its audit event in the same transaction.
- `server/postgres-auth.js` uses those transaction-scoped methods rather than issuing a separate audit write after the mutation.
- `tests/postgres-storage.test.js` injects audit-trigger failures and verifies rollback for initial-admin bootstrap, account creation, login, logout, and clinician deactivation.
- The full PR validation workflow completed successfully on commit `3fac414081e80fc52e48a4f19a90d3180bfe2bec` (workflow run `52692577245`), including PostgreSQL storage tests. Browser Smoke Tests also completed successfully (run `52692577077`).

This closes the source-level and CI-tested Node PostgreSQL audit-atomicity gap for those listed operations. It does not establish production database configuration, live-host behavior, JSON-file storage atomicity, backup lifecycle, or independent security review. The JSON adapter remains a prototype/local mode and must not be treated as evidence of PostgreSQL transaction guarantees.
