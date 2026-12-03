// Offline support. Bump VERSION whenever app files change so installed copies update.
const VERSION = "bank-studio-v1";
// All apps share one origin and one cache storage: only ever delete this app's own old caches.
const OWN = "bank-studio-v";
// Your uploaded icon and app name live here (written by the page). It is not a versioned cache, so updates keep it.
const CUSTOM = "bank-studio-custom";
// Every file the app needs offline. Add new files here.
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];
// Requests answered from your own branding when you have set it.
const BRANDED = ["manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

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
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const scope = new URL(self.registration.scope).pathname, rel = url.pathname.startsWith(scope) ? url.pathname.slice(scope.length) : "";
  if (BRANDED.includes(rel)) {
    e.respondWith(caches.open(CUSTOM).then(c => c.match(rel)).then(hit => hit || fromShell(e.request)));
    return;
  }
  e.respondWith(fromShell(e.request));
});

// Serve from cache instantly, refresh in the background (same-origin only).
function fromShell(req) {
  return caches.open(VERSION).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || fresh;
  });
}
