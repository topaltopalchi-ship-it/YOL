import { Pool } from "pg";
import { randomUUID } from "node:crypto";

function mapPatient(row, assignedClinicians = []) {
  if (!row) return null;
  return { code: row.code, name: row.name, createdAt: new Date(row.created_at).toISOString(), assignedClinicians };
}

function mapSession(row) {
  if (!row) return null;
  return {
    id: row.id,
    playerCode: row.player_code,
    receivedAt: new Date(row.received_at).toISOString(),
    completed: row.completed,
    report: row.report
  };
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

export class PostgresStorage {
  constructor(pool) {
    if (!pool || typeof pool.query !== "function" || typeof pool.connect !== "function") {
      throw new TypeError("A PostgreSQL pool is required");
    }
    this.pool = pool;
  }

  static fromEnv(env = process.env) {
    const connectionString = String(env.DATABASE_URL || "").trim();
    if (!connectionString) throw new Error("DATABASE_URL is required for PostgreSQL storage");
    const sslMode = String(env.PGSSLMODE || "").toLowerCase();
    const ssl = sslMode === "disable" ? false
      : sslMode === "require" || sslMode === "verify-ca" || sslMode === "verify-full"
        ? { rejectUnauthorized: sslMode !== "require" }
        : undefined;
    const pool = new Pool({
      connectionString,
      ssl,
      max: Math.max(1, Math.min(20, Number(env.PGPOOL_MAX || 10))),
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      application_name: "yol-api"
    });
    return new PostgresStorage(pool);
  }

  async ping() {
    const result = await this.pool.query("SELECT 1 AS ok");
    return result.rows[0]?.ok === 1;
  }

  async close() {
    await this.pool.end();
  }

  async transaction(work) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch (_) {}
      throw error;
    } finally {
      client.release();
    }
  }

  async countAccounts(client = this.pool) {
    const result = await client.query("SELECT count(*)::int AS count FROM clinicians");
    return result.rows[0].count;
  }

  async getAccount(username, client = this.pool) {
    const result = await client.query("SELECT * FROM clinicians WHERE username = $1", [String(username).toLowerCase()]);
    return mapAccount(result.rows[0]);
  }

  async listAccounts() {
    const result = await this.pool.query("SELECT * FROM clinicians ORDER BY created_at, username");
    return result.rows.map(mapAccount);
  }

  async createAccountWithAudit(account, auditEntry) {
    return this.transaction(async client => {
      const result = await client.query(
        `INSERT INTO clinicians (id, username, role, active, created_at, created_by, password_salt, password_hash)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [account.id || randomUUID(), account.username, account.role, account.active !== false,
          account.createdAt || new Date().toISOString(), account.createdBy || "bootstrap", account.salt, account.passwordHash]
      );
      await this.insertAuditWithClient(client, auditEntry);
      return mapAccount(result.rows[0]);
    });
  }

  async createAccount(account) {
    const result = await this.pool.query(
      `INSERT INTO clinicians (id, username, role, active, created_at, created_by, password_salt, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [account.id || randomUUID(), account.username, account.role, account.active !== false,
        account.createdAt || new Date().toISOString(), account.createdBy || "bootstrap",
        account.salt, account.passwordHash]
    );
    return mapAccount(result.rows[0]);
  }

  async createInitialAdminWithAudit(account, auditEntry) {
    return this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('yol_initial_admin')::bigint)");
      if (await this.countAccounts(client) !== 0) {
        const error = new Error("Initial administrator has already been created");
        error.status = 409;
        throw error;
      }
      const result = await client.query(
        `INSERT INTO clinicians (id, username, role, active, created_at, created_by, password_salt, password_hash)
         VALUES ($1,$2,'admin',true,$3,'bootstrap',$4,$5) RETURNING *`,
        [account.id || randomUUID(), account.username, account.createdAt || new Date().toISOString(), account.salt, account.passwordHash]
      );
      await this.insertAuditWithClient(client, auditEntry);
      return mapAccount(result.rows[0]);
    });
  }

  async createInitialAdmin(account) {
    return this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('yol_initial_admin')::bigint)");
      const count = await this.countAccounts(client);
      if (count !== 0) {
        const error = new Error("Initial administrator has already been created");
        error.status = 409;
        throw error;
      }
      const result = await client.query(
        `INSERT INTO clinicians (id, username, role, active, created_at, created_by, password_salt, password_hash)
         VALUES ($1,$2,'admin',true,$3,'bootstrap',$4,$5) RETURNING *`,
        [account.id || randomUUID(), account.username, account.createdAt || new Date().toISOString(),
          account.salt, account.passwordHash]
      );
      return mapAccount(result.rows[0]);
    });
  }

  async deactivateAccountWithAudit(username, actorUsername, auditEntry) {
    return this.transaction(async client => {
      const accountResult = await client.query("SELECT * FROM clinicians WHERE username = $1 FOR UPDATE", [username]);
      const account = mapAccount(accountResult.rows[0]);
      if (!account) return null;
      if (account.username === actorUsername) {
        const error = new Error("Administrators cannot deactivate their own account");
        error.status = 400;
        throw error;
      }
      if (!account.active) return { username, active: false };
      if (account.role === "admin") {
        const admins = await client.query("SELECT username FROM clinicians WHERE active = true AND role = 'admin' FOR UPDATE");
        if (admins.rowCount <= 1) {
          const error = new Error("The last active administrator cannot be deactivated");
          error.status = 409;
          throw error;
        }
      }
      await client.query("UPDATE clinicians SET active = false, deactivated_at = now(), deactivated_by = $2 WHERE username = $1", [username, actorUsername]);
      await client.query("DELETE FROM auth_sessions WHERE username = $1", [username]);
      await this.insertAuditWithClient(client, auditEntry);
      return { username, active: false };
    });
  }

  async deactivateAccount(username, actorUsername) {
    return this.transaction(async client => {
      const accountResult = await client.query("SELECT * FROM clinicians WHERE username = $1 FOR UPDATE", [username]);
      const account = mapAccount(accountResult.rows[0]);
      if (!account) return null;
      if (account.username === actorUsername) {
        const error = new Error("Administrators cannot deactivate their own account");
        error.status = 400;
        throw error;
      }
      if (!account.active) return { username, active: false };
      if (account.role === "admin") {
        const admins = await client.query("SELECT username FROM clinicians WHERE active = true AND role = 'admin' FOR UPDATE");
        if (admins.rowCount <= 1) {
          const error = new Error("The last active administrator cannot be deactivated");
          error.status = 409;
          throw error;
        }
      }
      await client.query(
        "UPDATE clinicians SET active = false, deactivated_at = now(), deactivated_by = $2 WHERE username = $1",
        [username, actorUsername]
      );
      await client.query("DELETE FROM auth_sessions WHERE username = $1", [username]);
      return { username, active: false };
    });
  }

  async createAuthSessionWithAudit({ tokenHash, username, createdAt, expiresAt }, auditEntry) {
    return this.transaction(async client => {
      await client.query("DELETE FROM auth_sessions WHERE username = $1 OR expires_at <= now()", [username]);
      await client.query("INSERT INTO auth_sessions (token_hash, username, created_at, expires_at) VALUES ($1,$2,$3,$4)",
        [tokenHash, username, new Date(createdAt), new Date(expiresAt)]);
      await this.insertAuditWithClient(client, auditEntry);
      return true;
    });
  }

  async createAuthSession({ tokenHash, username, createdAt, expiresAt }) {
    return this.transaction(async client => {
      await client.query("DELETE FROM auth_sessions WHERE username = $1 OR expires_at <= now()", [username]);
      await client.query(
        "INSERT INTO auth_sessions (token_hash, username, created_at, expires_at) VALUES ($1,$2,$3,$4)",
        [tokenHash, username, new Date(createdAt), new Date(expiresAt)]
      );
      return true;
    });
  }

  async findAuthSession(tokenHash) {
    const result = await this.pool.query(
      `SELECT s.token_hash, s.username, s.created_at, s.expires_at,
              c.id, c.role, c.active
       FROM auth_sessions s JOIN clinicians c ON c.username = s.username
       WHERE s.token_hash = $1 AND s.expires_at > now() AND c.active = true`,
      [tokenHash]
    );
    return result.rows[0] ? {
      tokenHash: result.rows[0].token_hash,
      username: result.rows[0].username,
      createdAt: new Date(result.rows[0].created_at).getTime(),
      expiresAt: new Date(result.rows[0].expires_at).getTime(),
      account: { id: result.rows[0].id, username: result.rows[0].username, role: result.rows[0].role, active: result.rows[0].active }
    } : null;
  }

  async removeAuthSessionWithAudit(tokenHash, auditEntryFactory) {
    return this.transaction(async client => {
      const result = await client.query("DELETE FROM auth_sessions WHERE token_hash = $1 RETURNING username", [tokenHash]);
      const username = result.rows[0]?.username || null;
      if (username) await this.insertAuditWithClient(client, auditEntryFactory(username));
      return username;
    });
  }

  async removeAuthSession(tokenHash) {
    const result = await this.pool.query("DELETE FROM auth_sessions WHERE token_hash = $1 RETURNING username", [tokenHash]);
    return result.rows[0]?.username || null;
  }

  async insertAuditWithClient(client, entry) {
    await client.query(
      `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [entry.id || randomUUID(), entry.timestamp || new Date().toISOString(), entry.action,
        entry.actor || "anonymous", entry.target || null, entry.ip || "unknown",
        JSON.stringify(entry.details || {})]
    );
  }

  async addAudit(entry) {
    await this.pool.query(
      `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [entry.id || randomUUID(), entry.timestamp || new Date().toISOString(), entry.action,
        entry.actor || "anonymous", entry.target || null, entry.ip || "unknown",
        JSON.stringify(entry.details || {})]
    );
  }

  async listAudit(limit = 100) {
    const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100));
    const result = await this.pool.query(
      "SELECT id, occurred_at, action, actor, target, ip_address, details FROM audit_log ORDER BY occurred_at DESC LIMIT $1",
      [safeLimit]
    );
    return result.rows.map(row => ({
      id: row.id, timestamp: new Date(row.occurred_at).toISOString(), action: row.action,
      actor: row.actor, target: row.target, ip: row.ip_address, details: row.details
    }));
  }

  async createPatient(patient) {
    return this.transaction(async client => {
      const inserted = await client.query(
        "INSERT INTO patients (code, name, created_at) VALUES ($1,$2,$3) RETURNING *",
        [patient.code, patient.name, patient.createdAt || new Date().toISOString()]
      );
      const assigned = [...new Set(patient.assignedClinicians || [])];
      for (const username of assigned) {
        await client.query(
          "INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
          [patient.code, username, patient.createdBy || "system"]
        );
      }
      return mapPatient(inserted.rows[0], assigned);
    });
  }

  async createPatientWithAudit(patient, auditEntry) {
    return this.transaction(async client => {
      const inserted = await client.query(
        "INSERT INTO patients (code, name, created_at) VALUES ($1,$2,$3) RETURNING *",
        [patient.code, patient.name, patient.createdAt || new Date().toISOString()]
      );
      const assigned = [...new Set(patient.assignedClinicians || [])];
      for (const username of assigned) {
        await client.query(
          "INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
          [patient.code, username, patient.createdBy || "system"]
        );
      }
      await client.query(
        `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
        [auditEntry.id || randomUUID(), auditEntry.timestamp || new Date().toISOString(),
          auditEntry.action, auditEntry.actor || "anonymous", auditEntry.target || null,
          auditEntry.ip || "unknown", JSON.stringify(auditEntry.details || {})]
      );
      return mapPatient(inserted.rows[0], assigned);
    });
  }

  async getPatient(code) {
    const result = await this.pool.query(
      `SELECT p.*, COALESCE(array_agg(a.clinician_username) FILTER (WHERE a.clinician_username IS NOT NULL), ARRAY[]::text[]) AS assigned
       FROM patients p LEFT JOIN patient_assignments a ON a.patient_code = p.code
       WHERE p.code = $1 GROUP BY p.code`,
      [code]
    );
    return mapPatient(result.rows[0], result.rows[0]?.assigned || []);
  }

  async listPatients({ actor, search = "", limit = 100 } = {}) {
    const params = [String(search).toLowerCase(), Math.max(1, Math.min(500, Number(limit) || 100))];
    let access = "";
    if (actor?.role !== "admin") {
      params.push(actor?.username || "");
      access = "AND EXISTS (SELECT 1 FROM patient_assignments mine WHERE mine.patient_code = p.code AND mine.clinician_username = $3)";
    }
    const result = await this.pool.query(
      `SELECT p.*,
        CASE WHEN $1 = '' THEN true ELSE (lower(p.code) LIKE '%' || $1 || '%' OR lower(p.name) LIKE '%' || $1 || '%') END AS matches,
        COALESCE(array_agg(a.clinician_username) FILTER (WHERE a.clinician_username IS NOT NULL), ARRAY[]::text[]) AS assigned
       FROM patients p LEFT JOIN patient_assignments a ON a.patient_code = p.code
       WHERE 1=1 ${access}
       GROUP BY p.code
       HAVING CASE WHEN $1 = '' THEN true ELSE (lower(p.code) LIKE '%' || $1 || '%' OR lower(p.name) LIKE '%' || $1 || '%') END
       ORDER BY p.created_at DESC LIMIT $2`,
      params
    );
    return result.rows.map(row => mapPatient(row, actor?.role === "admin" ? row.assigned : []));
  }

  async assignPatient({ code, username, assigned, actorUsername }) {
    return this.transaction(async client => {
      const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR UPDATE", [code]);
      if (!patient.rowCount) return null;
      if (assigned) {
        await client.query(
          "INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3) ON CONFLICT (patient_code, clinician_username) DO NOTHING",
          [code, username, actorUsername]
        );
      } else {
        await client.query("DELETE FROM patient_assignments WHERE patient_code = $1 AND clinician_username = $2", [code, username]);
      }
      const result = await client.query(
        "SELECT clinician_username FROM patient_assignments WHERE patient_code = $1 ORDER BY clinician_username",
        [code]
      );
      return { code, assignedClinicians: result.rows.map(row => row.clinician_username) };
    });
  }

  async assignPatientWithAudit({ code, username, assigned, actorUsername, auditEntry }) {
    return this.transaction(async client => {
      const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR UPDATE", [code]);
      if (!patient.rowCount) return null;
      if (assigned) {
        await client.query(
          "INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3) ON CONFLICT (patient_code, clinician_username) DO NOTHING",
          [code, username, actorUsername]
        );
      } else {
        await client.query("DELETE FROM patient_assignments WHERE patient_code = $1 AND clinician_username = $2", [code, username]);
      }
      const result = await client.query(
        "SELECT clinician_username FROM patient_assignments WHERE patient_code = $1 ORDER BY clinician_username",
        [code]
      );
      await client.query(
        `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
        [auditEntry.id || randomUUID(), auditEntry.timestamp || new Date().toISOString(),
          auditEntry.action, auditEntry.actor || "anonymous", auditEntry.target || null,
          auditEntry.ip || "unknown", JSON.stringify(auditEntry.details || {})]
      );
      return { code, assignedClinicians: result.rows.map(row => row.clinician_username) };
    });
  }

  async upsertSession(record) {
    return this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [record.playerCode]);
      const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR KEY SHARE", [record.playerCode]);
      if (!patient.rowCount) {
        const error = new Error("Patient not found");
        error.status = 404;
        throw error;
      }
      const result = await client.query(
        `INSERT INTO assessment_sessions (id, player_code, received_at, completed, report)
         VALUES ($1,$2,$3,$4,$5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           player_code = EXCLUDED.player_code,
           received_at = EXCLUDED.received_at,
           completed = EXCLUDED.completed,
           report = EXCLUDED.report
         WHERE assessment_sessions.completed = false OR EXCLUDED.completed = true
         RETURNING id`,
        [record.id, record.playerCode, record.receivedAt || new Date().toISOString(),
          Boolean(record.completed), JSON.stringify(record.report)]
      );
      if (!result.rowCount) return { ok: true, id: record.id, preservedCompleted: true };
      return { ok: true, id: record.id, created: true };
    });
  }

  async deleteSessionWithAudit(id, { actor, requestIp = "unknown", reason }) {
    return this.transaction(async client => {
      const selected = await client.query(
        "SELECT id, player_code FROM assessment_sessions WHERE id = $1 FOR UPDATE", [id]);
      const row = selected.rows[0];
      if (!row) return false;
      const playerCode = row.player_code || null;
      const audit = async action => {
        await client.query(
          `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
           VALUES ($1, now(), $2, $3, $4, $5, $6::jsonb)`,
          [randomUUID(), action, actor || "anonymous", id, String(requestIp).slice(0, 80),
            JSON.stringify({ playerCode, reason })]);
      };
      await audit("SESSION_DELETE_REQUESTED");
      const deleted = await client.query(
        "DELETE FROM assessment_sessions WHERE id = $1 RETURNING id", [id]);
      if (!deleted.rowCount) return false;
      await audit("SESSION_DELETED");
      return true;
    });
  }

  async deletePatientDataWithAudit(code, { actor, requestIp = "unknown", reason }) {
    return this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [code]);
      const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR UPDATE", [code]);
      if (!patient.rowCount) return null;
      const sessions = await client.query(
        "SELECT id FROM assessment_sessions WHERE player_code = $1 FOR UPDATE", [code]);
      const deletedSessions = sessions.rowCount;
      const audit = async action => {
        await client.query(
          `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
           VALUES ($1, now(), $2, $3, $4, $5, $6::jsonb)`,
          [randomUUID(), action, actor || "anonymous", code, String(requestIp).slice(0, 80),
            JSON.stringify({ reason, deletedSessions })]);
      };
      await audit("PATIENT_DATA_DELETE_REQUESTED");
      await client.query("DELETE FROM assessment_sessions WHERE player_code = $1", [code]);
      const deleted = await client.query("DELETE FROM patients WHERE code = $1 RETURNING code", [code]);
      if (!deleted.rowCount) return null;
      await audit("PATIENT_DATA_DELETED");
      return { code, deletedSessions };
    });
  }

  async getSession(id) {
    const result = await this.pool.query("SELECT * FROM assessment_sessions WHERE id = $1", [id]);
    return mapSession(result.rows[0]);
  }

  async listSessions({ actor, patientCode = "", limit = 5000 } = {}) {
    const params = [Math.max(1, Math.min(5000, Number(limit) || 5000))];
    let where = "";
    if (actor?.role !== "admin") {
      params.push(actor?.username || "");
      where = "WHERE EXISTS (SELECT 1 FROM patient_assignments a WHERE a.patient_code = s.player_code AND a.clinician_username = $2)";
    }
    if (patientCode) {
      params.push(patientCode);
      where += where ? " AND " : "WHERE ";
      where += "s.player_code = $" + params.length;
    }
    const result = await this.pool.query(
      "SELECT * FROM assessment_sessions s " + where + " ORDER BY s.received_at DESC LIMIT $1",
      params
    );
    return result.rows.map(mapSession);
  }
}
