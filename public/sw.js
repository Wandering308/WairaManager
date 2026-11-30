/* WairaManager service worker.
 * Privacy first: only public, immutable assets are cached. Pages, RSC payloads, attachments and
 * mutations always go to the network, so a shared phone never keeps another user's data.
 * Bump CACHE_VERSION to drop old caches after changing this file.
 */
const CACHE_VERSION = "v1";
const STATIC_CACHE = `wm-static-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png"];

function routeFor(request, origin) {
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== origin) return "bypass";
  if (url.searchParams.has("_rsc")) return "bypass";
  if (request.mode === "navigate") return "navigate";
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) return "cache-first";
  return "bypass";
}

// Exposed for unit tests only
self.__routeFor = routeFor;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== STATIC_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const route = routeFor(event.request, self.location.origin);

  if (route === "navigate") {
    event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (route === "cache-first") {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, copy));
            }
            return response;
          }),
      ),
    );
  }
  // "bypass": let the browser handle it normally
});
