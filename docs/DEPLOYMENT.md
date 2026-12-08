# Deployment Runbook — Brew-master

Everything needed to ship this to production. Written so a deploy can be done
without reverse-engineering the codebase.

> **Note on naming.** The public brand is **Brew-master**, but the deployment
> identifiers still carry the old name on purpose: the GitHub repository
> (`Pranav6862/kissa-01`), the GitHub Pages path (`/kissa-01/`), the Cloudflare
> Pages project (`kissa-01`) and the custom domain (`kissa-01.studio`).
> Renaming a project or a domain changes live URLs, DNS records and canonicals
> — that is a separate, explicitly-requested operation, not part of a visual
> rebrand. If you do rename them, do the dashboard first, then this file, then
> `SITE_ORIGIN`, and rebuild so every canonical moves in the same deploy.

---

## 1. What you are deploying

| | |
| :--- | :--- |
| Type | **Static site** — no server, no API, no database |
| Output | `dist/` (~330 kB total, ~97 kB gzipped) |
| Hosting | Any static host, free tier is fine |
| Cost | **$0** |

`dist/` contains:

```
dist/index.html                 the console (single page, no client-side router)
dist/guides/                    6 static HTML pages (hub + 5 guides)
dist/assets/                    hashed JS/CSS
dist/sitemap.xml  robots.txt    generated
dist/manifest.webmanifest        PWA manifest
dist/sw.js                       service worker
dist/_headers                    custom headers (Cloudflare Pages)
dist/404.html                    branded not-found page
dist/*.png *.svg                 icons
```

---

> **Companion guides:** [`CLOUDFLARE.md`](./CLOUDFLARE.md) (exact settings +
> failure-mode table) and [`GITHUB-PAGES.md`](./GITHUB-PAGES.md) (project-site
> setup). Run `npm run preflight` before every deploy — it catches the
> provider-level misconfigurations listed below locally, in seconds.

## 2. Platform recommendation

| | Cloudflare Pages | GitHub Pages | Vercel |
| :--- | :--- | :--- | :--- |
| Free tier | ✅ unlimited | ✅ 1 GB | ✅ 100 GB bandwidth |
| Build command | `npm run build` | ✅ (GitHub Actions) | `npm run build` |
| Custom domain + auto TLS | ✅ free | ✅ | ✅ |
| `_headers` support | ✅ native | ❌ (needs `vercel.json`-style config or a worker) | ✅ `vercel.json` |
| Global CDN | ✅ | ✅ | ✅ |
| Cache-control per route | ✅ via `_headers` | ⚠️ awkward | ✅ |
| **Verdict** | **✅ recommended** | viable fallback | fine, more config |

**Use Cloudflare Pages.** It runs the build for you, serves `dist/` exactly as
generated, supports `_headers` out of the box, and gives a free TLS certificate
for a custom domain.

> **Cloudflare Pages builds from the git repo.** Connect `Pranav6862/kissa-01`,
> not the current preview URL.

---

## 3. Build settings (Cloudflare Pages)

| Setting | Value |
| :--- | :--- |
| Framework preset | `None` (or `Vite`) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(leave blank — repo root)* |
| Node.js version | `20` — set env var `NODE_VERSION=20` (Vite 7 needs `>=20.19`) |
| Production branch | `main` |

`npm run build` runs `prebuild` automatically, which executes
`scripts/build-seo.mjs` → regenerates all 6 guide pages, `sitemap.xml` and
`robots.txt` **before** Vite bundles. Never deploy `dist/` built without it.

---

## 4. Environment variables

| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `SITE_ORIGIN` | for a custom domain | `https://pranav6862.github.io/kissa-01` | Canonical tags, hreflang, `og:url`, `sitemap.xml`, `robots.txt` |
| `BASE_PATH` | only when it differs from the origin's path | derived from `SITE_ORIGIN` | Public asset base |
| `NODE_VERSION` | recommended | — | `20` |

**There are no secrets.** No API keys, no tokens, no `.env` values needed to
build or serve. If a deploy asks for a secret, something is wrong.

Copy `.env.example` → `.env` for local builds; the provider dashboard is the
equivalent for CI.

### `SITE_ORIGIN` — the one that matters

Every absolute URL in the build comes from this single value
(`scripts/site-config.mjs`). Set it to the **final production origin** before
the first deploy, e.g. `https://kissa-01.studio`.

`SITE_ORIGIN` may include a path, and that path becomes the base path:

| `SITE_ORIGIN` | derived `BASE_PATH` | public base |
| :--- | :--- | :--- |
| `https://kissa-01.studio` | `/` | `https://kissa-01.studio/` |
| `https://pranav6862.github.io/kissa-01` | `/kissa-01/` | `https://pranav6862.github.io/kissa-01/` |

This is deliberate. A GitHub Pages *project* site needs `/kissa-01/` on every
asset path **and** in every canonical. Making the operator set both
`SITE_ORIGIN` and `BASE_PATH` by hand is how the `/kissa-01/kissa-01/...`
double-prefix bug happens, so the origin is split automatically instead.

Setting `BASE_PATH` explicitly still overrides the derived value, and a
contradictory pair (`SITE_ORIGIN` implying `/a/` but `BASE_PATH=/b/`) fails
the build loudly rather than shipping a broken site.

If you deploy to a different domain and forget to set it, the site still works
but every canonical, `og:url` and sitemap entry points at the old domain —
Google will treat the live pages as duplicates of a canonical you don't own.
**This is the most common way to break SEO on a first deploy.**

---

## 5. ⚠️ Routing — do NOT add an SPA rewrite

This app has **no client-side router**. The console lives at `/`; everything
else is a real static directory (`/guides/<slug>/index.html`).

**Do not add the classic SPA rewrite** (`/* /index.html 200`). On Cloudflare
Pages, Vercel and Netlify it is the default for SPA frameworks and it will
**shadow every guide** — `/guides/coffee-to-water-ratio/` would return the
console's HTML instead of the guide, and the guides would vanish from Google.

Correct behaviour needs **no rewrite at all**:

| URL | Served by |
| :--- | :--- |
| `/` | `dist/index.html` |
| `/guides/` | `dist/guides/index.html` |
| `/guides/coffee-to-water-ratio/` | `dist/guides/coffee-to-water-ratio/index.html` |
| `/assets/*` | `dist/assets/*` |
| anything else | `dist/404.html` (404 status) |

If you later add real client-side routes, add **specific** redirects for those
routes only — never a blanket `/*`.

---

## 6. Custom domain

1. Add `kissa-01.studio` in Cloudflare Pages → **Custom domains**.
2. Cloudflare adds a `CNAME` for `kissa-01.studio` → `kissa-01.pages.dev`.
   If the domain's nameservers are *not* on Cloudflare, add the CNAME manually.
3. Wait for the certificate (usually < 60 s, fully automatic).
4. Set `SITE_ORIGIN=https://kissa-01.studio` in the Pages env vars and
   **redeploy** — the first deploy will have used the default origin.
5. Enforce HTTPS: Cloudflare → SSL/TLS → **Full (strict)**.

Keep `https://kissa-01.pages.dev` live as a fallback, but it must
`noindex` or canonicalise to the custom domain so it doesn't compete.

---

## 7. Pre-launch checklist

### Must-have

- [ ] `SITE_ORIGIN` set to the production origin and redeployed
- [ ] `curl -I https://kissa-01.studio/` → `200`
- [ ] `curl -I https://kissa-01.studio/guides/coffee-to-water-ratio/` → `200`
- [ ] `curl -I https://kissa-01.studio/sitemap.xml` → `200`
- [ ] `curl -I https://kissa-01.studio/robots.txt` → `200`
- [ ] `curl -I https://kissa-01.studio/sw.js` → `Cache-Control: no-cache`
- [ ] `curl -I https://kissa-01.studio/assets/index-*.js` → `immutable`
- [ ] View source on `/` → canonical tag shows the production domain
- [ ] View source on a guide → canonical + JSON-LD parse
- [ ] `/nonexistent` → branded 404 with `404` status (not `200`)
- [ ] Lighthouse: Performance / SEO / Accessibility / Best Practices all ≥ 90

### High-value, low-cost — required for AdSense *and* good E-E-A-T

These four pages are each needed **twice**: once by AdSense approval, once by
Google's quality signals. Build them before you want traffic.

- [ ] `/privacy` — what you collect (answer: *nothing*; all data is in
      `localStorage` on the user's device) + the `localStorage` detail
- [ ] `/about` — what Brew-master is, who makes it, how it's funded
- [ ] `/contact` — a real, monitored address
- [ ] `/terms` — needed anyway for a paid Pro tier
- [ ] `/ads.txt` — only after applying to an ad network

### Nice-to-have

- [ ] `og:image` renders correctly on a WhatsApp/Slack/Discord preview
- [ ] Add the repo's licence and description on GitHub (already set)
- [ ] Pin `kissa-01` to the top of the GitHub profile

---

## 8. Post-deploy verification

```bash
ORIGIN=https://kissa-01.studio

# Every route returns 200
for p in / /guides/ /guides/coffee-to-water-ratio/ \
         /guides/espresso-pressure-flow-curve/ /guides/pour-over-bloom-and-pours/ \
         /guides/matcha-usucha-koicha-ratio/ /guides/kissaten-brew-methods/ \
         /sitemap.xml /robots.txt /manifest.webmanifest /sw.js /404.html; do
  printf "%-46s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code}' $ORIGIN$p)"
done

# Unknown route must be a real 404, not a soft 200
curl -s -o /dev/null -w "soft-404 check: %{http_code}\n" $ORIGIN/does-not-exist

# Canonical points at the production origin
curl -s $ORIGIN/ | grep -o '<link rel="canonical"[^>]*>'

# Sitemap lists 7 URLs, all on the right host
curl -s $ORIGIN/sitemap.xml | grep -c '<loc>'
curl -s $ORIGIN/sitemap.xml | grep -o '<loc>[^<]*</loc>'
```

Then:

1. **Google Search Console** → add the domain, submit `sitemap.xml`.
2. **URL Inspection** → request indexing for `/` and `/guides/`.
3. **Bing Webmaster Tools** → import from GSC.
4. **Lighthouse** against the live URL (not localhost).

---

## 9. Rollback

Cloudflare Pages keeps the last successful deployment. **Deployments → roll back
to a previous build** — instant, no rebuild.

Because every deploy is a pure function of the git commit, a revert is also
just:

```bash
git revert <sha> && git push origin main
```

---

## 10. Operational notes

### The service worker

`public/sw.js` is **network-first** with a cache fallback, so users get fresh
content whenever online and the app still works offline. It caches only
same-origin GETs and skips `/src/`, `/@` and `/node_modules/`.

**Bump `CACHE_NAME` when you change the shell** (currently
`brew-master-cache-v5`). Old caches are deleted on `activate`, so a stale
version self-heals — but bump it anyway so returning users get the new shell
immediately.

It is registered only in production builds (`import.meta.env.PROD`).

### The audio engine

`src/audio/soundEngine.ts` is **locked** — byte-identical to
`src/audio/soundEngine.safe-checkpoint.ts.bak`. CI does not enforce this;
if you ever need to change it, update the checkpoint in the same commit.

### The guides are committed *and* generated

`public/guides/*` is committed to the repo *and* regenerated by `prebuild`.
The committed copies make the content readable without a build; the build
overwrites them with the current `SITE_ORIGIN`. If you ever see a stale
canonical in the repo, that's why — check the build output, not the source.

### Nothing is collected

No analytics, no cookies, no tracking, no user accounts, no network calls at
runtime. All state lives in the browser's `localStorage`. This is what makes
the privacy page simple and keeps the bundle free of third-party scripts.
