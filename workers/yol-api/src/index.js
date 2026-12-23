import { query } from "./db.js";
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
  headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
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
        "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS"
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

    return json(503, {
      error: "YOL Worker API migration is incomplete",
      code: "API_MIGRATION_PENDING"
    }, origin);
  }
};
