import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { PostgresStorage } from "../server/storage/postgres.js";
import { PostgresAuthService } from "../server/postgres-auth.js";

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
const adminToken = "postgres-bootstrap-" + randomUUID();
const adminUsername = "pg-admin-" + randomUUID().replaceAll("-", "").slice(0, 10);
const clinicianUsername = "pg-clinician-" + randomUUID().replaceAll("-", "").slice(0, 10);
const req = { headers: {}, socket: { remoteAddress: "127.0.0.1" } };
const auth = new PostgresAuthService({ storage, adminToken });

try {
  const deniedBootstrap = await auth.bootstrapOrCreate({
    username: adminUsername, password: "YOL-postgres-admin-password!", adminToken: "wrong", req
  }).then(() => null, error => error);
  assert.equal(deniedBootstrap.status, 401);

  const admin = await auth.bootstrapOrCreate({
    username: adminUsername, password: "YOL-postgres-admin-password!", adminToken, req
  });
  assert.equal(admin.role, "admin");
  assert.equal(admin.username, adminUsername);

  const bootstrapReuse = await auth.bootstrapOrCreate({
    username: "another-pg-admin", password: "YOL-another-admin-password!", adminToken, req
  }).then(() => null, error => error);
  assert.equal(bootstrapReuse.status, 403);

  const adminLogin = await auth.login({
    username: adminUsername, password: "YOL-postgres-admin-password!", req
  });
  assert.ok(adminLogin.token);
  req.headers.authorization = "Bearer " + adminLogin.token;
  const adminActor = await auth.authenticate(req);
  assert.equal(adminActor.role, "admin");
  assert.equal(adminActor.username, adminUsername);

  const badLogin = await auth.login({
    username: adminUsername, password: "incorrect-password", req
  }).then(() => null, error => error);
  assert.equal(badLogin.status, 401);

  const clinician = await auth.bootstrapOrCreate({
    username: clinicianUsername, password: "YOL-postgres-clinician-password!",
    role: "clinician", actor: adminActor, req
  });
  assert.equal(clinician.role, "clinician");
  assert.equal((await auth.listClinicians()).some(item => item.username === clinicianUsername), true);

  const clinicianLogin = await auth.login({
    username: clinicianUsername, password: "YOL-postgres-clinician-password!", req
  });
  req.headers.authorization = "Bearer " + clinicianLogin.token;
  const clinicianActor = await auth.authenticate(req);
  assert.equal(clinicianActor.role, "clinician");

  const loggedOut = await auth.logout(req);
  assert.equal(loggedOut, true);
  assert.equal(await auth.authenticate(req), null);

  const deactivated = await auth.deactivate(clinicianUsername, adminActor, req);
  assert.deepEqual(deactivated, { username: clinicianUsername, active: false });
  assert.equal((await storage.getAccount(clinicianUsername)).active, false);

  const audit = await auth.listAudit(100);
  assert.equal(audit.some(item => item.action === "BOOTSTRAP_ADMIN_CREATED" && item.target === adminUsername), true);
  assert.equal(audit.some(item => item.action === "LOGIN_FAILED" && item.actor === adminUsername), true);
  assert.equal(audit.some(item => item.action === "CLINICIAN_DEACTIVATED" && item.target === clinicianUsername), true);

  console.log("PostgreSQL authentication integration test passed");
} finally {
  try {
    await pool.query("DELETE FROM audit_log WHERE actor = ANY($1::text[]) OR target = ANY($1::text[])", [[adminUsername, clinicianUsername, "bootstrap"]]);
    await pool.query("DELETE FROM auth_sessions WHERE username = ANY($1::text[])", [[adminUsername, clinicianUsername]]);
    await pool.query("DELETE FROM clinicians WHERE username = ANY($1::text[])", [[adminUsername, clinicianUsername]]);
  } finally {
    await storage.close();
  }
}
