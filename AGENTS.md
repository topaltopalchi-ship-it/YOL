# YOL project instructions for AI agents

## Project purpose and scope
- YOL is an interactive behavioral-game platform intended to support professional assessment conversations, not to diagnose mental disorders.
- Target population: adults aged 18–65.
- The agreed product direction is that **all 20 rooms belong to the assessment/observation phase**. Do not silently redesign rooms 9–20 as treatment or therapy.
- Any treatment, exposure, or intervention flow is a separate future phase requiring explicit clinician oversight, informed consent, safety controls, and an independent design review.
- Current assessment blueprint and event recorder are infrastructure. Do not claim all 60 tasks are playable or clinically validated unless code and validation evidence demonstrate that.

## Repository workflow
- Work only on the assigned feature/agent branch. Never push directly to `main`.
- Keep changes focused and small. Do not rewrite unrelated files or reformat the whole repository.
- Before editing, inspect the target files, imports, callers, tests, and current branch state.
- Avoid parallel edits to shared integration files such as `game/src/main.js`, `game/src/session/SessionManager.js`, `game/src/interaction/InteractionSystem.js`, and specialist-report files. Assign one integration owner.
- Prefer additive modules and isolated room/task implementations. Coordinate shared contracts before changing them.
- Do not merge pull requests, publish releases, deploy, delete data, rotate credentials, or modify Supabase production settings.
- Never add secrets, tokens, private patient information, or real identifiable assessment data to the repository, logs, fixtures, or screenshots.

## Assessment and clinical-safety rules
- Record observable gameplay behavior only. A game result is not a diagnosis, validated scale, clinical cut-off, or substitute for interview and standardized assessment.
- Never map one task, response time, error, choice, or score directly to ADHD, OCD, PTSD, anxiety, depression, or another diagnosis.
- Do not invent normative values, diagnostic thresholds, sensitivity/specificity, or clinical validity claims.
- Preserve missing data as missing; do not convert missing reaction times to zero.
- Capture relevant context where feasible: task completion, voluntary exit, assistance, practice exposure, device/input latency, sensory access, fatigue, and data completeness.
- Offer accessible alternatives for audio/visual/motor tasks and an uncertainty or skip response when appropriate. Do not penalize disability or unavailable device capabilities.
- Avoid distressing, coercive, or trauma-provoking stimuli. No exposure/ERP or treatment exercises in assessment rooms.
- Make stopping, pausing, and withdrawing possible without losing unrelated progress.

## Engineering requirements
- Follow the existing JavaScript ES module style and current project architecture; do not introduce a new framework without approval.
- Keep task definitions separate from rendering and event recording.
- Use stable task IDs and explicit event names. Validate inputs at module boundaries.
- Do not store more personal data than required. Use pseudonymous session identifiers and keep assessment data isolated between sessions.
- Do not weaken authentication, authorization, encryption, or server-side validation to make a demo work.
- UI must remain usable on mobile and desktop, support keyboard interaction where practical, and provide readable Persian RTL text where the game already uses it.

## Validation
Run the most relevant focused tests first, then:
1. `npm run test:golden-key`
2. `npm run test:adult-assessment`
3. `npm run test:api`
4. `npm run build`
5. Relevant Playwright tests when a browser-facing flow changes.

Report exact commands and actual results. If a command was not run, say so. Do not state that a build, test, or APK succeeded based only on code inspection.

## Pull request expectations
Every PR must include:
- Purpose and concise change summary.
- Files and interfaces changed.
- Tests actually executed and their outcomes.
- Known limitations and follow-up work.
- Clinical-scope note when assessment behavior or reports change.

Use small, reviewable PRs. The human project owner approves all merges and release decisions.
