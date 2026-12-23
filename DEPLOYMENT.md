# YOL Production Deployment

## Required environment

Configure these values on the API host, never in the browser bundle:

- `NODE_ENV=production`
- `AUTHOR_TOKEN` — browser-visible ingestion token; POST session submission only.
- `ADMIN_TOKEN` — one-time initial administrator bootstrap secret, at least 32 random characters.
- `CORS_ORIGIN` — exact public game origin.
- `PORT` — normally 8787 behind an HTTPS reverse proxy.
- `DATA_DIR` — persistent, access-controlled storage directory.

`VITE_AUTHOR_TOKEN` is public and must only authorize session ingestion. Never expose `ADMIN_TOKEN` in any `VITE_*` variable.

## Clinician accounts

The first administrator account is created through the specialist dashboard's bootstrap section while no clinician accounts exist. The bootstrap secret is accepted only for this first account creation. Afterward, an authenticated administrator creates further accounts and assigns either `admin` or `clinician` role.

Passwords are stored as scrypt-derived hashes. Individual login sessions use random bearer tokens; only token hashes are persisted. Tokens expire after eight hours and are held in browser session storage. Logout revokes the token. Administrators can deactivate accounts, immediately revoking all sessions for that account, and inspect audit records for sign-ins, patient-list access, report views, account creation, and deactivation.

Patient/session access is now restricted by explicit patient-to-clinician assignments. Administrators can grant or revoke each assignment; unassigned patients and their sessions are not visible to clinicians. Fine-grained permissions within a patient file and organizational/clinic-level tenancy are not yet implemented.

## Storage and network

The API stores sessions, patient records, clinician accounts, authentication sessions, and audit events as JSON files in `DATA_DIR`. Use a persistent volume with strict filesystem permissions and encrypted backups. This file-backed approach is a prototype and is not a substitute for a managed database in a multi-instance deployment.

The Node API expects TLS termination at an HTTPS reverse proxy. The in-memory IP limiter is per-process; use an edge/shared-store limiter and proxy-aware client-IP configuration before scaling or public clinical deployment.

## Consent and privacy

Behavioral data collection must be preceded by explicit, deployment-appropriate consent. Define retention, export, correction, and deletion procedures. Do not use real patient data until access controls, storage, backup/restore, privacy, and security operations have been independently reviewed.

## Release gate

Before a production decision:
- verify HTTPS, exact-origin CORS, and persistent storage;
- verify bootstrap can only create the first administrator;
- verify clinician/admin role boundaries and immediate session revocation;
- verify audit records and backup/restore;
- verify the player ingestion token cannot read records;
- complete privacy/security review and independent clinical/psychometric validation.

The GitHub workflow publishes the browser application only. It does not deploy the Node API or provision production credentials/storage.
