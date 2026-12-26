import { test, expect } from "@playwright/test";

test("clinician can create and use a local account on this device", async ({ page }) => {
  await page.goto("clinician.html", { waitUntil: "networkidle" });
  await page.locator("details").filter({ hasText: "ورود محلی آزمایشی" }).evaluate(details => { details.open = true; });
  await expect(page.locator("#authCard")).toBeVisible();

  const username = "specialist-test";
  const password = "local-test-password-123";
  await page.locator("#username").fill(username);
  await page.locator("#pin").fill(password);
  await page.locator("#localLogin").click();

  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#authCard")).toBeHidden();
  await expect(page.locator("#authStatus")).toContainText("حساب محلی متخصص ساخته شد");

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("yol_local_specialist_auth_v2")));
  expect(saved.username).toBe(username);
  expect(saved.passwordHash).toBeTruthy();
  expect(saved.passwordHash).not.toBe(password);
  expect(JSON.stringify(saved)).not.toContain(password);

  // Lock the panel, then verify the same local credentials work again.
  await page.locator("#logout").click();
  await expect(page.locator("#authCard")).toBeVisible();
  await page.locator("details").filter({ hasText: "ورود محلی آزمایشی" }).evaluate(details => { details.open = true; });
  await page.locator("#username").fill(username);
  await page.locator("#pin").fill(password);
  await page.locator("#localLogin").click();
  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#authCard")).toBeHidden();
});


test("patient and session rows open when tapped", async ({ page }) => {
  await page.goto("clinician.html", { waitUntil: "networkidle" });
  await page.locator("details").filter({ hasText: "ورود محلی آزمایشی" }).evaluate(details => { details.open = true; });
  await page.locator("#username").fill("specialist-test");
  await page.locator("#pin").fill("local-test-password-123");
  await page.locator("#localLogin").click();
  await expect(page.locator("#app")).toBeVisible();

  await page.evaluate(() => {
    localStorage.setItem("yol_local_patients_v1", JSON.stringify([
      { code: "P-12345", name: "بیمار آزمایشی" }
    ]));
    localStorage.setItem("yol_local_sessions_v1", JSON.stringify([
      {
        playerCode: "P-12345",
        sessionId: "SESSION-TEST",
        sessionStart: "2026-10-12T10:00:00.000Z",
        events: [{ type: "GAME_START", elapsedMs: 0 }],
        analysis: { summary: { testMetric: 1 } },
        completedRooms: []
      }
    ]));
  });
  await page.locator("#refreshBtn").click();

  // Tapping anywhere on the patient row should open its file, not only the small button.
  await page.locator('[data-record-code="P-12345"]').click();
  await expect(page.locator("#patientCard")).toBeVisible();
  await expect(page.locator("#patientCard")).toContainText("بیمار آزمایشی");

  // Tapping the session row should open the report.
  await page.locator('[data-session-index="0"]').click();
  await expect(page.locator("#reportCard")).toBeVisible();
  await expect(page.locator("#reportCard")).toContainText("YOL Specialist Assessment Report");
});


test("specialist can import an offline YOL session file and open its report", async ({ page }) => {
  await page.goto("clinician.html", { waitUntil: "networkidle" });
  await page.locator("details").filter({ hasText: "ورود محلی آزمایشی" }).evaluate(details => { details.open = true; });
  await page.locator("#username").fill("specialist-import-test");
  await page.locator("#pin").fill("local-test-password-456");
  await page.locator("#localLogin").click();
  await expect(page.locator("#app")).toBeVisible();

  page.on("dialog", async dialog => {
    expect(dialog.type()).toBe("prompt");
    await dialog.accept("بیمار آزمایشی");
  });
  const exportData = {
    format: "YOL_SESSION_EXPORT",
    version: 1,
    exportedAt: "2026-10-12T12:00:00.000Z",
    session: {
      playerCode: "P-54321",
      sessionId: "offline-session-test",
      sessionStart: "2026-10-12T10:00:00.000Z",
      events: [{ type: "GAME_START", elapsedMs: 0 }],
      analysis: { summary: { totalEvents: 1 } },
      phase1Profile: {},
      completedRooms: []
    }
  };
  await page.locator("#importFile").setInputFiles({
    name: "YOL-test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(exportData))
  });
  await expect(page.locator("#importStatus")).toContainText("گزارش روی همین دستگاه وارد شد");
  await expect(page.locator("#patientCard")).toContainText("بیمار آزمایشی");
  await page.locator('[data-session-index="0"]').click();
  await expect(page.locator("#reportCard")).toBeVisible();
  await expect(page.locator("#reportCard")).toContainText("offline-session-test");
});


test("specialist can connect to the protected API with an individual session token", async ({ page }) => {
  const token = "test-clinician-session-token-012345678901234567890123";
  const seenAuthorization = [];
  await page.route("https://api.yol.test/**", async route => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": "http://127.0.0.1:4173",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization"
    };
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors, body: "" });
      return;
    }
    if (request.url().endsWith("/api/auth/login")) {
      await route.fulfill({
        status: 200,
        headers: cors,
        contentType: "application/json",
        body: JSON.stringify({ token, user: { username: "reviewer-one", role: "clinician" } })
      });
      return;
    }
    seenAuthorization.push(request.headers().authorization);
    if (request.url().endsWith("/api/patients")) {
      await route.fulfill({
        status: 200,
        headers: cors,
        contentType: "application/json",
        body: JSON.stringify({ patients: [{ code: "P-90001", name: "Remote Test Patient" }] })
      });
      return;
    }
    if (request.url().endsWith("/api/sessions/REMOTE-SESSION-01")) {
      await route.fulfill({
        status: 200,
        headers: cors,
        contentType: "application/json",
        body: JSON.stringify({
          id: "REMOTE-SESSION-01",
          playerCode: "P-90001",
          completed: true,
          report: {
            playerCode: "P-90001",
            sessionId: "REMOTE-SESSION-01",
            sessionStart: "2026-12-22T10:00:00.000Z",
            events: [],
            eventCount: 0,
            completedRooms: ["ROOM_01"],
            assessmentRoomSummary: {
              ROOM_01: {
                investigationArea: "response_selection_inhibition",
                responseCount: 4,
                correctResponses: 3,
                meanResponseLatencyMs: 520,
                completionStatus: "completed"
              }
            },
            dataQuality: { observedRooms: ["ROOM_01"], missingRooms: [] },
            specialistReportEn: {
              title: "YOL Specialist Assessment Report",
              purpose: "Structured descriptive observations.",
              interpretationBoundary: "This report is not a diagnosis.",
              scopeLimitations: ["Prototype only."],
              observedBehavior: "Descriptive task results.",
              roomObservations: [],
              assessmentRooms: {
                ROOM_01: {
                  investigationArea: "response_selection_inhibition",
                  responseCount: 4,
                  correctResponses: 3,
                  meanResponseLatencyMs: 520,
                  completionStatus: "completed"
                }
              }
            }
          }
        })
      });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify({
        sessions: [{
          id: "REMOTE-SESSION-01",
          sessionId: "REMOTE-SESSION-01",
          playerCode: "P-90001",
          receivedAt: "2026-12-22T10:00:00.000Z",
          completed: true,
          eventCount: 12
        }]
      })
    });
  });

  await page.goto("clinician.html", { waitUntil: "networkidle" });
  await page.locator("details").filter({ hasText: "ورود محلی آزمایشی" }).evaluate(details => { details.open = true; });
  await page.locator("#apiUrl").fill("https://api.yol.test");
  await page.locator("#username").fill("reviewer-one");
  await page.locator("#pin").fill("test-clinician-password-123");
  await page.locator("#login").click();

  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#results")).toContainText("Remote Test Patient");
  await page.locator('[data-record-code="P-90001"]').click();
  await expect(page.locator("#patientCard")).toContainText("REMOTE-SESSION-01");
  await page.locator('[data-remote-session="REMOTE-SESSION-01"]').click();
  await expect(page.locator("#reportCard")).toBeVisible();
  await expect(page.locator("#reportCard")).toContainText("REMOTE-SESSION-01");

  expect(seenAuthorization.length).toBeGreaterThanOrEqual(3);
  expect(seenAuthorization.every(value => value === "Bearer " + token)).toBe(true);
  const persistedToken = await page.evaluate(() =>
    Object.keys(localStorage).some(key => /access.?token|admin.?token/i.test(key))
  );
  expect(persistedToken).toBe(false);
  const sessionToken = await page.evaluate(() => sessionStorage.getItem("yol_access_token"));
  expect(sessionToken).toBe(token);
});
