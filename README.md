# Brew-master — 珈琲職人

**Japanese Coffee ASMR & Brewing Simulator.** A tactile, zero-latency brewing console with a
built-in Kyoto-cedar ASMR room, a canvas-drawn pressure/flow curve, and a shareable
Tasting Card export.

Built with **Vite + React + TypeScript + Tailwind**. Zero backend, zero runtime cost,
fully offline-capable as a PWA.

---

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # runs prebuild → SEO generation → tsc → vite build
npm run preview
```

`npm run build` triggers `prebuild`, which runs `scripts/build-seo.mjs` to render the
static Field Guide layer into `public/` before Vite bundles the app.

```bash
npm run check:secrets   # guard: no credentials or personal data committed
npm run preflight       # validate dist/ against hosting-provider rules
npm run verify          # secrets scan → typecheck → build → preflight
```

### No secrets, ever

Brew-master has **no backend**, so it needs no API keys, no tokens and no `.env`
values to build or run. `scripts/check-no-secrets.mjs` enforces that on every
push via CI: it scans for cloud/GitHub/Stripe/Razorpay credentials, private
keys, PAN/Aadhaar/card numbers, phone numbers and personal email addresses,
and fails the build if it finds any.

If a deploy ever asks you for a secret, something is wrong.

### Deploying

This is a **static site** — no server, no database, **$0 to host**.

| Guide | Contents |
| :--- | :--- |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | Full runbook — platform comparison, DNS, pre-launch checklist, verification, rollback |
| [`docs/CLOUDFLARE.md`](./docs/CLOUDFLARE.md) | Cloudflare Pages settings, env vars, and a failure-mode table |
| [`docs/GITHUB-PAGES.md`](./docs/GITHUB-PAGES.md) | GitHub Pages project-site setup |

Quick version (Cloudflare Pages):

| Setting | Value |
| :--- | :--- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Env vars | `NODE_VERSION=20`, `SITE_ORIGIN=https://your-domain` |

> **Do not add an SPA rewrite** (`/* /index.html`). This app has no client-side
> router, and that rule would shadow every page under `/guides/`.
> `npm run preflight` fails the build if one is ever added.

`npm run preflight` validates the built output before you deploy: canonical
and sitemap origins, guide JSON-LD, **every absolute link resolving to a real
file**, the manifest's icon and scope paths, `llms.txt` coverage, root-absolute
routes inside the bundled JS, the presence of `_headers`, and the absence of a
catch-all rewrite. A broken build fails locally in seconds instead of in
production.

`npm run verify` runs the secrets scan, the BLE parser tests, the type check,
the build and the preflight in one go.

## What's in here

| Path | Purpose |
| :--- | :--- |
| `src/components/` | Console UI — brewing dial, curve canvas, tasting card, settings |
| `src/data/kissaData.ts` | Brew profiles, equipment, bean records, support-page config |
| `src/audio/soundEngine.ts` | **Locked.** Web Audio ASMR engine. Do not alter — see below |
| `src/audio/soundEngine.safe-checkpoint.ts.bak` | Byte-identical checkpoint of the above |
| `src/lib/bleScale.ts` | Web Bluetooth client — subscribes to the scale's weight characteristic |
| `scripts/seo-content.mjs` | Source content for the five Field Guides, plus the source catalogue |
| `scripts/build-seo.mjs` | Renders guides, hub, about page, `sitemap.xml`, `robots.txt`, `llms.txt`, JSON-LD |
| `scripts/site-config.mjs` | Single source of truth for `SITE_ORIGIN` / `BASE_PATH` / content date |
| `scripts/check-no-secrets.mjs` | CI guard — fails on any credential or personal datum |
| `scripts/test-ble-parsers.mjs` | Unit tests for the BLE weight parsers |
| `src/lib/brewStages.ts` | Stage boundaries shown on the dial during a brew |
| `scripts/test-brew-stages.mjs` | Unit tests for those boundaries across every brew time and bloom time |
| `public/guides/` | Generated crawlable pages (do not hand-edit) |
| `public/about/` | Generated methodology page (do not hand-edit) |
| `public/_headers` | Per-route cache + security headers (Cloudflare Pages) |
| `public/404.html` | Branded not-found page |
| `docs/DEPLOYMENT.md` | Full deployment runbook |
| `.github/workflows/ci.yml` | Secrets scan → typecheck → build on every push |

## Architecture notes

- **Telemetry is generated, and the product says so.** The console's pressure, flow,
  temperature and yield are computed from the selected brew profile, not read from
  hardware. The UI labels the simulation, the guides say it, and `/about/` explains it.
  The one exception is a paired Bluetooth scale, whose weight *is* a live hardware
  reading — `src/lib/bleScale.ts` subscribes to the SIG Weight Measurement
  characteristic (0x2A9D) and the common vendor 0xFFE1 transport. Do not let a
  simulated value reach a readout labelled as a measurement.
- **Every guide figure is traceable.** `scripts/seo-content.mjs` holds a catalogue of
  sources that were actually fetched and read. A guide's `sources` array renders as a
  visible reference list and as schema.org citation nodes. Published recipes are
  framed as one shop's convention, not as standards, and where they conflict the guide
  gives the range.
- **The console is the product.** It is deliberately ad-free and stays that way — it is
  the artefact people screenshot and share. Any monetisation lives on the static guides.
- **No payment processing in-app.** Support is an optional link to a *hosted* payment
  page (Razorpay). No checkout script, no API keys, no secrets in the bundle. The support
  button stays a muted "coming soon" until a tested public URL is set in
  `src/data/kissaData.ts` (`SUPPORT_PAGE_URL`).
- **The audio engine is locked.** `src/audio/soundEngine.ts` must remain byte-identical to
  `soundEngine.safe-checkpoint.ts.bak`. It routes through a single continuous
  `MediaStreamAudioDestinationNode` → `<audio playsinline srcObject>` bridge.

## SEO layer

Five intent-aligned Field Guides plus a hub, rendered as static HTML with canonical
metadata, `Article` / `FAQPage` / `HowTo` JSON-LD, breadcrumbs, a `sitemap.xml` with
seven URLs, `robots.txt`, and a crawlable no-JavaScript fallback in `index.html`.

Routes: `/guides/`, `/guides/espresso-pressure-flow-curve/`,
`/guides/coffee-to-water-ratio/`, `/guides/pour-over-bloom-and-pours/`,
`/guides/matcha-usucha-koicha-ratio/`, `/guides/kissaten-brew-methods/`.

## Status

- [x] Production static build — `dist/`
- [x] Responsive, PWA, offline-capable, Fullscreen Countertop Mode
- [x] Bilingual Japanese / English UI
- [x] `localStorage` persistence for curves, shot logs, theme, sound
- [x] Search-ready static Field Guide layer
- [ ] Support page live — awaiting Razorpay verification + a tested public URL
- [ ] Original IP cleanup — replace mockup & real roaster names
- [ ] Hardware disclaimer / real BLE parser for the scale

---

MIT-style personal project. Coffee, matcha and roast references are illustrative;
brand names shown in demo data are placeholders pending the IP cleanup pass.
