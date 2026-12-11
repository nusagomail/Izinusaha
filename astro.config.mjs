import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { getSiteUrl } from './src/lib/site.ts';
import { izinusahaHeaders } from './integrations/headers.ts';
import { readFileSync } from 'node:fs';

// lastmod sitemap untuk halaman KBLI dan panduan: tanggal data diambil dari OSS.
const diambil = new Map(
  JSON.parse(readFileSync(new URL('./data/olahan/kbli.json', import.meta.url), 'utf8'))
    .filter((k) => k.sumber?.diambil)
    .map((k) => [k.kode, k.sumber.diambil]),
);
// lastmod artikel: tanggal `diperbarui` di data/artikel.json.
const artikel = new Map(
  JSON.parse(readFileSync(new URL('./data/artikel.json', import.meta.url), 'utf8')).artikel.map((a) => [a.slug, a.diperbarui]),
);
const lastmod = (url) => {
  const path = new URL(url).pathname;
  const a = /^\/artikel\/([^/]+)\/$/.exec(path);
  if (a) return artikel.get(a[1]);
  const m = /\/(?:kbli|panduan)\/(\d{2,5})(?:-[^/]*)?\/$/.exec(path);
  return m && diambil.get(m[1]);
};

export default defineConfig({
  output: 'static',
  site: getSiteUrl().href,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [sitemap({
      filter: (page) => !/\/(404|tinjauan)\/?$/.test(page),
      serialize(item) {
        const t = lastmod(item.url);
        return t ? { ...item, lastmod: new Date(t).toISOString() } : item;
      },
    }), izinusahaHeaders()],
  // Aset kecil (mis. font cyrillic-ext 1,7 KB) tidak di-inline sebagai data: URI, karena CSP font-src hanya 'self'.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
