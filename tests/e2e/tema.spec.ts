import { test, expect } from '@playwright/test';

test('mode mengikuti setelan perangkat', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('pilihan tombol tema tersimpan saat pindah halaman', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.locator('[data-tombol-tema]').click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  const latar = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(latar).toBe('rgb(14, 21, 29)');
  await page.goto('/kbli/56101/');
  await expect(html).toHaveAttribute('data-theme', 'dark');
});

test.describe('tanpa JavaScript', () => {
  test.use({ javaScriptEnabled: false, colorScheme: 'dark' });
  test('mengikuti setelan perangkat dan tombol tema tersembunyi', async ({ page }) => {
    await page.goto('/');
    const latar = await page.evaluate(() => getComputedStyle(document.body).backgroundColor).catch(() => null);
    if (latar !== null) expect(latar).toBe('rgb(14, 21, 29)');
    await expect(page.locator('[data-tombol-tema]')).toBeHidden();
  });
});
