# Infrastruktur urusizin

Untuk developer dan engineer: di mana situs ini berjalan, bagaimana deploy, dan cara memulihkannya. Kelima situs
pemilik memakai stack dan infrastruktur yang sama, dan dokumen ini punya struktur yang sama di setiap repo. Hal yang
khusus repo ini ada di bagian "Khusus repo ini". Bila infrastruktur berubah, perbarui dokumen ini di semua repo.

## Ringkasan

| | |
|---|---|
| Domain produksi | `https://urusizin.id` (`www.urusizin.id` dialihkan 301 ke sini) |
| Worker | `izinusaha` di akun Cloudflare pemilik |
| Repo dan branch produksi | `nusagomail/urusizin`, `main` |
| Build dan deploy | Workers Builds: `npm run build`, lalu `npx wrangler deploy` |
| Pratinjau branch | Workers Builds: `npm run build`, lalu `npx wrangler preview` (URL `*.workers.dev`, noindex) |
| Variabel build | `SITE_URL=https://urusizin.id` (produksi); pratinjau `https://izinusaha.nusagomail.workers.dev` |
| Binding runtime | `AI` (Workers AI), `BATAS_TANYA` (rate limit 8/menit per IP), `DB` (D1 `izinusaha-tanya`), variabel `AI_AKTIF` dan `AI_MODEL`. Worker `worker/index.ts` hanya jalan untuk `/api/*`; selebihnya static assets. |

## Stack bersama

| Lapisan | Pilihan | Di repo |
|---|---|---|
| Kerangka | Astro 7, output statis, `trailingSlash: 'always'` | `astro.config.mjs`, `src/pages/` |
| Gaya | Tailwind 4 lewat `@tailwindcss/vite` | `src/styles/global.css` (token `--color-*`) |
| Hosting | Cloudflare Workers static assets (tanpa Pages, R2, Images, atau database kecuali disebut di bawah) | `wrangler.jsonc` |
| Header keamanan | `_headers` dibuat saat build: CSP dengan hash skrip inline, tanpa `unsafe-inline`, HSTS | `integrations/headers.ts` |
| URL situs | `SITE_URL` saat build; localhost dan `*.workers.dev` = pratinjau (noindex, robots memblokir) | `src/lib/site.ts` |
| Tes | vitest (unit dan hasil build), Playwright + axe (e2e, aksesibilitas, responsif), Lighthouse CI | `tests/`, `playwright.config.ts`, `lighthouserc.json` |
| CI | GitHub Actions di setiap push | `.github/workflows/ci.yml` |
| Node | 22 atau lebih baru | `package.json` (`engines`) |

## Alur deploy

1. Merge ke `main` memicu Workers Builds: `npm run build` dengan variabel build di atas, lalu `npx wrangler deploy`.
2. `wrangler deploy` mengunggah `dist/` dan menerapkan `wrangler.jsonc`, termasuk Custom Domain di `routes`.
3. Branch lain mendapat pratinjau (`"previews": {}`, `"preview_urls": true`). Variabel build pratinjau memakai
   `SITE_URL` `*.workers.dev`, jadi hasilnya selalu noindex; Cloudflare juga menambah `X-Robots-Tag: noindex`.
4. `SITE_URL` dibaca saat build, bukan saat runtime. Build gagal bila `CI` atau `WORKERS_CI` aktif tanpa `SITE_URL`.

Jangan men-deploy `dist/` hasil `npx playwright test` atau `npm run test:e2e`: isinya memuat fixture tes.

## Domain dan DNS

- Domain produksi didefinisikan di `wrangler.jsonc` (`routes` dengan `custom_domain: true`). Cloudflare membuat record
  DNS dan sertifikatnya saat deploy. Jangan menambah record A atau CNAME manual untuk `urusizin.id`.
- `"workers_dev": false`: alamat `*.workers.dev` produksi mati agar tidak ada konten ganda di mesin pencari.
- `www.urusizin.id`: record CNAME proxied ke apex ditambah Redirect Rule zona "www ke apex" (301, path dan query
  dipertahankan). Aturan ini ada di Cloudflare (Rules > Redirect Rules), bukan di repo.
- HTTP ke HTTPS: pengaturan zona "Always Use HTTPS" aktif (SSL/TLS > Edge Certificates), jadi `http://` dialihkan
  301 ke `https://` (diaktifkan 12 Desember 2026). Pengaturan ini ada di Cloudflare, bukan di repo.
- Email: domain tidak dipakai untuk email (null MX, SPF `-all`, DMARC `reject`). Kontak situs lewat WhatsApp.
- Tes `tests/unit/infrastruktur.test.ts` memeriksa bahwa `wrangler.jsonc`, `SITE_URL` di CI, dan dokumen ini menunjuk
  domain yang sama.

## Mengubah variabel build

Dasbor Cloudflare > Workers & Pages > `izinusaha` > Settings > Build > Variables and secrets (produksi dan
pratinjau terpisah). Setelah diubah, jalankan ulang build terakhir (Retry deployment) atau push ke `main`.

## Rollback

- Cepat: Dasbor > Workers & Pages > `izinusaha` > Deployments > pilih versi sebelumnya > Rollback, atau
  `npx wrangler rollback` (butuh login).
- Permanen: revert commit di `main`; Workers Builds men-deploy ulang.

## Pemantauan

- Build dan deploy: Dasbor > Workers & Pages > `izinusaha` > Deployments (log tiap build).
- Log Worker (`observability`): Dasbor > Workers > izinusaha > Logs; hanya mencatat kode KBLI, hasil pemeriksaan, dan Neurons. Kuota Workers AI: Dasbor > AI > Workers AI. Catatan pertanyaan: D1 `izinusaha-tanya` > Console.
- Mesin pencari: Google Search Console, properti `urusizin.id` (terverifikasi lewat DNS Cloudflare, sitemap
  `https://urusizin.id/sitemap-index.xml` dikirim 12 Desember 2026).
  Bing Webmaster Tools bisa mengimpor properti dari Search Console; laporan AI Performance di sana menunjukkan sitasi
  di Copilot dan Bing.
- IndexNow: setelah push ke `main`, workflow GitHub Actions `IndexNow` (`.github/workflows/indexnow.yml`) menunggu deploy
  lalu mengirim halaman yang berubah ke Bing dan mesin IndexNow lain (`scripts/indexnow.mjs`, kunci di
  `public/<kunci>.txt`, bukan rahasia). Kirim semua halaman: tab Actions > IndexNow > Run workflow > "Kirim semua
  halaman". Google tidak memakai IndexNow.
- Bot AI: di dasbor Cloudflare (Security > Bots / AI Crawl Control), pemblokiran bot AI, Bot Fight Mode, dan managed
  robots.txt tetap mati (dicek 12 Desember 2026); bila menyala, robots.txt yang tayang berbeda dengan hasil build.
- Judul halaman yang lebih dari 65 karakter tidak diberi akhiran nama situs, dan deskripsi maksimal 160 karakter, agar
  tidak terpotong di hasil pencarian (dijaga tes hasil build).

## Khusus repo ini

- Nama internal tetap `izinusaha` (Worker, D1, koneksi Workers Builds lewat ID repo): mengganti nama Worker memutus Workers Builds, D1 tidak bisa diganti nama.
- Pratinjau memakai binding yang sama dengan produksi (AI dan D1): pertanyaan yang diketik di URL pratinjau ikut tercatat di D1.
- Situs pratinjau (`*.workers.dev`, localhost) menampilkan draf ringkasan dan `/tinjauan/`; situs produksi tidak.
- Mematikan AI: `AI_AKTIF` di `wrangler.jsonc` menjadi `"0"`, lalu deploy.
- Uji AI di situs yang tayang: `scripts/uji_tanya_live.sh` (bawaan `https://urusizin.id/api/tanya`).

## Keluarga situs

| Situs | Repo | Worker | Domain | Jenis |
|---|---|---|---|---|
| coverbanserep.com | `nusagomail/coverbanserep` | `coverbanserep` | coverbanserep.com | Toko satu produk, ID/EN, pesan via WhatsApp |
| Multitangki | `nusagomail/multitangki` | `multitangki` | multitangki.com | Company profile tangki custom, ID/EN |
| Samatva | `nusagomail/samatva` | `samatva` | samatva.id | Konsultan negosiasi hutang, ID/EN |
| urusizin | `nusagomail/urusizin` | `izinusaha` | urusizin.id | Informasi perizinan per KBLI, ID, asisten AI |
| Pusatk3 | `nusagomail/pusatk3` | `pusatk3` | pusatk3.id | Direktori K3 (perusahaan, jadwal pelatihan, peraturan) |
