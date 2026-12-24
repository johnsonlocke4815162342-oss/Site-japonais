const CACHE='site-japonais-shell-v2';
const CORE_ASSETS=[
 './',
 './manifest.webmanifest',
 './icon.svg',
 './QCM_Kanji_v14_vocabulaire_corrige%20(1).html',
 './qcm-audit-fix.js'
];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE_ASSETS)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(
  caches.keys()
   .then(keys=>Promise.all(keys.filter(key=>key.startsWith('site-japonais-shell-')&&key!==CACHE).map(key=>caches.delete(key))))
   .then(()=>self.clients.claim())
 );
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(request);
  const network=fetch(request).then(response=>{
   if(response&&response.ok&&response.type==='basic')cache.put(request,response.clone());
   return response;
  }).catch(()=>null);
  if(cached){
   event.waitUntil(network.then(()=>undefined));
   return cached;
  }
  const response=await network;
  if(response)return response;
  return new Response('Cette ressource n’est pas disponible hors connexion.',{
   status:503,
   statusText:'Offline',
   headers:{'Content-Type':'text/plain; charset=utf-8'}
  });
 })());
});
