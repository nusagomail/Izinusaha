// Peta kode KBLI -> alamat panduan, dipakai pencarian di /panduan/.
import { semuaKbli } from '../../lib/data';
import { urlPanduan } from '../../lib/panduan';

export function GET() {
  const peta = Object.fromEntries(semuaKbli().filter((k) => k.dataOss === 'ada').map((k) => [k.kode, urlPanduan(k)]));
  return new Response(JSON.stringify(peta), { headers: { 'Content-Type': 'application/json' } });
}
