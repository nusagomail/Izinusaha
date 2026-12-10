// Panduan bertahap per KBLI (/panduan/<kode>-<judul>/): data/panduan.json dan pencocokan jawaban pengguna.
// "jika" berbentuk "kunci=nilai|nilai;kunci=nilai". Kunci yang belum dijawab dianggap cocok,
// sehingga tanpa jawaban (atau tanpa JavaScript) semua butir tampil.
import type { Dasar } from './dasar';

export type Jawaban = Record<string, string | undefined>;

export function cocok(jika: string | undefined, jawaban: Jawaban): boolean {
  if (!jika) return true;
  return jika.split(';').every((syarat) => {
    const [kunci, nilai] = syarat.split('=');
    const j = jawaban[kunci];
    return !j || nilai.split('|').includes(j);
  });
}

export interface ButirPanduan { jika?: string; teks: string; dasar: Dasar[]; rinci?: string }
export interface Pertanyaan {
  kunci: string;
  label: string;
  dasar?: Dasar[];
  pilihan: { nilai: string; label: string }[];
}
export interface BerkasPanduan {
  dibaca: string;
  pertanyaan: Pertanyaan[];
  skalaRupiah: { teks: string; dasar: Dasar[] };
  bentuk: ButirPanduan[];
  nib: ButirPanduan[];
  lokasi: ButirPanduan[];
  lingkungan: ButirPanduan[];
  bangunan: ButirPanduan[];
  risiko: Record<'rendah' | 'menengah-rendah' | 'menengah-tinggi' | 'tinggi', string> & { dasar: Dasar[] };
}

/** Potongan URL dari judul: huruf kecil, tanpa tanda baca, dipotong di batas kata. */
export function slug(teks: string, maks = 60): string {
  const s = teks
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (s.length <= maks) return s;
  const potong = s.slice(0, maks + 1);
  return potong.slice(0, potong.lastIndexOf('-')).replace(/-$/, '');
}

/** Alamat panduan: kode KBLI diikuti judulnya, mis. /panduan/56101-aktivitas-penyediaan-makanan-di-bangunan-tetap/ */
export const urlPanduan = (k: { kode: string; judul: string }) => `/panduan/${k.kode}-${slug(k.judul)}/`;

/** "a, b, dan c" */
export function daftarKata(l: string[]): string {
  return l.length < 2 ? (l[0] ?? '') : l.length === 2 ? `${l[0]} dan ${l[1]}` : `${l.slice(0, -1).join(', ')}, dan ${l.at(-1)}`;
}
