import { describe, expect, it } from 'vitest';
import { judulSitus, potongDeskripsi } from '../../src/lib/seo-teks';

describe('judulSitus', () => {
  it('memberi akhiran urusizin bila muat', () => {
    expect(judulSitus('Kamus istilah perizinan')).toBe('Kamus istilah perizinan | urusizin');
  });
  it('tanpa akhiran bila judul panjang', () => {
    const j = 'Usaha di pertokoan, pasar, atau kawasan industri: apa bedanya?';
    expect(judulSitus(j)).toBe(j);
  });
  it('memotong judul tanpa akhiran yang lebih dari 75 karakter', () => {
    const j = judulSitus('Izin Usaha Pengolahan dan Pengawetan Biota Air Lainnya dengan Penggaraman atau Pengeringan');
    expect(j.length).toBeLessThanOrEqual(75);
    expect(j.endsWith('…')).toBe(true);
  });
  it('tidak memotong di dalam kurung', () => {
    const j = judulSitus('KBLI 47779 Perdagangan Eceran Bahan Kimia, Aromatik/Penyegar (Minyak Asiri), dan Bahan Bakar Selain Bahan Bakar');
    expect(j).toBe('KBLI 47779 Perdagangan Eceran Bahan Kimia, Aromatik/Penyegar…');
  });
  it('beranda tanpa akhiran', () => {
    expect(judulSitus('urusizin: izin usaha', true)).toBe('urusizin: izin usaha');
  });
});

describe('potongDeskripsi', () => {
  it('membiarkan deskripsi pendek', () => {
    expect(potongDeskripsi('Syarat izin usaha laundry.')).toBe('Syarat izin usaha laundry.');
  });
  it('memotong di batas kata, maksimal 160 karakter, dengan elipsis', () => {
    const d = 'Syarat izin usaha warung makan (KBLI 56101): bentuk usaha, NIB, KKPR, persetujuan lingkungan, PBG/SLF, persyaratan per skala usaha, dan dasar hukumnya lengkap.';
    const p = potongDeskripsi(d + ' ' + d);
    expect(p.length).toBeLessThanOrEqual(160);
    expect(p.endsWith('…')).toBe(true);
    expect(p.slice(0, -1)).toBe((d + ' ' + d).slice(0, p.length - 1));
    expect(p).not.toMatch(/[\s,]…$/);
  });
});
