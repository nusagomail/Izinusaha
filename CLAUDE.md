# urusizin: aturan kerja untuk Claude Code

Situs gratis yang **menyederhanakan** informasi perizinan berusaha per KBLI 2025 agar mudah dipahami pelaku usaha.
Situs ini tidak menggantikan sumber resmi: setiap informasi selalu ditautkan ke sumbernya (OSS, JDIH, dan lainnya).
Dokumen peraturan (PDF) tidak di-hosting di situs; pengguna diarahkan ke sumber resmi untuk mengunduhnya.

## Keputusan pemilik

- Nama situs **urusizin** (rebranding dari izinusaha, permintaan pemilik 2026-12-11), domain `urusizin.id`, repo GitHub
  `nusagomail/urusizin` (diganti nama 2026-12-11; Workers Builds tetap tersambung lewat ID repo). Nama internal tetap: Worker `izinusaha`, D1 `izinusaha-tanya`, kunci `sessionStorage` `izinusaha-obrolan` (mengganti
  Worker memutus Workers Builds; D1 tidak bisa diganti nama). Bila logo atau nama berubah, buat ulang ikon dan gambar share.
- Gratis dulu, tanpa akun dan pembayaran. Struktur data disiapkan agar bisa dikembangkan nanti.
- Tanpa token AI berbayar. AI hanya Cloudflare Workers AI dalam kuota gratis harian (paket Workers Free), dan hanya
  untuk bubble chat; kalau kuota habis atau AI gagal, asisten kembali ke jawaban tanpa AI. Jawaban AI hanya dari data
  situs, tidak mengarang (lihat "Asisten AI" di bawah).
- Situs statis (Astro + Cloudflare), sama seperti repo Coverbanserep, Multitangki, dan Samatva. Satu-satunya bagian
  dinamis adalah `POST /api/tanya` di `worker/index.ts`; halaman lain tetap static assets.
- Alur perizinan:
  - Persyaratan dasar sama untuk semua KBLI: PKKPR/KKPR (ada beberapa jenis) dan penapisan persetujuan lingkungan.
  - Kasus lokasi khusus: kawasan hutan (PPKH), laut (KKPRL).
  - PBG dan SLF selalu diurus terpisah; cukup dicatat, tidak masuk alur. (PP 28/2025 Pasal 12 menyebut keduanya
    persyaratan dasar dan Pasal 106 mewajibkannya hanya bila membangun gedung tempat usaha; halaman rinciannya
    mengutip pasal apa adanya.)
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
| `data/persyaratan-dasar.json` | Rincian persyaratan dasar (KKPR, KKPRL, kawasan hutan, persetujuan lingkungan, PBG/SLF) per butir dengan pasal PP 28/2025 | manusia, dari teks PP |
| `data/badan-usaha.json` | Jenis pelaku usaha dan badan usaha, per butir dengan pasal dan id peraturannya | manusia, dari teks peraturan |
| `data/panduan.json` | Isi panduan bertahap (bentuk usaha, NIB, persyaratan dasar per kondisi), per butir dengan pasal | manusia, dari teks peraturan |
| `data/istilah.json` | Kamus istilah perizinan (KKPR, PKKPR, NIB, PBG, ...): arti singkat per istilah dengan pasalnya | manusia, dari teks peraturan |
| `data/artikel.json` | Artikel penjelasan topik (`/artikel/<slug>/`): paragraf dan daftar, masing-masing dengan pasalnya | manusia, dari teks peraturan |
| `data/sinonim.json` | Istilah sehari-hari → kode KBLI untuk pencarian | manusia |
| `data/kbli-2020-2025.json` | Padanan kode kelompok KBLI 2020 → KBLI 2025 (Tabel Konversi BPS, Lampiran 5 dan 10) | `scripts/olah_konversi.py` |

- Data mentah OSS jangan diedit tangan. Ambil ulang dengan skripnya. Kode dengan data kosong di OSS (misalnya 64110)
  memang kosong di sumbernya.
- Pengambilan dari OSS harus sopan: satu permintaan per kode, dengan jeda.
- Kategori (huruf A, B, dst.) tidak ada di data OSS, jadi diambil dari Peraturan BPS 7/2025
  (`python3 scripts/ambil_kategori.py`, butuh `pdftotext`). Skrip berhenti bila kode di Lampiran BPS tidak sama persis
  dengan data OSS. Perubahannya (Peraturan BPS 6/2026, mengubah uraian) belum bisa diunduh: berkasnya kosong di JDIH BPS.
- Dua judul OSS berbeda dari Lampiran BPS: 46591 (OSS menambah "Pengolahan") dan 84 (tanda baca). Yang tampil judul OSS.
- Padanan KBLI 2020 diambil dari publikasi BPS "Tabel Konversi KBLI 2020—2025" (2026). Situs BPS memblokir akses
  otomatis, jadi teks PDF-nya diunduh manusia lalu diolah `python3 -I scripts/olah_konversi.py <teks.txt>`. Skrip
  berhenti bila Lampiran 5 dan Lampiran 10 tidak sama persis, bila kode 2020 bukan 1.789, atau bila ada kode 2025 yang
  tidak ada di data OSS. Jangan mengedit `data/kbli-2020-2025.json` dengan tangan. Tampil di halaman KBLI (bagian
  "Padanan KBLI 2020"), `/padanan-kbli-2020/`, dan pencarian (mengetik kode lama 5 digit).

## Persyaratan dasar dan badan usaha

- `data/persyaratan-dasar.json` dan `data/badan-usaha.json` ditulis dari teks resmi peraturan (diunduh dari JDIH),
  bukan dari ingatan. Setiap butir wajib punya `pasal`; peraturannya harus ada di `data/peraturan.json`
  (tes `tests/unit/dasar.test.ts`).
- "Hari" di PP 28/2025 berarti hari kerja (Pasal 1 angka 26); tulis "hari kerja" atau "hari kalender" sesuai pasal.
- Jangan menambah syarat, angka, atau jangka waktu yang tidak ada di pasal yang disebut. Bila PP 28/2025 diubah,
  baca ulang pasalnya dan perbarui `dibaca`.
- Panduan `/panduan/<kode>-<judul>/` (`src/pages/panduan/[slug].astro`, `src/lib/panduan.ts`, `src/scripts/panduan.ts`): pengguna
  menjawab kondisi usahanya (ruang lingkup, modal, skala, lokasi, bangunan) lalu hanya butir yang sesuai yang tampil;
  tanpa JavaScript semua tampil. Panduan **tidak memuat langkah teknis aplikasi OSS** (akun, menu, klik): keputusan
  pemilik. Batas skala dari PP 7/2021 Pasal 35 (modal usaha di luar tanah dan bangunan); "usaha besar" tidak punya
  kriteria tersendiri, jadi ditulis "di atas batas usaha menengah".
- SEO panduan: alamat memuat kode dan judul KBLI (`urlPanduan()`); judul halaman memakai istilah sehari-hari dari
  `data/sinonim.json` bila ada ("Izin Usaha Warung Makan, Rumah Makan, dan Restoran (KBLI 56101)"). Teks tautan harus
  menjelaskan tujuannya ("Rincian KKPR darat", "Baca dan unduh PP 28/2025 di ..."), bukan "Rinciannya" atau "di sini".
- Kamus istilah (permintaan pemilik, 2026-12-10): `data/istilah.json` ditulis dari pasal definisi (PP 28/2025 Pasal 1,
  PP 21/2021, PP 22/2021, PP 16/2021, PP 7/2021 Pasal 35), setiap istilah dengan `dasar` (tes `tests/unit/istilah.test.ts`).
  Di isi halaman (`main`), skrip menandai kemunculan pertama setiap istilah per bagian dengan garis bawah titik-titik;
  diketuk, muncul kotak penjelasan (Popover API; di ponsel lembar di bawah layar). Tanpa JavaScript teks tetap biasa; tanpa
  dukungan popover, tautannya membuka `/istilah/#<id>`. Teks di tautan, tombol, judul, dan `[data-tanpa-istilah]` tidak
  ditandai. Singkatan (semua huruf kapital) hanya cocok bila ditulis kapital; `tandai: false` untuk istilah yang terlalu
  umum (KBLI, OSS, risiko) agar hanya ada di `/istilah/`.
- Artikel (permintaan pemilik, 2026-12-10; disebut "Artikel", bukan blog): `data/artikel.json`, ditulis dari teks resmi
  peraturan dengan aturan yang sama, tetapi sebagai bacaan mengalir dalam bahasa sehari-hari (pemilik, 2026-12-11: versi
  pertama yang berupa daftar butir dan judul kaku terasa tidak natural). Judul berupa pertanyaan atau kalimat yang biasa
  diucapkan ("Kapan usaha wajib punya PBG dan SLF?"), sapaan "Anda", paragraf pendek. Blok `paragraf` (opsional `poin`) dan
  `daftar`, masing-masing wajib punya `dasar`; pasal tampil kecil dalam kurung di akhir paragraf. Angka di artikel harus
  sama dengan butir berpasal di `persyaratan-dasar.json`, `panduan.json`, `istilah.json`, atau `badan-usaha.json`: bila datanya berubah, tes
  `tests/unit/artikel.test.ts` gagal sampai artikel disesuaikan. `pengantar` tanpa angka. Ubah `diperbarui` bila isi
  diubah. Jangan menulis langkah teknis OSS atau contoh yang tidak ada di pasal.
- Artikel harus SEO friendly dan bergambar (pemilik, 2026-12-11). Setiap artikel punya: `deskripsi` maksimal 160 karakter,
  `kataKunci` (meta `article:tag` dan JSON-LD `keywords`), `ilustrasi` (adegan SVG di kepala artikel dan di daftar),
  minimal satu blok `bagan` (gambar ringkas berupa langkah `alur` atau cabang `pilihan`, teks HTML dengan `figcaption` dan
  pasal, bukan gambar berisi tulisan), daftar isi, perkiraan waktu baca, og:type `article`, JSON-LD Article dengan gambar,
  dan gambar share sendiri `public/og/artikel/<slug>.png` (buat ulang dengan `node scripts/buat_og_artikel.cjs` setelah
  `npm run build` bila judul atau ilustrasi berubah, lalu simpan di repo). `topik` menautkan artikel dari halaman
  `/alur-perizinan/<slug>/` ("Baca juga"); sitemap memakai `diperbarui` sebagai lastmod.
- Halaman: `/alur-perizinan/<slug>/` (`src/pages/alur-perizinan/[topik].astro`) dan `/badan-usaha/`.

## Situs

Astro 7 statis + Tailwind 4, di-hosting sebagai static assets di Cloudflare Workers (`wrangler.jsonc`).
CSP dihasilkan `integrations/headers.ts`: tanpa atribut `style` inline dan tanpa blok `<style>`.

| Ingin mengubah | File |
|---|---|
| Halaman KBLI `/kbli/<kode>/` | `src/pages/kbli/[kode].astro` |
| Panduan per KBLI dan daftarnya `/panduan/` | `src/pages/panduan/[slug].astro`, `src/pages/panduan/index.astro`, `data/panduan.json` |
| Tabel ringkasan risiko | `src/components/Matriks.astro` |
| Alur persyaratan dasar (semua KBLI) | `src/components/AlurDasar.astro`, `src/pages/alur-perizinan/` |
| Rincian persyaratan dasar dan badan usaha | `data/persyaratan-dasar.json`, `data/badan-usaha.json`, `src/lib/dasar.ts`, `src/pages/badan-usaha.astro` |
| Daftar dan tampilan peraturan | `src/pages/peraturan.astro`, `src/components/PeraturanItem.astro`, `src/lib/peraturan.ts` |
| Tampilan teks persyaratan/kewajiban | `src/components/TeksOss.astro` |
| Pencarian | `src/components/Cari.astro`, `src/scripts/cari.ts`, indeks `src/pages/cari.json.ts` |
| Padanan KBLI 2020 → 2025 | `src/lib/padanan.ts`, `src/pages/padanan-kbli-2020.astro`, bagian `kbli-2020` di `src/pages/kbli/[kode].astro` |
| Menu dan pencarian di header (panel Cari dan Menu di ponsel) | `src/components/Header.astro`, `src/scripts/header.ts` |
| Kartu bagian halaman (kepala berwarna + isi) | `src/components/Bagian.astro` |
| SEO dan GEO: meta, og/twitter, JSON-LD | `src/layouts/Base.astro` (prop `jsonld`), `src/lib/jsonld.ts` |
| robots.txt, llms.txt, llms-full.txt, manifest, sitemap | `src/lib/robots.ts`, `src/lib/llms.ts`, `src/pages/*.ts`, `astro.config.mjs` (lastmod) |
| Kontak saran, kritik, dan koreksi (WhatsApp) | `src/lib/kontak.ts` (nomor WhatsApp hanya di sini), `src/components/Koreksi.astro`, `src/pages/kontak.astro` |
| Asisten Tanya izin usaha `/tanya/` | `src/pages/tanya.astro`, `src/scripts/tanya.ts`, pembaca kalimat `src/lib/tanya.ts`, data `src/pages/tanya/` |
| Bubble chat Tanya izin (semua halaman kecuali `/tanya/`) | `src/components/Obrolan.astro`, `src/scripts/obrolan.ts` (dimuat saat dibuka), data bersama `src/lib/tanya-klien.ts` |
| Asisten AI (`POST /api/tanya`) | `worker/index.ts`, `src/lib/ai-tanya.ts` (pilih KBLI, konteks, prompt, pemeriksa), data `src/pages/tanya/kbli/[kode].json.ts` dan `src/pages/tanya/umum.json.ts`, `wrangler.jsonc` |
| Membaca data untuk halaman | `src/lib/data.ts`; penyaring HTML OSS `src/lib/sanitasi.ts` |
| Warna dan gaya | `src/styles/global.css` (token `--color-*`; warna `risiko-*` hanya untuk data risiko) |
| Mode gelap/terang | token gelap di `[data-theme='dark']` di `global.css`, `src/scripts/tema-awal.ts` (skrip awal), `src/components/TombolTema.astro` |
| Kamus istilah `/istilah/` dan kotak penjelasan saat istilah diketuk | `data/istilah.json`, `src/lib/istilah.ts`, `src/scripts/istilah.ts`, `src/pages/istilah.astro` |
| Artikel `/artikel/` | `data/artikel.json`, `src/lib/artikel.ts`, `src/pages/artikel/`, `src/components/Rujukan.astro`, `src/components/artikel/Bagan.astro`, gambar share `scripts/buat_og_artikel.cjs` |
| Ilustrasi halaman dan ikon kategori/tahap | `src/components/ilustrasi/` (`Ilustrasi.astro` adegan SVG per halaman, `Ikon.astro` kategori A–V dan tahap panduan, `Pin.astro`) |

Tata letak dan SEO:
- Mayoritas pengguna membuka dari ponsel. Header di bawah lebar xl (1280 px) menampilkan tombol Cari dan Menu; semua menu ada di
  panel Menu. Periksa setiap perubahan tampilan di lebar 390 px: tanpa geser horizontal.
- Menu header tidak memuat Tanya izin (keputusan pemilik, 2026-12-10): asisten sudah ada sebagai bubble chat di semua
  halaman. Halaman `/tanya/` tetap ada dan ditautkan dari beranda dan footer.
- Halaman KBLI mendahulukan isi KBLI itu (risiko, cakupan, persyaratan dan kewajiban, penanaman modal, PB UMKU); alur
  umum dan dasar hukum di bawahnya. Setiap bagian halaman memakai kartu `Bagian` agar batasnya jelas.
- Setiap halaman: satu `h1`, judul maksimal 75 karakter (akhiran ` | urusizin` hanya bila total maksimal 65 karakter;
  deskripsi dipotong di 160 karakter; `src/lib/seo-teks.ts`), deskripsi, canonical, og:image (`public/og-default.png`).
  Halaman KBLI, panduan, alur, dan badan usaha mengirim JSON-LD BreadcrumbList; beranda WebSite dan Organization.
- Masukan dan tinjauan ahli lewat WhatsApp (keputusan pemilik, 2026-12-11; sebelumnya email), tanpa formulir: tautan
  `wa.me` dengan pesan awal (topik dan alamat halaman). Nomornya sama dengan Multitangki dan Coverbanserep. Situs tidak
  memakai email; domain urusizin.id tidak menerima email.
  Halaman KBLI, panduan, alur, dan badan usaha diakhiri kotak `Koreksi`.
- Asisten `/tanya/` tanpa AI: kalimat dibaca dengan pola kata (`src/lib/tanya.ts`: modal, skala dari nilai rupiah
  menurut PP 7/2021 Pasal 35, lokasi, bangunan), sisanya dicari dengan `cariRinci()`. Bila hanya cocok sebagian kata,
  asisten tidak menebak dan menawarkan pilihan. Jawaban hanya memakai butir `data/panduan.json` (dengan pasal) dan
  ringkasan OSS; butir yang bergantung pada kondisi yang belum diketahui tidak ditampilkan. Tambahkan kasus ke
  `tests/unit/tanya.test.ts` untuk pola kalimat baru.
- Bubble chat mengirim pertanyaan bebas ke `/api/tanya` dulu; bila gagal, memakai pembaca kalimat dan data yang sama
  dengan `/tanya/`, tanpa AI. Tombol pilihan selalu tanpa AI. Pertanyaan lanjutan yang hanya
  menyebut kondisi ("kalau modalnya 3 miliar?") memperbarui KBLI yang sedang dibahas. Kondisi yang belum diketahui
  ditanyakan satu per satu lewat tombol pilihan. Percakapan disimpan di `sessionStorage` agar tetap ada saat pindah
  halaman.
- Mode gelap/terang (permintaan pemilik, 2026-12-11), polanya sama dengan Coverbanserep dan Multitangki: skrip kecil di
  awal `<head>` memasang `data-theme` dari pilihan tersimpan (`localStorage` `theme`) atau setelan perangkat; tanpa
  JavaScript situs mengikuti setelan perangkat. Pakai token warna, bukan `text-white`/`bg-white`: teks di atas `bg-utama`
  memakai `text-di-utama`, kebalikan `bg-tinta` adalah `text-kertas`. Logo, ilustrasi, dan ikon diberi kelas
  `palet-terang` sehingga tetap memakai palet terang di mode gelap. Tes axe berjalan di kedua mode.
- Gambar: ilustrasi SVG inline buatan sendiri (tanpa berkas gambar, tanpa foto stok), satu gaya: garis tinta, isian lembut,
  dan petak lahan bergaris putus-putus sebagai motif bersama. Warna token `pasir`, `langit`, `air`, `daun`, `atap` hanya
  untuk ilustrasi; warna risiko tidak dipakai sebagai hiasan. Ilustrasi selalu `aria-hidden`.
- Ilustrasi bergerak (permintaan pemilik, 2026-12-10): gambar dan gerak digabung. Kedalaman lewat lapisan belakang
  (gradasi langit, cahaya, bukit, awan), petak lahan bertebal dengan bayangan, bayangan tanah, dan rumput di depan. Gerak
  lewat kelas `g-*` di `global.css` (hanya transform, opacity, `stroke-dashoffset`): pin memantul, dokumen melayang, cap
  centang muncul, jalan tahap terisi, bendera berkibar, ombak, asap, derek berayun. Elemen bergerak tidak boleh punya
  atribut `transform` (bungkus dengan `<g>`). Keadaan dasar selalu gambar utuh, jadi `prefers-reduced-motion` menampilkan
  ilustrasi diam dan lengkap; skrip kecil di `Ilustrasi.astro` menjeda gerak di luar layar (`data-diam`). Ikon tetap diam.
- Bot AI (GPTBot, ClaudeBot, PerplexityBot, dll.) diizinkan di situs produksi; situs pratinjau `Disallow: /`.
- Logo (keputusan pemilik, 2026-12-10): lencana teal berisi dokumen izin dengan cap resmi bergerigi bercentang, warna token
  situs saja (`utama`, `utama-gelap`, `pasir`, `pasir-tua`), tanpa warna risiko. Ditolak pemilik: batang naik (seperti situs
  analitik), penanda lokasi (seperti tanda peta), toko bercentang. Bentuknya ada di `src/components/Logo.astro` dan
  `public/favicon.svg`; ubah keduanya bersamaan.
- Ikon dan gambar share (`public/og-default.png`, `icon-*.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) dibuat dari
  `public/favicon.svg` dengan `node scripts/buat_ikon.cjs` setelah `npm run build`, lalu disimpan di repo.
- `npm run test:dist` membangun versi pratinjau dan produksi lalu memeriksa hasilnya (SEO dasar, JSON-LD valid, tanpa `style` inline).

```bash
npm run data     # olah data mentah OSS -> data/olahan dan data/teks
npm run peraturan  # ambil ulang data peraturan dari JDIH Setneg
npm run dev      # http://localhost:4321
npm test         # tes unit
npm run build    # astro check + tes unit + build
npm run test:dist  # build pratinjau + produksi, lalu periksa hasilnya (SEO, CSP, robots, /tinjauan/)
npx playwright test --trace off  # e2e: axe, CSP, tata letak 390 px, bubble chat tanpa AI
```

Untuk judul, deskripsi, JSON-LD, robots, sitemap, IndexNow, atau pertanyaan "kenapa tidak muncul di Google/AI", ikuti
skill `seo-geo`. Sebelum menyatakan pekerjaan selesai, jalankan skill `cek-situs` (`.claude/skills/cek-situs/`). CI GitHub Actions
(`.github/workflows/ci.yml`) menjalankan semuanya di setiap push; Lighthouse hanya saran.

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
- Semua ringkasan saat ini (2026-12-10) ditinjau oleh Claude (AI), bukan ahli hukum: dicocokkan otomatis dengan teks
  asli (angka dan satuan, kata larangan, batas waktu, singkatan baru, butir daftar), lalu yang ditandai dibaca ulang.
  `ditinjau_oleh` mencatatnya apa adanya. Peninjauan manusia nanti cukup mengganti `ditinjau_oleh`/`ditinjau_tanggal`.
- Ringkasan baru melewati pemeriksaan yang sama sebelum diberi status `ditinjau`.
- Tes `tests/unit/teks.test.ts` menolak ringkasan yang memuat angka yang tidak ada di teks asli, dan teks
  `ditinjau` tanpa `ditinjau_oleh` dan `ditinjau_tanggal`.

## Asisten AI

- Model `@cf/google/gemma-4-26b-a4b-it` (variabel `AI_MODEL`) dengan `chat_template_kwargs.enable_thinking: false`
  (`reasoning_effort: "none"` menghasilkan jawaban kosong). Kuota gratis 10.000 Neurons per hari. Terukur: jawaban
  lengkap sekitar 20 Neurons (ditambah sekitar 10 bila KBLI dicarikan AI), tanya balik sekitar 10, tolak di luar topik
  sekitar 4. Waktu jawab 8–13 detik, sampai 30–40 detik saat worker baru dimuat; bubble menunggu sampai 40 detik. Model seperti Kimi dan GLM-5 butuh paket berbayar: jangan dipakai.
- `putuskan()` memakai KBLI langsung hanya bila seluruh kalimat cocok pasti dengan istilah atau judul KBLI ("laundry",
  "warung makan"), atau untuk pertanyaan lanjutan (menyebut kondisi baru atau tidak menyebut usaha lain). Hasil
  pencarian potongan kata hanya menjadi calon: "jasa service sofa" pernah tertebak 09100 lewat kata "jasa". AI hanya
  menerima konteks dari data situs (`buatKonteks()`), dengan label sumber di setiap butir; badan usaha hanya bila
  ditanyakan. Butir khusus risiko rendah dibuang bila risiko yang dibahas bukan rendah.
- Selain itu (kebanyakan pertanyaan, mis. "cover ban serep", "bantal guling"): AI menafsirkan kegiatannya (`TAFSIR`
  di `src/lib/ai-kbli.ts`), calon KBLI dicari dari judul dan uraian (`calonKbli()`, data `/tanya/uraian.json`) dan
  digabung dengan calon pencarian kata, lalu AI memilih satu dari calon (`PILIH`). Kode di luar calon dibuang. Usaha
  barang yang belum jelas dibuat atau dijual ditanya balik dengan tombol KBLI (`perluTanyaBalik()`); usaha jasa dan
  makan-minum (kafe, bengkel, reparasi) langsung dipilih. Pengguna menulis jenis usaha, bukan KBLI: asisten yang mencarikannya.
- Pertanyaan umum ("apa itu KKPR?", "bedanya PBG dan SLF", "perlu amdal?", "NIB"): `buatKonteks()` menambah semua
  butir panduan topik itu dengan syarat berlakunya (`TOPIK`), dan tidak meminta penanya memilih KBLI. Kode 5 digit di
  pertanyaan dicarikan padanan KBLI 2020 (data `/tanya/padanan.json`) dan judul KBLI 2025-nya.
- `periksaJawaban()` menolak angka yang tidak ada di konteks atau pertanyaan, kata langkah teknis OSS, dan jawaban pendek yang
  menolak atau berkata "tidak tersedia" padahal KBLI sudah ditemukan; `rapikanJawaban()` membuang pembuka "tidak tersedia" bila
  sisanya tetap menjawab dari data; jawaban yang
  ditolak diganti jawaban tanpa AI. Di bawah jawaban AI selalu tampil rincian dari data situs.
- Pembatas `BATAS_TANYA`: 8 pertanyaan per menit per IP. Log Worker hanya mencatat kode KBLI, hasil pemeriksaan, dan Neurons.
- Catatan pertanyaan (keputusan pemilik, untuk perbaikan asisten): setiap pertanyaan bebas di bubble disimpan di D1
  `izinusaha-tanya` (binding `DB`, tabel `pertanyaan`: tanggal, teks, langkah, kode, pilihan, ok, alasan, lanjutan) lewat
  `src/lib/catatan.ts`. Tanpa IP atau pengenal pengunjung; email, telepon, dan NIK disamarkan (`samarkan()`); dihapus setelah
  365 hari. Halaman Tentang (`#asisten`) dan bubble memberitahukannya: ubah keduanya bila aturan ini berubah.
  Membaca: dasbor Cloudflare > D1 > izinusaha-tanya > Console, misalnya
  `SELECT tanggal, teks, kode, ok, alasan FROM pertanyaan ORDER BY id DESC LIMIT 100`. Pertanyaan yang keliru dijadikan
  kasus tes dan contoh di `scripts/uji_tanya_live.sh`.
- Mematikan AI: ubah `AI_AKTIF` di `wrangler.jsonc` menjadi `"0"` (endpoint menjawab 503, bubble langsung tanpa AI).
- Tambahkan kasus ke `tests/unit/ai-tanya.test.ts` untuk pola pertanyaan baru. Setelah deploy, uji situs yang tayang
  dengan `scripts/uji_tanya_live.sh` (tanpa argumen: 12 contoh; atau tulis pertanyaannya sebagai argumen). Kalimat
  keliru dari pemilik dijadikan kasus tes dan contoh di skrip itu.
- `npm run dev` tidak menjalankan `/api/tanya`; di lokal bubble memakai jawaban tanpa AI. Workers AI tidak punya
  simulasi lokal, jadi perilaku AI diuji di URL pratinjau branch (`*.workers.dev`) atau di `urusizin.id` setelah merge
  ke `main`.

## Permintaan pemilik yang belum dikerjakan (2026-12-10)

Kerjakan dari sini bila sesi baru. Hapus butir dari daftar ini setelah selesai, lalu catat keputusannya di bagian yang sesuai.

Perlu pemilik (tidak bisa dikerjakan Claude sendiri):

1. **Catatan pertanyaan pengguna** dibaca berkala (D1 `izinusaha-tanya`, lihat "Asisten AI"). Pemilik cukup meminta
   "cek pertanyaan pengguna": kelompokkan pertanyaan yang tidak menemukan KBLI atau jawabannya ditolak, perbaiki, dan
   jadikan kasus tes.

Kekurangan data:

2. **Permen sektor** baru untuk perdagangan, ESDM, dan KKP. Pertanian, perindustrian, PU, pariwisata, LHK, dan lainnya
   belum karena JDIH-nya tidak bisa diakses otomatis (lihat "Peraturan"). Pemilik bisa mengunduh dan mengirim tautan
   atau teksnya; jangan menambah Permen tanpa verifikasi di sumbernya.
3. **UU sektor** belum ada untuk Kepolisian, BIG, koperasi, dan sebagian KBLI sektor BKPM (alasannya di "Peraturan").
4. **Aturan turunan persyaratan dasar** belum dirinci: PP 22/2021 (persetujuan lingkungan) dan PP 16/2021 (PBG/SLF).
   Isi sekarang hanya dari PP 28/2025. Tulis dari teks resmi, setiap butir dengan pasal.
5. **Peraturan BPS 6/2026** (perubahan uraian KBLI 2025) belum masuk: berkasnya kosong di JDIH BPS.
6. **63 teks OSS** di `data/teks/` tetap berstatus `asli` karena terpotong, judul bagian, atau templat kosong di OSS.

Asisten:

7. **Pertanyaan yang belum tercatat** di D1: yang diketik di `/tanya/` dan yang dijawab tanpa AI saat AI gagal atau kuota
   habis (keduanya dijawab di peramban tanpa lewat worker). Bila ditambah, aturan privasinya sama dan halaman Tentang
   tetap sesuai.
8. **Sinonim pencarian** (`data/sinonim.json`) ditambah dari pertanyaan pengguna yang sungguhan, mengikuti aturan
   "Sinonim pencarian".

Teknis:

9. **Halaman berat**: KBLI 61101 dan beberapa KBLI pertambangan sekitar 1,2 MB, `/padanan-kbli-2020/` sekitar 1,1 MB
    (sebelum kompresi). Ringankan, mis. teks asli OSS dimuat saat dibuka atau daftar padanan dipecah per awalan kode.
10. **Statistik pengunjung**: Cloudflare Web Analytics (gratis, tanpa cookie). `integrations/headers.ts` sudah punya opsi `analytics` untuk CSP; aktifkan di
    dasbor Cloudflare dan pasang skripnya.
11. **`npm audit`**: 4 kerentanan tingkat sedang di dependensi, periksa dan perbarui bila aman.
12. **Versi bahasa Inggris** belum ada (situs hanya bahasa Indonesia). Ditunda pemilik (2026-12-11). Bila dibuat, ikuti
    pola dwibahasa repo Samatva; asisten Tanya izin tetap berbahasa Indonesia (keputusan pemilik).

## Deploy dan infrastruktur

- Cloudflare, domain, variabel build, deploy, rollback, dan pemantauan ada di `docs/infrastruktur.md` (strukturnya sama
  di semua repo situs pemilik).
- Workers Builds: setiap push ke `main` menjalankan `npm run build` lalu `npx wrangler deploy` (Worker `izinusaha`:
  `worker/index.ts` + static assets `dist/`, binding `AI`, `BATAS_TANYA`, dan `DB`; worker hanya jalan lebih dulu untuk
  `/api/*`). Branch lain mendapat pratinjau (`npx wrangler preview`).
- Domain produksi `urusizin.id` didefinisikan di `wrangler.jsonc` (`routes`, Custom Domain); `workers_dev` mati agar tidak
  ada konten ganda. Variabel build `SITE_URL` wajib diisi (build gagal tanpa itu): produksi `https://urusizin.id`,
  pratinjau `https://izinusaha.nusagomail.workers.dev` (tidak diindeks, ada `/tinjauan/`).
- Bila domain atau Worker berubah, perbarui `wrangler.jsonc`, `SITE_URL` di `.github/workflows/ci.yml`, dan
  `docs/infrastruktur.md` bersamaan (dijaga `tests/unit/infrastruktur.test.ts`).

## Git

Branch utama `main`. Commit kecil dengan pesan berbahasa Indonesia yang menjelaskan perubahan untuk pemilik. Jangan membuat dokumen
rencana atau catatan sesi baru di repo; keputusan baru dicatat di file ini.
