// Sama di semua repo situs (Coverbanserep, Multitangki, Samatva, Urusizin, Pusatk3): domain produksi di wrangler.jsonc,
// SITE_URL produksi di CI, dan docs/infrastruktur.md harus menunjuk host yang sama. Lihat docs/infrastruktur.md.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../..');
const baca = (p: string) => readFileSync(join(root, p), 'utf8');
/** wrangler.jsonc tanpa komentar baris (komentar di file ini selalu di barisnya sendiri). */
const wrangler = JSON.parse(baca('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, '')) as {
  routes?: { pattern: string; custom_domain?: boolean }[];
  workers_dev?: boolean;
  preview_urls?: boolean;
  previews?: object;
};

describe('infrastruktur', () => {
  const domain = wrangler.routes?.find((r) => r.custom_domain)?.pattern ?? '';

  it('domain produksi adalah Custom Domain di wrangler.jsonc', () => {
    expect(wrangler.routes?.filter((r) => r.custom_domain)).toHaveLength(1);
    expect(domain).toMatch(/^[a-z0-9-]+\.[a-z.]+$/);
  });

  it('workers.dev produksi mati, URL pratinjau tetap aktif', () => {
    expect(wrangler.workers_dev).toBe(false);
    expect(wrangler.preview_urls).toBe(true);
    expect(wrangler.previews).toBeDefined();
  });

  it('SITE_URL produksi di CI sama dengan domain', () => {
    const ci = '.github/workflows/ci.yml';
    expect(existsSync(join(root, ci))).toBe(true);
    const urls = [...baca(ci).matchAll(/SITE_URL:\s*(\S+)/g)].map((m) => new URL(m[1]!));
    const produksi = urls.filter((u) => u.hostname !== 'localhost' && !u.hostname.endsWith('workers.dev'));
    expect(produksi.length).toBeGreaterThan(0);
    for (const u of produksi) expect(u.hostname).toBe(domain);
  });

  it('docs/infrastruktur.md mencatat domain yang sama', () => {
    expect(baca('docs/infrastruktur.md')).toContain(`https://${domain}`);
  });
});
