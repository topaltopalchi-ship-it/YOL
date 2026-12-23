# YOL API Worker (scaffold only)

This is a non-production migration scaffold for the dedicated `yol-api` Worker.

## Current behavior

- Enforces an exact `CORS_ORIGIN` allowlist when an Origin header is present.
- Exposes `GET /api/health` and verifies the Hyperdrive PostgreSQL connection with `SELECT 1`.
- Returns HTTP 503 with `API_MIGRATION_PENDING` for every other route. This is deliberate: no existing YOL authentication or patient/session route is exposed until it is ported and tested.

## Not deployable yet

1. Create a Hyperdrive configuration for the YOL Supabase PostgreSQL database in the Cloudflare dashboard.
2. Replace `REPLACE_WITH_HYPERDRIVE_ID` in `wrangler.jsonc` with the generated Hyperdrive ID.
3. Configure the Worker secret `CORS_ORIGIN` with the exact production app origin only if the client uses browser-origin requests. Native Android clients may not send an Origin header; keep authentication mandatory regardless.
4. Port all routes and PostgreSQL operations from `server/index.js`, `server/postgres-auth.js`, and `server/storage/postgres.js`. Preserve the existing password hash format and session behavior.
5. Add distributed abuse protection; per-isolate in-memory counters are not a production rate limiter.
6. Run Worker integration tests against synthetic data before any production rollout.

## Local commands

From the repository root:

- `npx wrangler dev --config workers/yol-api/wrangler.jsonc`
- `npx wrangler deploy --dry-run --config workers/yol-api/wrangler.jsonc`

Do not deploy while the Hyperdrive ID is a placeholder or while non-health routes return `API_MIGRATION_PENDING`.

Database credentials must be entered only in Cloudflare's secure Hyperdrive setup. Never commit a connection string, password, ADMIN_TOKEN, or AUTHOR_TOKEN.
