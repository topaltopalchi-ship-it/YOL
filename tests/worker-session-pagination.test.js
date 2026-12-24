import assert from "node:assert/strict";
import fs from "node:fs";
import { formatSessionCursor, parseSessionCursor, parseSessionLimit } from "../workers/yol-api/src/session-pagination.js";

assert.equal(parseSessionLimit(null), 100);
assert.equal(parseSessionLimit(""), 100);
assert.equal(parseSessionLimit("1"), 1);
assert.equal(parseSessionLimit("200"), 200);
for (const invalid of ["0", "201", "-1", "1.5", "abc"]) {
  assert.equal(parseSessionLimit(invalid), null, `Invalid page size should be rejected: ${invalid}`);
}

assert.equal(parseSessionCursor(null), null);
assert.equal(parseSessionCursor(""), null);
for (const invalid of ["missing-separator", "~id", "2026-01-01T00:00:00Z~", "not-a-date~id", "2026-01-01T00:00:00Z~%E0%A4%A"]) {
  assert.equal(parseSessionCursor(invalid), null, `Invalid cursor should be rejected: ${invalid}`);
}
const preciseTimestamp = "2026-12-24 12:34:56.123456+00";
const cursorId = "session~id";
const encoded = formatSessionCursor(preciseTimestamp, cursorId);
assert.deepEqual(parseSessionCursor(encoded), { receivedAt: preciseTimestamp, id: cursorId });
assert.equal(parseSessionCursor(preciseTimestamp + "~" + "x".repeat(129)), null);

const workerSource = fs.readFileSync(new URL("../workers/yol-api/src/index.js", import.meta.url), "utf8");
assert.ok(workerSource.includes("ORDER BY s.received_at DESC, s.id DESC"), "Session pages must use a deterministic tie-breaker");
assert.ok(workerSource.includes("s.received_at < $"), "Session cursor must compare received_at");
assert.ok(workerSource.includes("s.id < $"), "Session cursor must compare id for equal timestamps");
assert.ok(workerSource.includes("s.received_at::text AS received_at_cursor"), "Cursor timestamp must preserve PostgreSQL precision");
assert.ok(workerSource.includes("WHERE EXISTS (SELECT 1 FROM patient_assignments"), "Clinician assignment scope must apply to every page");
assert.ok(workerSource.includes("requestedLimit + 1"), "Fetch one extra row to determine whether another page exists");
console.log("Worker session pagination primitives and query contract verified");
