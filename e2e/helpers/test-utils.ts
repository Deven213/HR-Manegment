import { Page, expect } from "@playwright/test";

// Use env vars for config
export const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || "";

// Test user credentials — set via env or use defaults for local dev
export const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL || "hr@test.com";
export const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || "test123456";
export const TEST_USER_ROLE = process.env.TEST_USER_ROLE || "hr";

export const INVALID_EMAIL = "nonexistent@fake.com";
export const INVALID_PASSWORD = "wrongpassword";

/**
 * Login helper — fills and submits the login form
 */
export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.waitForSelector('input[id="email"]', { timeout: 10000 });
  await page.fill('input[id="email"]', email);
  await page.fill('input[id="password"]', password);
  await page.click('button[type="submit"]');
}

/**
 * Login and wait for dashboard
 */
export async function loginAndWaitForDashboard(page: Page, email?: string, password?: string) {
  await login(page, email || TEST_USER_EMAIL, password || TEST_USER_PASSWORD);
  await page.waitForURL("**/dashboard", { timeout: 15000 });
  await expect(page).toHaveURL(/\/dashboard/);
}

/**
 * Logout helper
 */
export async function logout(page: Page) {
  // Click the sidebar logout button
  const logoutBtn = page.locator('button:has-text("Logout"), button:has(svg.lucide-log-out)');
  if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await logoutBtn.click();
    await page.waitForURL("**/login", { timeout: 10000 });
  }
}

/**
 * Verify user is on the login page
 */
export async function expectLoginPage(page: Page) {
  await expect(page.locator('input[id="email"]')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('input[id="password"]')).toBeVisible();
  await expect(page.locator('button[type="submit"]')).toBeVisible();
}

/**
 * Make a direct Supabase REST API call
 */
export async function supabaseApiCall(
  endpoint: string,
  options: { method?: string; body?: unknown; token?: string } = {}
) {
  const { method = "GET", body, token } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res;
}
