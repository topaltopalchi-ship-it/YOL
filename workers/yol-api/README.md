# YOL API Worker (route port completed; validation/deployment pending)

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
- Login retains other valid sessions for the same clinician; this is a deliberate multi-session behavior change from the current Node PostgreSQL adapter, which deletes that clinician's prior sessions on login. Confirm this policy before rollout.
- Admin-only clinician listing/deactivation and audit log routes.
- Patient and assessment report reads enforce clinician-to-patient assignment checks.
- Session ingestion requires a distinct `AUTHOR_TOKEN` of at least 32 characters.
- Cloudflare Rate Limiting bindings are required for API and login paths; missing bindings fail closed. These limits are approximate per Cloudflare location, not strict global counters.
- Request JSON bodies are size-limited; database errors are returned without leaking SQL or credentials.

## Remaining release gates

1. Create a Hyperdrive configuration for the YOL Supabase PostgreSQL database and replace `REPLACE_WITH_HYPERDRIVE_ID` in `wrangler.jsonc`.
2. Configure secrets `ADMIN_TOKEN`, `AUTHOR_TOKEN`, and the exact `CORS_ORIGIN` in Cloudflare. Use different random values for the two tokens. Never commit or paste secrets into chat.
3. Validate that the Worker can connect to Supabase through Hyperdrive and that the configured database role has only the required privileges.
4. Add/run Worker runtime integration tests against synthetic data for all 14 routes, role checks, assignment isolation, token handling, request limits, concurrency, and database failures.
5. Verify scrypt CPU cost on the actual Workers plan. A successful Node test does not prove production CPU headroom.
6. Review privacy/consent/retention, backup/restore, access logs, incident response, and clinical validation before any real patient data.
7. Confirm whether multi-session login behavior is desired and align the Node and Worker APIs before release.

## Local commands

From the repository root:

- `npx wrangler dev --config workers/yol-api/wrangler.jsonc`
- `npx wrangler deploy --dry-run --config workers/yol-api/wrangler.jsonc`

Do not deploy until the Hyperdrive ID and secrets are configured and runtime integration tests pass.

Database credentials must be entered only in Cloudflare's secure Hyperdrive setup. Never commit a connection string, password, ADMIN_TOKEN, or AUTHOR_TOKEN.
