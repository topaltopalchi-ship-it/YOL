import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Pool } from "pg";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const USER_RE = /^[a-z0-9][a-z0-9._-]{2,39}$/;
const TOKEN_HASH_RE = /^[a-f0-9]{64}$/i;
const SESSION_ID_RE = /^[\s\S]{1,128}$/;
const __filename = fileURLToPath(import.meta.url);

function fail(message) {
  const error = new Error(message);
  error.code = "MIGRATION_VALIDATION_ERROR";
  throw error;
}

function readArray(sourceDir, filename, optional = false) {
  const file = path.join(sourceDir, filename);
  if (!fs.existsSync(file)) {
    if (optional) return [];
    fail("Required source file is missing: " + filename);
  }
  let value;
  try { value = JSON.parse(fs.readFileSync(file, "utf8")); }
  catch { fail("Source file is not valid JSON: " + filename); }
  if (!Array.isArray(value)) fail("Source file must contain a JSON array: " + filename);
  return value;
}

function dateValue(value, label) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) fail("Invalid or missing timestamp: " + label);
  return date.toISOString();
}

function validateAndNormalize(sourceDir) {
  const patients = readArray(sourceDir, "patients.json");
  const sessions = readArray(sourceDir, "sessions.json");
  const clinicians = readArray(sourceDir, "clinicians.json", true);
  const authSessions = readArray(sourceDir, "auth-sessions.json", true);
  const audit = readArray(sourceDir, "audit-log.json", true);

  const usernames = new Map();
  const normalizedClinicians = clinicians.map((item, index) => {
    const label = "clinicians.json[" + index + "]";
    if (!item || !UUID_RE.test(String(item.id || ""))) fail("Invalid account UUID: " + label);
    const username = String(item.username || "").toLowerCase();
    if (!USER_RE.test(username) || usernames.has(username)) fail("Invalid or duplicate account username: " + label);
    if (!["admin", "clinician"].includes(item.role) || typeof item.active !== "boolean") fail("Invalid account role/status: " + label);
    if (typeof item.salt !== "string" || !item.salt || typeof item.passwordHash !== "string" || !item.passwordHash) fail("Missing password hash material: " + label);
    usernames.set(username, item);
    return {
      id: item.id, username, role: item.role, active: item.active,
      createdAt: dateValue(item.createdAt, label + ".createdAt"),
      createdBy: String(item.createdBy || "bootstrap"),
      salt: item.salt, passwordHash: item.passwordHash,
      deactivatedAt: item.deactivatedAt ? dateValue(item.deactivatedAt, label + ".deactivatedAt") : null,
      deactivatedBy: item.deactivatedBy || null
    };
  });

  const patientCodes = new Set();
  const normalizedPatients = patients.map((item, index) => {
    const label = "patients.json[" + index + "]";
    const code = String(item?.code || "").toUpperCase();
    const name = String(item?.name || "").trim();
    if (!/^[A-Z0-9_-]{4,64}$/.test(code) || patientCodes.has(code)) fail("Invalid or duplicate patient code: " + label);
    if (!name || name.length > 200) fail("Invalid patient name: " + label);
    patientCodes.add(code);
    const assigned = Array.isArray(item.assignedClinicians) ? [...new Set(item.assignedClinicians.map(v => String(v).toLowerCase()))] : [];
    for (const username of assigned) {
      const account = usernames.get(username);
      if (!account || account.role !== "clinician") {
        fail("Patient " + code + " has an assignment to a missing, inactive, or non-clinician account: " + username);
      }
    }
    return {
      code, name, createdAt: dateValue(item.createdAt, label + ".createdAt"),
      assignments: assigned.map(username => ({
        username, assignedAt: dateValue(item.assignmentMetadata?.[username]?.assignedAt || item.createdAt, label + ".assignment"),
        assignedBy: String(item.assignmentMetadata?.[username]?.assignedBy || item.createdBy || "json-import").slice(0, 40)
      }))
    };
  });

  const sessionIds = new Set();
  const normalizedSessions = sessions.map((item, index) => {
    const label = "sessions.json[" + index + "]";
    const report = item?.report;
    const id = String(item?.id || report?.sessionId || "");
    const playerCode = String(item?.playerCode || report?.playerCode || "");
    if (!SESSION_ID_RE.test(id) || sessionIds.has(id)) fail("Invalid or duplicate session ID: " + label);
    if (!playerCode || playerCode.length > 128) fail("Invalid session patient/player code: " + label);
    if (!report || typeof report !== "object" || Array.isArray(report) || report.sessionId !== id || report.playerCode !== playerCode || !Array.isArray(report.events)) {
      fail("Session report does not match its record metadata: " + label);
    }
    sessionIds.add(id);
    return {
      id, playerCode, receivedAt: dateValue(item.receivedAt, label + ".receivedAt"),
      completed: Boolean(item.completed), report
    };
  });

  const authTokenHashes = new Set();
  const normalizedAuthSessions = authSessions.map((item, index) => {
    const label = "auth-sessions.json[" + index + "]";
    const tokenHash = String(item?.tokenHash || "");
    const username = String(item?.username || "").toLowerCase();
    if (!TOKEN_HASH_RE.test(tokenHash) || authTokenHashes.has(tokenHash)) fail("Invalid or duplicate auth token hash: " + label);
    if (!usernames.has(username)) fail("Auth session references a missing account: " + label);
    const createdAt = dateValue(item.createdAt, label + ".createdAt");
    const expiresAt = dateValue(item.expiresAt, label + ".expiresAt");
    if (Date.parse(expiresAt) <= Date.parse(createdAt)) fail("Auth session expiry must follow creation: " + label);
    authTokenHashes.add(tokenHash);
    return { tokenHash, username, createdAt, expiresAt };
  });

  const auditIds = new Set();
  const normalizedAudit = audit.map((item, index) => {
    const label = "audit-log.json[" + index + "]";
    if (!item || !UUID_RE.test(String(item.id || "")) || auditIds.has(item.id)) fail("Invalid or duplicate audit UUID: " + label);
    if (!item.action || String(item.action).length > 80) fail("Invalid audit action: " + label);
    const details = item.details && typeof item.details === "object" && !Array.isArray(item.details) ? item.details : {};
    auditIds.add(item.id);
    return {
      id: item.id, timestamp: dateValue(item.timestamp, label + ".timestamp"),
      action: String(item.action), actor: String(item.actor || "anonymous").slice(0, 80),
      target: item.target == null ? null : String(item.target).slice(0, 128),
      ip: String(item.ip || "unknown").slice(0, 80), details
    };
  });

  return {
    patients: normalizedPatients, sessions: normalizedSessions, clinicians: normalizedClinicians,
    authSessions: normalizedAuthSessions, audit: normalizedAudit,
    counts: {
      patients: normalizedPatients.length, patientAssignments: normalizedPatients.reduce((n, p) => n + p.assignments.length, 0),
      sessions: normalizedSessions.length, clinicians: normalizedClinicians.length,
      authSessions: normalizedAuthSessions.length, auditEntries: normalizedAudit.length
    }
  };
}

async function insertOrVerify(client, insertSql, values, verifySql, verifyValues, label) {
  const inserted = await client.query(insertSql, values);
  if (inserted.rowCount) return "inserted";
  const existing = await client.query(verifySql, verifyValues);
  if (!existing.rowCount) fail("Conflict could not be verified safely for " + label);
  return "already-present";
}

export async function migrateJsonData({ pool, sourceDir, apply = false, backupFile = null } = {}) {
  if (!pool || typeof pool.connect !== "function") throw new TypeError("A PostgreSQL pool is required");
  if (!sourceDir) throw new TypeError("A JSON source directory is required");
  const data = validateAndNormalize(path.resolve(sourceDir));
  const client = await pool.connect();
  const summary = { mode: apply ? "apply" : "dry-run", source: path.resolve(sourceDir), counts: data.counts, alreadyPresent: {} };
  try {
    await client.query("BEGIN");
    const tableCheck = await client.query(
      "SELECT to_regclass('public.clinicians') AS clinicians, to_regclass('public.auth_sessions') AS auth_sessions, to_regclass('public.patients') AS patients, to_regclass('public.patient_assignments') AS patient_assignments, to_regclass('public.assessment_sessions') AS assessment_sessions, to_regclass('public.audit_log') AS audit_log"
    );
    if (Object.values(tableCheck.rows[0]).some(value => !value)) fail("The YOL PostgreSQL schema is incomplete; apply migration 001 first");

    const stats = {};
    const add = (kind, result) => {
      stats[kind] ||= { inserted: 0, alreadyPresent: 0 };
      stats[kind][result === "already-present" ? "alreadyPresent" : "inserted"] += 1;
    };

    for (const item of data.clinicians) {
      const result = await insertOrVerify(client,
        "INSERT INTO clinicians (id,username,role,active,created_at,created_by,password_salt,password_hash,deactivated_at,deactivated_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING",
        [item.id,item.username,item.role,item.active,item.createdAt,item.createdBy,item.salt,item.passwordHash,item.deactivatedAt,item.deactivatedBy],
        "SELECT 1 FROM clinicians WHERE id=$1 AND username=$2 AND role=$3 AND active=$4 AND created_at=$5::timestamptz AND created_by=$6 AND password_salt=$7 AND password_hash=$8 AND deactivated_at IS NOT DISTINCT FROM $9::timestamptz AND deactivated_by IS NOT DISTINCT FROM $10",
        [item.id,item.username,item.role,item.active,item.createdAt,item.createdBy,item.salt,item.passwordHash,item.deactivatedAt,item.deactivatedBy],
        "clinician " + item.username);
      add("clinicians", result);
    }

    for (const item of data.patients) {
      const result = await insertOrVerify(client,
        "INSERT INTO patients (code,name,created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
        [item.code,item.name,item.createdAt],
        "SELECT 1 FROM patients WHERE code=$1 AND name=$2 AND created_at=$3::timestamptz",
        [item.code,item.name,item.createdAt], "patient " + item.code);
      add("patients", result);
      for (const assignment of item.assignments) {
        const assignmentResult = await insertOrVerify(client,
          "INSERT INTO patient_assignments (patient_code,clinician_username,assigned_at,assigned_by) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
          [item.code,assignment.username,assignment.assignedAt,assignment.assignedBy],
          "SELECT 1 FROM patient_assignments WHERE patient_code=$1 AND clinician_username=$2 AND assigned_at=$3::timestamptz AND assigned_by=$4",
          [item.code,assignment.username,assignment.assignedAt,assignment.assignedBy],
          "assignment " + item.code + " -> " + assignment.username);
        add("patientAssignments", assignmentResult);
      }
    }

    for (const item of data.sessions) {
      const result = await insertOrVerify(client,
        "INSERT INTO assessment_sessions (id,player_code,received_at,completed,report) VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING",
        [item.id,item.playerCode,item.receivedAt,item.completed,JSON.stringify(item.report)],
        "SELECT 1 FROM assessment_sessions WHERE id=$1 AND player_code=$2 AND received_at=$3::timestamptz AND completed=$4 AND report=$5::jsonb",
        [item.id,item.playerCode,item.receivedAt,item.completed,JSON.stringify(item.report)],
        "session " + item.id);
      add("sessions", result);
    }

    for (const item of data.authSessions) {
      const result = await insertOrVerify(client,
        "INSERT INTO auth_sessions (token_hash,username,created_at,expires_at) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
        [item.tokenHash,item.username,item.createdAt,item.expiresAt],
        "SELECT 1 FROM auth_sessions WHERE token_hash=$1 AND username=$2 AND created_at=$3::timestamptz AND expires_at=$4::timestamptz",
        [item.tokenHash,item.username,item.createdAt,item.expiresAt],
        "auth session " + item.tokenHash.slice(0, 8));
      add("authSessions", result);
    }

    for (const item of data.audit) {
      const result = await insertOrVerify(client,
        "INSERT INTO audit_log (id,occurred_at,action,actor,target,ip_address,details) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT DO NOTHING",
        [item.id,item.timestamp,item.action,item.actor,item.target,item.ip,JSON.stringify(item.details)],
        "SELECT 1 FROM audit_log WHERE id=$1 AND occurred_at=$2::timestamptz AND action=$3 AND actor=$4 AND target IS NOT DISTINCT FROM $5 AND ip_address=$6 AND details=$7::jsonb",
        [item.id,item.timestamp,item.action,item.actor,item.target,item.ip,JSON.stringify(item.details)],
        "audit entry " + item.id);
      add("audit", result);
    }

    const insertionCounts = Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, value.inserted]));
    summary[apply ? "inserted" : "wouldInsert"] = insertionCounts;
    summary.alreadyPresent = Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, value.alreadyPresent]));
    if (apply) await client.query("COMMIT");
    else await client.query("ROLLBACK");
    summary.committed = Boolean(apply);
    summary.backupFile = backupFile;
    return summary;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

function createBackup(databaseUrl, backupDir) {
  const url = new URL(databaseUrl);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) fail("DATABASE_URL must use PostgreSQL");
  fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });
  fs.chmodSync(backupDir, 0o700);
  const stamp = new Date().toISOString().replaceAll(":", "-");
  const file = path.join(backupDir, "yol-postgres-before-json-import-" + stamp + ".dump");
  const fd = fs.openSync(file, "wx", 0o600);
  fs.closeSync(fd);
  const env = {
    ...process.env,
    PGHOST: decodeURIComponent(url.hostname),
    PGPORT: String(url.port || 5432),
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.replace(/^\//, "")),
    PGSSLMODE: process.env.PGSSLMODE || url.searchParams.get("sslmode") || "prefer"
  };
  const result = spawnSync("pg_dump", ["--format=custom", "--no-owner", "--file", file], {
    env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]
  });
  if (result.error || result.status !== 0) {
    try { fs.unlinkSync(file); } catch (_) {}
    const detail = result.error ? result.error.message : String(result.stderr || "").slice(-1000);
    fail("pg_dump backup failed; import was not started. " + detail);
  }
  fs.chmodSync(file, 0o600);
  return file;
}

function parseArgs(argv) {
  const options = { apply: false, sourceDir: process.env.DATA_DIR || path.resolve("server/data"), backupDir: path.resolve("backups") };
  for (const arg of argv) {
    if (arg === "--apply") options.apply = true;
    else if (arg.startsWith("--source-dir=")) options.sourceDir = path.resolve(arg.slice(13));
    else if (arg.startsWith("--backup-dir=")) options.backupDir = path.resolve(arg.slice(13));
    else if (arg === "--help") options.help = true;
    else fail("Unknown argument: " + arg);
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write("YOL JSON to PostgreSQL migration\nDefault: dry-run, no database writes.\nApply: node server/migrate-json-to-postgres.js --apply [--source-dir=/path/to/data] [--backup-dir=/path/to/backups]\nRequires DATABASE_URL and pg_dump for --apply.\n");
    return;
  }
  const databaseUrl = String(process.env.DATABASE_URL || "").trim();
  if (!databaseUrl) fail("DATABASE_URL is required");
  // Validate all source files before spending time creating a database backup.
  validateAndNormalize(options.sourceDir);
  const sslMode = String(process.env.PGSSLMODE || new URL(databaseUrl).searchParams.get("sslmode") || "").toLowerCase();
  const ssl = sslMode === "disable" ? false
    : sslMode === "require" || sslMode === "verify-ca" || sslMode === "verify-full"
      ? { rejectUnauthorized: sslMode !== "require" }
      : undefined;
  const pool = new Pool({ connectionString: databaseUrl, ssl, max: 2, connectionTimeoutMillis: 5000 });
  let backupFile = null;
  try {
    if (options.apply) backupFile = createBackup(databaseUrl, options.backupDir);
    const summary = await migrateJsonData({ pool, sourceDir: options.sourceDir, apply: options.apply, backupFile });
    process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => {
    process.stderr.write("YOL JSON migration stopped: " + error.message + "\n");
    process.exitCode = 1;
  });
}
