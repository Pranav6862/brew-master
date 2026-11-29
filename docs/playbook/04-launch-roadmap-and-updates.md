# 04 — Launch Roadmap & Living Updates Log

## Step-by-Step Launch Plan

### Phase 1 — Pre-Publish Cleanup
- [x] Run **Original IP Clean-Up** (`02-ip-and-brand-safety-checklist.md`)
- [x] Add **Support / 一杯奢る · Buy Me a Coffee** UI in Kissa Tasting Card (`BUY_ME_A_COFFEE_URL` in `src/data/kissaData.ts`)
- [ ] Set `BUY_ME_A_COFFEE_URL` in `src/data/kissaData.ts` to your own `https://buymeacoffee.com/<your-handle>` page
- [ ] Add optional **Brew Guides / Journal** tab for SEO & AdSense eligibility
- [ ] Finalize `npm run build` check (`npx tsc --noEmit && npm run build`)

### Phase 2 — `$0` Deployment & Payments
- [ ] Deploy `/home/user/kissa-lab` (`dist/`) to **Cloudflare Pages** or **Vercel** (Free Tier)
- [ ] Create Pro Unlock product on **Lemon Squeezy**, **Gumroad**, or **Polar.sh** with License Keys enabled
- [ ] Wire `Verify License Key` input inside `SettingsView` against provider API

### Phase 3 — Organic Viral Distribution
- [ ] Record a 15-second vertical **ASMR Demo Reel**:
  1. Turn glowing sage dial (rotary bezel clicks loud)
  2. Glide frosted glass arc (`湯温` → `蒸らし` → `豆量`)
  3. Click **試聴 · Preview** comparing *Osaka 6-Bar Lever* vs *Uji Matcha*
  4. Finish brew & stamp red *Hanko* Tasting Card (`喫茶完印`)
- [ ] Post to **TikTok**, **Instagram Reels**, **X**, **Product Hunt**, **itch.io**, and Reddit (`r/espresso`, `r/Matcha`, `r/coffeestations`, `r/InternetIsBeautiful`, `r/webdev`)

---

## Living Updates & New Findings Log

| Date | Topic / Discovery | Notes / Action |
| :--- | :--- | :--- |
| `2026-11-21` | Initial Playbook Created | Captured full monetization, traffic, IP hygiene, and Japandi design blueprint from planning session. |
| `2026-11-21` | Buy Me a Coffee Integrated | Added tactile `一杯奢る · Buy Me a Coffee` pill in header + Kissa Tasting Card modal using configurable `BUY_ME_A_COFFEE_URL` in `src/data/kissaData.ts` (update to your own creator handle before launch). |
| `2026-11-25` | India Payout Pivot & Pause Checkpoint | Switched from Buy Me a Coffee (Stripe India business-gated) to **Ko-fi + PayPal India (Individual/Freelancer)**. **Paused at:** PayPal India KYC / bank micro-deposit verification. **Next:** Finish PayPal verification → create Ko-fi page (turn off Standard 5% tip fee, enable monthly tips/tiers) → update `KissaTastingCard.tsx` & `kissaData.ts` with final `ko-fi.com` URL → ~~add PWA PNG icons + `public/sw.js`~~ **DONE 2026-11-27/28** → ~~run final `npm run build`~~ **DONE 2026-11-28**. |
| `2026-11-27` | **Safe Audio Checkpoint (Locked)** | Verified working zero-lag native Web Audio engine (`DynamicsCompressorNode` + Kyoto cedar `ConvolverNode` reverb) routed via a single continuous `MediaStreamAudioDestinationNode` → `<audio playsinline srcObject>` bridge (`mediaBridge = true`, fallback to `ctx.destination`). Read-only backup saved at `/home/user/kissa-lab/src/audio/soundEngine.safe-checkpoint.ts.bak`. **Do not alter `src/audio/soundEngine.ts`.** |
| `2026-11-27` | **Safe Overall Working Checkpoint 2** | Full verified working project snapshot (UI, curves, equipment, PWA, and locked audio engine) archived at `/home/user/checkpoints/kissa-lab-checkpoint-2.tar.gz` (excluding `node_modules`/`dist`). Clean `tsc --noEmit` & Vite build (`dist/assets/index-CbYanPoV.js`), live preview running on `0.0.0.0:5173`. |
| `2026-11-28` | **Ko-fi + PayPal pivot status audit** | Code was **never actually rewired** off Buy Me a Coffee. `src/data/kissaData.ts:4` still exports `BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com'` (generic homepage, not even a creator handle). **Zero** `ko-fi.com` or `paypal.me` strings exist in `src/`, `index.html`, or `public/`. UI copy still says "Buy Me a Coffee" (`KissaTastingCard.tsx:427`) and "Indie & ad-free forever" (`SecondaryViews.tsx:684`). Completed meanwhile: PWA PNGs (`icon-192/512.png`, `apple-touch-icon.png`, `og-card.png`), `public/sw.js` (cache v3), clean `npm run build` (`dist/assets/index-B1pBy7MT.js`). **Blocker is external:** PayPal India KYC + Ko-fi page creation. **Next:** user supplies `ko-fi.com/<user>` + `paypal.me/<handle>` → rename constant to `SUPPORT_URLS` (Ko-fi primary, PayPal fallback) → update both surfaces + copy. |
| `2026-11-28` | **Support button → Razorpay + PayPal (policy applied)** | Superseded the Ko-fi pivot. Standing policy for **all projects**: optional **one-time** support only; **hosted payment page** (no in-app processing); **Indian → UPI, international → PayPal**; **no API secrets**; **button stays disabled until an approved, tested public link exists**. **Research answers:** (1) one Razorpay page *can* serve UPI + PayPal — but for an **Individual/Freelancer**, Razorpay's own docs say *"you must integrate PayPal to accept international payments"*; Payment Pages/Links support international payments (Route, Smart Collect, RazorpayX do not). (2) Voluntary support is **explicitly permitted** — Razorpay ships an *"Accepting Donations"* template, 30+ NGOs raised ₹63 crore in one month via payment pages, and there is a documented Twitter/X Tip Jar flow. **Code applied:** `BUY_ME_A_COFFEE_URL` deleted; `src/data/kissaData.ts` now exports `SUPPORT_PAGE_URL = ''` + `SUPPORT_PAGE_LIVE` (https + allow-list `pages.razorpay.com` / `rzp.io` / `razorpay.me`). Both surfaces render a muted `一杯奢る · 近日公開` pill with `aria-disabled` until a valid URL is pasted. Copy updated to *"Optional support page (UPI & PayPal) launching soon."* Verified: `tsc --noEmit` clean, `npm run build` clean (`dist/assets/index-DpApS1_P.js`, 295.36 kB / gzip 88.26 kB), **no Razorpay SDK or payment URL in the bundle**, audio engine byte-identical to checkpoint. **Next (user-side):** finish Razorpay verification → create Payment Page → enable PayPal under International Payments → test a real ₹1 payment → paste the URL into `SUPPORT_PAGE_URL`. |
| `_Add new_` | — | Append new ad networks, affiliate programs, roaster partnerships, or spin-off site metrics here. |
