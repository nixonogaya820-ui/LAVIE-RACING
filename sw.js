const CACHE_NAME = "lavie-racing-v16";
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.module.js";
const GLTF_LOADER_URL = "https://cdn.jsdelivr.net/npm/three@0.149.0/examples/jsm/loaders/GLTFLoader.js";
const MODEL_URLS = [
 "https://cdn.mint.gg/owned-artifacts/acc954efb46bff72fba0f3f1135e5a658b6bce6c5882ff1c2259c78f5ab1bfe4",
 "https://cdn.mint.gg/owned-artifacts/a48562173ee793d79703636cb0ccc623ae9b75bd3299837797fbad45f7dc6946",
 "https://cdn.mint.gg/owned-artifacts/ae7f89e79ee0f1ac526fe373eaf9c452a6e4840aebdeeca741fa8aac7dd50947",
 "https://cdn.mint.gg/owned-artifacts/976c83fc5cb1b2fa07eb22a3b938efe95ad8bdb77c5e1650950ce33d3a4da6d6",
 "https://cdn.mint.gg/owned-artifacts/cf5985381df444d6869d04e90690da4eef504e944f8b3c659254025101774674",
 "https://cdn.mint.gg/owned-artifacts/753edc31f9099d776bdec89ead6f6a4b697ec30608512a9e1482f6fb1cfcb6b9",
 "https://cdn.mint.gg/owned-artifacts/aea794d9f72dc46ad1dbde93db24a3e51704af4e9482fdbe6dbda56c66b9b322",
 "https://cdn.mint.gg/owned-artifacts/0550bc19beea7e892e22f4d18bdfc7fc334998e40f9e31718b34ad017a1130f2"
];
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
    // Cache the Three.js engine and GLTF loader during the first online visit.
    try {
      const response = await fetch(GLTF_LOADER_URL, { mode: "cors", cache: "reload" });
      if (response.ok && response.type !== "opaque") await cache.put(GLTF_LOADER_URL, response);
    } catch (_) {}
    // Cache the CC0 vehicle models so solo racing can work offline after setup.
    await Promise.all(MODEL_URLS.map(async url => {
      try {
        const response = await fetch(url, { mode: "cors", cache: "reload" });
        if (response.ok && response.type !== "opaque") await cache.put(url, response);
      } catch (_) {}
    }));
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

  if (url.href === THREE_URL || url.href === GLTF_LOADER_URL || MODEL_URLS.includes(url.href)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type !== "opaque") (await caches.open(CACHE_NAME)).put(request, response.clone());
      return response;
    })());
  }
});
