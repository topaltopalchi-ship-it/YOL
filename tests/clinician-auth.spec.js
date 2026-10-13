import { test, expect } from "@playwright/test";

test("clinician can create and use a local account on this device", async ({ page }) => {
  await page.goto("clinician.html", { waitUntil: "networkidle" });
  await expect(page.locator("#authCard")).toBeVisible();

  const username = "specialist-test";
  const password = "local-test-password-123";
  await page.locator("#username").fill(username);
  await page.locator("#pin").fill(password);
  await page.locator("#login").click();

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
  await page.locator("#username").fill(username);
  await page.locator("#pin").fill(password);
  await page.locator("#login").click();
  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#authCard")).toBeHidden();
});


test("patient and session rows open when tapped", async ({ page }) => {
  await page.goto("clinician.html", { waitUntil: "networkidle" });
  await page.locator("#username").fill("specialist-test");
  await page.locator("#pin").fill("local-test-password-123");
  await page.locator("#login").click();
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
  await expect(page.locator("#reportCard")).toContainText("گزارش محلی جلسه");
  await expect(page.locator("#printReport")).toBeVisible();
});
