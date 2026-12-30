import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { query, withTransaction } from "./db.js";
import { verifyLegacyPassword, createLegacyPasswordRecord } from "./password.js";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const DUMMY_ACCOUNT = Object.freeze({
  salt: Buffer.alloc(16, 0x5a).toString("base64"),
  passwordHash: Buffer.alloc(64, 0xa5).toString("base64")
});

function tokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

function constantTimeEqual(left, right) {
  const a = Buffer.from(String(left || ""), "utf8");
  const b = Buffer.from(String(right || ""), "utf8");
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

function mapAccount(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    active: row.active,
    createdAt: new Date(row.created_at).toISOString(),
    createdBy: row.created_by,
    salt: row.password_salt,
    passwordHash: row.password_hash,
    ...(row.deactivated_at ? { deactivatedAt: new Date(row.deactivated_at).toISOString() } : {}),
    ...(row.deactivated_by ? { deactivatedBy: row.deactivated_by } : {})
  };
}

function safeAccount(account) {
  return {
    id: account.id, username: account.username, role: account.role,
    active: account.active, createdAt: account.createdAt
  };
}

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export class WorkerAuthService {
  constructor(env) {
    this.env = env;
    this.adminToken = String(env.ADMIN_TOKEN || "");
  }

  async getAccount(username) {
    const result = await query(this.env, "SELECT * FROM clinicians WHERE username = $1", [String(username).toLowerCase()]);
    return mapAccount(result.rows[0]);
  }

  async listClinicians() {
    const result = await query(this.env,
      "SELECT id, username, role, active, created_at, created_by, deactivated_at FROM clinicians ORDER BY created_at, username");
    return result.rows.map(row => ({
      id: row.id, username: row.username, role: row.role, active: row.active,
      createdAt: new Date(row.created_at).toISOString(), createdBy: row.created_by,
      ...(row.deactivated_at ? { deactivatedAt: new Date(row.deactivated_at).toISOString() } : {})
    }));
  }

  async recordAuditWithClient(client, action, actor, target, request, details = {}) {
    const cfIp = request.headers.get("CF-Connecting-IP") || "unknown";
    await client.query(
      `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
       VALUES ($1, now(), $2, $3, $4, $5, $6::jsonb)`,
      [randomUUID(), action, actor || "anonymous", target || null, cfIp.slice(0, 80), JSON.stringify(details || {})]);
  }

  async recordAudit(action, actor, target, request, details = {}) {
    const cfIp = request.headers.get("CF-Connecting-IP") || "unknown";
    await query(this.env,
      `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
       VALUES ($1, now(), $2, $3, $4, $5, $6::jsonb)`,
      [randomUUID(), action, actor || "anonymous", target || null, cfIp.slice(0, 80), JSON.stringify(details || {})]);
  }

  async listAudit(limit = 100) {
    const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100));
    const result = await query(this.env,
      "SELECT id, occurred_at, action, actor, target, ip_address, details FROM audit_log ORDER BY occurred_at DESC LIMIT $1",
      [safeLimit]);
    return result.rows.map(row => ({
      id: row.id, timestamp: new Date(row.occurred_at).toISOString(),
      action: row.action, actor: row.actor, target: row.target,
      ip: row.ip_address, details: row.details
    }));
  }

  async bootstrapOrCreate({ username, password, role = "clinician", adminToken, actor, request }) {
    const normalized = String(username || "").trim().toLowerCase();
    const firstAccount = await withTransaction(this.env, async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('yol_initial_admin')::bigint)");
      const count = await client.query("SELECT count(*)::int AS count FROM clinicians");
      const isFirst = count.rows[0].count === 0;
      if (isFirst) {
        if (!this.adminToken || !constantTimeEqual(adminToken, this.adminToken)) {
          throw httpError("Initial account setup is not authorized", 401);
        }
      } else {
        const current = actor?.username
          ? await client.query("SELECT role, active FROM clinicians WHERE username = $1", [actor.username])
          : { rows: [] };
        if (current.rows[0]?.role !== "admin" || !current.rows[0]?.active) {
          throw httpError("Administrator role required", 403);
        }
      }
      return isFirst;
    });

    if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(normalized)) {
      throw httpError("Username must be 3–40 lowercase letters, numbers, dots, underscores or hyphens", 400);
    }
    if (typeof password !== "string" || password.length < 12 || password.length > 256) {
      throw httpError("Password must contain 12–256 characters", 400);
    }
    if (!firstAccount && !["admin", "clinician"].includes(role)) {
      throw httpError("Invalid account role", 400);
    }

    const passwordData = await createLegacyPasswordRecord(password);
    const created = await withTransaction(this.env, async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('yol_initial_admin')::bigint)");
      const count = await client.query("SELECT count(*)::int AS count FROM clinicians");
      if (firstAccount && count.rows[0].count !== 0) {
        throw httpError("Initial administrator has already been created", 409);
      }
      if (!firstAccount) {
        const current = await client.query("SELECT role, active FROM clinicians WHERE username = $1 FOR UPDATE", [actor.username]);
        if (current.rows[0]?.role !== "admin" || !current.rows[0]?.active) {
          throw httpError("Administrator account is no longer active", 403);
        }
      }
      const accountCount = await client.query("SELECT id FROM clinicians WHERE username = $1", [normalized]);
      if (accountCount.rowCount) throw httpError("Username already exists", 409);
      const result = await client.query(
        `INSERT INTO clinicians (id, username, role, active, created_at, created_by, password_salt, password_hash)
         VALUES ($1,$2,$3,true,now(),$4,$5,$6) RETURNING *`,
        [randomUUID(), normalized, firstAccount ? "admin" : role,
          firstAccount ? "bootstrap" : actor.username, passwordData.salt, passwordData.passwordHash]);
      const created = mapAccount(result.rows[0]);
      await this.recordAuditWithClient(client, firstAccount ? "BOOTSTRAP_ADMIN_CREATED" : "CLINICIAN_CREATED",
        firstAccount ? "bootstrap" : actor.username, normalized, request, { role: created.role });
      return created;
    });
    return safeAccount(created);
  }

  async login({ username, password, request }) {
    const normalized = String(username || "").trim().toLowerCase();
    const account = await this.getAccount(normalized);
    const candidate = account || DUMMY_ACCOUNT;
    const matches = typeof password === "string" && password.length <= 256
      ? await verifyLegacyPassword(password, candidate) : false;
    if (!account || !account.active || !matches) {
      await this.recordAudit("LOGIN_FAILED", normalized || "anonymous", normalized || null, request);
      throw httpError("Invalid username or password", 401);
    }
    const token = randomBytes(32).toString("base64url");
    const now = Date.now();
    await withTransaction(this.env, async client => {
      await client.query("DELETE FROM auth_sessions WHERE username = $1 OR expires_at <= now()", [normalized]);
      await client.query(
        "INSERT INTO auth_sessions (token_hash, username, created_at, expires_at) VALUES ($1,$2,$3,$4)",
        [tokenHash(token), normalized, new Date(now), new Date(now + SESSION_TTL_MS)]);
      await this.recordAuditWithClient(client, "LOGIN_SUCCESS", normalized, normalized, request);
    });
    return {
      token, expiresInSeconds: Math.floor(SESSION_TTL_MS / 1000),
      user: { id: account.id, username: account.username, role: account.role }
    };
  }

  async authenticate(request) {
    const header = request.headers.get("Authorization") || "";
    if (!header.startsWith("Bearer ")) return null;
    const token = header.slice(7);
    if (!token || token.length > 256) return null;
    const result = await query(this.env,
      `SELECT c.id, c.username, c.role, c.active
       FROM auth_sessions s JOIN clinicians c ON c.username = s.username
       WHERE s.token_hash = $1 AND s.expires_at > now() AND c.active = true`,
      [tokenHash(token)]);
    const row = result.rows[0];
    return row ? { id: row.id, username: row.username, role: row.role, active: row.active } : null;
  }

  async logout(request) {
    const header = request.headers.get("Authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token || token.length > 256) return false;
    return withTransaction(this.env, async client => {
      const result = await client.query(
        "DELETE FROM auth_sessions WHERE token_hash = $1 RETURNING username", [tokenHash(token)]);
      const username = result.rows[0]?.username;
      if (username) await this.recordAuditWithClient(client, "LOGOUT", username, username, request);
      return Boolean(username);
    });
  }

  async deactivate(username, actor, request) {
    const normalized = String(username || "").trim().toLowerCase();
    if (normalized === actor.username) throw httpError("Administrators cannot deactivate their own account", 400);
    const result = await withTransaction(this.env, async client => {
      const accountResult = await client.query("SELECT * FROM clinicians WHERE username = $1 FOR UPDATE", [normalized]);
      const account = mapAccount(accountResult.rows[0]);
      if (!account) throw httpError("Clinician not found", 404);
      if (!account.active) return { username: normalized, active: false };
      if (account.role === "admin") {
        const admins = await client.query("SELECT username FROM clinicians WHERE active = true AND role = 'admin' FOR UPDATE");
        if (admins.rowCount <= 1) throw httpError("The last active administrator cannot be deactivated", 409);
      }
      await client.query("UPDATE clinicians SET active = false, deactivated_at = now(), deactivated_by = $2 WHERE username = $1",
        [normalized, actor.username]);
      await client.query("DELETE FROM auth_sessions WHERE username = $1", [normalized]);
      await this.recordAuditWithClient(client, "CLINICIAN_DEACTIVATED", actor.username, normalized, request);
      return { username: normalized, active: false };
    });
    return result;
  }
}
