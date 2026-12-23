# YOL API Worker (partial migration; not production-ready)

This is the dedicated Cloudflare Worker for YOL. It is separate from the Android application and from any other Cloudflare projects.

## Implemented in this branch

- Exact `CORS_ORIGIN` allowlist when an Origin header is present.
- `GET /api/health` checks the Hyperdrive PostgreSQL connection.
- `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me`.
- `POST /api/clinicians` supports the one-time bootstrap administrator and subsequent administrator-created clinician accounts.
- Legacy Node API scrypt hash format and 8-hour hashed bearer-token sessions are preserved.
- Cloudflare Rate Limiting bindings are required for API and login paths; missing bindings fail closed.
- Login no longer invalidates other valid sessions for the same clinician.

## Remaining migration work

The following routes are deliberately not implemented and return `API_MIGRATION_PENDING`:

- `GET /api/clinicians`, `PATCH /api/clinicians/:username`, `GET /api/audit`
- `POST /api/sessions`, `GET /api/sessions`, `GET /api/sessions/:id`
- `POST /api/patients`, `GET /api/patients`, `PATCH /api/patients/:code/assignment`

Before production:

1. Create a Hyperdrive configuration for the YOL Supabase PostgreSQL database and replace `REPLACE_WITH_HYPERDRIVE_ID` in `wrangler.jsonc`.
2. Configure `CORS_ORIGIN` as a Worker secret/variable with the exact app origin if browser requests use it. Native Android clients may not send an Origin header; authentication remains mandatory.
3. Confirm the Cloudflare Rate Limiting bindings deploy and test their approximate per-location behavior. They are abuse controls, not strict global counters.
4. Add Worker integration tests against synthetic data for every route, permissions, body limits, and error handling.
5. Review the database role and RLS posture, privacy/consent/retention, backup/restore, and security before real patient data.
6. Verify password scrypt CPU cost on the actual Workers plan. A successful Node test does not prove production CPU headroom.

## Local commands

From the repository root:

- `npx wrangler dev --config workers/yol-api/wrangler.jsonc`
- `npx wrangler deploy --dry-run --config workers/yol-api/wrangler.jsonc`

Do not deploy while the Hyperdrive ID is a placeholder or while any required route returns `API_MIGRATION_PENDING`.

Database credentials must be entered only in Cloudflare's secure Hyperdrive setup. Never commit a connection string, password, ADMIN_TOKEN, or AUTHOR_TOKEN.
