import { test, expect } from '@playwright/test';
import { CONTOH } from './halaman';

for (const path of CONTOH.filter((p) => p !== '/404/')) {
  test(`tanpa pelanggaran CSP di ${path}`, async ({ page }) => {
    const masalah: string[] = [];
    page.on('console', (m) => {
      if (/content security policy|refused to/i.test(m.text())) masalah.push(m.text());
    });
    page.on('pageerror', (e) => masalah.push(e.message));
    await page.addInitScript(() => {
      (window as unknown as { __csp: string[] }).__csp = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
      });
    });
    const res = await page.goto(path);
    expect(res?.headers()['content-security-policy']).toContain("default-src 'self'");
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(masalah).toEqual([]);
  });
}
