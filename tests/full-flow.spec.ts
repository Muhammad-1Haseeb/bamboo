import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD;

test.describe('Customer public flows', () => {
  test('home page shows brand and footer settings', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).not.toBeEmpty();
    // footer has some text
    await expect(page.locator('footer')).toBeVisible();
  });

  test('hut availability lists huts or tables', async ({ page }) => {
    await page.goto('/');
    // At least one hut/table card or link exists
    const links = page.locator('a[href^="/t/"]');
    await expect(links.first()).toBeVisible({ timeout: 15000 });
  });

  test('menu page loads for a hut code', async ({ page }) => {
    await page.goto('/t/hut-1');
    await expect(page.locator('body')).not.toBeEmpty();
    // Should not show a 404
    await expect(page.getByText(/404|not found/i)).toHaveCount(0);
  });

  test('track order page has both lookup modes', async ({ page }) => {
    await page.goto('/track');
    await expect(page.getByText(/tracking key/i).first()).toBeVisible();
    await expect(page.getByText(/order number/i).first()).toBeVisible();
  });

  test('admin login page has no SQL/file instructions', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page.getByText(/\.sql/i)).toHaveCount(0);
    await expect(page.getByText(/file path/i)).toHaveCount(0);
  });
});

test.describe('Admin flows (requires TEST_ADMIN_EMAIL/PASSWORD)', () => {
  test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, 'Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD to run');

  test('admin can log in and reach dashboard', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type="email"]').fill(ADMIN_EMAIL!);
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD!);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/admin(\/|$)/, { timeout: 15000 });
  });

  test('settings page loads', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type="email"]').fill(ADMIN_EMAIL!);
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD!);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/admin(\/|$)/, { timeout: 15000 });
    await page.getByRole('link', { name: /settings/i }).click();
    await expect(page).toHaveURL(/\/admin\/settings/, { timeout: 15000 });
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('live orders board loads', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[type="email"]').fill(ADMIN_EMAIL!);
    await page.locator('input[type="password"]').fill(ADMIN_PASSWORD!);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/admin(\/|$)/, { timeout: 15000 });
    await page.goto('/admin/live-orders');
    await expect(page.locator('body')).not.toBeEmpty();
  });
});
