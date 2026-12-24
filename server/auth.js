import fs from "node:fs";
import path from "node:path";
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const PASSWORD_KEY_LENGTH = 64;
const PASSWORD_SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const DUMMY_ACCOUNT = {
  salt: Buffer.alloc(16, 0x5a).toString("base64"),
  passwordHash: Buffer.alloc(PASSWORD_KEY_LENGTH, 0xa5).toString("base64")
};

function readArray(file) {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!Array.isArray(value)) throw new Error("Expected an array");
    return value;
  } catch (error) {
    if (error.code === "ENOENT") return [];
    const failure = new Error("Authentication storage is unavailable");
    failure.code = "AUTH_STORAGE_FAILURE";
    throw failure;
  }
}

function writeArray(file, value) {
  const temp = file + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(value, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.chmodSync(temp, 0o600);
  fs.renameSync(temp, file);
  fs.chmodSync(file, 0o600);
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function constantTimeEqual(left, right) {
  const a = Buffer.from(String(left || ""), "utf8");
  const b = Buffer.from(String(right || ""), "utf8");
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

export class AuthService {
  constructor({ dataDir, adminToken }) {
    this.accountsFile = path.join(dataDir, "clinicians.json");
    this.sessionsFile = path.join(dataDir, "auth-sessions.json");
    this.auditFile = path.join(dataDir, "audit-log.json");
    this.adminToken = String(adminToken || "");
    for (const file of [this.accountsFile, this.sessionsFile, this.auditFile]) {
      if (!fs.existsSync(file)) writeArray(file, []);
      // Restrict pre-existing authentication files too.
      fs.chmodSync(file, 0o600);
    }
  }

  accounts() { return readArray(this.accountsFile); }
  sessions() { return readArray(this.sessionsFile); }
  auditEntries() { return readArray(this.auditFile); }

  writeAccounts(items) { writeArray(this.accountsFile, items); }
  writeSessions(items) { writeArray(this.sessionsFile, items); }
  writeAudit(items) { writeArray(this.auditFile, items.slice(-10000)); }

  async passwordRecord(password) {
    const salt = randomBytes(16);
    const derived = await scrypt(String(password), salt, PASSWORD_KEY_LENGTH, PASSWORD_SCRYPT);
    return { salt: salt.toString("base64"), passwordHash: Buffer.from(derived).toString("base64") };
  }

  async verifyPassword(password, account) {
    const salt = Buffer.from(account.salt, "base64");
    const actual = Buffer.from(await scrypt(String(password), salt, PASSWORD_KEY_LENGTH, PASSWORD_SCRYPT));
    const expected = Buffer.from(account.passwordHash, "base64");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  recordAudit(action, actor, target, req, details = {}) {
    const entries = this.auditEntries();
    entries.push({
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      action,
      actor: actor || "anonymous",
      target: target || null,
      ip: String(req?.socket?.remoteAddress || "unknown").slice(0, 80),
      details
    });
    this.writeAudit(entries);
  }

  async bootstrapOrCreate({ username, password, role = "clinician", adminToken, actor, req }) {
    const normalized = String(username || "").trim().toLowerCase();
    const accounts = this.accounts();
    const firstAccount = accounts.length === 0;
    if (firstAccount) {
      if (!this.adminToken || !constantTimeEqual(adminToken, this.adminToken)) {
        const error = new Error("Initial account setup is not authorized");
        error.status = 401;
        throw error;
      }
    } else if (actor?.role !== "admin" || !actor.active) {
      const error = new Error("Administrator role required");
      error.status = 403;
      throw error;
    }

    if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(normalized)) {
      const error = new Error("Username must be 3–40 lowercase letters, numbers, dots, underscores or hyphens");
      error.status = 400;
      throw error;
    }
    if (typeof password !== "string" || password.length < 12 || password.length > 256) {
      const error = new Error("Password must contain 12–256 characters");
      error.status = 400;
      throw error;
    }
    if (!firstAccount && !["admin", "clinician"].includes(role)) {
      const error = new Error("Invalid account role");
      error.status = 400;
      throw error;
    }
    if (accounts.some(item => item.username === normalized)) {
      const error = new Error("Username already exists");
      error.status = 409;
      throw error;
    }

    const passwordData = await this.passwordRecord(password);
    // Re-read after the asynchronous password derivation to prevent two concurrent
    // bootstrap requests (or duplicate account requests) from racing each other.
    const latestAccounts = this.accounts();
    const stillFirstAccount = latestAccounts.length === 0;
    if (firstAccount && !stillFirstAccount) {
      const error = new Error("Initial administrator has already been created");
      error.status = 409;
      throw error;
    }
    if (!firstAccount) {
      const latestActor = latestAccounts.find(item => item.username === actor.username && item.active);
      if (!latestActor || latestActor.role !== "admin") {
        const error = new Error("Administrator account is no longer active");
        error.status = 403;
        throw error;
      }
      if (latestAccounts.some(item => item.username === normalized)) {
        const error = new Error("Username already exists");
        error.status = 409;
        throw error;
      }
    }
    const account = {
      id: randomUUID(),
      username: normalized,
      role: firstAccount ? "admin" : role,
      active: true,
      createdAt: new Date().toISOString(),
      createdBy: firstAccount ? "bootstrap" : actor.username,
      ...passwordData
    };
    latestAccounts.push(account);
    this.writeAccounts(latestAccounts);
    this.recordAudit(firstAccount ? "BOOTSTRAP_ADMIN_CREATED" : "CLINICIAN_CREATED", firstAccount ? "bootstrap" : actor.username, normalized, req, { role: account.role });
    return { id: account.id, username: account.username, role: account.role, active: account.active, createdAt: account.createdAt };
  }

  async login({ username, password, req }) {
    const normalized = String(username || "").trim().toLowerCase();
    const account = this.accounts().find(item => item.username === normalized);
    // Run the same password derivation for unknown/inactive usernames to reduce
    // account-enumeration timing differences.
    const candidate = account || DUMMY_ACCOUNT;
    const passwordMatches = typeof password === "string" && password.length <= 256
      ? await this.verifyPassword(password, candidate)
      : false;
    const valid = Boolean(account && account.active && passwordMatches);
    if (!valid) {
      this.recordAudit("LOGIN_FAILED", normalized || "anonymous", normalized || null, req);
      const error = new Error("Invalid username or password");
      error.status = 401;
      throw error;
    }

    const token = randomBytes(32).toString("base64url");
    const sessions = this.sessions().filter(item => item.expiresAt > Date.now() && item.username !== normalized);
    sessions.push({
      tokenHash: hashToken(token),
      username: normalized,
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS
    });
    this.writeSessions(sessions);
    this.recordAudit("LOGIN_SUCCESS", normalized, normalized, req);
    return {
      token,
      expiresInSeconds: Math.floor(SESSION_TTL_MS / 1000),
      user: { id: account.id, username: account.username, role: account.role }
    };
  }

  authenticate(req) {
    const header = String(req.headers.authorization || "");
    if (!header.startsWith("Bearer ")) return null;
    const token = header.slice(7);
    if (!token || token.length > 256) return null;
    const tokenHash = hashToken(token);
    const session = this.sessions().find(item => item.tokenHash === tokenHash && item.expiresAt > Date.now());
    if (!session) return null;
    const account = this.accounts().find(item => item.username === session.username && item.active);
    if (!account) return null;
    return { id: account.id, username: account.username, role: account.role, active: account.active };
  }

  logout(req) {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return false;
    const tokenHash = hashToken(token);
    const sessions = this.sessions();
    const match = sessions.find(item => item.tokenHash === tokenHash);
    this.writeSessions(sessions.filter(item => item.tokenHash !== tokenHash));
    if (match) this.recordAudit("LOGOUT", match.username, match.username, req);
    return Boolean(match);
  }

  deactivate(username, actor, req) {
    const normalized = String(username || "").trim().toLowerCase();
    if (normalized === actor.username) {
      const error = new Error("Administrators cannot deactivate their own account");
      error.status = 400;
      throw error;
    }
    const accounts = this.accounts();
    const account = accounts.find(item => item.username === normalized);
    if (!account) {
      const error = new Error("Clinician not found");
      error.status = 404;
      throw error;
    }
    if (!account.active) return { username: normalized, active: false };
    if (account.role === "admin" && accounts.filter(item => item.active && item.role === "admin").length <= 1) {
      const error = new Error("The last active administrator cannot be deactivated");
      error.status = 409;
      throw error;
    }
    account.active = false;
    account.deactivatedAt = new Date().toISOString();
    account.deactivatedBy = actor.username;
    this.writeAccounts(accounts);
    this.writeSessions(this.sessions().filter(item => item.username !== normalized));
    this.recordAudit("CLINICIAN_DEACTIVATED", actor.username, normalized, req);
    return { username: normalized, active: false };
  }

  listClinicians() {
    return this.accounts().map(({ id, username, role, active, createdAt, createdBy, deactivatedAt }) => ({
      id, username, role, active, createdAt, createdBy, ...(deactivatedAt ? { deactivatedAt } : {})
    }));
  }

  listAudit(limit = 100) {
    return this.auditEntries().slice(-Math.max(1, Math.min(500, Number(limit) || 100))).reverse();
  }
}
