import { describe, expect, it } from 'vitest';
import { cari, skor, type Entri } from '../../src/lib/cari-skor';
import { bacaSinonim, indeksCari } from '../../src/lib/indeks-cari';
import { kbli } from '../../src/lib/data';

const indeks = indeksCari();
const teratas = (q: string) => cari(indeks, q)[0]?.[0];

describe('data/sinonim.json', () => {
  it('setiap kode ada di KBLI 2025 dan bertingkat kelompok', () => {
    for (const s of bacaSinonim()) {
      for (const kode of s.kode) {
        const k = kbli(kode);
        expect(k, `${kode} (${s.istilah})`).toBeDefined();
        expect(k!.tingkat, `${kode} (${s.istilah})`).toBe('kelompok');
      }
    }
  });

  it('satu istilah tidak muncul di dua baris berbeda', () => {
    const terlihat = new Map<string, string>();
    for (const s of bacaSinonim()) {
      for (const i of s.istilah.split(',').map((x) => x.trim().toLowerCase())) {
        expect(terlihat.get(i), `"${i}" ganda`).toBeUndefined();
        terlihat.set(i, s.istilah);
      }
    }
  });
});

describe('pencarian', () => {
  it.each([
    ['laundry', '96100'],
    ['warung makan', '56101'],
    ['warung sembako', '47112'],
    ['toko kelontong', '47112'],
    ['minimarket', '47111'],
    ['barbershop', '96210'],
    ['kos', '55909'],
    ['kost', '55909'],
    ['kafe', '56303'],
    ['kedai kopi', '56304'],
    ['bengkel motor', '95320'],
    ['cuci mobil', '95312'],
    ['rental mobil', '77100'],
    ['bimbel', '85595'],
    ['apotek', '47721'],
    ['konveksi', '14111'],
    ['penjahit', '14120'],
    ['depot air minum', '11052'],
    ['Restoran', '56101'],
    ['salon', '96220'],
    ['mau buka laundry', '96100'],
    ['usaha kos kosan', '55909'],
    ['syarat izin apotek', '47721'],
    ['laundry kiloan', '96100'],
    ['buka warung makan padang', '56101'],
  ])('"%s" menampilkan %s paling atas', (q, kode) => {
    expect(teratas(q)).toBe(kode);
  });

  it('kode KBLI dicari dengan awalan kode', () => {
    expect(teratas('56101')).toBe('56101');
    expect(cari(indeks, '561').every((e) => e[0].startsWith('561'))).toBe(true);
  });

  it('kata harus cocok di awal kata, bukan di tengah kata', () => {
    const e: Entri = ['99999', 'Aktivitas Contoh', '', 'laundry'];
    expect(skor(e, 'undry')).toBe(-1);
    expect(skor(e, 'laun')).toBeGreaterThanOrEqual(0);
  });

  it('kata yang tidak ada di mana pun tidak menghasilkan apa-apa', () => {
    expect(cari(indeks, 'qwertyzxc')).toEqual([]);
  });
});
