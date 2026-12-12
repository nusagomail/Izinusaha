// Pemeriksaan hasil build (dist/): jalankan setelah `astro build` dengan `npm run test:dist`.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = join(import.meta.dirname, '../../dist');
const halaman = (p: string) => readFileSync(join(DIST, p, 'index.html'), 'utf8');

function semuaHtml(dir = DIST, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) semuaHtml(p, out);
    else if (f.endsWith('.html')) out.push(p);
  }
  return out;
}

const CONTOH = ['', 'kbli', 'kbli/56101', 'kbli/56', 'kbli/47779', 'alur-perizinan/kawasan-hutan', 'istilah', 'panduan', 'panduan/56101-aktivitas-penyediaan-makanan-di-bangunan-tetap',
  'alur-perizinan', 'alur-perizinan/kkpr', 'badan-usaha', 'peraturan', 'tentang', 'kontak', 'tanya'];

describe.skipIf(!existsSync(DIST))('hasil build', () => {
  it.each(CONTOH)('halaman /%s memenuhi aturan SEO dasar', (p) => {
    const h = halaman(p);
    expect(h.match(/<h1[\s>]/g)?.length, 'tepat satu h1').toBe(1);
    const judul = /<title>([^<]+)<\/title>/.exec(h)?.[1] ?? '';
    expect(judul.length).toBeGreaterThan(10);
    expect(judul.length, judul).toBeLessThanOrEqual(75);
    const desk = /<meta name="description" content="([^"]+)"/.exec(h)?.[1] ?? '';
    expect(desk.length).toBeGreaterThan(50);
    expect(desk.length, desk).toBeLessThanOrEqual(160);
    if (judul.includes(' | ')) expect(judul.length, judul).toBeLessThanOrEqual(65);
    expect(h).toMatch(/<link rel="canonical" href="[^"]+\/"/);
    expect(h).toContain('property="og:image"');
    for (const m of h.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)) expect(() => JSON.parse(m[1])).not.toThrow();
  });

  it('semua halaman: judul maksimal 75 karakter (65 bila berakhiran " | urusizin") dan deskripsi maksimal 160', () => {
    const decode = (t: string) =>
      t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const salah: string[] = [];
    for (const p of semuaHtml()) {
      const h = readFileSync(p, 'utf8');
      const judul = decode(/<title>([^<]+)<\/title>/.exec(h)?.[1] ?? '');
      const desk = decode(/<meta name="description" content="([^"]+)"/.exec(h)?.[1] ?? '');
      if (judul.length > (judul.endsWith(' | urusizin') ? 65 : 75)) salah.push(`${p}: ${judul}`);
      if (desk.length > 160) salah.push(`${p}: deskripsi ${desk.length}`);
    }
    expect(salah.slice(0, 10), `${salah.length} halaman`).toEqual([]);
  });

  it('kontak lewat WhatsApp: tanpa mailto atau alamat email di halaman contoh', () => {
    for (const p of CONTOH) {
      const h = halaman(p);
      expect(h, p).not.toContain('mailto:');
      expect(h, p).not.toMatch(/@gmail\.com|@urusizin\.id/);
    }
    expect(halaman('kontak')).toContain('https://wa.me/6285186800193');
    expect(halaman('kbli/56101')).toMatch(/href="https:\/\/wa\.me\/6285186800193\?text=[^"]*Koreksi%20KBLI%2056101/);
  });

  it('artikel: og:type article, gambar share sendiri yang ada di dist, JSON-LD Article', () => {
    const dir = join(DIST, 'artikel');
    const slug = readdirSync(dir).filter((f) => statSync(join(dir, f)).isDirectory());
    expect(slug.length).toBeGreaterThan(0);
    for (const s of slug) {
      const h = halaman(`artikel/${s}`);
      expect(h, s).toContain('<meta property="og:type" content="article"');
      const img = /<meta property="og:image" content="([^"]+)"/.exec(h)?.[1] ?? '';
      expect(img, s).toContain(`/og/artikel/${s}.png`);
      expect(existsSync(join(DIST, new URL(img).pathname)), img).toBe(true);
      expect(h, s).toContain('"@type":"Article"');
      expect(h, s).toContain('<figure');
    }
  });

  it('halaman KBLI dan panduan punya JSON-LD breadcrumb', () => {
    for (const p of ['kbli/56101', 'panduan/56101-aktivitas-penyediaan-makanan-di-bangunan-tetap', 'alur-perizinan/kkpr'])
      expect(halaman(p)).toContain('"BreadcrumbList"');
    expect(halaman('')).toContain('"WebSite"');
  });

  it('tanpa atribut style, blok <style>, atau penanda TODO di semua halaman', () => {
    const salah: string[] = [];
    for (const f of semuaHtml()) {
      const h = readFileSync(f, 'utf8');
      if (/<style[\s>]|\sstyle="|TODO-KONFIRMASI/.test(h)) salah.push(f.slice(DIST.length));
    }
    expect(salah).toEqual([]);
  });

  it('CSS tanpa data: URI (CSP font-src hanya mengizinkan berkas sendiri)', () => {
    const css = readdirSync(join(DIST, '_astro')).filter((f) => f.endsWith('.css'));
    expect(css.length).toBeGreaterThan(0);
    for (const f of css) expect(readFileSync(join(DIST, '_astro', f), 'utf8'), f).not.toMatch(/url\(\s*["']?data:/);
  });

  it('robots.txt, llms.txt, sitemap, dan manifest tersedia', () => {
    for (const f of ['robots.txt', 'llms.txt', 'llms-full.txt', 'sitemap-index.xml', 'manifest.webmanifest', 'og-default.png'])
      expect(existsSync(join(DIST, f)), f).toBe(true);
    expect(readFileSync(join(DIST, 'llms.txt'), 'utf8')).toContain('/panduan/56101-');
  });
});
