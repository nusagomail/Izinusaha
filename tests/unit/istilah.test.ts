import { describe, expect, it } from 'vitest';
import { buatPencari, daftarIstilah, labelPeraturan } from '../../src/lib/istilah';
import { peraturan } from '../../src/lib/peraturan';

const cari = buatPencari();
const id = (teks: string) => cari(teks).map((t) => t.id);

describe('data istilah', () => {
  it('id dan sebutan unik', () => {
    const ids = daftarIstilah.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    const sebutan = daftarIstilah.flatMap((x) => x.sebutan.map((s) => s.toLowerCase().replace(/-/g, ' ')));
    expect(new Set(sebutan).size).toBe(sebutan.length);
  });
  it('setiap istilah punya teks dan pasal dari peraturan yang ada di data', () => {
    for (const x of daftarIstilah) {
      expect(x.teks.trim().length, x.id).toBeGreaterThan(20);
      expect(x.dasar.length, x.id).toBeGreaterThan(0);
      for (const d of x.dasar) {
        const p = peraturan(d.peraturan);
        expect(p, `${x.id}: ${d.peraturan}`).toBeDefined();
        expect(d.pasal, x.id).toMatch(/^Pasal \d/);
        expect(labelPeraturan(d.peraturan)).toEqual({ singkat: p!.singkat, url: p!.url });
      }
    }
  });
  it('tautan internal menuju halaman situs', () => {
    for (const x of daftarIstilah) if (x.tautan) expect(x.tautan.href, x.id).toMatch(/^\/[a-z0-9-/]*\/$/);
  });
});

describe('penanda istilah', () => {
  it('sebutan terpanjang menang', () => {
    expect(id('Ajukan persetujuan KKPR dulu')).toEqual(['pkkpr']);
    expect(id('Lokasi di laut butuh KKPRL')).toEqual(['kkprl']);
    expect(id('KKPR dan PKKPR')).toEqual(['kkpr', 'pkkpr']);
  });
  it('singkatan harus kata utuh dan kapital', () => {
    expect(id('PBG dan SLF')).toEqual(['pbg', 'slf']);
    expect(id('urus pbg nanti')).toEqual([]);
    expect(id('KKPRX')).toEqual([]);
  });
  it('UKL-UPL ditulis dengan tanda hubung atau spasi', () => {
    expect(id('dokumen UKL-UPL')).toEqual(['ukl-upl']);
    expect(id('dokumen UKL UPL')).toEqual(['ukl-upl']);
  });
  it('istilah umum tidak ditandai di halaman lain', () => {
    const umum = daftarIstilah.filter((x) => x.tandai === false).map((x) => x.id);
    expect(umum).toContain('kbli');
    expect(id('Kode KBLI dan sistem OSS')).toEqual([]);
  });
});
