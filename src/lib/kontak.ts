// Kontak untuk saran, kritik, dan koreksi. Alamat email hanya ditulis di sini.
export const EMAIL = 'nusagomail@gmail.com';

/** Tautan mailto dengan subjek dan isi awal, mis. untuk koreksi satu halaman KBLI. */
export function mailto(subjek: string, isi?: string): string {
  const q = new URLSearchParams({ subject: subjek, ...(isi ? { body: isi } : {}) });
  return `mailto:${EMAIL}?${q.toString().replace(/\+/g, '%20')}`;
}

/** Isi awal email koreksi: halaman yang dimaksud dan butir yang perlu diisi pengirim. */
export function isiKoreksi(url: string): string {
  return [
    `Halaman: ${url}`,
    '',
    'Bagian yang keliru atau kurang jelas:',
    '',
    'Seharusnya (sertakan sumbernya bila ada, mis. pasal peraturan atau halaman OSS):',
    '',
  ].join('\n');
}
