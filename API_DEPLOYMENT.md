# API Deployment Template

This repository publishes the browser application through GitHub Pages. The Node session API is deployed separately.

## Container environment

Use `Dockerfile.api` on a Node-capable host with a persistent volume mounted at `/data`.

Required server-side variables:
- `NODE_ENV=production`
- `AUTHOR_TOKEN` — browser-exposed ingestion token; authorizes session submission only.
- `ADMIN_TOKEN` — one-time bootstrap secret for the first administrator account. It is not a clinician login and must never be exposed in a `VITE_*` variable.
- `CORS_ORIGIN` — exact HTTPS game origin.
- `PORT` — normally `8787`.
- `DATA_DIR` — persistent, access-controlled storage; defaults to `/data` in the container.

The API stores sessions, clinician password hashes, hashed login-session tokens, and audit records in separate JSON files under `DATA_DIR`. Protect the volume and backups as sensitive behavioral data. File-based storage is a controlled prototype design and should be migrated to a managed database before multi-instance production use.

## First administrator setup

1. Deploy the API with a strong random `ADMIN_TOKEN` (at least 32 characters) and `NODE_ENV=production`.
2. Open the specialist dashboard over HTTPS and enter the API URL.
3. In “Initial administrator setup”, provide the bootstrap token, administrator username, and a password of at least 12 characters.
4. The bootstrap endpoint only creates the first account when no clinician accounts exist. Afterward, new accounts can only be created by an authenticated administrator.
5. Sign in with the new administrator username and password. Do not reuse or distribute the bootstrap token as a clinician credential.

Clinician passwords are stored as scrypt-derived hashes. Login creates a random bearer session token; only its SHA-256 hash is stored server-side. The dashboard keeps the token in browser session storage, and logout revokes it. Sessions expire after eight hours. Administrators can create clinician/admin accounts, deactivate accounts (which revokes their sessions), and review access audit events.

## Authorization boundaries

- `AUTHOR_TOKEN`: POST `/api/sessions` only; it is exposed in the player application and is not an administrator credential.
- Individual clinician bearer token: read patient/session data and create patient records.
- Administrator role: additionally manage accounts, deactivate accounts, and read audit records.
- `ADMIN_TOKEN`: initial account bootstrap only; it cannot read patient/session records after account setup.

Clinician accounts can read only patient records explicitly assigned to their username; session-list and individual-report endpoints enforce the same assignment. Administrators can assign or revoke a patient for an active clinician. Fine-grained actions within a patient file and organizational/clinic-level tenancy are not yet implemented. The API also uses local JSON files and an in-memory IP limiter; verify persistent-volume backups and deploy a shared edge/reverse-proxy limiter before scaling.

## Production verification

- Verify public HTTPS and exact-origin CORS.
- Verify initial administrator bootstrap succeeds once and fails after the first account exists.
- Verify invalid credentials are rejected and login throttling is active.
- Verify a clinician cannot list accounts or read audit logs.
- Verify an administrator can create/deactivate accounts and that deactivation immediately revokes the target's active session.
- Verify the `AUTHOR_TOKEN` cannot read any patient/session endpoint.
- Restart/redeploy and confirm sessions, account hashes, and audit records remain on persistent storage.
- Test backup/restore, retention, export, correction, and deletion procedures.
- Complete an independent security/privacy review before any real-patient use.

The repository does not contain production credentials or deploy the Node API automatically.
