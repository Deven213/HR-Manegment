import { test, expect } from "@playwright/test";
import {
  login,
  loginAndWaitForDashboard,
  expectLoginPage,
  INVALID_EMAIL,
  INVALID_PASSWORD,
} from "./helpers/test-utils";

test.describe("Error Handling", () => {
  test.describe("Unauthorized Access", () => {
    test("should not access protected routes without auth", async ({ page }) => {
      const protectedRoutes = ["/dashboard", "/employees", "/leave", "/payroll", "/assets", "/projects", "/documents", "/reports", "/settings"];

      for (const route of protectedRoutes) {
        await page.goto(route);
        await page.waitForURL("**/login", { timeout: 10000 });
        await expect(page).toHaveURL(/\/login/);
      }
    });
  });

  test.describe("API Failure Handling", () => {
    test("should handle network errors gracefully on dashboard", async ({ page }) => {
      await loginAndWaitForDashboard(page);

      // Block Supabase REST API
      await page.route("**/rest/v1/**", (route) => route.abort("failed"));

      // Navigate to a data page
      await page.click('a[href="/employees"]');
      await page.waitForURL("**/employees", { timeout: 10000 });
      await page.waitForTimeout(3000);

      // Page should not crash — should still be on employees
      await expect(page).toHaveURL(/\/employees/);
    });

    test("should handle slow network gracefully", async ({ page }) => {
      await loginAndWaitForDashboard(page);

      // Slow down all Supabase requests
      await page.route("**/rest/v1/**", async (route) => {
        await new Promise((r) => setTimeout(r, 5000));
        await route.continue();
      });

      await page.click('a[href="/projects"]');
      await page.waitForURL("**/projects", { timeout: 10000 });
      // Page should not crash
      await expect(page).toHaveURL(/\/projects/);
    });
  });

  test.describe("Invalid Inputs", () => {
    test("should reject login with empty fields", async ({ page }) => {
      await page.goto("/login");
      await page.click('button[type="submit"]');
      // Should stay on login (HTML validation prevents submission)
      await expect(page).toHaveURL(/\/login/);
    });

    test("should reject login with malformed email", async ({ page }) => {
      await login(page, "not-an-email", "password123");
      // HTML5 email validation or app-level error
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
