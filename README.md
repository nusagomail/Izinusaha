# urusizin

Situs gratis yang meringkas informasi perizinan berusaha per KBLI 2025 agar mudah dipahami pelaku usaha.
Setiap informasi ditautkan ke sumber resminya (OSS, JDIH); dokumen peraturan tidak di-hosting di sini.

Aturan kerja, keputusan pemilik, dan batasan isi ada di [CLAUDE.md](CLAUDE.md). Baca itu sebelum mengubah data atau teks.

## Kebutuhan

- Node.js 22 atau lebih baru (npm)
- Python 3 (skrip data hanya memakai pustaka bawaan)
- `pdftotext` (paket `poppler-utils`), hanya untuk `scripts/ambil_kategori.py` dan teks PDF Tabel Konversi untuk `scripts/olah_konversi.py`

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:4321 (mode pratinjau: draf dan /tinjauan/ ikut tampil)
npm test           # tes unit
npm run build      # astro check + tes unit + build ke dist/
npm run test:dist  # build pratinjau + produksi, lalu periksa hasilnya
npx playwright test --trace off   # e2e: axe, CSP, tata letak 390 px, bubble chat
```

## Alur data

```
OSS ──ambil_kbli.py──────────▶ data/kbli-2025.json/.csv
OSS ──ambil_persyaratan.py───▶ data/persyaratan/<kode>.json, data/pb-umku/<id>.json   (mentah, jangan diedit)
JDIH BPS ──ambil_kategori.py─▶ data/kbli-kategori.json
Tabel Konversi BPS (teks PDF, diunduh manual) ──olah_konversi.py─▶ data/kbli-2020-2025.json
                 olah_data.py ▶ data/olahan/kbli.json + data/teks/<jenis>/<id>.md (teks asli + ringkasan)
JDIH Setneg/kementerian ──ambil_peraturan.py (dari data/peraturan-daftar.json) ──▶ data/peraturan.json
Ditulis dari teks peraturan:  data/persyaratan-dasar.json, data/badan-usaha.json, data/sinonim.json
```

`npm run data` menjalankan `olah_data.py` (aman diulang: ringkasan dan status tinjauan tidak ditimpa).
`npm run peraturan` mengambil ulang data peraturan. Pengambilan dari OSS dan JDIH dilakukan pelan, satu permintaan
per kode dengan jeda.

## Struktur

| Folder | Isi |
|---|---|
| `src/pages/` | Halaman: beranda, `kbli/[kode]`, `alur-perizinan/`, `badan-usaha`, `peraturan`, `tentang`, indeks pencarian |
| `src/components/` | Komponen tampilan (matriks risiko, teks OSS + ringkasan, alur, peraturan) |
| `src/lib/` | Pembaca data, penyaring HTML OSS, pencarian, peraturan, persyaratan dasar |
| `scripts/` | Pengambil dan pengolah data (Python) |
| `tests/unit/` | Tes data dan logika (vitest); ikut dijalankan saat build |
| `tests/dist/` | Tes hasil build (SEO, robots, pratinjau vs produksi) |
| `tests/e2e/` | Playwright + axe; `wrangler.e2e.jsonc` menyajikan aset tanpa Workers AI |
| `integrations/headers.ts` | Header keamanan (CSP) untuk Cloudflare |

## Infrastruktur dan deploy

Situs berjalan di Cloudflare Workers (static assets) dengan domain `https://urusizin.id`. Merge ke `main` otomatis
di-build dan di-deploy oleh Workers Builds; branch lain mendapat URL pratinjau `*.workers.dev` yang tidak diindeks.
Variabel build, domain dan DNS, rollback, dan pemantauan: [docs/infrastruktur.md](docs/infrastruktur.md).

## Dokumentasi

| Dokumen | Untuk | Isi |
|---|---|---|
| `README.md` | Developer | Menjalankan, menguji, struktur |
| `docs/infrastruktur.md` | Engineer | Cloudflare, domain, variabel build, deploy, rollback, pemantauan |
| `CLAUDE.md` | Claude Code | Aturan kerja, larangan, peta kode |
| `.claude/skills/` | Claude Code | `cek-situs` |

## Worker dan asisten AI

Worker `worker/index.ts` hanya melayani `POST /api/tanya` (asisten AI bubble chat, Cloudflare Workers AI dalam
kuota gratis); semua alamat lain dilayani static assets. `npm run dev` tidak menjalankan endpoint itu, jadi bubble
chat di lokal memakai jawaban tanpa AI. Untuk mencoba AI di lokal: `npm run build && npx wrangler dev --remote`
(butuh login Cloudflare). Untuk menguji AI di situs yang sudah tayang: `scripts/uji_tanya_live.sh`. Pertanyaan bubble chat tersimpan (tanpa IP, data pribadi disamarkan) di D1 `izinusaha-tanya`, tabel `pertanyaan`; baca lewat dasbor Cloudflare > D1 > Console.

Alur asisten AI: kalimat penanya → KBLI langsung bila cocok pasti dengan istilah sehari-hari, selain itu AI
menafsirkan jenis usahanya → calon KBLI dari judul dan uraian resmi → AI memilih satu calon atau bertanya balik
(membuat atau menjual?) → AI menjawab hanya dari data KBLI itu → jawaban diperiksa (angka harus ada di data). Bila
salah satu langkah gagal, bubble memakai jawaban tanpa AI.
