import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SpecialistReport } from "../game/src/psychology/SpecialistReport.js";

const port = 8899;
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "psychgame-api-"));
const dataDir = path.join(tempDir, "data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "sessions.json"), "[]", "utf8");

const child = spawn(process.execPath, ["server/index.js"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(port),
    DATA_DIR: dataDir,
    AUTHOR_TOKEN: "test-token",
    ADMIN_TOKEN: "admin-token",
    CORS_ORIGIN: "http://test.local"
  },
  stdio: ["ignore", "pipe", "pipe"]
});

const productionGuardScript = path.join(tempDir, "production-guard-smoke.mjs");
fs.writeFileSync(productionGuardScript, `import ${JSON.stringify(path.resolve(process.cwd(), "server/index.js"))};\n`, "utf8");

async function assertProductionGuard(envPatch, expectedMessage) {
  const probe = spawn(process.execPath, [productionGuardScript], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: "0",
      DATA_DIR: path.join(tempDir, "guard-data"),
      ...envPatch
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let stderr = "";
  probe.stderr.on("data", chunk => { stderr += chunk.toString(); });
  const code = await new Promise(resolve => probe.on("exit", resolve));
  assert.notEqual(code, 0);
  assert.match(stderr, new RegExp(expectedMessage));
}

const base = `http://127.0.0.1:${port}`;
let adminAuthorization = "Bearer admin-token";

async function waitForServer() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const response = await fetch(base + "/api/health");
      if (response.ok) return;
    } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error("API server did not start");
}

async function request(url, options = {}) {
  return fetch(base + url, options);
}

try {
  await assertProductionGuard({ AUTHOR_TOKEN: "", CORS_ORIGIN: "http://test.local" }, "AUTHOR_TOKEN must be configured in production");
  await assertProductionGuard({ AUTHOR_TOKEN: "A".repeat(40), ADMIN_TOKEN: "", CORS_ORIGIN: "http://test.local" }, "ADMIN_TOKEN must be configured in production");
  await assertProductionGuard({ AUTHOR_TOKEN: "short-token", ADMIN_TOKEN: "B".repeat(40), CORS_ORIGIN: "http://test.local" }, "AUTHOR_TOKEN must be at least 32 characters in production");
  await assertProductionGuard({ AUTHOR_TOKEN: "A".repeat(40), ADMIN_TOKEN: "A".repeat(40), CORS_ORIGIN: "http://test.local" }, "AUTHOR_TOKEN and ADMIN_TOKEN must be different in production");
  await assertProductionGuard({ AUTHOR_TOKEN: "A".repeat(40), ADMIN_TOKEN: "B".repeat(40), CORS_ORIGIN: "*" }, "CORS_ORIGIN must be an exact origin in production");

  const qualityReport = SpecialistReport.build({
    sessionId: "quality-smoke",
    playerCode: "PLAYER-QUALITY",
    events: [
      { eventIndex: 0, type: "ROOM_ENTER", roomId: "ROOM_01", elapsedMs: 100 },
      { eventIndex: 1, type: "RED_BUTTON_PRESS", roomId: "ROOM_01", elapsedMs: 1200 }
    ],
    analysis: { exploration: "LOW", riskTaking: "MODERATE", persistence: "LOW", strategyChange: "NOT_OBSERVED", decisionLatency: "NOT_OBSERVED", helpSeeking: "NOT_OBSERVED", roomBehavior: {} }
  });
  assert.equal(qualityReport.dataQuality.hasDecisionLatency, false);
  assert.equal(qualityReport.dataQuality.observedRooms.length, 1);

  await waitForServer();
  const dataDirectoryMode = fs.statSync(dataDir).mode & 0o777;
  assert.equal(dataDirectoryMode, 0o700, "data directory must not be accessible to group or other users");
  for (const privateFile of ["sessions.json", "patients.json"]) {
    const mode = fs.statSync(path.join(dataDir, privateFile)).mode & 0o777;
    assert.equal(mode, 0o600, `${privateFile} must be owner-readable/writable only`);
  }

  const authPrivateFiles = ["clinicians.json", "auth-sessions.json", "audit-log.json"];
  for (const privateFile of authPrivateFiles) {
    const mode = fs.statSync(path.join(dataDir, privateFile)).mode & 0o777;
    assert.equal(mode, 0o600, `${privateFile} must be owner-readable/writable only`);
  }

  const health = await request("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, storage: "json" });

  const healthCors = health.headers.get("access-control-allow-origin");
  assert.equal(healthCors, "http://test.local");
  assert.equal(health.headers.get("cache-control"), "no-store");

  assert.equal(health.headers.get("x-content-type-options"), "nosniff");

  const bootstrap = await request("/api/clinicians", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Bootstrap-Token": "admin-token"
    },
    body: JSON.stringify({ username: "yol-admin", password: "YOL-admin-password-2026!" })
  });
  assert.equal(bootstrap.status, 201);
  assert.equal((await bootstrap.json()).clinician.role, "admin");
  const persistedAdmin = JSON.parse(fs.readFileSync(path.join(dataDir, "clinicians.json"), "utf8"))[0];
  assert.ok(persistedAdmin.passwordHash);
  assert.ok(persistedAdmin.salt);
  assert.equal("password" in persistedAdmin, false);
  for (const privateFile of authPrivateFiles) assert.equal(fs.statSync(path.join(dataDir, privateFile)).mode & 0o777, 0o600);

  const bootstrapReuse = await request("/api/clinicians", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Bootstrap-Token": "admin-token" },
    body: JSON.stringify({ username: "second-bootstrap", password: "YOL-second-admin-password!" })
  });
  assert.equal(bootstrapReuse.status, 403);

  const adminLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "yol-admin", password: "YOL-admin-password-2026!" })
  });
  assert.equal(adminLogin.status, 200);
  const adminSession = await adminLogin.json();
  assert.ok(adminSession.token);
  assert.equal(adminSession.user.role, "admin");
  const persistedSessions = JSON.parse(fs.readFileSync(path.join(dataDir, "auth-sessions.json"), "utf8"));
  assert.equal(persistedSessions.length, 1);
  assert.ok(persistedSessions[0].tokenHash);
  assert.equal(JSON.stringify(persistedSessions).includes(adminSession.token), false);
  for (const privateFile of authPrivateFiles) assert.equal(fs.statSync(path.join(dataDir, privateFile)).mode & 0o777, 0o600);
  adminAuthorization = "Bearer " + adminSession.token;

  const me = await request("/api/auth/me", { headers: { Authorization: adminAuthorization } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.username, "yol-admin");

  const createdClinician = await request("/api/clinicians", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: "reviewer-one", password: "YOL-reviewer-password-2026!", role: "clinician" })
  });
  assert.equal(createdClinician.status, 201);
  assert.equal((await createdClinician.json()).clinician.role, "clinician");

  const clinicianLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "reviewer-one", password: "YOL-reviewer-password-2026!" })
  });
  assert.equal(clinicianLogin.status, 200);
  const clinicianSession = await clinicianLogin.json();
  const clinicianAuthorization = "Bearer " + clinicianSession.token;

  const createdSecondClinician = await request("/api/clinicians", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: "reviewer-two", password: "YOL-reviewer-two-password-2026!", role: "clinician" })
  });
  assert.equal(createdSecondClinician.status, 201);
  const secondClinicianLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "reviewer-two", password: "YOL-reviewer-two-password-2026!" })
  });
  assert.equal(secondClinicianLogin.status, 200);
  const secondClinicianSession = await secondClinicianLogin.json();
  const secondClinicianAuthorization = "Bearer " + secondClinicianSession.token;

  const clinicianCannotManageAccounts = await request("/api/clinicians", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal(clinicianCannotManageAccounts.status, 403);
  const clinicianCannotReadAudit = await request("/api/audit", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal(clinicianCannotReadAudit.status, 403);

  const adminCanListAccounts = await request("/api/clinicians", { headers: { Authorization: adminAuthorization } });
  assert.equal(adminCanListAccounts.status, 200);
  assert.equal((await adminCanListAccounts.json()).clinicians.length, 3);


  const unauthorized = await request("/api/sessions");
  assert.equal(unauthorized.status, 401);
  const adminTokenCannotReadSessionData = await request("/api/sessions", {
    headers: { Authorization: "Bearer admin-token" }
  });
  assert.equal(adminTokenCannotReadSessionData.status, 401);
  const adminTokenCannotReadPatients = await request("/api/patients", {
    headers: { Authorization: "Bearer admin-token" }
  });
  assert.equal(adminTokenCannotReadPatients.status, 401);

  const preflight = await request("/api/sessions", {
    method: "OPTIONS",
    headers: {
      Origin: "http://test.local",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type, authorization"
    }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "http://test.local");
  assert.match(preflight.headers.get("access-control-allow-methods") || "", /POST/);
  assert.match(preflight.headers.get("access-control-allow-headers") || "", /Authorization/);

  const rejectedOrigin = await request("/api/health", {
    headers: { Origin: "https://attacker.invalid" }
  });
  assert.equal(rejectedOrigin.status, 403);

  const rejectedPrefixRoute = await request("/api/patients-extra", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(rejectedPrefixRoute.status, 404);

  const oversizedPatient = await request("/api/patients", {
    method: "POST",
    headers: {
      Authorization: adminAuthorization,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name: "x".repeat(12_000) })
  });
  assert.equal(oversizedPatient.status, 413);

  const report = SpecialistReport.build({
    sessionId: "smoke-session",
    playerCode: "PLAYER-SMOKE",
    sessionStart: new Date().toISOString(),
    events: [
      { eventIndex: 0, type: "ROOM_ENTER", roomId: "ROOM_01", elapsedMs: 100 },
      { eventIndex: 1, type: "RED_BUTTON_PRESS", roomId: "ROOM_01", elapsedMs: 1200 }
    ],
    analysis: {
      exploration: "LOW",
      riskTaking: "MODERATE",
      persistence: "LOW",
      strategyChange: "NOT_OBSERVED",
      decisionLatency: "NOT_OBSERVED",
      helpSeeking: "NOT_OBSERVED",
      roomBehavior: {}
    }
  });
  assert.equal(report.sessionId, "smoke-session");
  assert.equal(report.playerCode, "PLAYER-SMOKE");
  assert.equal(report.events.length, 2);
  assert.ok(Array.isArray(report.completedRooms));

  const invalid = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ report: { sessionId: "bad" } })
  });
  assert.equal(invalid.status, 400);

  const created = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ completed: true, report })
  });
  assert.equal(created.status, 201);

  const patientCreated = await request("/api/patients", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Assigned test patient", code: "PLAYER-SMOKE" })
  });
  assert.equal(patientCreated.status, 201);
  assert.deepEqual((await patientCreated.json()).patient.assignedClinicians, []);
  const jsonPatientDeleteBlocked = await request("/api/patients/PLAYER-SMOKE", {
    method: "DELETE",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "JSON adapter safety check" })
  });
  assert.equal(jsonPatientDeleteBlocked.status, 503,
    "Patient-wide deletion must fail closed without transactional PostgreSQL storage");
  const patientAfterBlockedDelete = await request("/api/patients", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal((await patientAfterBlockedDelete.json()).patients.some(item => item.code === "PLAYER-SMOKE"), true);

  const clinicianPatientsBeforeAssignment = await request("/api/patients", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal(clinicianPatientsBeforeAssignment.status, 200);
  assert.equal((await clinicianPatientsBeforeAssignment.json()).patients.some(item => item.code === "PLAYER-SMOKE"), false);

  const clinicianSessionsBeforeAssignment = await request("/api/sessions", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal((await clinicianSessionsBeforeAssignment.json()).sessions.some(item => item.id === "smoke-session"), false);

  const secondClinicianPatientsBeforeAssignment = await request("/api/patients", {
    headers: { Authorization: secondClinicianAuthorization }
  });
  assert.equal(secondClinicianPatientsBeforeAssignment.status, 200);
  assert.equal((await secondClinicianPatientsBeforeAssignment.json()).patients.some(item => item.code === "PLAYER-SMOKE"), false);
  const guessedSessionBeforeAssignment = await request("/api/sessions/smoke-session", {
    headers: { Authorization: secondClinicianAuthorization }
  });
  assert.equal(guessedSessionBeforeAssignment.status, 404);

  const assignment = await request("/api/patients/PLAYER-SMOKE/assignment", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: "reviewer-one", assigned: true })
  });
  assert.equal(assignment.status, 200);
  assert.deepEqual((await assignment.json()).patient.assignedClinicians, ["reviewer-one"]);

  const secondClinicianPatientsAfterAssignment = await request("/api/patients", {
    headers: { Authorization: secondClinicianAuthorization }
  });
  assert.equal((await secondClinicianPatientsAfterAssignment.json()).patients.some(item => item.code === "PLAYER-SMOKE"), false);
  const guessedSessionAfterAssignment = await request("/api/sessions/smoke-session", {
    headers: { Authorization: secondClinicianAuthorization }
  });
  assert.equal(guessedSessionAfterAssignment.status, 404);

  const clinicianPatientsAfterAssignment = await request("/api/patients", {
    headers: { Authorization: clinicianAuthorization }
  });
  const clinicianPatientRows = (await clinicianPatientsAfterAssignment.json()).patients;
  assert.equal(clinicianPatientRows.some(item => item.code === "PLAYER-SMOKE"), true);
  assert.equal("assignedClinicians" in clinicianPatientRows.find(item => item.code === "PLAYER-SMOKE"), false);

  const adminPatientsAfterAssignment = await request("/api/patients", {
    headers: { Authorization: adminAuthorization }
  });
  const adminPatientRow = (await adminPatientsAfterAssignment.json()).patients.find(item => item.code === "PLAYER-SMOKE");
  assert.deepEqual(adminPatientRow.assignedClinicians, ["reviewer-one"]);

  const clinicianSessionsAfterAssignment = await request("/api/sessions", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal((await clinicianSessionsAfterAssignment.json()).sessions.some(item => item.id === "smoke-session"), true);

  const clinicianReport = await request("/api/sessions/smoke-session", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal(clinicianReport.status, 200);

  const unassignment = await request("/api/patients/PLAYER-SMOKE/assignment", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: "reviewer-one", assigned: false })
  });
  assert.equal(unassignment.status, 200);
  const deniedAfterUnassignment = await request("/api/sessions/smoke-session", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal(deniedAfterUnassignment.status, 404);

  const fetched = await request("/api/sessions/smoke-session", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(fetched.status, 200);
  const stored = await fetched.json();
  assert.equal(stored.id, "smoke-session");
  assert.equal(stored.completed, true);

  const progressAfterCompletion = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ completed: false, report: { ...report, eventCount: 1 } })
  });
  assert.equal(progressAfterCompletion.status, 200);
  assert.equal((await progressAfterCompletion.json()).preservedCompleted, true);

  const listed = await request("/api/sessions", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(listed.status, 200);
  const listedSessions = await listed.json();
  assert.equal(Array.isArray(listedSessions.sessions), true);
  const listedSmoke = listedSessions.sessions.find((item) => item.id === "smoke-session");
  assert.ok(listedSmoke);
  assert.equal("events" in listedSmoke, false);
  assert.equal("analysis" in listedSmoke, false);

  const clinicianDeleteDenied = await request("/api/sessions/smoke-session", {
    method: "DELETE",
    headers: { Authorization: clinicianAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "privacy request" })
  });
  assert.equal(clinicianDeleteDenied.status, 403, "clinicians must not delete stored sessions");

  const missingDeleteReason = await request("/api/sessions/smoke-session", {
    method: "DELETE",
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(missingDeleteReason.status, 400, "session deletion must require a reason");

  const deletedSession = await request("/api/sessions/smoke-session", {
    method: "DELETE",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "Test record cleanup" })
  });
  assert.equal(deletedSession.status, 200);
  assert.deepEqual(await deletedSession.json(), { ok: true, id: "smoke-session", deleted: true });
  const deletedSessionLookup = await request("/api/sessions/smoke-session", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(deletedSessionLookup.status, 404);

  const seededSessions = Array.from({ length: 5000 }, (_, index) => ({
    id: "retention-" + index,
    playerCode: "PLAYER-RETENTION",
    receivedAt: new Date().toISOString(),
    completed: false,
    report: {
      sessionId: "retention-" + index,
      playerCode: "PLAYER-RETENTION",
      events: [],
      eventCount: 0
    }
  }));
  fs.writeFileSync(path.join(dataDir, "sessions.json"), JSON.stringify(seededSessions), "utf8");

  const retentionReport = {
    sessionId: "retention-new",
    playerCode: "PLAYER-RETENTION",
    events: [],
    eventCount: 0
  };
  const retentionCreated = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ completed: false, report: retentionReport })
  });
  assert.equal(retentionCreated.status, 201);

  const retentionList = await request("/api/sessions", {
    headers: { Authorization: adminAuthorization }
  });
  const retentionSessions = await retentionList.json();
  assert.equal(retentionSessions.sessions.length, 5000);
  assert.equal(retentionSessions.sessions.some((item) => item.id === "retention-0"), false);
  assert.equal(retentionSessions.sessions.some((item) => item.id === "retention-new"), true);

  const maxEventsReport = {
    sessionId: "max-events-session",
    playerCode: "PLAYER-LIMIT",
    events: Array.from({ length: 10000 }, (_, index) => ({
      eventIndex: index,
      type: "TEST_EVENT",
      elapsedMs: index
    })),
    eventCount: 10000
  };
  const maxEvents = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ completed: false, report: maxEventsReport })
  });
  assert.equal(maxEvents.status, 201);

  const tooManyEventsReport = {
    ...maxEventsReport,
    sessionId: "too-many-events-session",
    events: [...maxEventsReport.events, { eventIndex: 10000, type: "TEST_EVENT", elapsedMs: 10000 }],
    eventCount: 10001
  };
  const tooManyEvents = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ completed: false, report: tooManyEventsReport })
  });

  assert.equal(tooManyEvents.status, 400);

  const oversized = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      completed: false,
      report: {
        ...report,
        sessionId: "oversized-session",
        playerCode: "x".repeat(2_100_000)
      }
    })
  });
  assert.equal(oversized.status, 413);

  // Corrupt persisted files must fail closed instead of being treated as empty arrays.
  const sessionsFile = path.join(dataDir, "sessions.json");
  const corruptedSessions = "{not valid json";
  fs.writeFileSync(sessionsFile, corruptedSessions, "utf8");
  const corruptSessionList = await request("/api/sessions", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(corruptSessionList.status, 500);
  const corruptSessionWrite = await request("/api/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer test-token",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ completed: false, report: retentionReport })
  });
  assert.equal(corruptSessionWrite.status, 500);
  assert.equal(fs.readFileSync(sessionsFile, "utf8"), corruptedSessions);

  const patientsFile = path.join(dataDir, "patients.json");
  const corruptedPatients = "{not valid json";
  fs.writeFileSync(patientsFile, corruptedPatients, "utf8");
  const corruptPatientList = await request("/api/patients", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(corruptPatientList.status, 500);
  const corruptPatientWrite = await request("/api/patients", {
    method: "POST",
    headers: {
      Authorization: adminAuthorization,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name: "Test patient", code: "TEST-001" })
  });
  assert.equal(corruptPatientWrite.status, 500);
  assert.equal(fs.readFileSync(patientsFile, "utf8"), corruptedPatients);

  const deactivate = await request("/api/clinicians/reviewer-one", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(deactivate.status, 200);
  const revokedSession = await request("/api/auth/me", {
    headers: { Authorization: clinicianAuthorization }
  });
  assert.equal(revokedSession.status, 401);

  const audit = await request("/api/audit?limit=100", {
    headers: { Authorization: adminAuthorization }
  });
  assert.equal(audit.status, 200);
  const auditEntries = (await audit.json()).entries;
  assert.ok(auditEntries.some(item => item.action === "SESSION_REPORT_VIEWED" && item.actor === "yol-admin"));
  assert.ok(auditEntries.some(item => item.action === "CLINICIAN_DEACTIVATED" && item.target === "reviewer-one"));

  let rateLimited;
  for (let index = 0; index < 130; index += 1) {
    rateLimited = await request("/api/sessions", {
      headers: { Authorization: adminAuthorization }
    });
    if (rateLimited.status === 429) break;
  }
  assert.equal(rateLimited?.status, 429);




  console.log("PsychGame API smoke test passed");
} finally {
  child.kill("SIGTERM");
  try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (_) {}
}
