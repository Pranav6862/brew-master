import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { BASE_PATH, PUBLIC_BASE_NO_SLASH } from './scripts/site-config.mjs';

/**
 * Replaces the __SITE_BASE__ and __BASE__ placeholders in index.html.
 *
 *   __SITE_BASE__ -> https://host/base   (absolute, no trailing slash)
 *   __BASE__      -> /base/              (root-relative, for asset paths)
 *
 * Both come from scripts/site-config.mjs, the same module the SEO
 * generator uses, so canonical / hreflang / og:url / sitemap.xml and
 * robots.txt can never drift apart. Keeping the absolute and relative
 * forms separate is what makes one build correct on a root domain and on
 * a GitHub Pages project site at /<repo>/ without rewriting anything.
 */
function siteOrigin(absoluteBase: string, base: string): Plugin {
  return {
    name: 'brew-master-site-origin',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replaceAll('__SITE_BASE__', absoluteBase).replaceAll('__BASE__', base);
      },
    },
  };
}

export default defineConfig({
  base: BASE_PATH || '/',
  plugins: [react(), tailwindcss(), siteOrigin(PUBLIC_BASE_NO_SLASH, BASE_PATH)],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
});
