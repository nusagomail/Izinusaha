import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cocok, slug, urlPanduan, daftarKata, type BerkasPanduan } from '../../src/lib/panduan';

const d = JSON.parse(readFileSync('data/panduan.json', 'utf8')) as BerkasPanduan;
const peraturan = new Set((JSON.parse(readFileSync('data/peraturan.json', 'utf8')) as { peraturan: { id: string }[] }).peraturan.map((p) => p.id));

describe('cocok', () => {
  it('tanpa syarat atau tanpa jawaban selalu cocok', () => {
    expect(cocok(undefined, { modal: 'pma' })).toBe(true);
    expect(cocok('modal=pma', {})).toBe(true);
  });
  it('memeriksa setiap syarat dan pilihan', () => {
    expect(cocok('modal=pmdn;skala=mikro|kecil', { modal: 'pmdn', skala: 'kecil' })).toBe(true);
    expect(cocok('modal=pmdn;skala=mikro|kecil', { modal: 'pmdn', skala: 'besar' })).toBe(false);
    expect(cocok('modal=pmdn;skala=mikro|kecil', { modal: 'pma', skala: 'kecil' })).toBe(false);
  });
});

describe('data/panduan.json', () => {
  const butir = [...d.bentuk, ...d.nib, ...d.lokasi, ...d.lingkungan, ...d.bangunan];
  const kunci = new Map(d.pertanyaan.map((p) => [p.kunci, new Set(p.pilihan.map((x) => x.nilai))]));
  kunci.set('rl', new Set());
  it('setiap butir punya dasar dengan pasal dan peraturan yang dimuat', () => {
    for (const b of butir) {
      expect(b.dasar.length, b.teks).toBeGreaterThan(0);
      for (const x of b.dasar) {
        expect(peraturan.has(x.peraturan), x.peraturan).toBe(true);
        expect(x.pasal).toMatch(/^(Pasal \d|Penjelasan)/);
      }
    }
  });
  it('syarat hanya memakai kunci dan nilai pertanyaan', () => {
    for (const b of butir.filter((x) => x.jika)) {
      for (const s of b.jika!.split(';')) {
        const [k, v] = s.split('=');
        expect(kunci.has(k), s).toBe(true);
        for (const n of v.split('|')) expect(kunci.get(k)!.has(n), s).toBe(true);
      }
    }
  });
  it('tidak memuat langkah teknis aplikasi OSS', () => {
    const { _catatan, ...isi } = d as BerkasPanduan & { _catatan?: string };
    const semua = JSON.stringify(isi).toLowerCase();
    for (const kata of ['klik', 'menu', 'login', 'akun', 'tombol', 'unggah']) expect(semua).not.toMatch(new RegExp(`\\b${kata}\\b`));
  });
});

describe('alamat panduan', () => {
  it('kode diikuti judul, huruf kecil, dipotong di batas kata', () => {
    expect(urlPanduan({ kode: '56101', judul: 'Aktivitas Penyediaan Makanan di Bangunan Tetap' })).toBe('/panduan/56101-aktivitas-penyediaan-makanan-di-bangunan-tetap/');
    expect(slug('Perdagangan Besar Mesin, Peralatan & Perlengkapan (Lainnya)')).toBe('perdagangan-besar-mesin-peralatan-perlengkapan-lainnya');
    const panjang = slug('a'.repeat(10) + ' ' + 'b'.repeat(30) + ' ' + 'c'.repeat(30));
    expect(panjang).toBe('a'.repeat(10) + '-' + 'b'.repeat(30));
  });
  it('daftar kata', () => {
    expect(daftarKata(['a'])).toBe('a');
    expect(daftarKata(['a', 'b'])).toBe('a dan b');
    expect(daftarKata(['a', 'b', 'c'])).toBe('a, b, dan c');
  });
});
