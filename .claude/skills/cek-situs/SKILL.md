---
name: cek-situs
description: Gunakan sebelum commit, sebelum push, atau sebelum menyatakan perubahan di situs urusizin selesai. Menjalankan tes unit, tes hasil build, dan tes end-to-end, lalu melaporkan hasilnya apa adanya.
---

# Verifikasi sebelum selesai

Jalankan berurutan dari root repo. Bila `node_modules` belum ada, jalankan `npm ci` dulu.

```bash
npm test                                  # unit: data, pencarian, asisten, infrastruktur; ±10 detik
npm run test:dist                         # astro build pratinjau + produksi, lalu cek dist/; ±1–2 menit
npx playwright test --trace off           # e2e: axe, CSP, tata letak 390 px, bubble chat; beberapa menit
```

- Gagal di `teks.test.ts`, `dasar.test.ts`, `artikel.test.ts`, atau `istilah.test.ts` → angka atau pasal di data tidak
  cocok dengan sumbernya. Perbaiki datanya dari teks resmi, jangan melonggarkan tes.
- Gagal di `infrastruktur.test.ts` → `wrangler.jsonc`, `SITE_URL` di `.github/workflows/ci.yml`, dan
  `docs/infrastruktur.md` tidak menunjuk domain yang sama.
- Gagal di `tests/dist/seo.test.ts` → judul > 75 karakter, deskripsi, canonical, JSON-LD, atau ada `style` inline.
- Gagal di `tata-letak.spec.ts` → ada geser horizontal di lebar 390 px.
- e2e memakai `tests/e2e/wrangler.e2e.jsonc` (aset saja, tanpa Workers AI dan D1), jadi bubble chat menjawab tanpa AI.
  Perilaku AI diuji di situs yang tayang dengan `scripts/uji_tanya_live.sh`.

Aturan:

- Jangan mengubah, melewati, atau menghapus tes agar lulus. Ubah tes hanya bila perilaku situs memang sengaja diubah
  atas permintaan pemilik, dan sebutkan itu di laporan.
- Laporkan hasil apa adanya: tes mana yang lulus, mana yang gagal, dan mana yang tidak dijalankan beserta alasannya.
- `dist/` dari e2e dibangun dengan `SITE_URL` lokal: jangan di-deploy. Deploy selalu lewat Workers Builds.
