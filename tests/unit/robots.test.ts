import { describe, expect, it } from 'vitest';
import { buildRobots } from '../../src/lib/robots';

describe('robots.txt', () => {
  it('situs pratinjau ditutup untuk semua perayap', () => {
    expect(buildRobots(new URL('https://izinusaha.nusagomail.workers.dev'), false)).toBe('User-agent: *\nDisallow: /\n');
  });
  it('situs produksi membuka mesin pencari dan bot AI, menutup /tinjauan/, dan menyebut sitemap', () => {
    const r = buildRobots(new URL('https://izinusaha.id'), true);
    for (const ua of ['*', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(r).toContain(`User-agent: ${ua}\nAllow: /`);
    expect(r).toContain('Disallow: /tinjauan/');
    expect(r).toContain('Sitemap: https://izinusaha.id/sitemap-index.xml');
  });
});
