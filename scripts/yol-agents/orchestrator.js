import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const API_URL = process.env.YOL_AGENT_API_URL || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const API_KEY = process.env.YOL_AGENT_API_KEY || process.env.OPENAI_API_KEY;
const MODEL = process.env.YOL_AGENT_MODEL;
const MODE = process.env.YOL_AGENT_MODE || "review";
const TASK = process.env.YOL_AGENT_TASK || process.argv.slice(2).join(" ").trim();
const OUTPUT = path.resolve(process.env.YOL_AGENT_OUTPUT_DIR || "agent-output");
const ROOM_FILES = ["game/src/rooms/Room01.js", "game/src/rooms/Room02.js", "game/src/rooms/Room03.js", "game/src/rooms/Room04.js"];
const roles = [
  { name: "assessment-design", system: "Review adult assessment task design, observable behaviors, accessibility, and missing-data handling. Never diagnose or invent clinical cutoffs." },
  { name: "gameplay-engineer", system: "Review the supplied existing YOL room code and propose minimal playable improvements. Do not invent APIs." },
  { name: "test-automation", system: "Identify deterministic tests, edge cases, cleanup, and test coverage. Never weaken tests." },
  { name: "safety-review", system: "Review clinical overclaiming, accessibility, privacy, session isolation, and safety. Flag critical blockers." }
];

async function ask(messages) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { authorization: "Bearer " + API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, temperature: 0.1, messages }),
    signal: AbortSignal.timeout(60000)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Model API " + response.status + ": " + (body.error?.message || "request failed"));
  const content = body.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("Empty model response");
  return content;
}

function parseJson(value) {
  const cleaned = value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 20 * 60 * 1000 });
  if (result.status !== 0) throw new Error(command + " " + args.join(" ") + " failed: " + (result.stderr || result.stdout || "unknown error"));
  return result.stdout.trim();
}

function allowedPatch(patch) {
  if (typeof patch !== "string" || !patch.trim() || !patch.startsWith("diff --git ")) throw new Error("No valid unified git patch returned");
  const paths = [...patch.matchAll(/^\+\+\+\s+b\/(.+)$/gm)].map(match => match[1]);
  if (!paths.length) throw new Error("Patch has no changed paths");
  const allow = /^(game\/src\/rooms\/Room0[1-4]\.js|game\/src\/rooms\/agent-generated\/[A-Za-z0-9._-]+\.js|tests\/yol-agent-generated\/[A-Za-z0-9._-]+\.test\.js)$/;
  for (const file of paths) {
    if (!allow.test(file) || file.includes("..")) throw new Error("Protected path rejected: " + file);
  }
  return paths;
}

async function main() {
  if (!API_KEY) throw new Error("Missing YOL_AGENT_API_KEY GitHub secret.");
  if (!MODEL) throw new Error("Missing YOL_AGENT_MODEL repository variable.");
  if (!/^gemini-[a-z0-9.-]+$/i.test(MODEL)) throw new Error("YOL_AGENT_MODEL must be a Gemini model ID, for example gemini-3.8-flash.");
  if (!TASK) throw new Error("A task is required.");
  if (!["review", "implement"].includes(MODE)) throw new Error("YOL_AGENT_MODE must be review or implement.");
  if (run("git", ["status", "--short"])) throw new Error("Start with a clean working tree.");

  const roomSources = await Promise.all(ROOM_FILES.map(async file => {
    try { return { file, source: await readFile(file, "utf8") }; }
    catch { throw new Error("Required room source is missing: " + file); }
  }));
  const packageJson = await readFile("package.json", "utf8");
  const context = [
    "PROJECT: YOL interactive behavioral game platform for professional psychological-assessment support.",
    "IMPORTANT: produce research-informed observations, not diagnoses or clinical cutoffs. All output requires qualified human review.",
    "PACKAGE SCRIPTS:\n" + packageJson,
    "ROOM SOURCE FILES:\n" + roomSources.map(item => "\n--- " + item.file + " ---\n" + item.source).join("\n"),
    "TASK:\n" + TASK,
    "SCOPE: rooms 1-4 only. Do not edit shared navigation, session manager, authentication, server, production services, secrets, workflows, or package configuration."
  ].join("\n\n");

  await mkdir(OUTPUT, { recursive: true });
  const reviews = await Promise.all(roles.map(async role => {
    const raw = await ask([
      { role: "system", content: role.system + " Return valid JSON only with keys role, summary, findings (array), risks (array), suggested_tests (array). No code patch." },
      { role: "user", content: context }
    ]);
    const result = parseJson(raw);
    return { role: role.name, ...result };
  }));
  await writeFile(path.join(OUTPUT, "specialist-reviews.json"), JSON.stringify(reviews, null, 2));

  const report = { task: TASK, mode: MODE, specialists: reviews.map(item => item.role), reviews, note: "AI-generated review support only; not a diagnosis or clinical decision." };
  if (MODE === "implement") {
    const rawPatch = await ask([
      { role: "system", content: "Return valid JSON only with summary and patch. patch must be a unified git diff beginning with diff --git. Only modify game/src/rooms/Room01.js through Room04.js, game/src/rooms/agent-generated/*.js, or tests/yol-agent-generated/*.test.js. If context is insufficient or unsafe, return an empty patch." },
      { role: "user", content: context + "\nSPECIALIST REVIEWS:\n" + JSON.stringify(reviews) }
    ]);
    const implementation = parseJson(rawPatch);
    const changedPaths = allowedPatch(implementation.patch);
    const safety = parseJson(await ask([
      { role: "system", content: 'Return valid JSON only: {"approved":boolean,"findings":array}. Reject diagnostic claims, distressing exposure, privacy leaks, unsafe interactions, or protected paths.' },
      { role: "user", content: "TASK:\n" + TASK + "\nPATCH:\n" + implementation.patch }
    ]));
    await writeFile(path.join(OUTPUT, "safety-review.json"), JSON.stringify(safety, null, 2));
    if (!safety.approved) throw new Error("Safety review rejected the proposed patch.");
    const patchFile = path.join(OUTPUT, "implementation.patch");
    await writeFile(patchFile, implementation.patch);
    run("git", ["apply", "--check", patchFile]);
    run("git", ["apply", patchFile]);
    const validation = [];
    for (const name of ["test:golden-key", "test:adult-assessment", "test:api", "build"]) {
      const result = spawnSync("npm", ["run", name], { encoding: "utf8", timeout: 20 * 60 * 1000 });
      validation.push({ command: "npm run " + name, passed: result.status === 0, exitCode: result.status });
      if (result.status !== 0) break;
    }
    report.summary = implementation.summary;
    report.changedPaths = changedPaths;
    report.safetyApproved = safety.approved;
    report.validation = validation;
    if (validation.some(item => !item.passed)) process.exitCode = 1;
  }
  await writeFile(path.join(OUTPUT, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ mode: MODE, task: TASK, specialists: reviews.map(item => item.role), implementationGenerated: MODE === "implement" }, null, 2));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
