import { Client } from "pg";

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
      const client = new Client({
        connectionString: env.HYPERDRIVE.connectionString,
        connectionTimeoutMillis: 5000
      });
      try {
        await client.connect();
        await client.query("SELECT 1");
        return json(200, { ok: true, storage: "postgres" }, origin);
      } catch (error) {
        console.error("YOL database health check failed:", error?.message || "unknown error");
        return json(503, { ok: false, error: "Database unavailable" }, origin);
      } finally {
        try { await client.end(); } catch (error) {
          console.error("YOL database client close failed:", error?.message || "unknown error");
        }
      }
    }

    // Deliberately fail closed until the existing API routes and auth controls
    // are ported and covered by Worker integration tests.
    return json(503, {
      error: "YOL Worker API migration is incomplete",
      code: "API_MIGRATION_PENDING"
    }, origin);
  }
};
