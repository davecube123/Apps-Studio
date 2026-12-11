// Offline support. Bump VERSION whenever app files change so installed copies update.
const VERSION = "thailand-trip-v24";
// All apps share one origin and one cache storage: only ever delete this app's own old caches.
const OWN = "thailand-trip-v24";
// Every file the app needs offline. Add new files here.
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./lib/vault.js", "./data/vault.json", "./data/trip.enc.json", "./data/docs.enc.json", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(OWN) && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Trip data (data/*.json) is fetched fresh when online, so updates show on the next open; the cache is the offline fallback.
// Everything else is served from the cache instantly and refreshed in the background.
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isData = /\/data\/[^/]+\.json$/.test(url.pathname);
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request, isData ? { cache: "no-cache" } : undefined).then(res => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(() => cached);
      return isData ? fresh.then(r => r || cached) : (cached || fresh);
    })
  );
});
