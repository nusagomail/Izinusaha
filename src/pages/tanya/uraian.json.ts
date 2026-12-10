// Indeks uraian KBLI untuk asisten AI (/api/tanya): mencari calon KBLI dari tafsiran jenis usaha (src/lib/ai-kbli.ts).
// Hanya KBLI yang punya data perizinan di OSS (sama dengan daftar panduan).
import { semuaKbli } from '../../lib/data';
import { normal } from '../../lib/cari-skor';
import { indeksCari } from '../../lib/indeks-cari';
import type { EntriUraian } from '../../lib/ai-kbli';

export function GET() {
  const cari = new Map(indeksCari().map((e) => [e[0], e]));
  const isi: EntriUraian[] = semuaKbli().filter((k) => k.dataOss === 'ada').map((k) => {
    const e = cari.get(k.kode);
    const uraian = (k.uraian ?? '').replace(/\s+/g, ' ').trim();
    return [k.kode, k.judul, normal([k.judul, e?.[2], e?.[3], uraian].join(' ')), uraian.length > 260 ? `${uraian.slice(0, 257)}...` : uraian];
  });
  return new Response(JSON.stringify(isi), { headers: { 'Content-Type': 'application/json' } });
}
