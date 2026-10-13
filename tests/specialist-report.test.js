import assert from "node:assert/strict";
import { SpecialistReport } from "../game/src/psychology/SpecialistReport.js";

const behaviorProfile = {
  schemaVersion: 1,
  status: "observations_available",
  observations: [{ id: "exploration", label: "کاوش", confidence: "early", evidence: [{ type: "OBJECT_INTERACTION" }], interpretation: "تعامل ثبت شد." }],
  limitations: ["این خروجی تشخیص بالینی نیست."]
};
const report = SpecialistReport.build({
  playerCode: "TEST-1234",
  sessionId: "session-test",
  consent: true,
  events: [{ type: "OBJECT_INTERACTION", roomId: "ROOM_01", objectId: "DESK", elapsedMs: 1200 }],
  analysis: {},
  behaviorProfile
});

assert.equal(report.behaviorProfile, behaviorProfile);
assert.equal(report.specialistReportFa.language, "fa-IR");
assert.ok(report.specialistReportFa["برداشت_متخصص"].length > 0);
assert.equal(report.specialistReportFa.session.playerCode, "TEST-1234");
assert.equal(report.specialistReportFa.session.تعداد_رویدادها, 1);
console.log("SpecialistReport tests passed.");
