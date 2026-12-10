import { describe, expect, it } from 'vitest';
import { periksaJawaban, putuskan, rapikanJawaban, rapikanRiwayat } from '../../src/lib/ai-tanya';
import { indeksCari } from '../../src/lib/indeks-cari';

const indeks = indeksCari();

describe('putuskan: KBLI untuk asisten AI', () => {
  it.each([
    ['saya mau buka warung makan kecil-kecilan modal 50 juta di rumah sendiri, izinnya apa aja?', '56101'],
    ['mau bikin PT atau CV ya untuk usaha laundry? modal 300 juta', '96100'],
    ['pabrik roti di kawasan industri, investor asing, butuh amdal gak?', '10710'],
  ])('%s -> calon %s untuk dipilih AI', (pesan, kode) => {
    const k = putuskan({ pesan }, indeks);
    expect(k.kode ?? k.lain.map(([x]) => x)).toContain(kode);
  });

  it.each(['laundry', 'warung makan'])('istilah yang cocok pasti langsung dipakai: %s', (pesan) => {
    expect(putuskan({ pesan }, indeks).kode).toBeDefined();
  });

  it.each(['Jasa service sofa', 'usaha cover ban serep'])('potongan kata tidak dipakai sebagai KBLI pasti: %s', (pesan) => {
    expect(putuskan({ pesan }, indeks).kode).toBeUndefined();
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

describe('ai-kbli: jasa tidak ditanya balik', async () => {
  const { perluTanyaBalik } = await import('../../src/lib/ai-kbli');
  const calon = [['56303', 'Aktivitas Rumah Minum/Kafe', ''], ['28250', 'Industri Mesin Pengolahan Makanan', ''], ['46319', 'Perdagangan Besar Bahan Makanan', '']] as [string, string, string][];
  it('kafe dipilih langsung walau calon lain berupa industri dan grosir', () => {
    expect(perluTanyaBalik({ kode: '56303', pilihan: ['56303', '28250', '46319'], tanya: '' }, calon, 'bikin kafe kekinian')).toBe(false);
  });
});

describe('buatKonteks: pertanyaan umum', async () => {
  const { buatKonteks } = await import('../../src/lib/ai-tanya');
  const { GET: dasarGet } = await import('../../src/pages/tanya/dasar.json');
  const { GET: umumGet } = await import('../../src/pages/tanya/umum.json');
  const dasar = await dasarGet().json();
  const umum = await umumGet().json();
  const konteks = (pesan: string) => buatKonteks({ pesan }, { j: {}, kueri: pesan, lain: [] }, dasar, null, umum, false);

  it('"apa itu KKPR?" memuat butir KKPR dengan pasalnya', () => {
    const t = konteks('apa itu KKPR?');
    expect(t).toMatch(/KKPR/);
    expect(t).toMatch(/PP 28\/2025 Pasal 1[5-9]/);
    expect(t).not.toMatch(/KBLI belum dipastikan/);
  });
  it('"bedanya PBG dan SLF apa?" memuat butir PBG dan SLF beserta syarat berlakunya', () => {
    const t = konteks('bedanya PBG dan SLF apa?');
    expect(t).toMatch(/SLF/);
    expect(t).toMatch(/Bila /);
  });
  it('"perlu amdal?" memuat ketentuan persetujuan lingkungan', () => {
    expect(konteks('perlu amdal gak?')).toMatch(/Amdal/);
  });
});

describe('jawaban AI yang menolak atau berbasa-basi', () => {
  it('menolak penolakan pendek bila KBLI sudah ditemukan (jualan baju online, cuci motor)', () => {
    expect(periksaJawaban('Mohon maaf, saya hanya membahas perizinan usaha. Silakan ajukan pertanyaan terkait izin.', '', 'jualan baju online di shopee', true).ok).toBe(false);
    expect(periksaJawaban('Data mengenai perizinan untuk usaha cuci motor tidak tersedia di situs ini, silakan buka panduan KBLI atau OSS.', '', 'cuci motor', true).ok).toBe(false);
  });
  it('penolakan tetap sah untuk pertanyaan di luar topik (tanpa KBLI)', () => {
    expect(periksaJawaban('Mohon maaf, saya hanya membahas perizinan usaha.', '', 'resep nasi goreng').ok).toBe(true);
  });
  it('membuang pembuka "tidak tersedia" bila sisanya menjawab dari data', () => {
    const j = 'Informasi mengenai definisi KKPR tidak tersedia di situs ini. Namun, berdasarkan data yang ada, ketentuan KKPR adalah sebagai berikut: usaha di darat pada lokasi sendiri harus mengajukan KKPR (PP 28/2025 Pasal 15–21).';
    expect(rapikanJawaban(j)).toMatch(/^Berdasarkan data yang ada/);
    expect(rapikanJawaban('Datanya tidak tersedia di situs ini.')).toBe('Datanya tidak tersedia di situs ini.');
  });
});
