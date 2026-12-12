import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { bacaSitemap, BATAS_TANPA_LASTMOD, cariKunci, pilihUrl } from '../../scripts/indexnow.mjs';

const sekarang = new Date('2026-12-12T00:00:00Z');

describe('IndexNow', () => {
  it('reads loc and lastmod from a sitemap', () => {
    const xml = '<urlset><url><loc>https://x.com/</loc><lastmod>2026-12-11</lastmod></url><url><loc>https://x.com/a/</loc></url></urlset>';
    expect(bacaSitemap(xml)).toEqual([
      { loc: 'https://x.com/', lastmod: '2026-12-11' },
      { loc: 'https://x.com/a/', lastmod: undefined },
    ]);
  });
  it('sends only recently changed pages by default', () => {
    const e = [
      { loc: 'https://x.com/baru/', lastmod: '2026-12-10' },
      { loc: 'https://x.com/lama/', lastmod: '2026-01-01' },
      { loc: 'https://x.com/tanpa/' },
    ];
    expect(pilihUrl(e, { sekarang })).toEqual(['https://x.com/baru/', 'https://x.com/tanpa/']);
    expect(pilihUrl(e, { sekarang, semua: true })).toHaveLength(3);
  });
  it('skips undated pages on large sitemaps', () => {
    const e = Array.from({ length: BATAS_TANPA_LASTMOD + 1 }, (_, i) => ({ loc: `https://x.com/${i}/` }));
    expect(pilihUrl(e, { sekarang })).toEqual([]);
  });
  it('has a public key file whose content matches its name', () => {
    const kunci = cariKunci('public');
    expect(kunci).toMatch(/^[0-9a-f]{32}$/);
    expect(readFileSync(`public/${kunci}.txt`, 'utf8').trim()).toBe(kunci);
  });
  it('runs only after pushes to main, against the production domain', () => {
    const wf = '.github/workflows/indexnow.yml';
    expect(existsSync(wf)).toBe(true);
    const y = readFileSync(wf, 'utf8');
    expect(y).toMatch(/branches:\s*\[main\]/);
    expect(y).not.toMatch(/workers\.dev/);
  });
});
