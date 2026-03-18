import { test, expect } from "@playwright/test";
import {
  loginAndWaitForDashboard,
  TEST_USER_EMAIL,
  TEST_USER_PASSWORD,
  TEST_USER_ROLE,
} from "./helpers/test-utils";

test.describe("Role-Based Access Control", () => {
  test.beforeEach(async ({ page }) => {
    await loginAndWaitForDashboard(page);
  });

  test("should display user role in the sidebar", async ({ page }) => {
    // The sidebar shows role labels like "HR Manager", "Super Admin", etc.
    const roleLabels: Record<string, string> = {
      super_admin: "Super Admin",
      hr: "HR Manager",
      manager: "Manager",
      employee: "Employee",
    };
    const expectedLabel = roleLabels[TEST_USER_ROLE] || "Employee";
    await expect(page.locator(`text=${expectedLabel}`)).toBeVisible({ timeout: 10000 });
  });

  test("should show navigation items based on role", async ({ page }) => {
    const sidebar = page.locator("aside");
    // Dashboard should always be visible
    await expect(sidebar.locator("text=Dashboard")).toBeVisible();

    if (TEST_USER_ROLE === "hr" || TEST_USER_ROLE === "super_admin") {
      await expect(sidebar.locator("text=Employees")).toBeVisible();
      await expect(sidebar.locator("text=Payroll")).toBeVisible();
      await expect(sidebar.locator("text=Reports")).toBeVisible();
    }

    if (TEST_USER_ROLE === "employee") {
      // Employees should NOT see payroll or reports nav
      await expect(sidebar.locator("text=Payroll")).not.toBeVisible();
      await expect(sidebar.locator("text=Reports")).not.toBeVisible();
    }

    // Settings only for super_admin
    if (TEST_USER_ROLE === "super_admin") {
      await expect(sidebar.locator("text=Settings")).toBeVisible();
    } else {
      await expect(sidebar.locator("text=Settings")).not.toBeVisible();
    }
  });

  test("should navigate to Employees page for HR/admin role", async ({ page }) => {
    if (!["hr", "super_admin"].includes(TEST_USER_ROLE)) {
      test.skip();
    }
    await page.click('a[href="/employees"]');
    await page.waitForURL("**/employees", { timeout: 10000 });
    await expect(page.locator("text=Employees")).toBeVisible();
  });

  test("should navigate to Payroll page for HR/admin role", async ({ page }) => {
    if (!["hr", "super_admin"].includes(TEST_USER_ROLE)) {
      test.skip();
    }
    await page.click('a[href="/payroll"]');
    await page.waitForURL("**/payroll", { timeout: 10000 });
    await expect(page).toHaveURL(/\/payroll/);
  });
});
