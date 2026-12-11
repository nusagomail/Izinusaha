// Artikel /artikel/<slug>/ (data/artikel.json): bacaan mengalir dengan rujukan pasal di akhir setiap paragraf.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Dasar } from './dasar';

export interface Bagan {
  jenis: 'bagan';
  /** 'alur': langkah berurutan; 'pilihan': cabang menurut keadaan. */
  bentuk: 'alur' | 'pilihan';
  judul: string;
  tanya?: string;
  langkah?: { judul: string; teks: string }[];
  pilihan?: { label: string; judul: string; teks: string }[];
  dasar: Dasar[];
}

export type Blok =
  | { jenis: 'paragraf'; teks: string; dasar: Dasar[]; poin?: string[] }
  | { jenis: 'daftar'; butir: { teks: string; dasar: Dasar[] }[] }
  | Bagan;

export interface ArtikelData {
  slug: string;
  judul: string;
  deskripsi: string;
  terbit: string;
  diperbarui: string;
  pengantar: string;
  bagian: { judul: string; blok: Blok[] }[];
  tautan: { href: string; label: string }[];
  /** Nama adegan ilustrasi (src/components/ilustrasi/nama.ts) untuk kepala artikel dan gambar share. */
  ilustrasi: string;
  /** Slug topik persyaratan dasar (/alur-perizinan/<slug>/) yang menautkan balik ke artikel ini. */
  topik: string[];
  kataKunci: string[];
}

export interface Artikel extends Omit<ArtikelData, 'bagian'> {
  bagian: { judul: string; id: string; blok: Blok[] }[];
  peraturan: string[];
  /** Perkiraan waktu baca dalam menit (200 kata per menit). */
  menit: number;
  /** Gambar share 1200x630, dibuat scripts/buat_og_artikel.cjs. */
  gambar: string;
}

let _a: ArtikelData[] | undefined;
export const dataArtikel = () =>
  (_a ??= (JSON.parse(readFileSync(join(process.cwd(), 'data', 'artikel.json'), 'utf8')) as { artikel: ArtikelData[] }).artikel);

const potong = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Semua rujukan (peraturan + pasal) di satu blok. */
export const dasarBlok = (b: Blok): Dasar[] => (b.jenis === 'daftar' ? b.butir.flatMap((x) => x.dasar) : b.dasar);

/** Semua teks yang tampil dari satu blok (untuk tes angka dan perkiraan waktu baca). */
export const teksBlok = (b: Blok): string[] =>
  b.jenis === 'paragraf'
    ? [b.teks, ...(b.poin ?? [])]
    : b.jenis === 'daftar'
      ? b.butir.map((x) => x.teks)
      : [b.judul, b.tanya ?? '', ...(b.langkah ?? []).flatMap((x) => [x.judul, x.teks]), ...(b.pilihan ?? []).flatMap((x) => [x.label, x.judul, x.teks])];

function olah(a: ArtikelData): Artikel {
  const peraturan = new Set(a.bagian.flatMap((b) => b.blok.flatMap(dasarBlok)).map((d) => d.peraturan));
  const kata = [a.pengantar, ...a.bagian.flatMap((b) => [b.judul, ...b.blok.flatMap(teksBlok)])].join(' ').split(/\s+/).length;
  return {
    ...a,
    bagian: a.bagian.map((b) => ({ ...b, id: potong(b.judul) })),
    peraturan: [...peraturan],
    menit: Math.max(1, Math.round(kata / 200)),
    gambar: `/og/artikel/${a.slug}.png`,
  };
}

/** Semua artikel, terbaru lebih dulu. */
export const semuaArtikel = (): Artikel[] =>
  dataArtikel().map(olah).sort((x, y) => y.diperbarui.localeCompare(x.diperbarui) || x.judul.localeCompare(y.judul, 'id'));

export const tanggal = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Artikel yang membahas satu topik persyaratan dasar (untuk tautan dari /alur-perizinan/<slug>/). */
export const artikelTopik = (slug: string) => semuaArtikel().filter((a) => a.topik.includes(slug));
