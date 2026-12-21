"use strict";
const ROOT=new URL("./",self.registration.scope).href;
const META="roza-offline-meta-v1";
const POINTER=new URL("__roza_offline_ready__",ROOT).href;
async function currentCache(){
  try{
    const meta=await caches.open(META),res=await meta.match(POINTER);
    if(!res)return null;
    const info=await res.json();
    if(!info.cacheName||!info.cacheName.startsWith("roza-offline-data-"))return null;
    if(!(await caches.has(info.cacheName)))return null;
    return await caches.open(info.cacheName);
  }catch(e){return null;}
}
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url),root=new URL(ROOT);
  if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
  const isHome=u.href.split(/[?#]/)[0]===ROOT||u.href.split(/[?#]/)[0]===new URL("index.html",ROOT).href;
  if(e.request.mode==="navigate"&&isHome){
    e.respondWith((async()=>{
      try{const response=await fetch(e.request,{cache:"no-cache"});if(response.ok)return response;const cache=await currentCache();return (cache&&await cache.match(ROOT))||response;}
      catch(err){const cache=await currentCache(),saved=cache&&await cache.match(ROOT);return saved||new Response("ROZA kataloğu henüz çevrimdışı hazırlanmadı. İnternete bağlanıp Çevrimdışı Hazırla düğmesine basın.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});}
    })());return;
  }
  if(u.pathname.startsWith(new URL("images/",ROOT).pathname)){
    // The filenames are content-addressed. Cached images remain valid across publications.
    e.respondWith((async()=>{const cache=await currentCache(),hit=cache&&await cache.match(e.request);return hit||fetch(e.request);})());
  }
});
