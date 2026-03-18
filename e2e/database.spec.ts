import { test, expect } from "@playwright/test";
import {
  loginAndWaitForDashboard,
  TEST_USER_EMAIL,
  TEST_USER_PASSWORD,
} from "./helpers/test-utils";

test.describe("Database Interactions", () => {
  test.describe("Data loading after login", () => {
    test.beforeEach(async ({ page }) => {
      await loginAndWaitForDashboard(page);
    });

    test("should load employees data on employees page", async ({ page }) => {
      await page.click('a[href="/employees"]');
      await page.waitForURL("**/employees", { timeout: 10000 });
      // Wait for table or employee data to appear
      await page.waitForTimeout(3000);
      // Check that some content loaded (table rows or cards)
      const content = await page.locator("table tbody tr, [class*='card']").count();
      expect(content).toBeGreaterThan(0);
    });

    test("should load projects data on projects page", async ({ page }) => {
      await page.click('a[href="/projects"]');
      await page.waitForURL("**/projects", { timeout: 10000 });
      await page.waitForTimeout(3000);
      const projectContent = page.locator("table tbody tr, [class*='card']");
      await expect(projectContent.first()).toBeVisible({ timeout: 10000 });
    });

    test("should load assets data on assets page", async ({ page }) => {
      await page.click('a[href="/assets"]');
      await page.waitForURL("**/assets", { timeout: 10000 });
      await page.waitForTimeout(3000);
      const assetContent = page.locator("table tbody tr, [class*='card']");
      await expect(assetContent.first()).toBeVisible({ timeout: 10000 });
    });

    test("should load leave requests on leave page", async ({ page }) => {
      await page.click('a[href="/leave"]');
      await page.waitForURL("**/leave", { timeout: 10000 });
      await page.waitForTimeout(3000);
      // At minimum the page should load without errors
      await expect(page.locator("text=Leave")).toBeVisible();
    });
  });

  test.describe("API requests", () => {
    test("should make authenticated API calls to Supabase", async ({ page }) => {
      // Monitor network requests to Supabase
      const supabaseRequests: string[] = [];
      page.on("request", (req) => {
        if (req.url().includes("supabase.co")) {
          supabaseRequests.push(req.url());
        }
      });

      await loginAndWaitForDashboard(page);
      await page.waitForTimeout(3000);

      // Should have made at least one request to Supabase
      expect(supabaseRequests.length).toBeGreaterThan(0);
    });

    test("should receive successful responses from database", async ({ page }) => {
      const failedRequests: string[] = [];
      page.on("response", (res) => {
        if (res.url().includes("supabase.co/rest") && res.status() >= 400) {
          failedRequests.push(`${res.status()} ${res.url()}`);
        }
      });

      await loginAndWaitForDashboard(page);
      await page.click('a[href="/employees"]');
      await page.waitForURL("**/employees", { timeout: 10000 });
      await page.waitForTimeout(3000);

      // No REST API calls should fail
      expect(failedRequests).toEqual([]);
    });
  });
});
