// llms.txt (https://llmstxt.org): ringkasan situs untuk mesin jawaban AI. Versi ringkas memuat halaman utama dan
// usaha yang sering dicari; llms-full.txt memuat semua panduan per kategori.
import { getSiteUrl } from './site';
import { DESKRIPSI_SITUS } from './jsonld';
import { semuaKbli, semuaKategori, istilahSehari } from './data';
import { persyaratanDasar } from './dasar';
import { semuaArtikel } from './artikel';
import { urlPanduan } from './panduan';
import { bacaSinonim } from './indeks-cari';

export function isiLlms(lengkap: boolean): string {

  const site = getSiteUrl();
  const u = (p: string) => new URL(p, site).href;
  const ada = semuaKbli().filter((k) => k.dataOss === 'ada');
  const baris: string[] = [
    '# izinusaha',
    '',
    `> ${DESKRIPSI_SITUS}`,
    '',
    'Cara membaca situs ini:',
    '- Ringkasan di situs ini tidak menggantikan teks resmi. Setiap halaman KBLI menampilkan teks asli OSS di bawah ringkasannya dan menautkan halaman sumbernya di oss.go.id.',
    '- Peraturan ditautkan ke halaman resminya di JDIH; dokumen PDF tidak di-hosting di situs ini.',
    '- Tingkat risiko (rendah, menengah rendah, menengah tinggi, tinggi) dan persyaratan berbeda per ruang lingkup dan skala usaha.',
    '- Batas skala usaha mengikuti modal usaha di luar tanah dan bangunan (PP 7/2021 Pasal 35).',
    '',
    '## Halaman utama',
    '',
    `- [Panduan izin usaha per KBLI](${u('/panduan/')}): langkah bertahap dari bentuk usaha, NIB, persyaratan dasar, sampai persyaratan KBLI.`,
    `- [Tanya izin usaha](${u('/tanya/')}): tulis usaha yang ingin dibuka; jawaban disusun dari data panduan dan OSS, tanpa AI.`,
    `- [Daftar KBLI 2025](${u('/kbli/')}): semua kode per kategori, dengan tingkat risiko dan persyaratan.`,
    `- [Padanan KBLI 2020 ke KBLI 2025](${u('/padanan-kbli-2020/')}): kode lama (misalnya di NIB lama) dan kode KBLI 2025 padanannya, menurut Tabel Konversi BPS.`,
    `- [Alur perizinan berbasis risiko](${u('/alur-perizinan/')}): persyaratan dasar yang berlaku untuk semua KBLI.`,
    `- [Jenis pelaku usaha dan badan usaha](${u('/badan-usaha/')})`,
    `- [Istilah perizinan berusaha (KKPR, PKKPR, NIB, PBG, SLF, dan lainnya) dengan pasalnya](${u('/istilah/')})`,
    `- [Artikel penjelasan perizinan berusaha](${u('/artikel/')})`,
    `- [Peraturan dan sumber resminya](${u('/peraturan/')})`,
    `- [Tentang situs dan sumber data](${u('/tentang/')})`,
    '',
    '## Persyaratan dasar',
    '',
    ...persyaratanDasar().topik.map((t) => `- [${t.judul}](${u(`/alur-perizinan/${t.slug}/`)}): ${t.pengantar}`),
    '',
    '## Artikel',
    '',
    ...semuaArtikel().map((a) => `- [${a.judul}](${u(`/artikel/${a.slug}/`)}): ${a.deskripsi}`),
  ];
  if (!lengkap) {
    const kode = new Set(ada.map((k) => k.kode));
    baris.push('', '## Panduan usaha yang sering dicari', '');
    for (const s of bacaSinonim()) {
      const k = ada.find((x) => x.kode === s.kode[0]);
      if (k && kode.delete(k.kode)) baris.push(`- [Izin usaha ${s.istilah} (KBLI ${k.kode})](${u(urlPanduan(k))})`);
    }
    baris.push('', '## Opsional', '', `- [Semua panduan per kategori KBLI](${u('/llms-full.txt')})`);
    return `${baris.join('\n')}\n`;
  }
  for (const kat of semuaKategori()) {
    const isi = ada.filter((k) => kat.golonganPokok.includes(k.kode.slice(0, 2)));
    if (!isi.length) continue;
    baris.push('', `## Panduan izin usaha: kategori ${kat.kode} ${kat.judul}`, '');
    for (const k of isi) {
      const istilah = istilahSehari(k.kode);
      baris.push(`- [KBLI ${k.kode} ${k.judul}](${u(urlPanduan(k))})${istilah.length ? `: ${istilah.slice(0, 4).join(', ')}` : ''}`);
    }
  }
  return `${baris.join('\n')}\n`;
}
