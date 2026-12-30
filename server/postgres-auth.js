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

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function constantTimeEqual(left, right) {
  const a = Buffer.from(String(left || ""), "utf8");
  const b = Buffer.from(String(right || ""), "utf8");
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

function safeAccount(account) {
  return {
    id: account.id, username: account.username, role: account.role,
    active: account.active, createdAt: account.createdAt
  };
}

export class PostgresAuthService {
  constructor({ storage, adminToken }) {
    if (!storage) throw new TypeError("PostgreSQL storage is required");
    this.storage = storage;
    this.adminToken = String(adminToken || "");
  }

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

  auditEntry(action, actor, target, req, details = {}) {
    return {
      id: randomUUID(), timestamp: new Date().toISOString(), action,
      actor: actor || "anonymous", target: target || null,
      ip: String(req?.socket?.remoteAddress || "unknown").slice(0, 80), details
    };
  }

  async recordAudit(action, actor, target, req, details = {}) {
    await this.storage.addAudit(this.auditEntry(action, actor, target, req, details));
  }

  async bootstrapOrCreate({ username, password, role = "clinician", adminToken, actor, req }) {
    const normalized = String(username || "").trim().toLowerCase();
    const firstAccount = (await this.storage.countAccounts()) === 0;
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

    const passwordData = await this.passwordRecord(password);
    const latestCount = await this.storage.countAccounts();
    let created;
    if (firstAccount) {
      if (latestCount !== 0) {
        const error = new Error("Initial administrator has already been created");
        error.status = 409;
        throw error;
      }
      try {
        created = await this.storage.createInitialAdminWithAudit({
          id: randomUUID(), username: normalized, createdAt: new Date().toISOString(), ...passwordData
        }, this.auditEntry("BOOTSTRAP_ADMIN_CREATED", "bootstrap", normalized, req, { role: "admin" }));
      } catch (error) {
        if (error.status) throw error;
        if (error.code === "23505") {
          const conflict = new Error("Initial administrator has already been created");
          conflict.status = 409;
          throw conflict;
        }
        throw error;
      }
    } else {
      const latestActor = await this.storage.getAccount(actor.username);
      if (!latestActor?.active || latestActor.role !== "admin") {
        const error = new Error("Administrator account is no longer active");
        error.status = 403;
        throw error;
      }
      if (await this.storage.getAccount(normalized)) {
        const error = new Error("Username already exists");
        error.status = 409;
        throw error;
      }
      try {
        created = await this.storage.createAccountWithAudit({
          id: randomUUID(), username: normalized, role, active: true,
          createdAt: new Date().toISOString(), createdBy: actor.username, ...passwordData
        }, this.auditEntry("CLINICIAN_CREATED", actor.username, normalized, req, { role }));
      } catch (error) {
        if (error.code === "23505") {
          const conflict = new Error("Username already exists");
          conflict.status = 409;
          throw conflict;
        }
        throw error;
      }
    }
     return safeAccount(created);
  }

  async login({ username, password, req }) {
    const normalized = String(username || "").trim().toLowerCase();
    const account = await this.storage.getAccount(normalized);
    const candidate = account || DUMMY_ACCOUNT;
    const passwordMatches = typeof password === "string" && password.length <= 256
      ? await this.verifyPassword(password, candidate)
      : false;
    if (!account || !account.active || !passwordMatches) {
      await this.recordAudit("LOGIN_FAILED", normalized || "anonymous", normalized || null, req);
      const error = new Error("Invalid username or password");
      error.status = 401;
      throw error;
    }
    const token = randomBytes(32).toString("base64url");
    const now = Date.now();
    await this.storage.createAuthSessionWithAudit({
      tokenHash: hashToken(token), username: normalized,
      createdAt: now, expiresAt: now + SESSION_TTL_MS
    }, this.auditEntry("LOGIN_SUCCESS", normalized, normalized, req));
    return {
      token, expiresInSeconds: Math.floor(SESSION_TTL_MS / 1000),
      user: { id: account.id, username: account.username, role: account.role }
    };
  }

  async authenticate(req) {
    const header = String(req.headers.authorization || "");
    if (!header.startsWith("Bearer ")) return null;
    const token = header.slice(7);
    if (!token || token.length > 256) return null;
    const session = await this.storage.findAuthSession(hashToken(token));
    return session?.account || null;
  }

  async logout(req) {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token || token.length > 256) return false;
    const username = await this.storage.removeAuthSessionWithAudit(hashToken(token), username =>
      this.auditEntry("LOGOUT", username, username, req));
    return Boolean(username);
  }

  async deactivate(username, actor, req) {
    const normalized = String(username || "").trim().toLowerCase();
    if (normalized === actor.username) {
      const error = new Error("Administrators cannot deactivate their own account");
      error.status = 400;
      throw error;
    }
    const account = await this.storage.getAccount(normalized);
    if (!account) {
      const error = new Error("Clinician not found");
      error.status = 404;
      throw error;
    }
    if (!account.active) return { username: normalized, active: false };
    const result = await this.storage.deactivateAccountWithAudit(normalized, actor.username,
      this.auditEntry("CLINICIAN_DEACTIVATED", actor.username, normalized, req));
    if (!result) {
      const error = new Error("Clinician not found");
      error.status = 404;
      throw error;
    }
     return result;
  }

  async listClinicians() {
    return (await this.storage.listAccounts()).map(({ id, username, role, active, createdAt, createdBy, deactivatedAt }) => ({
      id, username, role, active, createdAt, createdBy,
      ...(deactivatedAt ? { deactivatedAt } : {})
    }));
  }

  async listAudit(limit = 100) {
    return this.storage.listAudit(limit);
  }
}
