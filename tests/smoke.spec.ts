import { test, expect } from '@playwright/test';

test('home page loads and shows brand', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Bamboo|Bites/i);
  // Navbar brand is rendered from settings; at minimum the page is not blank
  await expect(page.locator('body')).not.toBeEmpty();
});

test('customer route /t/hut-1 does not 404 (SPA fallback)', async ({ page }) => {
  const res = await page.goto('/t/hut-1');
  expect(res?.status()).not.toBe(404);
  await expect(page.locator('body')).not.toBeEmpty();
});

test('track order page is reachable', async ({ page }) => {
  await page.goto('/track');
  await expect(page.getByText(/track/i).first()).toBeVisible();
});
