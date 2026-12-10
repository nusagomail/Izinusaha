import { describe, expect, it } from 'vitest';
import { dataArtikel, semuaArtikel } from '../../src/lib/artikel';
import { peraturan } from '../../src/lib/peraturan';

describe('artikel', () => {
  const data = dataArtikel();
  it('slug unik, judul muat di judul halaman, tanggal ISO', () => {
    const slug = data.map((a) => a.slug);
    expect(new Set(slug).size).toBe(slug.length);
    for (const a of data) {
      expect(a.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(`${a.judul} | izinusaha`.length, a.slug).toBeLessThanOrEqual(75);
      expect(a.deskripsi.length, a.slug).toBeGreaterThan(50);
      expect(a.terbit).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.diperbarui >= a.terbit, a.slug).toBe(true);
    }
  });
  it('setiap blok teks menyebut pasal dari peraturan yang ada di data', () => {
    for (const a of data)
      for (const b of a.bagian)
        for (const x of b.blok)
          if (x.jenis === 'teks') {
            expect(x.dasar.length, x.teks).toBeGreaterThan(0);
            for (const d of x.dasar) {
              expect(peraturan(d.peraturan), d.peraturan).toBeDefined();
              expect(d.pasal, x.teks).toMatch(/^Pasal \d/);
            }
          }
  });
  it('pengantar tanpa angka (angka hanya di butir berpasal)', () => {
    for (const a of data) expect(a.pengantar, a.slug).not.toMatch(/\d/);
  });
  it('rujukan istilah dan butir persyaratan dasar ditemukan', () => {
    const semua = semuaArtikel();
    expect(semua.length).toBe(data.length);
    for (const a of semua) for (const b of a.bagian) expect(b.blok.length, `${a.slug}: ${b.judul}`).toBeGreaterThan(0);
  });
  it('tautan internal menuju halaman situs', () => {
    for (const a of data) for (const t of a.tautan) expect(t.href, a.slug).toMatch(/^\/[a-z0-9-/]*\/$/);
  });
});
