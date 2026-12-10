// Penilaian hasil pencarian KBLI. Dipakai di peramban (src/scripts/cari.ts) dan di tes.

/** [kode, judul, ruang lingkup, sinonim, kode KBLI 2020 padanannya (dipisah spasi)] */
export type Entri = [kode: string, judul: string, ruangLingkup: string, sinonim: string, lama?: string];

export const normal = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

/** Kata pengisi yang sering diketik tetapi tidak membedakan jenis usaha. */
const PENGISI = new Set([
  'mau', 'ingin', 'akan', 'buka', 'membuka', 'bikin', 'membuat', 'usaha', 'bisnis', 'saya', 'kami', 'punya',
  'apa', 'kbli', 'kode', 'untuk', 'yang', 'di', 'dan', 'izin', 'perizinan', 'syarat', 'persyaratan',
]);

/** Kueri tanpa kata pengisi; bila semua kata pengisi, kueri dipakai apa adanya. */
export function bersihkan(kueri: string): string {
  const q = normal(kueri);
  const sisa = q.split(' ').filter((k) => !PENGISI.has(k));
  return sisa.length ? sisa.join(' ') : q;
}

/** Skor >= 0 berarti cocok; makin besar makin relevan. -1 berarti tidak cocok. */
export function skor(e: Entri, kueri: string, longgar = false): number {
  const q = normal(kueri);
  if (!q) return -1;
  const [kode, judul, rl, sin] = e;
  if (/^\d+$/.test(q)) {
    if (kode.startsWith(q)) return 100 - kode.length;
    // kode lama (KBLI 2020) yang lengkap: tampilkan kode KBLI 2025 padanannya
    return q.length === 5 && e[4]?.split(' ').includes(q) ? 50 : -1;
  }
  const kata = q.split(' ');
  const sinonim = sin ? sin.split(';').map(normal) : [];
  const teks = ` ${normal(`${judul} ${rl} ${sin}`)} `;
  // setiap kata harus muncul sebagai awal kata di judul, ruang lingkup, atau sinonim;
  // dalam mode longgar cukup sebagian besar katanya
  const cocok = kata.filter((k) => teks.includes(` ${k}`)).length;
  if (longgar ? cocok === 0 || cocok < Math.ceil(kata.length / 2) : cocok < kata.length) return -1;
  let s = kode.length + cocok * 10; // utamakan kelompok (5 digit)
  if (longgar) {
    // bonus menurut jumlah kata kueri yang utuh ada dalam satu istilah sinonim yang sama
    const terbaik = Math.max(0, ...sinonim.map((x) => kata.filter((k) => ` ${x} `.includes(` ${k} `)).length));
    return s + terbaik * 15;
  }
  if (sinonim.includes(q)) s += 60; // istilah sinonim persis
  else if (sinonim.some((x) => x.startsWith(q))) s += 40;
  else if (sinonim.some((x) => x.includes(q))) s += 25;
  if (normal(rl).includes(q)) s += 20;
  if (normal(judul).includes(q)) s += 15;
  return s;
}

export function cari(indeks: Entri[], kueriAsli: string, batas = 8): Entri[] {
  return cariRinci(indeks, kueriAsli, batas).hasil;
}

/** Seperti cari(), ditambah penanda bila hasilnya dari pencocokan longgar (hanya sebagian kata yang cocok). */
export function cariRinci(indeks: Entri[], kueriAsli: string, batas = 8): { hasil: Entri[]; longgar: boolean } {
  const kueri = bersihkan(kueriAsli);
  const ketat = urutkan(indeks, kueri, false, batas);
  // tidak ada yang memuat semua kata: coba yang memuat sebagian besar katanya
  return ketat.length ? { hasil: ketat, longgar: false } : { hasil: urutkan(indeks, kueri, true, batas), longgar: true };
}

function urutkan(indeks: Entri[], kueri: string, longgar: boolean, batas: number): Entri[] {
  return indeks
    .map((e) => [e, skor(e, kueri, longgar)] as const)
    .filter(([, s]) => s >= 0)
    .sort((a, b) => b[1] - a[1] || a[0][0].localeCompare(b[0][0]))
    .slice(0, batas)
    .map(([e]) => e);
}

/** Benar bila entri muncul karena kueri adalah kode KBLI 2020 padanannya, bukan kodenya sendiri. */
export const dariKodeLama = (e: Entri, kueri: string) => {
  const q = normal(kueri);
  return /^\d{5}$/.test(q) && e[0] !== q && !!e[4]?.split(' ').includes(q);
};
