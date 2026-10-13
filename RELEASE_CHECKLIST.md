# PsychGame Release Checklist

## Release scope
- Rooms 01–08: observation phase.
- Rooms 09–20: reserved for future specialist-assigned training.
- Specialist report: local browser/device storage with print / Save PDF support.
- No Appwrite, remote API, cloud database, or cross-device synchronization is used.

## Required validation
- [ ] Dependency installation and production build pass in CI.
- [ ] Behavioral profile tests pass.
- [ ] Last Letter encounter tests pass.
- [ ] Specialist report tests pass.
- [ ] Chromium browser regression tests pass.
- [ ] Consent gate is shown before behavior recording begins.
- [ ] Game progression reaches the Room 08 ending.
- [ ] Specialist can open a local session report and print/save it as PDF.
- [ ] The Pages artifact is generated from the intended release commit.

## Privacy and interpretation
- [ ] Behavior recording remains opt-in.
- [ ] Documentation clearly states that records stay in the same browser/device.
- [ ] Specialist reports are descriptive observations and not automated diagnoses.
- [ ] No API tokens, cloud endpoints, or remote session upload settings are required.

Do not release while required CI checks are failing or browser/report behavior remains unverified.
