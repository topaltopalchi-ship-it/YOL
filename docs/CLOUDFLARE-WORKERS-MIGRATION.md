# YOL API migration to Cloudflare Workers + Hyperdrive

Status: architecture assessment only; not production-ready and not deployed.

## Current implementation findings

- The current API entrypoint is `server/index.js` and starts a Node.js HTTP server with `node:http` and `server.listen()`.
- The current PostgreSQL adapter uses `pg` and reads `DATABASE_URL` from `process.env`.
- The current API depends on Node request/response/socket objects, filesystem-backed JSON storage in development, and process signal handlers.
- The PostgreSQL authentication service uses Node `scrypt` with N=16384, r=8, p=1 for password verification and creation.
- Therefore the existing Node server cannot be deployed unchanged as a Workers module. The HTTP routing layer, request abstraction, storage initialization, and environment bindings must be adapted.
- Existing routes that must remain covered: health, login/logout/me, clinician create/list/deactivate, audit list, session ingest/list/detail, patient create/list, and patient assignment.

## Candidate target architecture

- Android client -> dedicated Cloudflare Worker named `yol-api`.
- Worker -> Cloudflare Hyperdrive binding -> existing Supabase PostgreSQL project.
- Hyperdrive is available on Workers Free and Paid and supports Supabase PostgreSQL.
- Use `pg` version 8.16.3 or later with Hyperdrive. Create a fresh `pg.Client` per request as shown in Cloudflare's current guidance; Hyperdrive manages origin connection pooling.
- Keep database credentials, bootstrap token, and author token in server-side bindings/secrets only. Never put them in `VITE_*` variables or the Android/browser bundle.
- Keep the current JSON storage implementation for local Node development; do not use filesystem storage in the Worker runtime.

## Critical Free-plan constraint

Cloudflare Workers Free currently allows 10 ms CPU time per HTTP invocation. YOL's existing scrypt parameters are computationally expensive and may exceed this limit. This must be benchmarked in a Worker-compatible test before choosing the authentication implementation. Do not silently weaken password hashing or change the stored password-hash format. If the current scrypt flow exceeds the Free CPU limit, the choices are to retain a Node-compatible host, use a properly designed external authentication service, or upgrade the Worker plan; decide explicitly before production.

## Migration sequence

1. Build a Worker-native request handler using the Fetch API; preserve all existing route contracts and authorization checks.
2. Implement a Worker-compatible PostgreSQL adapter using the Hyperdrive connection string from the binding, not `process.env.DATABASE_URL`.
3. Adapt authentication without changing existing credential compatibility until a verified migration strategy exists.
4. Add CORS allowlisting, request/body size limits, abuse protection, and structured safe error handling. Do not rely solely on per-isolate in-memory rate limits for production.
5. Add unit/integration tests for every route, authorization boundary, malformed input, and database failure.
6. Add Wrangler configuration and scripts only after the Worker entrypoint and tests exist.
7. Configure Hyperdrive from the Cloudflare dashboard using the Supabase PostgreSQL connection details. Enter credentials only in Cloudflare's secure UI; never commit them.
8. Deploy a non-production Worker, run health/auth/CRUD tests with synthetic data, then update the Android API URL only after approval.

## Deployment safety

- This work belongs only on `fix/yol-agent-runner-20-rooms`.
- Do not change `main`, merge PR #22, or deploy a production Worker as part of this assessment.
- The GitHub-connected Cloudflare build form's default `npm run build` is the Vite Android/web asset build, not the API Worker deployment by itself.
- Do not press Deploy until the Worker entrypoint, Wrangler configuration, build command, and Hyperdrive binding are all present and verified.
- No real patient data should be used for smoke tests.
