import { test, expect } from "@playwright/test";

const API = "https://psychgame-api.topaltopalchi.workers.dev";
const TOKEN_KEY = "psychgame_clinician_token";

test("clinician page restores a valid session token on reload", async ({ page }) => {
  await page.route(`${API}/api/patients**`, async route => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ patients: [] })
    });
  });

  await page.addInitScript(({ key, token }) => {
    sessionStorage.setItem(key, token);
  }, { key: TOKEN_KEY, token: "test-admin-token" });

  await page.goto("/clinician.html", { waitUntil: "networkidle" });

  await expect(page.locator("#authStatus")).toHaveText("دسترسی تأیید شد.");
  await expect(page.locator("#authCard")).toBeHidden();
  await expect(page.locator("#app")).toBeVisible();
  await expect(page.locator("#results")).toContainText("نام یا کد بیمار را وارد کنید.");
});

test("clinician login rejects an invalid token and does not retain it", async ({ page }) => {
  await page.route(`${API}/api/patients**`, async route => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: "Unauthorized" })
    });
  });

  await page.goto("/clinician.html", { waitUntil: "networkidle" });
  await page.locator("#adminToken").fill("invalid-test-token");
  await page.locator("#login").click();

  await expect(page.locator("#authStatus")).toContainText("دسترسی رد شد");
  await expect(page.locator("#authCard")).toBeVisible();
  await expect(page.locator("#app")).toBeHidden();
  expect(await page.evaluate(key => sessionStorage.getItem(key), TOKEN_KEY)).toBeNull();
});
