import { query, withTransaction } from "./db.js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { WorkerAuthService } from "./auth.js";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Vary": "Origin"
};

function json(status, body, origin = "") {
  const headers = new Headers(JSON_HEADERS);
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Bootstrap-Token");
  headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  return new Response(JSON.stringify(body), { status, headers });
}

async function readJson(request, maxBytes) {
  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    const error = new Error("Payload too large");
    error.status = 413;
    throw error;
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) {
    const error = new Error("Payload too large");
    error.status = 413;
    throw error;
  }
  try {
    const body = JSON.parse(raw || "{}");
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid JSON");
    return body;
  } catch {
    const error = new Error("Invalid JSON");
    error.status = 400;
    throw error;
  }
}

async function enforceLimit(binding, key) {
  if (!binding || typeof binding.limit !== "function") return "unavailable";
  try {
    const result = await binding.limit({ key });
    return result?.success ? "allowed" : "limited";
  } catch {
    return "unavailable";
  }
}

function requestIp(request) {
  return (request.headers.get("CF-Connecting-IP") || "unknown").slice(0, 80);
}

function authFailure(error, fallback, origin = "") {
  const status = Number.isInteger(error?.status) ? error.status : 500;
  if (status >= 500) {
    console.error(fallback, error?.message || "unknown error");
    return json(500, { error: fallback }, origin);
  }
  return json(status, { error: error.message || fallback }, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = String(env.CORS_ORIGIN || "");
    if (origin && (!allowedOrigin || allowedOrigin === "*" || origin !== allowedOrigin)) {
      return json(403, { error: "Origin not allowed" });
    }
    if (request.method === "OPTIONS") {
      if (origin && !allowedOrigin) return json(403, { error: "Origin not allowed" });
      return new Response(null, { status: 204, headers: {
        ...JSON_HEADERS,
        ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Bootstrap-Token",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS"
      }});
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      if (!env.HYPERDRIVE?.connectionString) {
        return json(503, { ok: false, error: "Database binding is not configured" }, origin);
      }
      try {
        await query(env, "SELECT 1");
        return json(200, { ok: true, storage: "postgres" }, origin);
      } catch (error) {
        console.error("YOL database health check failed:", error?.message || "unknown error");
        return json(503, { ok: false, error: "Database unavailable" }, origin);
      }
    }

    if (!url.pathname.startsWith("/api/")) {
      return json(404, { error: "Not found" }, origin);
    }

    const generalLimit = await enforceLimit(env.API_LIMITER, requestIp(request));
    if (generalLimit === "unavailable") {
      return json(503, { error: "API rate limiter is not configured" }, origin);
    }
    if (generalLimit === "limited") {
      return json(429, { error: "Too many requests" }, origin);
    }

    const auth = new WorkerAuthService(env);
    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      let body;
      try { body = await readJson(request, 5000); }
      catch (error) { return authFailure(error, "Invalid login request", origin); }
      const username = String(body.username || "").trim().toLowerCase().slice(0, 40);
      const loginLimit = await enforceLimit(env.LOGIN_LIMITER, username || "anonymous");
      if (loginLimit === "unavailable") {
        return json(503, { error: "Login rate limiter is not configured" }, origin);
      }
      if (loginLimit === "limited") {
        return json(429, { error: "Too many login attempts; try again later" }, origin);
      }
      try {
        const result = await auth.login({ username, password: body.password, request });
        return json(200, result, origin);
      } catch (error) {
        return authFailure(error, "Authentication storage is unavailable", origin);
      }
    }

    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      try {
        await auth.logout(request);
        return json(200, { ok: true }, origin);
      } catch (error) {
        return authFailure(error, "Authentication storage is unavailable", origin);
      }
    }

    if (url.pathname === "/api/auth/me" && request.method === "GET") {
      try {
        const actor = await auth.authenticate(request);
        return actor
          ? json(200, { user: actor }, origin)
          : json(401, { error: "Unauthorized" }, origin);
      } catch (error) {
        return authFailure(error, "Authentication storage is unavailable", origin);
      }
    }

    if (url.pathname === "/api/clinicians" && request.method === "GET") {
      try {
        const actor = await auth.authenticate(request);
        if (!actor || actor.role !== "admin") {
          return json(403, { error: "Administrator role required" }, origin);
        }
        return json(200, { clinicians: await auth.listClinicians() }, origin);
      } catch (error) {
        return authFailure(error, "Clinician storage is unavailable", origin);
      }
    }

    if (url.pathname.startsWith("/api/clinicians/") && request.method === "PATCH") {
      let username;
      try { username = decodeURIComponent(url.pathname.slice("/api/clinicians/".length)); }
      catch { return json(400, { error: "Invalid username" }, origin); }
      if (!username || username.includes("/")) {
        return json(400, { error: "Invalid username" }, origin);
      }
      try {
        const actor = await auth.authenticate(request);
        if (!actor || actor.role !== "admin") {
          return json(403, { error: "Administrator role required" }, origin);
        }
        const clinician = await auth.deactivate(username, actor, request);
        return json(200, { clinician }, origin);
      } catch (error) {
        return authFailure(error, "Clinician update failed", origin);
      }
    }

    if (url.pathname === "/api/audit" && request.method === "GET") {
      try {
        const actor = await auth.authenticate(request);
        if (!actor || actor.role !== "admin") {
          return json(403, { error: "Administrator role required" }, origin);
        }
        await auth.recordAudit("AUDIT_LOG_VIEWED", actor.username, null, request);
        return json(200, { entries: await auth.listAudit(url.searchParams.get("limit")) }, origin);
      } catch (error) {
        return authFailure(error, "Audit log is unavailable", origin);
      }
    }

    if (url.pathname === "/api/clinicians" && request.method === "POST") {
      let body;
      try { body = await readJson(request, 10000); }
      catch (error) { return authFailure(error, "Invalid account request", origin); }
      try {
        const actor = await auth.authenticate(request);
        const clinician = await auth.bootstrapOrCreate({
          username: body.username,
          password: body.password,
          role: body.role,
          adminToken: request.headers.get("X-Bootstrap-Token"),
          actor,
          request
        });
        return json(201, { clinician }, origin);
      } catch (error) {
        return authFailure(error, "Account storage is unavailable", origin);
      }
    }


    if (url.pathname === "/api/patients" && request.method === "POST") {
      let body;
      try { body = await readJson(request, 10000); }
      catch (error) { return authFailure(error, "Invalid patient request", origin); }
      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        const name = String(body.name || "").trim();
        let code = String(body.code || "").trim().toUpperCase();
        if (!name || name.length > 200) return json(400, { error: "Invalid patient name" }, origin);
        if (!code) code = "P-" + String(Math.floor(100000 + Math.random() * 900000));
        if (!/^[A-Z0-9_-]{4,64}$/.test(code)) return json(400, { error: "Invalid patient code" }, origin);
        const createdAt = new Date().toISOString();
        await withTransaction(env, async client => {
          await client.query("INSERT INTO patients (code, name, created_at) VALUES ($1,$2,$3)", [code, name, createdAt]);
          if (actor.role !== "admin") {
            await client.query(
              "INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3)",
              [code, actor.username, actor.username]
            );
          }
          await auth.recordAuditWithClient(client, "PATIENT_CREATED", actor.username, code, request);
        });
        const patient = { code, name, createdAt, assignedClinicians: actor.role === "admin" ? [] : [actor.username] };
        return json(201, { ok: true, patient }, origin);
      } catch (error) {
        if (error?.code === "23505") return json(409, { error: "Patient code already exists" }, origin);
        return authFailure(error, "Patient storage is unavailable", origin);
      }
    }

    if (url.pathname === "/api/patients" && request.method === "GET") {
      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        const search = String(url.searchParams.get("search") || "").trim().toLowerCase().slice(0, 200);
        const values = [search];
        let access = "";
        if (actor.role !== "admin") {
          values.push(actor.username);
          access = "AND EXISTS (SELECT 1 FROM patient_assignments mine WHERE mine.patient_code = p.code AND mine.clinician_username = $2)";
        }
        const result = await query(env,
          `SELECT p.code, p.name, p.created_at,
             COALESCE(array_agg(a.clinician_username) FILTER (WHERE a.clinician_username IS NOT NULL), ARRAY[]::text[]) AS assigned
           FROM patients p LEFT JOIN patient_assignments a ON a.patient_code = p.code
           WHERE ($1 = '' OR lower(p.code) LIKE '%' || $1 || '%' OR lower(p.name) LIKE '%' || $1 || '%')
             ${access}
           GROUP BY p.code ORDER BY p.created_at DESC LIMIT 100`, values);
        await auth.recordAudit("PATIENTS_LISTED", actor.username, null, request);
        const patients = result.rows.map(row => actor.role === "admin"
          ? { code: row.code, name: row.name, createdAt: new Date(row.created_at).toISOString(), assignedClinicians: row.assigned }
          : { code: row.code, name: row.name, createdAt: new Date(row.created_at).toISOString() });
        return json(200, { patients }, origin);
      } catch (error) {
        return authFailure(error, "Patient storage is unavailable", origin);
      }
    }

    if (url.pathname.startsWith("/api/patients/") && request.method === "DELETE") {
      let code;
      try { code = decodeURIComponent(url.pathname.slice("/api/patients/".length)); }
      catch { return json(400, { error: "Invalid patient code" }, origin); }
      if (!/^[A-Z0-9_-]{4,64}$/.test(code)) return json(400, { error: "Invalid patient code" }, origin);
      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        if (actor.role !== "admin") return json(403, { error: "Administrator access required" }, origin);
        const body = await readJson(request, 5000);
        const reason = typeof body.reason === "string" ? body.reason.trim() : "";
        if (reason.length < 8 || reason.length > 500) {
          return json(400, { error: "A deletion reason of 8 to 500 characters is required" }, origin);
        }
        const deleted = await withTransaction(env, async client => {
          await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [code]);
          const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR UPDATE", [code]);
          if (!patient.rowCount) return null;
          const sessions = await client.query(
            "SELECT id FROM assessment_sessions WHERE player_code = $1 FOR UPDATE", [code]);
          const deletedSessions = sessions.rowCount;
          const details = { reason, deletedSessions };
          await auth.recordAuditWithClient(client, "PATIENT_DATA_DELETE_REQUESTED",
            actor.username, code, request, details);
          await client.query("DELETE FROM assessment_sessions WHERE player_code = $1", [code]);
          const removed = await client.query("DELETE FROM patients WHERE code = $1 RETURNING code", [code]);
          if (!removed.rowCount) return null;
          await auth.recordAuditWithClient(client, "PATIENT_DATA_DELETED",
            actor.username, code, request, details);
          return { code, deletedSessions };
        });
        if (!deleted) return json(404, { error: "Patient not found" }, origin);
        return json(200, { ok: true, ...deleted, deleted: true }, origin);
      } catch (error) {
        return authFailure(error, "Patient data deletion failed", origin);
      }
    }

    if (url.pathname.startsWith("/api/patients/") && url.pathname.endsWith("/assignment") && request.method === "PATCH") {
      let code;
      try { code = decodeURIComponent(url.pathname.slice("/api/patients/".length, -"/assignment".length)); }
      catch { return json(400, { error: "Invalid patient code" }, origin); }
      if (!/^[A-Z0-9_-]{4,64}$/.test(code)) return json(400, { error: "Invalid patient code" }, origin);
      let body;
      try { body = await readJson(request, 5000); }
      catch (error) { return authFailure(error, "Invalid assignment request", origin); }
      try {
        const actor = await auth.authenticate(request);
        if (!actor || actor.role !== "admin") return json(403, { error: "Administrator role required" }, origin);
        const username = String(body.username || "").trim().toLowerCase();
        const assigned = body.assigned !== false;
        const clinician = await query(env,
          "SELECT username FROM clinicians WHERE username = $1 AND active = true AND role = 'clinician'", [username]);
        if (!clinician.rowCount) return json(404, { error: "Active clinician not found" }, origin);
        const result = await withTransaction(env, async client => {
          const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR UPDATE", [code]);
          if (!patient.rowCount) return null;
          if (assigned) {
            await client.query(
              "INSERT INTO patient_assignments (patient_code, clinician_username, assigned_by) VALUES ($1,$2,$3) ON CONFLICT (patient_code, clinician_username) DO NOTHING",
              [code, username, actor.username]);
          } else {
            await client.query("DELETE FROM patient_assignments WHERE patient_code = $1 AND clinician_username = $2", [code, username]);
          }
          const assignments = await client.query(
            "SELECT clinician_username FROM patient_assignments WHERE patient_code = $1 ORDER BY clinician_username", [code]);
          await auth.recordAuditWithClient(client, assigned ? "PATIENT_ASSIGNED" : "PATIENT_UNASSIGNED",
            actor.username, code, request, { clinician: username });
          return { code, assignedClinicians: assignments.rows.map(row => row.clinician_username) };
        });
        if (!result) return json(404, { error: "Patient not found" }, origin);
        return json(200, { patient: result }, origin);
      } catch (error) {
        return authFailure(error, "Patient assignment storage is unavailable", origin);
      }
    }

    if (url.pathname === "/api/session-upload-grants" && request.method === "POST") {
      let body;
      try { body = await readJson(request, 5000); }
      catch (error) { return authFailure(error, "Invalid upload grant request", origin); }

      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        // Deliberately restrict issuance to assigned clinicians. Admin-wide issuance
        // is not enabled until a separately audited workflow is approved.
        if (actor.role !== "clinician") {
          return json(403, { error: "Assigned clinician role required" }, origin);
        }

        const patientCode = String(body.patientCode || "").trim().toUpperCase();
        const sessionId = String(body.sessionId || "").trim();
        if (!/^[A-Z0-9_-]{4,64}$/.test(patientCode)) {
          return json(400, { error: "Invalid patient code" }, origin);
        }
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) {
          return json(400, { error: "Invalid session ID" }, origin);
        }
        if (body.consentExpected !== true) {
          return json(400, { error: "Explicit upload consent is required before grant issuance" }, origin);
        }

        const grant = randomBytes(32).toString("base64url");
        const tokenHash = createHash("sha256").update(grant).digest("hex");
        const grantId = randomUUID();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await withTransaction(env, async client => {
          const clinician = await client.query(
            "SELECT username FROM clinicians WHERE username = $1 AND active = true AND role = 'clinician' FOR SHARE",
            [actor.username]);
          if (!clinician.rowCount) {
            const error = new Error("Active clinician account required");
            error.status = 403;
            throw error;
          }
          const patient = await client.query(
            "SELECT code FROM patients WHERE code = $1 FOR KEY SHARE", [patientCode]);
          if (!patient.rowCount) {
            const error = new Error("Patient not found");
            error.status = 404;
            throw error;
          }
          const assignment = await client.query(
            "SELECT 1 FROM patient_assignments WHERE patient_code = $1 AND clinician_username = $2 FOR KEY SHARE",
            [patientCode, actor.username]);
          if (!assignment.rowCount) {
            const error = new Error("Patient is not assigned to this clinician");
            error.status = 403;
            throw error;
          }
          await client.query(
            `UPDATE session_upload_grants
             SET revoked_at = now()
             WHERE session_id = $1 AND consumed_at IS NULL
               AND revoked_at IS NULL AND expires_at <= now()`,
            [sessionId]);
          await client.query(
            `INSERT INTO session_upload_grants
              (id, token_hash, patient_code, session_id, issued_to_username, created_at, expires_at, consent_expected)
             VALUES ($1,$2,$3,$4,$5,now(),$6,true)`,
            [grantId, tokenHash, patientCode, sessionId, actor.username, expiresAt]);
          await auth.recordAuditWithClient(client, "SESSION_UPLOAD_GRANT_ISSUED",
            actor.username, grantId, request, { patientCode, sessionId, expiresAt: expiresAt.toISOString() });
        });
        return json(201, {
          ok: true, grant, grantId, patientCode, sessionId,
          expiresAt: expiresAt.toISOString()
        }, origin);
      } catch (error) {
        if (error?.code === "23505") {
          return json(409, { error: "An active grant already exists for this session" }, origin);
        }
        return authFailure(error, "Upload grant issuance failed", origin);
      }
    }

    if (url.pathname === "/api/sessions" && request.method === "POST") {
      const expected = String(env.AUTHOR_TOKEN || "");
      const suppliedHeader = request.headers.get("Authorization") || "";
      const supplied = suppliedHeader.startsWith("Bearer ") ? suppliedHeader.slice(7) : "";
      const a = new TextEncoder().encode(supplied);
      const b = new TextEncoder().encode(expected);
      let tokenMatches = a.length > 0 && a.length === b.length;
      if (tokenMatches) {
        let diff = 0;
        for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
        tokenMatches = diff === 0;
      }
      if (!expected || expected.length < 32 || !tokenMatches) {
        return json(401, { error: "Unauthorized" }, origin);
      }
      let payload;
      try { payload = await readJson(request, 2_000_000); }
      catch (error) { return authFailure(error, "Invalid session request", origin); }
      const report = payload.report;
      if (!report || typeof report !== "object" || typeof report.sessionId !== "string" ||
          !report.sessionId.length || report.sessionId.length > 128 ||
          typeof report.playerCode !== "string" || !report.playerCode.length ||
          report.playerCode.length > 128 || !Array.isArray(report.events) || report.events.length > 10000) {
        return json(400, { error: "Invalid session report" }, origin);
      }
      try {
        const id = report.sessionId;
        const playerCode = report.playerCode;
        const completed = Boolean(payload.completed);
        const receivedAt = new Date().toISOString();
        const result = await withTransaction(env, async client => {
          await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [playerCode]);
          const patient = await client.query("SELECT code FROM patients WHERE code = $1 FOR KEY SHARE", [playerCode]);
          if (!patient.rowCount) {
            const error = new Error("Patient not found");
            error.status = 404;
            throw error;
          }
          return client.query(
            `INSERT INTO assessment_sessions (id, player_code, received_at, completed, report)
             VALUES ($1,$2,$3,$4,$5::jsonb)
             ON CONFLICT (id) DO UPDATE SET
               player_code = EXCLUDED.player_code,
               received_at = EXCLUDED.received_at,
               completed = EXCLUDED.completed,
               report = EXCLUDED.report
             WHERE assessment_sessions.completed = false OR EXCLUDED.completed = true
             RETURNING id`,
            [id, playerCode, receivedAt, completed, JSON.stringify(report)]);
        });
        if (!result.rowCount) return json(200, { ok: true, id, preservedCompleted: true }, origin);
        return json(201, { ok: true, id, created: true }, origin);
      } catch (error) {
        return authFailure(error, "Session storage is unavailable", origin);
      }
    }

    if (url.pathname === "/api/sessions" && request.method === "GET") {
      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        const patientCode = String(url.searchParams.get("patientCode") || "").trim();
        const values = [];
        let where = "";
        if (actor.role !== "admin") {
          values.push(actor.username);
          where = "WHERE EXISTS (SELECT 1 FROM patient_assignments a WHERE a.patient_code = s.player_code AND a.clinician_username = $1)";
        }
        if (patientCode) {
          values.push(patientCode);
          where += where ? " AND " : "WHERE ";
          where += "s.player_code = $" + values.length;
        }
        values.push(5000);
        const result = await query(env,
          "SELECT s.id, s.player_code, s.received_at, s.completed, s.report FROM assessment_sessions s " +
          where + " ORDER BY s.received_at DESC LIMIT $" + values.length, values);
        await auth.recordAudit("SESSIONS_LISTED", actor.username, null, request);
        const sessions = result.rows.map(row => {
          const report = row.report || {};
          return {
            id: row.id, playerCode: row.player_code,
            receivedAt: new Date(row.received_at).toISOString(), completed: row.completed,
            sessionId: report.sessionId,
            eventCount: report.eventCount, sessionDurationMs: report.sessionDurationMs,
            completedRooms: report.completedRooms, path: report.path
          };
        });
        return json(200, { sessions }, origin);
      } catch (error) {
        return authFailure(error, "Session storage is unavailable", origin);
      }
    }

    if (url.pathname.startsWith("/api/sessions/") && request.method === "DELETE") {
      let id;
      try { id = decodeURIComponent(url.pathname.slice("/api/sessions/".length)); }
      catch { return json(400, { error: "Invalid session ID" }, origin); }
      if (!id || id.includes("/")) return json(400, { error: "Invalid session ID" }, origin);
      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        if (actor.role !== "admin") return json(403, { error: "Administrator access required" }, origin);
        const body = await readJson(request, 5000);
        const reason = typeof body.reason === "string" ? body.reason.trim() : "";
        if (reason.length < 8 || reason.length > 500) {
          return json(400, { error: "A deletion reason of 8 to 500 characters is required" }, origin);
        }
        const deleted = await withTransaction(env, async client => {
          const selected = await client.query(
            "SELECT id, player_code FROM assessment_sessions WHERE id = $1 FOR UPDATE", [id]);
          const row = selected.rows[0];
          if (!row) return false;
          const ip = (request.headers.get("CF-Connecting-IP") || "unknown").slice(0, 80);
          const audit = async action => {
            await client.query(
              `INSERT INTO audit_log (id, occurred_at, action, actor, target, ip_address, details)
               VALUES ($1, now(), $2, $3, $4, $5, $6::jsonb)`,
              [crypto.randomUUID(), action, actor.username, id, ip,
                JSON.stringify({ playerCode: row.player_code || null, reason })]);
          };
          await audit("SESSION_DELETE_REQUESTED");
          const result = await client.query(
            "DELETE FROM assessment_sessions WHERE id = $1 RETURNING id", [id]);
          if (!result.rowCount) return false;
          await audit("SESSION_DELETED");
          return true;
        });
        if (!deleted) return json(404, { error: "Not found" }, origin);
        return json(200, { ok: true, id, deleted: true }, origin);
      } catch (error) {
        return authFailure(error, "Session deletion failed", origin);
      }
    }

    if (url.pathname.startsWith("/api/sessions/") && request.method === "GET") {
      let id;
      try { id = decodeURIComponent(url.pathname.slice("/api/sessions/".length)); }
      catch { return json(400, { error: "Invalid session ID" }, origin); }
      if (!id || id.includes("/")) return json(400, { error: "Invalid session ID" }, origin);
      try {
        const actor = await auth.authenticate(request);
        if (!actor) return json(401, { error: "Unauthorized" }, origin);
        const result = await query(env, "SELECT * FROM assessment_sessions WHERE id = $1", [id]);
        const row = result.rows[0];
        if (!row) return json(404, { error: "Not found" }, origin);
        if (actor.role !== "admin") {
          const access = await query(env,
            "SELECT 1 FROM patient_assignments WHERE patient_code = $1 AND clinician_username = $2",
            [row.player_code, actor.username]);
          if (!access.rowCount) {
            await auth.recordAudit("SESSION_REPORT_ACCESS_DENIED", actor.username, id, request, {
              reason: "patient_assignment_missing"
            });
            return json(404, { error: "Not found" }, origin);
          }
        }
        await auth.recordAudit("SESSION_REPORT_VIEWED", actor.username, id, request, { playerCode: row.player_code });
        return json(200, {
          id: row.id, playerCode: row.player_code,
          receivedAt: new Date(row.received_at).toISOString(),
          completed: row.completed, report: row.report
        }, origin);
      } catch (error) {
        return authFailure(error, "Session storage is unavailable", origin);
      }
    }

    return json(503, {
      error: "YOL Worker API migration is incomplete",
      code: "API_MIGRATION_PENDING"
    }, origin);
  }
};
