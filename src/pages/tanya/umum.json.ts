// Data umum untuk asisten AI (/api/tanya): jenis pelaku usaha dan badan usaha, per butir dengan pasal.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { wajibPeraturan } from '../../lib/dasar';

interface Dasar { peraturan: string; pasal: string }
const rujukan = (d: Dasar[]) => d.map((x) => `${wajibPeraturan(x.peraturan).singkat} ${x.pasal}`).join('; ');

export function GET() {
  const d = JSON.parse(readFileSync(join(process.cwd(), 'data/badan-usaha.json'), 'utf8')) as {
    pelaku: { nama: string; teks: string; dasar: Dasar[] }[];
    badan: { nama: string; butir: { teks: string; dasar: Dasar[] }[] }[];
  };
  const isi = {
    pelaku: d.pelaku.map((p) => ({ nama: p.nama, teks: p.teks, sumber: rujukan(p.dasar) })),
    badan: d.badan.map((b) => ({ nama: b.nama, butir: b.butir.map((x) => ({ teks: x.teks, sumber: rujukan(x.dasar) })) })),
  };
  return new Response(JSON.stringify(isi), { headers: { 'Content-Type': 'application/json' } });
}
