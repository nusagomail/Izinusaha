// Artikel /artikel/<slug>/ (data/artikel.json): bacaan mengalir dengan rujukan pasal di akhir setiap paragraf.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Dasar } from './dasar';

export type Blok =
  | { jenis: 'paragraf'; teks: string; dasar: Dasar[]; poin?: string[] }
  | { jenis: 'daftar'; butir: { teks: string; dasar: Dasar[] }[] };

export interface ArtikelData {
  slug: string;
  judul: string;
  deskripsi: string;
  terbit: string;
  diperbarui: string;
  pengantar: string;
  bagian: { judul: string; blok: Blok[] }[];
  tautan: { href: string; label: string }[];
}

export interface Artikel extends Omit<ArtikelData, 'bagian'> {
  bagian: { judul: string; id: string; blok: Blok[] }[];
  peraturan: string[];
}

let _a: ArtikelData[] | undefined;
export const dataArtikel = () =>
  (_a ??= (JSON.parse(readFileSync(join(process.cwd(), 'data', 'artikel.json'), 'utf8')) as { artikel: ArtikelData[] }).artikel);

const potong = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Semua rujukan (peraturan + pasal) di satu blok. */
export const dasarBlok = (b: Blok): Dasar[] => (b.jenis === 'paragraf' ? b.dasar : b.butir.flatMap((x) => x.dasar));

function olah(a: ArtikelData): Artikel {
  const peraturan = new Set(a.bagian.flatMap((b) => b.blok.flatMap(dasarBlok)).map((d) => d.peraturan));
  return { ...a, bagian: a.bagian.map((b) => ({ ...b, id: potong(b.judul) })), peraturan: [...peraturan] };
}

/** Semua artikel, terbaru lebih dulu. */
export const semuaArtikel = (): Artikel[] =>
  dataArtikel().map(olah).sort((x, y) => y.diperbarui.localeCompare(x.diperbarui) || x.judul.localeCompare(y.judul, 'id'));

export const tanggal = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
