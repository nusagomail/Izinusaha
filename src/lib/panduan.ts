// Panduan bertahap per KBLI (/panduan/<kode>/): data/panduan.json dan pencocokan jawaban pengguna.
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
