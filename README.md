# PsychGame

PsychGame is an interactive behavioral game for professional assessment support. It records gameplay observations for specialist review; it does **not** provide a clinical diagnosis.

## Current release

- Rooms 01–08 are the active observation phase.
- Rooms 09–20 are reserved for future specialist-assigned training and are not part of the current release flow.
- The player-facing game does not display psychological interpretation or diagnostic conclusions.

## Behavioral observations

Depending on the room and interaction, the game can record decision timing, exploration, response to difficulty, retries, persistence, help-seeking, choice switching, movement, and room progression. These are gameplay proxies, not validated symptom scales or diagnoses. The game must not label a player as having a disorder.

## Local-only privacy model

- Session history and specialist records are saved in the same browser and on the same device using browser storage.
- There is no Appwrite integration, cloud database, remote session upload, or cross-device synchronization in this release.
- Records may be lost if browser storage is cleared or the browser/device is changed.
- Use test data only. Browser storage and the local specialist PIN are not secure medical-record infrastructure.
- Behavior recording is opt-in through the in-game consent prompt. Reports are descriptive observations and require qualified professional interpretation.

## Project structure

- `game/` — Three.js game, rooms, session manager, behavioral analysis, and specialist dashboard.
- `tests/` — behavior profile, story encounter, specialist report, and browser regression tests.
- `.github/workflows/` — CI, browser checks, Android packaging, and GitHub Pages deployment.

## Local development

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Build and preview the production version:

```bash
npm run build
npm run preview
```

Run the main regression suites:

```bash
npm run test:behavior
npm run test:story
npm run test:report
npx playwright test --project=chromium
```

## Specialist workflow

1. Complete a game session in the same browser/device and accept behavior-recording consent.
2. From the completion screen, open the local specialist panel.
3. Open the patient's session report and choose **چاپ / ذخیره PDF**.
4. Review the descriptive observations and evidence before printing or saving the report.

The local specialist dashboard keeps its patient list and session history in that browser/device only. Local storage is not a substitute for secure clinical-record management.

## Interpretation and safety

The game does not assess bipolar mood episodes or psychotic symptoms and must not label players with ADHD, OCD, phobias, schizophrenia, bipolar disorder, or any other condition. Such assessments require appropriate validated instruments and/or direct assessment by a qualified professional. For example, ADHD assessment requires developmental history and evidence across settings ([NICE guidance](https://www.nice.org.uk/guidance/ng87/chapter/recommendations)).

## Deployment

The browser application is published through GitHub Pages. The repository does not need or configure a remote session API for the local-only specialist workflow. See [DEPLOYMENT.md](DEPLOYMENT.md) for the Pages workflow.
