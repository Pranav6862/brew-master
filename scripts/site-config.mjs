/**
 * Brew-master · single source of truth for the public site origin and base path.
 * ------------------------------------------------------------------
 * Resolution order for SITE_ORIGIN:
 *   1. process.env.SITE_ORIGIN        (CI / hosting dashboard env var)
 *   2. SITE_ORIGIN in .env             (local development)
 *   3. https://pranav6862.github.io/brew-master   (verified live default)
 *
 * The default points at the one origin that is actually verified live
 * (the GitHub Pages project site). kissa-01.studio is kept as an explicit
 * custom-domain override for when that DNS record is configured — it is
 * NOT the default, because until it resolves it cannot serve a canonical.
 *
 * ---------------------------------------------------------------------------
 * WHY SITE_ORIGIN MAY CARRY A PATH
 * ---------------------------------------------------------------------------
 * It is tempting to demand a bare host here, but that pushes a trap onto
 * every caller: GitHub Pages *project* sites live at /<repo>/, so the
 * operator has to set both SITE_ORIGIN=https://host/repo AND
 * BASE_PATH=/repo/. Miss one and you ship /repo/repo/... or a root domain
 * that 404s on every asset.
 *
 * Instead, SITE_ORIGIN is parsed and SPLIT:
 *
 *   SITE_ORIGIN=https://pranav6862.github.io/brew-master
 *     -> SITE_ORIGIN = https://pranav6862.github.io
 *     -> BASE_PATH   = /brew-master/
 *
 *   SITE_ORIGIN=https://kissa-01.studio
 *     -> SITE_ORIGIN = https://kissa-01.studio
 *     -> BASE_PATH   = /
 *
 * An explicit BASE_PATH always wins, which keeps the Cloudflare / custom
 * domain setup to a single env var (SITE_ORIGIN=https://kissa-01.studio).
 * A genuinely contradictory pair (origin carries /a/ but BASE_PATH says
 * /b/) is a configuration bug and fails the build loudly rather than
 * shipping a site whose canonicals point somewhere that does not exist.
 *
 * The two compose into PUBLIC_BASE, the prefix every absolute URL shares:
 *
 *   PUBLIC_BASE + 'guides/'  ->  https://host/base/guides/
 *   BASE_PATH  + 'guides/'    ->  /base/guides/
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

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

/** The verified live origin. Override with SITE_ORIGIN for a custom domain. */
const DEFAULT_SITE_ORIGIN = 'https://pranav6862.github.io/brew-master';

const rawOrigin = String(
  process.env.SITE_ORIGIN || fileVars.SITE_ORIGIN || DEFAULT_SITE_ORIGIN
).trim();

if (!/^https?:\/\//i.test(rawOrigin)) {
  throw new Error(
    `SITE_ORIGIN must start with http:// or https:// — got "${rawOrigin}"`
  );
}

let parsed;
try {
  parsed = new URL(rawOrigin);
} catch {
  throw new Error(`SITE_ORIGIN is not a valid URL — got "${rawOrigin}"`);
}

if (parsed.search || parsed.hash) {
  throw new Error(
    `SITE_ORIGIN must not contain a query string or fragment — got "${rawOrigin}"`
  );
}

/** Scheme + host only. Never contains a path. */
export const SITE_ORIGIN = parsed.origin;

/** Normalise any path-ish value to "" or "/segment/..." with exactly one trailing slash. */
const normaliseBase = (value) => {
  const trimmed = String(value).trim().replace(/\/+$/, '');
  return trimmed === '' ? '/' : `${trimmed}/`;
};

/** The base path implied by SITE_ORIGIN itself ( '/' when the origin is a bare host ). */
const derivedBase = normaliseBase(parsed.pathname || '/');

/** An explicit BASE_PATH always wins. */
const explicitBase = process.env.BASE_PATH || fileVars.BASE_PATH;
export const BASE_PATH = explicitBase ? normaliseBase(explicitBase) : derivedBase;

if (explicitBase && derivedBase !== '/' && normaliseBase(explicitBase) !== derivedBase) {
  throw new Error(
    `Conflicting base path: SITE_ORIGIN="${rawOrigin}" implies BASE_PATH="${derivedBase}" ` +
      `but BASE_PATH="${explicitBase}" was set. Use one or the other.`
  );
}

/**
 * The absolute prefix every public URL shares. Always ends with '/'.
 *   PUBLIC_BASE + 'guides/'  ->  https://host/base/guides/
 */
export const PUBLIC_BASE = SITE_ORIGIN + BASE_PATH;

/**
 * The same prefix WITHOUT a trailing slash, for template code that appends
 * its own slash (e.g. `${SITE.base}/guides/`).
 */
export const PUBLIC_BASE_NO_SLASH = PUBLIC_BASE.replace(/\/+$/, '');

/**
 * A root-relative public URL for a path below the base, e.g.
 *   publicUrl('guides/x/') -> '/brew-master/guides/x/'
 */
export const publicUrl = (relPath = '') => `${BASE_PATH}${String(relPath).replace(/^\/+/, '')}`;

/**
 * The date the content was last changed, as YYYY-MM-DD.
 *
 * This feeds <lastmod> in sitemap.xml and dateModified in the structured
 * data, both of which search engines use as a freshness signal. A
 * hand-maintained constant goes stale silently — the guides were being
 * revised while the sitemap still claimed the original publication
 * date — so the date is derived from the commit instead.
 *
 * Resolution order:
 *   1. the date of the HEAD commit, when git history is available
 *   2. the newest modification time of the content source files
 *   3. a constant fallback
 */
export const CONTENT_UPDATED = (() => {
  const FALLBACK = '2026-12-08';

  // 1) Git. In CI the checkout has history, so this is the date the
  // content was last committed — accurate for both `lastmod` and
  // `dateModified`.
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs'], {
      cwd: path.resolve(import.meta.dirname, '..'),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // No git, or not a repository — fall through.
  }

  // 2) Newest source file mtime.
  try {
    const sources = [
      path.resolve(import.meta.dirname, 'seo-content.mjs'),
      path.resolve(import.meta.dirname, '..', 'src', 'data', 'kissaData.ts'),
    ];
    let newest = 0;
    for (const file of sources) {
      if (fs.existsSync(file)) newest = Math.max(newest, fs.statSync(file).mtimeMs);
    }
    if (newest) return new Date(newest).toISOString().slice(0, 10);
  } catch {
    // Fall through.
  }

  return FALLBACK;
})();
