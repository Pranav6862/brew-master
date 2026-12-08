#!/usr/bin/env node
/**
 * Deployment preflight — validate the built site against the hosting
 * provider's requirements BEFORE it is published.
 *
 * Why this exists: a misconfigured deploy fails *after* the provider has
 * already built, uploaded and (sometimes) published a broken site. These
 * checks run the same validation locally and in CI, so a broken build is
 * caught on your machine in seconds instead of in production.
 *
 * Run:  node scripts/preflight.mjs
 * Exit: 0 = ready to deploy, 1 = blocking problems
 */
import fs from 'node:fs';
import path from 'node:path';
import { SITE_ORIGIN, BASE_PATH, PUBLIC_BASE } from './site-config.mjs';
import { GUIDES } from './seo-content.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

const errors = [];
const warnings = [];
const notes = [];

const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const note = (m) => notes.push(m);

/* ------------------------------------------------------------- expected config */
/*
 * The same module the build uses, so preflight can never disagree with the
 * artifact it is checking. PUBLIC_BASE is the absolute prefix every public
 * URL must carry; expectedOrigin stays as the bare host for the few checks
 * that are genuinely origin-level.
 */
const expectedOrigin = SITE_ORIGIN;
const expectedBase = BASE_PATH;
const expectedPublicBase = PUBLIC_BASE;

if (!expectedBase.startsWith('/') || !expectedBase.endsWith('/')) {
  err(`BASE_PATH must start and end with "/": "${expectedBase}"`);
}

/* ------------------------------------------------------------- dist exists */
if (!fs.existsSync(DIST)) {
  err('dist/ not found — run `npm run build` first');
  report();
}

const read = (rel) => {
  const p = path.join(DIST, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
};
const exists = (rel) => fs.existsSync(path.join(DIST, rel));

/* ------------------------------------------------------------- required files */
for (const f of [
  'index.html',
  '404.html',
  'sitemap.xml',
  'robots.txt',
  'sw.js',
  'manifest.webmanifest',
  'llms.txt',
]) {
  if (!exists(f)) err(`dist/${f} is missing`);
}
if (!exists('.nojekyll')) {
  warn('dist/.nojekyll missing — GitHub Pages may run Jekyll over the output');
}

/* ------------------------------------------------------------- THE SPA REWRITE TRAP */
// Cloudflare Pages (and Netlify/Vercel) will apply a catch-all rewrite for
// SPA frameworks. On a site with real static sub-directories that rewrite
// SHADOWS every page under /guides/. We never write a catch-all, but if a
// human or a template ever adds one, the guides silently vanish from Google.
const redirects = read('_redirects');
if (redirects) {
  const catchAll = redirects
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .filter((l) => /^\S+\s+\/\S*\s+200/.test(l))
    .filter((l) => l.split(/\s+/)[0] === '/*' || l.split(/\s+/)[0] === '/:splat*');
  if (catchAll.length) {
    err(
      'dist/_redirects contains a catch-all SPA rewrite — this would shadow every page under /guides/. ' +
        'Remove it; this site has no client-side router.'
    );
  } else {
    note(`dist/_redirects present (${redirects.split('\n').length} lines) — no catch-all rewrite detected`);
  }
} else {
  note('no dist/_redirects — correct; a catch-all rewrite would shadow the guides');
}

/* ------------------------------------------------------------- _headers */
const headers = read('_headers');
if (!headers) {
  warn('dist/_headers missing — Cloudflare Pages will not set cache or security headers');
} else {
  for (const needle of ['/sw.js', 'Cache-Control', 'Strict-Transport-Security', '/assets/*']) {
    if (!headers.includes(needle)) {
      warn(`dist/_headers is missing "${needle}"`);
    }
  }
  if (headers.includes('/assets/*') && !/immutable/.test(headers)) {
    warn('dist/_headers: hashed /assets/* are not marked immutable');
  }
}

/* ------------------------------------------------------------- canonical / origin */
const indexHtml = read('index.html') || '';
const canonical = (indexHtml.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
if (!canonical) {
  err('dist/index.html has no canonical link');
} else if (canonical !== expectedPublicBase) {
  err(`canonical is "${canonical}" but should be "${expectedPublicBase}"`);
}

for (const [label, re] of [
  ['og:url', /<meta property="og:url" content="([^"]+)"/],
  ['twitter:image', /<meta name="twitter:image" content="([^"]+)"/],
  ['og:image', /<meta property="og:image" content="([^"]+)"/],
]) {
  const v = (indexHtml.match(re) || [])[1];
  if (v && !v.startsWith(expectedPublicBase)) {
    err(`${label} points at "${v}" but the public base is "${expectedPublicBase}"`);
  }
}

/* ------------------------------------------------------------- sitemap + robots */
const sitemap = read('sitemap.xml') || '';
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!locs.length) {
  err('dist/sitemap.xml has no <loc> entries');
}
for (const loc of locs) {
  if (!loc.startsWith(expectedPublicBase)) {
    err(`sitemap contains a URL outside the public base "${expectedPublicBase}": ${loc}`);
    break;
  }
}
// / + /about/ + /ambience/ + /guides/ + 5 guides
if (locs.length !== 9) {
  warn(`sitemap has ${locs.length} URLs (expected 9: / + /about/ + /ambience/ + /guides/ + 5 guides)`);
}

const robots = read('robots.txt') || '';
const robotsSitemap = (robots.match(/^Sitemap:\s*(\S+)/m) || [])[1];
if (!robotsSitemap) {
  err('dist/robots.txt has no Sitemap: directive');
} else if (robotsSitemap !== `${expectedPublicBase}sitemap.xml`) {
  err(`robots.txt Sitemap is "${robotsSitemap}" but should be "${expectedPublicBase}sitemap.xml"`);
}

/* ------------------------------------------------------------- guides + JSON-LD */
const guidesDir = path.join(DIST, 'guides');
if (!fs.existsSync(guidesDir)) {
  err('dist/guides/ missing');
} else {
  const slugs = fs.readdirSync(guidesDir).filter((d) => fs.statSync(path.join(guidesDir, d)).isDirectory());
  if (slugs.length !== 5) warn(`expected 5 guide pages, found ${slugs.length}`);
  for (const slug of slugs) {
    const html = read(`guides/${slug}/index.html`) || '';
    if (!html) {
      err(`guides/${slug}/index.html is empty or missing`);
      continue;
    }
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (!blocks.length) {
      err(`guides/${slug}/index.html has no JSON-LD`);
    }
    for (const [, json] of blocks) {
      try {
        JSON.parse(json);
      } catch (e) {
        err(`guides/${slug}/index.html has invalid JSON-LD: ${e.message}`);
      }
    }
    const c = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    if (!c || !c.startsWith(expectedPublicBase)) {
      err(`guides/${slug} canonical is "${c}" but the public base is "${expectedPublicBase}"`);
    }
  }
}

/* ------------------------------------------------------------- about page */
const aboutHtml = read('about/index.html') || '';
if (!aboutHtml) {
  err('dist/about/index.html is missing');
} else {
  const c = (aboutHtml.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (c !== `${expectedPublicBase}about/`) {
    err(`about canonical is "${c}" but should be "${expectedPublicBase}about/"`);
  }
  const blocks = [...aboutHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) {
    err('dist/about/index.html has no JSON-LD');
  }
  for (const [, json] of blocks) {
    try {
      JSON.parse(json);
    } catch (e) {
      err(`dist/about/index.html has invalid JSON-LD: ${e.message}`);
    }
  }
}

/* ------------------------------------------------------------- ambience page */
const ambienceHtml = read('ambience/index.html') || '';
if (!ambienceHtml) {
  err('dist/ambience/index.html is missing');
} else {
  const c = (ambienceHtml.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (c !== `${expectedPublicBase}ambience/`) {
    err(`ambience canonical is "${c}" but should be "${expectedPublicBase}ambience/"`);
  }
  const blocks = [...ambienceHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) {
    err('dist/ambience/index.html has no JSON-LD');
  }
  for (const [, json] of blocks) {
    try {
      JSON.parse(json);
    } catch (e) {
      err(`dist/ambience/index.html has invalid JSON-LD: ${e.message}`);
    }
  }
}

/* ------------------------------------------------------------- llms.txt */
const llms = read('llms.txt') || '';
if (llms) {
  // Every URL in llms.txt must be absolute and inside the public base,
  // because an AI retrieval system has no relative-path context.
  const llmsUrls = [...llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]);
  if (!llmsUrls.length) {
    err('dist/llms.txt contains no links');
  }
  for (const u of llmsUrls) {
    if (!u.startsWith(expectedPublicBase)) {
      err(`llms.txt links to "${u}" which is outside the public base "${expectedPublicBase}"`);
      break;
    }
  }
  // A stale guide slug in llms.txt is an easy regression: the guide would
  // 404 for the reader and mislead the retrieval system.
  for (const g of GUIDES) {
    if (!llms.includes(`${expectedPublicBase}guides/${g.slug}/`)) {
      err(`llms.txt does not reference the "${g.slug}" guide`);
    }
  }
}

/* ------------------------------------------------------------- manifest */
const manifestRaw = read('manifest.webmanifest') || '';
if (manifestRaw) {
  let manifest = null;
  try {
    manifest = JSON.parse(manifestRaw);
  } catch (e) {
    err(`dist/manifest.webmanifest is not valid JSON: ${e.message}`);
  }
  if (manifest) {
    // Icon paths must resolve inside the deployment. A root-absolute
    // "/icon-512.png" 404s on a project site served from /<repo>/.
    for (const icon of manifest.icons || []) {
      const src = String(icon.src || '');
      if (!src) {
        err('manifest.webmanifest has an icon with no src');
      } else if (src.startsWith('/')) {
        err(
          `manifest.webmanifest icon src "${src}" is root-absolute — it will 404 when the site is served from "${expectedBase}". Use a relative path.`
        );
      } else if (src.startsWith('./')) {
        const rel = src.replace(/^\.\//, '');
        if (!exists(rel)) err(`manifest.webmanifest icon "${src}" → dist/${rel} does not exist`);
      } else {
        const rel = src.replace(/^\//, '');
        if (!exists(rel)) err(`manifest.webmanifest icon "${src}" → dist/${rel} does not exist`);
      }
    }
    // start_url / scope must not escape the deployment base.
    for (const key of ['start_url', 'scope']) {
      const value = manifest[key];
      if (typeof value === 'string' && value.startsWith('/') && expectedBase !== '/') {
        err(
          `manifest.webmanifest "${key}" is "${value}" — root-absolute paths break a "${expectedBase}" deployment.`
        );
      }
    }
    if (manifest.id && String(manifest.id).startsWith('/') && expectedBase !== '/') {
      err(`manifest.webmanifest "id" is "${manifest.id}" — root-absolute ids break a "${expectedBase}" deployment.`);
    }
  }
}

/* ------------------------------------------------------------- broken local links */
// The single most common base-path bug: an absolute path missing its slash
// ("/kissa-01favicon.svg") or missing the base prefix entirely.
const htmlFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'assets') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (e.name.endsWith('.html')) htmlFiles.push(full);
  }
})(DIST);

const seen = new Set();
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(DIST, file);
  for (const m of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const url = m[1];
    if (url.startsWith('//') || url.startsWith('/https')) continue;
    if (!url.startsWith(expectedBase)) {
      err(`${rel}: path "${url}" does not start with BASE_PATH "${expectedBase}"`);
      continue;
    }
    const target = url.slice(expectedBase.length - 1);
    if (seen.has(target)) continue;
    seen.add(target);
    if (target.endsWith('/')) {
      if (!exists(path.join(target, 'index.html'))) {
        err(`${rel}: "${url}" → dist/${path.join(target, 'index.html')} does not exist`);
      }
    } else if (!exists(target)) {
      err(`${rel}: "${url}" → dist/${target} does not exist`);
    }
  }
}

/* ------------------------------------------------------------- built JS assets */
// The React app is bundled, so a root-absolute route inside it
// (href="/guides/...") is invisible to the HTML link check above but still
// 404s on a sub-path deployment.
//
// Only KNOWN public route prefixes are scanned. Minified bundles contain
// regex literals and division operators that look like paths ("/$", "/a/"),
// so scanning every quoted slash-string produces false positives.
const KNOWN_ROUTE_PREFIXES = [
  '/guides/',
  '/assets/',
  '/sitemap.xml',
  '/manifest.webmanifest',
  '/llms.txt',
];

const assetsDir = path.join(DIST, 'assets');
if (fs.existsSync(assetsDir)) {
  let scanned = 0;
  for (const file of fs.readdirSync(assetsDir)) {
    if (!file.endsWith('.js')) continue;
    scanned++;
    const code = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    for (const prefix of KNOWN_ROUTE_PREFIXES) {
      // Match the prefix at the START of a string literal. A base-prefixed
      // path ("/kissa-01/guides/...") does not match, because the literal
      // begins with the base, not with a quote followed by "/guides/".
      const re = new RegExp(`["'\`]${prefix.replace(/\//g, '\\/')}`, 'g');
      const hit = code.match(re);
      if (hit) {
        err(
          `assets/${file}: bundled route "${prefix}" is root-absolute but the deployment base is "${expectedBase}". ` +
            `Use import.meta.env.BASE_URL for app routes.`
        );
        break;
      }
    }
  }
  if (scanned) note(`scanned ${scanned} JS bundle(s) for root-absolute routes`);
}

/* ------------------------------------------------------------- report */
function report() {
  console.log(`[preflight] origin=${expectedOrigin} base=${expectedBase}`);
  for (const n of notes) console.log(`  · ${n}`);
  for (const w of warnings) console.log(`  ! WARN  ${w}`);
  if (errors.length) {
    console.error(`\n[preflight] ${errors.length} blocking problem(s):\n`);
    for (const e of errors) console.error(`  ✗ ${e}`);
    console.error('\n[preflight] NOT READY TO DEPLOY');
    process.exit(1);
  }
  console.log(`\n[preflight] ✓ ready to deploy (${warnings.length} warning(s))`);
  process.exit(0);
}

report();
