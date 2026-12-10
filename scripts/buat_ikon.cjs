// Membuat ikon PNG dan gambar share dari tanda di public/favicon.svg dan ilustrasi beranda.
// Jalankan setelah `npm run build` (gambar share memakai ilustrasi dan CSS dari dist/):
//   node scripts/buat_ikon.cjs
// Butuh Playwright dengan Chromium (`npx playwright install chromium` bila belum ada).
// Hasil: public/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, og-default.png.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const akar = path.resolve(__dirname, '..');
const pub = (f) => path.join(akar, 'public', f);
const tanda = fs.readFileSync(pub('favicon.svg'), 'utf8');
// versi penuh tanpa sudut membulat: untuk apple-touch-icon (iOS membulatkan sendiri) dan ikon maskable
const tandaPenuh = (skala) =>
  tanda
    .replace('<rect width="32" height="32" rx="8" fill="#0e7c7b"/>', '<rect width="32" height="32" fill="#0e7c7b"/>')
    .replace(/(<rect[^>]*\/>)([\s\S]*)(<\/svg>)/, `$1<g transform="translate(16 16) scale(${skala}) translate(-16 -16)">$2</g>$3`);

const fontUrl = 'file://' + path.join(akar, 'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2');

function halamanShare() {
  const html = fs.readFileSync(path.join(akar, 'dist/index.html'), 'utf8');
  const css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => 'file://' + path.join(akar, 'dist', m[1]));
  const mulai = html.indexOf('<svg viewBox="0 0 480 320"');
  if (mulai < 0) throw new Error('Ilustrasi beranda tidak ditemukan di dist/index.html. Jalankan npm run build dulu.');
  const ilustrasi = html.slice(mulai, html.indexOf('</svg>', mulai) + 6);
  const logo = tanda.replace('<svg ', '<svg width="64" height="64" ');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
${css.map((c) => `<link rel="stylesheet" href="${c}">`).join('')}
<style>@font-face{font-family:'Plus Jakarta Sans Variable';src:url('${fontUrl}') format('woff2');font-weight:200 800}
body{margin:0;width:1200px;height:630px;background:#f5f7f9;font-family:'Plus Jakarta Sans Variable',sans-serif;color:#13233a;overflow:hidden}
.w{display:grid;grid-template-columns:1fr 470px;align-items:center;gap:24px;height:100%;padding:0 72px 0 84px;box-sizing:border-box}
.l{display:flex;align-items:center;gap:16px;font-weight:800;font-size:40px;letter-spacing:-.02em}
h1{margin:64px 0 0;font-size:62px;line-height:1.06;font-weight:800;letter-spacing:-.03em}
p{margin:22px 0 0;font-size:27px;line-height:1.4;color:#475569}</style></head>
<body><div class="w"><div><div class="l">${logo}izinusaha</div>
<h1>Syarat izin usaha per KBLI 2025, mudah dipahami</h1>
<p>Persyaratan, kewajiban, dan dasar hukum dari OSS dan JDIH, lengkap dengan sumber resminya.</p></div>
<div>${ilustrasi}</div></div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const foto = async (html, w, h, berkas, transparan = false) => {
    await p.setViewportSize({ width: w, height: h });
    // lewat berkas sementara agar CSS dan font dari file:// ikut dimuat
    const sementara = path.join(akar, 'dist', '_buat_ikon.html');
    fs.writeFileSync(sementara, html);
    await p.goto('file://' + sementara, { waitUntil: 'load' });
    fs.unlinkSync(sementara);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: pub(berkas), omitBackground: transparan });
    console.log('dibuat', berkas);
  };
  const svgPenuh = (svg, s) => `<!doctype html><body style="margin:0">${svg.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body>`;
  await foto(svgPenuh(tanda, 192), 192, 192, 'icon-192.png', true);
  await foto(svgPenuh(tanda, 512), 512, 512, 'icon-512.png', true);
  await foto(svgPenuh(tandaPenuh(0.78), 512), 512, 512, 'icon-maskable-512.png');
  await foto(svgPenuh(tandaPenuh(0.86), 180), 180, 180, 'apple-touch-icon.png');
  await foto(halamanShare(), 1200, 630, 'og-default.png');
  await b.close();
})();
