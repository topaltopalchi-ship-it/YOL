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
    expect(safety).toBeLessThan(40);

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
          { timeout: 5000 }
        );
      }
      const divided = await state(page);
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

    if (roomNumber === 6 || (roomNumber === 12 && current.trialIndex % 2 === 1)) {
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
  test.setTimeout(180000);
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
    await completeAssessmentRoom(page, roomNumber);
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
});


test("clinician dashboard clearly labels shared-token access as a prototype", async ({ page }) => {
  await page.goto("./clinician.html", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(/YOL/);
  await expect(page.locator("body")).toContainText("کلید مشترک مدیر سرور");
  await expect(page.locator("body")).toContainText("حساب مستقل");
  await expect(page.locator("body")).toContainText("نام کاربری و رمز عبور پایین فقط قفل محلی آزمایشی هستند");
  await expect(page.locator("#login")).toContainText("اتصال سروری / ورود محلی آزمایشی");
});
