// Kontak untuk saran, kritik, dan koreksi: WhatsApp (keputusan pemilik, 2026-12-11; sebelumnya email).
// Nomornya sama dengan situs Multitangki dan Coverbanserep, dan hanya ditulis di sini.
export const WA_NOMOR = '6285186800193';
export const WA_TAMPIL = '+62 851-8680-0193';

/** Tautan WhatsApp dengan pesan awal terisi. */
export function waLink(pesan: string): string {
  return `https://wa.me/${WA_NOMOR}?text=${encodeURIComponent(pesan)}`;
}

/** Pesan awal koreksi: halaman yang dimaksud dan butir yang perlu diisi pengirim. */
export function isiKoreksi(topik: string, url: string): string {
  return [
    'Halo urusizin, saya ingin mengirim koreksi atau saran.',
    '',
    `Tentang: ${topik}`,
    `Halaman: ${url}`,
    '',
    'Bagian yang keliru atau kurang jelas:',
    '',
    'Seharusnya (sertakan sumbernya bila ada, mis. pasal peraturan atau halaman OSS):',
  ].join('\n');
}
