import { test, expect, type Page } from "@playwright/test";
import { gotoHydrated } from "./hydrated";

// playwright.config.ts gives the server a dummy email key, so the sign-up is offered.
// Every test answers /api/account/link itself: nothing is ever sent.
const LINK = "**/api/account/link";
const START = "বিনিয়োগের মেয়াদ শেষ হলে খবর পান";
const alert = (page: Page) => page.locator("main, body").getByRole("alert").filter({ hasText: /\S/ });

async function sendTo(page: Page, email: string) {
  await gotoHydrated(page, "/tracker");
  await page.getByRole("button", { name: START }).click();
  await page.getByRole("button", { name: "ইমেইলে জানান" }).click();
  await page.getByLabel("ইমেইল").fill(email);
  await page.getByRole("button", { name: "লিংক পাঠাও" }).click();
}

test("a dropped connection shows a message and leaves the button usable", async ({ page }) => {
  await page.route(LINK, (route) => route.abort("internetdisconnected"));
  await sendTo(page, "a@example.com");
  await expect(alert(page)).toContainText("ইন্টারনেট সংযোগ");
  await expect(page.getByRole("button", { name: "লিংক পাঠাও" })).toBeEnabled();
});

test("after the link is sent, the address can be changed and sent again", async ({ page }) => {
  await page.route(LINK, (route) => route.fulfill({ json: { ok: true } }));
  await sendTo(page, "typo@example.com");
  await expect(page.getByText("typo@example.com এ পাঠানো লিংকটি দেখুন।")).toBeVisible();
  await page.getByRole("button", { name: "বদলান / আবার পাঠান" }).click();
  await page.getByRole("button", { name: "ইমেইলে জানান" }).click();
  await expect(page.getByLabel("ইমেইল")).toHaveValue("typo@example.com");
});

test("a refused address is explained in Bangla", async ({ page }) => {
  await sendTo(page, "not-an-email"); // the real route refuses this before anything is sent
  await expect(alert(page)).toContainText("ইমেইল ঠিকানাটি ঠিক মনে হচ্ছে না");
});

test("?linked=1 alone does not claim reminders are on", async ({ page }) => {
  await gotoHydrated(page, "/tracker?linked=1");
  await expect(page.getByRole("button", { name: START })).toBeVisible();
  await expect(page.getByText("reminder চালু আছে")).toHaveCount(0);
});

test("the site still works when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await gotoHydrated(page, "/tracker");
  await expect(page.getByText("এখনো কোনো বিনিয়োগ যোগ করেননি।")).toBeVisible();
});

for (const width of [320, 360]) {
  test(`the expected-rate box is readable at ${width}px in Bangla`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await gotoHydrated(page, "/tracker");
    const rate = page.getByLabel("প্রত্যাশিত রেট (%)");
    expect((await rate.boundingBox())!.width).toBeGreaterThan(100);
    const form = (await page.locator("form", { has: rate }).boundingBox())!;
    const add = (await page.locator("form", { has: rate }).getByRole("button", { name: "যোগ করুন" }).boundingBox())!;
    expect(add.x + add.width).toBeLessThanOrEqual(form.x + form.width + 0.5);
  });
}
