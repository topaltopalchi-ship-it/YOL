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
const atomicTrigger = "ci_fail_atomic_audit_" + suffix;
const atomicFunction = atomicTrigger + "_fn";
let atomicTriggerCreated = false;
const tokenHash = createHash("sha256").update(randomUUID()).digest("hex");
const auditActor = "postgres-test-" + suffix;
const patientDeleteTrigger = "ci_fail_patient_delete_" + suffix;
const patientDeleteFunction = patientDeleteTrigger + "_fn";
let patientDeleteTriggerCreated = false;

try {
  assert.equal(await storage.ping(), true);

  // Bootstrap must remain atomic too: a failed first-admin audit must leave the database empty.
  const atomicBootstrapAdmin = "atomic-bootstrap-admin-" + suffix;
  await pool.query("CREATE FUNCTION " + atomicFunction + "() RETURNS trigger LANGUAGE plpgsql AS $yoltest$ BEGIN IF NEW.action = 'CI_FAIL_ATOMIC' THEN RAISE EXCEPTION 'intentional atomic audit failure'; END IF; RETURN NEW; END $yoltest$");
  await pool.query("CREATE TRIGGER " + atomicTrigger + " BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION " + atomicFunction + "()");
  atomicTriggerCreated = true;
  try {
    await storage.createInitialAdminWithAudit({
      username: atomicBootstrapAdmin, role: "admin", active: true, createdBy: "bootstrap",
      salt: "test-salt", passwordHash: "test-hash"
    }, { action: "CI_FAIL_ATOMIC", actor: "bootstrap", target: atomicBootstrapAdmin });
    assert.fail("Expected initial-admin audit failure");
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.equal(await storage.getAccount(atomicBootstrapAdmin), null, "Failed bootstrap must roll back initial admin creation");
  assert.equal(await storage.countAccounts(), 0, "Failed bootstrap must leave the account table empty");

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

  // Every auth/account mutation must roll back when its audit insert fails.
  const atomicClinician = "atomic-clinician-" + suffix;
  const atomicTokenHash = createHash("sha256").update("atomic-" + suffix).digest("hex");
  try {
    const failedAccount = await storage.createAccountWithAudit({
      username: atomicClinician, role: "clinician", active: true, createdBy: admin,
      salt: "test-salt", passwordHash: "test-hash"
    }, { action: "CI_FAIL_ATOMIC", actor: admin, target: atomicClinician });
    assert.fail("Expected account audit failure, got " + JSON.stringify(failedAccount));
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.equal(await storage.getAccount(atomicClinician), null, "Account creation must roll back with failed audit");



  await storage.createAuthSession({ tokenHash: atomicTokenHash, username: clinician, createdAt: Date.now(), expiresAt: Date.now() + 60000 });
  try {
    await storage.createAuthSessionWithAudit({
      tokenHash: createHash("sha256").update("failed-login-" + suffix).digest("hex"),
      username: clinician, createdAt: Date.now(), expiresAt: Date.now() + 60000
    }, { action: "CI_FAIL_ATOMIC", actor: clinician, target: clinician });
    assert.fail("Expected login audit failure");
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.equal(await storage.findAuthSession(atomicTokenHash) !== null, true, "Failed login must preserve the prior session");
  try {
    await storage.removeAuthSessionWithAudit(atomicTokenHash, username => ({
      action: "CI_FAIL_ATOMIC", actor: username, target: username
    }));
    assert.fail("Expected logout audit failure");
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.equal(await storage.findAuthSession(atomicTokenHash) !== null, true, "Failed logout must preserve the session");

  try {
    await storage.deactivateAccountWithAudit(clinician, admin, {
      action: "CI_FAIL_ATOMIC", actor: admin, target: clinician
    });
    assert.fail("Expected deactivation audit failure");
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.equal((await storage.getAccount(clinician)).active, true, "Failed deactivation must preserve account status");
  assert.equal(await storage.findAuthSession(atomicTokenHash) !== null, true, "Failed deactivation must preserve sessions");

  // Patient creation and assignment must roll back together with their audit event.
  const atomicPatientCode = "PT-ATOMIC-" + suffix.toUpperCase();
  try {
    await storage.createPatientWithAudit({
      code: atomicPatientCode, name: "Atomic audit rollback patient",
      assignedClinicians: [clinician], createdBy: admin
    }, { action: "CI_FAIL_ATOMIC", actor: admin, target: atomicPatientCode });
    assert.fail("Expected patient creation audit failure");
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.equal(await storage.getPatient(atomicPatientCode), null, "Patient creation must roll back with failed audit");

  await storage.createPatient({ code: atomicPatientCode, name: "Atomic assignment rollback patient", createdBy: admin });
  try {
    await storage.assignPatientWithAudit({
      code: atomicPatientCode, username: clinician, assigned: true, actorUsername: admin,
      auditEntry: { action: "CI_FAIL_ATOMIC", actor: admin, target: atomicPatientCode }
    });
    assert.fail("Expected patient assignment audit failure");
  } catch (error) {
    assert.match(error.message, /intentional atomic audit failure/);
  }
  assert.deepEqual((await storage.getPatient(atomicPatientCode)).assignedClinicians, [],
    "Patient assignment must roll back with failed audit");

  await pool.query("DROP TRIGGER " + atomicTrigger + " ON audit_log");
  await pool.query("DROP FUNCTION " + atomicFunction + "()");
  atomicTriggerCreated = false;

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

  const room15Events = [
    { eventIndex: 0, type: "OBJECT_INTERACTION", roomId: "ROOM_15", taskVersion: "1.31.0", inputModality: "touch" },
    { eventIndex: 1, type: "ASSESSMENT_TRIAL_INTERRUPTED", roomId: "ROOM_15", interruptionReason: "document_hidden", elapsedTrialMs: 420 },
    { eventIndex: 2, type: "ASSESSMENT_TRIAL_INVALIDATED", roomId: "ROOM_15", invalidationReason: "visibility_interruption", interruptionDurationMs: 830 }
  ];
  const report = { sessionId, playerCode: patientCode, events: room15Events, completedRooms: ["ROOM_01", "ROOM_15"] };
  const saved = await storage.upsertSession({ id: sessionId, playerCode: patientCode, completed: true, report });
  assert.equal(saved.id, sessionId);
  const loaded = await storage.getSession(sessionId);
  assert.equal(loaded.report.sessionId, sessionId);
  assert.deepEqual(loaded.report.events, room15Events, "Room 15 modality and interruption metadata must survive JSONB persistence");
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
  assert.equal(typeof storage.deleteSession, "undefined");
  const deletionAudit = await storage.listAudit(20);
  assert.equal(deletionAudit.some(item => item.action === "SESSION_DELETE_REQUESTED" && item.target === sessionId), true);
  assert.equal(deletionAudit.some(item => item.action === "SESSION_DELETED" && item.target === sessionId), true);

  await storage.upsertSession({
    id: rollbackSessionId, playerCode: patientCode, completed: true,
    report: { sessionId: rollbackSessionId, playerCode: patientCode, events: [] }
  });
  await pool.query("CREATE FUNCTION " + failFunction + "() RETURNS trigger LANGUAGE plpgsql AS $yoltest$ BEGIN IF NEW.action = 'SESSION_DELETED' AND NEW.target = '" + rollbackSessionId + "' THEN RAISE EXCEPTION 'intentional CI audit failure'; END IF; RETURN NEW; END $yoltest$");
  await pool.query("CREATE TRIGGER " + failTrigger + " BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION " + failFunction + "()");
  failTriggerCreated = true;
  const failedDeletion = await storage.deleteSessionWithAudit(rollbackSessionId, {
    actor: "admin", requestIp: "127.0.0.1", reason: "Rollback test failure"
  }).then(() => null, error => error);
  assert.ok(failedDeletion, "Expected audit failure to reject the deletion transaction");
  assert.notEqual(await storage.getSession(rollbackSessionId), null, "Session must remain after rollback");
  const rolledBackEvents = await pool.query("SELECT action FROM audit_log WHERE target = $1 AND action IN ('SESSION_DELETE_REQUESTED','SESSION_DELETED')", [rollbackSessionId]);
  assert.equal(rolledBackEvents.rowCount, 0, "Both audit events must roll back");
  await pool.query("DROP TRIGGER " + failTrigger + " ON audit_log");
  await pool.query("DROP FUNCTION " + failFunction + "()");
  failTriggerCreated = false;

  await pool.query("CREATE FUNCTION " + patientDeleteFunction + "() RETURNS trigger LANGUAGE plpgsql AS $yoltest$ BEGIN IF NEW.action = 'PATIENT_DATA_DELETED' THEN RAISE EXCEPTION 'intentional patient deletion audit failure'; END IF; RETURN NEW; END $yoltest$");
  await pool.query("CREATE TRIGGER " + patientDeleteTrigger + " BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION " + patientDeleteFunction + "()");
  patientDeleteTriggerCreated = true;
  assert.equal((await storage.getPatient(patientCode))?.code, patientCode, "Patient fixture must exist before deletion");
  const failedPatientDeletion = await storage.deletePatientDataWithAudit(patientCode, {
    actor: admin, requestIp: "127.0.0.1", reason: "Patient deletion rollback test"
  }).then(() => null, error => error);
  assert.ok(failedPatientDeletion, "Expected patient deletion audit failure to reject the transaction");
  assert.notEqual(await storage.getPatient(patientCode), null, "Patient must remain after audit rollback");
  assert.notEqual(await storage.getSession(rollbackSessionId), null, "All patient sessions must remain after audit rollback");
  assert.deepEqual((await storage.getPatient(patientCode)).assignedClinicians, [clinician],
    "Patient assignments must remain after audit rollback");
  const rolledBackPatientEvents = await pool.query(
    "SELECT action FROM audit_log WHERE target = $1 AND action IN ('PATIENT_DATA_DELETE_REQUESTED','PATIENT_DATA_DELETED')",
    [patientCode]);
  assert.equal(rolledBackPatientEvents.rowCount, 0, "Both patient deletion audit events must roll back");
  await pool.query("DROP TRIGGER " + patientDeleteTrigger + " ON audit_log");
  await pool.query("DROP FUNCTION " + patientDeleteFunction + "()");
  patientDeleteTriggerCreated = false;
  const patientDeletion = await storage.deletePatientDataWithAudit(patientCode, {
    actor: admin, requestIp: "127.0.0.1", reason: "Approved patient deletion"
  });
  assert.deepEqual(patientDeletion, { code: patientCode, deletedSessions: 1 });
  assert.equal(await storage.getPatient(patientCode), null);
  assert.equal(await storage.getSession(rollbackSessionId), null);
  const completedPatientEvents = await pool.query(
    "SELECT action, details FROM audit_log WHERE target = $1 AND action IN ('PATIENT_DATA_DELETE_REQUESTED','PATIENT_DATA_DELETED')",
    [patientCode]);
  assert.equal(completedPatientEvents.rowCount, 2);
  assert.equal(completedPatientEvents.rows.some(row => row.details?.reason === "Approved patient deletion"), true);
  const rejectedResurrection = await storage.upsertSession({
    id: rollbackSessionId + "-retry", playerCode: patientCode, completed: true,
    report: { sessionId: rollbackSessionId + "-retry", playerCode: patientCode, events: [] }
  }).then(() => null, error => error);
  assert.equal(rejectedResurrection?.status, 404, "Deleted patient codes must not accept new session uploads");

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
    if (atomicTriggerCreated) {
      await pool.query("DROP TRIGGER IF EXISTS " + atomicTrigger + " ON audit_log").catch(() => {});
      await pool.query("DROP FUNCTION IF EXISTS " + atomicFunction + "()").catch(() => {});
    }
    await pool.query("DELETE FROM audit_log WHERE actor = $1", [auditActor]);
    if (typeof patientDeleteTriggerCreated !== "undefined" && patientDeleteTriggerCreated) {
      await pool.query("DROP TRIGGER IF EXISTS " + patientDeleteTrigger + " ON audit_log").catch(() => {});
      await pool.query("DROP FUNCTION IF EXISTS " + patientDeleteFunction + "()").catch(() => {});
    }
    if (failTriggerCreated) {
      await pool.query("DROP TRIGGER IF EXISTS " + failTrigger + " ON audit_log").catch(() => {});
      await pool.query("DROP FUNCTION IF EXISTS " + failFunction + "()").catch(() => {});
    }
    await pool.query("DELETE FROM assessment_sessions WHERE id = ANY($1::text[])", [[sessionId, rollbackSessionId]]);
    await pool.query("DELETE FROM patients WHERE code = ANY($1::text[])", [[patientCode, "PT-ATOMIC-" + suffix.toUpperCase()]]);
    await pool.query("DELETE FROM auth_sessions WHERE username = ANY($1::text[])", [[admin, clinician]]);
    await pool.query("DELETE FROM clinicians WHERE username = ANY($1::text[])", [[admin, clinician]]);
  } finally {
    await storage.close();
  }
}
