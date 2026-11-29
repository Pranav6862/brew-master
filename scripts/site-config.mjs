/**
 * Single source of truth for the public site origin.
 *
 * Resolution order:
 *   1. process.env.SITE_ORIGIN        (CI / hosting dashboard env var)
 *   2. SITE_ORIGIN in .env             (local development)
 *   3. https://kissa-01.studio         (production default)
 *
 * Used by BOTH the SEO generator (scripts/build-seo.mjs) and the Vite config,
 * so canonical tags, hreflang, og:url, sitemap.xml and robots.txt can never
 * drift apart. Always ends without a trailing slash.
 */
import fs from 'node:fs';
import path from 'node:path';

function readDotEnv() {
  const file = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const rawLine of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    out[key] = value;
  }
  return out;
}

const fileVars = readDotEnv();

export const SITE_ORIGIN = String(
  process.env.SITE_ORIGIN || fileVars.SITE_ORIGIN || 'https://kissa-01.studio'
)
  .trim()
  .replace(/\/+$/, '');

/**
 * Public base path. '/' for a root domain (kissa-01.studio) or Cloudflare Pages.
 * Must be set for a GitHub Pages *project* site, e.g. '/kissa-01' for
 * https://pranav6862.github.io/kissa-01/ — otherwise /assets/* 404s.
 */
export const BASE_PATH = (
  String(process.env.BASE_PATH || fileVars.BASE_PATH || '/')
    .trim()
    .replace(/\/+$/, '') || ''
) + '/';
