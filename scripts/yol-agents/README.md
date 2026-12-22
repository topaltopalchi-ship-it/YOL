# YOL Multi-Agent Runtime

The runner executes four specialist reviews in parallel, asks an implementation agent for a unified Git patch, obtains an independent safety review, checks a strict file allowlist, applies the patch, and runs the project validation commands.

## Requirements
- Node.js 20+
- An API account and key for an OpenAI-compatible Chat Completions endpoint
- A model name enabled for that account

## Environment
- YOL_AGENT_API_KEY (or OPENAI_API_KEY): secret key; never commit it.
- YOL_AGENT_MODEL: model name available to your account.
- YOL_AGENT_API_URL (optional): defaults to https://api.openai.com/v1/chat/completions.

## Local run
npm install
YOL_AGENT_API_KEY=... YOL_AGENT_MODEL=... node scripts/yol-agents/orchestrator.js "Implement a playable assessment task in room 1"

The first release does not push, create PRs, merge, deploy, or publish. Review the generated patch and reports in agent-output before committing.

## Safety
Only room 1-4 files, additive room modules, and generated tests are allowed. Shared navigation, session management, authentication, server, secrets, workflow, and package configuration are protected. Passing tests does not establish clinical validity.
