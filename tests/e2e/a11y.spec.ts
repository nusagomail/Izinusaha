import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CONTOH } from './halaman';

// WCAG 2 A/AA (termasuk kontras warna) di ponsel 390 px dan desktop, mode terang dan gelap.
for (const [width, tema] of [[390, 'light'], [1280, 'light'], [390, 'dark'], [1280, 'dark']] as const) {
  test.describe(`${width}px ${tema}`, () => {
    test.use({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
    test('tanpa pelanggaran axe WCAG AA', async ({ page }) => {
      test.setTimeout(300_000);
      await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
      const masalah: string[] = [];
      for (const path of CONTOH) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', tema);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        for (const v of violations) {
          masalah.push(`${path} ${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} ${n.failureSummary?.split('\n')[1] ?? ''}`).join(' | ')}`);
        }
      }
      expect(masalah).toEqual([]);
    });
  });
}
