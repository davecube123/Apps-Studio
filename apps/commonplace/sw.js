// Offline support. Bump VERSION whenever app files change so installed copies update.
const VERSION = "commonplace-v17";
// All apps share one origin and one cache storage: only ever delete this app's own old caches.
const OWN = "commonplace-v";
// The dictionary lives in its own cache, kept across app updates (it is large and rarely changes).
const DICT_CACHE = "commonplace-dict-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png", "./fonts/newsreader.woff2", "./fonts/newsreader-italic.woff2", "./data/sample-tao-te-ching.json", "./dict/index.json", "./lib/jszip.min.js", "./lib/pdf.min.js", "./lib/pdf.worker.min.js"];
// The EPUB/PDF parsers ship with the app (lib/), so books open offline. Older installs fetched them from cdnjs; still cache those if asked.
const RUNTIME_HOSTS = ["cdnjs.cloudflare.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(OWN) && k !== VERSION && k !== DICT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Dictionary parts: from the dictionary cache, fetched once.
  if (url.origin === location.origin && /\/dict\/(wn|web)-[a-z0]\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(DICT_CACHE).then(async cache => (await cache.match(req, { ignoreSearch: true })) || fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; })));
    return;
  }
  // App files: serve from cache instantly, refresh in the background.
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(VERSION).then(async cache => {
        const cached = await cache.match(req, { ignoreSearch: true });
        const fresh = fetch(req).then(res => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || fresh;
      })
    );
    return;
  }

  // Libraries: cache first.
  if (RUNTIME_HOSTS.includes(url.hostname)) {
    e.respondWith(
      caches.open(VERSION).then(async cache => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res.ok || res.type === "opaque") cache.put(req, res.clone());
        return res;
      })
    );
  }
});
