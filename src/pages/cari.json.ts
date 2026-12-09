import { indeksCari } from '../lib/indeks-cari';

export function GET() {
  return new Response(JSON.stringify(indeksCari()), { headers: { 'Content-Type': 'application/json' } });
}
