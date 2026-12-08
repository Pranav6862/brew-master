# Cloudflare Pages — verified setup

The exact configuration for Brew-master on Cloudflare Pages, plus the failure
modes you are most likely to hit and how to tell them apart.

> Every setting below was validated by running the **exact** Cloudflare build
> locally: fresh clone → `npm ci` → `npm run build` → `npm run preflight` →
> serve → request every route.

---

## 1. Dashboard settings

| Setting | Value | Why |
| :--- | :--- | :--- |
| Project name | `kissa-01` | matches `wrangler.toml` |
| Framework preset | `None` | avoids Cloudflare guessing wrong |
| **Build command** | `npm run build` | ⚠️ **not** `vite build` — see §4 |
| **Build output directory** | `dist` | ⚠️ **not** `public` — see §4 |
| Root directory | *(blank)* | repo root |
| **Node version** | `20` — set `NODE_VERSION=20` | ⚠️ see §4 |

> The project name stays `kissa-01` even though the site is branded
> **Brew-master**. The project name determines the `*.pages.dev` hostname and
> changing it breaks the live deployment — see the naming note in
> [`DEPLOYMENT.md`](./DEPLOYMENT.md).

### Environment variables

Set under **Settings → Environment variables**. Add to **both** *Production* and
*Preview* if you want preview deployments to behave the same.

| Key | Value | Scope |
| :--- | :--- | :--- |
| `NODE_VERSION` | `20` | build |
| `SITE_ORIGIN` | `https://kissa-01.studio` | build |
| `BASE_PATH` | *(leave unset → derived as `/`)* | build |

**No secrets.** There is nothing to put in the secret store. If Cloudflare asks
for an API token to store, you can skip it — the site needs no runtime
configuration at all.

---

## 2. After the first build

1. **Custom domains → `kissa-01.studio`.** If the zone's nameservers are on
   Cloudflare, DNS is created automatically. Otherwise add the CNAME
   `kissa-01.studio` → `kissa-01.pages.dev`.
2. **SSL/TLS → Full (strict).** Cloudflare provisions the certificate
   automatically for a zone it hosts.
3. **Set `SITE_ORIGIN` to the custom domain and redeploy** if you set it to
   something else on the first build. The first build bakes canonicals,
   `og:url`, `sitemap.xml` and `robots.txt` from `SITE_ORIGIN` — changing the
   domain afterwards without a rebuild leaves them pointing at the old origin.
4. Keep `kissa-01.pages.dev` as a fallback, but make sure it canonicalises to
   the custom domain so the two do not compete.

---

## 3. Verify the deploy

```bash
ORIGIN=https://kissa-01.studio

for p in / /guides/ /guides/coffee-to-water-ratio/ \
         /guides/espresso-pressure-flow-curve/ /guides/pour-over-bloom-and-pours/ \
         /guides/matcha-usucha-koicha-ratio/ /guides/kissaten-brew-methods/ \
         /sitemap.xml /robots.txt /manifest.webmanifest /sw.js /404.html; do
  printf "%-46s %s\n" "$p" "$(curl -s -o /dev/null -w '%{http_code}' $ORIGIN$p)"
done

curl -s -o /dev/null -w "soft-404 check: %{http_code}\n" $ORIGIN/does-not-exist
curl -s $ORIGIN/ | grep -o '<link rel="canonical"[^>]*>'
```

Or catch it before you deploy:

```bash
npm run verify     # secrets scan → typecheck → build → preflight
```

`npm run preflight` validates the built `dist/` against the provider's rules:
canonical/origin agreement, sitemap and robots origins, guide JSON-LD
parseability, **every absolute link resolving to a real file**, the presence of
`_headers`, and — critically — **the absence of a catch-all SPA rewrite**.

---

## 4. Failure modes, and how to tell them apart

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| Build fails: *"Vite requires Node.js version 20.19+ / 22.12+"* | Cloudflare's default Node is too old | Set `NODE_VERSION=20` (or `22`) in env vars |
| `/guides/…` 404s but `/` works | Output directory set to `public` instead of `dist` — the guides live in `dist/guides/` | Set output dir to `dist` |
| `/guides/…` shows the console HTML | A catch-all SPA rewrite was added | Remove it. `npm run preflight` fails on this |
| Guides 404 **on the live site only** | Build command is `vite build`, so `prebuild` never ran and `public/guides/` was never regenerated into `dist/` | Use `npm run build` |
| Canonical points at `kissa-01.studio` but the site is on another host | `SITE_ORIGIN` not updated before the build | Set `SITE_ORIGIN` and redeploy |
| Assets 404 (`/assets/…`) | Site served from a sub-path | Set `BASE_PATH=/<subpath>/` |
| Custom domain 404s | DNS CNAME not propagated | Wait for DNS; confirm the CNAME target is `kissa-01.pages.dev` |
| Service worker serves a stale app | Cached `sw.js` | `/sw.js` is served `no-cache` by `dist/_headers`; bump `CACHE_NAME` in `public/sw.js` if the shell changed |
| 404 page returns HTTP 200 | A rewrite is catching it | Remove the rewrite; `dist/404.html` must be served with a real 404 |

---

## 5. What Cloudflare gives you that GitHub Pages does not

| | Cloudflare Pages | GitHub Pages |
| :--- | :--- | :--- |
| `dist/_headers` honoured | ✅ per-route cache + security headers | ❌ ignored |
| SPA rewrite | applied by default for SPA frameworks — **must be removed** | not applied |
| Global CDN + Brotli | ✅ | ✅ |
| Build environment | Node version set via env var | runner image |
| Preview deploys per PR | ✅ automatic | ❌ |
| Rollback | ✅ instant, one click | ✅ redeploy from a branch |

For a production site, Cloudflare's `_headers` support is the deciding factor:
without it you lose `immutable` caching on hashed assets and every security
header.

---

## 6. Deploying from the CLI instead

```bash
npm run build
npx wrangler pages deploy dist --project-name kissa-01
```

This needs a Cloudflare API token with **Cloudflare Pages: Edit**. That token
belongs in your shell, **never** in this repository — put it in an environment
variable or use `wrangler login`. The repository has no `.env` and must stay
that way; `npm run check:secrets` fails the build if a token ever lands in a
tracked file.
