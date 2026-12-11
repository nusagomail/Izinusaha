// Membuat gambar share 1200x630 untuk setiap artikel: judul, logo, dan ilustrasi kepala artikelnya.
// Jalankan setelah `npm run build` (ilustrasi dan CSS diambil dari dist/), lalu simpan hasilnya di repo:
//   node scripts/buat_og_artikel.cjs
// Hasil: public/og/artikel/<slug>.png. Tes tests/unit/artikel.test.ts memeriksa setiap artikel punya gambarnya.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const akar = path.resolve(__dirname, '..');
const keluar = path.join(akar, 'public/og/artikel');
const tanda = fs.readFileSync(path.join(akar, 'public/favicon.svg'), 'utf8').replace('<svg ', '<svg width="56" height="56" ');
const fontUrl = 'file://' + path.join(akar, 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2');
const artikel = JSON.parse(fs.readFileSync(path.join(akar, 'data/artikel.json'), 'utf8')).artikel;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function halaman(a) {
  const berkas = path.join(akar, 'dist/artikel', a.slug, 'index.html');
  if (!fs.existsSync(berkas)) throw new Error(`${berkas} tidak ada. Jalankan npm run build dulu.`);
  const html = fs.readFileSync(berkas, 'utf8');
  const css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => 'file://' + path.join(akar, 'dist', m[1]));
  const mulai = html.search(/<svg[^>]*class="[^"]*\bilus\b/);
  if (mulai < 0) throw new Error(`Ilustrasi tidak ditemukan di ${berkas}`);
  const ilustrasi = html.slice(mulai, html.indexOf('</svg>', mulai) + 6);
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
${css.map((c) => `<link rel="stylesheet" href="${c}">`).join('')}
<style>@font-face{font-family:'Plus Jakarta Sans Variable';src:url('${fontUrl}') format('woff2');font-weight:200 800}
*{animation:none!important}
body{margin:0;width:1200px;height:630px;background:#f5f7f9;font-family:'Plus Jakarta Sans Variable',sans-serif;color:#13233a;overflow:hidden}
.w{display:grid;grid-template-columns:1fr 440px;align-items:center;gap:32px;height:100%;padding:0 64px 0 80px;box-sizing:border-box}
.l{display:flex;align-items:center;gap:14px;font-weight:800;font-size:34px;letter-spacing:-.02em}
.k{display:inline-block;margin-top:44px;padding:6px 16px;border-radius:999px;background:#e3f2f1;color:#0a5f5e;font-weight:700;font-size:22px}
h1{margin:18px 0 0;font-size:${a.judul.length > 48 ? 54 : 62}px;line-height:1.08;font-weight:800;letter-spacing:-.03em;text-wrap:balance}
p{margin:22px 0 0;font-size:24px;line-height:1.4;color:#475569}</style></head>
<body><div class="w"><div><div class="l">${tanda}izinusaha</div>
<span class="k">Artikel</span><h1>${esc(a.judul)}</h1>
<p>Penjelasan singkat dengan pasal peraturannya</p></div>
<div>${ilustrasi}</div></div></body></html>`;
}

(async () => {
  fs.mkdirSync(keluar, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const a of artikel) {
    const sementara = path.join(akar, 'dist', '_buat_og.html');
    fs.writeFileSync(sementara, halaman(a));
    await p.goto('file://' + sementara, { waitUntil: 'load' });
    fs.unlinkSync(sementara);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(keluar, `${a.slug}.png`) });
    console.log('dibuat', `public/og/artikel/${a.slug}.png`);
  }
  // gambar lama dari artikel yang sudah tidak ada dibuang
  const ada = new Set(artikel.map((a) => `${a.slug}.png`));
  for (const f of fs.readdirSync(keluar)) if (!ada.has(f)) fs.unlinkSync(path.join(keluar, f));
  await b.close();
})();
