const CACHE_NAME = 'brew-master-cache-v6';
const APP_SHELL = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './favicon.svg'];

// The script and stylesheet carry a content hash in their file names, so the
// names are only known from the built index.html. Read them out of the shell
// that was just cached and store them as well. Without this the first visit
// leaves the app code out of the cache (the page requested it before this
// worker was in control) and an offline reload shows an empty page.
const cacheBundle = (cache) =>
  cache
    .match('./')
    .then((res) => (res ? res.text() : ''))
    .then((html) => {
      const urls = new Set();
      const pattern = /(?:src|href)="([^"]*\/assets\/[^"]+)"/g;
      let match;
      while ((match = pattern.exec(html))) {
        const url = new URL(match[1], self.location.href);
        if (url.origin === self.location.origin) urls.add(url.href);
      }
      return Promise.all([...urls].map((url) => cache.add(url).catch(() => null)));
    })
    .catch(() => null);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        // add each individually so one missing asset cannot break the whole install
        Promise.all(APP_SHELL.map((url) => cache.add(url).catch(() => null))).then(() =>
          cacheBundle(cache)
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // Network-first for HTML & assets, falling back to cache when offline
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./')))
  );
});
