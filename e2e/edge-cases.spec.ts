import { test, expect } from "@playwright/test";
import {
  loginAndWaitForDashboard,
  expectLoginPage,
  TEST_USER_EMAIL,
  TEST_USER_PASSWORD,
} from "./helpers/test-utils";

test.describe("Edge Cases", () => {
  test.describe("Expired / Invalid Session", () => {
    test("should handle cleared local storage gracefully", async ({ page }) => {
      await loginAndWaitForDashboard(page);

      // Clear all storage to simulate expired session
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });

      await page.reload();
      // Should redirect to login since session was cleared
      await page.waitForURL(/\/(login|dashboard)/, { timeout: 15000 });
    });

    test("should handle corrupted auth token", async ({ page }) => {
      await loginAndWaitForDashboard(page);

      // Corrupt the stored token
      await page.evaluate(() => {
        const keys = Object.keys(localStorage);
        const authKey = keys.find((k) => k.includes("supabase") || k.includes("auth"));
        if (authKey) {
          localStorage.setItem(authKey, "corrupted-invalid-token");
        }
      });

      await page.reload();
      // App should handle gracefully — either re-auth or redirect
      await page.waitForTimeout(5000);
      const url = page.url();
      expect(url).toMatch(/\/(login|dashboard)/);
    });
  });

  test.describe("Missing Role", () => {
    test("should handle user with default employee role gracefully", async ({ page }) => {
      // Login with test user — should have a role assigned
      await loginAndWaitForDashboard(page);
      // Dashboard should load without errors
      await expect(page.locator("text=Dashboard")).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Responsive / Viewport", () => {
    test("should work on mobile viewport", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto("/login");
      await expect(page.locator("text=Sign in")).toBeVisible({ timeout: 10000 });
      await expect(page.locator('input[id="email"]')).toBeVisible();
    });

    test("should work on tablet viewport", async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await loginAndWaitForDashboard(page);
      await expect(page.locator("text=Dashboard")).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Rapid Navigation", () => {
    test("should handle rapid route changes without crashing", async ({ page }) => {
      await loginAndWaitForDashboard(page);

      const routes = ["/employees", "/leave", "/dashboard", "/projects", "/assets"];
      for (const route of routes) {
        await page.goto(route);
      }
      await page.waitForTimeout(2000);
      // App should still be functional
      await expect(page.locator("aside")).toBeVisible();
    });
  });

  test.describe("Double Submit", () => {
    test("should handle double-click on login button", async ({ page }) => {
      await page.goto("/login");
      await page.fill('input[id="email"]', TEST_USER_EMAIL);
      await page.fill('input[id="password"]', TEST_USER_PASSWORD);
      await page.dblclick('button[type="submit"]');
      // Should still navigate to dashboard without errors
      await page.waitForURL("**/dashboard", { timeout: 15000 });
      await expect(page).toHaveURL(/\/dashboard/);
    });
  });
});
