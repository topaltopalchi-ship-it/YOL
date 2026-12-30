import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AuthService } from "./auth.js";
import { PostgresStorage } from "./storage/postgres.js";
import { PostgresAuthService } from "./postgres-auth.js";
import { sendWebhook } from "./webhooks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, "data");
const dataFile = path.join(dataDir, "sessions.json");
const patientsFile = path.join(dataDir, "patients.json");
const PORT = Number(process.env.PORT || 8787);
const AUTHOR_TOKEN = process.env.AUTHOR_TOKEN || "";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";
const NODE_ENV = String(process.env.NODE_ENV || "development").toLowerCase();
const STORAGE_DRIVER = String(process.env.STORAGE_DRIVER || "json").toLowerCase();
if (!["json", "postgres"].includes(STORAGE_DRIVER)) throw new Error("STORAGE_DRIVER must be either json or postgres");
const storage = STORAGE_DRIVER === "postgres" ? PostgresStorage.fromEnv() : null;

if (NODE_ENV === "production") {
  if (!AUTHOR_TOKEN) throw new Error("AUTHOR_TOKEN must be configured in production");
  if (!ADMIN_TOKEN) throw new Error("ADMIN_TOKEN must be configured in production");
  if (AUTHOR_TOKEN.length < 32) throw new Error("AUTHOR_TOKEN must be at least 32 characters in production");
  if (ADMIN_TOKEN.length < 32) throw new Error("ADMIN_TOKEN must be at least 32 characters in production");
  if (AUTHOR_TOKEN === ADMIN_TOKEN) throw new Error("AUTHOR_TOKEN and ADMIN_TOKEN must be different in production");
  if (!CORS_ORIGIN || CORS_ORIGIN === "*") throw new Error("CORS_ORIGIN must be an exact origin in production");
}

if (!storage) {
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  fs.chmodSync(dataDir, 0o700);
}

function ensurePrivateJsonFile(file) {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, "[]", { encoding: "utf8", mode: 0o600 });
  }
  // Tighten permissions on pre-existing files as well as newly created files.
  fs.chmodSync(file, 0o600);
}

if (!storage) {
  ensurePrivateJsonFile(dataFile);
  ensurePrivateJsonFile(patientsFile);
}
const authService = storage
  ? new PostgresAuthService({ storage, adminToken: ADMIN_TOKEN })
  : new AuthService({ dataDir, adminToken: ADMIN_TOKEN });

function readArrayFile(file, label) {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!Array.isArray(value)) throw new Error("Stored data must be a JSON array");
    return value;
  } catch (error) {
    const failure = new Error("Unable to safely read " + label + " storage", { cause: error });
    failure.code = "STORAGE_READ_FAILURE";
    throw failure;
  }
}

function readSessions() {
  return readArrayFile(dataFile, "session");
}

function readPatients() {
  return readArrayFile(patientsFile, "patient");
}

function writePatients(items) {
  const tempFile = patientsFile + ".tmp";
  fs.writeFileSync(tempFile, JSON.stringify(items, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tempFile, patientsFile);
  fs.chmodSync(patientsFile, 0o600);
}

function writeSessions(items) {
  const tempFile = dataFile + ".tmp";
  fs.writeFileSync(tempFile, JSON.stringify(items, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tempFile, dataFile);
  fs.chmodSync(dataFile, 0o600);
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let settled = false;
    req.on("data", chunk => {
      if (settled) return;
      raw += chunk.toString("utf8");
      if (Buffer.byteLength(raw, "utf8") > maxBytes) {
        settled = true;
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.resume();
      }
    });
    req.on("end", () => {
      if (settled) return;
      try {
        const body = JSON.parse(raw || "{}");
        if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid JSON");
        resolve(body);
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", error => {
      if (!settled) reject(error);
    });
  });
}

function isValidSessionReport(report) {
  return Boolean(
    report &&
    typeof report === "object" &&
    typeof report.sessionId === "string" &&
    report.sessionId.length > 0 &&
    report.sessionId.length <= 128 &&
    typeof report.playerCode === "string" &&
    report.playerCode.length > 0 &&
    report.playerCode.length <= 128 &&
    Array.isArray(report.events) &&
    report.events.length <= 10000
  );
}

function hasBearerToken(req, expectedToken) {
  if (!expectedToken) return false;
  const header = String(req.headers.authorization || "");
  if (!header.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7), "utf8");
  const expected = Buffer.from(expectedToken, "utf8");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function ingestAuthorized(req) {
  if (!AUTHOR_TOKEN) return NODE_ENV !== "production";
  return hasBearerToken(req, AUTHOR_TOKEN);
}

const requestWindows = new Map();
const loginWindows = new Map();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 120;
const LOGIN_LIMIT_WINDOW_MS = 15 * 60_000;
const LOGIN_LIMIT_MAX_ATTEMPTS = 10;

function isLoginRateLimited(req) {
  const now = Date.now();
  const key = String(req.socket?.remoteAddress || "unknown");
  let window = loginWindows.get(key);
  if (!window || now - window.startedAt >= LOGIN_LIMIT_WINDOW_MS) {
    window = { startedAt: now, count: 0 };
    loginWindows.set(key, window);
  }
  window.count += 1;
  if (loginWindows.size > 10_000) {
    for (const [address, item] of loginWindows) {
      if (now - item.startedAt >= LOGIN_LIMIT_WINDOW_MS) loginWindows.delete(address);
    }
  }
  return window.count > LOGIN_LIMIT_MAX_ATTEMPTS;
}

function isRateLimited(req) {
  const now = Date.now();
  const key = String(req.socket?.remoteAddress || "unknown");
  let window = requestWindows.get(key);
  if (!window || now - window.startedAt >= RATE_LIMIT_WINDOW_MS) {
    window = { startedAt: now, count: 0 };
    requestWindows.set(key, window);
  }
  window.count += 1;
  if (requestWindows.size > 10_000) {
    for (const [address, item] of requestWindows) {
      if (now - item.startedAt >= RATE_LIMIT_WINDOW_MS) requestWindows.delete(address);
    }
  }
  return window.count > RATE_LIMIT_MAX_REQUESTS;
}

function send(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Access-Control-Allow-Origin": CORS_ORIGIN,
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Bootstrap-Token",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS"
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  try {
  const origin = String(req.headers.origin || "");
  if (origin && CORS_ORIGIN !== "*" && origin !== CORS_ORIGIN) {
    return send(res, 403, { error: "Origin not allowed" });
  }
  if (req.method === "OPTIONS") return send(res, 204, {});

  let pathname;
  try { pathname = new URL(req.url || "/", "http://localhost").pathname; }
  catch { return send(res, 400, { error: "Invalid request URL" }); }
  if (pathname.startsWith("/api/") && pathname !== "/api/health" && isRateLimited(req)) {
    return send(res, 429, { error: "Too many requests" });
  }
  if (pathname === "/api/health" && req.method === "GET") {
    if (storage && !(await storage.ping())) return send(res, 503, { ok: false });
    return send(res, 200, { ok: true, storage: STORAGE_DRIVER });
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    if (isLoginRateLimited(req)) return send(res, 429, { error: "Too many login attempts; try again later" });
    let raw = "";
    let tooLarge = false;
    req.on("data", chunk => {
      if (tooLarge) return;
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > 5000) {
        tooLarge = true;
        raw = "";
        req.resume();
        send(res, 413, { error: "Payload too large" });
      }
    });
    req.on("end", async () => {
      if (tooLarge) return;
      try {
        const body = JSON.parse(raw || "{}");
        const result = await authService.login({ username: body.username, password: body.password, req });
        return send(res, 200, result);
      } catch (error) {
        if (error?.code === "AUTH_STORAGE_FAILURE") return send(res, 500, { error: error.message });
        if (storage && !error.status) {
          console.error("PostgreSQL login failed:", error);
          return send(res, 500, { error: "Authentication storage is unavailable" });
        }
        return send(res, error.status || 400, { error: error.message || "Login failed" });
      }
    });
    return;
  }

  if (pathname === "/api/auth/logout" && req.method === "POST") {
    await authService.logout(req);
    return send(res, 200, { ok: true });
  }

  if (pathname === "/api/auth/me" && req.method === "GET") {
    const actor = await authService.authenticate(req);
    return actor ? send(res, 200, { user: actor }) : send(res, 401, { error: "Unauthorized" });
  }

  if (pathname === "/api/clinicians" && req.method === "POST") {
    let raw = "";
    let tooLarge = false;
    req.on("data", chunk => {
      if (tooLarge) return;
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > 10000) {
        tooLarge = true;
        raw = "";
        req.resume();
        send(res, 413, { error: "Payload too large" });
      }
    });
    req.on("end", async () => {
      if (tooLarge) return;
      try {
        const body = JSON.parse(raw || "{}");
        const actor = await authService.authenticate(req);
        const account = await authService.bootstrapOrCreate({
          username: body.username, password: body.password, role: body.role,
          adminToken: req.headers["x-bootstrap-token"], actor, req
        });
        return send(res, 201, { clinician: account });
      } catch (error) {
        if (error?.code === "AUTH_STORAGE_FAILURE") return send(res, 500, { error: error.message });
        if (storage && !error.status) {
          console.error("PostgreSQL account creation failed:", error);
          return send(res, 500, { error: "Account storage is unavailable" });
        }
        return send(res, error.status || 400, { error: error.message || "Account creation failed" });
      }
    });
    return;
  }

  if (pathname === "/api/clinicians" && req.method === "GET") {
    const actor = await authService.authenticate(req);
    if (!actor || actor.role !== "admin") return send(res, 403, { error: "Administrator role required" });
    return send(res, 200, { clinicians: await authService.listClinicians() });
  }

  if (pathname.startsWith("/api/clinicians/") && req.method === "PATCH") {
    const actor = await authService.authenticate(req);
    if (!actor || actor.role !== "admin") return send(res, 403, { error: "Administrator role required" });
    let username;
    try { username = decodeURIComponent(pathname.slice("/api/clinicians/".length)); }
    catch { return send(res, 400, { error: "Invalid username" }); }
    try {
      const result = await authService.deactivate(username, actor, req);
      return send(res, 200, { clinician: result });
    } catch (error) {
      return send(res, error.status || 500, { error: error.message || "Account update failed" });
    }
  }

  if (pathname === "/api/audit" && req.method === "GET") {
    const actor = await authService.authenticate(req);
    if (!actor || actor.role !== "admin") return send(res, 403, { error: "Administrator role required" });
    const url = new URL(req.url, "http://localhost");
    await authService.recordAudit("AUDIT_LOG_VIEWED", actor.username, null, req);
    return send(res, 200, { entries: await authService.listAudit(url.searchParams.get("limit")) });
  }

  if (pathname === "/api/sessions" && req.method === "POST") {
    if (!ingestAuthorized(req)) return send(res, 401, { error: "Unauthorized" });
    const MAX_BODY_BYTES = 2_000_000;
    const contentLength = Number(req.headers["content-length"] || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      req.resume();
      return send(res, 413, { error: "Payload too large" });
    }

    let raw = "";
    let tooLarge = false;
    req.on("data", chunk => {
      if (tooLarge) return;
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
        tooLarge = true;
        raw = "";
        req.resume();
        send(res, 413, { error: "Payload too large" });
      }
    });
    req.on("end", async () => {
      if (tooLarge) return;
      try {
        const payload = JSON.parse(raw);
        if (!isValidSessionReport(payload?.report)) {
          return send(res, 400, { error: "Invalid session report" });
        }

        const report = payload.report;
        const record = {
          id: report.sessionId,
          playerCode: report.playerCode,
          receivedAt: new Date().toISOString(),
          completed: Boolean(payload.completed),
          report
        };
        if (storage) {
          const result = await storage.upsertSession(record);
          if (!result.preservedCompleted) {
            await sendWebhook("session.received", {
              sessionId: record.id,
              playerCode: record.playerCode,
              receivedAt: record.receivedAt,
              completed: record.completed
            }, record.id);
          }
          return send(res, result.preservedCompleted ? 200 : 201, result);
        }

        const sessions = readSessions();
        const index = sessions.findIndex(item => item.id === record.id);
        if (index >= 0) {
          const existing = sessions[index];
          if (existing.completed && !record.completed) {
            return send(res, 200, { ok: true, id: record.id, preservedCompleted: true });
          }
          sessions[index] = record;
        } else {
          sessions.push(record);
        }
        writeSessions(sessions.slice(-5000));
        await sendWebhook("session.received", {
          sessionId: record.id,
          playerCode: record.playerCode,
          receivedAt: record.receivedAt,
          completed: record.completed
        }, record.id);
        return send(res, 201, { ok: true, id: record.id });
      } catch (error) {
        if (error instanceof SyntaxError) return send(res, 400, { error: "Invalid JSON" });
        if (error?.code === "STORAGE_READ_FAILURE") {
          console.error(error.message);
          return send(res, 500, { error: "Stored session data is unavailable; no data was overwritten" });
        }
        if (storage && error?.status === 404) {
          return send(res, 404, { error: "Patient not found" });
        }
        if (storage) {
          console.error("PostgreSQL session write failed:", error);
          return send(res, 500, { error: "Session storage is unavailable" });
        }
        return send(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }

  if (pathname === "/api/patients" && req.method === "POST") {
    const actor = await authService.authenticate(req);
    if (!actor) return send(res, 401, { error: "Unauthorized" });
    const MAX_PATIENT_BODY_BYTES = 10_000;
    let raw = "";
    let tooLarge = false;
    req.on("data", chunk => {
      if (tooLarge) return;
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > MAX_PATIENT_BODY_BYTES) {
        tooLarge = true;
        raw = "";
        req.resume();
        send(res, 413, { error: "Payload too large" });
      }
    });
    req.on("end", async () => {
      if (tooLarge) return;
      try {
        const body = JSON.parse(raw || "{}");
        const name = String(body.name || "").trim();
        let code = String(body.code || "").trim().toUpperCase();
        if (!name || name.length > 200) return send(res, 400, { error: "Invalid patient name" });
        if (!code) code = "P-" + Math.floor(100000 + Math.random() * 900000);
        if (!/^[A-Z0-9_-]{4,64}$/.test(code)) return send(res, 400, { error: "Invalid patient code" });
        const patient = {
          code, name, createdAt: new Date().toISOString(),
          assignedClinicians: actor.role === "admin" ? [] : [actor.username],
          createdBy: actor.username
        };
        if (storage) {
          if (await storage.getPatient(code)) return send(res, 409, { error: "Patient code already exists" });
          await storage.createPatientWithAudit(patient, {
            action: "PATIENT_CREATED", actor: actor.username, target: code,
            ip: String(req.socket?.remoteAddress || "unknown").slice(0, 80)
          });
        } else {
          const patients = readPatients();
          if (patients.some(p => p.code === code)) return send(res, 409, { error: "Patient code already exists" });
          patients.push(patient); writePatients(patients.slice(-10000));
        }
        if (!storage) await authService.recordAudit("PATIENT_CREATED", actor.username, code, req);
        await sendWebhook("patient.created", {
          code: patient.code,
          createdAt: patient.createdAt,
          createdBy: patient.createdBy
        });
        return send(res, 201, { ok: true, patient });
      } catch (error) {
        if (error instanceof SyntaxError) return send(res, 400, { error: "Invalid JSON" });
        if (error?.code === "STORAGE_READ_FAILURE") {
          console.error(error.message);
          return send(res, 500, { error: "Stored patient data is unavailable; no data was overwritten" });
        }
        if (error?.code === "23505") return send(res, 409, { error: "Patient code already exists" });
        if (storage) {
          console.error("PostgreSQL patient write failed:", error);
          return send(res, 500, { error: "Patient storage is unavailable" });
        }
        return send(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }

  if (pathname === "/api/patients" && req.method === "GET") {
    const actor = await authService.authenticate(req);
    if (!actor) return send(res, 401, { error: "Unauthorized" });
    await authService.recordAudit("PATIENTS_LISTED", actor.username, null, req);
    const url = new URL(req.url, "http://localhost");
    const search = String(url.searchParams.get("search") || "").trim().toLowerCase();
    if (storage) {
      const patients = await storage.listPatients({ actor, search, limit: 100 });
      return send(res, 200, { patients: patients.map(({ code, name, createdAt, assignedClinicians }) => actor.role === "admin"
        ? { code, name, createdAt, assignedClinicians }
        : { code, name, createdAt }) });
    }
    const patients = readPatients().filter(p =>
      (actor.role === "admin" || (Array.isArray(p.assignedClinicians) && p.assignedClinicians.includes(actor.username))) &&
      (!search || String(p.code).toLowerCase().includes(search) || String(p.name).toLowerCase().includes(search))
    ).map(({ code, name, createdAt, assignedClinicians }) => actor.role === "admin"
      ? { code, name, createdAt, assignedClinicians: Array.isArray(assignedClinicians) ? assignedClinicians : [] }
      : { code, name, createdAt }
    );
    return send(res, 200, { patients: patients.slice(-100) });
  }

  if (pathname.startsWith("/api/patients/") && req.method === "DELETE") {
    const actor = await authService.authenticate(req);
    if (!actor) return send(res, 401, { error: "Unauthorized" });
    if (actor.role !== "admin") return send(res, 403, { error: "Administrator access required" });
    let code;
    try { code = decodeURIComponent(pathname.slice("/api/patients/".length)); }
    catch { return send(res, 400, { error: "Invalid patient code" }); }
    if (!/^[A-Z0-9_-]{4,64}$/.test(code)) return send(res, 400, { error: "Invalid patient code" });
    let deletionBody;
    try { deletionBody = await readJsonBody(req, 5000); }
    catch (error) {
      return send(res, error.status || 400, {
        error: error.status === 413 ? "Payload too large" : "Invalid deletion request"
      });
    }
    const reason = typeof deletionBody.reason === "string" ? deletionBody.reason.trim() : "";
    if (reason.length < 8 || reason.length > 500) {
      return send(res, 400, { error: "A deletion reason of 8 to 500 characters is required" });
    }
    if (!storage || typeof storage.deletePatientDataWithAudit !== "function") {
      return send(res, 503, {
        error: "Patient-wide deletion requires transactional PostgreSQL storage",
        code: "POSTGRES_STORAGE_REQUIRED"
      });
    }
    const deleted = await storage.deletePatientDataWithAudit(code, {
      actor: actor.username,
      requestIp: req.socket?.remoteAddress || "unknown",
      reason
    });
    if (!deleted) return send(res, 404, { error: "Patient not found" });
    return send(res, 200, { ok: true, ...deleted, deleted: true });
  }

  if (pathname.startsWith("/api/patients/") && pathname.endsWith("/assignment") && req.method === "PATCH") {
    const actor = await authService.authenticate(req);
    if (!actor || actor.role !== "admin") return send(res, 403, { error: "Administrator role required" });
    const encodedCode = pathname.slice("/api/patients/".length, -"/assignment".length);
    let code;
    try { code = decodeURIComponent(encodedCode); }
    catch { return send(res, 400, { error: "Invalid patient code" }); }
    if (!/^[A-Z0-9_-]{4,64}$/.test(code)) return send(res, 400, { error: "Invalid patient code" });
    let raw = "";
    let tooLarge = false;
    req.on("data", chunk => {
      if (tooLarge) return;
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > 5000) {
        tooLarge = true;
        raw = "";
        req.resume();
        send(res, 413, { error: "Payload too large" });
      }
    });
    req.on("end", async () => {
      if (tooLarge) return;
      try {
        const body = JSON.parse(raw || "{}");
        const username = String(body.username || "").trim().toLowerCase();
        const assigned = body.assigned !== false;
        const accounts = storage ? await storage.listAccounts() : authService.accounts();
        const clinician = accounts.find(item => item.username === username && item.active && item.role === "clinician");
        if (!clinician) return send(res, 404, { error: "Active clinician not found" });
        if (storage) {
          const patient = await storage.getPatient(code);
          if (!patient) return send(res, 404, { error: "Patient not found" });
          const result = await storage.assignPatientWithAudit({
            code, username, assigned, actorUsername: actor.username,
            auditEntry: {
              action: assigned ? "PATIENT_ASSIGNED" : "PATIENT_UNASSIGNED",
              actor: actor.username, target: code,
              ip: String(req.socket?.remoteAddress || "unknown").slice(0, 80),
              details: { clinician: username }
            }
          });
          return send(res, 200, { patient: result });
        }
        const patients = readPatients();
        const patient = patients.find(item => item.code === code);
        if (!patient) return send(res, 404, { error: "Patient not found" });
        const assignments = new Set(Array.isArray(patient.assignedClinicians) ? patient.assignedClinicians : []);
        if (assigned) assignments.add(username); else assignments.delete(username);
        patient.assignedClinicians = [...assignments];
        writePatients(patients);
        await authService.recordAudit(assigned ? "PATIENT_ASSIGNED" : "PATIENT_UNASSIGNED", actor.username, code, req, { clinician: username });
        return send(res, 200, { patient: { code: patient.code, assignedClinicians: patient.assignedClinicians } });
      } catch (error) {
        if (error instanceof SyntaxError) return send(res, 400, { error: "Invalid JSON" });
        if (error?.code === "AUTH_STORAGE_FAILURE" || error?.code === "STORAGE_READ_FAILURE") return send(res, 500, { error: error.message });
        if (storage) {
          console.error("PostgreSQL patient assignment failed:", error);
          return send(res, 500, { error: "Patient assignment storage is unavailable" });
        }
        return send(res, 400, { error: "Invalid assignment request" });
      }
    });
    return;
  }

  if (pathname === "/api/sessions" && req.method === "GET") {
    const actor = await authService.authenticate(req);
    if (!actor) return send(res, 401, { error: "Unauthorized" });
    await authService.recordAudit("SESSIONS_LISTED", actor.username, null, req);
    const url = new URL(req.url, "http://localhost");
    const patientCode = String(url.searchParams.get("patientCode") || "").trim();
    if (storage) {
      const records = await storage.listSessions({ actor, patientCode });
      const sessions = records.map(({ report, ...meta }) => ({
        ...meta, playerCode: report.playerCode, sessionId: report.sessionId,
        eventCount: report.eventCount, sessionDurationMs: report.sessionDurationMs,
        completedRooms: report.completedRooms, path: report.path
      }));
      return send(res, 200, { sessions });
    }
    const assignedCodes = actor.role === "admin" ? null : new Set(
      readPatients().filter(patient => Array.isArray(patient.assignedClinicians) && patient.assignedClinicians.includes(actor.username)).map(patient => patient.code)
    );
    const sessions = readSessions().filter(item =>
      (actor.role === "admin" || assignedCodes.has(item.playerCode || item.report?.playerCode)) &&
      (!patientCode || item.playerCode === patientCode || item.report?.playerCode === patientCode)
    ).map(({ report, ...meta }) => ({
      ...meta, playerCode: report.playerCode, sessionId: report.sessionId,
      eventCount: report.eventCount, sessionDurationMs: report.sessionDurationMs,
      completedRooms: report.completedRooms, path: report.path
    }));
    return send(res, 200, { sessions });
  }

  if (pathname.startsWith("/api/sessions/") && req.method === "DELETE") {
    const actor = await authService.authenticate(req);
    if (!actor) return send(res, 401, { error: "Unauthorized" });
    if (actor.role !== "admin") return send(res, 403, { error: "Administrator access required" });
    let id;
    try { id = decodeURIComponent(pathname.slice("/api/sessions/".length)); }
    catch { return send(res, 400, { error: "Invalid session ID" }); }
    if (!id || id.includes("/")) return send(res, 400, { error: "Invalid session ID" });
    let deletionBody;
    try {
      deletionBody = await readJsonBody(req, 5000);
    } catch (error) {
      return send(res, error.status || 400, { error: error.status === 413 ? "Payload too large" : "Invalid deletion request" });
    }
    const reason = typeof deletionBody.reason === "string" ? deletionBody.reason.trim() : "";
    if (reason.length < 8 || reason.length > 500) {
      return send(res, 400, { error: "A deletion reason of 8 to 500 characters is required" });
    }
    const record = storage ? await storage.getSession(id) : readSessions().find(item => item.id === id);
    if (!record) return send(res, 404, { error: "Not found" });
    let deleted;
    if (storage) {
      deleted = await storage.deleteSessionWithAudit(id, {
        actor: actor.username,
        requestIp: req.socket?.remoteAddress || "unknown",
        reason
      });
    } else {
      await authService.recordAudit("SESSION_DELETE_REQUESTED", actor.username, id, req, {
        playerCode: record.playerCode || record.report?.playerCode, reason
      });
      const sessions = readSessions();
      const remaining = sessions.filter(item => item.id !== id);
      deleted = remaining.length !== sessions.length;
      if (deleted) {
        writeSessions(remaining);
        await authService.recordAudit("SESSION_DELETED", actor.username, id, req, {
          playerCode: record.playerCode || record.report?.playerCode, reason
        });
      }
    }
    if (!deleted) return send(res, 404, { error: "Not found" });
    return send(res, 200, { ok: true, id, deleted: true });
  }

  if (pathname.startsWith("/api/sessions/") && req.method === "GET") {
    const actor = await authService.authenticate(req);
    if (!actor) return send(res, 401, { error: "Unauthorized" });
    let id;
    try { id = decodeURIComponent(pathname.slice("/api/sessions/".length)); }
    catch { return send(res, 400, { error: "Invalid session ID" }); }
    if (!id || id.includes("/")) return send(res, 400, { error: "Invalid session ID" });
    const record = storage ? await storage.getSession(id) : readSessions().find(item => item.id === id);
    if (!record) return send(res, 404, { error: "Not found" });
    if (actor.role !== "admin") {
      const patient = storage
        ? await storage.getPatient(record.playerCode || record.report?.playerCode)
        : readPatients().find(item => item.code === (record.playerCode || record.report?.playerCode));
      if (!patient || !Array.isArray(patient.assignedClinicians) || !patient.assignedClinicians.includes(actor.username)) {
        await authService.recordAudit("SESSION_REPORT_ACCESS_DENIED", actor.username, id, req, {
          reason: "patient_assignment_missing"
        });
        return send(res, 404, { error: "Not found" });
      }
    }
    await authService.recordAudit("SESSION_REPORT_VIEWED", actor.username, id, req, { playerCode: record.playerCode });
    return send(res, 200, record);
  }

  send(res, 404, { error: "Not found" });
  } catch (error) {
    console.error("Unhandled API request error:", error);
    if (!res.headersSent) send(res, 500, { error: "Internal server error" });
    else res.destroy();
  }
});

server.listen(PORT, () => console.log("PsychGame API listening on port " + PORT));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => {
      if (storage) {
        try { await storage.close(); }
        catch (error) { console.error("PostgreSQL pool shutdown failed:", error); }
      }
      process.exit(0);
    });
  });
}