import { test, expect } from "@playwright/test";

const base = process.env.PLAYWRIGHT_BASE_URL ?? "https://hi-seaslures.com";

test.describe("Production acceptance", () => {
  test.use({ baseURL: base });

  test("storefront homepage", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.getByRole("navigation").first()).toBeVisible({ timeout: 20000 });
  });

  test("shop catalog", async ({ page }) => {
    await page.goto("/shop", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /all baits/i }).first()).toBeVisible({ timeout: 20000 });
  });

  test("unified back office login at /bo", async ({ page }) => {
    const response = await page.goto("/bo/login", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator("#email")).toBeVisible({ timeout: 20000 });
  });

  test("legacy /bo/bank redirects to finance", async ({ page }) => {
    const response = await page.goto("/bo/bank", { waitUntil: "commit" });
    expect(response?.url() ?? page.url()).toMatch(/\/bo\/finance\/bank/);
  });

  test("legacy /products redirects to /shop", async ({ page }) => {
    await page.goto("/products", { waitUntil: "commit" });
    await expect(page).toHaveURL(/\/shop/);
  });
});
