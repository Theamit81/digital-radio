const prefix='digital-radio-',version=prefix+'001',assets=["./", "index.html", "logo.png", "app.js", "small.png", "countries.json", "style.css", "app.webmanifest"]
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return
 url.search=''
 e.respondWith((async()=>{
  const cache=await caches.open(version),cached=await cache.match(url.href)
  if(cached&&!url.pathname.includes('/stations/'))return cached
  try{const r=await fetch(e.request);if(r.ok)await cache.put(url.href,r.clone());return r.ok?r:cached||r}catch{return cached||Response.error()}
 })())
}
