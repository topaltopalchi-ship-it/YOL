import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { Pool } from "pg";
import { migrateJsonData } from "../server/migrate-json-to-postgres.js";

const pool = new Pool({
  host: process.env.PGHOST || "127.0.0.1",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "yol",
  password: process.env.PGPASSWORD || "yol-ci-password",
  database: process.env.PGDATABASE || "yol_test",
  max: 3,
  connectionTimeoutMillis: 5000
});
const sourceDir = fs.mkdtempSync(path.join(os.tmpdir(), "yol-json-import-"));
const suffix = randomUUID().replaceAll("-", "").slice(0, 10).toLowerCase();
const admin = "mig-admin-" + suffix;
const clinician = "mig-clinician-" + suffix;
const patientCode = "MIG-" + suffix.toUpperCase();
const sessionId = "migration-session-" + suffix;
const accountAdminId = randomUUID();
const accountClinicianId = randomUUID();
const auditId = randomUUID();
const tokenHash = createHash("sha256").update(randomUUID()).digest("hex");
const createdAt = "2026-01-02T03:04:05.000Z";
const receivedAt = "2026-01-03T03:04:05.000Z";
const expiresAt = "2026-01-02T11:04:05.000Z";

function writeSource(patientName = "Migration fixture patient") {
  const files = {
    "clinicians.json": [
      { id: accountAdminId, username: admin, role: "admin", active: true, createdAt, createdBy: "bootstrap", salt: "YQ==", passwordHash: "Yg==" },
      { id: accountClinicianId, username: clinician, role: "clinician", active: true, createdAt, createdBy: admin, salt: "Yw==", passwordHash: "ZA==" }
    ],
    "auth-sessions.json": [{ tokenHash, username: clinician, createdAt: Date.parse(createdAt), expiresAt: Date.parse(expiresAt) }],
    "patients.json": [{ code: patientCode, name: patientName, createdAt, createdBy: admin, assignedClinicians: [clinician] }],
    "sessions.json": [{
      id: sessionId, playerCode: patientCode, receivedAt, completed: true,
      report: { sessionId, playerCode: patientCode, events: [{ type: "ROOM_COMPLETED", roomId: "ROOM_01" }], completedRooms: ["ROOM_01"] }
    }],
    "audit-log.json": [{
      id: auditId, timestamp: receivedAt, action: "MIGRATION_FIXTURE", actor: admin,
      target: patientCode, ip: "127.0.0.1", details: { fixture: true }
    }]
  };
  for (const [name, value] of Object.entries(files)) fs.writeFileSync(path.join(sourceDir, name), JSON.stringify(value), { mode: 0o600 });
}

async function count(sql, values) {
  const result = await pool.query(sql, values);
  return Number(result.rows[0].count);
}

try {
  writeSource();
  const preview = await migrateJsonData({ pool, sourceDir, apply: false });
  assert.equal(preview.committed, false);
  assert.deepEqual(preview.counts, {
    patients: 1, patientAssignments: 1, sessions: 1, clinicians: 2, authSessions: 1, auditEntries: 1
  });
  assert.equal(preview.wouldInsert.sessions, 1);
  assert.equal(preview.inserted, undefined);
  assert.equal(await count("SELECT count(*) FROM clinicians WHERE username = ANY($1::text[])", [[admin, clinician]]), 0);
  assert.equal(await count("SELECT count(*) FROM patients WHERE code = $1", [patientCode]), 0);

  const applied = await migrateJsonData({ pool, sourceDir, apply: true });
  assert.equal(applied.committed, true);
  assert.equal(applied.inserted.clinicians, 2);
  assert.equal(applied.inserted.patients, 1);
  assert.equal(applied.inserted.patientAssignments, 1);
  assert.equal(applied.inserted.sessions, 1);
  assert.equal(applied.inserted.authSessions, 1);
  assert.equal(applied.inserted.audit, 1);

  const repeated = await migrateJsonData({ pool, sourceDir, apply: true });
  assert.equal(repeated.inserted.sessions, 0);
  assert.equal(repeated.alreadyPresent.sessions, 1);
  assert.equal(repeated.alreadyPresent.clinicians, 2);

  writeSource("Conflicting patient name");
  await assert.rejects(
    migrateJsonData({ pool, sourceDir, apply: true }),
    /Conflict could not be verified safely for patient/
  );
  assert.equal(await count("SELECT count(*) FROM patients WHERE code = $1 AND name = 'Migration fixture patient'", [patientCode]), 1);

  console.log("JSON to PostgreSQL migration dry-run, apply, idempotency, and conflict rollback tests passed");
} finally {
  try {
    await pool.query("DELETE FROM audit_log WHERE id = $1", [auditId]);
    await pool.query("DELETE FROM assessment_sessions WHERE id = $1", [sessionId]);
    await pool.query("DELETE FROM patients WHERE code = $1", [patientCode]);
    await pool.query("DELETE FROM auth_sessions WHERE token_hash = $1", [tokenHash]);
    await pool.query("DELETE FROM clinicians WHERE username = ANY($1::text[])", [[admin, clinician]]);
  } finally {
    await pool.end();
    fs.rmSync(sourceDir, { recursive: true, force: true });
  }
}
