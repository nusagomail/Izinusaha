import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { semuaKbli } from './data';
import type { Entri } from './cari-skor';

interface Sinonim { istilah: string; kode: string[] }

export function bacaSinonim(): Sinonim[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'data/sinonim.json'), 'utf8')).sinonim as Sinonim[];
}

/** Indeks pencarian: kode, judul, nama ruang lingkup, dan istilah sehari-hari dari data/sinonim.json. */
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
  ]);
}
