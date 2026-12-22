import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const source = await readFile(new URL("../scripts/yol-agents/orchestrator.js", import.meta.url), "utf8");
assert.match(source, /Promise\.all\(roles\.map/);
assert.match(source, /git", \["apply", "--check"/);
assert.match(source, /safety\.approved/);
assert.match(source, /YOL_AGENT_API_KEY/);
assert.match(source, /No push, PR, merge, deployment, or publication/);
console.log("YOL multi-agent runtime guardrail tests passed.");
