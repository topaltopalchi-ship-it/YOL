import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../scripts/yol-agents/orchestrator.js", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/yol-agent-runner.yml", import.meta.url), "utf8");

assert.match(source, /Promise\.all\(roles\.map/);
assert.match(source, /YOL_AGENT_API_KEY/);
assert.match(source, /YOL_AGENT_MODE/);
assert.match(source, /MODE === "implement"/);
assert.match(source, /process\\.env\\.YOL_AGENT_MODE \\|\\| "review"/);
assert.match(source, /ROOM_FILES/);
assert.match(source, /git", \["apply", "--check"/);
assert.match(source, /safety\.approved/);
assert.match(source, /No diagnosis or clinical decision|not a diagnosis or clinical decision/i);
assert.match(workflow, /workflow_dispatch:/);
assert.match(workflow, /default: review/);
assert.match(workflow, /YOL_AGENT_API_KEY: \$\{\{ secrets\.YOL_AGENT_API_KEY \}\}/);
assert.match(workflow, /YOL_AGENT_MODEL: \$\{\{ vars\.YOL_AGENT_MODEL \}\}/);

console.log("YOL multi-agent runtime guardrail tests passed.");
