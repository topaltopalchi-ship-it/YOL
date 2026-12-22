# YOL Multi-Agent Runner

The runner has two explicit modes:
- `review` (default): six specialist agents inspect all 20 source rooms (Room01–Room20), then a coordinating manager produces a consolidated report. It does not generate or apply code changes.
- `implement`: produces a constrained patch artifact, obtains an independent safety review, applies it only inside the ephemeral GitHub Actions runner, and runs project checks. It never pushes or merges the patch.

## GitHub setup

In Settings → Secrets and variables → Actions:
- Repository secret: `YOL_AGENT_API_KEY` = the Gemini API key created in Google AI Studio.
- Repository variable: `YOL_AGENT_MODEL` = the exact Gemini model ID shown as available for this API key/project in Google AI Studio. For the first compatibility test, `gemini-3.8-flash` is a documented stable model; confirm project-level access with a real request. Do not copy a model name from an old example.
- Repository variable: `YOL_AGENT_API_URL` = `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`.

The runner validates that the API URL is the official Google Gemini OpenAI-compatible endpoint before sending the secret. Never commit or share the API key. Check Google AI Studio usage and rate limits before running; free quotas vary and are not unlimited.

## Run

For the initial safe validation, a push to the isolated `fix/yol-agent-runner-20-rooms` branch runs the complete 20-room review automatically. This branch-only push trigger is for validating the Gemini connection and generating the first review artifact without merging to `main`.

After this workflow is merged into the repository's default branch, open Actions → YOL Multi-Agent Runner → Run workflow. Choose `review` first and enter a non-sensitive task. Use `implement` only after reviewing the specialist reports.

GitHub requires a `workflow_dispatch` workflow file on the default branch before it displays the Run workflow button.

## Safety

The output supports professional review; it does not diagnose or establish clinical validity. Do not submit identifiable patient information. Generated patches are restricted to Room01–Room20, additive agent-generated room modules, and generated tests. Human review remains mandatory. Gemini validation trigger

The validation workflow installs dependencies with `--no-package-lock` so the review runner starts with a clean Git working tree.
Trigger final Gemini validation.
Run final review validation after clean-tree fix.
Validate sequential Gemini execution and quota-aware retries.


## Progress dashboard and recovery

Every Actions run publishes a **YOL progress dashboard** in the run's Summary tab. It shows:
- overall run state;
- how many of the six specialists have completed;
- which specialists remain pending;
- how many of the 20 room assessments appear in the manager report;
- a direct link to the run artifact containing reports and checkpoints.

The runner saves its checkpoint folder after each run, including failed runs. A later run on the same validation branch restores the newest available checkpoint and skips specialists that have already completed for the same task and mode. A changed task or mode invalidates the previous checkpoint.

The validation branch remains separate from `main`. Do not merge the pull request until the reports, safety findings, and human review are complete.
