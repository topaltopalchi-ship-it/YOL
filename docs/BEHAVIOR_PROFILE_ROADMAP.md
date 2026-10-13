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

## Story encounter implementation
The first implementation is wired to Room 08's existing truth-core interaction. It opens a separate Persian overlay and leaves the room's existing clue objects and exit sequence in place. The overlay supports inspecting the letter, stopped watch, and torn photograph; submitting an initial hypothesis; reviewing conflicting evidence; and keeping or revising the hypothesis. Normal interaction key presses are ignored while the overlay is open.

**Case: The Last Letter**
- The player sees a letter, a stopped watch, and a torn photograph.
- The player chooses one clue to inspect first, then may inspect other available clues before making a conclusion.
- A later story beat reveals additional evidence that may support or contradict the first hypothesis.
- Record observable encounter events through the existing consent-controlled tracker: encounter start, clue inspected/revisited, initial hypothesis, revision, and encounter completion.
- Store the available options/context with the choice so the analyzer can distinguish preference from lack of opportunity.
- No option is inherently “good” or “bad”; each choice changes narrative information, not a moral score.
- Keep the existing audio and clue code paths unchanged. Add this as a separate encounter only after browser tests confirm the existing rooms remain intact.

## Acceptance checks
- Empty event lists return `insufficient_data`, never a fabricated personality label.
- Each observation links back to its event evidence.
- Existing local consent gating and storage behavior remain authoritative.
- No clinical diagnosis, disorder probability, or stable personality claim is generated.
- Existing clue interactions, room transitions, music unlock/retry, and production build/browser smoke tests must pass before merge. The current UI integration still needs fresh CI and browser regression confirmation.
- Profile output remains deterministic apart from its generated timestamp.

## Follow-up validation
- Review each event type against actual Room 01–08 emissions before interpreting its meaning.
- Add controlled tests for missing context, duplicate events, repeated sessions, and insufficient samples.
- Pilot with informed volunteers and compare narrative outcomes with a validated instrument only under qualified research/clinical oversight.
- Keep raw event data local unless the product's separate consent and security requirements explicitly permit a transfer.


## Specialist review and printing (local workflow)
- Session results remain in the same browser/device's local storage; no Appwrite or other cloud upload is required for the immediate review workflow.
- At the end of a consented session, the player can open the specialist panel for that patient code. The specialist can inspect the session report and use **چاپ / ذخیره PDF** from the report card.
- The printable report includes the descriptive behavior profile, evidence/confidence labels, specialist-facing observations, event summary, and a reminder that this is not a clinical diagnosis.
- Local-only storage means the specialist must open the report in the same browser profile/device where the game was played. This is not a secure multi-device medical-record system.
- The Appwrite failure reported in GitHub checks is an external status check, not an Appwrite SDK/request found in the application source. Remove or disable that check in the repository's GitHub/Appwrite integration settings; code changes alone cannot delete a GitHub status-check integration.
