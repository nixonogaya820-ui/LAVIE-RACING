const CACHE_NAME = "lavie-racing-v4";
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.module.js";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./game.js",
  "./manifest.webmanifest",
  "./icons/icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const path of APP_SHELL) {
      try {
        const response = await fetch(path, { cache: "reload" });
        if (response.ok) await cache.put(path, response);
      } catch (_) {}
    }
    // Cache the 3D engine during the first online visit so the game can boot offline.
    try {
      const response = await fetch(THREE_URL, { mode: "cors", cache: "reload" });
      if (response.ok && response.type !== "opaque") await cache.put(THREE_URL, response);
    } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("lavie-racing-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith((async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(CACHE_NAME);
          cache.put("./index.html", response.clone());
          return response;
        } catch (_) {
          return (await caches.match("./index.html")) || (await caches.match("./"));
        }
      })());
      return;
    }
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
        return response;
      } catch (_) {
        return new Response("Offline resource unavailable", { status: 503, statusText: "Offline" });
      }
    })());
    return;
  }

  if (url.href === THREE_URL) {
    event.respondWith((async () => {
      const cached = await caches.match(THREE_URL);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type !== "opaque") (await caches.open(CACHE_NAME)).put(THREE_URL, response.clone());
      return response;
    })());
  }
});
