// Kamus istilah perizinan (data/istilah.json): dipakai halaman /istilah/, tes, dan skrip penanda istilah di peramban
// (src/scripts/istilah.ts). Modul ini tidak memuat data peraturan lengkap agar ringan di peramban.
import data from '../../data/istilah.json';

export interface Dasar { peraturan: string; pasal: string }
export interface Istilah {
  id: string;
  istilah: string;
  kepanjangan?: string;
  sebutan: string[];
  tandai?: boolean;
  teks: string;
  dasar: Dasar[];
  tautan?: { href: string; label: string };
}

export const daftarIstilah = (data.istilah as Istilah[]).slice();

/** "pp-28-2025" -> { singkat: "PP 28/2025", url: halaman detail JDIH Setneg }. Sama dengan data/peraturan.json (dites). */
export function labelPeraturan(id: string): { singkat: string; url: string } {
  const [jns, no, thn] = id.split('-');
  const J = jns.toUpperCase();
  return {
    singkat: `${J === 'PERPRES' ? 'Perpres' : J} ${no}/${thn}`,
    url: `https://jdih.setneg.go.id/detailperaturan?${new URLSearchParams({ jns: J, no, thn })}`,
  };
}

/** Spasi dan tanda hubung dianggap sama ("UKL UPL" = "UKL-UPL"). Sebutan yang semuanya huruf kapital (KKPR, NIB) dicocokkan persis; selain itu tanpa membedakan huruf besar-kecil. */
const persis = (s: string) => !/\p{Ll}/u.test(s);
const lolos = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ -]/g, '[ -]');

export interface Temuan { mulai: number; akhir: number; id: string }

/** Pencari istilah: sebutan terpanjang menang ("persetujuan KKPR" sebelum "KKPR"), hanya kata utuh. */
export function buatPencari(daftar: Istilah[] = daftarIstilah.filter((x) => x.tandai !== false)) {
  const peta = new Map<string, { id: string; persis: string | null }>();
  for (const x of daftar) for (const s of x.sebutan) peta.set(s.toLowerCase().replace(/-/g, ' '), { id: x.id, persis: persis(s) ? s : null });
  const semua = daftar.flatMap((x) => x.sebutan).sort((a, b) => b.length - a.length);
  const pola = new RegExp(`(?<![\\p{L}\\p{N}])(?:${semua.map(lolos).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  return (teks: string): Temuan[] => {
    const hasil: Temuan[] = [];
    for (const m of teks.matchAll(pola)) {
      const cocok = peta.get(m[0].toLowerCase().replace(/-/g, ' '));
      if (!cocok) continue;
      // singkatan harus persis kapital: "pbg" atau "Nib" di tengah kalimat bukan istilah
      if (cocok.persis && m[0].replace(/-/g, ' ') !== cocok.persis.replace(/-/g, ' ')) continue;
      hasil.push({ mulai: m.index!, akhir: m.index! + m[0].length, id: cocok.id });
    }
    return hasil;
  };
}
