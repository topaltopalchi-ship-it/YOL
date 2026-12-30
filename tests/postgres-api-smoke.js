import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

const suffix = randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
const adminUsername = "pgapi-admin-" + suffix.toLowerCase();
const clinicianUsername = "pgapi-clinician-" + suffix.toLowerCase();
const secondClinicianUsername = "pgapi-clinician-b-" + suffix.toLowerCase();
const patientCode = "PG-" + suffix;
const secondPatientCode = "PG-B-" + suffix;
const deletionPatientCode = "PG-D-" + suffix;
const sessionId = "pg-api-session-" + suffix;
const secondSessionId = "pg-api-session-b-" + suffix;
const deletionSessionId = "pg-api-session-d-" + suffix;
const bootstrapToken = "pg-api-bootstrap-" + randomUUID();
const authorToken = "pg-api-author-" + randomUUID();
const pgHost = process.env.PGHOST || "127.0.0.1";
const pgPort = Number(process.env.PGPORT || 5432);
const pgUser = process.env.PGUSER || "yol";
const pgPassword = process.env.PGPASSWORD || "yol-ci-password";
const pgDatabase = process.env.PGDATABASE || "yol_test";
const databaseUrl = "postgresql://" + encodeURIComponent(pgUser) + ":" + encodeURIComponent(pgPassword) +
  "@" + pgHost + ":" + pgPort + "/" + encodeURIComponent(pgDatabase);

async function freePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => listener.once("error", reject).listen(0, "127.0.0.1", resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  return port;
}

const port = await freePort();
const base = "http://127.0.0.1:" + port;
const env = {
  ...process.env,
  NODE_ENV: "test",
  STORAGE_DRIVER: "postgres",
  DATABASE_URL: databaseUrl,
  AUTHOR_TOKEN: authorToken,
  ADMIN_TOKEN: bootstrapToken,
  CORS_ORIGIN: "http://test.local",
  PORT: String(port)
};
let child;

async function startServer() {
  child = spawn(process.execPath, ["server/index.js"], {
    cwd: process.cwd(), env, stdio: ["ignore", "pipe", "pipe"]
  });
  let output = "";
  child.stdout.on("data", chunk => { output += chunk.toString(); });
  child.stderr.on("data", chunk => { output += chunk.toString(); });
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (child.exitCode !== null) throw new Error("PostgreSQL API exited during startup: " + output);
    try {
      const response = await fetch(base + "/api/health");
      if (response.ok) {
        const body = await response.json();
        assert.equal(body.storage, "postgres");
        return;
      }
    } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error("PostgreSQL API did not become ready: " + output);
}

async function stopServer() {
  if (!child || child.exitCode !== null) return;
  await new Promise(resolve => {
    child.once("exit", resolve);
    child.kill("SIGTERM");
    setTimeout(resolve, 3000).unref();
  });
}

async function request(path, options = {}) {
  return fetch(base + path, {
    ...options,
    headers: { ...(options.headers || {}) }
  });
}

let adminAuthorization = "";
let clinicianAuthorization = "";
let secondClinicianAuthorization = "";

try {
  await startServer();

  const bootstrap = await request("/api/clinicians", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Bootstrap-Token": bootstrapToken },
    body: JSON.stringify({ username: adminUsername, password: "YOL-postgres-api-admin-password!" })
  });
  assert.equal(bootstrap.status, 201);
  assert.equal((await bootstrap.json()).clinician.role, "admin");

  const adminLogin = await request("/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: adminUsername, password: "YOL-postgres-api-admin-password!" })
  });
  assert.equal(adminLogin.status, 200);
  adminAuthorization = "Bearer " + (await adminLogin.json()).token;

  const createClinician = await request("/api/clinicians", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: clinicianUsername, password: "YOL-postgres-api-clinician-password!", role: "clinician" })
  });
  assert.equal(createClinician.status, 201);

  const clinicianLogin = await request("/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: clinicianUsername, password: "YOL-postgres-api-clinician-password!" })
  });
  assert.equal(clinicianLogin.status, 200);
  clinicianAuthorization = "Bearer " + (await clinicianLogin.json()).token;

  const createSecondClinician = await request("/api/clinicians", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: secondClinicianUsername, password: "YOL-postgres-api-clinician-b-password!", role: "clinician" })
  });
  assert.equal(createSecondClinician.status, 201);
  const secondClinicianLogin = await request("/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: secondClinicianUsername, password: "YOL-postgres-api-clinician-b-password!" })
  });
  assert.equal(secondClinicianLogin.status, 200);
  secondClinicianAuthorization = "Bearer " + (await secondClinicianLogin.json()).token;

  const patient = await request("/api/patients", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ code: patientCode, name: "PostgreSQL API patient" })
  });
  assert.equal(patient.status, 201);
  assert.deepEqual((await patient.json()).patient.assignedClinicians, []);

  const secondPatient = await request("/api/patients", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ code: secondPatientCode, name: "PostgreSQL API patient B" })
  });
  assert.equal(secondPatient.status, 201);
  assert.deepEqual((await secondPatient.json()).patient.assignedClinicians, []);


  const report = {
    sessionId, playerCode: patientCode, events: [{ eventIndex: 0, type: "ROOM_COMPLETED", roomId: "ROOM_01" }],
    completedRooms: ["ROOM_01"], eventCount: 1
  };
  const ingest = await request("/api/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + authorToken, "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true, report })
  });
  assert.equal(ingest.status, 201);

  const secondReport = {
    sessionId: secondSessionId, playerCode: secondPatientCode,
    events: [{ eventIndex: 0, type: "ROOM_COMPLETED", roomId: "ROOM_02" }],
    completedRooms: ["ROOM_02"], eventCount: 1
  };
  const secondIngest = await request("/api/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + authorToken, "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true, report: secondReport })
  });
  assert.equal(secondIngest.status, 201);

  const malformedSession = await request("/api/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + authorToken, "Content-Type": "application/json" },
    body: "{"
  });
  assert.equal(malformedSession.status, 400);

  const malformedPatient = await request("/api/patients", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: "{"
  });
  assert.equal(malformedPatient.status, 400);

  const hiddenPatient = await request("/api/patients", { headers: { Authorization: clinicianAuthorization } });
  assert.equal((await hiddenPatient.json()).patients.some(item => item.code === patientCode), false);
  const hiddenSession = await request("/api/sessions", { headers: { Authorization: clinicianAuthorization } });
  assert.equal((await hiddenSession.json()).sessions.some(item => item.id === sessionId), false);

  const assignment = await request("/api/patients/" + patientCode + "/assignment", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: clinicianUsername, assigned: true })
  });
  assert.equal(assignment.status, 200);
  assert.deepEqual((await assignment.json()).patient.assignedClinicians, [clinicianUsername]);

  const secondAssignment = await request("/api/patients/" + secondPatientCode + "/assignment", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: secondClinicianUsername, assigned: true })
  });
  assert.equal(secondAssignment.status, 200);
  assert.deepEqual((await secondAssignment.json()).patient.assignedClinicians, [secondClinicianUsername]);

  const visiblePatient = await request("/api/patients", { headers: { Authorization: clinicianAuthorization } });
  assert.equal((await visiblePatient.json()).patients.some(item => item.code === patientCode), true);
  const visibleSessions = await request("/api/sessions", { headers: { Authorization: clinicianAuthorization } });
  assert.equal((await visibleSessions.json()).sessions.some(item => item.id === sessionId), true);
  const visibleReport = await request("/api/sessions/" + sessionId, { headers: { Authorization: clinicianAuthorization } });
  assert.equal(visibleReport.status, 200);

  const clinicianAHiddenPatientB = await request("/api/patients", { headers: { Authorization: clinicianAuthorization } });
  assert.equal((await clinicianAHiddenPatientB.json()).patients.some(item => item.code === secondPatientCode), false);
  const clinicianAHiddenSessionB = await request("/api/sessions", { headers: { Authorization: clinicianAuthorization } });
  assert.equal((await clinicianAHiddenSessionB.json()).sessions.some(item => item.id === secondSessionId), false);
  const clinicianADirectReportB = await request("/api/sessions/" + secondSessionId, { headers: { Authorization: clinicianAuthorization } });
  assert.equal(clinicianADirectReportB.status, 404);
  const clinicianBOwnReport = await request("/api/sessions/" + secondSessionId, { headers: { Authorization: secondClinicianAuthorization } });
  assert.equal(clinicianBOwnReport.status, 200);

  const incompleteRetry = await request("/api/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + authorToken, "Content-Type": "application/json" },
    body: JSON.stringify({ completed: false, report: { ...report, events: [] } })
  });
  assert.equal(incompleteRetry.status, 200);
  assert.equal((await incompleteRetry.json()).preservedCompleted, true);

  const authorCannotRead = await request("/api/sessions", { headers: { Authorization: "Bearer " + authorToken } });
  assert.equal(authorCannotRead.status, 401);
  const clinicianCannotAudit = await request("/api/audit", { headers: { Authorization: clinicianAuthorization } });
  assert.equal(clinicianCannotAudit.status, 403);

  await stopServer();
  await startServer();

  const persistedAuth = await request("/api/auth/me", { headers: { Authorization: clinicianAuthorization } });
  assert.equal(persistedAuth.status, 200);
  const persistedReport = await request("/api/sessions/" + sessionId, { headers: { Authorization: clinicianAuthorization } });
  assert.equal(persistedReport.status, 200);

  const unassignment = await request("/api/patients/" + patientCode + "/assignment", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: clinicianUsername, assigned: false })
  });
  assert.equal(unassignment.status, 200);
  const deniedReport = await request("/api/sessions/" + sessionId, { headers: { Authorization: clinicianAuthorization } });
  assert.equal(deniedReport.status, 404);

  const deletePatientCreate = await request("/api/patients", {
    method: "POST",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ code: deletionPatientCode, name: "Patient-wide deletion integration test" })
  });
  assert.equal(deletePatientCreate.status, 201);
  const deletePatientSession = await request("/api/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + authorToken, "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true, report: { sessionId: deletionSessionId, playerCode: deletionPatientCode, events: [] } })
  });
  assert.equal(deletePatientSession.status, 201);
  const deletePatientAssign = await request("/api/patients/" + deletionPatientCode + "/assignment", {
    method: "PATCH",
    headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ username: clinicianUsername, assigned: true })
  });
  assert.equal(deletePatientAssign.status, 200);
  const clinicianDeleteDenied = await request("/api/patients/" + deletionPatientCode, {
    method: "DELETE", headers: { Authorization: clinicianAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "Clinician denied" })
  });
  assert.equal(clinicianDeleteDenied.status, 403);
  const shortReasonDenied = await request("/api/patients/" + deletionPatientCode, {
    method: "DELETE", headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "short" })
  });
  assert.equal(shortReasonDenied.status, 400);
  const deletePatientResponse = await request("/api/patients/" + deletionPatientCode, {
    method: "DELETE", headers: { Authorization: adminAuthorization, "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "Approved integration test deletion" })
  });
  const deletePatientBody = await deletePatientResponse.json();
  assert.equal(deletePatientResponse.status, 200, JSON.stringify(deletePatientBody));
  assert.equal(deletePatientBody.deletedSessions, 1);
  const patientGone = await request("/api/patients?search=" + deletionPatientCode, { headers: { Authorization: adminAuthorization } });
  assert.equal((await patientGone.json()).patients.some(item => item.code === deletionPatientCode), false);
  const sessionGone = await request("/api/sessions/" + deletionSessionId, { headers: { Authorization: adminAuthorization } });
  assert.equal(sessionGone.status, 404);
  const uploadAfterDeletion = await request("/api/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + authorToken, "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true, report: {
      sessionId: deletionSessionId + "-retry", playerCode: deletionPatientCode, events: []
    } })
  });
  assert.equal(uploadAfterDeletion.status, 404, "Deleted patient codes must not accept new session uploads");
  const deactivation = await request("/api/clinicians/" + clinicianUsername, {
    method: "PATCH", headers: { Authorization: adminAuthorization }
  });
  assert.equal(deactivation.status, 200);
  const revoked = await request("/api/auth/me", { headers: { Authorization: clinicianAuthorization } });
  assert.equal(revoked.status, 401);

  const audit = await request("/api/audit?limit=100", { headers: { Authorization: adminAuthorization } });
  assert.equal(audit.status, 200);
  const auditEntries = (await audit.json()).entries;
  assert.equal(auditEntries.some(item => item.action === "SESSION_REPORT_VIEWED"), true);
  assert.equal(auditEntries.some(item => item.action === "PATIENT_DATA_DELETE_REQUESTED" && item.target === deletionPatientCode && item.details?.reason === "Approved integration test deletion"), true);
  assert.equal(auditEntries.some(item => item.action === "PATIENT_DATA_DELETED" && item.target === deletionPatientCode), true);
  assert.equal(auditEntries.some(item =>
    item.action === "SESSION_REPORT_ACCESS_DENIED" &&
    item.actor === clinicianUsername &&
    item.target === secondSessionId &&
    item.details?.reason === "patient_assignment_missing"
  ), true, "Expected denied-report audit entry; observed: " + JSON.stringify(auditEntries.map(item => ({
    action: item.action, actor: item.actor, target: item.target, details: item.details
  }))));

  console.log("PostgreSQL API end-to-end test passed");
} finally {
  await stopServer();
  const pool = new Pool({ host: pgHost, port: pgPort, user: pgUser, password: pgPassword, database: pgDatabase });
  try {
    await pool.query("DELETE FROM audit_log WHERE actor = ANY($1::text[]) OR target = ANY($1::text[])", [[adminUsername, clinicianUsername, secondClinicianUsername, "bootstrap"]]);
    await pool.query("DELETE FROM assessment_sessions WHERE id = ANY($1::text[])", [[sessionId, secondSessionId, deletionSessionId]]);
    await pool.query("DELETE FROM patients WHERE code = ANY($1::text[])", [[patientCode, secondPatientCode, deletionPatientCode]]);
    await pool.query("DELETE FROM auth_sessions WHERE username = ANY($1::text[])", [[adminUsername, clinicianUsername, secondClinicianUsername]]);
    await pool.query("DELETE FROM clinicians WHERE username = ANY($1::text[])", [[adminUsername, clinicianUsername, secondClinicianUsername]]);
  } finally {
    await pool.end();
  }
}
