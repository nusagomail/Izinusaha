import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { getSiteUrl, isIndexable } from '../src/lib/site';

export interface HeadersOpts {
  indexable: boolean;
  /** Quoted CSP tokens, e.g. `'sha256-...'`. */
  scriptHashes: string[];
  analytics: boolean;
}

const IMMUTABLE = 'public, max-age=31536000, immutable';

export function buildHeaders({ indexable, scriptHashes, analytics }: HeadersOpts): string {
  const scriptSrc = ["'self'", ...scriptHashes, ...(analytics ? ['https://static.cloudflareinsights.com'] : [])];
  const connectSrc = ["'self'", ...(analytics ? ['https://cloudflareinsights.com'] : [])];
  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connectSrc.join(' ')}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    "object-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
  const all = [
    `Content-Security-Policy: ${csp}`,
    'Strict-Transport-Security: max-age=31536000; includeSubDomains',
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy: same-origin',
    'X-Frame-Options: DENY',
    'Cache-Control: public, max-age=0, must-revalidate',
    ...(indexable ? [] : ['X-Robots-Tag: noindex, nofollow']),
  ];
  const immutable = (path: string) => `${path}\n  ! Cache-Control\n  Cache-Control: ${IMMUTABLE}`;
  return `/*\n${all.map((l) => `  ${l}`).join('\n')}\n\n${immutable('/_astro/*')}\n`;
}

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

/** SHA-256 CSP tokens for every inline, non-JSON-LD script in the html (deduplicated). */
export function hashInlineScripts(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(SCRIPT_RE)) {
    const attrs = m[1] ?? '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (/type\s*=\s*["']?application\/ld\+json/i.test(attrs)) continue;
    out.add(`'sha256-${createHash('sha256').update(m[2] ?? '').digest('base64')}'`);
  }
  return [...out];
}

function walkHtml(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return walkHtml(p);
    return p.endsWith('.html') ? [p] : [];
  });
}

export function izinusahaHeaders(): AstroIntegration {
  return {
    name: 'izinusaha-headers',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        const hashes = new Set<string>();
        for (const f of walkHtml(root)) for (const h of hashInlineScripts(readFileSync(f, 'utf8'))) hashes.add(h);
        const body = buildHeaders({
          indexable: isIndexable(getSiteUrl()),
          scriptHashes: [...hashes].sort(),
          analytics: !!process.env.CF_ANALYTICS_TOKEN,
        });
        writeFileSync(join(root, '_headers'), body);
      },
    },
  };
}
