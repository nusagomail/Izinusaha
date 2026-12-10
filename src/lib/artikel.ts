// Artikel /artikel/<slug>/ (data/artikel.json). Blok 'butir' dan 'istilah' diambil dari data persyaratan dasar dan kamus
// istilah saat build, jadi artikel ikut berubah bila data itu diperbarui. Berhenti bila rujukan tidak ditemukan.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { persyaratanDasar, type Dasar } from './dasar';
import { daftarIstilah, type Istilah } from './istilah';

type BlokData =
  | { jenis: 'teks'; teks: string; dasar: Dasar[] }
  | { jenis: 'istilah'; id: string[] }
  | { jenis: 'butir'; topik: string; bagian: string };

export interface ArtikelData {
  slug: string;
  judul: string;
  deskripsi: string;
  terbit: string;
  diperbarui: string;
  pengantar: string;
  bagian: { judul: string; blok: BlokData[] }[];
  tautan: { href: string; label: string }[];
}

export type Blok =
  | { jenis: 'teks'; butir: { teks: string; dasar: Dasar[] }[] }
  | { jenis: 'istilah'; istilah: Istilah[] };

export interface Artikel extends Omit<ArtikelData, 'bagian'> {
  bagian: { judul: string; id: string; blok: Blok[] }[];
  peraturan: string[];
}

let _a: ArtikelData[] | undefined;
export const dataArtikel = () =>
  (_a ??= (JSON.parse(readFileSync(join(process.cwd(), 'data', 'artikel.json'), 'utf8')) as { artikel: ArtikelData[] }).artikel);

const potong = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function olah(a: ArtikelData): Artikel {
  const d = persyaratanDasar();
  const peraturan = new Set<string>();
  const bagian = a.bagian.map((b) => ({
    judul: b.judul,
    id: potong(b.judul),
    blok: b.blok.map((x): Blok => {
      if (x.jenis === 'teks') {
        x.dasar.forEach((y) => peraturan.add(y.peraturan));
        return { jenis: 'teks', butir: [{ teks: x.teks, dasar: x.dasar }] };
      }
      if (x.jenis === 'istilah') {
        const istilah = x.id.map((id) => {
          const i = daftarIstilah.find((y) => y.id === id);
          if (!i) throw new Error(`Artikel ${a.slug}: istilah ${id} tidak ada di data/istilah.json`);
          i.dasar.forEach((y) => peraturan.add(y.peraturan));
          return i;
        });
        return { jenis: 'istilah', istilah };
      }
      const t = d.topik.find((y) => y.slug === x.topik);
      const bg = t?.bagian.find((y) => y.judul === x.bagian);
      if (!bg) throw new Error(`Artikel ${a.slug}: bagian "${x.bagian}" di topik ${x.topik} tidak ada di data/persyaratan-dasar.json`);
      peraturan.add(d.peraturan);
      return { jenis: 'teks', butir: bg.butir.map((y) => ({ teks: y.teks, dasar: [{ peraturan: d.peraturan, pasal: y.pasal }] })) };
    }),
  }));
  return { ...a, bagian, peraturan: [...peraturan] };
}

/** Semua artikel, terbaru lebih dulu. */
export const semuaArtikel = (): Artikel[] =>
  dataArtikel().map(olah).sort((x, y) => y.diperbarui.localeCompare(x.diperbarui) || x.judul.localeCompare(y.judul, 'id'));

export const tanggal = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
