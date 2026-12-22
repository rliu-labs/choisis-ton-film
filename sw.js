// Service worker: the interface works offline; TMDB data stays online (posters are cached).
const SHELL = 'cine-shell-v28';
const IMGS = 'cine-img-v1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'manifest.ary.webmanifest', 'manifest.de.webmanifest', 'manifest.es.webmanifest', 'manifest.fr.webmanifest', 'manifest.it.webmanifest', 'manifest.pt.webmanifest', 'js/app.js', 'js/mood.js', 'js/tmdb.js', 'js/store.js', 'js/i18n.js', 'js/tv.js', 'js/qr.js', 'js/pair.js', 'js/alerts.js', 'js/filters.js', 'js/share.js', 'js/importers.js', 'js/review.js', 'js/party.js', 'js/push.js', 'js/series.js', 'js/picks.js', 'js/library.js', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/tmdb.svg'];

// Posters are opaque responses, which browsers count as several MB each against the storage quota:
// keep only the most recent ones so the cache cannot fill the device.
const MAX_IMGS = 400;
let trimming = false;
async function trim(c) {
  if (trimming) return;
  trimming = true;
  try { const keys = await c.keys(); await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_IMGS)).map((k) => c.delete(k))); } finally { trimming = false; }
}

self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => ![SHELL, IMGS].includes(k)).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'image.tmdb.org') {
    e.respondWith(caches.open(IMGS).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => {
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()).then(() => trim(c)).catch(() => {});
      return r;
    })));
    return;
  }
  if (url.origin === location.origin) {
    // Network first with revalidation (never a stale HTTP-cache copy), cache when offline.
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(SHELL).then((c) => c.put(e.request, cp)).catch(() => {}); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
