import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';
import { saringHtml, teksPolos } from './sanitasi';
import type { Risiko, Skala } from './risiko';

const ROOT = process.cwd();

export type Tingkat = 'golongan pokok' | 'golongan' | 'subgolongan' | 'kelompok';

export interface Item {
  teks: string;
  /** Jangka waktu pemenuhan dari OSS, mis. "14 hari", "12 bulan" */
  jangkaWaktu?: string;
}

export interface Baris {
  kodeOss: string;
  skala: Skala;
  risiko: Risiko;
  perizinan: 'NIB' | 'Sertifikat Standar' | 'Izin' | 'Izin dan Sertifikat Standar';
  kewenangan: { instansi: string; parameter: string }[];
  persyaratan: Item[];
  kewajiban: Item[];
}

export interface Kbli {
  kode: string;
  judul: string;
  tingkat: Tingkat;
  induk: string | null;
  uraian: string;
  sumber: { url: string; diambil: string | null };
  dataOss?: 'ada' | 'kosong' | 'belum-diambil';
  sektor?: string[];
  ketentuanPenanamanModal?: string[];
  ruangLingkup?: { nama: string; baris: Baris[] }[];
  pbUmku?: string[];
}

export interface Teks {
  id: string;
  jenis: 'persyaratan' | 'kewajiban' | 'ketentuan';
  status: 'asli' | 'draf' | 'ditinjau';
  /** HTML asli OSS yang sudah disaring */
  asli: string;
  polos: string;
  /** Judul singkat: baris pertama teks */
  judul: string;
  /** Teks templat OSS yang nilainya tidak terisi, mis. `{luas_minimum}`: jangan ditampilkan */
  templatKosong: boolean;
  /** HTML versi sederhana (status `draf` atau `ditinjau`). Draf hanya tampil di situs pratinjau. */
  sederhana: string | null;
}

export interface PbUmku {
  id: string;
  kode: string;
  nama: string;
}

let _kbli: Kbli[] | undefined;
let _teks: Map<string, Teks> | undefined;
let _umku: Map<string, PbUmku> | undefined;

export function semuaKbli(): Kbli[] {
  _kbli ??= JSON.parse(readFileSync(join(ROOT, 'data/olahan/kbli.json'), 'utf8')) as Kbli[];
  return _kbli;
}

const _peta = new Map<string, Kbli>();
export function kbli(kode: string): Kbli | undefined {
  if (!_peta.size) for (const k of semuaKbli()) _peta.set(k.kode, k);
  return _peta.get(kode);
}

export interface Kategori {
  kode: string;
  judul: string;
  golonganPokok: string[];
}

let _kategori: Kategori[] | undefined;
/** Kategori KBLI 2025 (A-V) dari Peraturan BPS 7/2025; data OSS tidak memuatnya. */
export function semuaKategori(): Kategori[] {
  _kategori ??= JSON.parse(readFileSync(join(ROOT, 'data/kbli-kategori.json'), 'utf8')).kategori as Kategori[];
  return _kategori;
}

export function kategoriDari(kode: string): Kategori | undefined {
  return semuaKategori().find((k) => k.golonganPokok.includes(kode.slice(0, 2)));
}

export function anak(kode: string): Kbli[] {
  return semuaKbli().filter((k) => k.induk === kode);
}

export function leluhur(k: Kbli): Kbli[] {
  const hasil: Kbli[] = [];
  let i = k.induk ? kbli(k.induk) : undefined;
  while (i) {
    hasil.unshift(i);
    i = i.induk ? kbli(i.induk) : undefined;
  }
  return hasil;
}

const MARKAH_ASLI = /<!-- ASLI OSS:[^>]*-->\n([\s\S]*?)\n<!-- \/ASLI -->/;
const MARKAH_SEDERHANA = '<!-- SEDERHANA: tulis versi sederhana di bawah baris ini (markdown) -->';

export async function semuaTeks(): Promise<Map<string, Teks>> {
  if (_teks) return _teks;
  const peta = new Map<string, Teks>();
  const dir = join(ROOT, 'data/teks');
  for (const jenis of readdirSync(dir)) {
    for (const f of readdirSync(join(dir, jenis))) {
      const isi = readFileSync(join(dir, jenis, f), 'utf8');
      const meta = Object.fromEntries(
        [...(isi.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').matchAll(/^(\w+): ?(.*)$/gm)].map((m) => [m[1], m[2]]),
      );
      const asli = isi.match(MARKAH_ASLI)?.[1] ?? '';
      const tulisan = (isi.split(MARKAH_SEDERHANA)[1] ?? '').trim();
      const status = (meta.status ?? 'asli') as Teks['status'];
      peta.set(meta.id, {
        id: meta.id,
        jenis: meta.jenis as Teks['jenis'],
        status,
        asli: saringHtml(asli),
        polos: teksPolos(asli),
        judul: teksPolos(asli.split(/<br\s*\/?>|\n|<\/p>|<\/strong>/i).find((b) => teksPolos(b)) ?? ''),
        templatKosong: /\{[a-z_]+\}/.test(asli),
        sederhana: status !== 'asli' && tulisan ? saringHtml(await marked.parse(tulisan)) : null,
      });
    }
  }
  _teks = peta;
  return peta;
}

export function semuaUmku(): Map<string, PbUmku> {
  if (_umku) return _umku;
  const peta = new Map<string, PbUmku>();
  const dir = join(ROOT, 'data/pb-umku');
  if (existsSync(dir)) {
    for (const f of readdirSync(dir)) {
      const u = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      peta.set(u.id, { id: u.id, kode: u.kode, nama: u.localization?.id?.nama_dokumen ?? '' });
    }
  }
  _umku = peta;
  return peta;
}

/** Satu kelompok tampilan: skala-skala dalam satu ruang lingkup yang isinya sama persis. */
export interface Grup {
  skala: Skala[];
  baris: Baris;
  /** kewenangan per skala bila berbeda di antara skala dalam grup */
  kewenangan: { skala: Skala; daftar: Baris['kewenangan'] }[];
}

export function grupkan(baris: Baris[]): Grup[] {
  const kunci = (b: Baris) => JSON.stringify([b.risiko, b.perizinan, b.persyaratan, b.kewajiban]);
  const hasil: Grup[] = [];
  for (const b of baris) {
    const g = hasil.find((x) => kunci(x.baris) === kunci(b));
    if (g) {
      g.skala.push(b.skala);
      g.kewenangan.push({ skala: b.skala, daftar: b.kewenangan });
    } else hasil.push({ skala: [b.skala], baris: b, kewenangan: [{ skala: b.skala, daftar: b.kewenangan }] });
  }
  return hasil;
}

export function anchor(rl: number, skala: Skala[]): string {
  return `rl${rl + 1}-${skala.join('-')}`;
}

let _sinonim: { istilah: string; kode: string[] }[] | undefined;
/** Istilah sehari-hari (data/sinonim.json) yang KBLI utamanya kode ini, urut seperti di berkas. */
export function istilahSehari(kode: string): string[] {
  _sinonim ??= (JSON.parse(readFileSync(join(process.cwd(), 'data', 'sinonim.json'), 'utf8')) as { sinonim: { istilah: string; kode: string[] }[] }).sinonim;
  return _sinonim.filter((r) => r.kode[0] === kode).flatMap((r) => r.istilah.split(',').map((x) => x.trim()).filter(Boolean));
}
