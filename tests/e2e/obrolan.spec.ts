import { test, expect } from '@playwright/test';

// Di e2e /api/tanya tidak ada (tanpa Workers AI), jadi bubble chat harus tetap menjawab dengan jawaban tanpa AI.
test('bubble chat menjawab tanpa AI saat /api/tanya tidak tersedia', async ({ page }) => {
  await page.goto('/kbli/');
  await page.locator('[data-obrolan-buka]').click();
  const dialog = page.locator('dialog#obrolan');
  await expect(dialog).toBeVisible();
  await dialog.locator('#obrolan-q').fill('laundry');
  await dialog.getByRole('button', { name: 'Kirim' }).click();
  const log = dialog.locator('[data-obrolan-log]');
  await expect(log).toContainText('laundry');
  await expect(log).toContainText(/\b\d{5}\b/, { timeout: 15_000 });
});
