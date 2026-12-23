// kittipan OS service worker: installable + works offline after the first visit.
// Hashed Next.js assets are immutable → cache-first. Pages → network-first with offline fallback.
// Never touches private or auth routes.
const CACHE = "kos-v4";
const SHELL = ["/", "/favicon.svg", "/icon-192.png", "/manifest.webmanifest"];

// Callers clone first: once the page starts reading a response it can no longer be cloned.
const save = (key, copy) => caches.open(CACHE).then((cache) => cache.put(key, copy));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (/^\/(api|cdn-cgi|unlock)(\/|$)/.test(url.pathname)) return;

  if (url.pathname.startsWith("/_next/static/") || /\.(png|jpg|svg|mp4|woff2)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) save(request, res.clone());
            return res;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) save(url.pathname, res.clone());
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match("/"))),
    );
  }
});
