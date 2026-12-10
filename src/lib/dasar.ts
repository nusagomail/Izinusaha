// Persyaratan dasar (KKPR, KKPRL, kawasan hutan, persetujuan lingkungan, PBG/SLF) dan jenis badan usaha.
// Data ditulis dari teks resmi peraturan, setiap butir dengan pasalnya: data/persyaratan-dasar.json, data/badan-usaha.json.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { peraturan, type Peraturan } from './peraturan';

export interface Butir { teks: string; pasal: string }
export interface Topik {
  slug: string;
  judul: string;
  singkat: string;
  pengantar: string;
  terkait: string[];
  bagian: { judul: string; butir: Butir[] }[];
}
interface BerkasDasar { peraturan: string; dibaca: string; umum: Butir[]; topik: Topik[] }

export interface Dasar { peraturan: string; pasal: string }
export interface ButirBadan { teks: string; dasar: Dasar[] }
export interface BerkasBadan {
  dibaca: string;
  pelaku: { nama: string; teks: string; dasar: Dasar[] }[];
  badan: { slug: string; nama: string; butir: ButirBadan[] }[];
}

const baca = <T,>(f: string) => JSON.parse(readFileSync(join(process.cwd(), 'data', f), 'utf8')) as T;
let _d: BerkasDasar | undefined;
let _b: BerkasBadan | undefined;
export const persyaratanDasar = () => (_d ??= baca<BerkasDasar>('persyaratan-dasar.json'));
export const badanUsaha = () => (_b ??= baca<BerkasBadan>('badan-usaha.json'));

/** Peraturan sumber persyaratan dasar (PP 28/2025); berhenti bila tidak ada di data/peraturan.json. */
export function sumberDasar(): Peraturan {
  const id = persyaratanDasar().peraturan;
  const p = peraturan(id);
  if (!p) throw new Error(`Peraturan ${id} tidak ada di data/peraturan.json`);
  return p;
}

export function wajibPeraturan(id: string): Peraturan {
  const p = peraturan(id);
  if (!p) throw new Error(`Peraturan ${id} tidak ada di data/peraturan.json`);
  return p;
}

let _p: import('./panduan').BerkasPanduan | undefined;
export const panduan = () => (_p ??= baca<import('./panduan').BerkasPanduan>('panduan.json'));
