// Offline support. Bump VERSION whenever app files change so installed copies update.
const VERSION = "elsewhere-v1";
// All apps share one origin and one cache storage: only ever delete this app's own old caches.
const OWN = "elsewhere-v";
// Photos and links shared from other apps wait here until the page picks them up (not a versioned cache).
const SHARE = "elsewhere-share";
// Every file the app needs offline. Add new files here.
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png",
  "./lib/leaflet.js", "./lib/leaflet.css", "./fonts/cormorant-garamond-latin-400-normal.woff2", "./fonts/cormorant-garamond-latin-400-italic.woff2",
  "./fonts/cormorant-garamond-latin-600-normal.woff2", "./fonts/inter-latin-wght-normal.woff2"];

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

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Android share sheet: another app POSTs a photo and/or link to ./share
  if (e.request.method === "POST" && url.origin === location.origin && url.pathname.endsWith("/share")) {
    e.respondWith((async () => {
      try {
        const f = await e.request.formData(), c = await caches.open(SHARE);
        const meta = { title: f.get("title") || "", text: f.get("text") || "", url: f.get("url") || "" };
        await c.put("./__shared/meta", new Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }));
        const photo = f.getAll("photo").find(x => x && x.size);
        if (photo) await c.put("./__shared/photo", new Response(photo, { headers: { "Content-Type": photo.type || "image/jpeg" } })); else await c.delete("./__shared/photo");
      } catch (err) {}
      return Response.redirect("./#/new?shared=1", 303);
    })());
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Serve from cache instantly, refresh in the background (same-origin only).
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request).then(res => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
