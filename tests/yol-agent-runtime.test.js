import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../scripts/yol-agents/orchestrator.js", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/yol-agent-runner.yml", import.meta.url), "utf8");
const setup = await readFile(new URL("../docs/YOL-MULTI-AGENT-SETUP.md", import.meta.url), "utf8");

assert.doesNotMatch(source, /Promise\.all\(roles\.map/);\nassert.match(source, /for \\(const role of roles\\)/);\nassert.match(source, /retry-after/);\nassert.match(source, /daily request quota appears exhausted/);
assert.match(source, /YOL_AGENT_API_KEY/);
assert.match(source, /YOL_AGENT_MODE/);
assert.match(source, /MODE === "implement"/);
assert.match(source, /process\.env\.YOL_AGENT_MODE \|\| "review"/);
assert.match(source, /length: 20/);
assert.match(source, /Room01 through Room20/);
assert.match(source, /manager-report\.json/);
assert.match(source, /expectedRoomIds/);
assert.match(source, /exactly one ordered assessment/);
assert.doesNotMatch(source, /process\.env\.OPENAI_API_KEY/);
assert.match(source, /clinical-safety-privacy/);
assert.match(source, /generativelanguage\.googleapis\.com/);
assert.doesNotMatch(source, /temperature\s*:/);
assert.match(source, /official Google Gemini OpenAI-compatible endpoint/);
assert.match(source, /Room(?:0[1-9]|1[0-9]|20)/);
assert.match(source, /git", \["apply", "--check"/);
assert.match(source, /safety\.approved/);
assert.match(source, /not a diagnosis or evidence of clinical validity/i);
assert.match(workflow, /workflow_dispatch:/);
assert.match(workflow, /default: review/);
assert.match(workflow, /YOL_AGENT_API_KEY: \$\{\{ secrets\.YOL_AGENT_API_KEY \}\}/);
assert.match(workflow, /YOL_AGENT_MODEL: \$\{\{ vars\.YOL_AGENT_MODEL \}\}/);
assert.match(setup, /Room01–Room20/);

console.log("YOL 20-room multi-agent guardrail tests passed.");
