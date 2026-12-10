import { describe, expect, it } from 'vitest';
import { semuaKategori, kategoriDari, semuaKbli } from '../../src/lib/data';

describe('kategori KBLI 2025 (Peraturan BPS 7/2025)', () => {
  it('ada 22 kategori A-V', () => {
    expect(semuaKategori().map((k) => k.kode).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUV');
  });

  it('setiap golongan pokok masuk tepat satu kategori', () => {
    const pokok = semuaKbli().filter((k) => k.tingkat === 'golongan pokok').map((k) => k.kode);
    const dipetakan = semuaKategori().flatMap((k) => k.golonganPokok);
    expect([...dipetakan].sort()).toEqual([...pokok].sort());
    expect(new Set(dipetakan).size).toBe(dipetakan.length);
  });

  it('kategori diturunkan dari dua digit pertama', () => {
    expect(kategoriDari('56101')?.kode).toBe('I');
    expect(kategoriDari('62019')?.kode).toBe('K');
    expect(kategoriDari('95')?.kode).toBe('T');
  });
});
