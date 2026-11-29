import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { SITE_ORIGIN, BASE_PATH } from './scripts/site-config.mjs';

/**
 * Replaces the __SITE_ORIGIN__ placeholder in index.html with the real origin.
 * Keeps canonical / hreflang / og:url in sync with scripts/seo-content.mjs,
 * which uses the same SITE_ORIGIN value.
 */
function siteOrigin(origin: string): Plugin {
  return {
    name: 'kissa-site-origin',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replaceAll('__SITE_ORIGIN__', origin);
      },
    },
  };
}

export default defineConfig({
  base: BASE_PATH || '/',
  plugins: [react(), tailwindcss(), siteOrigin(SITE_ORIGIN)],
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
