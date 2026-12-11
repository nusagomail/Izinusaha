import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dasarBlok, dataArtikel, semuaArtikel, teksBlok } from '../../src/lib/artikel';
import { persyaratanDasar } from '../../src/lib/dasar';
import { peraturan } from '../../src/lib/peraturan';

/** Angka di teks, tanpa nomor/tahun peraturan ("PP 28/2025") dan nomor pasal. */
const angka = (s: string) =>
  (s.replace(/\b(?:PP|UU|Perpres)\s+\d+\/\d{4}/g, '').replace(/Pasal\s+[\d–, dan]+/g, '').match(/\d+(?:[.,]\d+)?/g) ?? []);

// Angka di artikel harus ada di data berpasal yang sudah dicocokkan dengan teks peraturan.
const sumberAngka = new Set(
  ['persyaratan-dasar.json', 'panduan.json', 'istilah.json', 'badan-usaha.json']
    .map((f) => readFileSync(join(process.cwd(), 'data', f), 'utf8'))
    .flatMap((t) => [...t.matchAll(/"teks":\s*"((?:[^"\\]|\\.)*)"/g)].flatMap((m) => angka(m[1]))),
);

describe('artikel', () => {
  const data = dataArtikel();
  it('slug unik, judul muat di judul halaman, tanggal ISO', () => {
    const slug = data.map((a) => a.slug);
    expect(new Set(slug).size).toBe(slug.length);
    for (const a of data) {
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(`${a.judul} | izinusaha`.length, a.slug).toBeLessThanOrEqual(75);
      expect(a.deskripsi.length, a.slug).toBeGreaterThan(50);
      expect(a.deskripsi.length, a.slug).toBeLessThanOrEqual(160);
      expect(a.terbit).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.diperbarui >= a.terbit, a.slug).toBe(true);
    }
  });
  it('setiap paragraf dan butir menyebut pasal dari peraturan yang ada di data', () => {
    for (const a of data)
      for (const b of a.bagian) {
        expect(b.blok.length, `${a.slug}: ${b.judul}`).toBeGreaterThan(0);
        for (const x of b.blok) {
          const dasar = x.jenis === 'daftar' ? x.butir.map((y) => y.dasar) : [x.dasar];
          for (const d of dasar) expect(d.length, teksBlok(x)[0]).toBeGreaterThan(0);
          for (const d of dasarBlok(x)) {
            expect(peraturan(d.peraturan), d.peraturan).toBeDefined();
            expect(d.pasal).toMatch(/^Pasal \d/);
          }
        }
      }
  });
  it('angka di artikel sama dengan angka di butir berpasal data situs', () => {
    for (const a of data) {
      expect(a.pengantar, a.slug).not.toMatch(/\d/);
      for (const b of a.bagian)
        for (const x of b.blok) for (const t of teksBlok(x)) for (const n of angka(t)) expect(sumberAngka.has(n), `${a.slug}: ${n} di "${t}"`).toBe(true);
    }
  });
  it('gambar: ilustrasi kepala, gambar share, dan bagan', () => {
    const nama = readFileSync(join(process.cwd(), 'src/components/ilustrasi/nama.ts'), 'utf8');
    for (const a of semuaArtikel()) {
      expect(nama, `${a.slug}: ilustrasi ${a.ilustrasi}`).toContain(`'${a.ilustrasi}'`);
      expect(existsSync(join(process.cwd(), 'public', a.gambar)), `${a.gambar}: jalankan node scripts/buat_og_artikel.cjs`).toBe(true);
      const bagan = a.bagian.flatMap((b) => b.blok).filter((x) => x.jenis === 'bagan');
      expect(bagan.length, `${a.slug}: setiap artikel punya satu gambar ringkas`).toBeGreaterThan(0);
      for (const x of bagan) expect((x.bentuk === 'alur' ? x.langkah : x.pilihan)?.length, x.judul).toBeGreaterThan(1);
    }
  });
  it('SEO: kata kunci, topik terkait, judul bagian unik', () => {
    const topik = new Set(persyaratanDasar().topik.map((t) => t.slug));
    for (const a of semuaArtikel()) {
      expect(a.kataKunci.length, a.slug).toBeGreaterThan(2);
      for (const t of a.topik) expect(topik.has(t), `${a.slug}: topik ${t}`).toBe(true);
      const id = a.bagian.map((b) => b.id);
      expect(new Set(id).size, a.slug).toBe(id.length);
    }
  });
  it('tautan internal menuju halaman situs', () => {
    for (const a of data) for (const t of a.tautan) expect(t.href, a.slug).toMatch(/^\/[a-z0-9-/]*\/$/);
    expect(semuaArtikel().length).toBe(data.length);
  });
});
