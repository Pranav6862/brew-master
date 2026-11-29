#!/usr/bin/env node
/**
 * KISSA-01 · static SEO layer
 * ------------------------------------------------------------------
 * Renders the Field Guide pages, the guide index, sitemap.xml and
 * robots.txt into ./public so they ship with the Vite build and are
 * crawlable as plain HTML (the React app itself renders client-side).
 *
 *   node scripts/build-seo.mjs
 */
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDES, SITE } from './seo-content.mjs';
import { BASE_PATH } from './site-config.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PUBLIC = join(ROOT, 'public');
const GUIDES_DIR = join(PUBLIC, 'guides');

const VERM = '#C2503C';
const INK = '#1F2220';
const CREAM = '#FBFAF7';
const SAGE = '#8BA99B';

const esc = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const bySlug = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));

/* ---------------------------------------------------------------- blocks */
function renderBlock(b) {
  switch (b.t) {
    case 'p':
      return `<p>${esc(b.text)}</p>`;
    case 'h3':
      return `<h3>${esc(b.text)}</h3>`;
    case 'note':
      return `<aside class="note"><strong>Note</strong><p>${esc(b.text)}</p></aside>`;
    case 'ul':
      return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
    case 'ol':
      return `<ol>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>`;
    case 'table':
      return `<div class="tw"><table><thead><tr>${b.head
        .map((h) => `<th scope="col">${esc(h)}</th>`)
        .join('')}</tr></thead><tbody>${b.rows
        .map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`)
        .join('')}</tbody></table></div>`;
    default:
      return '';
  }
}

const STYLES = `
:root{--verm:${VERM};--ink:${INK};--cream:${CREAM};--sage:${SAGE};--line:#E4E1D8;--muted:#6E6B63}
*{box-sizing:border-box}
body{margin:0;background:var(--cream);color:var(--ink);
 font-family:Inter,"Noto Sans JP",-apple-system,"Segoe UI",system-ui,sans-serif;
 -webkit-font-smoothing:antialiased;line-height:1.72}
.wrap{max-width:760px;margin:0 auto;padding:0 24px}
header.top{border-bottom:1px solid var(--line);background:linear-gradient(180deg,#F6F4EE,var(--cream))}
header.top .wrap{padding:26px 24px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:11px;text-decoration:none;color:inherit}
.brand svg{width:34px;height:34px;flex:none}
.brand b{font-size:15px;letter-spacing:.08em;font-weight:700;display:block}
.brand span{font-size:10.5px;letter-spacing:.16em;color:var(--verm);text-transform:uppercase}
nav.guide{font-size:12.5px;color:var(--muted)}
nav.guide a{color:var(--muted);text-decoration:none;margin-left:16px;border-bottom:1px solid transparent}
nav.guide a:hover{color:var(--verm);border-color:var(--verm)}
.eyebrow{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--verm);font-weight:600;margin:0 0 10px}
h1{font-size:clamp(28px,4.4vw,40px);line-height:1.18;letter-spacing:-.012em;margin:0 0 12px;font-weight:700}
.lede{font-size:17px;line-height:1.68;color:#4C524E;margin:0 0 8px}
.answer{background:#fff;border:1px solid var(--line);border-left:3px solid var(--verm);
 border-radius:14px;padding:22px 24px;margin:28px 0 34px}
.answer h2{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--verm);margin:0 0 10px}
.answer p{margin:0;font-size:15.5px;line-height:1.72}
h2.sec{font-size:23px;letter-spacing:-.008em;margin:44px 0 14px;padding-top:22px;border-top:1px solid var(--line)}
h3{font-size:17px;margin:26px 0 8px}
p{margin:0 0 16px}
a{color:var(--verm)}
.tw{overflow-x:auto;margin:0 0 22px;-webkit-overflow-scrolling:touch}
table{border-collapse:collapse;width:100%;font-size:14px;min-width:520px;background:#fff;border-radius:12px;overflow:hidden}
th,td{padding:10px 13px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top}
thead th{background:#F2F1EB;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:#5A5F5B;font-weight:700}
tbody th{font-weight:600;color:var(--ink)}
tbody tr:last-child td,tbody tr:last-child th{border-bottom:none}
aside.note{background:#F4F6F3;border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:0 0 22px}
aside.note strong{display:block;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--sage);margin-bottom:5px}
aside.note p{margin:0;font-size:14.5px}
ul,ol{margin:0 0 18px;padding-left:22px}
li{margin-bottom:8px}
.cta{background:linear-gradient(135deg,#1F2220,#2C4237);color:#F4F2EC;border-radius:18px;
 padding:26px 28px;margin:40px 0 0}
.cta h2{font-size:19px;margin:0 0 8px;border:0;padding:0;color:#F4F2EC}
.cta p{margin:0 0 16px;font-size:14.5px;color:rgba(244,242,236,.82)}
.cta a{display:inline-block;background:var(--verm);color:#fff;text-decoration:none;
 padding:11px 22px;border-radius:999px;font-size:13.5px;font-weight:600}
.faq h2{font-size:21px}
details{border-bottom:1px solid var(--line);padding:16px 0}
summary{cursor:pointer;font-weight:600;font-size:15.5px;list-style:none;display:flex;gap:10px;align-items:flex-start}
summary::-webkit-details-marker{display:none}
summary::before{content:"＋";color:var(--verm);font-weight:700;flex:none}
details[open] summary::before{content:"－"}
details p{margin:10px 0 0 26px;font-size:15px;color:#4C524E}
.related{display:grid;gap:14px;margin:32px 0 0}
.related a{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;
 padding:16px 18px;text-decoration:none;color:inherit}
.related a:hover{border-color:var(--verm)}
.related b{display:block;font-size:15px;margin-bottom:3px;color:var(--ink)}
.related span{font-size:12.5px;color:var(--muted)}
.author{margin:40px 0 0;padding-top:22px;border-top:1px solid var(--line);font-size:13.5px;color:var(--muted)}
.author b{color:var(--ink)}
.updated{font-size:12px;color:#8A877E;margin-top:6px}
footer.site{margin-top:56px;border-top:1px solid var(--line);padding:28px 0 60px;font-size:13px;color:var(--muted)}
footer.site a{color:var(--muted);text-decoration:none;margin-right:18px}
footer.site a:hover{color:var(--verm)}
.index-list{display:grid;gap:14px;margin:26px 0 0}
.index-list a{display:block;background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 22px;text-decoration:none;color:inherit}
.index-list a:hover{border-color:var(--verm);transform:translateY(-1px)}
.index-list h2{font-size:18px;margin:0 0 4px;padding:0;border:0}
.index-list .jp{font-size:12px;color:var(--verm);letter-spacing:.08em;margin:0 0 8px}
.index-list p{font-size:14px;color:var(--muted);margin:0}
@media (max-width:600px){.wrap{padding:0 18px}h2.sec{font-size:20px}}
`;

const BRAND_SVG = `<img src="/favicon.svg" width="34" height="34" alt="" style="width:34px;height:34px;flex:none;display:block">`;

function pageShell({ title, description, canonical, jsonLd, body, ogType = 'article' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.origin}/og-card.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE.origin}/og-card.png">
<meta name="theme-color" content="${SAGE}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+JP:wght@300;400;500;600&display=swap" rel="stylesheet">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
<style>${STYLES}</style>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="/">${BRAND_SVG}<span><b>KISSA-01</b><span>喫茶零壱 · Field Guide</span></span></a>
  <nav class="guide"><a href="/">App</a><a href="/guides/">All guides</a></nav>
</div></header>
<main>${body}</main>
<footer class="site"><div class="wrap">
  <a href="/">KISSA-01 Studio</a><a href="/guides/">Field Guide</a>
  <a href="/sitemap.xml">Sitemap</a>
  <div style="margin-top:10px">© ${new Date().getFullYear()} ${esc(SITE.name)} · ${esc(SITE.jpName)}</div>
</div></footer>
</body>
</html>`;
}

function guideBody(g) {
  const related = (g.related || [])
    .map((s) => bySlug[s])
    .filter(Boolean)
    .map(
      (r) =>
        `<a href="/guides/${r.slug}/"><b>${esc(r.title)}</b><span>${esc(r.jpTitle)}</span></a>`
    )
    .join('');

  const faqHtml = g.faq
    .map(
      (f) =>
        `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`
    )
    .join('');

  const howToHtml = g.howTo
    ? `<section class="howto"><h2 class="sec">${esc(g.howTo.name)}</h2><ol>${g.howTo.steps
        .map((s) => `<li><strong>${esc(s.name)}.</strong> ${esc(s.text)}</li>`)
        .join('')}</ol></section>`
    : '';

  return `<div class="wrap">
  <article>
    <p class="eyebrow">Field Guide · フィールドガイド</p>
    <h1>${esc(g.title)}</h1>
    <p class="lede">${esc(g.jpTitle)}</p>

    <div class="answer">
      <h2>Short answer</h2>
      <p>${esc(g.summary)}</p>
    </div>

    ${g.sections.map((s) => `<section><h2 class="sec">${esc(s.h2)}</h2>${s.blocks.map(renderBlock).join('')}</section>`).join('')}

    ${howToHtml}

    <section class="faq">
      <h2 class="sec">Frequently asked questions</h2>
      ${faqHtml}
    </section>

    <div class="cta">
      <h2>Put it into practice</h2>
      <p>Open the KISSA-01 telemetry console and dial the same numbers live — pressure and flow curves, a timing dial and a ratio dial, all running in your browser with no account and no hardware.</p>
      <a href="/">Open KISSA-01 Studio</a>
    </div>

    ${related ? `<section><h2 class="sec">Related guides</h2><div class="related">${related}</div></section>` : ''}

    <div class="author">
      <b>Written by the ${esc(SITE.name)} bench</b> — an independent, anonymous studio publishing free tools and field guides for Japanese coffee and matcha brewing. Every figure quoted here is either a published standard or read directly from the KISSA-01 brew profiles.
      <div class="updated">Last updated ${g.dateModified || SITE.updated}</div>
    </div>
  </article>
</div>`;
}

function guideJsonLd(g) {
  const url = `${SITE.origin}/guides/${g.slug}/`;
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: g.title,
      description: g.description,
      isPartOf: { '@id': `${SITE.origin}/` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      datePublished: g.datePublished || SITE.updated,
      dateModified: g.dateModified || SITE.updated,
      inLanguage: ['en', 'ja'],
      publisher: { '@id': `${SITE.origin}/#organization` },
      mainEntity: { '@id': `${url}#article` },
    },
    {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: g.title,
      alternativeHeadline: g.jpTitle,
      description: g.description,
      datePublished: g.datePublished || SITE.updated,
      dateModified: g.dateModified || SITE.updated,
      inLanguage: ['en', 'ja'],
      keywords: g.keywords.join(', '),
      author: { '@id': `${SITE.origin}/#organization` },
      publisher: { '@id': `${SITE.origin}/#organization` },
      image: `${SITE.origin}/og-card.png`,
      isPartOf: { '@id': url },
      mainEntityOfPage: { '@id': `${url}#webpage` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'KISSA-01 Studio', item: `${SITE.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Field Guide', item: `${SITE.origin}/guides/` },
        { '@type': 'ListItem', position: 3, name: g.title, item: url },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: g.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  if (g.howTo) {
    graph.push({
      '@type': 'HowTo',
      '@id': `${url}#howto`,
      name: g.howTo.name,
      description: g.description,
      step: g.howTo.steps.map((s, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: s.name,
        text: s.text,
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE.origin}/#organization`,
        name: SITE.name,
        alternateName: SITE.jpName,
        url: `${SITE.origin}/`,
        logo: `${SITE.origin}/icon-512.png`,
      },
      ...graph,
    ],
  };
}

/* ---------------------------------------------------------------- write */
mkdirSync(GUIDES_DIR, { recursive: true });

for (const g of GUIDES) {
  const url = `${SITE.origin}/guides/${g.slug}/`;
  const html = pageShell({
    title: `${g.title} | ${SITE.name}`,
    description: g.description,
    canonical: url,
    jsonLd: guideJsonLd(g),
    body: guideBody(g),
  });
  const dir = join(GUIDES_DIR, g.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

/* guide index */
const indexBody = `<div class="wrap">
  <article>
    <p class="eyebrow">Field Guide · フィールドガイド</p>
    <h1>Coffee and matcha guides from the KISSA-01 bench</h1>
    <p class="lede">Short, specific, standards-referenced guides on espresso extraction, pour over, matcha and Japanese kissaten brewing.</p>

    <div class="answer">
      <h2>What this is</h2>
      <p>KISSA-01 is a free browser-based coffee and matcha telemetry lab. The console visualises espresso pressure and flow curves, times pour-over bloom and pours, dials coffee-to-water ratios in grams, and ships kissaten brew profiles from Kyoto, Osaka and Uji. These guides explain what the curves mean and give the reference numbers behind them.</p>
    </div>

    <div class="index-list">
      ${GUIDES.map(
        (g) => `<a href="/guides/${g.slug}/">
        <h2>${esc(g.title)}</h2>
        <p class="jp">${esc(g.jpTitle)}</p>
        <p>${esc(g.description)}</p></a>`
      ).join('\n      ')}
    </div>

    <div class="cta">
      <h2>Open the console</h2>
      <p>Everything here is testable live. No account, no upload, no hardware required.</p>
      <a href="/">Open KISSA-01 Studio</a>
    </div>

    <div class="author">
      <b>Written by the ${esc(SITE.name)} bench</b> — an independent, anonymous studio publishing free tools and field guides for Japanese coffee and matcha brewing.
      <div class="updated">Last updated ${SITE.updated}</div>
    </div>
  </article>
</div>`;

writeFileSync(
  join(GUIDES_DIR, 'index.html'),
  pageShell({
    title: `Coffee & Matcha Field Guide — Ratios, Curves, Brewing | ${SITE.name}`,
    description:
      'Free, standards-referenced guides to espresso pressure and flow curves, coffee-to-water ratios, pour over bloom timing, matcha usucha and koicha ratios, and Japanese kissaten brewing methods.',
    canonical: `${SITE.origin}/guides/`,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${SITE.origin}/guides/#webpage`,
      url: `${SITE.origin}/guides/`,
      name: 'Coffee & Matcha Field Guide',
      description:
        'Standards-referenced guides to espresso extraction, pour over, matcha and kissaten brewing from KISSA-01 Studio.',
      isPartOf: { '@id': `${SITE.origin}/` },
      dateModified: SITE.updated,
      hasPart: GUIDES.map((g) => ({
        '@type': 'Article',
        '@id': `${SITE.origin}/guides/${g.slug}/#article`,
        headline: g.title,
        url: `${SITE.origin}/guides/${g.slug}/`,
      })),
    },
    body: indexBody,
  })
);

/* sitemap */
const urls = [
  { loc: `${SITE.origin}/`, priority: '1.0', freq: 'weekly' },
  { loc: `${SITE.origin}/guides/`, priority: '0.8', freq: 'weekly' },
  ...GUIDES.map((g) => ({
    loc: `${SITE.origin}/guides/${g.slug}/`,
    priority: '0.7',
    freq: 'monthly',
  })),
];

writeFileSync(
  join(PUBLIC, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map(
        (u) =>
          `  <url><loc>${u.loc}</loc><lastmod>${SITE.updated}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
      )
      .join('\n') +
    `\n</urlset>\n`
);

writeFileSync(
  join(PUBLIC, 'robots.txt'),
  `# KISSA-01 Studio\nUser-agent: *\nAllow: /\n\nDisallow: /dist/\n\nSitemap: ${SITE.origin}/sitemap.xml\n`
);

/* 404 page — generated so it can honour a non-root BASE_PATH */
const notFoundTemplate = readFileSync(join(ROOT, 'scripts', '404-page.html'), 'utf8');
writeFileSync(
  join(PUBLIC, '404.html'),
  notFoundTemplate.replaceAll('__BASE__', BASE_PATH)
);

console.log(
  `[seo] ${GUIDES.length} guides + index written · sitemap (${urls.length} urls) · robots.txt · 404 (base=${BASE_PATH})`
);
