import { describe, expect, it } from 'vitest';
import { baca, bacaRupiah, skalaDariRupiah } from '../../src/lib/tanya';
import { cari } from '../../src/lib/cari-skor';
import { indeksCari } from '../../src/lib/indeks-cari';

describe('membaca pertanyaan', () => {
  it('nilai rupiah dan skala usaha (PP 7/2021 Pasal 35)', () => {
    expect(bacaRupiah('modal 500 juta')?.nilai).toBe(5e8);
    expect(bacaRupiah('Rp1,5 M')?.nilai).toBe(1.5e9);
    expect(bacaRupiah('modal Rp 750.000.000')?.nilai).toBe(7.5e8);
    expect(bacaRupiah('2 miliar')?.nilai).toBe(2e9);
    expect(bacaRupiah('buka 2 cabang')).toBeUndefined();
    expect(skalaDariRupiah(1e9)).toBe('mikro');
    expect(skalaDariRupiah(1e9 + 1)).toBe('kecil');
    expect(skalaDariRupiah(5e9)).toBe('kecil');
    expect(skalaDariRupiah(10e9)).toBe('menengah');
    expect(skalaDariRupiah(11e9)).toBe('besar');
  });

  it('kondisi dan kata kunci usaha', () => {
    const b = baca('Saya mau buka restoran di mal, modal 2 miliar, tempatnya sewa');
    expect(b).toMatchObject({ skala: 'kecil', lokasi: 'bersama', bangun: 'sewa' });
    expect(b.modal).toBeUndefined();
    expect(b.kueri).toContain('restoran');
    expect(b.kueri).not.toMatch(/\bmal\b|sewa|modal/);
    expect(baca('pabrik roti di kawasan industri, investor asing, bangun gedung baru')).toMatchObject({ lokasi: 'kawasan', modal: 'pma', bangun: 'baru' });
    expect(baca('budidaya ikan di laut').lokasi).toBe('laut');
    expect(baca('laundry di ruko').lokasi).toBe('biasa');
    expect(baca('laundry di ruko sendiri')).toMatchObject({ lokasi: 'biasa', bangun: 'ada' });
  });

  it('kueri yang tersisa menemukan KBLI yang tepat', () => {
    const indeks = indeksCari();
    const top = (q: string) => cari(indeks, baca(q).kueri, 3).map((e) => e[0]);
    expect(top('mau buka restoran di mal modal 500 juta')).toContain('56101');
    expect(top('usaha laundry di ruko, sewa')[0]).toBe('96100');
    expect(baca('Pabrik roti di kawasan industri, ada investor asing').kueri).toBe('pabrik roti');
    expect(baca('Kos-kosan, modal 2 miliar, bangun gedung baru')).toMatchObject({ kueri: 'kos kosan', bangun: 'baru', skala: 'kecil' });
    expect(top('Kos-kosan, modal 2 miliar, bangun gedung baru')[0]).toBe('55909');
  });
});
