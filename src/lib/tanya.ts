// Asisten "Tanya izin usaha": membaca pertanyaan bebas menjadi jawaban panduan (modal, skala, lokasi, bangunan)
// dan kata kunci jenis usaha. Tanpa AI: hanya pencocokan kata. Dipakai di peramban (src/scripts/tanya.ts) dan di tes.
import { normal } from './cari-skor';

export interface Bacaan {
  /** Sisa kalimat untuk mencari KBLI, mis. "restoran" */
  kueri: string;
  modal?: 'pma' | 'pmdn';
  skala?: 'mikro' | 'kecil' | 'menengah' | 'besar';
  /** Nilai modal yang terbaca, dalam rupiah */
  rupiah?: number;
  lokasi?: 'biasa' | 'bersama' | 'kawasan' | 'laut' | 'hutan';
  bangun?: 'baru' | 'ada' | 'sewa';
}

const SATUAN: Record<string, number> = {
  rb: 1e3, ribu: 1e3, k: 1e3,
  jt: 1e6, juta: 1e6,
  m: 1e9, miliar: 1e9, milyar: 1e9, mlyr: 1e9, b: 1e9,
  t: 1e12, triliun: 1e12, trilyun: 1e12,
};

// Urutan penting: pola yang lebih panjang dicoba lebih dulu.
const LOKASI: [RegExp, Bacaan['lokasi']][] = [
  [/\b(kawasan industri|kawasan ekonomi khusus|kek)\b/, 'kawasan'],
  [/\b(kawasan hutan|hutan)\b/, 'hutan'],
  [/\b(laut|lepas pantai|perairan)\b/, 'laut'],
  [/\b(mal|mall|plaza|pertokoan|pusat perbelanjaan|perkantoran|gedung perkantoran|pasar|rest area|foodcourt|food court)\b/, 'bersama'],
  [/\b(ruko|rumah|lahan sendiri|tanah sendiri|pinggir jalan)\b/, 'biasa'],
];
const BANGUN: [RegExp, Bacaan['bangun']][] = [
  [/\b(sewa|menyewa|nyewa|kontrak|kontrakan)\b/, 'sewa'],
  [/\b(ruko|rumah|gedung|bangunan|toko) (sendiri|milik sendiri)\b/, 'ada'],
  [/\b(membangun gedung baru|bangun gedung baru|membangun gedung|bangun gedung|membangun|bangun baru|gedung baru|bangunan baru)\b/, 'baru'],
  [/\b(milik sendiri|gedung sendiri|rumah sendiri|bangunan sendiri|punya gedung)\b/, 'ada'],
];
const MODAL: [RegExp, Bacaan['modal']][] = [
  [/\b(pma|modal asing|investor asing|asing|wna|warga negara asing)\b/, 'pma'],
  [/\b(pmdn|modal dalam negeri|lokal|wni)\b/, 'pmdn'],
];
/** Kata yang menjelaskan kondisi, bukan jenis usaha: dibuang dari kueri pencarian KBLI. */
const KONDISI = /\b(modal|modalnya|sebesar|sekitar|kurang|lebih|dari|sampai|hingga|dengan|pakai|memakai|lokasi|lokasinya|tempat|tempatnya|rp|rupiah|di|ke|dan|atau|yang|nya|saja|ada|sudah|belum|baru|nanti|rencana|rencananya|kira|juga|sendiri|milik|punya|mau|ingin)\b/g;

/** Batas skala menurut PP 7/2021 Pasal 35 ayat (3): modal usaha di luar tanah dan bangunan. */
export function skalaDariRupiah(n: number): Bacaan['skala'] {
  if (n <= 1e9) return 'mikro';
  if (n <= 5e9) return 'kecil';
  if (n <= 10e9) return 'menengah';
  return 'besar';
}

/** Nilai rupiah dari teks seperti "500 juta", "Rp1,5 M", "2 miliar", "Rp 750.000.000". */
export function bacaRupiah(teks: string): { nilai: number; cocok: string } | undefined {
  const t = teks.toLowerCase();
  const m = /(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta|m|miliar|milyar|mlyr|b|t|triliun|trilyun)?\b/.exec(t);
  if (!m || (!m[2] && !/rp/.test(m[0]) && !/\d\.\d{3}/.test(m[1]))) return undefined;
  const angka = /^\d{1,3}(\.\d{3})+$/.test(m[1]) ? Number(m[1].replace(/\./g, '')) : Number(m[1].replace(',', '.'));
  const nilai = angka * (m[2] ? SATUAN[m[2]] : 1);
  return Number.isFinite(nilai) && nilai > 0 ? { nilai, cocok: m[0] } : undefined;
}

export function baca(pertanyaan: string): Bacaan {
  let t = ` ${pertanyaan.toLowerCase().replace(/\s+/g, ' ')} `;
  const hasil: Bacaan = { kueri: '' };
  const rp = bacaRupiah(t);
  if (rp) {
    hasil.rupiah = rp.nilai;
    hasil.skala = skalaDariRupiah(rp.nilai);
    t = t.replace(rp.cocok, ' ');
  }
  // Semua kondisi dibaca dari kalimat yang sama, baru kemudian kata-katanya dibuang dari kueri.
  const asal = normal(t);
  const buang: RegExp[] = [];
  const ambil = <K extends 'lokasi' | 'bangun' | 'modal'>(daftar: [RegExp, Bacaan[K]][], kunci: K) => {
    const temu = daftar.find(([re]) => re.test(asal));
    if (temu) {
      hasil[kunci] = temu[1] as Bacaan[K];
      buang.push(new RegExp(temu[0].source, 'g'));
    }
  };
  ambil(BANGUN, 'bangun');
  ambil(LOKASI, 'lokasi');
  ambil(MODAL, 'modal');
  t = buang.reduce((x, re) => x.replace(re, ' '), asal);
  hasil.kueri = normal(t).replace(KONDISI, ' ').replace(/\s+/g, ' ').trim();
  return hasil;
}
