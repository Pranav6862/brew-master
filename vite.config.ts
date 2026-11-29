import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { SITE_ORIGIN, BASE_PATH } from './scripts/site-config.mjs';

/**
 * Replaces the __SITE_ORIGIN__ and __BASE__ placeholders in index.html with
 * the real origin and public base path.
 *
 * Keeps canonical / hreflang / og:url in sync with scripts/seo-content.mjs,
 * which uses the same SITE_ORIGIN value, and makes every absolute asset path
 * work when the site is served from a sub-path (e.g. a GitHub Pages project
 * site at /kissa-01/).
 */
function siteOrigin(origin: string, base: string): Plugin {
  return {
    name: 'kissa-site-origin',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replaceAll('__SITE_ORIGIN__', origin).replaceAll('__BASE__', base);
      },
    },
  };
}

export default defineConfig({
  base: BASE_PATH || '/',
  plugins: [react(), tailwindcss(), siteOrigin(SITE_ORIGIN, BASE_PATH)],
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
