import { describe, it, expect } from 'vitest';
import { waLink, isiKoreksi, WA_NOMOR } from '../../src/lib/kontak';

describe('kontak WhatsApp', () => {
  it('membuat tautan wa.me dengan pesan awal', () => {
    const url = new URL(waLink('Halo urusizin'));
    expect(url.origin + url.pathname).toBe(`https://wa.me/${WA_NOMOR}`);
    expect(url.searchParams.get('text')).toBe('Halo urusizin');
  });

  it('pesan koreksi memuat topik dan alamat halaman', () => {
    const isi = isiKoreksi('Koreksi KBLI 56101', 'https://urusizin.id/kbli/56101/');
    expect(isi).toContain('Tentang: Koreksi KBLI 56101');
    expect(isi).toContain('Halaman: https://urusizin.id/kbli/56101/');
  });
});
