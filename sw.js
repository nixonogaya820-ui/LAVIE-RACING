const CACHE_NAME="lavie-run-v2";
const THREE_URL="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.module.js";
const APP_SHELL=["./","./index.html","./game.js","./manifest.webmanifest","./icons/icon.svg"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE_NAME);
 for(const path of APP_SHELL){try{const r=await fetch(path,{cache:"reload"});if(r.ok)await cache.put(path,r)}catch(_){}}
 try{const r=await fetch(THREE_URL,{mode:"cors",cache:"reload"});if(r.ok&&r.type!=="opaque")await cache.put(THREE_URL,r)}catch(_){}
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("lavie-")&&k!==CACHE_NAME).map(k=>caches.delete(k)));await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;const url=new URL(req.url);
 if(url.origin===self.location.origin){
  if(req.mode==="navigate"){event.respondWith((async()=>{try{const r=await fetch(req);if(r.ok)(await caches.open(CACHE_NAME)).put("./index.html",r.clone());return r}catch(_){return(await caches.match("./index.html"))||(await caches.match("./"))}})());return}
  event.respondWith((async()=>{const cached=await caches.match(req);if(cached)return cached;try{const r=await fetch(req);if(r.ok)(await caches.open(CACHE_NAME)).put(req,r.clone());return r}catch(_){return new Response("Offline resource unavailable",{status:503})}})());return;
 }
 if(url.href===THREE_URL)event.respondWith((async()=>{const cached=await caches.match(req);if(cached)return cached;const r=await fetch(req);if(r.ok&&r.type!=="opaque")(await caches.open(CACHE_NAME)).put(req,r.clone());return r})());
});
