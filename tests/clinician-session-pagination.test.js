import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../game/clinician.html", import.meta.url), "utf8");
const match = html.match(/<script>([\\s\\S]*?)<\\/script>/);
assert.ok(match, "Specialist panel script must exist");
new vm.Script(match[1]);

const refresh = match[1].match(/async function refreshRemoteData\\(\\)([\\s\\S]*?)\\nfunction apiBase\\(/);
assert.ok(refresh, "Remote refresh function must exist");
assert.ok(refresh[1].includes('remoteRequest("/api/patients")'), "Login refresh must load patient records");
assert.ok(!refresh[1].includes('remoteRequest("/api/sessions'), "Login refresh must not download every session");

const pageLoader = match[1].match(/async function loadRemotePatientSessions\\(code,reset=false\\)([\\s\\S]*?)\\nfunction renderRemotePatient/);
assert.ok(pageLoader, "Per-patient session page loader must exist");
assert.ok(pageLoader[1].includes('new URLSearchParams({limit:"100",patientCode:code})'), "Only one 100-session patient page should be requested");
assert.ok(pageLoader[1].includes('params.set("cursor",remoteSessionCursor)'), "Older pages must use the returned cursor");
assert.ok(pageLoader[1].includes("remoteSessions.push(...page.sessions)"), "Pages must append rather than replace older history");
assert.ok(match[1].includes("loadMoreRemoteSessions"), "Specialist must have an explicit older-sessions action");
assert.ok(match[1].includes("سوابق سروری با بازکردن پرونده دریافت می‌شود"), "Patient list must not show incomplete session counts");
console.log("Specialist session history lazy-pagination contract verified");
