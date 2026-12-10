// robots.txt: mesin pencari dan bot AI boleh merayapi situs produksi; situs pratinjau ditutup.
const BOT_AI = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended'];

export function buildRobots(site: URL, indexable: boolean): string {
  if (!indexable) return 'User-agent: *\nDisallow: /\n';
  const blok = ['*', ...BOT_AI].map((ua) => `User-agent: ${ua}\nAllow: /\nDisallow: /tinjauan/`);
  return `${blok.join('\n\n')}\n\nSitemap: ${new URL('/sitemap-index.xml', site).href}\n`;
}
