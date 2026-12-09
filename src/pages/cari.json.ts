import { semuaKbli } from '../lib/data';

/** Indeks pencarian ringan: kode, judul, tingkat, dan nama ruang lingkup (kata awam seperti "Restoran"). */
export function GET() {
  const isi = semuaKbli().map((k) => [
    k.kode,
    k.judul,
    (k.ruangLingkup ?? []).map((r) => r.nama).filter((n) => n && n !== k.judul).join('; '),
  ]);
  return new Response(JSON.stringify(isi), { headers: { 'Content-Type': 'application/json' } });
}
