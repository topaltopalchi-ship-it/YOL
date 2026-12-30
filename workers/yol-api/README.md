# YOL API Worker (route port completed; runtime verification pending)

A Cloudflare integration bot reported a successful production build/deployment for commit `08a2cb95edeb79f0c53a8a8b81449357b98b5623` on 2026-12-30. This report does not verify live route behavior, Hyperdrive connectivity, secret configuration, authorization isolation, or production readiness.

This is the dedicated Cloudflare Worker for YOL. It is separate from the Android application and from any other Cloudflare projects.

## Routes now ported in source

All 14 API routes from the current Node API have Worker handlers:

- `GET /api/health`
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `POST /api/clinicians`, `GET /api/clinicians`, `PATCH /api/clinicians/:username`
- `GET /api/audit`
- `POST /api/sessions`, `GET /api/sessions`, `GET /api/sessions/:id`
- `POST /api/patients`, `GET /api/patients`, `PATCH /api/patients/:code/assignment`

## Important behavior and security notes

- Exact `CORS_ORIGIN` allowlist when an Origin header is present.
- PostgreSQL access only through the private Hyperdrive binding.
- Login uses the legacy scrypt hash format and returns an 8-hour hashed bearer-token session.
- Login revokes the clinician's prior sessions and removes expired sessions, matching the current Node PostgreSQL adapter's single-session policy.
- Admin-only clinician listing/deactivation and audit log routes.
- Patient and assessment report reads enforce clinician-to-patient assignment checks.
- Session ingestion requires a distinct `AUTHOR_TOKEN` of at least 32 characters.
- Cloudflare Rate Limiting bindings are required for API and login paths; missing bindings fail closed. These limits are approximate per Cloudflare location, not strict global counters.
- Request JSON bodies are size-limited; database errors are returned without leaking SQL or credentials.

## Remaining release gates

1. Verify that the Hyperdrive ID currently present in `wrangler.jsonc` belongs to the intended YOL Supabase PostgreSQL project; replace it only if needed. Verify connectivity and database-role privileges.
2. Configure secrets `ADMIN_TOKEN`, `AUTHOR_TOKEN`, and the exact `CORS_ORIGIN` in Cloudflare. Use different random values for the two tokens. Never commit or paste secrets into chat.
3. Validate that the Worker can connect to Supabase through Hyperdrive and that the configured database role has only the required privileges.
4. Add/run Worker runtime integration tests against synthetic data for all 14 routes, role checks, assignment isolation, token handling, request limits, concurrency, and database failures.
5. Verify scrypt CPU cost on the actual Workers plan. A successful Node test does not prove production CPU headroom.
6. Review privacy/consent/retention, backup/restore, access logs, incident response, and clinical validation before any real patient data.
7. Keep the single-session login policy covered by `tests/worker-session-parity.test.js`; rerun this test whenever either auth implementation changes.

## Local commands

From the repository root:

- `npx wrangler dev --config workers/yol-api/wrangler.jsonc`
- `npx wrangler deploy --dry-run --config workers/yol-api/wrangler.jsonc`

Do not deploy until the Hyperdrive ID and secrets are configured and runtime integration tests pass.

Database credentials must be entered only in Cloudflare's secure Hyperdrive setup. Never commit a connection string, password, ADMIN_TOKEN, or AUTHOR_TOKEN.
