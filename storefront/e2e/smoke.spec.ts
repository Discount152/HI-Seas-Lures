import { test, expect } from "@playwright/test";

test.describe("Public storefront smoke", () => {
  test("homepage loads", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "networkidle" });
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole("navigation").first()).toBeVisible({ timeout: 15000 });
  });

  test("shop catalog loads", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.getByRole("heading", { name: /all baits/i }).first()).toBeVisible({ timeout: 15000 });
  });

  test("/products redirects to /shop", async ({ page }) => {
    await page.goto("/products");
    await expect(page).toHaveURL(/\/shop/);
  });

  test("limited page loads", async ({ page }) => {
    await page.goto("/limited");
    await expect(page.getByRole("heading", { name: /limited drops/i }).first()).toBeVisible({ timeout: 15000 });
  });

  test("lure finder page loads", async ({ page }) => {
    await page.goto("/lure-finder");
    await expect(page.getByText(/choose your adventure|water type|fresh water/i).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test("/builder redirects to /lure-finder", async ({ page }) => {
    await page.goto("/builder");
    await expect(page).toHaveURL(/\/lure-finder$/);
  });

  test("/Builder redirects to /lure-finder", async ({ page }) => {
    await page.goto("/Builder");
    await expect(page).toHaveURL(/\/lure-finder$/);
  });

  test("/builder/results redirects to /lure-finder/results preserving query", async ({ page }) => {
    await page.goto("/builder/results?water_type=salt&species=seabass&depth_current=mid_steady");
    await expect(page).toHaveURL(/\/lure-finder\/results\?water_type=salt&species=seabass&depth_current=mid_steady/);
  });
});

test.describe("Back office smoke (/bo)", () => {
  test("loads dashboard or login", async ({ page }) => {
    await page.goto("/bo/dashboard");
    const dashboard = page.getByText(/dashboard/i).first();
    const login = page.getByText(/sign in|log in/i).first();
    await expect(dashboard.or(login)).toBeVisible({ timeout: 15000 });
  });

  test("login page loads", async ({ page }) => {
    await page.goto("/bo/login", { waitUntil: "networkidle" });
    await expect(page.locator("#email")).toBeVisible({ timeout: 15000 });
  });

  test("navigates to Orders when authenticated", async ({ page }) => {
    await page.goto("/bo/dashboard");
    await page.waitForLoadState("networkidle");
    const ordersLink = page.getByRole("link", { name: /orders/i }).first();
    if (await ordersLink.isVisible()) {
      await ordersLink.click();
      await expect(page).toHaveURL(/\/bo\/orders/);
    }
  });

  test("legacy finance redirect works", async ({ page }) => {
    const response = await page.goto("/bo/bank", { waitUntil: "commit" });
    expect(response?.url() ?? page.url()).toMatch(/\/bo\/finance\/bank/);
  });
});
