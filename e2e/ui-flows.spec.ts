import { test, expect } from "@playwright/test";
import {
  loginAndWaitForDashboard,
  expectLoginPage,
} from "./helpers/test-utils";

test.describe("UI Flows", () => {
  test.describe("Landing / Login Page", () => {
    test("should load login page at root URL", async ({ page }) => {
      await page.goto("/");
      // Should redirect to /login or /dashboard
      await page.waitForURL(/\/(login|dashboard)/, { timeout: 10000 });
    });

    test("should display HRFlow branding", async ({ page }) => {
      await page.goto("/login");
      await expect(page.locator("text=HRFlow")).toBeVisible({ timeout: 10000 });
    });

    test("should display welcome message on desktop", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/login");
      await expect(page.locator("text=Welcome to HRFlow")).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Dashboard", () => {
    test.beforeEach(async ({ page }) => {
      await loginAndWaitForDashboard(page);
    });

    test("should display dashboard with stat cards", async ({ page }) => {
      // Dashboard should have stat cards
      await expect(page.locator('[class*="card"]').first()).toBeVisible({ timeout: 10000 });
    });

    test("should have a functional sidebar navigation", async ({ page }) => {
      const sidebar = page.locator("aside");
      await expect(sidebar).toBeVisible();
      
      // Test sidebar collapse toggle
      const collapseBtn = page.locator('aside button:has(svg)').last();
      if (await collapseBtn.isVisible()) {
        await collapseBtn.click();
        // Sidebar should change width
        await page.waitForTimeout(500);
      }
    });

    test("should navigate between pages", async ({ page }) => {
      await page.click('a[href="/leave"]');
      await page.waitForURL("**/leave", { timeout: 10000 });
      await expect(page).toHaveURL(/\/leave/);

      await page.click('a[href="/dashboard"]');
      await page.waitForURL("**/dashboard", { timeout: 10000 });
      await expect(page).toHaveURL(/\/dashboard/);
    });
  });

  test.describe("Protected Routes", () => {
    test("should redirect /dashboard to login when not authenticated", async ({ page }) => {
      await page.goto("/dashboard");
      await page.waitForURL("**/login", { timeout: 10000 });
      await expectLoginPage(page);
    });

    test("should redirect /employees to login when not authenticated", async ({ page }) => {
      await page.goto("/employees");
      await page.waitForURL("**/login", { timeout: 10000 });
      await expectLoginPage(page);
    });

    test("should redirect /payroll to login when not authenticated", async ({ page }) => {
      await page.goto("/payroll");
      await page.waitForURL("**/login", { timeout: 10000 });
      await expectLoginPage(page);
    });

    test("should redirect /settings to login when not authenticated", async ({ page }) => {
      await page.goto("/settings");
      await page.waitForURL("**/login", { timeout: 10000 });
      await expectLoginPage(page);
    });
  });

  test.describe("404 Page", () => {
    test("should show not found for invalid routes", async ({ page }) => {
      await page.goto("/this-page-does-not-exist");
      await expect(page.locator("text=404")).toBeVisible({ timeout: 10000 });
    });
  });
});
