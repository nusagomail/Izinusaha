import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CONTOH } from './halaman';

// WCAG 2 A/AA (termasuk kontras warna) di ponsel 390 px dan desktop.
for (const width of [390, 1280]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
    test('tanpa pelanggaran axe WCAG AA', async ({ page }) => {
      test.setTimeout(300_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const masalah: string[] = [];
      for (const path of CONTOH) {
        await page.goto(path);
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
