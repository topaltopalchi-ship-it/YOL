# YOL Multi-Agent Runner

The runner has two explicit modes:
- `review` (default): four specialist agents review the actual Room01–Room04 source and produce a report. It does not generate or apply code changes.
- `implement`: produces a constrained patch artifact, obtains an independent safety review, applies it only inside the ephemeral GitHub Actions runner, and runs project checks. It never pushes or merges the patch.

## GitHub setup

In Settings → Secrets and variables → Actions:
- Repository secret: `YOL_AGENT_API_KEY` = the Gemini API key created in Google AI Studio.
- Repository variable: `YOL_AGENT_MODEL` = the exact Gemini model ID shown as available for this API key/project in Google AI Studio. Do not copy a model name from an old example; availability can vary by project and change over time.
- Repository variable: `YOL_AGENT_API_URL` = `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`.

Never commit or share the API key. Check Google AI Studio usage and rate limits before running; free quotas vary and are not unlimited.

## Run

After this workflow is merged into the repository's default branch, open Actions → YOL Multi-Agent Runner → Run workflow. The separate YOL Agent Runner PR Checks workflow validates the guardrail test and application build on pull requests. Choose `review` first, enter a non-sensitive task, and inspect the uploaded artifact. Use `implement` only after reviewing the specialist reports.

The workflow is manually triggered. GitHub requires a `workflow_dispatch` workflow file on the default branch before it displays the Run workflow button.

## Safety

The output supports professional review; it does not diagnose or establish clinical validity. Do not submit identifiable patient information. Generated patches are restricted to Room01–Room04, additive agent-generated room modules, and generated tests. Human review remains mandatory.
