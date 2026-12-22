import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const API_URL = process.env.YOL_AGENT_API_URL || "https://api.openai.com/v1/chat/completions";
const API_KEY = process.env.YOL_AGENT_API_KEY || process.env.OPENAI_API_KEY;
const MODEL = process.env.YOL_AGENT_MODEL;
const OUTPUT = path.resolve(process.env.YOL_AGENT_OUTPUT_DIR || "agent-output");
const TASK = process.argv.slice(2).join(" ").trim();
const roles = [
  { name: "assessment-design", system: "Design adult assessment tasks, observable behaviors, accessibility, and missing-data handling. Never diagnose or invent clinical cutoffs." },
  { name: "gameplay-engineer", system: "Inspect the existing YOL architecture and propose minimal playable room changes. Do not invent APIs." },
  { name: "test-automation", system: "Identify deterministic tests, edge cases, cleanup, and existing test commands. Never weaken tests." },
  { name: "safety-review", system: "Review clinical overclaiming, accessibility, privacy, session isolation, and safety. Flag critical blockers." }
];

function run(command, args) {
  const r = spawnSync(command, args, { encoding: "utf8", timeout: 20 * 60 * 1000 });
  if (r.status !== 0) throw new Error(command + " " + args.join(" ") + " failed:\n" + r.stdout + "\n" + r.stderr);
  return r.stdout.trim();
}
async function ask(messages) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { authorization: "Bearer " + API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, temperature: 0.1, messages })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Model API " + response.status + ": " + (body.error?.message || "request failed"));
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty model response");
  return content;
}
function json(text) {
  return JSON.parse(text.trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, ""));
}
function allowedPatch(patch) {
  if (typeof patch !== "string" || !patch.trim()) throw new Error("No implementation patch returned");
  const paths = [...patch.matchAll(/^\+\+\+\s+b\/(.+)$/gm)].map(x => x[1]);
  if (!paths.length) throw new Error("Patch has no changed paths");
  const allow = /^(game\/src\/rooms\/Room0[1-4]\.js|game\/src\/rooms\/agent-generated\/[A-Za-z0-9._-]+\.js|tests\/yol-agent-generated\/[A-Za-z0-9._-]+\.test\.js)$/;
  for (const p of paths) if (!allow.test(p) || p.includes("..")) throw new Error("Protected path rejected: " + p);
  return paths;
}
async function main() {
  if (!API_KEY) throw new Error("Missing YOL_AGENT_API_KEY. Add it as a secret; never commit it.");
  if (!MODEL) throw new Error("Missing YOL_AGENT_MODEL for your API account.");
  if (!TASK) throw new Error('Usage: node scripts/yol-agents/orchestrator.js "Describe the task"');
  if (run("git", ["status", "--short"])) throw new Error("Start with a clean working tree.");
  const [instructions, pkg] = await Promise.all([readFile("AGENTS.md", "utf8"), readFile("package.json", "utf8")]);
  const context = "PROJECT RULES:\n" + instructions + "\nPACKAGE SCRIPTS:\n" + pkg + "\nTASK:\n" + TASK + "\nScope: rooms 1-4 only. Do not edit shared navigation, session manager, authentication, production services, secrets, or workflows.";
  await mkdir(OUTPUT, { recursive: true });
  const reviews = await Promise.all(roles.map(async role => {
    const raw = await ask([{ role: "system", content: role.system + " Return JSON with role, summary, findings array, risks array, suggested_tests array. No code patch." }, { role: "user", content: context }]);
    return { role: role.name, ...json(raw) };
  }));
  await writeFile(path.join(OUTPUT, "specialist-reviews.json"), JSON.stringify(reviews, null, 2));
  const rawPatch = await ask([
    { role: "system", content: "Return only JSON with summary and patch. patch must be a valid unified git diff beginning with diff --git. Only modify game/src/rooms/Room01.js through Room04.js, game/src/rooms/agent-generated/*.js, or tests/yol-agent-generated/*.test.js. Inspect supplied context; do not invent APIs. If unsafe or insufficient context, return empty patch." },
    { role: "user", content: context + "\nSPECIALIST REVIEWS:\n" + JSON.stringify(reviews) }
  ]);
  const implementation = json(rawPatch);
  const changedPaths = allowedPatch(implementation.patch);
  const safety = json(await ask([
    { role: "system", content: 'Return only JSON: {"approved":boolean,"findings":array}. Reject diagnostic claims, distressing exposure, privacy leaks, unsafe interactions, or protected paths.' },
    { role: "user", content: "TASK:\n" + TASK + "\nPATCH:\n" + implementation.patch }
  ]));
  await writeFile(path.join(OUTPUT, "safety-review.json"), JSON.stringify(safety, null, 2));
  if (!safety.approved) throw new Error("Safety review rejected patch; inspect agent-output/safety-review.json");
  const patchFile = path.join(OUTPUT, "implementation.patch");
  await writeFile(patchFile, implementation.patch);
  run("git", ["apply", "--check", patchFile]);
  run("git", ["apply", patchFile]);
  const commands = ["test:golden-key", "test:adult-assessment", "test:api", "build"];
  const results = [];
  for (const name of commands) {
    const r = spawnSync("npm", ["run", name], { encoding: "utf8", timeout: 20 * 60 * 1000 });
    results.push({ command: "npm run " + name, passed: r.status === 0, exitCode: r.status, stdout: r.stdout, stderr: r.stderr });
    if (r.status !== 0) break;
  }
  const report = { task: TASK, summary: implementation.summary, changedPaths, safetyApproved: safety.approved, validation: results.map(({ command, passed, exitCode }) => ({ command, passed, exitCode })), note: "No push, PR, merge, deployment, or publication is performed." };
  await writeFile(path.join(OUTPUT, "validation-results.json"), JSON.stringify(results, null, 2));
  await writeFile(path.join(OUTPUT, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (results.some(x => !x.passed)) process.exitCode = 1;
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
