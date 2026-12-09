import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { getSiteUrl } from './src/lib/site.ts';
import { izinusahaHeaders } from './integrations/headers.ts';

export default defineConfig({
  output: 'static',
  site: getSiteUrl().href,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [sitemap({ filter: (page) => !/\/(404|tinjauan)\/?$/.test(page) }), izinusahaHeaders()],
  vite: { plugins: [tailwindcss()] },
});
