import { spawnSync } from "node:child_process";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const API_URL = process.env.YOL_AGENT_API_URL || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const API_KEY = process.env.YOL_AGENT_API_KEY;
const MODEL = process.env.YOL_AGENT_MODEL;
const MODE = process.env.YOL_AGENT_MODE || "review";
const TASK = process.env.YOL_AGENT_TASK || process.argv.slice(2).join(" ").trim();
const OUTPUT = path.resolve(process.env.YOL_AGENT_OUTPUT_DIR || "agent-output");
const ROOM_FILES = Array.from({ length: 20 }, (_, index) =>
  "game/src/rooms/Room" + String(index + 1).padStart(2, "0") + ".js"
);
const roles = [
  { name: "clinical-assessment", system: "Review adult cognitive and psychological assessment design, observable behaviors, construct definitions, confounds, missing-data handling, and limits of inference. Never diagnose or invent clinical cutoffs." },
  { name: "psychometrics", system: "Review measurement validity, reliability, scoring logic, practice effects, repeated-measures comparability, bias, and whether each observable measure supports its proposed interpretation. Do not claim validation without evidence." },
  { name: "game-design", system: "Review all 20 room experiences as games: clarity, engagement, task instructions, difficulty, feedback, accessibility, fatigue, distress, and unintended game-skill confounds. Suggest feasible alternatives grounded in supplied code." },
  { name: "software-architecture", system: "Review the supplied room implementations and their shared architecture for coupling, lifecycle cleanup, event tracking, data consistency, performance, and maintainability. Do not invent APIs." },
  { name: "quality-engineering", system: "Review test coverage, deterministic behavior, edge cases, instrumentation, data integrity, and regression risks. Propose concrete tests; never weaken existing tests." },
  { name: "clinical-safety-privacy", system: "Review clinical overclaiming, psychological distress, accessibility, privacy, consent, data minimization, session isolation, security, and safety. Flag critical blockers and require qualified human oversight." }
];

let nextAllowedRequestAt = 0;
const MIN_REQUEST_INTERVAL_MS = Math.max(0, Number(process.env.YOL_AGENT_MIN_REQUEST_INTERVAL_MS || 65000));

async function waitForRequestSlot() {
  const waitMs = Math.max(0, nextAllowedRequestAt - Date.now());
  if (waitMs > 0) {
    console.warn("[YOL Agent] Applying provider pacing; waiting " + Math.ceil(waitMs / 1000) + " seconds before the next model request.");
    await new Promise(resolve => setTimeout(resolve, waitMs));
  }
  nextAllowedRequestAt = Date.now() + MIN_REQUEST_INTERVAL_MS;
}

async function ask(messages) {
  await waitForRequestSlot();
  let lastError;
  for (let attempt = 0; attempt < 5; attempt++) {
    let response;
    let body = {};
    try {
      response = await fetch(API_URL, {
        method: "POST",
        headers: { authorization: "Bearer " + API_KEY, "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL, messages }),
        signal: AbortSignal.timeout(90000)
      });
      body = await response.json().catch(() => ({}));
      if (!response.ok) {
        const providerError = body.error || body;
        const detail = providerError.message || "request failed";
        const providerDiagnostic = JSON.stringify(providerError).slice(0, 1200);
        const error = new Error(
          "Model API " + response.status + ": " + detail +
          (providerError.status ? " [provider status: " + providerError.status + "]" : "") +
          (!providerError.message && providerDiagnostic !== "{}" ? " [provider response: " + providerDiagnostic + "]" : "")
        );
        if (response.status === 429) {
          const quotaEvidence = (detail + " " + JSON.stringify(body)).slice(0, 12000);
          if (/GenerateRequestsPerDayPerProjectPerModel-FreeTier|generate_content_free_tier_requests|requests.?per.?day|requests_per_day|per day limit exceeded|daily request quota|daily quota|free.?tier.{0,80}quota|quota.{0,80}free.?tier|rpd/i.test(quotaEvidence)) {
            throw new Error("Gemini daily request quota appears exhausted; stop this run and wait for the quota reset. " + detail + " " + providerDiagnostic);
          }
        }
        if (![429, 500, 502, 503, 504].includes(response.status)) throw error;
        lastError = error;
      } else {
        const content = body.choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) throw new Error("Empty model response");
        return content;
      }
    } catch (error) {
      lastError = error;
      if (/daily request quota appears exhausted|Model API (400|401|403|404)\b/.test(error.message)) throw error;
    }
    if (attempt < 4) {
      const retryAfter = response?.headers?.get("retry-after");
      const retryAfterSeconds = retryAfter
        ? (/^\d+(?:\.\d+)?$/.test(retryAfter) ? Number(retryAfter) : Math.max(0, (Date.parse(retryAfter) - Date.now()) / 1000))
        : 0;
      const providerDelay = body.error?.details?.find?.(item => item.retryDelay)?.retryDelay;
      const providerMatch = typeof providerDelay === "string" ? providerDelay.match(/^(\d+(?:\.\d+)?)(s|ms)?$/i) : null;
      const providerMs = providerMatch ? Number(providerMatch[1]) * (providerMatch[2]?.toLowerCase() === "ms" ? 1 : 1000) : 0;
      const exponentialBackoffMs = response?.status === 429
        ? 60000 * (2 ** attempt)
        : 5000 * (2 ** attempt);
      const waitMs = Math.min(600000, Math.max(retryAfterSeconds * 1000, providerMs, exponentialBackoffMs));
      console.warn("[YOL Agent] Gemini request throttled or temporarily unavailable; retry " + (attempt + 1) + "/4 after " + Math.ceil(waitMs / 1000) + " seconds.");
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }
  throw lastError || new Error("Model API request failed after retries");
}
async function saveJson(name, value) {
  const target = path.join(OUTPUT, name);
  const temporary = target + ".tmp";
  await writeFile(temporary, JSON.stringify(value, null, 2));
  await rename(temporary, target);
}
async function loadCompletedReviews() {
  try {
    const state = JSON.parse(await readFile(path.join(OUTPUT, "run-state.json"), "utf8"));
    if (state.task !== TASK || state.mode !== MODE) {
      console.warn("[YOL Agent] Ignoring checkpoint from a different task or mode.");
      return [];
    }
    const saved = JSON.parse(await readFile(path.join(OUTPUT, "specialist-reviews.json"), "utf8"));
    return Array.isArray(saved) ? saved.filter(item => roles.some(role => role.name === item.role)) : [];
  } catch { return []; }
}
function parseJson(value) {
  const fence = String.fromCharCode(96).repeat(3);
  const cleaned = value.trim()
    .replace(new RegExp("^" + fence + "(?:json)?\\s*", "i"), "")
    .replace(new RegExp("\\s*" + fence + "$"), "");
  return JSON.parse(cleaned);
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 20 * 60 * 1000 });
  if (result.status !== 0) throw new Error(command + " " + args.join(" ") + " failed: " + (result.stderr || result.stdout || "unknown error"));
  return result.stdout.trim();
}

function validateApiUrl() {
  const url = new URL(API_URL);
  if (url.protocol !== "https:" ||
      url.hostname !== "generativelanguage.googleapis.com" ||
      url.pathname !== "/v1beta/openai/chat/completions" ||
      url.username || url.password || url.search || url.hash) {
    throw new Error("YOL_AGENT_API_URL must be the official Google Gemini OpenAI-compatible endpoint.");
  }
}

function allowedPatch(patch) {
  if (typeof patch !== "string" || !patch.trim() || !patch.startsWith("diff --git ")) throw new Error("No valid unified git patch returned");
  const paths = [...patch.matchAll(/^\+\+\+\s+b\/(.+)$/gm)].map(match => match[1]);
  if (!paths.length) throw new Error("Patch has no changed paths");
  const allow = /^(game\/src\/rooms\/Room(?:0[1-9]|1[0-9]|20)\.js|game\/src\/rooms\/agent-generated\/[A-Za-z0-9._-]+\.js|tests\/yol-agent-generated\/[A-Za-z0-9._-]+\.test\.js)$/;
  for (const file of paths) {
    if (!allow.test(file) || file.includes("..")) throw new Error("Protected path rejected: " + file);
  }
  return paths;
}

async function main() {
  if (!API_KEY) throw new Error("Missing YOL_AGENT_API_KEY GitHub secret.");
  if (!MODEL) throw new Error("Missing YOL_AGENT_MODEL repository variable.");
  if (!/^gemini-[a-z0-9.-]+$/i.test(MODEL)) throw new Error("YOL_AGENT_MODEL must match a Gemini model ID available to this API key in Google AI Studio.");
  validateApiUrl();
  if (!TASK) throw new Error("A task is required.");
  if (!["review", "implement"].includes(MODE)) throw new Error("YOL_AGENT_MODE must be review or implement.");
  run("git", ["diff", "--quiet"]);
  run("git", ["diff", "--cached", "--quiet"]);

  const roomSources = await Promise.all(ROOM_FILES.map(async file => {
    try { return { file, source: await readFile(file, "utf8") }; }
    catch { throw new Error("Required room source is missing: " + file); }
  }));
  const packageJson = await readFile("package.json", "utf8");
  const context = [
    "PROJECT: YOL interactive game platform for adult cognitive and psychological assessment support, ages 18-65.",
    "IMPORTANT: produce research-informed observations, not diagnoses or clinical cutoffs. No room/game score is clinically valid unless independently validated. All output requires qualified human review.",
    "REVIEW SCOPE: inspect all 20 rooms, Room01 through Room20. Assess each room individually and then assess cross-room consistency.",
    "PACKAGE SCRIPTS:\n" + packageJson,
    "ROOM SOURCE FILES:\n" + roomSources.map(item => "\n--- " + item.file + " ---\n" + item.source).join("\n"),
    "TASK:\n" + TASK,
    "IMPLEMENTATION SCOPE: if and only if mode is implement, only room files Room01 through Room20, additive game/src/rooms/agent-generated/*.js modules, and tests/yol-agent-generated/*.test.js may be proposed. Never edit shared navigation, session manager, authentication, server, production services, secrets, workflows, or package configuration."
  ].join("\n\n");

  await mkdir(OUTPUT, { recursive: true });
  const reviews = await loadCompletedReviews();
  const completedRoles = new Set(reviews.map(item => item.role));
  let checkpointedManager = null;
  try {
    const previousState = JSON.parse(await readFile(path.join(OUTPUT, "run-state.json"), "utf8"));
    if (previousState.task === TASK && previousState.mode === MODE) {
      checkpointedManager = JSON.parse(await readFile(path.join(OUTPUT, "manager-report.json"), "utf8"));
    }
  } catch {
    // No compatible manager checkpoint exists; regenerate it after specialist reviews.
  }
  await saveJson("run-state.json", { status: "running", task: TASK, mode: MODE, completedSpecialists: [...completedRoles], pendingSpecialists: roles.map(role => role.name).filter(name => !completedRoles.has(name)), updatedAt: new Date().toISOString() });
  for (const role of roles) {
    if (completedRoles.has(role.name)) {
      console.log("[YOL Agent] Resuming: already completed specialist " + role.name);
      continue;
    }
    console.log("[YOL Agent] Starting specialist review: " + role.name);
    const raw = await ask([
      { role: "system", content: role.system + " Return valid JSON only with keys role, summary, findings (array), risks (array), room_assessments (array with room_id and observations), suggested_tests (array), recommendations (array). Cover every relevant room from Room01 to Room20; explicitly mark rooms with insufficient evidence. No code patch." },
      { role: "user", content: context }
    ]);
    const result = parseJson(raw);
    reviews.push({ role: role.name, ...result });
    await saveJson("specialist-reviews.json", reviews);
    completedRoles.add(role.name);
    await saveJson("run-state.json", { status: "running", task: TASK, mode: MODE, completedSpecialists: [...completedRoles], pendingSpecialists: roles.map(item => item.name).filter(name => !completedRoles.has(name)), updatedAt: new Date().toISOString() });
    console.log("[YOL Agent] Completed and checkpointed specialist review: " + role.name);
  }

  let manager = checkpointedManager;
  if (manager) {
    console.log("[YOL Agent] Resuming: compatible manager report already checkpointed.");
  } else {
    manager = parseJson(await ask([
      { role: "system", content: "You are the YOL coordinating director. Synthesize the six specialist reviews into an evidence-bounded report. Return valid JSON only with keys executive_summary, architecture_findings, room_by_room_assessment (exactly 20 entries, Room01 through Room20), scientific_limitations, safety_blockers, prioritized_roadmap, release_readiness. Distinguish observed code facts from hypotheses and recommendations. Do not diagnose or claim clinical validity." },
      { role: "user", content: "TASK:\n" + TASK + "\nSPECIALIST REPORTS:\n" + JSON.stringify(reviews) }
    ]));
  }
  const expectedRoomIds = ROOM_FILES.map(file => file.match(/Room(\d+)\.js$/)[1]);
  const actualRoomIds = Array.isArray(manager.room_by_room_assessment)
    ? manager.room_by_room_assessment.map(item => String(item.room_id || "").replace(/^Room/i, ""))
    : [];
  if (actualRoomIds.length !== 20 || actualRoomIds.some((id, index) => id !== expectedRoomIds[index])) {
    throw new Error("Manager report must contain exactly one ordered assessment for each of Room01 through Room20.");
  }
  await saveJson("manager-report.json", manager);

  const report = {
    task: TASK,
    mode: MODE,
    roomsReviewed: roomSources.length,
    specialists: reviews.map(item => item.role),
    manager,
    reviews,
    note: "AI-generated decision support only; not a diagnosis or evidence of clinical validity."
  };

  if (MODE === "implement") {
    const rawPatch = await ask([
      { role: "system", content: "Return valid JSON only with summary and patch. patch must be a unified git diff beginning with diff --git. Only modify game/src/rooms/Room01.js through Room20.js, game/src/rooms/agent-generated/*.js, or tests/yol-agent-generated/*.test.js. If context is insufficient or unsafe, return an empty patch." },
      { role: "user", content: context + "\nSPECIALIST REVIEWS:\n" + JSON.stringify(reviews) + "\nMANAGER REPORT:\n" + JSON.stringify(manager) }
    ]);
    const implementation = parseJson(rawPatch);
    const changedPaths = allowedPatch(implementation.patch);
    const safety = parseJson(await ask([
      { role: "system", content: '{"approved":boolean,"findings":array}. Reject diagnostic claims, distressing exposure, privacy leaks, unsafe interactions, or protected paths.' },
      { role: "user", content: "TASK:\n" + TASK + "\nPATCH:\n" + implementation.patch }
    ]));
    await writeFile(path.join(OUTPUT, "safety-review.json"), JSON.stringify(safety, null, 2));
    if (!safety.approved) throw new Error("Safety review rejected the proposed patch.");
    const patchFile = path.join(OUTPUT, "implementation.patch");
    await writeFile(patchFile, implementation.patch);
    run("git", ["apply", "--check", patchFile]);
    run("git", ["apply", patchFile]);
    const validation = [];
    for (const name of ["test:api", "test:yol-agent-runtime", "build"]) {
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
  await saveJson("report.json", report);
  await saveJson("run-state.json", { status: "completed", task: TASK, mode: MODE, completedSpecialists: reviews.map(item => item.role), pendingSpecialists: [], updatedAt: new Date().toISOString() });
  console.log(JSON.stringify({ mode: MODE, task: TASK, roomsReviewed: roomSources.length, specialists: reviews.map(item => item.role), implementationGenerated: MODE === "implement" }, null, 2));
}

main().catch(async error => {
  console.error(error.stack || error.message);
  try {
    await mkdir(OUTPUT, { recursive: true });
    await saveJson("failure.json", { status: "failed", message: error.message, failedAt: new Date().toISOString() });
    const saved = await loadCompletedReviews();
    const completed = saved.map(item => item.role);
    await saveJson("run-state.json", { status: "failed", task: TASK, mode: MODE, message: error.message, completedSpecialists: completed, pendingSpecialists: roles.map(role => role.name).filter(name => !completed.includes(name)), updatedAt: new Date().toISOString() });
  } catch (checkpointError) {
    console.error("[YOL Agent] Could not persist failure checkpoint: " + checkpointError.message);
  }
  process.exitCode = 1;
});
