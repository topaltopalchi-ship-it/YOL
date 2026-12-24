# YOL Worker API parity and migration gate

Status: all 14 HTTP route handlers are present in source. CI source-contract checks and local compatibility tests exist. The Worker is **not production-ready**: runtime integration, Hyperdrive, deployment secrets, and real Cloudflare validation remain outstanding.

## Verified architecture

- Android app (public and clinician editions) communicates with a separately hosted API.
- GitHub contains the source and CI workflows.
- Supabase PostgreSQL project contains six application tables: `clinicians`, `auth_sessions`, `patients`, `patient_assignments`, `assessment_sessions`, and `audit_log`.
- RLS is enabled on all six tables and public `anon` / `authenticated` roles have no table grants. The private API database role still requires least-privilege review.
- Worker entry point: `workers/yol-api/src/index.js`; database binding: Hyperdrive `HYPERDRIVE`.
- Wrangler still contains a placeholder Hyperdrive ID. No production Worker deployment has been verified.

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

## Remaining release blockers

1. Create a YOL-specific Hyperdrive configuration and put its actual ID in `wrangler.jsonc`.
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
