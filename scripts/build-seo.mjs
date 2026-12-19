#!/usr/bin/env node
/**
 * Brew-master · static SEO layer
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
.sources{margin:38px 0 0;padding-top:22px;border-top:1px solid var(--line)}
.sources-intro{font-size:14.5px;color:#4C524E;margin:0 0 16px}
.sources-list{margin:0;padding:0;list-style:none;counter-reset:src}
.sources-list li{counter-increment:src;position:relative;padding:14px 16px 14px 44px;background:#fff;
 border:1px solid var(--line);border-radius:12px;margin-bottom:10px}
.sources-list li::before{content:counter(src);position:absolute;left:14px;top:13px;width:20px;height:20px;
 border-radius:50%;background:#F2F1EB;color:var(--verm);font-size:11.5px;font-weight:700;
 display:flex;align-items:center;justify-content:center}
.sources-list a{font-weight:600;font-size:14.5px;text-decoration:none;border-bottom:1px solid rgba(194,80,60,.35)}
.sources-list a:hover{border-bottom-color:var(--verm)}
.sources-list .kind{display:inline-block;margin-left:8px;font-size:10px;letter-spacing:.1em;
 text-transform:uppercase;color:var(--sage);background:#F4F6F3;border:1px solid var(--line);
 border-radius:999px;padding:2px 8px;vertical-align:2px}
.sources-list p{margin:6px 0 0;font-size:13.5px;color:var(--muted)}
.sources-note{margin:14px 0 0;font-size:13px;color:#8A877E}
footer.site{margin-top:56px;border-top:1px solid var(--line);padding:28px 0 60px;font-size:13px;color:var(--muted)}
footer.site a{color:var(--muted);text-decoration:none;margin-right:18px}
footer.site a:hover{color:var(--verm)}
.index-list{display:grid;gap:14px;margin:26px 0 0}
.index-list a{display:block;background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 22px;text-decoration:none;color:inherit}
.index-list a:hover{border-color:var(--verm);transform:translateY(-1px)}
.index-list h2{font-size:18px;margin:0 0 4px;padding:0;border:0}
.index-list .jp{font-size:12px;color:var(--verm);letter-spacing:.08em;margin:0 0 8px}
.index-list p{font-size:14px;color:var(--muted);margin:0}
.index-list .src{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--sage);margin-top:8px}
@media (max-width:600px){.wrap{padding:0 18px}h2.sec{font-size:20px}}
`;

const BRAND_SVG = `<img src="${BASE_PATH}favicon.svg" width="34" height="34" alt="" style="width:34px;height:34px;flex:none;display:block">`;

const OG_ALT = 'Brew-master — a quiet Japanese coffee and matcha brewing simulator with procedural ASMR ambience';

/* Every page carries the same Organization + WebSite nodes, so the @id
 * references in its graph (publisher, isPartOf) resolve on the page itself
 * instead of pointing at nodes that only exist on the home page. */
function withSiteNodes(jsonLd) {
  if (!jsonLd || !Array.isArray(jsonLd['@graph'])) return jsonLd;
  const site = [
    {
      '@type': 'Organization',
      '@id': `${SITE.base}/#organization`,
      name: SITE.name,
      alternateName: SITE.jpName,
      url: `${SITE.base}/`,
      logo: `${SITE.base}/icon-512.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE.base}/#website`,
      url: `${SITE.base}/`,
      name: SITE.name,
      alternateName: ['Brew-master', SITE.jpName],
      inLanguage: 'en',
      publisher: { '@id': `${SITE.base}/#organization` },
    },
  ];
  const have = new Set(jsonLd['@graph'].map((n) => n['@id']));
  return { ...jsonLd, '@graph': [...site.filter((n) => !have.has(n['@id'])), ...jsonLd['@graph']] };
}

function pageShell({ title, description, canonical, jsonLd, body, ogType = 'article' }) {
  jsonLd = withSiteNodes(jsonLd);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/svg+xml" href="${BASE_PATH}favicon.svg">
<link rel="apple-touch-icon" href="${BASE_PATH}apple-touch-icon.png">
<link rel="manifest" href="${BASE_PATH}manifest.webmanifest">
<link rel="sitemap" type="application/xml" href="${BASE_PATH}sitemap.xml">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE.base}/og-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(OG_ALT)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE.base}/og-card.png">
<meta name="twitter:image:alt" content="${esc(OG_ALT)}">
<meta name="theme-color" content="${SAGE}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+JP:wght@300;400;500;600&display=swap" rel="stylesheet">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
<style>${STYLES}</style>
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="${BASE_PATH}">${BRAND_SVG}<span><b>Brew-master</b><span>珈琲職人 · Field Guide</span></span></a>
  <nav class="guide"><a href="${BASE_PATH}">App</a><a href="${BASE_PATH}guides/">All guides</a></nav>
</div></header>
<main>${body}</main>
<footer class="site"><div class="wrap">
  <a href="${BASE_PATH}">Brew-master Studio</a><a href="${BASE_PATH}guides/">Field Guide</a>
  <a href="${BASE_PATH}about/">About</a>
  <a href="${BASE_PATH}ambience/">Ambience</a>
  <a href="${BASE_PATH}sitemap.xml">Sitemap</a>
  <a href="${BASE_PATH}llms.txt">llms.txt</a>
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
        `<a href="${BASE_PATH}guides/${r.slug}/"><b>${esc(r.title)}</b><span>${esc(r.jpTitle)}</span></a>`
    )
    .join('');

  const sources = g.sources || [];
  const sourcesHtml = sources.length
    ? `<section class="sources">
      <h2 class="sec">Sources and references</h2>
      <p class="sources-intro">Every figure in this guide is either a published standard, a published recipe treated as one shop's convention, or read directly from the Brew-master brew profiles. The list below is what it was checked against.</p>
      <ol class="sources-list">
        ${sources
          .map(
            (s) => `<li>
          <a href="${esc(s.url)}" rel="nofollow noopener external" target="_blank">${esc(s.label)}</a>
          <span class="kind">${esc(s.kind)}</span>
          <p>${esc(s.note)}</p>
        </li>`
          )
          .join('\n        ')}
      </ol>
      <p class="sources-note">Recipes are attributed as conventions rather than standards, because published recipes for the same method often disagree — and where they do, this guide says so.</p>
    </section>`
    : '';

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
      <p>Open the Brew-master telemetry console and dial the same numbers live — pressure and flow curves, a timing dial and a ratio dial, all running in your browser with no account and no hardware.</p>
      <a href="${BASE_PATH}">Open Brew-master Studio</a>
    </div>

    ${related ? `<section><h2 class="sec">Related guides</h2><div class="related">${related}</div></section>` : ''}

    ${sourcesHtml}

    <div class="author">
      <b>Written by the ${esc(SITE.name)} bench</b> — an independent, anonymous studio publishing free tools and field guides for Japanese coffee and matcha brewing. Every figure quoted here is either a published standard or read directly from the Brew-master brew profiles.
      <div class="updated">Last updated ${g.dateModified || SITE.updated}</div>
    </div>
  </article>
</div>`;
}

function guideJsonLd(g) {
  const url = `${SITE.base}/guides/${g.slug}/`;
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: g.title,
      description: g.description,
      isPartOf: { '@id': `${SITE.base}/#website` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      datePublished: g.datePublished || SITE.published || SITE.updated,
      dateModified: g.dateModified || SITE.updated,
      // The article body is English. The Japanese title is carried by
      // alternativeHeadline, which signals it without claiming the
      // article itself is available in Japanese — there is no ja
      // translation and no hreflang="ja" alternate.
      inLanguage: 'en',
      publisher: { '@id': `${SITE.base}/#organization` },
      mainEntity: { '@id': `${url}#article` },
    },
    {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: g.title,
      alternativeHeadline: g.jpTitle,
      description: g.description,
      datePublished: g.datePublished || SITE.published || SITE.updated,
      dateModified: g.dateModified || SITE.updated,
      // The article body is English. The Japanese title is carried by
      // alternativeHeadline, which signals it without claiming the
      // article itself is available in Japanese — there is no ja
      // translation and no hreflang="ja" alternate.
      inLanguage: 'en',
      keywords: g.keywords.join(', '),
      author: { '@id': `${SITE.base}/#organization` },
      publisher: { '@id': `${SITE.base}/#organization` },
      image: `${SITE.base}/og-card.png`,
      isPartOf: { '@id': `${url}#webpage` },
      mainEntityOfPage: { '@id': `${url}#webpage` },
      // Attributable sourcing — the references the guide was checked
      // against, exposed as schema.org citation nodes.
      ...(g.sources?.length
        ? {
            citation: g.sources.map((s) => ({
              '@type': 'CreativeWork',
              name: s.label,
              url: s.url,
              description: s.note,
            })),
          }
        : {}),
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Brew-master Studio', item: `${SITE.base}/` },
        { '@type': 'ListItem', position: 2, name: 'Field Guide', item: `${SITE.base}/guides/` },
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
        '@id': `${SITE.base}/#organization`,
        name: SITE.name,
        alternateName: SITE.jpName,
        url: `${SITE.base}/`,
        logo: `${SITE.base}/icon-512.png`,
      },
      ...graph,
    ],
  };
}

/* ---------------------------------------------------------------- write */
mkdirSync(GUIDES_DIR, { recursive: true });

for (const g of GUIDES) {
  const url = `${SITE.base}/guides/${g.slug}/`;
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
    <h1>Coffee and matcha guides from the Brew-master bench</h1>
    <p class="lede">Short, specific, standards-referenced guides on espresso extraction, pour over, matcha and Japanese kissaten brewing.</p>

    <div class="answer">
      <h2>What this is</h2>
      <p>Brew-master is a free browser-based coffee and matcha brewing simulator. The console visualises espresso pressure and flow curves, times pour-over bloom and pours, dials coffee-to-water ratios in grams, and ships kissaten brew profiles from Kyoto, Osaka and Uji. These guides explain what the curves mean and give the reference numbers behind them.</p>
    </div>

    <div class="answer" style="background:#FBFAF7">
      <h2>How these guides are written</h2>
      <p>Every number here is one of three things, and each guide says which: a published standard (the SCA Golden Cup band, the Bluetooth SIG weight characteristic), a published recipe <em>stated as one shop's convention</em>, or a figure read directly from the Brew-master brew profiles. Where published recipes for the same method genuinely disagree — nel drip runs from roughly 1:4 to 1:15 by weight across the recipes we checked — the guide gives the range instead of picking a winner.</p>
      <p>Each guide ends with the list of sources it was checked against, and those sources are marked as schema.org citations. Claims we could not verify are left out rather than smoothed over.</p>
      <p><a href="${BASE_PATH}about/">Read the full methodology</a>, including what the console's telemetry values are — and are not.</p>
    </div>

    <div class="index-list">
      ${GUIDES.map(
        (g) => `<a href="${BASE_PATH}guides/${g.slug}/">
        <h2>${esc(g.title)}</h2>
        <p class="jp">${esc(g.jpTitle)}</p>
        <p>${esc(g.description)}</p>
        ${g.sources?.length ? `<p class="src">${g.sources.length} sources</p>` : ''}</a>`
      ).join('\n      ')}
    </div>

    <div class="cta">
      <h2>Open the console</h2>
      <p>Everything here is testable live. No account, no upload, no hardware required.</p>
      <a href="${BASE_PATH}">Open Brew-master Studio</a>
    </div>

    <div class="related">
      <a href="${BASE_PATH}ambience/">
        <b>A quiet room with procedural coffee ASMR</b>
        <span>Wind through the pines, light rain and the Kyoto cedar room behind the console</span>
      </a>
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
      'Free, standards-referenced guides to espresso pressure and flow curves, coffee-to-water ratios, pour over bloom timing, matcha ratios and kissaten brewing.',
    canonical: `${SITE.base}/guides/`,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${SITE.base}/guides/#webpage`,
          url: `${SITE.base}/guides/`,
          name: 'Coffee & Matcha Field Guide',
          description:
            'Standards-referenced guides to espresso extraction, pour over, matcha and kissaten brewing from Brew-master Studio.',
          isPartOf: { '@id': `${SITE.base}/#website` },
          inLanguage: 'en',
          dateModified: SITE.updated,
          breadcrumb: { '@id': `${SITE.base}/guides/#breadcrumb` },
          hasPart: GUIDES.map((g) => ({
            '@type': 'Article',
            '@id': `${SITE.base}/guides/${g.slug}/#article`,
            headline: g.title,
            url: `${SITE.base}/guides/${g.slug}/`,
          })),
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${SITE.base}/guides/#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Brew-master Studio', item: `${SITE.base}/` },
            { '@type': 'ListItem', position: 2, name: 'Field Guide', item: `${SITE.base}/guides/` },
          ],
        },
      ],
    },
    body: indexBody,
  })
);

/* about + methodology -------------------------------------------------
 * A static page for the things a single-page app cannot express to a
 * crawler or a retrieval system: who publishes this, what the numbers
 * in the console actually are, how a guide is written, and what is
 * deliberately absent. */
const aboutBody = `<div class="wrap">
  <article>
    <p class="eyebrow">About · はじめに</p>
    <h1>About Brew-master and how these guides are written</h1>
    <p class="lede">What the console is, what its numbers are, and the rules the Field Guide follows.</p>

    <div class="answer">
      <h2>Short answer</h2>
      <p>Brew-master Studio is an independent, anonymous workshop publishing free tools and field guides for Japanese coffee and matcha brewing. The console is a brewing simulator: its pressure, flow, temperature and yield values are computed from a selected brew profile, not read from hardware. A Bluetooth scale can be paired where the browser supports Web Bluetooth, and the console then shows that scale's live weight readings and says so. The guides are written from published standards and published recipes, and every guide lists the sources it was checked against.</p>
    </div>

    <section><h2 class="sec">What the console actually does</h2>
      <ul>
        <li><strong>Espresso pressure and flow curves.</strong> Pressure in bar and flow in ml/s are plotted against time, using the curve points defined for each brew profile in the console.</li>
        <li><strong>A timing dial.</strong> Total brew time, bloom duration, brew temperature and dose, on one dial.</li>
        <li><strong>A ratio dial.</strong> Set a dose and a ratio and the water target in grams is shown alongside it. Target yield is dose × ratio.</li>
        <li><strong>Brew profiles.</strong> Six kissaten and espresso profiles — Kyoto Var. 9-Bar, Kyoto Nel Drip, Uji Matcha Koicha, Osaka 6-Bar Lever, Kyoto Syphon Vacuum and Hojicha Microfoam — each with its own dose, ratio, time, temperature and curve.</li>
        <li><strong>Procedural audio.</strong> Grinder, extraction and ambience sounds are synthesised in the browser with the Web Audio API. Nothing is streamed and no audio file is downloaded.</li>
        <li><strong>A tasting card.</strong> A shareable PNG of the shot you just logged, rendered on a canvas in the browser.</li>
      </ul>
    </section>

    <section><h2 class="sec">What the numbers are not</h2>
      <p>This matters more than it might seem, because "telemetry" invites the opposite assumption.</p>
      <ul>
        <li><strong>Not sensor readings.</strong> Pressure, flow, temperature and yield are generated from the selected profile by a deterministic model. They are realistic, and they are simulated.</li>
        <li><strong>Not an extraction measurement.</strong> The extraction yield and total dissolved solids shown are estimates derived from dose, ratio, time, temperature, grind and pressure. They are not measured from the beverage.</li>
        <li><strong>Not a substitute for a shot.</strong> The console helps you understand a curve and hold a recipe constant. Only a real cup tells you how it tastes.</li>
      </ul>
      <p>The one exception is the scale. When a Bluetooth scale is paired and streaming, its weight is a genuine hardware reading, and the console distinguishes that case from the simulated one in the interface.</p>
    </section>

    <section><h2 class="sec">How a guide is written</h2>
      <ol>
        <li><strong>Every figure is one of three kinds, and the guide says which.</strong> A published standard, a published recipe treated as one shop's convention, or a value read from a Brew-master brew profile.</li>
        <li><strong>Where recipes disagree, the guide gives the range.</strong> Nel drip has no governing standard: published recipes run from roughly 1:4 to 1:15 by weight and from about 2:40 to 4:30 in total time. A guide that picked one and called it <em>the</em> ratio would be wrong, so these guides state the spread and name the shops.</li>
        <li><strong>Universal thresholds become comparisons.</strong> "Below 2 ml/s" depends on your brewer, dose and filter. The guides point at a change against your own last brew instead.</li>
        <li><strong>Unverified claims are left out.</strong> A number nobody can source does not get published, even when it would round out a table.</li>
        <li><strong>Sources are listed and cited.</strong> Each guide ends with the pages it was checked against, marked as schema.org citation nodes so the provenance travels with the page.</li>
      </ol>
    </section>

    <section><h2 class="sec">Where the numbers come from</h2>
      <p>The six brew profiles are defined in one place, in the console's own data file, and the guides quote those values directly. The published anchors are the Specialty Coffee Association's Golden Cup band of 55 g per litre of water within ±10 percent, the Bluetooth SIG's Weight Measurement characteristic, and the recipe pages named in each guide's source list. Nothing else is treated as a standard.</p>
    </section>

    <section><h2 class="sec">What this site does not do</h2>
      <ul>
        <li>No account, no login, no email capture, no analytics, no advertising and no trackers.</li>
        <li>No uploaded data and no server-side processing. Everything runs in your browser.</li>
        <li>No paywall on the guides or the console. The optional donation page is clearly marked as not yet live.</li>
        <li>No rankings, traffic figures, award claims or user counts, because none are measured.</li>
      </ul>
    </section>

    <section><h2 class="sec">Corrections</h2>
      <p>Something wrong here is worth reporting. The repository is public and every claim in the guides can be traced to a source in its reference list, so a correction can be checked against the same pages rather than argued from memory.</p>
    </section>

    <div class="cta">
      <h2>Read the guides</h2>
      <p>Five short, sourced guides on espresso extraction, ratios, pour over, matcha and Japanese kissaten brewing.</p>
      <a href="${BASE_PATH}guides/">Open the Field Guide</a>
    </div>

    <div class="author">
      <b>Published by ${esc(SITE.name)}</b> — an independent, anonymous studio.
      <div class="updated">Last updated ${SITE.updated}</div>
    </div>
  </article>
</div>`;

const aboutDir = join(PUBLIC, 'about');
mkdirSync(aboutDir, { recursive: true });
writeFileSync(
  join(aboutDir, 'index.html'),
  pageShell({
    title: `About Brew-master — How the Console and Field Guides Work | ${SITE.name}`,
    description:
      'What Brew-master Studio is, what the console values actually are, how the Field Guide sources its figures, and what this site does not do.',
    canonical: `${SITE.base}/about/`,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'AboutPage',
          '@id': `${SITE.base}/about/#webpage`,
          url: `${SITE.base}/about/`,
          name: 'About Brew-master and how these guides are written',
          description:
            'What Brew-master Studio is, what the console telemetry values are, how the Field Guide sources its figures, and what this site does not do.',
          isPartOf: { '@id': `${SITE.base}/#website` },
          inLanguage: 'en',
          dateModified: SITE.updated,
          mainEntity: { '@id': `${SITE.base}/#organization` },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${SITE.base}/about/#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Brew-master Studio', item: `${SITE.base}/` },
            { '@type': 'ListItem', position: 2, name: 'About', item: `${SITE.base}/about/` },
          ],
        },
      ],
    },
    body: aboutBody,
  })
);


/* ambience -------------------------------------------------------------
 * The one intent with no existing coverage: coffee ASMR and Japanese
 * cafe ambience. It is built from the real sound engine in
 * src/audio/soundEngine.ts — the modes, the one-shots and the room
 * reverb that actually exist — not from keywords. */
const ambienceBody = `<div class="wrap">
  <article>
    <p class="eyebrow">Ambience · 店内音</p>
    <h1>A quiet room with procedural coffee ASMR</h1>
    <p class="lede">The soundscape behind the console is not a recording. Grinder burrs, water, steam, the hanko stamp, wind through the pines and light rain are all synthesised in the browser as you listen — so the room loads instantly, works with no connection, and never loops audibly.</p>

    <div class="answer">
      <h2>Short answer</h2>
      <p>There is no audio file anywhere in this project. Every sound is built at run time from oscillators, filtered noise and a generated impulse response, using the browser's Web Audio API. That is why the coffee ASMR, the Japanese cafe ambience and the brewing sounds are all part of one instrument — and why each of them answers to the volume, crispness and room-reverb controls in the console.</p>
    </div>

    <h2 class="sec">Two ambience beds</h2>
    <p>The console carries two continuous room beds. Both are built from a looped pink-noise buffer, so they sit under the brewing sounds instead of competing with them.</p>

    <h3>Matsukaze · 松風 — wind through the pines</h3>
    <p>Pink noise pushed through a band-pass filter at 620 Hz, which hollows it out into a low, moving rush rather than a hiss. It is the sound of air moving through conifers, and it is the bed the evening setting uses.</p>

    <h3>Amaoto · 雨音 — light rain</h3>
    <p>The same pink noise under a low-pass at 1850 Hz, with individual droplets layered on top: short sine tones between 680 and 1100 Hz, dropped at irregular intervals so no two passes of the rain sound the same. It is a fine, close rain — the kind that makes a small room feel warmer.</p>

    <h2 class="sec">Six brewing sounds</h2>
    <p>Each brew mode drives its own running sound for the length of the shot, so the audio and the pressure curve are describing the same brew rather than two unrelated things.</p>
    <div class="tw">
      <table>
        <thead><tr><th>Mode</th><th>What it is</th><th>Where it comes from</th></tr></thead>
        <tbody>
          <tr><th>Espresso</th><td>The pump and the shot</td><td>Machine noise and extraction under pressure</td></tr>
          <tr><th>Lever</th><td>The Osaka 6-bar lever</td><td>A slower pull, with the lever's own cadence</td></tr>
          <tr><th>Pour over</th><td>Water into the bed</td><td>A filtered pour with the bloom underneath it</td></tr>
          <tr><th>Matcha</th><td>Whisking the bowl</td><td>The dry rattle of the chasen against the bowl</td></tr>
          <tr><th>Syphon</th><td>Vacuum brewing</td><td>The low draw of water through the chamber</td></tr>
          <tr><th>Steam</th><td>The wand</td><td>Steam and the purge at the end of a shot</td></tr>
        </tbody>
      </table>
    </div>

    <h2 class="sec">The small sounds</h2>
    <p>The console is mostly tactile, and the tactility is mostly audible. These are the one-shots that fire as you use it:</p>
    <ul>
      <li><strong>Mechanical click</strong> — every button press, pitched by how hard you hit it.</li>
      <li><strong>Soft tap</strong> — the lighter touch used on the secondary controls.</li>
      <li><strong>Dial tick</strong> — a detent on the rotary dial, following its own position.</li>
      <li><strong>Arc slide</strong> — the sound of a control travelling round its arc.</li>
      <li><strong>Machine select</strong> — the thunk of choosing an equipment profile.</li>
      <li><strong>Grinder burr</strong> — the grind, with a duration and a micron setting.</li>
      <li><strong>Water pour</strong> and <strong>steam purge</strong> — the kettle and the wand.</li>
      <li><strong>Rin chime</strong> — the small bowl chime on the counter.</li>
      <li><strong>Shishi-odoshi</strong> — the bamboo fountain, knocking on its own schedule.</li>
      <li><strong>Hanko stamp</strong> — the vermilion seal, stamped when a tasting card is issued.</li>
    </ul>

    <h2 class="sec">The room around it</h2>
    <p>Everything above is played into a generated impulse response — a synthetic Kyoto cedar room, built at run time rather than sampled. Its length and decay are what turn a dry click into a click in a room. You can hear that room change: the console exposes <strong>volume</strong>, <strong>crispness</strong> and <strong>room reverb</strong> as live controls, and the sound follows them as you drag.</p>
    <p>Alongside the audio, the console offers the three <strong>komorebi</strong> light settings — <em>morning</em>, <em>dusk</em> and <em>night</em> — the same 間-lit progression of a counter moving through the evening.</p>

    <aside class="note">
      <strong>Why it is synthesised rather than sampled</strong>
      <p>Recorded ambience loops have two problems: they have to be downloaded, and they repeat. A synthesised room costs nothing to load, has no loop point to notice, and can respond continuously to the controls instead of playing back a fixed take. It also means the whole atmosphere works with no network connection at all.</p>
    </aside>

    <div class="cta">
      <h2>Open the console</h2>
      <p>The ambience is only half of it — the brewing, the curves and the dials are in the same room. No account, no upload, no hardware required.</p>
      <a href="${BASE_PATH}">Open Brew-master Studio</a>
    </div>

    <div class="related">
      <a href="${BASE_PATH}guides/espresso-pressure-flow-curve/">
        <b>Espresso Pressure and Flow Curve</b>
        <span>How to read and dial in your shot</span>
      </a>
      <a href="${BASE_PATH}guides/kissaten-brew-methods/">
        <b>Japanese Kissaten Brew Methods</b>
        <span>Nel drip, siphon, lever and hojicha</span>
      </a>
      <a href="${BASE_PATH}about/">
        <b>About the console</b>
        <span>What the numbers are, and what they are not</span>
      </a>
    </div>

    <div class="author">
      <b>Published by ${esc(SITE.name)}</b> — an independent, anonymous studio.
      <div class="updated">Last updated ${SITE.updated}</div>
    </div>
  </article>
</div>`;

const ambienceDir = join(PUBLIC, 'ambience');
mkdirSync(ambienceDir, { recursive: true });
writeFileSync(
  join(ambienceDir, 'index.html'),
  pageShell({
    title: `Coffee ASMR & Japanese Cafe Ambience | ${SITE.name}`,
    description:
      'Japanese cafe ambience and coffee ASMR generated live in the browser: wind through the pines, light rain, grinder burrs and a Kyoto cedar room reverb.',
    canonical: `${SITE.base}/ambience/`,
    ogType: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${SITE.base}/ambience/#webpage`,
          url: `${SITE.base}/ambience/`,
          name: 'A quiet room with procedural coffee ASMR',
          description:
            'The Japanese cafe ambience and coffee ASMR behind the Brew-master console, generated live in the browser with the Web Audio API.',
          isPartOf: { '@id': `${SITE.base}/#website` },
          inLanguage: 'en',
          dateModified: SITE.updated,
          mainEntity: { '@id': `${SITE.base}/#app` },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${SITE.base}/ambience/#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: SITE.name, item: `${SITE.base}/` },
            { '@type': 'ListItem', position: 2, name: 'Ambience', item: `${SITE.base}/ambience/` },
          ],
        },
      ],
    },
    body: ambienceBody,
  })
);

/* sitemap */
const urls = [
  { loc: `${SITE.base}/`, priority: '1.0', freq: 'weekly' },
  { loc: `${SITE.base}/guides/`, priority: '0.8', freq: 'weekly' },
  { loc: `${SITE.base}/about/`, priority: '0.5', freq: 'monthly' },
  { loc: `${SITE.base}/ambience/`, priority: '0.7', freq: 'monthly' },
  ...GUIDES.map((g) => ({
    loc: `${SITE.base}/guides/${g.slug}/`,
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
  `# Brew-master Studio\nUser-agent: *\nAllow: /\n\nDisallow: /dist/\n\nSitemap: ${SITE.base}/sitemap.xml\n`
);

/* llms.txt — a plain-markdown index for AI retrieval systems.
 * Unlike llms-full.txt (which would duplicate the whole site), this
 * points at the canonical, attributable source of each answer. */
const llmsTxt = `# Brew-master Studio

> ${SITE.tagline}. A free, browser-based console for espresso pressure and flow curves, pour-over bloom timing, coffee-to-water ratios, matcha preparation, Japanese kissaten brew profiles and procedural coffee ASMR. No account, no upload, no paywall.

${SITE.name} publishes short, sourced field guides alongside an interactive coffee and matcha brewing simulator. Every figure in the guides is either a published standard, a published recipe stated as one shop's convention, or read directly from the console's own brew profiles — and each guide lists what it was checked against.

## Guides

${GUIDES.map(
  (g) => `- [${g.title}](${SITE.base}/guides/${g.slug}/): ${g.description}`
).join('\n')}

## About this site

- [About Brew-master and how these guides are written](${SITE.base}/about/): what the console's telemetry values actually are, the rules every guide follows, where the numbers come from, and what this site deliberately does not do.
- [A quiet room with procedural coffee ASMR](${SITE.base}/ambience/): the Japanese cafe ambience behind the console — wind through the pines, light rain, grinder burrs, water, steam and a Kyoto cedar room reverb, all synthesised in the browser with the Web Audio API.

## Interactive console

- [Open Brew-master Studio](${SITE.base}/): espresso pressure and flow curves, a pour-over bloom and temperature dial, a coffee-to-water ratio dial with gram targets, and matcha usucha/koicha plus kissaten brew profiles. All values are generated by a built-in simulation of the shot, so no hardware is required; a Bluetooth scale can be paired where the browser supports Web Bluetooth.

## Conventions used across the guides

- Ratios are written coffee-first: 1:16 means 1 g of coffee to 16 g of water.
- Where published recipes for the same method disagree, the guide states the range and frames each figure as a convention rather than a rule. Nel drip in particular has no governing standard.
- Temperature is given in Celsius, mass in grams, pressure in bar, flow in ml/s.
- Profile figures (dose, ratio, time, temperature, output) are read from the Brew-master brew profiles and are consistent with the console.

## Notes

- The guides are the canonical, citable version of this site's reference material.
- There is no login, paywall, or user data collection.
`;

writeFileSync(join(PUBLIC, 'llms.txt'), llmsTxt);

/* 404 page — generated so it can honour a non-root BASE_PATH */
const notFoundTemplate = readFileSync(join(ROOT, 'scripts', '404-page.html'), 'utf8');
writeFileSync(
  join(PUBLIC, '404.html'),
  notFoundTemplate.replaceAll('__BASE__', BASE_PATH)
);

console.log(
  `[seo] ${GUIDES.length} guides + index written · sitemap (${urls.length} urls) · robots.txt · 404 (base=${BASE_PATH})`
);
