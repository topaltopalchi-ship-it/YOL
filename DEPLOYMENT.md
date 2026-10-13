# PsychGame Deployment

The application is deployed as a static browser game through GitHub Pages. The specialist report workflow is local-only and does not require Appwrite or a remote session API.

## GitHub Pages

- The GitHub Actions workflow builds the Vite application.
- Browser regression tests must pass before the build artifact is uploaded.
- Pull requests run validation but do not deploy the live site.
- Deployment occurs from the configured release branch after the workflow succeeds.

## Session data

Behavioral sessions, patient entries, and specialist reports remain in browser storage on the same device. They do not sync across browsers or devices. Do not configure a cloud endpoint or remote upload token for this release.

## Release checks

Before release, verify the current CI run is green, the specialist report opens and can be printed/saved as PDF, the consent gate works, and the Pages artifact is generated from the intended commit. Reports are descriptive observations, not clinical diagnoses.
