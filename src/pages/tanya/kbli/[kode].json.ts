// Ringkasan satu KBLI untuk asisten /tanya/: perizinan per ruang lingkup dan skala, judul persyaratan dan kewajibannya.
import type { APIRoute } from 'astro';
import { semuaKbli, semuaTeks, grupkan, type Kbli, type Teks } from '../../../lib/data';
import { urlPanduan } from '../../../lib/panduan';
import { getSiteUrl, isIndexable } from '../../../lib/site';

export function getStaticPaths() {
  return semuaKbli().filter((k) => k.dataOss === 'ada').map((k) => ({ params: { kode: k.kode }, props: { k } }));
}

const polos = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+([,.:;)])/g, '$1').trim();

/** Satu baris ringkas: kalimat pertama ringkasan (bila boleh tampil), selain itu judul teks asli OSS. */
function ringkas(t: Teks, tampilDraf: boolean): string {
  const s = t.sederhana && (t.status === 'ditinjau' || tampilDraf) ? polos(t.sederhana) : t.judul;
  // Kalimat pertama; titik dua tidak dianggap akhir kalimat karena diikuti rinciannya.
  const kalimat = /^(.{20,170}?[.;])(\s|$)/.exec(s)?.[1] ?? s;
  return kalimat.length > 170 ? `${kalimat.slice(0, 170).replace(/\s\S*$/, '')}…` : kalimat;
}

export const GET: APIRoute = async ({ props }) => {
  const k = props.k as Kbli;
  const teks = await semuaTeks();
  const tampilDraf = !isIndexable(getSiteUrl());
  const ada = (l: { teks: string }[]) => l.map((i) => teks.get(i.teks)).filter((t): t is Teks => !!t && !t.templatKosong);
  const daftar = (l: { teks: string }[]) => ada(l).map((t) => ringkas(t, tampilDraf));
  // Teks lengkap untuk asisten AI: ringkasan (bila boleh tampil) atau teks asli OSS, dipotong agar konteks tetap ringkas.
  const lengkap = (t: Teks) => {
    const s = polos(t.sederhana && (t.status === 'ditinjau' || tampilDraf) ? t.sederhana : t.asli);
    return s.length > 600 ? `${s.slice(0, 600).replace(/\s\S*$/, '')}…` : s;
  };
  const rinci = (l: { teks: string }[]) => ada(l).map(lengkap);
  const isi = {
    kode: k.kode,
    judul: k.judul,
    kbli: `/kbli/${k.kode}/`,
    panduan: urlPanduan(k),
    oss: k.sumber.url,
    penanamanModal: (k.ketentuanPenanamanModal ?? []).map((id) => teks.get(id)).filter((t): t is Teks => !!t && !t.templatKosong).map(lengkap),
    rl: (k.ruangLingkup ?? []).map((r) => ({
      nama: r.nama,
      grup: grupkan(r.baris).map((g) => ({
        skala: g.skala,
        risiko: g.baris.risiko,
        perizinan: g.baris.perizinan,
        persyaratan: daftar(g.baris.persyaratan),
        kewajiban: daftar(g.baris.kewajiban),
        rinci: { persyaratan: rinci(g.baris.persyaratan), kewajiban: rinci(g.baris.kewajiban) },
      })),
    })),
  };
  return new Response(JSON.stringify(isi), { headers: { 'Content-Type': 'application/json' } });
};
