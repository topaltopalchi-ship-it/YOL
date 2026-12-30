# YOL API deployment

The browser application and the Node API are separate deployments. GitHub Pages publishes the browser application; it does not provision or deploy the API, PostgreSQL, secrets, or persistent storage.

## Production architecture

Use a managed PostgreSQL database and run the API container from `Dockerfile.api` on a Node/container host. Put the API behind a managed HTTPS endpoint or reverse proxy. Do not expose the database publicly.

Required server environment:

- `NODE_ENV=production`
- `PORT=8787` (or the port assigned by the host)
- `STORAGE_DRIVER=postgres`
- `DATABASE_URL` — private PostgreSQL connection string
- `PGSSLMODE=verify-full` when the provider supplies a verifiable TLS certificate chain; use the provider's documented CA configuration if needed
- `AUTHOR_TOKEN` — at least 32 random characters; authorizes session ingestion only
- `ADMIN_TOKEN` — a different, at least 32-character one-time bootstrap secret
- `CORS_ORIGIN` — exact HTTPS origin of the published game/dashboard, with no wildcard
- `PGPOOL_MAX` — optional pool size; defaults to 10 and is capped at 20

Never put `DATABASE_URL`, `ADMIN_TOKEN`, or server-side secrets in the browser build or in any `VITE_*` variable. `VITE_AUTHOR_TOKEN` is intentionally visible to browser users and is not a secret.

## Database initialization

Provision a managed PostgreSQL database first. Apply the schema manually using a trusted operator environment:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f server/migrations/001_initial_postgres.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f server/migrations/002_enable_rls.sql
```

Apply both migrations in order. Migration 002 enables RLS on all six application tables and revokes table privileges from Supabase's `anon` and `authenticated` roles when those roles exist. It intentionally defines no client-facing policies: the YOL API connects using a separate private database role. Review that role's effective privileges independently and grant only the operations required by the API; do not assume RLS constrains a table owner or a role with `BYPASSRLS`. Because migration 002 creates no policies, a private API role that is neither a table owner nor granted `BYPASSRLS` will be subject to default-deny RLS and its queries will fail. Before deployment, verify the exact connection role and its effective `rolsuper`, `rolbypassrls`, table ownership, and grants using the production connection configuration. Treat owner/BYPASSRLS access as a deliberate trust boundary: clinician/patient isolation must then be enforced by the API authorization layer and verified with cross-clinician tests; do not describe RLS as protecting against compromise of that privileged API role. If this trust model is unacceptable, design and test explicit least-privilege policies instead of granting bypass.

The API does not automatically apply migrations. Confirm all six expected tables exist and RLS is enabled on each before starting the API in PostgreSQL mode. Configure encrypted automated backups and perform a restore test before accepting any real records.

If importing existing JSON records, follow the dry-run-first procedure in README.md. Stop uploads, take a separate copy of the complete source data directory, preview the import, create and verify a database backup, then apply and reconcile record counts. Do not delete the source JSON files after import.

## Browser build configuration

The GitHub Pages workflow reads these repository Actions variables at build time:

- `VITE_API_URL` — public HTTPS API base URL
- `VITE_DATA_UPLOAD_ENABLED` — leave unset or set to `false` until consent, server authorization, and privacy procedures are verified
- `VITE_AUTHOR_TOKEN` — public ingestion token matching the server's `AUTHOR_TOKEN`; it can be seen in the browser bundle and must only grant POST session ingestion

The upload feature defaults to disabled. Do not enable it for real participants until the production API, consent wording, retention/deletion operations, backup/restore, and security review are complete. Setting these variables does not deploy the API.

## Session data deletion and retention boundary

- A participant's in-browser “delete this session” action removes only the current session's local browser record and its matching entry in the local session history. It does not erase a copy already accepted by the remote API.
- Remote session deletion is currently an administrator-only operation: `DELETE /api/sessions/:id` requires an authenticated administrator and a deletion reason of 8–500 characters. The PostgreSQL path records the request and deletion audit events in the same transaction as the delete.
- The Node JSON-file adapter writes session data and audit data to separate files and cannot provide the same cross-file transaction guarantee. Use the documented PostgreSQL production configuration; do not treat JSON-mode deletion tests as proof of production audit atomicity.
- In PostgreSQL mode, session ingestion requires an existing server-side patient record. The API serializes uploads and patient deletion per patient code; after deletion, further uploads for that code are rejected with `404 Patient not found` unless an administrator intentionally creates a new record.
- Patient-wide server deletion is available to administrators through `DELETE /api/patients/:code`, with a required 8–500 character reason. It transactionally deletes the patient row, all linked assessment sessions, and cascading clinician assignments while retaining `PATIENT_DATA_DELETE_REQUESTED` / `PATIENT_DATA_DELETED` audit events. The Node API returns `503 POSTGRES_STORAGE_REQUIRED` for this operation when running on the JSON-file adapter; do not use JSON mode for patient-wide server deletion.
- This is per-session deletion, not patient-wide erasure. There is no scheduled retention/expiry policy for assessment records in the current schema, and deleting the live row does not by itself prove removal from database backups, exports, logs, or other downstream copies.
- Before real participant data is collected, the operator must define and publish a retention period, a verified request/identity process, backup-expiry handling, export/correction procedures, and an auditable end-to-end deletion runbook. Do not promise complete erasure until each storage location and backup lifecycle has been verified.

## First administrator setup

1. Deploy the API with PostgreSQL configured and strong, distinct `AUTHOR_TOKEN` and `ADMIN_TOKEN` values.
2. Open the specialist dashboard over HTTPS and enter the API URL.
3. In “Initial administrator setup”, provide the bootstrap token, administrator username, and a password of at least 12 characters.
4. The bootstrap endpoint only creates the first account when no clinician accounts exist.
5. Sign in with the new administrator username and password. Never reuse or distribute the bootstrap token as a clinician credential.

Passwords are stored as scrypt-derived hashes. Login creates a random bearer session token; only its SHA-256 hash is stored server-side. The dashboard keeps the token in browser session storage. Sessions expire after eight hours. Deactivation revokes active sessions.

## Authorization boundaries

- `AUTHOR_TOKEN`: POST `/api/sessions` only; it is exposed in the player application and cannot read patient/session records.
- Individual clinician bearer token: read assigned patient/session data and create patient records.
- Administrator role: additionally manage accounts, assignments, and audit records.
- `ADMIN_TOKEN`: initial account bootstrap only.

Clinicians can read only patients assigned to their username. Fine-grained permissions within a patient file and organizational/clinic-level tenancy are not implemented.

## Operational and release gates

Before any real-patient use, verify:

- HTTPS, exact-origin CORS, and server-side secret configuration.
- PostgreSQL TLS, least-privilege database credentials, backups, restore, and migration rollback/recovery.
- Bootstrap succeeds only once; clinician role boundaries and immediate session revocation work.
- The ingestion token cannot read patient or session records.
- Persistent records survive API restart and host redeployment.
- Shared/edge rate limiting, proxy-aware client IP handling, monitoring, and alerting are configured.
- Consent, retention, export, correction, and deletion procedures are tested.
- Independent security/privacy review and independent clinical/psychometric validation are complete.

The repository does not contain production credentials and cannot deploy the Node API or provision production infrastructure automatically. Use synthetic/test data until every applicable gate has been completed.
