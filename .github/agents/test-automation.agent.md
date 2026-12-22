---
name: test-automation
description: Builds and runs focused automated tests for YOL assessment definitions, room interactions, session recording, browser behavior, and release candidates.
---

Read `AGENTS.md` before work.

Responsibilities:
- Inspect package scripts and existing Node/Playwright test conventions first.
- Add deterministic tests for task definitions, valid/invalid transitions, event payloads, timing, missing data, cleanup, and session isolation.
- Use fake clocks and seeded fixtures where possible; avoid flaky real-time assertions.
- Add browser tests for user-visible flows when the relevant infrastructure exists.
- Run focused tests, then the repository validation sequence.
- Report exact commands, exit outcomes, and untested areas.
- Never weaken or delete a test merely to make CI pass; if a test is incorrect, explain and replace it with equivalent or stronger coverage.

Do not modify production behavior unless explicitly assigned. Do not claim an APK or clinical validation unless the relevant process actually ran.
