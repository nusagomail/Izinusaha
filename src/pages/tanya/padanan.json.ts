// Padanan KBLI 2020 -> 2025 untuk asisten AI (/api/tanya): { kode2020: [judul2020, [kode2025, ...]] }.
import { semua2020 } from '../../lib/padanan';

export function GET() {
  const isi = Object.fromEntries(semua2020().map((k) => [k.kode, [k.judul, k.ke]]));
  return new Response(JSON.stringify(isi), { headers: { 'Content-Type': 'application/json' } });
}
