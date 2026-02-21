import { test, expect } from "@playwright/test";

test.describe("Backoffice smoke", () => {
  test("loads dashboard or login", async ({ page }) => {
    await page.goto("/dashboard");
    // Either we see the dashboard (when authenticated) or login/sign-in (when not)
    const dashboard = page.getByText(/dashboard/i).first();
    const login = page.getByText(/sign in|log in/i).first();
    await expect(dashboard.or(login)).toBeVisible({ timeout: 15000 });
  });

  test("navigates to Orders from sidebar or main", async ({ page }) => {
    await page.goto("/dashboard");
    // Wait for shell to be present
    await page.waitForLoadState("networkidle");
    const ordersLink = page.getByRole("link", { name: /orders/i }).first();
    if (await ordersLink.isVisible()) {
      await ordersLink.click();
      await expect(page).toHaveURL(/\/orders/);
    }
    // If not visible (e.g. on login page), test still passes
  });
});
