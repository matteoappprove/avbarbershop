// Solo risorse statiche. I dati della rubrica non entrano nella cache delle richieste.
const PREFIX='av-barber-static-';
const CACHE=PREFIX+'0c19522d75a6764a';
const files=["./","./app.js?v=512c3d7d1d886dde","./apple-touch-icon.png","./favicon.png","./icon-192.png","./icon-512.png","./manifest.webmanifest","./maskable-512.png"];
const base=new URL(self.registration.scope);
const local=path=>new URL(path,base).href;
const urls=new Set(files.map(local));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(files.map(async file=>{
      const req=new Request(local(file),{cache:'reload',credentials:'same-origin'});
      const res=await fetch(req);
      if(!res.ok||res.redirected)throw Error('Risorsa non disponibile');
      if(file==='./' && !(await res.clone().text()).includes('app.js?v=512c3d7d1d886dde'))throw Error('Versione non allineata');
      if(file.startsWith('./app.js') && !(res.headers.get('Content-Type')||'').includes('javascript'))throw Error('Script non disponibile');
      await cache.put(req,res);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key!==CACHE&&key.startsWith(PREFIX))await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==base.origin)return;
  const documentRequest=req.mode==='navigate'&&(url.pathname===base.pathname||url.pathname===new URL('index.html',base).pathname);
  const target=documentRequest?local('./'):url.href;
  if(!urls.has(target))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    return await cache.match(target,{ignoreVary:true}) || fetch(req);
  })());
});
