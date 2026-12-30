import { test, expect } from "@playwright/test";

const OPTION_IDS = ["ASSESSMENT_OPTION_A", "ASSESSMENT_OPTION_B", "ASSESSMENT_OPTION_C", "ASSESSMENT_OPTION_UNKNOWN"];

async function state(page) {
  return page.evaluate(() => window.psychGame?.getAssessmentState?.());
}

async function interact(page, objectId) {
  const result = await page.evaluate(id => window.psychGame?.interactObject?.(id) === true, objectId);
  expect(result, `assessment interaction ${objectId}`).toBe(true);
}

async function waitForTrialAdvance(page, previousIndex) {
  await page.waitForFunction(
    previous => {
      const current = window.psychGame?.getAssessmentState?.();
      return current && current.trialIndex > previous;
    },
    previousIndex,
    { timeout: 5000 }
  );
}

async function completeAssessmentRoom(page, roomNumber) {
  let safety = 0;
  while (true) {
    const current = await state(page);
    expect(current?.roomNumber).toBe(roomNumber);
    if (current.trialIndex >= current.trialCount) break;
    safety += 1;
    expect(safety, `room ${roomNumber} should advance through its trials`).toBeLessThan(60);

    if (current.noGo) {
      await waitForTrialAdvance(page, current.trialIndex);
      continue;
    }

    if (roomNumber === 3) {
      if (current.memoryPhase !== "recall") {
        await page.waitForFunction(
          () => window.psychGame?.getAssessmentState?.()?.memoryPhase === "recall",
          null,
          { timeout: 8000 }
        );
      }
      const memory = await state(page);
      const expected = memory.memorySequence[memory.memoryResponseIndex];
      await interact(page, OPTION_IDS[expected]);
      continue;
    }

    if (roomNumber === 14 && !current.stimulusVisible) {
      await page.waitForFunction(
        () => window.psychGame?.getAssessmentState?.()?.stimulusVisible === true,
        null,
        { timeout: 4000 }
      );
      continue;
    }

    if (roomNumber === 18) {
      if (!current.secondaryFlashSequenceDone) {
        await page.waitForFunction(
          () => window.psychGame?.getAssessmentState?.()?.secondaryFlashSequenceDone === true,
          null,
          { timeout: 8000, polling: 100 }
        );
      }
      const divided = await state(page);
      if (divided.dividedAttentionPhase === "primary_only") {
        expect(divided.secondaryFlashesShown).toBe(0);
      } else {
        expect(divided.secondaryFlashesShown).toBe(divided.secondaryExpectedCount);
      }
      if (divided.secondaryPhase === 0) {
        await interact(page, OPTION_IDS[divided.expectedOption]);
      } else {
        await interact(page, OPTION_IDS[divided.secondaryExpectedCount - 1]);
      }
      continue;
    }

    if (roomNumber === 5 && current.trialIndex === 0) {
      await interact(page, "ASSESSMENT_RECHECK");
    }

    if (roomNumber === 12 && current.uncertaintyPhase === "confidence") {
      await interact(page, "ASSESSMENT_OPTION_B");
    } else if (roomNumber === 6 || (roomNumber === 12 && current.trialIndex % 2 === 1)) {
      await interact(page, "ASSESSMENT_OPTION_UNKNOWN");
    } else if ([7, 8, 16, 17].includes(roomNumber)) {
      await interact(page, "ASSESSMENT_OPTION_B");
    } else {
      await interact(page, OPTION_IDS[Math.max(0, Math.min(2, current.expectedOption ?? 0))]);
    }
  }

  await interact(page, "ASSESSMENT_CONTINUE");
  if (roomNumber < 20) {
    await expect(page.locator("#pg-title")).toContainText(
      `Assessment ${String(roomNumber + 1).padStart(2, "0")}`,
      { timeout: 8000 }
    );
  } else {
    await expect(page.locator("#pg-title")).toContainText("پایان", { timeout: 8000 });
  }
}

test("explicit consent gate is shown before telemetry starts", async ({ page }) => {
  await page.goto("./?browserSmoke=1", { waitUntil: "networkidle" });
  await page.locator("#pg-entry-start").click();
  await expect(page.locator("#pg-entry")).toHaveClass(/hide/);
  await expect(page.locator("#pg-consent")).toBeVisible();
  await expect(page.locator("#pg-consent-accept")).toBeVisible();
  await expect(page.locator("#pg-consent-decline")).toBeVisible();
  const before = await page.evaluate(() => window.psychGame?.getPlayerCode?.());
  expect(before).toBeTruthy();
  expect(await page.evaluate(() => window.psychGame?.getAssessmentState?.())).toBeNull();
  await page.locator("#pg-consent-decline").click();
  await expect(page.locator("#pg-consent")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.psychGame?.getAssessmentState?.()?.roomNumber)).toBe(1);
  const unconsentedSession = await page.evaluate(() => {
    const code = window.psychGame?.getPlayerCode?.();
    return code ? localStorage.getItem(`psychgame_${code}`) : null;
  });
  expect(unconsentedSession).toBeNull();
});

test("desktop browser smoke test", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  await page.goto("./?browserSmoke=1", { waitUntil: "networkidle" });
  await page.locator("#pg-entry-start").click();
  await expect(page.locator("#pg-entry")).toHaveClass(/hide/);
  await page.locator("#pg-consent-accept").click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("#pg-title")).toContainText("Assessment 01");
  expect(errors).toEqual([]);
});

test("mobile touch UI smoke test", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    userAgent: "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36"
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  await page.goto("./?browserSmoke=1", { waitUntil: "networkidle" });
  await page.locator("#pg-entry-start").click();
  await expect(page.locator("#pg-entry")).toHaveClass(/hide/);
  await page.locator("#pg-consent-accept").click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator("#pg-joystick")).toBeVisible();
  await expect(page.locator("#pg-touch-look")).toBeVisible();
  await expect(page.locator("#pg-touch-interact")).toBeVisible();
  await expect(page.locator("#pg-title")).toContainText("Assessment 01");
  expect(errors).toEqual([]);
  await context.close();
});

test("all twenty assessment rooms run in order and produce the final completion screen", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Full sequential assessment is run once in Chromium CI.");
  test.setTimeout(600000);
  const errors = [];
  const crashes = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.on("crash", () => crashes.push("PAGE_CRASH"));

  await page.goto("./?browserSmoke=1", { waitUntil: "networkidle" });
  await page.locator("#pg-entry-start").click();
  await expect(page.locator("#pg-entry")).toHaveClass(/hide/);
  await page.locator("#pg-consent-accept").click();
  await expect(page.locator("#pg-title")).toContainText("Assessment 01");

  for (let roomNumber = 1; roomNumber <= 20; roomNumber += 1) {
    await test.step(`complete assessment room ${String(roomNumber).padStart(2, "0")}`, async () => {
      console.info(`[YOL browser smoke] starting room ${roomNumber}`);
      await completeAssessmentRoom(page, roomNumber);
      console.info(`[YOL browser smoke] completed room ${roomNumber}`);
    });
  }

  expect(crashes).toEqual([]);
  expect(errors).toEqual([]);
  const snapshot = await page.evaluate(() => {
    const playerCode = window.psychGame?.getPlayerCode?.();
    const raw = playerCode ? localStorage.getItem(`psychgame_${playerCode}`) : null;
    if (!raw) return null;
    const session = JSON.parse(raw);
    return {
      events: session.events || [],
      completedRooms: (session.events || []).filter(event => event.type === "ROOM_COMPLETED").map(event => event.roomId)
    };
  });
  expect(snapshot).not.toBeNull();
  expect(snapshot.completedRooms).toHaveLength(20);
  expect(snapshot.events.some(event => String(event.type).startsWith("TRAINING_"))).toBe(false);

  const localKeys = await page.evaluate(() => {
    const code = window.psychGame.getPlayerCode();
    const raw = localStorage.getItem(`psychgame_${code}`);
    const current = JSON.parse(raw);
    localStorage.setItem("yol_local_sessions_v1", JSON.stringify([
      { playerCode: "OTHER-PATIENT", sessionId: "KEEP-OTHER-SESSION" },
      { playerCode: code, sessionId: current.sessionId, completed: true }
    ]));
    return { key: `psychgame_${code}`, sessionId: current.sessionId };
  });
  page.once("dialog", async dialog => {
    expect(dialog.message()).toContain("فقط نسخه‌های محلی همین جلسه");
    await dialog.accept();
  });
  await expect(page.locator("#pg-delete-local-session")).toBeVisible();
  await page.locator("#pg-delete-local-session").click();
  await expect(page.locator("#pg-completion-notice")).toContainText("این اقدام اطلاعات احتمالیِ ارسال‌شده به سرور را حذف نمی‌کند");
  const afterDeletion = await page.evaluate(key => ({
    current: localStorage.getItem(key),
    history: JSON.parse(localStorage.getItem("yol_local_sessions_v1") || "[]")
  }), localKeys.key);
  expect(afterDeletion.current).toBeNull();
  expect(afterDeletion.history).toEqual([
    { playerCode: "OTHER-PATIENT", sessionId: "KEEP-OTHER-SESSION" }
  ]);
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  const uploadAfterDeletion = await page.evaluate(() => window.psychGame.uploadCompletedSession());
  expect(uploadAfterDeletion).toEqual({ skipped: true, reason: "local-session-deleted" });
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  expect(await page.evaluate(key => localStorage.getItem(key), localKeys.key)).toBeNull();
});


test("clinician dashboard requires server authentication and labels local mode as a prototype", async ({ page }) => {
  let loginRequests = 0;
  await page.route("https://api.yol.test/**", async route => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": "http://127.0.0.1:4173",
      "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization, X-Bootstrap-Token"
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors, body: "" });
      return;
    }
    if (new URL(request.url()).pathname === "/api/auth/login") {
      loginRequests += 1;
      await route.fulfill({ status: 401, headers: cors, contentType: "application/json", body: JSON.stringify({ error: "اعتبارنامهٔ آزمایشی نامعتبر است." }) });
      return;
    }
    await route.fulfill({ status: 404, headers: cors, contentType: "application/json", body: "{}" });
  });
  await page.goto("./clinician.html", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(/YOL/);
  await expect(page.locator("body")).toContainText("حساب‌های مستقل متخصصان");
  await expect(page.locator("body")).toContainText("ساخت حساب مدیر اولیه");
  await expect(page.locator("#login")).toContainText("ورود با حساب متخصص");
  await expect(page.locator("#bootstrapAdmin")).toBeAttached();
  await expect(page.locator("#localLogin")).toBeAttached();
  await expect(page.locator("#accountAdminCard")).toBeHidden();

  await page.locator("#apiUrl").fill("https://api.yol.test");
  await page.locator("#username").fill("reviewer-one");
  await page.locator("#pin").fill("short");
  await page.locator("#login").click();
  await expect(page.locator("#authStatus")).toContainText("دست‌کم ۱۲ نویسه");
  expect(loginRequests).toBe(0);

  await page.locator("#pin").fill("YOL-reviewer-password-2026!");
  await page.locator("#login").click();
  expect(loginRequests).toBe(1);
  await expect(page.locator("#authStatus")).toContainText("اعتبارنامهٔ آزمایشی نامعتبر است");
  await expect(page.locator("#app")).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("yol_local_specialist_auth_v2"))).toBeNull();

  await page.locator("#apiUrl").fill("https://api.yol.test/path");
  await page.locator("#login").click();
  await expect(page.locator("#authStatus")).toContainText("فقط نشانی پایهٔ سرور");
  expect(loginRequests).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem("yol_local_specialist_auth_v2"))).toBeNull();
});

test("specialist signs in with an individual server account and reads a remote report", async ({ page }) => {
  const sessionToken = "individual-session-token-test";
  const seenAuthorization = [];
  let loginRequests = 0;
  await page.route("https://api.yol.test/**", async route => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": "http://127.0.0.1:4173",
      "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization, X-Bootstrap-Token"
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors, body: "" });
      return;
    }
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/login") {
      loginRequests += 1;
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ token: sessionToken, expiresInSeconds: 28800, user: { id: "clinician-1", username: "reviewer-one", role: "clinician" } })
      });
      return;
    }
    seenAuthorization.push(request.headers().authorization);
    if (url.pathname === "/api/patients") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify({ patients: [{ code: "P-90001", name: "Remote Test Patient" }] }) });
      return;
    }
    if (url.pathname === "/api/sessions/REMOTE-SESSION-01") {
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({
          id: "REMOTE-SESSION-01", playerCode: "P-90001", completed: true,
          report: {
            playerCode: "P-90001", sessionId: "REMOTE-SESSION-01", sessionStart: "2026-12-22T10:00:00.000Z",
            events: [
              { eventIndex: 0, type: "OBJECT_INTERACTION", roomId: "ROOM_15", taskVersion: "1.31.0", inputModality: "touch" },
              { eventIndex: 1, type: "ASSESSMENT_TRIAL_INTERRUPTED", roomId: "ROOM_15", interruptionReason: "document_hidden", elapsedTrialMs: 420 },
              { eventIndex: 2, type: "ASSESSMENT_TRIAL_INVALIDATED", roomId: "ROOM_15", invalidationReason: "visibility_interruption", interruptionDurationMs: 830 }
            ], eventCount: 3, completedRooms: ["ROOM_01", "ROOM_15"],
            assessmentRoomSummary: { ROOM_01: { investigationArea: "response_selection_inhibition", responseCount: 4, correctResponses: 3, meanResponseLatencyMs: 520, completionStatus: "completed" } },
            specialistReportFa: { scope: "گزارش توصیفی ۲۰ اتاق برای بازبینی متخصص.", interpretationBoundary: "این گزارش تشخیص مستقل نیست.", contextAndConfounders: { interpretationNote: "عوامل زمینه‌ای به‌صورت نظام‌مند گردآوری نشده‌اند." } },
            dataQuality: { observedRooms: ["ROOM_01"], missingRooms: [] },
            specialistReportEn: {
              title: "YOL Specialist Assessment Report", purpose: "Structured descriptive observations.",
              interpretationBoundary: "This report is not a diagnosis.", scopeLimitations: ["Prototype only."],
              observedBehavior: "Descriptive task results.", roomObservations: [],
              crossRoomSummary: { roomsWithSufficientDataCount: 1, roomsNotObservedCount: 19, roomsIncompleteCount: 0, roomsWithUnknownTrialPlanCount: 0, roomsWithDuplicateOutcomeEventsCount: 1, duplicateOutcomeEventCount: 2 },
              assessmentRooms: {
                ROOM_01: { investigationArea: "response_selection_inhibition", responseCount: 4, correctResponses: 3, meanResponseLatencyMs: 520, completionStatus: "completed" },
                ROOM_15: {
                  responseCount: 30, completionStatus: "completed",
                  inputModalityCounts: { keyboard: 2, mouse: 1, touch: 3, pen: 0, browserSmoke: 4, unknown: 1, textExportMarker: "ROOM15_MODALITY_EXPORT_INCLUDED" },
                  responseInhibitionSummary: { interruptedTrialCount: 3, invalidatedTrialCount: 2, textExportMarker: "ROOM15_INTERRUPTION_EXPORT_INCLUDED" }
                },
                ROOM_05: { responseCount: 12, repeatedCheckingSummary: { textExportMarker: "ROOM05_CHECKING_EXPORT_INCLUDED" }, completionStatus: "completed" },
                ROOM_06: { responseCount: 12, ambiguityIntegrationSummary: { textExportMarker: "ROOM06_AMBIGUITY_EXPORT_INCLUDED" }, completionStatus: "completed" },
                ROOM_18: { responseCount: 18, dividedAttentionSummary: { primaryAccuracyCost: 0.1, secondaryAccuracyCost: 0.2, interpretationStatus: "descriptive_prototype_only" }, completionStatus: "completed" },
                ROOM_19: { responseCount: 18, cognitiveFlexibilitySummary: { switchLatencyCostMs: 42, interpretationStatus: "descriptive_prototype_only" }, completionStatus: "completed" },
                ROOM_20: { investigationArea: "integrated_consistency_check", responseCount: 18, integratedConsistencySummary: { matchedAnchorPairCount: 9, matchedAnchorAgreementRate: 1, interpretationStatus: "descriptive_prototype_only" }, completionStatus: "completed" }
              }
            }
          }
        })
      });
      return;
    }
    await route.fulfill({
      status: 200, headers: cors, contentType: "application/json",
      body: JSON.stringify({ sessions: [{ id: "REMOTE-SESSION-01", sessionId: "REMOTE-SESSION-01", playerCode: "P-90001", receivedAt: "2026-12-22T10:00:00.000Z", completed: true, eventCount: 12 }] })
    });
  });

  await page.goto("./clinician.html", { waitUntil: "networkidle" });
  await page.locator("#apiUrl").fill("https://api.yol.test");
  await page.locator("#username").fill("reviewer-one");
  await page.locator("#pin").fill("YOL-reviewer-password-2026!");
  await page.locator("#login").click();

  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#authStatus")).toContainText("reviewer-one");
  await expect(page.locator("#results")).toContainText("Remote Test Patient");
  await page.locator('[data-record-code="P-90001"]').click();
  await expect(page.locator("#patientCard")).toContainText("REMOTE-SESSION-01");
  await page.locator('[data-remote-session="REMOTE-SESSION-01"]').click();
  await expect(page.locator("#reportCard")).toBeVisible();
  await expect(page.locator("#reportCard")).toContainText("REMOTE-SESSION-01");
  await expect(page.locator("#reportCard")).toContainText("اتاق‌های دارای داده کافی");
  await expect(page.locator("#reportCard")).toContainText("اتاق‌های مشاهده‌نشده");
  await expect(page.locator("#reportCard")).toContainText("اتاق‌های ناتمام");
  await expect(page.locator("#reportCard")).toContainText("اتاق‌های با برنامه نامشخص");
  await expect(page.locator("#reportCard")).toContainText("اتاق‌های دارای رویداد تکراری");
  await expect(page.locator("#reportCard")).toContainText("کل رویدادهای تکراری");
  await expect(page.locator("#reportCard")).toContainText("گزارش توصیفی ۲۰ اتاق");
  await expect(page.locator("#reportCard")).toContainText("توجه تقسیم‌شده");
  await expect(page.locator("#reportCard")).toContainText("انعطاف‌پذیری شناختی");
  await expect(page.locator("#reportCard")).toContainText("بررسی یکپارچگی");
  await expect(page.locator("#reportCard")).toContainText("ROOM05_CHECKING_EXPORT_INCLUDED");
  await expect(page.locator("#reportCard")).toContainText("ROOM06_AMBIGUITY_EXPORT_INCLUDED");
  await expect(page.locator("#reportCard")).toContainText("روش ورودی (K/M/T/P/B/?)");
  await expect(page.locator("#reportCard")).toContainText("K 2 · M 1 · T 3 · P 0 · B 4 · ? 1");
  await expect(page.locator("#reportCard")).toContainText("3 / 2");
  await expect(page.locator("#reportCard #exportJson")).toBeVisible();
  const printState = await page.evaluate(() => {
    const details = [...document.querySelectorAll("#reportCard details")];
    const initial = details.map(detail => detail.open);
    window.__yolPrintCalled = false;
    window.print = () => { window.__yolPrintCalled = true; };
    return { count: details.length, initial };
  });
  expect(printState.count).toBeGreaterThan(0);
  await page.locator("#reportCard #printReport").click();
  const printAfter = await page.evaluate(() => ({
    called: window.__yolPrintCalled,
    open: [...document.querySelectorAll("#reportCard details")].map(detail => detail.open),
    printClass: document.body.classList.contains("yol-print-report")
  }));
  expect(printAfter.called).toBe(true);
  expect(printAfter.open).toEqual(printState.initial);
  expect(printAfter.printClass).toBe(false);
  await expect(page.locator("#reportCard")).toContainText("نمونه اولیه؛ صرفاً توصیفی");
  await page.evaluate(() => {
    window.__yolSharedPayload = null;
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async payload => { window.__yolSharedPayload = payload.text; }
    });
  });
  page.once("dialog", async dialog => {
    expect(dialog.message()).toContain("اطلاعات حساس");
    await dialog.accept();
  });
  await page.locator("#reportCard #shareReport").click();
  const sharedPayload = await page.evaluate(() => window.__yolSharedPayload);
  expect(sharedPayload).toContain("شناسه پرونده، شناسه جلسه، زمان دقیق و مشخصات دستگاه حذف شده‌اند");
  expect(sharedPayload).not.toContain("P-90001");
  expect(sharedPayload).not.toContain("REMOTE-SESSION-01");
  expect(sharedPayload).not.toContain("2026-12-22T10:00:00.000Z");

  const jsonDownloadPromise = page.waitForEvent("download");
  page.once("dialog", async dialog => {
    expect(dialog.message()).toContain("اطلاعات حساس");
    await dialog.accept();
  });
  await page.locator("#reportCard #exportJson").click();
  const jsonDownload = await jsonDownloadPromise;
  expect(jsonDownload.suggestedFilename().endsWith(".json")).toBe(true);
  const jsonStream = await jsonDownload.createReadStream();
  let exportedJson = "";
  for await (const chunk of jsonStream) exportedJson += chunk.toString("utf8");
  const parsedExport = JSON.parse(exportedJson);
  expect(parsedExport.events).toEqual([
    { eventIndex: 0, type: "OBJECT_INTERACTION", roomId: "ROOM_15", taskVersion: "1.31.0", inputModality: "touch" },
    { eventIndex: 1, type: "ASSESSMENT_TRIAL_INTERRUPTED", roomId: "ROOM_15", interruptionReason: "document_hidden", elapsedTrialMs: 420 },
    { eventIndex: 2, type: "ASSESSMENT_TRIAL_INVALIDATED", roomId: "ROOM_15", invalidationReason: "visibility_interruption", interruptionDurationMs: 830 }
  ]);
  expect(parsedExport.specialistReportEn.assessmentRooms.ROOM_15.inputModalityCounts.touch).toBe(3);
  expect(parsedExport.specialistReportEn.assessmentRooms.ROOM_15.responseInhibitionSummary.invalidatedTrialCount).toBe(2);

  const textDownloadPromise = page.waitForEvent("download");
  page.once("dialog", async dialog => {
    expect(dialog.message()).toContain("اطلاعات حساس");
    await dialog.accept();
  });
  await page.locator("#reportCard #exportText").click();
  const textDownload = await textDownloadPromise;
  expect(textDownload.suggestedFilename()).toMatch(/\.txt$/);
  const textStream = await textDownload.createReadStream();
  let exportedText = "";
  for await (const chunk of textStream) exportedText += chunk.toString("utf8");
  expect(exportedText).toContain("ROOM05_CHECKING_EXPORT_INCLUDED");
  expect(exportedText).toContain("ROOM06_AMBIGUITY_EXPORT_INCLUDED");
  expect(exportedText).toContain("ROOM15_INTERRUPTION_EXPORT_INCLUDED");
  expect(exportedText).toContain("ROOM15_MODALITY_EXPORT_INCLUDED");

  expect(seenAuthorization.length).toBeGreaterThanOrEqual(3);
  expect(seenAuthorization.every(value => value === "Bearer " + sessionToken)).toBe(true);
  const persisted = await page.evaluate(() => ({
    local: Object.keys(localStorage).some(key => /token/i.test(key)),
    session: sessionStorage.getItem("yol_access_token")
  }));
  expect(persisted.local).toBe(false);
  expect(persisted.session).toBe(sessionToken);
});


test("administrator can assign and revoke a patient from a clinician in the dashboard", async ({ page }) => {
  let assignedClinicians = [];
  const assignmentChanges = [];
  await page.route("https://api.yol.test/**", async route => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": "http://127.0.0.1:4173",
      "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization, X-Bootstrap-Token"
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors, body: "" });
      return;
    }
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/login") {
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ token: "admin-session-token-test", expiresInSeconds: 28800, user: { id: "admin-1", username: "yol-admin", role: "admin" } })
      });
      return;
    }
    if (url.pathname === "/api/patients" && request.method() === "GET") {
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ patients: [{ code: "P-90002", name: "Assignment Test Patient", assignedClinicians }] })
      });
      return;
    }
    if (url.pathname === "/api/sessions" && request.method() === "GET") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify({ sessions: [] }) });
      return;
    }
    if (url.pathname === "/api/clinicians" && request.method() === "GET") {
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ clinicians: [{ username: "yol-admin", role: "admin", active: true }, { username: "reviewer-one", role: "clinician", active: true }] })
      });
      return;
    }
    if (url.pathname === "/api/patients/P-90002/assignment" && request.method() === "PATCH") {
      const body = request.postDataJSON();
      assignmentChanges.push(body);
      assignedClinicians = body.assigned ? [body.username] : assignedClinicians.filter(name => name !== body.username);
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ patient: { code: "P-90002", name: "Assignment Test Patient", assignedClinicians } })
      });
      return;
    }
    await route.fulfill({ status: 404, headers: cors, contentType: "application/json", body: JSON.stringify({ error: "Not found" }) });
  });

  page.on("dialog", dialog => dialog.accept("reviewer-one"));
  await page.goto("./clinician.html", { waitUntil: "networkidle" });
  await page.locator("#apiUrl").fill("https://api.yol.test");
  await page.locator("#username").fill("yol-admin");
  await page.locator("#pin").fill("YOL-admin-password-2026!");
  await page.locator("#login").click();

  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#accountAdminCard")).toBeVisible();
  await page.locator('[data-record-code="P-90002"]').click();
  await expect(page.locator("#patientCard")).toContainText("هیچ متخصصی");
  await page.locator("#assignClinicianToPatient").click();
  await expect(page.locator("#patientCard")).toContainText("reviewer-one");
  expect(assignmentChanges).toEqual([{ username: "reviewer-one", assigned: true }]);

  await page.locator("#unassignClinicianFromPatient").click();
  await expect(page.locator("#patientCard")).toContainText("هیچ متخصصی");
  expect(assignmentChanges).toEqual([
    { username: "reviewer-one", assigned: true },
    { username: "reviewer-one", assigned: false }
  ]);
});



test("administrator can delete a complete remote patient record with a required reason", async ({ page }) => {
  let patientExists = true;
  let deletionPayload = null;
  await page.route("https://api.yol.test/**", async route => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": "http://127.0.0.1:4173",
      "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization, X-Bootstrap-Token"
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors, body: "" });
      return;
    }
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/login") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ token: "admin-delete-patient-test", expiresInSeconds: 28800,
          user: { id: "admin-delete", username: "yol-admin", role: "admin" } }) });
      return;
    }
    if (url.pathname === "/api/patients" && request.method() === "GET") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ patients: patientExists ? [{ code: "P-DELETE-ALL", name: "Whole Record Test", assignedClinicians: ["reviewer-one"] }] : [] }) });
      return;
    }
    if (url.pathname === "/api/sessions" && request.method() === "GET") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ sessions: patientExists ? [{ id: "WHOLE-SESSION-01", sessionId: "WHOLE-SESSION-01",
          playerCode: "P-DELETE-ALL", receivedAt: "2026-12-30T08:00:00.000Z", completed: true, eventCount: 2 }] : [] }) });
      return;
    }
    if (url.pathname === "/api/clinicians") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ clinicians: [{ username: "yol-admin", role: "admin", active: true }] }) });
      return;
    }
    if (url.pathname === "/api/patients/P-DELETE-ALL" && request.method() === "DELETE") {
      deletionPayload = request.postDataJSON();
      patientExists = false;
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ ok: true, code: "P-DELETE-ALL", deletedSessions: 1, deleted: true }) });
      return;
    }
    await route.fulfill({ status: 404, headers: cors, contentType: "application/json",
      body: JSON.stringify({ error: "Not found" }) });
  });
  page.on("dialog", async dialog => {
    if (dialog.type() === "confirm") await dialog.accept();
    else if (dialog.type() === "prompt") await dialog.accept("Approved full patient privacy deletion");
    else await dialog.accept();
  });
  await page.goto("./clinician.html", { waitUntil: "networkidle" });
  await page.locator("#apiUrl").fill("https://api.yol.test");
  await page.locator("#username").fill("yol-admin");
  await page.locator("#pin").fill("TestPassword-Only-For-Browser");
  await page.locator("#login").click();
  await expect(page.locator("#app")).toBeVisible();
  await page.locator('[data-record-code="P-DELETE-ALL"]').click();
  await expect(page.locator("#deleteRemotePatient")).toBeVisible();
  await page.locator("#deleteRemotePatient").click();
  await expect(page.locator("#patientCard")).toBeHidden();
  expect(deletionPayload).toEqual({ reason: "Approved full patient privacy deletion" });
});

test("administrator can delete a remote session with a required reason", async ({ page }) => {
  let sessionExists = true;
  let deletionPayload = null;
  await page.route("https://api.yol.test/**", async route => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": "http://127.0.0.1:4173",
      "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization, X-Bootstrap-Token"
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors, body: "" });
      return;
    }
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/login") {
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ token: "admin-delete-session-test", expiresInSeconds: 28800,
          user: { id: "admin-delete", username: "yol-admin", role: "admin" } })
      });
      return;
    }
    if (url.pathname === "/api/patients") {
      await route.fulfill({
        status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ patients: [{ code: "P-DELETE-01", name: "Deletion Test Patient", assignedClinicians: [] }] })
      });
      return;
    }
    if (url.pathname === "/api/sessions" && request.method() === "GET") {
      const sessions = sessionExists ? [{
        id: "REMOTE-DELETE-01", sessionId: "REMOTE-DELETE-01", playerCode: "P-DELETE-01",
        receivedAt: "2026-12-30T08:00:00.000Z", completed: true, eventCount: 3
      }] : [];
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ sessions }) });
      return;
    }
    if (url.pathname === "/api/clinicians") {
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ clinicians: [{ username: "yol-admin", role: "admin", active: true }] }) });
      return;
    }
    if (url.pathname === "/api/sessions/REMOTE-DELETE-01" && request.method() === "DELETE") {
      deletionPayload = request.postDataJSON();
      sessionExists = false;
      await route.fulfill({ status: 200, headers: cors, contentType: "application/json",
        body: JSON.stringify({ ok: true, id: "REMOTE-DELETE-01", deleted: true }) });
      return;
    }
    await route.fulfill({ status: 404, headers: cors, contentType: "application/json",
      body: JSON.stringify({ error: "Not found" }) });
  });
  page.on("dialog", async dialog => {
    if (dialog.type() === "confirm") await dialog.accept();
    else if (dialog.type() === "prompt") await dialog.accept("Approved privacy request");
    else await dialog.accept();
  });
  await page.goto("./clinician.html", { waitUntil: "networkidle" });
  await page.locator("#apiUrl").fill("https://api.yol.test");
  await page.locator("#username").fill("yol-admin");
  await page.locator("#pin").fill("TestPassword-Only-For-Browser");
  await page.locator("#login").click();
  await expect(page.locator("#app")).toBeVisible();
  await page.locator('[data-record-code="P-DELETE-01"]').click();
  await expect(page.locator('[data-delete-remote-id="REMOTE-DELETE-01"]')).toBeVisible();
  await page.locator('[data-delete-remote-id="REMOTE-DELETE-01"]').click();
  await expect(page.locator("#patientCard")).toContainText("برای این پرونده هنوز جلسه‌ای روی سرور ثبت نشده است");
  expect(deletionPayload).toEqual({ reason: "Approved privacy request" });
});
