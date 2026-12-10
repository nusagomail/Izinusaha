# izinusaha: aturan kerja untuk Claude Code

Situs gratis yang **menyederhanakan** informasi perizinan berusaha per KBLI 2025 agar mudah dipahami pelaku usaha.
Situs ini tidak menggantikan sumber resmi: setiap informasi selalu ditautkan ke sumbernya (OSS, JDIH, dan lainnya).
Dokumen peraturan (PDF) tidak di-hosting di situs; pengguna diarahkan ke sumber resmi untuk mengunduhnya.

## Keputusan pemilik

- Gratis dulu, tanpa akun dan pembayaran. Struktur data disiapkan agar bisa dikembangkan nanti.
- Tanpa token AI berbayar. Asisten perizinan nanti disusun dari data terstruktur (pencarian dan template), bukan
  dari LLM yang mengarang jawaban.
- Situs statis (Astro + Cloudflare), sama seperti repo Coverbanserep, Multitangki, dan Samatva.
- Alur perizinan:
  - Persyaratan dasar sama untuk semua KBLI: PKKPR/KKPR (ada beberapa jenis) dan penapisan persetujuan lingkungan.
  - Kasus lokasi khusus: kawasan hutan (PPKH), laut (KKPRL).
  - PBG dan SLF selalu diurus terpisah; cukup dicatat, tidak masuk alur.
  - Pemenuhan persyaratan berbeda per KBLI. Bagian ini yang paling banyak ditanyakan pelaku usaha.
- Halaman KBLI memakai URL pendek `/kbli/<kode>/`. Semua ruang lingkup dan skala ditampilkan sekaligus, dengan
  tabel ringkasan di atasnya.
- Yang diringkas lebih dulu adalah persyaratan (dan kewajiban). Uraian KBLI tampil apa adanya.

## Data

| File | Isi | Dibuat oleh |
|---|---|---|
| `data/kbli-2025.json`, `.csv` | Daftar lengkap KBLI 2025 (2–5 digit) dari OSS | `scripts/ambil_kbli.py` |
| `data/kbli-kategori.json` | Kategori A–V dan golongan pokoknya, dari Peraturan BPS 7/2025 (JDIH BPS) | `scripts/ambil_kategori.py` |
| `data/persyaratan/<kode>.json` | Data mentah OSS per kelompok (5 digit) | `scripts/ambil_persyaratan.py` |
| `data/pb-umku/<id>.json` | Data mentah PB UMKU, dipakai bersama oleh banyak KBLI | `scripts/ambil_persyaratan.py` |
| `data/olahan/kbli.json` | Model data situs (ruang lingkup → skala → risiko → persyaratan/kewajiban) | `scripts/olah_data.py` |
| `data/teks/<jenis>/<id>.md` | Pustaka teks unik: teks asli OSS + ringkasan | `scripts/olah_data.py` + manusia |
| `data/peraturan-daftar.json` | Daftar kurasi peraturan (UU, PP, Perpres) dan kaitannya: dasar, alur, sektor | manusia |
| `data/peraturan.json` | Data resmi peraturan dari JDIH Setneg: judul, tanggal, tautan, relasi dicabut/diubah | `scripts/ambil_peraturan.py` |

- Data mentah OSS jangan diedit tangan. Ambil ulang dengan skripnya. Kode dengan data kosong di OSS (misalnya 64110)
  memang kosong di sumbernya.
- Pengambilan dari OSS harus sopan: satu permintaan per kode, dengan jeda.
- Kategori (huruf A, B, dst.) tidak ada di data OSS, jadi diambil dari Peraturan BPS 7/2025 (`npm`-less:
  `python3 scripts/ambil_kategori.py`, butuh `pdftotext`). Skrip berhenti bila kode di Lampiran BPS tidak sama persis
  dengan data OSS. Perubahannya (Peraturan BPS 6/2026, mengubah uraian) belum bisa diunduh: berkasnya kosong di JDIH BPS.
- Dua judul OSS berbeda dari Lampiran BPS: 46591 (OSS menambah "Pengolahan") dan 84 (tanda baca). Yang tampil judul OSS.

## Situs

Astro 7 statis + Tailwind 4, di-hosting sebagai static assets di Cloudflare Workers (`wrangler.jsonc`).
CSP dihasilkan `integrations/headers.ts`: tanpa atribut `style` inline dan tanpa blok `<style>`.

| Ingin mengubah | File |
|---|---|
| Halaman KBLI `/kbli/<kode>/` | `src/pages/kbli/[kode].astro` |
| Tabel ringkasan risiko | `src/components/Matriks.astro` |
| Alur persyaratan dasar (semua KBLI) | `src/components/AlurDasar.astro` |
| Daftar dan tampilan peraturan | `src/pages/peraturan.astro`, `src/components/PeraturanItem.astro`, `src/lib/peraturan.ts` |
| Tampilan teks persyaratan/kewajiban | `src/components/TeksOss.astro` |
| Pencarian | `src/components/Cari.astro`, `src/scripts/cari.ts`, indeks `src/pages/cari.json.ts` |
| Membaca data untuk halaman | `src/lib/data.ts`; penyaring HTML OSS `src/lib/sanitasi.ts` |
| Warna dan gaya | `src/styles/global.css` (token `--color-*`; warna `risiko-*` hanya untuk data risiko) |

```bash
npm run data     # olah data mentah OSS -> data/olahan dan data/teks
npm run peraturan  # ambil ulang data peraturan dari JDIH Setneg
npm run dev      # http://localhost:4321
npm test         # tes unit
npm run build    # astro check + tes unit + build
```

- HTML dari OSS selalu lewat `saringHtml()` sebelum ditampilkan.
- Teks templat OSS yang nilainya kosong (mis. `{luas_minimum}`) tidak ditampilkan apa adanya.

## Peraturan

- Rujukan peraturan di OSS (`ReferensiPeraturans`) kosong, jadi daftar peraturan disusun sendiri di
  `data/peraturan-daftar.json`. Data resminya diambil dari JDIH Setneg (`npm run peraturan`), bukan diketik tangan.
- Tautan selalu ke halaman detail JDIH Setneg (`/detailperaturan?jns=&no=&thn=`); PDF tidak di-hosting.
  JDIH BPK memblokir akses otomatis, jadi tidak dipakai sebagai sumber data.
- Status ditampilkan dari relasi yang tercatat di JDIH (dicabut oleh, diubah oleh). Kolom `status_hukum` JDIH
  ("sebagian", dst.) tidak ditafsirkan.
- `catatan` hanya menyebut kaitan yang pasti (judul, relasi); jangan merangkum isi pasal tanpa membaca peraturannya.
- Peraturan yang disebut teks OSS dikenali otomatis (`src/lib/peraturan.ts`, `disebut()`); bila sudah dicabut
  (mis. PP 5/2021 oleh PP 28/2025) halaman KBLI menandainya.
- Peraturan menteri (`jns: PERMEN`) diambil dari halaman detail JDIH kementeriannya (`url` di daftar): judul harus
  memuat nomor dan tahun yang sama, status dibaca apa adanya ("Berlaku"/"Tidak Berlaku"). Sumber yang bisa diakses
  otomatis: JDIH Kemendag, ESDM, KKP. JDIH Nasional, peraturan.go.id, Pertanian (403), Perindustrian, PU, Pariwisata,
  dan LHK tidak bisa diakses dari server pengambil; jangan menambah Permen dari sana tanpa verifikasi di sumbernya.
- Relasi dicabut untuk Permen (`dicabutOleh`) hanya diisi bila tercantum di halaman JDIH sumber. Relasi yang janggal
  (mis. Permen ESDM 7/2026 tercatat "mencabut PP 5/2021") tidak dimuat.
- Field opsional `kbli` di daftar membatasi peraturan sektor ke KBLI tertentu (mis. UU Perbankan hanya untuk bank,
  UU Perasuransian hanya untuk asuransi). Pemetaan harus didukung judul/uraian KBLI; yang tidak pasti tidak dipetakan.
- Sektor OJK memakai UU OJK dan UU P2SK untuk semua KBLI-nya; Pariwisata memakai UU Kepariwisataan dan perubahannya.
- UU Perkoperasian 25/1992 tidak dimuat: JDIH mencatatnya "dicabut oleh UU 17/2012", padahal UU 17/2012 dibatalkan MK,
  sehingga situs akan salah menandainya sudah dicabut. Sektor Kepolisian dan BIG, serta sebagian KBLI sektor BKPM,
  belum punya UU sektor karena kaitannya tidak pasti dari uraian KBLI.

## Sinonim pencarian

- `data/sinonim.json` memetakan istilah sehari-hari (laundry, kos, barbershop, ...) ke kode KBLI kelompok.
- Setiap pemetaan harus didukung judul atau uraian KBLI-nya. Istilah yang padanannya belum pasti tidak dipetakan
  (misalnya "toko online", "event organizer", "konter pulsa").
- Satu istilah hanya boleh muncul di satu baris. Tes `tests/unit/cari.test.ts` memeriksa kode dan urutan hasil;
  tambahkan kasus tes untuk istilah baru yang penting.
- Penilaian hasil ada di `src/lib/cari-skor.ts` (dipakai peramban dan tes); kata pengisi seperti "mau buka usaha"
  dibuang sebelum mencari.

## Pustaka teks dan penyederhanaan

- Teks OSS yang sama dipakai banyak KBLI, jadi penyederhanaan dikerjakan sekali per file di `data/teks/`.
- Di situs disebut **ringkasan** (bukan "versi sederhana"); nama field dan penanda internal tetap `sederhana`.
- Tulis ringkasan di bawah penanda `SEDERHANA`. Jangan mengubah blok `ASLI`.
- `status`: `asli` (belum diringkas) → `draf` → `ditinjau`. Situs hanya menampilkan ringkasan bila
  statusnya `ditinjau`. Selain itu yang tampil teks asli OSS dengan label "belum diringkas".
- Ringkasan tidak boleh menambah syarat, angka, atau klaim yang tidak ada di teks asli.
- `scripts/olah_data.py` aman dijalankan berulang: status, ringkasan, dan data tinjauan tidak ditimpa.
- Teks asli OSS selalu tetap tampil di bawah ringkasan (bisa dibuka), dengan catatan bahwa teks asli yang berlaku.
- Draf hanya tampil di situs pratinjau (localhost, `*.workers.dev`), dengan label "Draf". Halaman `/tinjauan/` di
  pratinjau menjajarkan setiap draf dengan teks aslinya; halaman ini tidak dibuat di situs produksi.
- Tes `tests/unit/teks.test.ts` menolak ringkasan yang memuat angka yang tidak ada di teks asli, dan teks
  `ditinjau` tanpa `ditinjau_oleh` dan `ditinjau_tanggal`.

## Git

Commit kecil dengan pesan berbahasa Indonesia yang menjelaskan perubahan untuk pemilik. Jangan membuat dokumen
rencana atau catatan sesi baru di repo; keputusan baru dicatat di file ini.
