export function getSiteUrl(
  env: Record<string, string | undefined> = process.env,
): URL {
  const configured = env.SITE_URL?.trim();
  if (!configured && (env.CI || env.WORKERS_CI)) {
    throw new Error(
      'SITE_URL is not set but CI/WORKERS_CI is. Set SITE_URL as a *build* variable (e.g. https://izinusaha.id) ' +
        'so canonical URLs and the sitemap never point at localhost.',
    );
  }
  const raw = configured || 'http://localhost:4321';
  return new URL(raw);
}

export function isIndexable(site: URL): boolean {
  const h = site.hostname;
  return !(h === 'localhost' || h === '127.0.0.1' || h.endsWith('workers.dev'));
}
