# PsychGame

PsychGame is an interactive behavioral game platform for professional psychological assessment support.

The 20 rooms present structured, task-based assessment prototypes. They record task responses, timing, completion and (where explicitly identified) self-reported context. Outputs are descriptive observations for professional review and **are not a clinical diagnosis**.

## Current release

- **Product direction:** all 20 rooms form one continuous, sequential assessment-only flow.
- **Rooms 01-20:** now run through one sequential assessment-only route with task-specific engineering prototypes.
- **Current limitation:** these tasks are not standardized or clinically validated instruments; independent psychometric validation and professional review remain mandatory before clinical claims or diagnostic use.
- Player-facing gameplay does not display psychological interpretation or diagnostic conclusions.

## What is observed

The assessment runtime records task-level events such as:

- correct, incorrect, unscored, and withheld responses
- response latency and premature responses
- working-memory sequence recall
- central-cue and distractor responses
- repeated information checks
- choices under ambiguous information
- social-cue interpretation choices
- self-reported context, kept separate from observed performance
- neutral preference and hypothetical delay choices
- divided-attention and rule-switching outcomes
- room completion, missing data, and task versions

These signals are stored as versioned events and summarized for specialist review. The report does not generate disorder scores, probabilities, or automated diagnostic conclusions.

## Project structure

```text
game/
  src/
    rooms/          # Room implementations
    psychology/     # Descriptive task analytics and specialist reports
    session/        # Session persistence and upload
    rooms/AssessmentRoom.js # Shared assessment-only runtime for all 20 rooms
    config/         # Runtime feature/config flags

server/             # Small Node.js session ingestion API
tests/              # Playwright browser smoke tests
.github/workflows/  # CI workflows
```

## Local development

Install dependencies:

```bash
npm install
```

Run the game:

```bash
npm run dev
```

Build the production bundle:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Run the session API:

```npm
npm run server
```

Session data is stored locally first. Remote upload is disabled by default; it occurs only when the player consents, `VITE_DATA_UPLOAD_ENABLED=true`, and `VITE_API_URL` points to a separately deployed API. A successful local save does not imply a successful remote upload.

## Configuration

Client-side Vite variables:

- `VITE_PSYCHGAME_MODE` — runtime mode; defaults to `specialist`.
- `VITE_DATA_COLLECTION_ENABLED` — enables local behavioral event collection; defaults to `true`.
- `VITE_DATA_UPLOAD_ENABLED` — enables remote session upload; defaults to `false` (opt-in).
- `VITE_API_URL` — HTTPS base URL of the separately deployed session API.
- `VITE_AUTHOR_TOKEN` — optional ingestion bearer token; it is exposed to the browser and is not a secret.
- `VITE_AUTHOR_PANEL_CODE` — optional local author-panel convenience gate; not production authentication.

Server variables:

- `PORT` — API port; defaults to `8787`.
- `AUTHOR_TOKEN` — bearer token used for session ingestion (`POST /api/sessions`). It is browser-exposed when configured through `VITE_AUTHOR_TOKEN` and is not a secret.
- `ADMIN_TOKEN` — strong server-only, one-time bootstrap secret used only to create the first administrator account. In production, it must be at least 32 characters and differ from `AUTHOR_TOKEN`.
- `CORS_ORIGIN` — allowed CORS origin; defaults to `*` for local development. In production, the server refuses to start unless this is set to an exact origin.
- `STORAGE_DRIVER` — `json` by default, or `postgres` to use the PostgreSQL repository.
- `DATABASE_URL` — required when `STORAGE_DRIVER=postgres`; keep it server-side and never expose it to Vite.
- `PGSSLMODE` — optional PostgreSQL TLS mode: `require`, `verify-ca`, `verify-full`, or `disable`.
- `PGPOOL_MAX` — optional PostgreSQL connection-pool size; defaults to 10 and is capped at 20.
- `SVIX_API_KEY` — server-only Svix API key for signed outbound webhooks; leave empty to disable. Set it only in the server environment and never in a `VITE_*` variable.
- `SVIX_APP_ID` — optional Svix application ID; defaults to `yol-api`.

When `SVIX_API_KEY` is set, the API sends key events (`session.received` on new or updated session uploads, `patient.created` on patient creation) to the Svix application, which signs them per Standard Webhooks and handles retries and delivery logs. Payloads contain only session IDs, patient codes and actor usernames; they exclude patient names and full reports.

If `AUTHOR_TOKEN` is enabled, the client must be configured with the matching token for uploads. Never expose `ADMIN_TOKEN` through any `VITE_*` variable.

## Clinician dashboard

A separate mobile-friendly clinician dashboard is built at `clinician.html`. It supports two modes:

- **Remote server mode:** specialists sign in with individual server accounts. The first administrator is created once using the bootstrap `ADMIN_TOKEN`; after that, administrators create clinician accounts and assign `admin` or `clinician` roles. Passwords are stored as scrypt hashes; bearer-token hashes are stored server-side. The dashboard keeps the active token in browser session storage and sends it only over HTTPS.
- **Local test mode:** a PBKDF2-hashed local PIN, patient list, and session history are stored in the current browser only. This is a convenience lock for test data, not server-grade authentication, and records do not sync across devices.

A specialist can create a patient record, give the generated patient code to the patient, and start the game with `?patientCode=P-xxxxxx`. The game records that assigned code instead of generating a new player code.

**Important:** never place `ADMIN_TOKEN` in a `VITE_*` variable. It is accepted only for the first administrator bootstrap and cannot read patient/session records. Active clinicians can access only patient records explicitly assigned to their account; administrators can grant or revoke assignments. Fine-grained permissions within a patient file and organizational/clinic-level tenancy remain unimplemented. JSON remains the default storage mode; the PostgreSQL repository can be selected explicitly with `STORAGE_DRIVER=postgres`. The API uses an in-memory IP limiter. Independent security/privacy review, verified database backup/restore, retention/deletion workflows, consent, and clinical/psychometric validation remain required before real-patient use.

## Local development Session API

The local Node.js server exposes:

- `GET /api/health` — public health check.
- `POST /api/sessions` — stores a validated session report.
- `GET /api/sessions?patientCode=...` — returns metadata only for one patient code.
- `GET /api/sessions/:id` — returns a full stored session.
- `DELETE /api/sessions/:id` — administrator-only permanent deletion. Send a JSON body containing `reason` (8–500 characters); the request and deletion are written to the audit log. The reason is not placed in the URL. This is a manual deletion operation, not an automatic retention schedule. Assessment sessions are not automatically purged by age or count; define and validate an explicit retention policy before enabling any scheduled deletion. Audit records are likewise not automatically pruned; set a documented, legally reviewed retention period and archival procedure before applying any cleanup.
- `POST /api/patients` — creates a protected patient record.
- `GET /api/patients?search=...` — searches protected patient records by name or code.

Session uploads are limited to 2 MB and the server keeps the most recent 5,000 session records. With the default `STORAGE_DRIVER=json`, sessions and patients are stored in protected files under `DATA_DIR`. With `STORAGE_DRIVER=postgres`, the API reads and writes the PostgreSQL tables defined in `server/migrations/001_initial_postgres.sql`.

The ingestion endpoint validates the session identifier, player code, and event collection before persistence. Completed records are protected from being overwritten by later progress uploads.

## Assessment-only product direction

The room-by-room design specification is maintained in [docs/YOL-20-ROOM-ASSESSMENT-PLAN.md](docs/YOL-20-ROOM-ASSESSMENT-PLAN.md). It defines the proposed assessment domains, observable outputs, migration rules, and release gates. This is a design blueprint, not a validated clinical instrument.

Both specialist reports include `validationStatus: "not_clinically_validated_prototype"` and `normStatus: "no_norms_available"`. The steps still required for reliability, validity, and norms are listed in [docs/YOL-VALIDATION-PLAN.md](docs/YOL-VALIDATION-PLAN.md).


YOL is being developed solely as an assessment-support platform. All 20 rooms must contribute to structured observation, task performance measurement, or collection of information relevant to specialist assessment. There will be no treatment pathway, therapeutic exercises, exposure assignments, behavioral coaching, recovery plans, or training recommendations in the product.

Legacy training room classes and the training engine modules have been removed from this branch. All 20 rooms now use the assessment-only route and a shared runtime with task-specific engineering prototypes: response inhibition, selective/sustained attention, working memory, spatial planning, repeated information checking, ambiguity processing, social-cue interpretation, self-reported context, distractor resistance, response latency, neutral choice patterns, delay choice, divided attention, rule switching, and an integrated consistency check. These are prototype tasks, not standardized or clinically validated instruments. Their labels must not be interpreted as established measurements of disorders or clinical constructs. Historical training records are not assessment evidence.

Each room must define its assessment purpose, observable inputs, event schema, scoring/summary method (if evidence supports one), confounders, and limitations. Reports must distinguish directly observed gameplay behavior from clinical interpretation. No room may independently diagnose a disorder or imply a validated disorder probability.

## Testing

Browser smoke tests use Playwright. The assessment runtime test exercises all 20 room task flows and the English specialist report.

Run them locally with:

```bash
npx playwright test
```

The CI workflow also validates the PostgreSQL schema and repository, tests all 20 rooms and the API, builds the browser application, and runs the browser smoke suite on the working branch and relevant pull requests.

## Reproducible trial order

Randomized trial orders use one seed per session. The seed is recorded as `assessmentSeed` on each room's `ROOM_ENTER` event and in the room summary of both reports. The same seed and room always produce the same order, so a clinician or reviewer can reproduce the presented trials. The generator is a simple seeded pseudo-random function for schedule reproducibility, not a security feature.

## Specialist review guide

Both the English and Persian reports include a `specialistReviewGuide`. For each of the 20 rooms it lists the observed counts, correct withholding on no-target trials, omitted or timed-out responses, rechecks, premature responses, mean latency, data completeness and completion status, plus one follow-up question for the clinician. The room summary also has a `dataSufficiency` object that compares planned trials with recorded outcomes and reports `sufficient_for_descriptive_review`, `incomplete_trials`, `partial_outcomes`, `all_trials_recorded_not_completed`, `unknown_planned_trials`, or `not_observed`. This is a completeness check only, not evidence of task validity or clinical usability. The guide also lists general prompts about completion, confounders, and the need for validated instruments. Every item is a prompt for follow-up only. It is not a finding, a diagnosis, or a disorder probability. The clinician dashboard shows this guide in the report view.

## Privacy and interpretation

Gameplay events may contain sensitive behavioral information. Production deployments should use HTTPS, exact-origin CORS, server-side access control, storage protection, retention policies, and explicit consent procedures. The API requires separate `AUTHOR_TOKEN` and `ADMIN_TOKEN` values of at least 32 characters in production; the two values must differ. `AUTHOR_TOKEN` only permits session submission. `ADMIN_TOKEN` is a one-time bootstrap secret for the first administrator account and cannot read patient/session records. Individual clinician accounts use scrypt password hashes, expiring bearer sessions, account deactivation, role checks, and audit records. The browser-exposed `VITE_AUTHOR_TOKEN` is not a secret and must never be treated as an administrator credential.

PsychGame is an assessment-support tool. Its behavioral observations should be interpreted by a qualified professional and must not be presented as an automated clinical diagnosis.


## Storage and specialist access
The game saves a local session copy and uploads only when the participant has explicitly consented and remote upload is enabled. The API supports two explicit storage modes:

- `STORAGE_DRIVER=json` (default): protected JSON files under `DATA_DIR`, intended for local development and single-instance testing.
- `STORAGE_DRIVER=postgres`: PostgreSQL-backed persistence for clinician accounts, login sessions, patients, patient assignments, assessment reports, and audit records. Set `DATABASE_URL` on the API host. The server does not automatically apply database migrations.

Before starting in PostgreSQL mode, provision a database, take a backup, and apply the reviewed schema explicitly:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f server/migrations/001_initial_postgres.sql
```

The migration creates the initial schema only. It does **not** import existing JSON records. No live database has been provisioned or migrated by this repository change; create a separately reviewed, backed-up import/export procedure before moving existing records. Do not point the API at a production database until migration, backup/restore, access, retention, and deletion procedures have been tested.

### Import existing JSON records into PostgreSQL

The importer is deliberately **dry-run by default**. It reads `patients.json`, `sessions.json`, and (when present) `clinicians.json`, `auth-sessions.json`, and `audit-log.json` from the source `DATA_DIR`. It validates references and data shape, then opens a database transaction and rolls it back in preview mode. No source JSON file is modified or deleted.

Preview the import:

```bash
DATABASE_URL="$DATABASE_URL" node server/migrate-json-to-postgres.js --source-dir=/path/to/old/server/data
```

Before applying the import, stop the YOL API and disable incoming game uploads so that JSON files cannot change during the migration window. Take an independent copy of the complete source `DATA_DIR` and verify that the copy is readable. Keep the application in maintenance mode until the imported data has been reconciled.

Only after reviewing the counts and taking an independent copy of the source directory, apply the import:

```bash
DATABASE_URL="$DATABASE_URL" node server/migrate-json-to-postgres.js --apply --source-dir=/path/to/old/server/data --backup-dir=/path/to/secure/backups
```

Apply mode first runs `pg_dump` to create a mode-0600 custom-format database backup. If the backup command fails, import is not started. The importer runs all inserts in one transaction, preserves existing records only when their stored content exactly matches the source, and rolls back on conflicting IDs/keys or invalid references. Re-running the same import is safe and reports already-present records. Keep the JSON source and backup until a separate restore test and manual record-count/content reconciliation have succeeded. The importer does not delete or alter source JSON files, and it does not switch the live API to PostgreSQL automatically.


The specialist page supports individual server login. The first administrator uses `ADMIN_TOKEN` once to bootstrap the initial account; later logins use personal credentials. Never put `ADMIN_TOKEN` in a `VITE_*` variable or ship it with the game.

Individual clinician accounts, administrator/clinician roles, account deactivation, expiring sessions, access audit records, and administrator-controlled per-patient assignment are implemented in the prototype API. Clinicians can access only patients assigned to their account; administrators can access all patients. Fine-grained permissions within a patient file and organizational/clinic-level tenancy are not implemented. The PostgreSQL adapter has CI integration coverage, but encryption-at-rest configuration, managed backup/restore, deletion/retention operations, independent security review, and clinical/psychometric validation remain release blockers. Use test data only.
Cloudflare deployment trigger


## Android package builds

Android APK and AAB workflows are manual-only. They must be started through GitHub Actions workflow dispatch after an explicit release request; ordinary code pushes and pull requests must not create installable Android packages.
