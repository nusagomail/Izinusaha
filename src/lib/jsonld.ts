// Data terstruktur (schema.org) untuk mesin pencari dan mesin jawaban AI.
const abs = (site: URL, p: string): string => new URL(p, site).href;
const orgId = (site: URL): string => abs(site, '/#organization');

export const DESKRIPSI_SITUS =
  'izinusaha menyederhanakan informasi perizinan berusaha per KBLI 2025: tingkat risiko, persyaratan, kewajiban, ' +
  'dan dasar hukumnya, disusun dari OSS dan JDIH dengan tautan ke sumber resminya. Bukan situs pemerintah.';

export function orgJsonLd(site: URL): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId(site),
    name: 'izinusaha',
    url: abs(site, '/'),
    logo: abs(site, '/icon-512.png'),
    description: DESKRIPSI_SITUS,
  };
}

export function websiteJsonLd(site: URL): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'izinusaha',
    url: abs(site, '/'),
    inLanguage: 'id',
    description: DESKRIPSI_SITUS,
    publisher: { '@id': orgId(site) },
  };
}

export function breadcrumbJsonLd(site: URL, items: { name: string; path: string }[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(site, it.path) })),
  };
}

/** Halaman berisi rangkuman dengan sumber yang dikutip (OSS, JDIH) dan tanggal data diambil. */
export function halamanJsonLd(
  site: URL,
  p: { judul: string; deskripsi: string; path: string; diperbarui?: string | null; sumber?: string[]; tentang?: string },
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: p.judul,
    description: p.deskripsi,
    url: abs(site, p.path),
    inLanguage: 'id',
    isPartOf: { '@type': 'WebSite', url: abs(site, '/') },
    publisher: { '@id': orgId(site) },
    ...(p.diperbarui ? { dateModified: p.diperbarui } : {}),
    ...(p.sumber?.length ? { citation: p.sumber } : {}),
    ...(p.tentang ? { about: { '@type': 'Thing', name: p.tentang } } : {}),
  };
}

export function artikelJsonLd(
  site: URL,
  a: {
    judul: string; deskripsi: string; path: string; terbit: string; diperbarui: string;
    gambar: string; kataKunci: string[]; bagian: string[]; sumber: string[];
  },
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.judul,
    description: a.deskripsi,
    url: abs(site, a.path),
    mainEntityOfPage: { '@type': 'WebPage', '@id': abs(site, a.path) },
    inLanguage: 'id',
    datePublished: a.terbit,
    dateModified: a.diperbarui,
    image: { '@type': 'ImageObject', url: abs(site, a.gambar), width: 1200, height: 630 },
    keywords: a.kataKunci.join(', '),
    articleSection: a.bagian,
    isAccessibleForFree: true,
    author: { '@id': orgId(site) },
    publisher: { '@id': orgId(site) },
    ...(a.sumber.length ? { citation: a.sumber } : {}),
  };
}
