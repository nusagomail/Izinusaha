import { describe, expect, it } from 'vitest';
import { badanUsaha, persyaratanDasar } from '../../src/lib/dasar';
import { peraturan, untukAlur } from '../../src/lib/peraturan';

const POLA_PASAL = /^Pasal \d/;

describe('persyaratan dasar', () => {
  const d = persyaratanDasar();
  it('sumbernya ada di data peraturan', () => {
    expect(peraturan(d.peraturan)).toBeDefined();
    for (const t of d.topik) for (const id of t.terkait) expect(peraturan(id), `${t.slug}: ${id}`).toBeDefined();
  });
  it('slug unik dan mencakup semua persyaratan dasar', () => {
    const slug = d.topik.map((t) => t.slug);
    expect(new Set(slug).size).toBe(slug.length);
    expect(slug).toEqual(expect.arrayContaining(['kkpr', 'kkprl', 'kawasan-hutan', 'lingkungan', 'pbg-slf']));
  });
  it('setiap butir menyebut pasal', () => {
    const semua = [...d.umum, ...d.topik.flatMap((t) => t.bagian.flatMap((b) => b.butir))];
    for (const b of semua) {
      expect(b.pasal, b.teks).toMatch(POLA_PASAL);
      expect(b.teks.trim().length).toBeGreaterThan(5);
    }
  });
});

describe('badan usaha', () => {
  const b = badanUsaha();
  it('setiap butir menyebut pasal dari peraturan yang ada di data', () => {
    const dasar = [...b.pelaku.flatMap((p) => p.dasar), ...b.badan.flatMap((x) => x.butir.flatMap((y) => y.dasar))];
    expect(dasar.length).toBeGreaterThan(0);
    for (const x of dasar) {
      expect(peraturan(x.peraturan), x.peraturan).toBeDefined();
      expect(x.pasal).toMatch(POLA_PASAL);
    }
  });
  it('empat jenis pemohon menurut PP 28/2025 Pasal 189', () => {
    expect(b.pelaku.map((p) => p.nama)).toEqual(['Orang perseorangan', 'Badan usaha', 'Kantor perwakilan', 'Badan usaha luar negeri']);
  });
  it('peraturan badan usaha tertaut', () => {
    expect(untukAlur('badan-usaha').map((p) => p.id)).toEqual(expect.arrayContaining(['uu-40-2007', 'pp-8-2021', 'uu-25-2007']));
  });
});
