import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import worker from "../workers/yol-api/src/index.js";
import { getDatabase } from "../workers/yol-api/src/db.js";

const suffix = randomUUID().replaceAll("-", "").slice(0, 10).toLowerCase();
const admin = "worker-admin-" + suffix;
const clinician = "worker-clinician-" + suffix;
const clinician2 = "worker-clinician2-" + suffix;
const rollbackClinician = clinician + "-rollback";
const patient = "WK-" + suffix.toUpperCase();
const session = "worker-delete-" + suffix;
const rollbackPatient = "WKR-" + suffix.toUpperCase();
const patientDeleteTarget = "WKD-" + suffix.toUpperCase();
const patientDeleteSession = "worker-patient-delete-" + suffix;
const bootstrapToken = randomUUID();
const authorToken = randomUUID();
const connectionString = "postgresql://" + encodeURIComponent(process.env.PGUSER || "yol") + ":" +
  encodeURIComponent(process.env.PGPASSWORD || "yol-ci-password") + "@" +
  (process.env.PGHOST || "127.0.0.1") + ":" + (process.env.PGPORT || 5432) + "/" +
  encodeURIComponent(process.env.PGDATABASE || "yol_test");
const env = {
  HYPERDRIVE: { connectionString }, ADMIN_TOKEN: bootstrapToken, AUTHOR_TOKEN: authorToken,
  CORS_ORIGIN: "https://yol.test",
  API_LIMITER: { limit: async () => ({ success: true }) },
  LOGIN_LIMITER: { limit: async () => ({ success: true }) }
};
const pool = new Pool({ connectionString });
const trigger = "ci_fail_worker_delete_" + suffix;
const fn = trigger + "_fn";
async function call(path, { method = "GET", token, bootstrapToken, body } = {}) {
  const headers = new Headers({ Origin: "https://yol.test" });
  if (token) headers.set("Authorization", "Bearer " + token);
  if (bootstrapToken) headers.set("X-Bootstrap-Token", bootstrapToken);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  return worker.fetch(new Request("https://yol.test" + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  }), env);
}
let adminToken = "";
let clinicianToken = "";
let clinician2Token = "";
let triggerCreated = false;
try {
  let response = await call("/api/clinicians", { method: "POST", bootstrapToken,
    body: { username: admin, password: "YOL-worker-admin-password!" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/auth/login", { method: "POST",
    body: { username: admin, password: "YOL-worker-admin-password!" } });
  assert.equal(response.status, 200);
  adminToken = (await response.json()).token;

  response = await call("/api/clinicians", { method: "POST", token: adminToken,
    body: { username: clinician, password: "YOL-worker-clinician-password!", role: "clinician" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/auth/login", { method: "POST",
    body: { username: clinician, password: "YOL-worker-clinician-password!" } });
  assert.equal(response.status, 200);
  clinicianToken = (await response.json()).token;

  response = await call("/api/clinicians", { method: "POST", token: adminToken,
    body: { username: clinician2, password: "YOL-worker-clinician2-password!", role: "clinician" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/auth/login", { method: "POST",
    body: { username: clinician2, password: "YOL-worker-clinician2-password!" } });
  assert.equal(response.status, 200);
  clinician2Token = (await response.json()).token;

  response = await call("/api/patients", { method: "POST", token: adminToken,
    body: { code: patient, name: "Worker deletion integration test" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/sessions", { method: "POST", token: authorToken,
    body: { completed: true, report: { sessionId: session, playerCode: patient,
      events: [{ eventIndex: 0, type: "ROOM_COMPLETED" }], completedRooms: ["ROOM_01"], eventCount: 1 } } });
  assert.equal(response.status, 201, await response.text());

  // Neither clinician may read an unassigned patient's record or session by guessing identifiers.
  response = await call("/api/patients", { token: clinicianToken });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).patients.some(item => item.code === patient), false);
  response = await call("/api/sessions/" + session, { token: clinicianToken });
  assert.equal(response.status, 404);
  response = await call("/api/patients", { token: clinician2Token });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).patients.some(item => item.code === patient), false);
  response = await call("/api/sessions/" + session, { token: clinician2Token });
  assert.equal(response.status, 404);

  response = await call("/api/sessions/" + session, { method: "OPTIONS" });
  assert.equal(response.status, 204);
  assert.match(response.headers.get("Access-Control-Allow-Methods") || "", /DELETE/);

  response = await call("/api/sessions/" + session, { method: "DELETE", token: clinicianToken,
    body: { reason: "privacy request" } });
  assert.equal(response.status, 403);
  response = await call("/api/sessions/" + session, { method: "DELETE", token: adminToken, body: {} });
  assert.equal(response.status, 400);

  response = await call("/api/patients", { method: "POST", token: adminToken,
    body: { code: patientDeleteTarget, name: "Worker patient deletion rollback test" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/sessions", { method: "POST", token: authorToken,
    body: { completed: true, report: { sessionId: patientDeleteSession, playerCode: patientDeleteTarget, events: [] } } });
  assert.equal(response.status, 201, await response.text());
  await pool.query("INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3)",
    [patientDeleteTarget, clinician, admin]);

  await pool.query(`CREATE FUNCTION ${fn}() RETURNS trigger LANGUAGE plpgsql AS $yol$
    BEGIN IF NEW.action IN ('SESSION_DELETED', 'PATIENT_DATA_DELETED', 'PATIENT_CREATED', 'CLINICIAN_CREATED', 'LOGIN_SUCCESS', 'LOGOUT', 'CLINICIAN_DEACTIVATED', 'PATIENT_ASSIGNED', 'PATIENT_UNASSIGNED') THEN RAISE EXCEPTION 'intentional CI audit failure'; END IF;
    RETURN NEW; END $yolimport assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import worker from "../workers/yol-api/src/index.js";
import { getDatabase } from "../workers/yol-api/src/db.js";

const suffix = randomUUID().replaceAll("-", "").slice(0, 10).toLowerCase();
const admin = "worker-admin-" + suffix;
const clinician = "worker-clinician-" + suffix;
const clinician2 = "worker-clinician2-" + suffix;
const rollbackClinician = clinician + "-rollback";
const patient = "WK-" + suffix.toUpperCase();
const session = "worker-delete-" + suffix;
const rollbackPatient = "WKR-" + suffix.toUpperCase();
const patientDeleteTarget = "WKD-" + suffix.toUpperCase();
const patientDeleteSession = "worker-patient-delete-" + suffix;
const bootstrapToken = randomUUID();
const authorToken = randomUUID();
const connectionString = "postgresql://" + encodeURIComponent(process.env.PGUSER || "yol") + ":" +
  encodeURIComponent(process.env.PGPASSWORD || "yol-ci-password") + "@" +
  (process.env.PGHOST || "127.0.0.1") + ":" + (process.env.PGPORT || 5432) + "/" +
  encodeURIComponent(process.env.PGDATABASE || "yol_test");
const env = {
  HYPERDRIVE: { connectionString }, ADMIN_TOKEN: bootstrapToken, AUTHOR_TOKEN: authorToken,
  CORS_ORIGIN: "https://yol.test",
  API_LIMITER: { limit: async () => ({ success: true }) },
  LOGIN_LIMITER: { limit: async () => ({ success: true }) }
};
const pool = new Pool({ connectionString });
const trigger = "ci_fail_worker_delete_" + suffix;
const fn = trigger + "_fn";
async function call(path, { method = "GET", token, bootstrapToken, body } = {}) {
  const headers = new Headers({ Origin: "https://yol.test" });
  if (token) headers.set("Authorization", "Bearer " + token);
  if (bootstrapToken) headers.set("X-Bootstrap-Token", bootstrapToken);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  return worker.fetch(new Request("https://yol.test" + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  }), env);
}
let adminToken = "";
let clinicianToken = "";
let clinician2Token = "";
let triggerCreated = false;
try {
  let response = await call("/api/clinicians", { method: "POST", bootstrapToken,
    body: { username: admin, password: "YOL-worker-admin-password!" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/auth/login", { method: "POST",
    body: { username: admin, password: "YOL-worker-admin-password!" } });
  assert.equal(response.status, 200);
  adminToken = (await response.json()).token;

  response = await call("/api/clinicians", { method: "POST", token: adminToken,
    body: { username: clinician, password: "YOL-worker-clinician-password!", role: "clinician" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/auth/login", { method: "POST",
    body: { username: clinician, password: "YOL-worker-clinician-password!" } });
  assert.equal(response.status, 200);
  clinicianToken = (await response.json()).token;

  response = await call("/api/clinicians", { method: "POST", token: adminToken,
    body: { username: clinician2, password: "YOL-worker-clinician2-password!", role: "clinician" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/auth/login", { method: "POST",
    body: { username: clinician2, password: "YOL-worker-clinician2-password!" } });
  assert.equal(response.status, 200);
  clinician2Token = (await response.json()).token;

  response = await call("/api/patients", { method: "POST", token: adminToken,
    body: { code: patient, name: "Worker deletion integration test" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/sessions", { method: "POST", token: authorToken,
    body: { completed: true, report: { sessionId: session, playerCode: patient,
      events: [{ eventIndex: 0, type: "ROOM_COMPLETED" }], completedRooms: ["ROOM_01"], eventCount: 1 } } });
  assert.equal(response.status, 201, await response.text());

  // Neither clinician may read an unassigned patient's record or session by guessing identifiers.
  response = await call("/api/patients", { token: clinicianToken });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).patients.some(item => item.code === patient), false);
  response = await call("/api/sessions/" + session, { token: clinicianToken });
  assert.equal(response.status, 404);
  response = await call("/api/patients", { token: clinician2Token });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).patients.some(item => item.code === patient), false);
  response = await call("/api/sessions/" + session, { token: clinician2Token });
  assert.equal(response.status, 404);

  response = await call("/api/sessions/" + session, { method: "OPTIONS" });
  assert.equal(response.status, 204);
  assert.match(response.headers.get("Access-Control-Allow-Methods") || "", /DELETE/);

  response = await call("/api/sessions/" + session, { method: "DELETE", token: clinicianToken,
    body: { reason: "privacy request" } });
  assert.equal(response.status, 403);
  response = await call("/api/sessions/" + session, { method: "DELETE", token: adminToken, body: {} });
  assert.equal(response.status, 400);

  response = await call("/api/patients", { method: "POST", token: adminToken,
    body: { code: patientDeleteTarget, name: "Worker patient deletion rollback test" } });
  assert.equal(response.status, 201, await response.text());
  response = await call("/api/sessions", { method: "POST", token: authorToken,
    body: { completed: true, report: { sessionId: patientDeleteSession, playerCode: patientDeleteTarget, events: [] } } });
  assert.equal(response.status, 201, await response.text());
  await pool.query("INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3)",
    [patientDeleteTarget, clinician, admin]);

  await pool.query(`CREATE FUNCTION ${fn}() RETURNS trigger LANGUAGE plpgsql AS $yol$
    BEGIN IF NEW.action IN ('SESSION_DELETED', 'PATIENT_DATA_DELETED', 'PATIENT_CREATED', 'CLINICIAN_CREATED', 'LOGIN_SUCCESS', 'LOGOUT', 'CLINICIAN_DEACTIVATED', 'PATIENT_ASSIGNED', 'PATIENT_UNASSIGNED') THEN RAISE EXCEPTION 'intentional CI audit failure'; END IF;
    );
  await pool.query(`CREATE TRIGGER ${trigger} BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION ${fn}()`);
  triggerCreated = true;
  response = await call("/api/patients", { method: "POST", token: adminToken,
    body: { code: rollbackPatient, name: "Worker audit rollback integration test" } });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT code FROM patients WHERE code=$1", [rollbackPatient])).rowCount, 0);
  assert.equal((await pool.query("SELECT id FROM audit_log WHERE target=$1 AND action='PATIENT_CREATED'", [rollbackPatient])).rowCount, 0);

  response = await call("/api/sessions/" + session, { method: "DELETE", token: adminToken,
    body: { reason: "CI rollback verification" } });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT id FROM assessment_sessions WHERE id=$1", [session])).rowCount, 1);
  assert.equal((await pool.query("SELECT id FROM audit_log WHERE target=$1 AND action IN ('SESSION_DELETE_REQUESTED','SESSION_DELETED')", [session])).rowCount, 0);

  response = await call("/api/patients/" + patientDeleteTarget, { method: "DELETE", token: clinicianToken,
    body: { reason: "Clinician cannot delete" } });
  assert.equal(response.status, 403);
  response = await call("/api/patients/" + patientDeleteTarget, { method: "DELETE", token: adminToken, body: {} });
  assert.equal(response.status, 400);
  response = await call("/api/patients/" + patientDeleteTarget, { method: "DELETE", token: adminToken,
    body: { reason: "CI patient deletion rollback" } });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT code FROM patients WHERE code=$1", [patientDeleteTarget])).rowCount, 1);
  assert.equal((await pool.query("SELECT id FROM assessment_sessions WHERE id=$1", [patientDeleteSession])).rowCount, 1);
  assert.equal((await pool.query("SELECT patient_code FROM patient_assignments WHERE patient_code=$1", [patientDeleteTarget])).rowCount, 1);
  assert.equal((await pool.query("SELECT id FROM audit_log WHERE target=$1 AND action IN ('PATIENT_DATA_DELETE_REQUESTED','PATIENT_DATA_DELETED')", [patientDeleteTarget])).rowCount, 0);

  response = await call("/api/clinicians", { method: "POST", token: adminToken,
    body: { username: rollbackClinician, password: "YOL-worker-rollback-password!", role: "clinician" } });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT username FROM clinicians WHERE username=$1", [rollbackClinician])).rowCount, 0);

  response = await call("/api/auth/login", { method: "POST",
    body: { username: admin, password: "YOL-worker-admin-password!" } });
  assert.equal(response.status, 500);
  response = await call("/api/auth/me", { token: adminToken });
  assert.equal(response.status, 200);

  response = await call("/api/auth/logout", { method: "POST", token: clinicianToken });
  assert.equal(response.status, 500);
  response = await call("/api/auth/me", { token: clinicianToken });
  assert.equal(response.status, 200);

  response = await call("/api/clinicians/" + encodeURIComponent(clinician), { method: "PATCH", token: adminToken, body: {} });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT username FROM clinicians WHERE username=$1 AND active=true", [clinician])).rowCount, 1);
  assert.equal((await pool.query("SELECT token_hash FROM auth_sessions WHERE username=$1", [clinician])).rowCount, 1);

  response = await call("/api/patients/" + patient + "/assignment", { method: "PATCH", token: adminToken,
    body: { username: clinician, assigned: true } });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT patient_code FROM patient_assignments WHERE patient_code=$1 AND clinician_username=$2", [patient, clinician])).rowCount, 0);
  await pool.query("INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3)", [patient, clinician, admin]);
  response = await call("/api/patients/" + patient + "/assignment", { method: "PATCH", token: adminToken,
    body: { username: clinician, assigned: false } });
  assert.equal(response.status, 500);
  assert.equal((await pool.query("SELECT patient_code FROM patient_assignments WHERE patient_code=$1 AND clinician_username=$2", [patient, clinician])).rowCount, 1);
  await pool.query(`DROP TRIGGER ${trigger} ON audit_log`);
  await pool.query(`DROP FUNCTION ${fn}()`);
  triggerCreated = false;

  response = await call("/api/patients/" + patientDeleteTarget, { method: "DELETE", token: adminToken,
    body: { reason: "Approved CI patient deletion" } });
  assert.equal(response.status, 200, await response.text());
  assert.equal((await pool.query("SELECT code FROM patients WHERE code=$1", [patientDeleteTarget])).rowCount, 0);
  assert.equal((await pool.query("SELECT id FROM assessment_sessions WHERE id=$1", [patientDeleteSession])).rowCount, 0);
  assert.equal((await pool.query("SELECT patient_code FROM patient_assignments WHERE patient_code=$1", [patientDeleteTarget])).rowCount, 0);
  const patientDeleteAudit = await pool.query(
    "SELECT action, details FROM audit_log WHERE target=$1 AND action IN ('PATIENT_DATA_DELETE_REQUESTED','PATIENT_DATA_DELETED')",
    [patientDeleteTarget]);
  assert.equal(patientDeleteAudit.rowCount, 2);
  assert.equal(patientDeleteAudit.rows.some(row => row.details?.reason === "Approved CI patient deletion"), true);
  response = await call("/api/sessions", { method: "POST", token: authorToken,
    body: { completed: true, report: { sessionId: patientDeleteSession + "-retry", playerCode: patientDeleteTarget, events: [] } } });
  assert.equal(response.status, 404, "Deleted patient codes must not accept new session uploads");

  // Grant the first clinician access; the second clinician must remain isolated.
  response = await call("/api/patients/" + patient + "/assignment", { method: "PATCH", token: adminToken,
    body: { username: clinician, assigned: true } });
  assert.equal(response.status, 200);
  response = await call("/api/patients", { token: clinicianToken });
  assert.equal((await response.json()).patients.some(item => item.code === patient), true);
  response = await call("/api/sessions/" + session, { token: clinicianToken });
  assert.equal(response.status, 200);
  response = await call("/api/sessions/" + session, { token: clinician2Token });
  assert.equal(response.status, 404);

  response = await call("/api/sessions/" + session, { method: "DELETE", token: adminToken,
    body: { reason: "Approved CI cleanup request" } });
  assert.equal(response.status, 200, await response.text());
  response = await call("/api/sessions/" + session, { token: adminToken });
  assert.equal(response.status, 404);
  response = await call("/api/audit?limit=100", { token: adminToken });
  assert.equal(response.status, 200);
  const entries = (await response.json()).entries.filter(item => item.target === session);
  assert.equal(entries.some(item => item.action === "SESSION_DELETE_REQUESTED"), true);
  assert.equal(entries.some(item => item.action === "SESSION_DELETED"), true);
  assert.equal(entries.some(item => item.details?.reason === "Approved CI cleanup request"), true);
  console.log("Worker DELETE runtime and transaction rollback tests passed");
} finally {
  if (triggerCreated) {
    await pool.query(`DROP TRIGGER IF EXISTS ${trigger} ON audit_log`).catch(() => {});
    await pool.query(`DROP FUNCTION IF EXISTS ${fn}()`).catch(() => {});
  }
  await pool.query("DELETE FROM audit_log WHERE actor = ANY($1::text[]) OR target = ANY($2::text[])", [[admin, clinician, clinician2, rollbackClinician], [session, patientDeleteTarget]]).catch(() => {});
  await pool.query("DELETE FROM assessment_sessions WHERE id = ANY($1::text[])", [[session, patientDeleteSession]]).catch(() => {});
  await pool.query("DELETE FROM patients WHERE code = ANY($1::text[])", [[patient, rollbackPatient, patientDeleteTarget]]).catch(() => {});
  await pool.query("DELETE FROM auth_sessions WHERE username = ANY($1::text[])", [[admin, clinician, clinician2]]).catch(() => {});
  await pool.query("DELETE FROM clinicians WHERE username = ANY($1::text[])", [[admin, clinician, clinician2]]).catch(() => {});
  await pool.end();
  await getDatabase(env).end();
}
