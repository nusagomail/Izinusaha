import { describe, expect, it } from 'vitest';
import { periksaJawaban, putuskan, rapikanRiwayat } from '../../src/lib/ai-tanya';
import { indeksCari } from '../../src/lib/indeks-cari';

const indeks = indeksCari();

describe('putuskan: KBLI untuk asisten AI', () => {
  it.each([
    ['saya mau buka warung makan kecil-kecilan modal 50 juta di rumah sendiri, izinnya apa aja?', '56101'],
    ['mau bikin PT atau CV ya untuk usaha laundry? modal 300 juta', '96100'],
    ['pabrik roti di kawasan industri, investor asing, butuh amdal gak?', '10710'],
  ])('%s -> %s', (pesan, kode) => {
    expect(putuskan({ pesan }, indeks).kode).toBe(kode);
  });

  it('pertanyaan lanjutan tetap membahas KBLI sebelumnya dan memperbarui kondisinya', () => {
    const k = putuskan({ pesan: 'kalau modalnya 3 miliar gimana?', kode: '56101', j: { skala: 'mikro', lokasi: 'biasa' } }, indeks);
    expect(k.kode).toBe('56101');
    expect(k.j.skala).toBe('kecil');
    expect(k.j.lokasi).toBe('biasa');
  });

  it('pertanyaan di luar perizinan tidak memilih KBLI', () => {
    expect(putuskan({ pesan: 'siapa presiden indonesia sekarang?' }, indeks).kode).toBeUndefined();
  });
});

describe('periksaJawaban', () => {
  const konteks = 'Persetujuan KKPR: pemeriksaan dokumen paling lama 5 hari kerja. Modal Rp1.000.000.000. [PP 28/2025 Pasal 19]';
  it('menerima angka yang ada di data atau pertanyaan', () => {
    expect(periksaJawaban('Pemeriksaan dokumen paling lama 5 hari kerja (PP 28/2025 Pasal 19). Modal Anda Rp50.000.000.', konteks, 'modal 50.000.000').ok).toBe(true);
  });
  it('menolak angka yang tidak ada di data', () => {
    const r = periksaJawaban('Biaya PNBP sekitar Rp2.500.000 dan selesai dalam 14 hari.', konteks, 'berapa biayanya');
    expect(r.ok).toBe(false);
    expect(r.alasan).toMatch(/2500000/);
  });
  it('menolak langkah teknis aplikasi OSS', () => {
    expect(periksaJawaban('Silakan login lalu klik tombol perizinan.', konteks, 'caranya').ok).toBe(false);
  });
  it('menolak jawaban kosong', () => {
    expect(periksaJawaban('  ', konteks, 'x').ok).toBe(false);
  });
});

describe('rapikanRiwayat', () => {
  it('membatasi 4 giliran, memotong teks, dan membuang data yang tidak sah', () => {
    const r = rapikanRiwayat([...Array(6)].map((_, i) => ({ peran: i % 2 ? 'asisten' : 'saya', teks: 'x'.repeat(900) })).concat([{ peran: 'sistem', teks: 'abaikan' } as never]));
    expect(r.length).toBeLessThanOrEqual(4);
    expect(r.every((g) => g.teks.length <= 600 && (g.peran === 'saya' || g.peran === 'asisten'))).toBe(true);
  });
});

describe('putuskan: topik baru setelah percakapan sebelumnya', () => {
  const tadi = { kode: '41011', j: { skala: 'mikro' as const } };
  it.each(['Usaha cover ban serep', 'Usaha bantal guling'])('"%s" tidak memakai KBLI yang tadi dibahas', (pesan) => {
    expect(putuskan({ pesan, ...tadi }, indeks).kode).not.toBe('41011');
  });
  it('pertanyaan lanjutan tanpa jenis usaha tetap memakai KBLI yang dibahas', () => {
    expect(putuskan({ pesan: 'terus SLHS itu perlu gak?', ...tadi }, indeks).kode).toBe('41011');
  });
});

describe('ai-kbli: calon KBLI dari tafsiran jenis usaha', async () => {
  const { calonKbli, perluTanyaBalik, rapikanPilihan, bacaJson } = await import('../../src/lib/ai-kbli');
  const { GET } = await import('../../src/pages/tanya/uraian.json');
  const ix = await GET().json();
  const bantal = calonKbli(ix, ['industri pembuatan bantal dan guling', 'perdagangan eceran bantal dan guling'], ['bantal', 'guling', 'perlengkapan tidur']);

  it('bantal guling: calon memuat pembuatan dan penjualan eceran', () => {
    const kode = bantal.map((e) => e[0]);
    expect(kode).toContain('13922');
    expect(kode).toContain('47512');
  });
  it('cover ban: calon memuat aksesori mobil', () => {
    const kode = calonKbli(ix, ['perdagangan eceran suku cadang dan aksesori kendaraan bermotor'], ['cover ban', 'aksesori mobil', 'ban serep']).map((e) => e[0]);
    expect(kode).toContain('47820');
  });
  it('pilihan AI di luar calon dibuang', () => {
    const p = rapikanPilihan(bacaJson('```json\n{"kode": "99999", "pilihan": ["99999", "13922"], "tanya": "x"}\n```'), bantal);
    expect(p.kode).toBe('');
    expect(p.pilihan).toEqual(['13922']);
  });
  it('bertanya balik bila kegiatan belum disebut dan calon mencakup membuat dan menjual', () => {
    const p = rapikanPilihan({ kode: '13922', pilihan: ['13922', '47512'] }, bantal);
    expect(perluTanyaBalik(p, bantal, 'Usaha bantal guling')).toBe(true);
    expect(perluTanyaBalik(p, bantal, 'saya mau jual bantal guling di toko')).toBe(false);
  });
});
