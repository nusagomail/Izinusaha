import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { semuaKbli } from './data';
import type { Entri } from './cari-skor';
import { dari2020 } from './padanan';

interface Sinonim { istilah: string; kode: string[] }

export function bacaSinonim(): Sinonim[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'data/sinonim.json'), 'utf8')).sinonim as Sinonim[];
}

/** Indeks pencarian: kode, judul, nama ruang lingkup, istilah sehari-hari (data/sinonim.json), dan kode KBLI 2020 padanannya. */
export function indeksCari(): Entri[] {
  const perKode = new Map<string, string[]>();
  for (const s of bacaSinonim()) {
    const istilah = s.istilah.split(',').map((x) => x.trim()).filter(Boolean);
    for (const k of s.kode) perKode.set(k, [...(perKode.get(k) ?? []), ...istilah]);
  }
  return semuaKbli().map((k) => [
    k.kode,
    k.judul,
    [...new Set((k.ruangLingkup ?? []).map((r) => r.nama).filter((n) => n && n !== k.judul))].join('; '),
    [...new Set(perKode.get(k.kode) ?? [])].join('; '),
    dari2020(k.kode).map((x) => x.kode).join(' '),
  ]);
}
