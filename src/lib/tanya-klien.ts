// Data dan aturan bersama untuk asisten Tanya izin di peramban: halaman /tanya/ (src/scripts/tanya.ts)
// dan bubble chat di semua halaman (src/scripts/obrolan.ts).
import type { Entri } from './cari-skor';
import { cocok, type Jawaban } from './panduan';
import type { Risiko, Skala } from './risiko';

export interface Rujukan { label: string; url: string }
export interface Butir { jika: string; teks: string; rinci: string; dasar: Rujukan[] }
export interface Pertanyaan { kunci: string; label: string; pilihan: { nilai: string; label: string }[] }
export interface Dasar {
  pertanyaan: Pertanyaan[];
  bentuk: Butir[]; nib: Butir[]; lokasi: Butir[]; lingkungan: Butir[]; bangunan: Butir[];
  risiko: Record<Risiko, string> & { dasar: Rujukan[] };
  skala: { teks: string; dasar: Rujukan[] };
}
export interface Grup {
  skala: Skala[]; risiko: Risiko; perizinan: string; persyaratan: string[]; kewajiban: string[];
  /** Teks lengkap (ringkasan atau teks asli OSS) untuk konteks asisten AI. */
  rinci?: { persyaratan: string[]; kewajiban: string[] };
}
export interface DataKbli { kode: string; judul: string; kbli: string; panduan: string; oss: string; penanamanModal?: string[]; rl: { nama: string; grup: Grup[] }[] }

export const json = async <T,>(u: string): Promise<T> => (await fetch(u)).json() as Promise<T>;

let _muat: Promise<{ indeks: Entri[]; dasar: Dasar }> | undefined;
/** Indeks pencarian (hanya KBLI yang punya panduan) dan data dasar asisten; dimuat sekali. */
export function muat() {
  _muat ??= Promise.all([
    json<Entri[]>('/cari.json'),
    json<Record<string, string>>('/panduan/daftar.json'),
    json<Dasar>('/tanya/dasar.json'),
  ]).then(([semua, peta, dasar]) => ({ indeks: semua.filter((e) => e[0] in peta), dasar }));
  return _muat;
}

export const dataKbli = (kode: string) => json<DataKbli>(`/tanya/kbli/${kode}.json`);

/** Butir yang berlaku. Butir yang bergantung pada kondisi yang belum dijawab tidak ditampilkan. */
export function berlaku(l: Butir[], j: Jawaban) {
  const kurang = new Set<string>();
  const ada = l.filter((b) => {
    const kunci = b.jika ? b.jika.split(';').map((s) => s.split('=')[0]) : [];
    const belum = kunci.filter((k) => !j[k]);
    belum.forEach((k) => kurang.add(k));
    return !belum.length && cocok(b.jika, j);
  });
  return { ada, kurang: [...kurang] };
}
