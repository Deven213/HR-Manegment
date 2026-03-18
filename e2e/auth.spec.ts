import { test, expect } from "@playwright/test";
import {
  login,
  loginAndWaitForDashboard,
  logout,
  expectLoginPage,
  TEST_USER_EMAIL,
  TEST_USER_PASSWORD,
  INVALID_EMAIL,
  INVALID_PASSWORD,
} from "./helpers/test-utils";

test.describe("Authentication", () => {
  test.describe("Login", () => {
    test("should show the login page with all form elements", async ({ page }) => {
      await page.goto("/login");
      await expectLoginPage(page);
      await expect(page.locator("text=Sign in")).toBeVisible();
      await expect(page.locator("text=Enter your credentials")).toBeVisible();
    });

    test("should login successfully with valid credentials", async ({ page }) => {
      await loginAndWaitForDashboard(page);
      // Verify dashboard content loaded
      await expect(page.locator("text=Dashboard")).toBeVisible({ timeout: 10000 });
    });

    test("should show error for invalid credentials", async ({ page }) => {
      await login(page, INVALID_EMAIL, INVALID_PASSWORD);
      await expect(page.locator("text=Invalid email or password")).toBeVisible({ timeout: 10000 });
      // Should remain on login page
      await expect(page).toHaveURL(/\/login/);
    });

    test("should show error for wrong password", async ({ page }) => {
      await login(page, TEST_USER_EMAIL, INVALID_PASSWORD);
      await expect(page.locator("text=Invalid email or password")).toBeVisible({ timeout: 10000 });
    });

    test("should require email field", async ({ page }) => {
      await page.goto("/login");
      await page.fill('input[id="password"]', "somepassword");
      await page.click('button[type="submit"]');
      // HTML5 validation should prevent submission
      await expect(page).toHaveURL(/\/login/);
    });

    test("should require password field", async ({ page }) => {
      await page.goto("/login");
      await page.fill('input[id="email"]', "test@test.com");
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL(/\/login/);
    });

    test("should toggle password visibility", async ({ page }) => {
      await page.goto("/login");
      const passwordInput = page.locator('input[id="password"]');
      await expect(passwordInput).toHaveAttribute("type", "password");

      // Click the toggle button (Eye icon)
      await page.locator('input[id="password"] + button, button:near(input[id="password"])').first().click();
      await expect(passwordInput).toHaveAttribute("type", "text");
    });
  });

  test.describe("Logout", () => {
    test("should logout and redirect to login", async ({ page }) => {
      await loginAndWaitForDashboard(page);
      await logout(page);
      await expectLoginPage(page);
    });

    test("should not access dashboard after logout", async ({ page }) => {
      await loginAndWaitForDashboard(page);
      await logout(page);
      await page.goto("/dashboard");
      // Should redirect to login
      await page.waitForURL("**/login", { timeout: 10000 });
      await expect(page).toHaveURL(/\/login/);
    });
  });

  test.describe("Session", () => {
    test("should persist session across page reload", async ({ page }) => {
      await loginAndWaitForDashboard(page);
      await page.reload();
      await page.waitForURL("**/dashboard", { timeout: 15000 });
      await expect(page).toHaveURL(/\/dashboard/);
    });

    test("should redirect authenticated user from login to dashboard", async ({ page }) => {
      await loginAndWaitForDashboard(page);
      await page.goto("/login");
      await page.waitForURL("**/dashboard", { timeout: 10000 });
      await expect(page).toHaveURL(/\/dashboard/);
    });
  });
});
