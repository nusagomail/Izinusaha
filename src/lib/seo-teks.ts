/**
 * Teks SEO yang tampil di hasil pencarian. Google memotong judul di sekitar 60–65 karakter dan deskripsi di sekitar
 * 160 karakter, jadi situs merapikannya sendiri: judul panjang tidak diberi akhiran " | urusizin", dan deskripsi
 * panjang dipotong di batas kata dengan elipsis. Judul yang tetap lebih dari 75 karakter juga dipotong; halaman KBLI
 * dan panduan memotong judul KBLI-nya sendiri agar kodenya tetap terbaca.
 */
export const batasJudul = 65;
export const batasDeskripsi = 160;

export const judulSitus = (title: string, beranda = false): string => {
  if (beranda) return title;
  const lengkap = `${title} | urusizin`;
  return lengkap.length <= batasJudul ? lengkap : potongKata(title, batasJudulMaks);
};

/** Batas judul halaman tanpa akhiran (aturan situs: judul maksimal 75 karakter). */
export const batasJudulMaks = 75;

/** Memotong teks di batas kata agar maksimal `batas` karakter, dengan elipsis bila dipotong. */
export const potongKata = (teks: string, batas: number): string => {
  const t = teks.replace(/\s+/g, ' ').trim();
  if (t.length <= batas) return t;
  const potong = t.slice(0, batas - 1);
  const spasi = potong.lastIndexOf(' ');
  let hasil = spasi > batas / 2 ? potong.slice(0, spasi) : potong;
  // Jangan berhenti di dalam kurung yang belum ditutup, mis. "Aromatik/Penyegar (Minyak…".
  const buka = hasil.lastIndexOf('(');
  if (buka > hasil.lastIndexOf(')') && buka > batas / 2) hasil = hasil.slice(0, buka);
  return `${hasil.replace(/[\s,;:.(–-]+$/, '')}…`;
};

export const potongDeskripsi = (teks: string, batas = batasDeskripsi): string => potongKata(teks, batas);
