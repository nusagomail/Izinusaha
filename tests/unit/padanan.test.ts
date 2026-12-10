import { describe, expect, it } from 'vitest';
import { dari2020, semua2020 } from '../../src/lib/padanan';
import { semuaKbli } from '../../src/lib/data';
import { cari, dariKodeLama } from '../../src/lib/cari-skor';
import { indeksCari } from '../../src/lib/indeks-cari';

const ke = (kode: string) => semua2020().find((x) => x.kode === kode)?.ke;

describe('padanan KBLI 2020 -> 2025 (Tabel Konversi BPS)', () => {
  it('memuat 1.789 kode kelompok KBLI 2020 (Tabel 1 publikasi)', () => {
    expect(semua2020()).toHaveLength(1789);
  });

  it('setiap kode KBLI 2025 kelompok punya padanan, dan semua tujuan ada di KBLI 2025', () => {
    const kelompok = semuaKbli().filter((k) => k.tingkat === 'kelompok').map((k) => k.kode);
    for (const k of kelompok) expect(dari2020(k).length, k).toBeGreaterThan(0);
    const ada = new Set(kelompok);
    for (const x of semua2020()) for (const b of x.ke) expect(ada.has(b), `${x.kode} -> ${b}`).toBe(true);
  });

  it('contoh dari publikasi', () => {
    expect(ke('56101')).toEqual(['56101', '56400']); // Restoran
    expect(ke('56102')).toEqual(['56101', '56400']); // Rumah/Warung Makan
    expect(ke('01283')).toEqual(['01138']); // cabai dipindah ke 01138
    expect(ke('01621')).toEqual(['75001', '75002', '75009']); // kesehatan ternak ke kategori N
    expect(ke('45201')).toEqual(['95311', '95400']); // reparasi mobil
    expect(ke('47914')).toEqual(['47112', '47192']); // judul memuat "47911 S.D. 47913"
  });
});

describe('pencarian kode lama', () => {
  const indeks = indeksCari();
  it('kode 2025 yang sama tetap di urutan pertama, padanan kode lama menyusul', () => {
    const h = cari(indeks, '56102').map((e) => e[0]);
    expect(h[0]).toBe('56102');
    expect(h).toContain('56101');
    expect(dariKodeLama(indeks.find((e) => e[0] === '56101')!, '56102')).toBe(true);
  });
  it('kode lama yang tidak ada di KBLI 2025 menemukan padanannya', () => {
    expect(cari(indeks, '45201').map((e) => e[0])).toEqual(['95311', '95400']);
  });
});
