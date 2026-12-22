# PsychGame

PsychGame is an interactive behavioral game platform for professional psychological assessment support.

The game observes natural gameplay behavior rather than presenting psychological questionnaires. Observations are intended for professional interpretation and **are not a clinical diagnosis**.

## Current release

- **Product direction:** all 20 rooms are intended to form one continuous assessment and observation journey.
- **Rooms 01-08:** legacy narrative gameplay remains and still needs conversion into dedicated assessment tasks.
- **Rooms 09-20:** now run through a shared assessment-only visual cue-selection prototype; room-specific domain tasks and validation are still pending.
- Player-facing gameplay does not display psychological interpretation or diagnostic conclusions.

## What is observed

Depending on the room and interaction, the system can record behavioral signals such as:

- decision timing and choices
- exploration and interaction patterns
- responses to failure
- persistence and retries
- risk-related choices
- help-seeking behavior
- trust and choice switching
- movement and approach/retreat behavior
- repeated interactions
- room completion and progression

These signals are stored as gameplay events and can be aggregated for specialist review.

### Expanded observation domains (not diagnoses)

The current analyzer summarizes descriptive gameplay signals in these domains (the scope of the final 20-room assessment remains under redesign):

- attention and activity-related behavior (missed clues, inspections, idle events, action timing)
- responses to difficult tasks (failures, blocked exits, retries, longer decisions)
- repeated checking and uncertainty-related behavior
- retreat/backtracking and threat-checking behavior

These are **gameplay proxies only**, not validated symptom scales, disorder probabilities, or diagnoses. The current game does not assess bipolar mood episodes or psychotic symptoms, and must not label a player as having ADHD, OCD, a phobia, schizophrenia, bipolar disorder, or any other condition. Those areas require appropriate validated screening instruments and/or direct assessment by a qualified professional. For example, ADHD assessment requires developmental history and evidence across settings, not game behavior alone ([NICE guidance](https://www.nice.org.uk/guidance/ng87/chapter/recommendations)).

## Project structure

```text
game/
  src/
    rooms/          # Room implementations
    psychology/     # Behavioral tracking and analysis
    session/        # Session persistence and upload
    rooms/AssessmentRoom.js # Shared assessment-only runtime for rooms 09-20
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
- `AUTHOR_TOKEN` — bearer token used for session ingestion (`POST /api/sessions`). It is browser-exposed when configured through `VITE_AUTHOR_TOKEN` and is not a secret.\n- `ADMIN_TOKEN` — strong server-only bearer secret required for session reads (`GET /api/sessions` and `GET /api/sessions/:id`). In production, the server refuses to start if it is missing.
- `CORS_ORIGIN` — allowed CORS origin; defaults to `*` for local development. In production, the server refuses to start unless this is set to an exact origin.

If `AUTHOR_TOKEN` is enabled, the client must be configured with the matching token for uploads. Never expose `ADMIN_TOKEN` through any `VITE_*` variable.

## Clinician dashboard

A separate mobile-friendly clinician dashboard is built at `clinician.html`. It stores a local specialist PIN, patient list, and session history in browser localStorage on the same device. This PIN is only a convenience lock, not server-grade security. Local records do not sync across devices and can be lost if browser data is cleared.

A specialist can create a patient record, give the generated patient code to the patient, and start the game with `?patientCode=P-xxxxxx`. The game records that assigned code instead of generating a new player code.

**Important:** the dashboard must never receive the ingestion `AUTHOR_TOKEN` and `ADMIN_TOKEN` must never be placed in a `VITE_*` variable. Production clinical use also requires HTTPS, access control, retention policy, consent, and appropriate privacy/legal safeguards.

## Local development Session API

The local Node.js server exposes:

- `GET /api/health` — public health check.
- `POST /api/sessions` — stores a validated session report.
- `GET /api/sessions?patientCode=...` — returns metadata only for one patient code.
- `GET /api/sessions/:id` — returns a full stored session.
- `POST /api/patients` — creates a protected patient record.
- `GET /api/patients?search=...` — searches protected patient records by name or code.

Session uploads are limited to 2 MB and stored locally in `server/data/sessions.json`. The server keeps the most recent 5,000 session records.

The ingestion endpoint validates the session identifier, player code, and event collection before persistence. Completed records are protected from being overwritten by later progress uploads.

## Assessment-only product direction

The room-by-room design specification is maintained in [docs/YOL-20-ROOM-ASSESSMENT-PLAN.md](docs/YOL-20-ROOM-ASSESSMENT-PLAN.md). It defines the proposed assessment domains, observable outputs, migration rules, and release gates. This is a design blueprint, not a validated clinical instrument.


YOL is being developed solely as an assessment-support platform. All 20 rooms must contribute to structured observation, task performance measurement, or collection of information relevant to specialist assessment. There will be no treatment pathway, therapeutic exercises, exposure assignments, behavioral coaching, recovery plans, or training recommendations in the product.

Legacy training room classes and the training engine modules have been removed from this branch. All 20 rooms now use the assessment-only route and a shared runtime with task-specific engineering prototypes: response inhibition, selective/sustained attention, working memory, spatial planning, repeated information checking, ambiguity processing, social-cue interpretation, self-reported context, distractor resistance, response latency, neutral choice patterns, delay choice, divided attention, rule switching, and an integrated consistency check. These are prototype tasks, not standardized or clinically validated instruments. Their labels must not be interpreted as established measurements of disorders or clinical constructs. Historical training records are not assessment evidence.

Each room must define its assessment purpose, observable inputs, event schema, scoring/summary method (if evidence supports one), confounders, and limitations. Reports must distinguish directly observed gameplay behavior from clinical interpretation. No room may independently diagnose a disorder or imply a validated disorder probability.

## Testing

Browser smoke tests use Playwright. The assessment runtime test exercises all 20 room task flows and the English specialist report.

Run them locally with:

```bash
npx playwright test
```

The CI workflow also builds the application and runs the browser smoke suite on pushes to `main` and on manual dispatch.

## Privacy and interpretation

Gameplay events may contain sensitive behavioral information. Production deployments should use HTTPS, exact-origin CORS, server-side access control, storage protection, retention policies, and explicit consent procedures. The API requires separate `AUTHOR_TOKEN` and `ADMIN_TOKEN` values of at least 32 characters in production; the two values must differ. The browser-exposed `VITE_AUTHOR_TOKEN` is not a secret and must not be treated as production credentialing. `ADMIN_TOKEN` must remain server-side and must never be placed in a `VITE_*` variable.

PsychGame is an assessment-support tool. Its behavioral observations should be interpreted by a qualified professional and must not be presented as an automated clinical diagnosis.


## Storage and specialist access
The game saves a local session copy and uploads only when the participant has explicitly consented and remote upload is enabled. The Node.js API currently persists sessions and patient records as JSON files; it is not a managed clinical database. The specialist page supports a remote connection using the API base URL and the server-side `ADMIN_TOKEN`, entered at login and held in page memory only. Never put `ADMIN_TOKEN` in a `VITE_*` variable or ship it with the game.

This remote bearer-token flow is an access-control layer for a controlled prototype, not a complete multi-user clinical identity system. Before real clinical deployment, replace the shared admin token with individual clinician accounts, role-based access, short-lived sessions, audit logs, encrypted database/storage, backup and deletion workflows, and a tested retention policy. Until those controls and independent clinical validation are complete, use test data only.
