// Catatan pertanyaan bubble chat untuk perbaikan asisten (D1 izinusaha-tanya, tabel pertanyaan).
// Tanpa alamat IP dan tanpa pengenal pengunjung. Data pribadi yang mudah dikenali disamarkan sebelum disimpan.

/** Samarkan email, nomor telepon (08…, +62…), dan deretan 16 digit (NIK, nomor kartu). Nominal rupiah dan kode KBLI tetap. */
export function samarkan(teks: string): string {
  return teks
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/(?<![\w.])(?:\+62[\s.-]?|62|0)8[\d\s.-]{7,14}\d/g, '[telepon]')
    .replace(/(?<!\d)\d{16}(?!\d)/g, '[nomor]');
}

export interface Catatan {
  teks: string;
  langkah: string;
  kode: string | null;
  pilihan: string[];
  ok: boolean;
  alasan?: string;
  lanjutan: boolean;
}

/** Lama penyimpanan: catatan yang lebih tua dari ini dihapus. */
export const SIMPAN_HARI = 365;

interface D1 {
  prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown> } };
}

export async function simpanCatatan(db: D1 | undefined, c: Catatan, sekarang = new Date()): Promise<void> {
  if (!db) return;
  const tanggal = sekarang.toISOString().slice(0, 10);
  await db
    .prepare('INSERT INTO pertanyaan (tanggal, teks, langkah, kode, pilihan, ok, alasan, lanjutan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(tanggal, samarkan(c.teks).slice(0, 500), c.langkah, c.kode, c.pilihan.join(' ') || null, c.ok ? 1 : 0, c.alasan ?? null, c.lanjutan ? 1 : 0)
    .run();
  // sesekali hapus catatan lama
  if (Math.random() < 0.02) {
    const batas = new Date(sekarang.getTime() - SIMPAN_HARI * 864e5).toISOString().slice(0, 10);
    await db.prepare('DELETE FROM pertanyaan WHERE tanggal < ?').bind(batas).run();
  }
}
