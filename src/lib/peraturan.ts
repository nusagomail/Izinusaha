// Peraturan yang ditautkan situs: data resmi dari JDIH Setneg (data/peraturan.json, lihat scripts/ambil_peraturan.py).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Rujukan { jns: string; no: string; thn: string; tentang: string; url: string; singkat?: string }
export interface Peraturan {
  id: string;
  jns: string;
  jenis: string;
  no: string;
  thn: string;
  singkat: string;
  tentang: string;
  ditetapkan: string | null;
  url: string;
  /** Nama situs sumber resmi, mis. "JDIH Kementerian Sekretariat Negara" */
  sumber: string;
  /** Status seperti tertulis di JDIH kementerian (khusus peraturan menteri) */
  statusSumber?: string;
  relasi: Partial<Record<'dicabutOleh' | 'dicabutSebagianOleh' | 'diubahOleh' | 'diubahSebagianOleh' | 'mencabut' | 'mengubah', Rujukan[]>>;
  peran: 'dasar' | 'alur' | 'penanaman-modal' | 'sektor' | 'disebut-oss';
  alur: string[];
  sektor: string[];
  /** Bila diisi: peraturan sektor hanya untuk kode KBLI ini (mis. UU Perbankan hanya untuk KBLI perbankan). */
  kbli?: string[];
  catatan: string;
}

interface Berkas { sumber: string; diambil: string; peraturan: Peraturan[] }
let _b: Berkas | undefined;
function berkas(): Berkas {
  _b ??= JSON.parse(readFileSync(join(process.cwd(), 'data/peraturan.json'), 'utf8')) as Berkas;
  return _b;
}

export const semuaPeraturan = () => berkas().peraturan;
export const tanggalCek = () => berkas().diambil;
export const peraturan = (id: string) => semuaPeraturan().find((p) => p.id === id);
export const perPeran = (...peran: Peraturan['peran'][]) => semuaPeraturan().filter((p) => peran.includes(p.peran));
export const untukAlur = (langkah: string) => semuaPeraturan().filter((p) => p.alur.includes(langkah));
export const untukSektor = (sektor: string[], kode?: string) =>
  semuaPeraturan().filter(
    (p) => p.sektor.some((s) => sektor.includes(s)) && (!p.kbli?.length || (kode !== undefined && p.kbli.includes(kode))),
  );
export const dicabut = (p: Peraturan) => Boolean(p.relasi.dicabutOleh?.length) || p.statusSumber === 'Tidak Berlaku';

const POLA = /(Undang[- ]Undang|UU|Peraturan Pemerintah|PP|Peraturan Presiden|Perpres)\s*(?:Republik Indonesia\s*)?(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/gi;

const INSTANSI: Record<string, string> = {
  'peraturan menteri perdagangan': 'perdagangan',
  permendag: 'perdagangan',
  'peraturan menteri energi dan sumber daya mineral': 'energi-dan-sumber-daya-mineral',
  'permen esdm': 'energi-dan-sumber-daya-mineral',
  'peraturan menteri kelautan dan perikanan': 'kelautan-dan-perikanan',
  'permen kp': 'kelautan-dan-perikanan',
};
const POLA_PERMEN = /(Peraturan Menteri Perdagangan|Permendag|Peraturan Menteri Energi dan Sumber Daya Mineral|Permen ESDM|Peraturan Menteri Kelautan dan Perikanan|Permen KP)\s*(?:Republik Indonesia\s*)?(?:Nomor|No\.?)?\s*(\d+)\s*(?:Tahun|\/)\s*(\d{4})/gi;

/** Peraturan dalam daftar yang disebut di sebuah teks (mis. teks OSS). */
export function disebut(teks: string): Peraturan[] {
  const id = new Set<string>();
  for (const m of teks.matchAll(POLA)) {
    const j = m[1].toLowerCase();
    const jns = j.startsWith('undang') || j === 'uu' ? 'uu' : j === 'pp' || j === 'peraturan pemerintah' ? 'pp' : 'perpres';
    id.add(`${jns}-${m[2]}-${m[3]}`);
  }
  for (const m of teks.matchAll(POLA_PERMEN)) {
    const instansi = INSTANSI[m[1].toLowerCase().replace(/\s+/g, ' ')];
    if (instansi) id.add(`permen-${instansi}-${m[2]}-${m[3]}`);
  }
  return semuaPeraturan().filter((p) => id.has(p.id));
}
