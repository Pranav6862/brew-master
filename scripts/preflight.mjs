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

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

const errors = [];
const warnings = [];
const notes = [];

const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const note = (m) => notes.push(m);

/* ------------------------------------------------------------- expected config */
const expectedOrigin = (process.env.SITE_ORIGIN || 'https://kissa-01.studio').replace(/\/+$/, '');
const expectedBase = (
  String(process.env.BASE_PATH || '/').trim().replace(/\/+$/, '') || ''
) + '/';

if (!/^https?:\/\//.test(expectedOrigin)) {
  err(`SITE_ORIGIN is not a URL: "${expectedOrigin}"`);
}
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
for (const f of ['index.html', '404.html', 'sitemap.xml', 'robots.txt', 'sw.js', 'manifest.webmanifest']) {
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
} else if (!canonical.startsWith(expectedOrigin)) {
  err(`canonical points at "${canonical}" but SITE_ORIGIN is "${expectedOrigin}"`);
}

for (const [label, re] of [
  ['og:url', /<meta property="og:url" content="([^"]+)"/],
  ['twitter:image', /<meta name="twitter:image" content="([^"]+)"/],
]) {
  const v = (indexHtml.match(re) || [])[1];
  if (v && !v.startsWith(expectedOrigin)) {
    err(`${label} points at "${v}" but SITE_ORIGIN is "${expectedOrigin}"`);
  }
}

/* ------------------------------------------------------------- sitemap + robots */
const sitemap = read('sitemap.xml') || '';
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!locs.length) {
  err('dist/sitemap.xml has no <loc> entries');
}
for (const loc of locs) {
  if (!loc.startsWith(expectedOrigin)) {
    err(`sitemap contains a URL on the wrong origin: ${loc}`);
    break;
  }
}
if (locs.length !== 7) {
  warn(`sitemap has ${locs.length} URLs (expected 7: / + 5 guides + /guides/)`);
}

const robots = read('robots.txt') || '';
const robotsSitemap = (robots.match(/^Sitemap:\s*(\S+)/m) || [])[1];
if (!robotsSitemap) {
  err('dist/robots.txt has no Sitemap: directive');
} else if (!robotsSitemap.startsWith(expectedOrigin)) {
  err(`robots.txt Sitemap is "${robotsSitemap}" but SITE_ORIGIN is "${expectedOrigin}"`);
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
    if (!c || !c.startsWith(expectedOrigin)) {
      err(`guides/${slug} canonical is "${c}" but SITE_ORIGIN is "${expectedOrigin}"`);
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
