import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../workers/yol-api/src/index.js", import.meta.url), "utf8");
const storageSource = fs.readFileSync(new URL("../server/storage/postgres.js", import.meta.url), "utf8");
const exactRoutes = [
  ["GET", "/api/health"],
  ["POST", "/api/auth/login"],
  ["POST", "/api/auth/logout"],
  ["GET", "/api/auth/me"],
  ["POST", "/api/clinicians"],
  ["GET", "/api/clinicians"],
  ["GET", "/api/audit"],
  ["POST", "/api/session-upload-grants"],
  ["POST", "/api/sessions"],
  ["GET", "/api/sessions"],
  ["POST", "/api/patients"],
  ["GET", "/api/patients"]
];
for (const [method, route] of exactRoutes) {
  assert.ok(source.includes(`url.pathname === "${route}" && request.method === "${method}"`),
    `Missing ${method} ${route}`);
}
assert.ok(source.includes('url.pathname.startsWith("/api/clinicians/") && request.method === "PATCH"'),
  "Missing PATCH /api/clinicians/:username");
assert.ok(source.includes('url.pathname.startsWith("/api/sessions/") && request.method === "GET"'),
  "Missing GET /api/sessions/:id");
assert.ok(source.includes('url.pathname.startsWith("/api/sessions/") && request.method === "DELETE"'),
  "Missing DELETE /api/sessions/:id");
assert.ok(source.includes('const body = await readJson(request, 5000)'),
  "Session deletion reason must be read from a bounded JSON request body");
assert.ok(source.includes('body.reason'), "Session deletion reason must come from the request body");
assert.ok(source.includes('await withTransaction(env, async client =>'), "Worker session deletion and audit must be transactional");
assert.ok(source.includes('SELECT id, player_code FROM assessment_sessions WHERE id = $1 FOR UPDATE'), "Worker deletion must lock the target session");
assert.ok(source.includes('Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS'), "Worker CORS must permit DELETE");
assert.ok(source.includes('"Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS"'),
  "Worker CORS must allow DELETE requests");
assert.ok(source.includes('SESSION_DELETE_REQUESTED') && source.includes('SESSION_DELETED'),
  "Session deletion must be audited before and after deletion");
assert.ok(source.includes('url.pathname.startsWith("/api/patients/") && url.pathname.endsWith("/assignment") && request.method === "PATCH"'),
  "Missing PATCH /api/patients/:code/assignment");
assert.ok(source.includes('url.pathname.startsWith("/api/patients/") && request.method === "DELETE"'),
  "Missing DELETE /api/patients/:code");
assert.ok(source.includes("PATIENT_DATA_DELETE_REQUESTED") && source.includes("PATIENT_DATA_DELETED"),
  "Patient-wide deletion must be audited before and after deletion");
assert.ok(source.includes("hashtextextended($1, 0)") && source.includes("FOR KEY SHARE"),
  "Worker session ingestion and patient deletion must share a per-patient transaction lock");
assert.ok(storageSource.includes("hashtextextended($1, 0)") && storageSource.includes("FOR KEY SHARE"),
  "Node session ingestion and patient deletion must share a per-patient transaction lock");
assert.ok(storageSource.includes("deletePatientDataWithAudit"),
  "Node PostgreSQL storage must expose transactional patient-wide deletion");
assert.ok(source.includes('url.pathname === "/api/session-upload-grants" && request.method === "POST"'),
  "Missing POST /api/session-upload-grants");
assert.ok(source.includes("auth.authenticate(request)") && source.includes("patient_assignments"),
  "Upload grant issuance must authenticate and verify patient assignment");
assert.ok(source.includes("randomBytes(32)") && source.includes('createHash("sha256")'),
  "Upload grants must use high-entropy tokens and persist only a SHA-256 hash");
assert.ok(source.includes('actor.role !== "clinician"'),
  "Upload grant issuance must not permit unscoped administrator issuance");
assert.ok(source.includes("SESSION_UPLOAD_GRANT_ISSUED"),
  "Upload grant issuance must be audited");
assert.ok(source.includes("env.AUTHOR_TOKEN"), "Session ingestion must require AUTHOR_TOKEN");
assert.ok(source.includes("auth.authenticate(request)"), "Protected routes must authenticate");
assert.ok(source.includes("patient_assignments"), "Patient assignment isolation must be enforced");
assert.ok(!source.includes("OFFSET 5000"), "Session ingestion must not silently purge older assessment records");
assert.ok(!source.includes("OFFSET 10000"), "API operations must not silently prune audit history");
assert.ok(!storageSource.includes("OFFSET 10000"), "PostgreSQL storage must not silently prune audit history");
console.log("Worker route contract verified: 16 route handlers");
