# Behavioral Profile v1 — implementation and rollout

## Scope
This change adds a descriptive profile to the existing observation phase (Rooms 01–08). It does not alter room transitions, clue interactions, AudioManager, the training rooms, or player-facing story flow.

## Architecture
- `BehaviorTracker` remains the event source of truth.
- `BehaviorProfile.build(events)` is a pure, side-effect-free summarizer.
- `SessionManager.getBehaviorProfile()` builds the profile from the current consent-controlled tracker events.
- `getSessionData()` includes `behaviorProfile`; `SpecialistReport` includes the same object in its output.
- No new network requests or remote collection are added.

## Domains in v1
1. Exploration and inspection.
2. Repeated evidence review.
3. Choice/strategy revision.
4. Attempts after difficulty.
5. Recorded decision timing.
6. Help-seeking and independent actions.

Each observation carries supporting event summaries, sample size, a cautious confidence label, and a plain-language interpretation. Confidence reflects only the amount of recorded evidence, not psychometric validity.

## Story encounter specification (next content increment)
Use one existing room's already-supported interaction surface after verifying its current clue flow. Do not replace or reorder existing clues in the first rollout.

**Case: The Last Letter**
- The player sees a letter, a stopped watch, and a torn photograph.
- The player chooses one clue to inspect first, then may inspect other available clues before making a conclusion.
- A later story beat reveals additional evidence that may support or contradict the first hypothesis.
- Record only observable events: clue available, clue inspected, choice presented, choice made, hypothesis revised (if the UI actually supports revision), and room completion.
- Store the available options/context with the choice so the analyzer can distinguish preference from lack of opportunity.
- No option is inherently “good” or “bad”; each choice changes narrative information, not a moral score.
- Keep the existing audio and clue code paths unchanged. Add this as a separate encounter only after browser tests confirm the existing rooms remain intact.

## Acceptance checks
- Empty event lists return `insufficient_data`, never a fabricated personality label.
- Each observation links back to its event evidence.
- Existing local consent gating and storage behavior remain authoritative.
- No clinical diagnosis, disorder probability, or stable personality claim is generated.
- Existing clue interactions, room transitions, music unlock/retry, and production build/browser smoke tests pass.
- Profile output remains deterministic apart from its generated timestamp.

## Follow-up validation
- Review each event type against actual Room 01–08 emissions before interpreting its meaning.
- Add controlled tests for missing context, duplicate events, repeated sessions, and insufficient samples.
- Pilot with informed volunteers and compare narrative outcomes with a validated instrument only under qualified research/clinical oversight.
- Keep raw event data local unless the product's separate consent and security requirements explicitly permit a transfer.
