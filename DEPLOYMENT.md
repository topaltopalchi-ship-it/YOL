# YOL deployment overview

YOL has two independently deployed components:

1. **Browser application and specialist dashboard** — built by Vite and published to GitHub Pages from `main`.
2. **Node API** — deployed separately as a container from `Dockerfile.api`, backed by managed PostgreSQL.

The GitHub Pages workflow does not deploy the API, provision PostgreSQL, or create production secrets. See [API_DEPLOYMENT.md](API_DEPLOYMENT.md) for the operator runbook.

## GitHub Pages build variables

Configure repository Actions variables only after the API is provisioned:

- `VITE_API_URL`: public HTTPS API origin/base URL.
- `VITE_DATA_UPLOAD_ENABLED`: keep `false` or unset until the complete consent and privacy workflow is approved.
- `VITE_AUTHOR_TOKEN`: browser-visible ingestion token; it is not secret and must authorize POST ingestion only.

Do not expose `DATABASE_URL`, `ADMIN_TOKEN`, or any privileged server credential in the browser build.

## API host

Use a managed PostgreSQL database with TLS and tested encrypted backups. Configure `STORAGE_DRIVER=postgres`, `DATABASE_URL`, `PGSSLMODE=verify-full` (or the provider's documented certificate configuration), `NODE_ENV=production`, distinct strong `AUTHOR_TOKEN` and `ADMIN_TOKEN`, and exact-origin `CORS_ORIGIN`. Apply `server/migrations/001_initial_postgres.sql` manually before starting the API. Never rely on the JSON-file default for a multi-instance production deployment.

## Consent, privacy, and clinical boundaries

Behavioral data collection must be preceded by explicit, deployment-appropriate consent. Define retention, export, correction, and deletion procedures. Do not use real patient data until access controls, storage, backup/restore, privacy, and security operations have been independently reviewed.

All 20 rooms remain prototypes and have not undergone independent psychometric validation. YOL is an assessment-support prototype, not an automated diagnostic instrument.

## Release gate

Do not approve real-patient or clinical production use until HTTPS, CORS, database operations, access controls, backup/restore, privacy/security review, and independent clinical/psychometric validation have all passed. Use synthetic/test data until then.
