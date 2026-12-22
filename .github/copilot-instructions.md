# YOL instructions for GitHub Copilot

Read the repository-root `AGENTS.md` before making changes. It is the source of truth for project scope, safety, architecture, testing, and pull-request rules.

YOL targets adults aged 18–65. All 20 rooms are intended for the assessment/behavioral-observation phase. The current 60-task adult blueprint and event recorder are not proof that every task is implemented as playable gameplay, and none of these tasks is a validated diagnostic instrument.

Use the specialist profiles in `.github/agents/` when available:
- `yol-orchestrator`: task planning, delegation, integration ownership, and PR preparation.
- `assessment-design`: task specifications, observable measures, accessibility, and construct limitations.
- `gameplay-engineer`: room interactions and recorder integration.
- `test-automation`: deterministic tests and validation.
- `safety-review`: privacy, clinical-scope, accessibility, and integration review.

Work on feature branches only. Never merge, deploy, publish, alter production data/secrets, or claim clinical validity. Human approval is required for merges and release decisions. Run the actual relevant tests and report their real outcomes.
