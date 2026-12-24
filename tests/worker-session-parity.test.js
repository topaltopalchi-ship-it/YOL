import assert from "node:assert/strict";
import fs from "node:fs";

const workerAuth = fs.readFileSync(new URL("../workers/yol-api/src/auth.js", import.meta.url), "utf8");
const nodeStorage = fs.readFileSync(new URL("../server/storage/postgres.js", import.meta.url), "utf8");

assert.ok(
  workerAuth.includes('DELETE FROM auth_sessions WHERE username = $1 OR expires_at <= now()'),
  "Worker login must revoke prior sessions for the same clinician and remove expired sessions"
);
assert.ok(
  nodeStorage.includes('DELETE FROM auth_sessions WHERE username = $1 OR expires_at <= now()'),
  "Node PostgreSQL login reference must keep the same single-session policy"
);
console.log("Worker login session policy matches Node PostgreSQL storage");
