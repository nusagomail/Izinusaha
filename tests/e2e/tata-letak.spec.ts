import { test, expect } from '@playwright/test';
import { CONTOH } from './halaman';

// Mayoritas pengguna membuka dari ponsel: setiap halaman harus muat di lebar 390 px tanpa geser horizontal.
test.describe('ponsel 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of CONTOH) {
    test(`tanpa geser horizontal di ${path}`, async ({ page }) => {
      await page.goto(path);
      const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(lebar).toBeLessThanOrEqual(390);
    });
  }

  test('panel Menu dan Cari di header terbuka', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('[data-header]');
    await header.locator('summary', { hasText: 'Menu' }).click();
    await expect(header.getByRole('navigation', { name: 'Menu utama' })).toBeVisible();
    await header.locator('summary', { hasText: 'Cari' }).click();
    await expect(header.locator('#cari-header-kbli')).toBeVisible();
    await expect(header.getByRole('navigation', { name: 'Menu utama' })).toBeHidden();
  });
});

test('halaman KBLI memuat satu h1 dan tabel ringkasan risiko', async ({ page }) => {
  await page.goto('/kbli/56101/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('56101');
  await expect(page.locator('main table').first()).toBeVisible();
});

test('halaman yang tidak ada menjawab 404', async ({ page }) => {
  const res = await page.goto('/tidak-ada-halaman-ini/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
});
