import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../game/clinician.html", import.meta.url), "utf8");
const scriptStart = html.indexOf("<script>");
const scriptEnd = html.indexOf("</script>", scriptStart + 8);
assert.ok(scriptStart >= 0 && scriptEnd > scriptStart, "Specialist panel script must exist");
const script = html.slice(scriptStart + 8, scriptEnd);
new vm.Script(script);

const refreshStart = script.indexOf("async function refreshRemoteData()");
const refreshEnd = script.indexOf("function apiBase()", refreshStart);
assert.ok(refreshStart >= 0 && refreshEnd > refreshStart, "Remote refresh function must exist");
const refresh = script.slice(refreshStart, refreshEnd);
assert.ok(refresh.includes('remoteRequest("/api/patients")'), "Login refresh must load patient records");
assert.ok(!refresh.includes('remoteRequest("/api/sessions'), "Login refresh must not download every session");

const pageStart = script.indexOf("async function loadRemotePatientSessions(code,reset=false)");
const pageEnd = script.indexOf("function renderRemotePatient(code)", pageStart);
assert.ok(pageStart >= 0 && pageEnd > pageStart, "Per-patient session page loader must exist");
const pageLoader = script.slice(pageStart, pageEnd);
assert.ok(pageLoader.includes('new URLSearchParams({limit:"100",patientCode:code})'), "Only one 100-session patient page should be requested");
assert.ok(pageLoader.includes('params.set("cursor",remoteSessionCursor)'), "Older pages must use the returned cursor");
assert.ok(pageLoader.includes("remoteSessions.push(...page.sessions)"), "Pages must append rather than replace older history");
assert.ok(script.includes("loadMoreRemoteSessions"), "Specialist must have an explicit older-sessions action");
assert.ok(script.includes("سوابق سروری با بازکردن پرونده دریافت می‌شود"), "Patient list must not show incomplete session counts");
console.log("Specialist session history lazy-pagination contract verified");
