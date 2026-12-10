// Padanan KBLI 2020 -> 2025 dari Tabel Konversi BPS (data/kbli-2020-2025.json, dibuat scripts/olah_konversi.py).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SumberKonversi { judul: string; penerbit: string; katalog: string; lampiran: string; url: string }
export interface Kode2020 { kode: string; judul: string; ke: string[] }

interface Data { sumber: SumberKonversi; kbli2020: Record<string, { judul: string; ke: string[] }> }
let _data: Data | undefined;
const data = (): Data => (_data ??= JSON.parse(readFileSync(join(process.cwd(), 'data/kbli-2020-2025.json'), 'utf8')) as Data);

export const sumberKonversi = (): SumberKonversi => data().sumber;

/** Semua kode KBLI 2020 (kelompok) urut kode, dengan kode KBLI 2025 padanannya. */
export function semua2020(): Kode2020[] {
  return Object.entries(data().kbli2020).map(([kode, v]) => ({ kode, ...v }));
}

let _balik: Map<string, Kode2020[]> | undefined;
/** Kode KBLI 2020 yang dipetakan BPS ke kode KBLI 2025 ini. */
export function dari2020(kode2025: string): Kode2020[] {
  if (!_balik) {
    _balik = new Map();
    for (const k of semua2020()) for (const b of k.ke) _balik.set(b, [...(_balik.get(b) ?? []), k]);
  }
  return _balik.get(kode2025) ?? [];
}
