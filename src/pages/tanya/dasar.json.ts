// Data panduan untuk asisten /tanya/: butir bentuk usaha, NIB, dan persyaratan dasar beserta rujukan pasalnya.
import { panduan, wajibPeraturan, type Dasar } from '../../lib/dasar';

const rujukan = (d: Dasar[]) => d.map((x) => { const p = wajibPeraturan(x.peraturan); return { label: `${p.singkat} ${x.pasal}`, url: p.url }; });

export function GET() {
  const d = panduan();
  const butir = (l: typeof d.bentuk) => l.map((b) => ({ jika: b.jika ?? '', teks: b.teks, rinci: b.rinci ?? '', dasar: rujukan(b.dasar) }));
  const isi = {
    pertanyaan: d.pertanyaan.map((p) => ({ kunci: p.kunci, label: p.label, pilihan: p.pilihan })),
    bentuk: butir(d.bentuk),
    nib: butir(d.nib),
    lokasi: butir(d.lokasi),
    lingkungan: butir(d.lingkungan),
    bangunan: butir(d.bangunan),
    risiko: { rendah: d.risiko.rendah, 'menengah-rendah': d.risiko['menengah-rendah'], 'menengah-tinggi': d.risiko['menengah-tinggi'], tinggi: d.risiko.tinggi, dasar: rujukan(d.risiko.dasar) },
    skala: { teks: d.skalaRupiah.teks, dasar: rujukan(d.skalaRupiah.dasar) },
  };
  return new Response(JSON.stringify(isi), { headers: { 'Content-Type': 'application/json' } });
}
