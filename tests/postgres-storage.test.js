import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { Pool } from "pg";
import { PostgresStorage } from "../server/storage/postgres.js";

const pool = new Pool({
  host: process.env.PGHOST || "127.0.0.1",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "yol",
  password: process.env.PGPASSWORD || "yol-ci-password",
  database: process.env.PGDATABASE || "yol_test",
  max: 3,
  connectionTimeoutMillis: 5000
});
const storage = new PostgresStorage(pool);
const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
const admin = "test-admin-" + suffix;
const clinician = "test-clinician-" + suffix;
const patientCode = "PT-" + suffix.toUpperCase();
const sessionId = "session-" + suffix;
const rollbackSessionId = "rollback-session-" + suffix;
const failTrigger = "ci_fail_delete_audit_" + suffix;
const failFunction = failTrigger + "_fn";
let failTriggerCreated = false;
const tokenHash = createHash("sha256").update(randomUUID()).digest("hex");
const auditActor = "postgres-test-" + suffix;

try {
  assert.equal(await storage.ping(), true);

  const adminAccount = await storage.createAccount({
    username: admin, role: "admin", active: true,
    createdBy: "test", salt: "test-salt", passwordHash: "test-hash"
  });
  assert.equal(adminAccount.username, admin);
  assert.equal((await storage.getAccount(admin)).role, "admin");

  await storage.createAccount({
    username: clinician, role: "clinician", active: true,
    createdBy: admin, salt: "test-salt", passwordHash: "test-hash"
  });
  assert.equal((await storage.countAccounts()) >= 2, true);
  assert.equal((await storage.listAccounts()).some(item => item.username === clinician), true);

  await storage.createPatient({
    code: patientCode, name: "PostgreSQL integration test",
    assignedClinicians: [clinician], createdBy: admin
  });
  const patient = await storage.getPatient(patientCode);
  assert.deepEqual(patient.assignedClinicians, [clinician]);
  assert.equal((await storage.listPatients({ actor: { role: "clinician", username: clinician } })).some(item => item.code === patientCode), true);
  assert.equal((await storage.listPatients({ actor: { role: "clinician", username: admin } })).some(item => item.code === patientCode), false);

  const assigned = await storage.assignPatient({ code: patientCode, username: admin, assigned: true, actorUsername: admin });
  assert.deepEqual(assigned.assignedClinicians.sort(), [admin, clinician].sort());
  const unassigned = await storage.assignPatient({ code: patientCode, username: admin, assigned: false, actorUsername: admin });
  assert.deepEqual(unassigned.assignedClinicians, [clinician]);

  const report = { sessionId, playerCode: patientCode, events: [{ type: "ROOM_COMPLETED" }], completedRooms: ["ROOM_01"] };
  const saved = await storage.upsertSession({ id: sessionId, playerCode: patientCode, completed: true, report });
  assert.equal(saved.id, sessionId);
  const loaded = await storage.getSession(sessionId);
  assert.equal(loaded.report.sessionId, sessionId);
  assert.equal(loaded.completed, true);

  const preserved = await storage.upsertSession({
    id: sessionId, playerCode: patientCode, completed: false,
    report: { sessionId, playerCode: patientCode, events: [] }
  });
  assert.equal(preserved.preservedCompleted, true);
  assert.equal((await storage.listSessions({ actor: { role: "clinician", username: clinician } })).some(item => item.id === sessionId), true);
  assert.equal((await storage.listSessions({ actor: { role: "clinician", username: admin } })).some(item => item.id === sessionId), false);
  assert.equal(await storage.deleteSessionWithAudit(sessionId, {
  actor: "admin", requestIp: "127.0.0.1", reason: "Test cleanup requested"
}), true);
  assert.equal(await storage.getSession(sessionId), null);
  assert.equal(await storage.deleteSession(sessionId), false);
  const deletionAudit = await storage.listAudit(20);
  assert.equal(deletionAudit.some(item => item.action === "SESSION_DELETE_REQUESTED" && item.target === sessionId), true);
  assert.equal(deletionAudit.some(item => item.action === "SESSION_DELETED" && item.target === sessionId), true);

  await storage.upsertSession({
    id: rollbackSessionId, playerCode: patientCode, completed: true,
    report: { sessionId: rollbackSessionId, playerCode: patientCode, events: [] }
  });
  await pool.query(`CREATE FUNCTION ${failFunction}() RETURNS trigger LANGUAGE plpgsql AS $yoltest$
    BEGIN
      IF NEW.action = 'SESSION_DELETED' AND NEW.target = '${rollbackSessionId}' THEN
        RAISE EXCEPTION 'intentional CI audit failure';
      END IF;
      RETURN NEW;
    END $yoltestimport assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { Pool } from "pg";
import { PostgresStorage } from "../server/storage/postgres.js";

const pool = new Pool({
  host: process.env.PGHOST || "127.0.0.1",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "yol",
  password: process.env.PGPASSWORD || "yol-ci-password",
  database: process.env.PGDATABASE || "yol_test",
  max: 3,
  connectionTimeoutMillis: 5000
});
const storage = new PostgresStorage(pool);
const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
const admin = "test-admin-" + suffix;
const clinician = "test-clinician-" + suffix;
const patientCode = "PT-" + suffix.toUpperCase();
const sessionId = "session-" + suffix;
const rollbackSessionId = "rollback-session-" + suffix;
const failTrigger = "ci_fail_delete_audit_" + suffix;
const failFunction = failTrigger + "_fn";
let failTriggerCreated = false;
const tokenHash = createHash("sha256").update(randomUUID()).digest("hex");
const auditActor = "postgres-test-" + suffix;

try {
  assert.equal(await storage.ping(), true);

  const adminAccount = await storage.createAccount({
    username: admin, role: "admin", active: true,
    createdBy: "test", salt: "test-salt", passwordHash: "test-hash"
  });
  assert.equal(adminAccount.username, admin);
  assert.equal((await storage.getAccount(admin)).role, "admin");

  await storage.createAccount({
    username: clinician, role: "clinician", active: true,
    createdBy: admin, salt: "test-salt", passwordHash: "test-hash"
  });
  assert.equal((await storage.countAccounts()) >= 2, true);
  assert.equal((await storage.listAccounts()).some(item => item.username === clinician), true);

  await storage.createPatient({
    code: patientCode, name: "PostgreSQL integration test",
    assignedClinicians: [clinician], createdBy: admin
  });
  const patient = await storage.getPatient(patientCode);
  assert.deepEqual(patient.assignedClinicians, [clinician]);
  assert.equal((await storage.listPatients({ actor: { role: "clinician", username: clinician } })).some(item => item.code === patientCode), true);
  assert.equal((await storage.listPatients({ actor: { role: "clinician", username: admin } })).some(item => item.code === patientCode), false);

  const assigned = await storage.assignPatient({ code: patientCode, username: admin, assigned: true, actorUsername: admin });
  assert.deepEqual(assigned.assignedClinicians.sort(), [admin, clinician].sort());
  const unassigned = await storage.assignPatient({ code: patientCode, username: admin, assigned: false, actorUsername: admin });
  assert.deepEqual(unassigned.assignedClinicians, [clinician]);

  const report = { sessionId, playerCode: patientCode, events: [{ type: "ROOM_COMPLETED" }], completedRooms: ["ROOM_01"] };
  const saved = await storage.upsertSession({ id: sessionId, playerCode: patientCode, completed: true, report });
  assert.equal(saved.id, sessionId);
  const loaded = await storage.getSession(sessionId);
  assert.equal(loaded.report.sessionId, sessionId);
  assert.equal(loaded.completed, true);

  const preserved = await storage.upsertSession({
    id: sessionId, playerCode: patientCode, completed: false,
    report: { sessionId, playerCode: patientCode, events: [] }
  });
  assert.equal(preserved.preservedCompleted, true);
  assert.equal((await storage.listSessions({ actor: { role: "clinician", username: clinician } })).some(item => item.id === sessionId), true);
  assert.equal((await storage.listSessions({ actor: { role: "clinician", username: admin } })).some(item => item.id === sessionId), false);
  assert.equal(await storage.deleteSessionWithAudit(sessionId, {
  actor: "admin", requestIp: "127.0.0.1", reason: "Test cleanup requested"
}), true);
  assert.equal(await storage.getSession(sessionId), null);
  assert.equal(await storage.deleteSession(sessionId), false);
  const deletionAudit = await storage.listAudit(20);
  assert.equal(deletionAudit.some(item => item.action === "SESSION_DELETE_REQUESTED" && item.target === sessionId), true);
  assert.equal(deletionAudit.some(item => item.action === "SESSION_DELETED" && item.target === sessionId), true);

  await storage.upsertSession({
    id: rollbackSessionId, playerCode: patientCode, completed: true,
    report: { sessionId: rollbackSessionId, playerCode: patientCode, events: [] }
  });
);
  await pool.query(`CREATE TRIGGER ${failTrigger} BEFORE INSERT ON audit_log
    FOR EACH ROW EXECUTE FUNCTION ${failFunction}()`);
  failTriggerCreated = true;
  const failedDeletion = await storage.deleteSessionWithAudit(rollbackSessionId, {
    actor: "admin", requestIp: "127.0.0.1", reason: "Rollback test failure"
  }).then(() => null, error => error);
  assert.ok(failedDeletion, "Expected audit failure to reject the deletion transaction");
  assert.equal(await storage.getSession(rollbackSessionId) !== null, true,
    "Session must remain when the second audit insert fails");
  const rolledBackEvents = await pool.query(
    "SELECT action FROM audit_log WHERE target = $1 AND action IN ('SESSION_DELETE_REQUESTED','SESSION_DELETED')",
    [rollbackSessionId]);
  assert.equal(rolledBackEvents.rowCount, 0,
    "Both audit events must roll back when the deletion transaction fails");
  await pool.query(`DROP TRIGGER ${failTrigger} ON audit_log`);
  await pool.query(`DROP FUNCTION ${failFunction}()`);
  failTriggerCreated = false;

  await storage.createAuthSession({
    tokenHash, username: clinician, createdAt: Date.now(),
    expiresAt: Date.now() + 60_000
  });
  const authSession = await storage.findAuthSession(tokenHash);
  assert.equal(authSession.username, clinician);
  assert.equal(authSession.account.role, "clinician");
  assert.equal(await storage.removeAuthSession(tokenHash), clinician);
  assert.equal(await storage.findAuthSession(tokenHash), null);

  await storage.addAudit({
    action: "POSTGRES_STORAGE_TEST", actor: auditActor, target: patientCode,
    ip: "127.0.0.1", details: { sessionId }
  });
  const audit = await storage.listAudit(20);
  assert.equal(audit.some(item => item.actor === auditActor && item.action === "POSTGRES_STORAGE_TEST"), true);

  const deactivated = await storage.deactivateAccount(clinician, admin);
  assert.deepEqual(deactivated, { username: clinician, active: false });
  assert.equal((await storage.getAccount(clinician)).active, false);

  console.log("PostgreSQL storage integration test passed");
} finally {
  try {
    if (failTriggerCreated) {
      await pool.query(`DROP TRIGGER IF EXISTS ${failTrigger} ON audit_log`).catch(() => {});
      await pool.query(`DROP FUNCTION IF EXISTS ${failFunction}()`).catch(() => {});
    }
    await pool.query("DELETE FROM audit_log WHERE actor = $1", [auditActor]);
    await pool.query("DELETE FROM assessment_sessions WHERE id = ANY($1::text[])", [[sessionId, rollbackSessionId]]);
    await pool.query("DELETE FROM patients WHERE code = $1", [patientCode]);
    await pool.query("DELETE FROM auth_sessions WHERE username = ANY($1::text[])", [[admin, clinician]]);
    await pool.query("DELETE FROM clinicians WHERE username = ANY($1::text[])", [[admin, clinician]]);
  } finally {
    await storage.close();
  }
}
