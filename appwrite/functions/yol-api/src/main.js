import { Client, Databases, Storage, Query, ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

const env = process.env;
const required = ["APPWRITE_ENDPOINT", "APPWRITE_PROJECT_ID", "APPWRITE_API_KEY", "APPWRITE_DATABASE_ID", "APPWRITE_PATIENTS_COLLECTION_ID", "APPWRITE_SESSIONS_COLLECTION_ID", "APPWRITE_REPORTS_BUCKET_ID", "ADMIN_TOKEN"];
const missing = required.filter((key) => !env[key]);
const client = new Client();
if (!missing.length) client.setEndpoint(env.APPWRITE_ENDPOINT).setProject(env.APPWRITE_PROJECT_ID).setKey(env.APPWRITE_API_KEY);
const db = new Databases(client);
const storage = new Storage(client);
const MAX_BODY_BYTES = 2_000_000;

const json = (res, body, status = 200) => res.json(body, status, {
  "Access-Control-Allow-Origin": env.CORS_ORIGIN || "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
});
const auth = (headers, expected) => Boolean(expected) && String(headers?.authorization || headers?.Authorization || "") === "Bearer " + expected;
const cleanCode = (value) => String(value || "").trim().toUpperCase();
const validCode = (value) => /^[A-Z0-9_-]{4,64}$/.test(value);
const safeId = (value) => String(value || "").replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 36);

export default async ({ req, res, log, error }) => {
  if (missing.length) return json(res, { error: "Appwrite function is not configured", missing }, 503);
  const input = req.bodyJson && typeof req.bodyJson === "object" ? req.bodyJson : {};
  const path = String(input.path || "/api/health");
  const method = String(input.method || "GET").toUpperCase();
  const headers = input.headers && typeof input.headers === "object" ? input.headers : {};
  let body = input.body ?? {};
  if (typeof body === "string") {
    try { body = JSON.parse(body || "{}"); } catch { return json(res, { error: "Invalid JSON" }, 400); }
  }
  if (Buffer.byteLength(JSON.stringify(body ?? {}), "utf8") > MAX_BODY_BYTES) return json(res, { error: "Payload too large" }, 413);

  if (method === "OPTIONS") return json(res, {});
  if (path === "/api/health" && method === "GET") return json(res, { ok: true, provider: "appwrite" });

  if (path === "/api/sessions" && method === "POST") {
    const report = body?.report;
    if (!report || typeof report.sessionId !== "string" || report.sessionId.length > 128 ||
        typeof report.playerCode !== "string" || !validCode(cleanCode(report.playerCode)) ||
        !Array.isArray(report.events) || report.events.length > 10000) {
      return json(res, { error: "Invalid session report" }, 400);
    }
    if (report.consent !== true) return json(res, { error: "Consent is required" }, 403);
    const patientCode = cleanCode(report.playerCode);
    const patientMatches = await db.listDocuments({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_PATIENTS_COLLECTION_ID,
      queries: [Query.equal("code", [patientCode]), Query.limit(1)]
    });
    if (!patientMatches.documents.length) return json(res, { error: "Unknown patient code" }, 403);

    const sessionId = report.sessionId;
    const existing = await db.listDocuments({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_SESSIONS_COLLECTION_ID,
      queries: [Query.equal("sessionId", [sessionId]), Query.limit(1)]
    });
    const old = existing.documents[0];
    if (old?.completed && !body.completed) return json(res, { ok: true, id: sessionId, preservedCompleted: true });

    const file = await storage.createFile({
      bucketId: env.APPWRITE_REPORTS_BUCKET_ID,
      fileId: ID.unique(),
      file: InputFile.fromBuffer(Buffer.from(JSON.stringify(report), "utf8"), safeId(sessionId) + ".json", "application/json"),
      permissions: []
    });
    const record = {
      sessionId,
      playerCode: patientCode,
      receivedAt: new Date().toISOString(),
      completed: Boolean(body.completed),
      eventCount: report.eventCount ?? report.events.length,
      sessionDurationMs: report.sessionDurationMs ?? 0,
      completedRooms: JSON.stringify(report["اتاق‌های_تکمیل‌شده"] || report.completedRooms || []),
      path: JSON.stringify(report.path || []),
      reportFileId: file.$id
    };
    if (old) {
      await db.updateDocument({
        databaseId: env.APPWRITE_DATABASE_ID,
        collectionId: env.APPWRITE_SESSIONS_COLLECTION_ID,
        documentId: old.$id,
        data: record
      });
      if (old.reportFileId && old.reportFileId !== file.$id) {
        try { await storage.deleteFile({ bucketId: env.APPWRITE_REPORTS_BUCKET_ID, fileId: old.reportFileId }); } catch {}
      }
    } else {
      await db.createDocument({
        databaseId: env.APPWRITE_DATABASE_ID,
        collectionId: env.APPWRITE_SESSIONS_COLLECTION_ID,
        documentId: ID.unique(),
        data: record,
        permissions: []
      });
    }
    return json(res, { ok: true, id: sessionId }, 201);
  }

  if (path.startsWith("/api/patients") && method === "POST") {
    if (!auth(headers, env.ADMIN_TOKEN)) return json(res, { error: "Unauthorized" }, 401);
    const name = String(body.name || "").trim();
    let code = cleanCode(body.code);
    if (!name || name.length > 200) return json(res, { error: "Invalid patient name" }, 400);
    if (!code) code = "P-" + Math.floor(100000 + Math.random() * 900000);
    if (!validCode(code)) return json(res, { error: "Invalid patient code" }, 400);
    const existing = await db.listDocuments({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_PATIENTS_COLLECTION_ID,
      queries: [Query.equal("code", [code]), Query.limit(1)]
    });
    if (existing.documents.length) return json(res, { error: "Patient code already exists" }, 409);
    const patient = { code, name, createdAt: new Date().toISOString() };
    await db.createDocument({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_PATIENTS_COLLECTION_ID,
      documentId: ID.unique(),
      data: patient,
      permissions: []
    });
    return json(res, { ok: true, patient }, 201);
  }

  if (path.startsWith("/api/patients") && method === "GET") {
    if (!auth(headers, env.ADMIN_TOKEN)) return json(res, { error: "Unauthorized" }, 401);
    const url = new URL(path, "https://local.invalid");
    const search = String(url.searchParams.get("search") || "").trim().toLowerCase();
    const result = await db.listDocuments({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_PATIENTS_COLLECTION_ID,
      queries: [Query.orderDesc("createdAt"), Query.limit(100)]
    });
    const patients = result.documents.filter((p) => !search || p.code.toLowerCase().includes(search) || p.name.toLowerCase().includes(search))
      .map(({ code, name, createdAt }) => ({ code, name, createdAt }));
    return json(res, { patients });
  }

  if (path === "/api/sessions" && method === "GET") {
    if (!auth(headers, env.ADMIN_TOKEN)) return json(res, { error: "Unauthorized" }, 401);
    const url = new URL(path, "https://local.invalid");
    const patientCode = cleanCode(url.searchParams.get("patientCode"));
    const queries = [Query.orderDesc("receivedAt"), Query.limit(100)];
    if (patientCode) queries.push(Query.equal("playerCode", [patientCode]));
    const result = await db.listDocuments({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_SESSIONS_COLLECTION_ID,
      queries
    });
    const sessions = result.documents.map((s) => ({
      id: s.sessionId, sessionId: s.sessionId, playerCode: s.playerCode,
      receivedAt: s.receivedAt, completed: s.completed, eventCount: s.eventCount,
      sessionDurationMs: s.sessionDurationMs,
      completedRooms: (() => { try { return JSON.parse(s.completedRooms || "[]"); } catch { return []; } })(),
      path: (() => { try { return JSON.parse(s.path || "[]"); } catch { return []; } })()
    }));
    return json(res, { sessions });
  }

  if (path.startsWith("/api/sessions/") && method === "GET") {
    if (!auth(headers, env.ADMIN_TOKEN)) return json(res, { error: "Unauthorized" }, 401);
    const id = decodeURIComponent(path.slice("/api/sessions/".length));
    const result = await db.listDocuments({
      databaseId: env.APPWRITE_DATABASE_ID,
      collectionId: env.APPWRITE_SESSIONS_COLLECTION_ID,
      queries: [Query.equal("sessionId", [id]), Query.limit(1)]
    });
    const record = result.documents[0];
    if (!record) return json(res, { error: "Not found" }, 404);
    const raw = await storage.getFileDownload({ bucketId: env.APPWRITE_REPORTS_BUCKET_ID, fileId: record.reportFileId });
    const report = JSON.parse(Buffer.from(raw).toString("utf8"));
    return json(res, { id: record.sessionId, playerCode: record.playerCode, receivedAt: record.receivedAt, completed: record.completed, report });
  }

  return json(res, { error: "Not found" }, 404);
};
