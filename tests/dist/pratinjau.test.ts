// Versi produksi (dist/) dan pratinjau (dist-preview/) dibangun oleh `npm run test:dist`.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../..');
const baca = (dir: string, f: string) => readFileSync(join(root, dir, f), 'utf8');

describe.skipIf(!existsSync(join(root, 'dist-preview')))('produksi dan pratinjau', () => {
  it('produksi bisa diindeks dan memakai domain urusizin.id', () => {
    expect(baca('dist', 'robots.txt')).toContain('Sitemap: https://urusizin.id/sitemap-index.xml');
    expect(baca('dist', 'robots.txt')).not.toMatch(/^Disallow: \/$/m);
    expect(baca('dist', '_headers')).not.toContain('X-Robots-Tag');
    expect(baca('dist', 'index.html')).toContain('<link rel="canonical" href="https://urusizin.id/"');
  });

  it('pratinjau tidak diindeks dan menampilkan /tinjauan/, produksi tidak', () => {
    expect(baca('dist-preview', 'robots.txt')).toBe('User-agent: *\nDisallow: /\n');
    expect(baca('dist-preview', '_headers')).toContain('X-Robots-Tag: noindex');
    expect(existsSync(join(root, 'dist-preview', 'tinjauan', 'index.html'))).toBe(true);
    expect(existsSync(join(root, 'dist', 'tinjauan'))).toBe(false);
  });
});
