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
