# KISSA-01 · SEO & Search Growth Strategy

**Owner:** KISSA-01 Studio · **Updated:** 2026-11-18 · **Status:** Phase 1 shipped

---

## 0. The honest diagnosis first

Before keywords: the site as it stood had **no SEO surface at all**.

| Check | Before | After (shipped) |
|---|---|---|
| Crawlable text in `<body>` | **0 bytes** — only `<div id="root">` | `<noscript>` fallback + 6 static HTML pages |
| `robots.txt` | missing | present, points to sitemap |
| `sitemap.xml` | missing | 7 URLs, `lastmod` + priority |
| JSON-LD structured data | none | WebApplication, Organization, FAQPage, Article, HowTo, BreadcrumbList, CollectionPage |
| Canonical URL | missing | on every page |
| `<meta name="robots">` | missing | present |
| Open Graph completeness | title/desc/image only | + site_name, locale, url, image:width/height/alt |
| Critical-path bytes in `index.html` | 12,816 (83% was an inline SVG favicon) | 12,197, favicon moved to `/favicon.svg` |

A client-side React SPA with an empty `<body>` is, to a crawler, **a blank page**. Everything
below assumes that is now fixed; it was the binding constraint, not keywords.

---

## 1. What Google actually prioritises in 2026

Sources: [1](https://beardynerd.com/geo/google-ranking-factors-2026/),
[2](https://wellows.com/blog/google-ai-overviews-ranking-factors/),
[3](https://www.rankinaioverview.com/blog/rank-in-google-ai-overviews),
[4](https://www.medienstuermer.de/en/blog/google-ranking-factors-2026-what-has-really-changed/),
[5](https://turboaudit.ai/ai-search-ranking-factors).

### The single biggest change: it is now *citation*, not *click*

- AI Overviews appear on **~50% of queries**, and **~83% of AIO searches end without a click**.
- Organic CTR on an AIO query drops from ~1.76% to ~0.61% — a **61% fall**.
- But pages **cited inside** the AIO earn **35% more organic clicks** and up to **91% more paid clicks**.
- **47% of AIO citations come from pages not ranking in the top 5.** Position alone no longer guarantees visibility.

> **Implication:** the target is not "rank #1". It is "be the sentence Google quotes".

### The ranking signals that matter, with the numbers

| Signal | Strength | What it means for us |
|---|---|---|
| **Semantic completeness** | r = 0.87 | Pages scoring >8.5/10 cited **4.2×** more often. Answer fully, self-containedly, in the first 100 words. |
| **Multi-modal content** | r = 0.92 | Pages mixing text + tables + images cited **156–317%** more often. Every guide has a comparison table. |
| **E-E-A-T** | r = 0.81 | **96%** of AIO citations come from strong-E-E-A-T sources. Trust is the foundation; without it nothing else counts. |
| **Entity density** | r = 0.76 | Pages naming **15+ recognised entities** are **4.8×** more likely to be selected. |
| **Structured data** | +73% | Selection rate boost. Note: schema alone is **not** a ranking booster (−4.6% in one AIO DiD study) — it buys machine readability, not rank. |
| **Freshness** | — | **23%** of featured content is under 30 days old. |
| **Domain authority** | r = 0.18 | **Collapsed.** A brand-new site can compete on content quality alone. This is good news for us. |
| **Brand search volume** | r = 0.334 | The **strongest single predictor** of AI citations — stronger than backlinks. Brand consistency is a ranking factor, not just a marketing one. |
| **Core Web Vitals 2.0** | — | INP and VSI now in the score. |

### Cross-engine citation behaviour

| Engine | Cites per response | Prioritises |
|---|---|---|
| Google AI Overviews | ~4–5 | E-E-A-T + machine accessibility |
| ChatGPT | ~15 | Authority + structure (tables, lists) |
| Perplexity | ~8–21 | Freshness + citation depth |
| Gemini | ~3 | E-E-A-T + entities |
| Bing / Copilot | — | Structured markup + defined entities |

**Plan:** optimise once for structure + entities + freshness; that single corpus serves all five.

### The 2026 content checklist, derived

1. **Answer first.** 40–80 words that answer the query completely, before any preamble.
2. **Tables.** Comparison tables convert to citations far more reliably than prose.
3. **Numbered lists** for procedures.
4. **Real numbers with units.** Vague copy is not cited.
5. **Named entities.** SCA, Ippodo, World Brewer's Cup, Tetsu Kasuya, Kyoto, Osaka, Uji, V60, Kalita, Chemex.
6. **Freshness signals.** Visible "last updated", accurate `dateModified`.
7. **Structured data** matching the visible content exactly.
8. **Internal linking** with descriptive anchor text.
9. **A real author/entity** with a bio page — the E-E-A-T floor.
10. **Zero-jank UX.** INP is a ranking signal and the app already targets zero-lag.

---

## 2. Keyword research — what people actually type

Derived from live SERP analysis of the competing pages, the tools they rank, and the
product's own domain. Grouped by intent, because Google matches **intent**, not keywords.

### 2.1 Head terms — high volume, essentially unwinnable

| Query | Intent | Competition | Our stance |
|---|---|---|---|
| coffee ratio calculator | tool | **Very high** — Brewfecto, brewculator.com, 4calculators, BeanBook, Timer.Coffee all own it | Do not fight. Be present, don't chase. |
| coffee to water ratio | informational + tool | Very high | Same — we ship the table, not the fight. |
| coffee timer | tool | Very high | Skip. |
| espresso extraction | informational | High | **Partial** — our curve angle differentiates. |
| best coffee app | comparison | Very high | Skip the head, win the long tail. |

**Reality check:** these incumbents have years of domain authority and thousands of
backlinks. Beating them on a single page is not realistic and is not where the value is.
They also *already rank well*, so we should not waste effort.

### 2.2 Mid terms — winnable with real content

| Query | Why we can win |
|---|---|
| espresso pressure profile | Almost no web tool lets you *shape* a profile |
| espresso flow rate chart | Nobody draws bar + ml/s on one axis with annotated landmarks |
| extraction curve coffee | Competitors show tables; we show curves |
| how to dial in espresso | Our "two-second rule" is a genuinely citable heuristic |
| espresso shot timing chart | Visual-first answers get cited |
| pour over bloom ratio | Straightforward + we have the timings |
| coffee TDS calculator | We publish EY% and TDS% bands from SCA |
| what temperature for matcha | Matcha-specific, low competition, high intent |
| usucha vs koicha | Low competition, clear table, obvious FAQ |

### 2.3 Long tail + niche — **this is the moat**

Nobody is competing here, and these convert to app usage.

| Query | Product fit |
|---|---|
| kissaten coffee | The entire brand premise |
| japanese pour over technique | Nel drip, flannel filtration |
| kyoto coffee shop / kyoto coffee | Regional, matching the brand |
| japanese espresso pressure profile | Our Kyoto Var. 9-Bar + Osaka lever |
| espresso curve simulator | **Directly the app** |
| extraction curve visualizer | Directly the app |
| brewing curve simulator | Directly the app |
| coffee telemetry | Directly the app — and it is a *category* we can own |
| espresso pressure profile simulator | Directly the app |
| brewing profile editor | Directly the app (custom curves) |
| matcha koicha ratio | Specific, winnable |
| how to make hojicha latte | Our hojicha microfoam profile |
| siphon coffee / nel drip | Methods we ship |
| 4:6 method recipe | Our pour schedule covers it |

### 2.4 Question-form queries — the highest-converting long tail

These map directly onto our FAQ blocks, and **FAQPage schema is the single highest-leverage
schema type for AIO citation.**

| Question | Guide |
|---|---|
| How much coffee per cup? | Coffee to Water Ratio |
| How many tablespoons of coffee per cup? | Coffee to Water Ratio |
| What is the golden ratio for coffee? | Coffee to Water Ratio |
| What ratio should I use for pour over? | Coffee to Water Ratio |
| How long should the coffee bloom? | Bloom & Pours |
| How much water for the bloom? | Bloom & Pours |
| How long does a V60 take? | Bloom & Pours |
| What is the 4:6 method? | Bloom & Pours |
| Why is my pour over flowing too fast? | Bloom & Pours |
| What is an espresso pressure profile? | Espresso Curves |
| What flow rate should espresso have? | Espresso Curves |
| How do I read an espresso extraction curve? | Espresso Curves |
| Why does my espresso pressure spike? | Espresso Curves |
| What pressure should espresso be at? | Espresso Curves |
| What is the matcha to water ratio? | Matcha |
| What temperature should matcha water be? | Matcha |
| Why is my matcha bitter? | Matcha |
| How much matcha do I use per cup? | Matcha |
| How long should I whisk matcha? | Matcha |
| What is the difference between usucha and koicha? | Matcha |
| What is a kissaten? | Kissaten Methods |
| What is nel drip? | Kissaten Methods |
| How does a siphon coffee maker work? | Kissaten Methods |
| Why is Japanese drip coffee weaker than Western pour over? | Kissaten Methods |
| Can I make kissaten-style coffee at home? | Kissaten Methods |
| What temperature is best for hojicha? | Kissaten Methods |

**30 questions, all answered with a schema-marked, quotable answer.** That is 30 shots at
being the cited source.

---

## 3. What shipped (Phase 1)

### 3.1 The static content layer — `public/guides/`

Six new crawlable HTML pages, generated from one content source of truth.

| Path | Targets |
|---|---|
| `/guides/espresso-pressure-flow-curve/` | espresso pressure profile, flow rate chart, dial in espresso |
| `/guides/coffee-to-water-ratio/` | coffee to water ratio, brew ratio, coffee per cup, golden ratio |
| `/guides/pour-over-bloom-and-pours/` | pour over timer, bloom ratio, V60 recipe, 4:6 method |
| `/guides/matcha-usucha-koicha-ratio/` | matcha ratio, usucha vs koicha, matcha temperature |
| `/guides/kissaten-brew-methods/` | kissaten coffee, japanese pour over, nel drip, siphon |
| `/guides/` | CollectionPage + hub linking to all five |

Each page carries: answer-first summary block, H2/H3 hierarchy, comparison tables,
numbered procedures, a visible author block, a "last updated" date, related-guide
internal links with descriptive anchors, and a CTA back into the app.

**Content integrity rule:** every number in the guides is either a published standard
(SCA Golden Cup 55 g/L ±10%, EY 18–22%, TDS 1.15–1.45%; Ippodo usucha 2 g/60 ml and
koicha 4 g/30 ml; Tetsu Kasuya's 4:6 method) or read straight out of
`src/data/kissaData.ts` (dose, ratio, temperature, bloom, target pressure, yield, and
every curve point). Nothing is invented filler — which matters, because both Google and
LLM retrievers downweight content that cannot be checked.

### 3.2 Structured data

`WebApplication` + `Organization` + `FAQPage` on the app; `Article` + `HowTo` +
`FAQPage` + `BreadcrumbList` on each guide; `CollectionPage` on the hub. Every schema
block mirrors visible page content exactly.

### 3.3 Technical hygiene

- `robots.txt` + `sitemap.xml` (7 URLs, `lastmod`, priority, changefreq).
- Canonical on every page; `hreflang` `x-default` + `en` on the app.
- Complete OG/Twitter tags including `image:alt` (a ranking input for image search).
- Favicon moved from a 10.6 kB inline data URI to `/favicon.svg` — the inline copy was
  83% of the critical-path HTML.
- `<noscript>` fallback: a real, readable summary plus links to every guide. This is what
  a no-JS crawler and a social-preview scraper actually see.
- A slim **Field Guide strip** inside the app linking to all five guides, for internal
  linking and for real users.
- `npm run build` now runs `scripts/build-seo.mjs` first (`prebuild`), so guides and
  sitemap can never drift from the source content.

---

## 4. Phase 2 — not yet done

Ordered by expected traffic per unit of effort.

### P2.1 An `/about` + `/contact` + author page — **do this first**
E-E-A-T is the foundation and 96% of AIO citations come from strong-E-E-A-T sources.
Trust requires: HTTPS (done), a real author or studio identity, contact details, and a
transparent "how we source our numbers" page. **Right now there is no entity page at all.**
The user's legal name must stay private — use the studio alias consistently.

### P2.2 Entity consolidation
One canonical `Organization` node reused on every page (already implemented as
`#organization`), plus `sameAs` links to whatever social profiles get created. Entity
density is the r = 0.76 lever.

### P2.3 More long-tail guides (target: 15–25 pages)
Highest-value next, in order:
1. *Espresso dose calculator — 18 g, what yield?* (head-adjacent, tool intent)
2. *Coffee bloom science — why CO2 matters* (freshness + depth)
3. *SCA Golden Cup standard explained* (entity-rich: SCA, Golden Cup, EY, TDS)
4. *Water temperature by roast — the full table*
5. *Grind size and microns — a practical chart*
6. *Japanese drip vs Western pour over — a real comparison*
7. *Kyoto and Uji water — what actually differs*
8. *Hoji roasts vs kouji — the 2025–26 matcha wave* ← **freshness window, low competition**

### P2.4 Core Web Vitals 2.0 — INP and VSI
The app is already zero-lag by design, but two things need measurement:
- **INP**: the dial drag, the curve canvas, and the toast all mutate DOM. Verify p75 INP
  under 200 ms on a mid-range Android, not just a desktop.
- **VSI / LCP**: the Google Fonts stylesheet is render-blocking. `preconnect` is there, but
  consider `font-display: swap` (already set) plus self-hosting the three families, or
  dropping `DotGothic16` to a subsetted local file.
- The curve card canvas should be measured under the new layout.

### P2.5 Off-page and brand search
Brand search volume is the strongest AI-citation predictor (r = 0.334), and backlinks
matter for classical ranking:
- A GitHub repo for the app with a real README and a link back (developer audiences).
- Submit the app to the coffee-app roundup articles already ranking — *Home Grounds*
  "Best Coffee Apps", *Blackout Coffee* "7 Free Tools for Better Brewing", the
  BeanBook and Brewfecto tool directories. These are exactly the pages our long tail
  targets, and their "best apps" lists are the highest-value links available.
- Consistent naming everywhere: **KISSA-01 Studio**, 喫茶零壱, "Japanese Coffee & Matcha
  Telemetry Lab". The same three strings, never variations.

### P2.6 Measurement (do this before writing more content)
- Search Console: submit `sitemap.xml`, monitor the guide set's impressions and which
  queries trigger AI Overviews.
- **Brand search volume** tracked weekly — it is the leading indicator.
- A `sitemap`-driven check that every guide still returns 200 and still has valid schema.
- Track AIO citation rate per guide, not just rank.

---

## 5. What will *not* work

- **Programmatic SEO** — generating hundreds of near-duplicate ratio pages. Google has
  explicitly downweighted mass-produced AI content that lacks first-hand experience.
- **Chasing the head term.** `coffee ratio calculator` is owned by entrenched tools with
  better domain authority and more pages. We win the long tail and the niche.
- **Changing the tagline or the domain.** Brand search volume is r = 0.334 for AI
  citations; a rename now resets that to zero.
- **Hiding content behind a login or an interaction.** Keep every guide public and static.

---

## 6. Files

| Path | Purpose |
|---|---|
| `scripts/seo-content.mjs` | Single source of truth for all guide content + FAQ + HowTo |
| `scripts/build-seo.mjs` | Renders guides, index, sitemap, robots into `public/` |
| `public/guides/**/index.html` | Generated crawlable pages |
| `public/sitemap.xml`, `public/robots.txt` | Generated |
| `index.html` | Canonical, robots meta, full OG/Twitter, JSON-LD graph, `<noscript>` fallback |
| `src/App.tsx` | Field Guide strip (internal links) |
| `npm run seo` | Regenerate without a full build |

---

## 7. Related documents

- `01-zero-cost-monetization-strategies.md` — support stack, Buy Me a Coffee fees
- `02-ip-and-brand-safety-checklist.md` — brand/IP lineage (**currently stale — describes
  the rejected "Gate in the Cup" mark as live; must be rewritten once the logo is locked**)
