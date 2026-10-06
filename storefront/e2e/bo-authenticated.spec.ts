import { test, expect } from "@playwright/test";

const email = process.env.BO_TEST_EMAIL?.trim();
const password = process.env.BO_TEST_PASSWORD?.trim();

test.describe("Authenticated back office", () => {
  test.skip(!email || !password, "Set BO_TEST_EMAIL and BO_TEST_PASSWORD to run");

  test("staff login and core pages load", async ({ page }) => {
    await page.goto("/bo/login");
    await page.locator("#email").fill(email!);
    await page.locator("#password").fill(password!);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/bo\/(dashboard|change-password)/, { timeout: 20000 });

    if (page.url().includes("/change-password")) {
      test.skip(true, "Staff must change password before regression can continue");
    }

    await page.goto("/bo/orders");
    await expect(page.getByText(/orders/i).first()).toBeVisible({ timeout: 20000 });

    await page.goto("/bo/products");
    await expect(page.getByText(/products/i).first()).toBeVisible({ timeout: 20000 });

    await page.goto("/bo/customers");
    await expect(page.getByText(/customers/i).first()).toBeVisible({ timeout: 20000 });
  });
});
