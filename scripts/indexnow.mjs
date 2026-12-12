// IndexNow: tell Bing (and Yandex, Seznam, Naver, Yep) which pages changed after a production deploy.
// Google does not use IndexNow; it reads the sitemap submitted in Search Console.
// Run by .github/workflows/indexnow.yml after a push to main. Usage:
//   SITE_URL=https://example.com node scripts/indexnow.mjs          # pages changed in the last 3 days
//   SITE_URL=https://example.com INDEXNOW_SEMUA=1 node scripts/indexnow.mjs   # every page in the sitemap
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HARI = 24 * 60 * 60 * 1000;
/** Pages without lastmod are only sent by default when the sitemap is this small. */
export const BATAS_TANPA_LASTMOD = 500;

/** Parse <url> entries (loc + optional lastmod) from sitemap XML. */
export function bacaSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1].match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim(),
    lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim(),
  })).filter((u) => u.loc);
}

/** Choose the URLs to submit: everything when `semua`, otherwise recent lastmod (and undated pages on small sites). */
export function pilihUrl(entri, { sekarang = new Date(), semua = false, hari = 3 } = {}) {
  if (semua) return entri.map((e) => e.loc);
  const batas = sekarang.getTime() - hari * HARI;
  const tanpa = entri.filter((e) => !e.lastmod);
  return entri
    .filter((e) => (e.lastmod ? Date.parse(e.lastmod) >= batas : tanpa.length <= BATAS_TANPA_LASTMOD))
    .map((e) => e.loc);
}

/** The key file is public/<32 hex>.txt and holds the key itself. */
export function cariKunci(dir) {
  const f = readdirSync(dir).find((n) => /^[0-9a-f]{32}\.txt$/.test(n));
  if (!f) throw new Error(`Berkas kunci IndexNow tidak ada di ${dir}`);
  const kunci = readFileSync(`${dir}/${f}`, 'utf8').trim();
  if (`${kunci}.txt` !== f) throw new Error(`Isi ${f} tidak sama dengan namanya`);
  return kunci;
}

const ambil = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
};

async function tungguKunci(site, kunci, menit = 15) {
  const url = new URL(`/${kunci}.txt`, site).href;
  for (let i = 0; i < menit * 2; i++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok && (await r.text()).trim() === kunci) return;
    await new Promise((s) => setTimeout(s, 30_000));
  }
  throw new Error(`${url} belum tayang setelah ${menit} menit`);
}

async function main() {
  const site = process.env.SITE_URL;
  if (!site?.startsWith('https://')) throw new Error('SITE_URL wajib diisi (https://...)');
  const host = new URL(site).host;
  const kunci = cariKunci(fileURLToPath(new URL('../public', import.meta.url)));
  await tungguKunci(site, kunci);

  const indeks = await ambil(new URL('/sitemap-index.xml', site).href);
  const peta = [...indeks.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const entri = (await Promise.all(peta.map(async (u) => bacaSitemap(await ambil(u))))).flat();
  const urlList = pilihUrl(entri, { semua: process.env.INDEXNOW_SEMUA === '1' })
    .filter((u) => new URL(u).host === host);
  if (urlList.length === 0) return console.log('IndexNow: tidak ada halaman yang berubah.');

  for (let i = 0; i < urlList.length; i += 10_000) {
    const bagian = urlList.slice(i, i + 10_000);
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key: kunci, keyLocation: new URL(`/${kunci}.txt`, site).href, urlList: bagian }),
    });
    // 200 = diterima, 202 = diterima (kunci sedang diverifikasi).
    if (r.status !== 200 && r.status !== 202) throw new Error(`IndexNow HTTP ${r.status}: ${await r.text()}`);
    console.log(`IndexNow: ${bagian.length} halaman dikirim (HTTP ${r.status}).`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
