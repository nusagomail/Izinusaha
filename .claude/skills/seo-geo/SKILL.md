---
name: seo-geo
description: Gunakan saat menambah halaman, mengubah judul, deskripsi, JSON-LD, robots, sitemap, atau llms.txt, dan saat pemilik meminta "cek SEO", "cek AI", atau bertanya kenapa situs tidak muncul di Google, ChatGPT, Gemini, Perplexity, Copilot, atau Claude. Menjaga SEO klasik dan keterbacaan oleh mesin AI dengan praktik yang terbukti, tanpa trik GEO.
---

# SEO dan GEO (mesin pencari dan jawaban AI)

Pedoman ini diringkas dari riset 12 Desember 2026 (dokumen resmi Google, Bing, OpenAI, Anthropic, Perplexity,
Cloudflare, dan studi sitasi AI). Bila ada yang bertentangan dengan tes atau `CLAUDE.md`, tes dan `CLAUDE.md` yang benar.

## Prinsip

1. **Google dulu.** AI Overviews dan AI Mode hanya memakai halaman yang terindeks dan boleh dicuplik. Gemini memakai
   indeks Google, Copilot memakai Bing, ChatGPT memakai OAI-SearchBot (dekat dengan hasil Bing), Perplexity memakai
   PerplexityBot, Claude memakai Claude-SearchBot dan indeks pencarian mitra. Halaman yang rapi untuk Google dan Bing
   sudah memenuhi syarat untuk semuanya.
2. **Tidak ada markup, berkas, atau gaya tulisan khusus AI.** Google menyatakan llms.txt "tidak merugikan dan tidak
   membantu"; JSON-LD tidak terbukti menambah sitasi AI; memecah teks menjadi potongan kecil "untuk AI" disebut mitos
   oleh Google. llms.txt tetap dipertahankan (murah), tetapi jangan menambah llms-full.txt atau kembaran Markdown.
3. **Yang dikutip AI adalah fakta konkret yang benar dan bertanggal**: angka, harga, pasal, ukuran, langkah, alamat.
   Fakta hanya dari sumber kebenaran repo ini (lihat `CLAUDE.md`). Jangan mengarang statistik, kutipan, atau testimoni
   demi "GEO": klaim +40% dari makalah GEO tidak bertahan di uji ulang dengan pencarian sungguhan.
4. **Isi harus terbaca tanpa JavaScript.** GPTBot, OAI-SearchBot, ClaudeBot, dan PerplexityBot tidak menjalankan JS.
   Teks di popover, saringan, atau chat tidak terbaca mereka; fakta penting harus juga ada sebagai teks halaman.
5. **Sinyal terkuat ada di luar situs**: sebutan merek di situs lain, YouTube, Google Business Profile, ulasan asli.
   Itu pekerjaan pemilik; ingatkan bila relevan, jangan dibuat di kode.

## Saat menambah atau mengubah halaman

- Satu `h1`; judul unik di seluruh situs dan sesuai bahasa halaman (judul `/en/` berbahasa Inggris); nama merek
  paling banyak sekali. Aturan panjang judul repo ini berlaku (`src/lib/judul.ts` atau `src/lib/seo-teks.ts`); itu
  kebiasaan tampilan, bukan aturan Google. Google menulis ulang judul yang berulang, tidak cocok dengan isi, atau
  berbahasa lain.
- Deskripsi meta menjawab "apa yang didapat pembaca di halaman ini", unik per halaman.
- Kata kunci utama (`src/data/kata-kunci.ts`) di `<title>`, `h1`, deskripsi, dan paragraf pembuka, bila repo punya.
- ID dan EN bersamaan; hreflang `id`, `en`, `x-default` timbal balik; kanonik ke dirinya sendiri.
- Tanggal "diperbarui" atau "dicek" yang terlihat sama dengan `dateModified` JSON-LD dan `lastmod` sitemap. Ubah
  tanggal hanya bila isinya benar-benar berubah; jangan memakai tanggal build.
- Tautan antarhalaman berupa `<a href>` biasa dengan teks yang menjelaskan tujuannya.
- Jangan memasang `nosnippet`, `max-snippet`, atau `noindex` di halaman yang ingin muncul. `data-nosnippet` hanya untuk
  blok yang menyesatkan bila dikutip lepas konteks.

## JSON-LD

- Pakai tipe yang masih punya hasil kaya (per Desember 2026): `Organization`/`LocalBusiness`, `WebSite`,
  `BreadcrumbList` (hanya tampil di desktop), `Article`/`BlogPosting`, `Product` dengan `Offer`, `Event`, `ProfilePage`.
- Rich result FAQ berhenti tampil 7 Mei 2026 dan HowTo sejak 2023: `FAQPage` yang ada boleh dibiarkan, tetapi jangan
  menambahkannya di halaman baru. Bagian FAQ yang terlihat tetap berguna bagi pembaca dan AI.
- Setiap nilai di JSON-LD (harga, alamat, jam, tanggal) juga tampil sebagai teks di halaman. Jangan menulis fakta di
  JSON-LD yang tidak ada di sumber kebenaran.

## Robots, crawler, dan Cloudflare

- `src/lib/robots.ts` mengizinkan semua bot, termasuk bot pelatihan AI (keputusan pemilik). Token pencarian
  (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, Bingbot) dan token pelatihan (GPTBot, ClaudeBot,
  Google-Extended, Applebot-Extended) terpisah: memblokir pelatihan tidak menghapus situs dari jawaban AI. Google-Extended
  tidak memengaruhi AI Overviews/AI Mode.
- Bot yang punya grup `User-agent` sendiri mengabaikan grup `*` (RFC 9309). Setiap `Disallow` di grup `*` harus diulang
  di setiap grup bot bernama.
- Situs pratinjau (`*.workers.dev`) selalu `Disallow: /`; `workers_dev` tetap mati di produksi.
- Di dasbor Cloudflare, "Block AI bots", Bot Fight Mode, dan "Managed robots.txt" harus tetap mati. Managed robots.txt
  menambahkan `Disallow` untuk GPTBot, ClaudeBot, dan lainnya di atas robots.txt dari repo tanpa jejak di kode, jadi
  periksa robots.txt yang tayang, bukan hanya hasil build.

## IndexNow dan Bing

- Setelah push ke `main`, `.github/workflows/indexnow.yml` menunggu deploy lalu menjalankan `scripts/indexnow.mjs`:
  halaman dengan `lastmod` 3 hari terakhir (dan halaman tanpa `lastmod` bila sitemap kecil) dikirim ke
  `api.indexnow.org` (Bing, Yandex, Seznam, Naver, Yep). Google tidak memakai IndexNow.
- Kunci ada di `public/<32 hex>.txt` (bukan rahasia). Untuk mengirim semua halaman: jalankan workflow IndexNow secara
  manual di tab Actions dengan pilihan "Kirim semua halaman". Jangan mengirim semua halaman di setiap push.

## Setelah deploy produksi

```bash
D=https://<domain>
curl -s $D/robots.txt                      # sama dengan src/lib/robots.ts, tanpa blok Cloudflare di awal
curl -s -o /dev/null -w '%{http_code}\n' $D/halaman-tidak-ada-xyz/   # 404
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' http://<domain>/   # 301 ke https
curl -s $D/sitemap-index.xml | head        # tanpa priority/changefreq
```

Lihat juga hasil workflow IndexNow di tab Actions.

## Cek berkala (bila pemilik meminta "cek SEO" atau "cek AI")

1. Search Console: Performa (termasuk laporan AI generatif dan filter kueri bermerek), Pengindeksan halaman, dan
   setelan "Search generative AI" tidak memilih keluar.
2. Bing Webmaster Tools: AI Performance (sitasi di Copilot dan Bing) dan status sitemap.
3. Statistik pengunjung (bila sudah dipasang): perujuk chatgpt.com, perplexity.ai, gemini.google.com,
   copilot.microsoft.com, claude.ai.
4. Uji 10–20 pertanyaan pembeli dalam ID dan EN di ChatGPT, Gemini, Perplexity, Copilot, dan Claude; jawaban AI berubah
   setiap kali, jadi ulangi tiap pertanyaan sekitar 7 kali sebelum menyimpulkan.
5. Laporkan hasilnya di chat. Jangan membuat berkas laporan atau catatan di repo.

Ukuran yang paling jujur tetap jumlah chat WhatsApp yang masuk, bukan jumlah sitasi.

## Dilarang

- Halaman massal untuk variasi kueri atau halaman templat tanpa isi unik (*scaled content abuse*, termasuk di jawaban AI
  sejak Mei 2026).
- Statistik, kutipan, ulasan, atau "sebutan" karangan; ulasan berinsentif tanpa pengungkapan.
- Klaim status atau regulator yang tidak tercatat di sumber kebenaran.
- Teks atau gambar produk buatan AI tanpa label (pedoman Google untuk toko online).

## Khusus urusizin.id (YMYL hukum)

- Polanya sudah benar dan harus dijaga: setiap butir berpasal, bertaut ke JDIH/OSS, dengan tanggal `dibaca` atau
  `diperbarui` yang terlihat. Pedoman penilai Google (Desember 2026) menambah bagian tentang konten usang: status
  peraturan yang salah (masih disebut berlaku padahal dicabut) merugikan peringkat dan membuat jawaban AI keliru.
- Halaman templat (KBLI, panduan) wajib punya isi unik yang nyata (uraian KBLI, persyaratan, pasal). Jangan membuat
  halaman baru per variasi kueri atau per kombinasi kondisi; satu halaman panduan per KBLI sudah cukup.
- Fakta di bubble chat, popover istilah, dan hasil `/tanya/` tidak terbaca crawler AI: fakta pentingnya harus tetap
  ada sebagai teks di halaman KBLI, panduan, istilah, atau artikel.
- `robots.ts`: `Disallow: /tinjauan/` (dan aturan lain di grup `*`) diulang di setiap grup bot bernama.
- Judul dan deskripsi dibatasi `src/lib/seo-teks.ts`; judul KBLI dan panduan dipotong di batas kata.
- Pekerjaan pemilik: tautan dari komunitas UMKM, asosiasi, atau media yang membahas perizinan.

## Penutup

Akhiri dengan skill `cek-situs`.
