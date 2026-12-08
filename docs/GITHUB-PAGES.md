# GitHub Pages — project-site setup

For `https://pranav6862.github.io/kissa-01/`.

> Cloudflare Pages is the better production host — it honours `dist/_headers`
> (per-route caching + security headers), which GitHub Pages ignores. Use this
> guide for a quick preview; see [`CLOUDFLARE.md`](./CLOUDFLARE.md) for
> production.

---

## 1. Enable Pages

**Settings → Pages → Build and deployment → Source**

Two supported options:

| Source | What to pick | Notes |
| :--- | :--- | :--- |
| **Deploy from a branch** | branch `gh-pages`, folder `/` (root) | The build is already pushed there — goes live in about a minute |
| **GitHub Actions** | dropdown → `GitHub Actions` | The `deploy-pages.yml` workflow takes over and redeploys on every push |

⚠️ With **Deploy from a branch**, the `deploy-pages.yml` workflow cannot run
(it needs the Actions source). That is expected — the workflow is scoped so it
only triggers on paths that affect the build, and you can disable it entirely
from the Actions tab if you are not using it.

---

## 2. How the site is built for a project site

A GitHub Pages *project* site is served from `/<repo-name>/`, so every absolute
path needs that prefix. The build handles this with two environment variables:

| Variable | Value |
| :--- | :--- |
| `SITE_ORIGIN` | `https://pranav6862.github.io/kissa-01` |
| `BASE_PATH` | `/kissa-01/` (derived automatically; set explicitly for clarity) |

They are set in `.github/workflows/deploy-pages.yml`. The same variables drive
Cloudflare Pages, where `SITE_ORIGIN` is your custom domain and the base path
derives to `/` — that is why the codebase has no hard-coded paths.

`SITE_ORIGIN` carries the `/kissa-01/` path and is split into host + base
automatically, so the two variables can never disagree and produce a
`/kissa-01/kissa-01/` double prefix.

Everything base-aware:

| File | Base-aware how |
| :--- | :--- |
| `index.html` | `__BASE__` placeholders, replaced by Vite's `transformIndexHtml` |
| `src/main.tsx` | service worker registered at `import.meta.env.BASE_URL + 'sw.js'` |
| `public/sw.js` | app shell cached with relative (`'./'`) URLs |
| `public/manifest.webmanifest` | `start_url` / `scope` are `"."` (relative) |
| `public/404.html` | generated from `scripts/404-page.html` with the base baked in |
| `public/.nojekyll` | stops Pages from running Jekyll over the output |

---

## 3. Build and publish it by hand

```bash
npm ci
SITE_ORIGIN=https://pranav6862.github.io/kissa-01 BASE_PATH=/kissa-01/ npm run build
node scripts/preflight.mjs

# publish to the gh-pages branch
rm -rf /tmp/ghp && mkdir /tmp/ghp && cd /tmp/ghp
git init -q -b gh-pages
cp -a <path-to>/dist/. .
git add -A && git commit -m "Deploy"
git push <remote> gh-pages
```

---

## 4. Custom domain on GitHub Pages

If you point `kissa-01.studio` at GitHub Pages instead of Cloudflare:

1. Pages → **Custom domain** → add `kissa-01.studio`.
2. Add a CNAME at your DNS provider → `pranav6862.github.io`.
3. Add a `CNAME` file containing `kissa-01.studio` to the `gh-pages` branch.
4. Update the workflow env vars:

   ```yaml
   SITE_ORIGIN: https://kissa-01.studio
   BASE_PATH: /
   ```

   A custom domain is served from the root, so `BASE_PATH` goes back to `/`.

5. GitHub provisions the TLS certificate automatically (a few minutes).

---

## 5. Known limitations on GitHub Pages

| | GitHub Pages | Cloudflare Pages |
| :--- | :--- | :--- |
| `dist/_headers` | ❌ ignored | ✅ honoured |
| HSTS / nosniff / Permissions-Policy | ❌ | ✅ |
| `immutable` caching on hashed assets | ❌ | ✅ |
| Per-route cache control | ❌ | ✅ |
| Preview deploys per PR | ❌ | ✅ |
| SPA rewrite applied by default | ❌ | ✅ (must be removed) |

Nothing here breaks the site — it just means less caching and no security
headers. For a production launch on a custom domain, Cloudflare Pages is the
better choice.
