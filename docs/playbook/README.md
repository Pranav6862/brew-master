# KISSA-01 — Monetization, IP Safety & Growth Playbook

> **Living Strategy Folder**: `/home/user/monetization-playbook/`  
> **App Directory**: `/home/user/kissa-lab/` (Static Vite + React + TypeScript build → `dist/`)  
> **Last Updated**: 2026-11-21

---

## Folder Index

| File | Purpose |
| :--- | :--- |
| [`01-zero-cost-monetization-strategies.md`](./01-zero-cost-monetization-strategies.md) | All `$0`-upfront product, affiliate, sponsorship, UI kit, and web-traffic ad strategies |
| [`02-ip-and-brand-safety-checklist.md`](./02-ip-and-brand-safety-checklist.md) | IP & trademark cleanup checklist before public commercial launch |
| [`03-design-blueprint-for-future-sites.md`](./03-design-blueprint-for-future-sites.md) | Reusable **Japandi Soft Industrial UI** system + high-traffic niches for future sites |
| [`04-launch-roadmap-and-updates.md`](./04-launch-roadmap-and-updates.md) | This week's step-by-step launch checklist & living updates log |
| [`05-seo-search-growth.md`](./05-seo-search-growth.md) | Search strategy: keyword & intent map, 2026 ranking factors, the shipped static Field Guide layer, and the Phase 2 plan |

---

## Current Readiness Snapshot

### What Is Ready Now (Front-End MVP)
- [x] Production static bundle (`npm run build` → `dist/`, `$0` hosting & `$0` audio bandwidth)
- [x] Responsive across desktop, tablet, and narrow mobile screens (`touch-none` dial, compact mobile nav)
- [x] PWA manifest (`public/manifest.webmanifest`) + Fullscreen Countertop Mode
- [x] Zero-latency Web Audio ASMR synthesizer + Kyoto Cedar Room Reverb (`ConvolverNode`)
- [x] Bilingual Japanese + English labels across the entire UI
- [x] `localStorage` persistence for custom sculpted curves, shot logs, theme, and sound settings
- [x] **Search-ready static layer**: `robots.txt` + `sitemap.xml` + JSON-LD (`WebApplication`, `Organization`, `FAQPage`, `Article`, `HowTo`) + canonical + `<noscript>` fallback + six crawlable Field Guide pages at `/guides/` (`05-seo-search-growth.md`)

### Required Before Taking Payments
- [ ] **Original IP Cleanup**: Replace mockup & real roaster names (`02-ip-and-brand-safety-checklist.md`)
- [ ] **Checkout / License Gate**: Connect Lemon Squeezy, Gumroad, or Polar.sh license key check in `SettingsView`
- [ ] **Hardware Disclaimer / Real BLE Parser**: Either label scale as *"Live Companion / Demo Scale"* or add real Acaia/Bookoo/Felicita GATT byte parsing
- [ ] **Support Page (optional one-time support)**: Razorpay verification → create a hosted Payment Page → enable PayPal under *International Payments* → test a real ₹1 payment → paste the tested public URL into `SUPPORT_PAGE_URL` in `src/data/kissaData.ts`. **Until then the button renders as a muted "coming soon" pill — by design, never a dead link.** UPI for India, PayPal for international. Hosted page only: no API keys, no checkout SDK, no secrets in the bundle. (`01-zero-cost-monetization-strategies.md` Plan 5)
