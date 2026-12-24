// keeps Explore working with no signal after the first load
const C='atomz-explore-v1';
const FILES=['./','../art/brand.svg','../art/display.woff','../art/regular.woff2','../art/bold.woff2'];
self.addEventListener('install',ev=>ev.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
self.addEventListener('fetch',ev=>{
 const r=ev.request;if(r.method!=='GET')return;
 const want=r.mode==='navigate'?'./':r;
 ev.respondWith(caches.open(C).then(async c=>{
  const hit=await c.match(want,{ignoreSearch:true});
  const net=fetch(r).then(res=>{if(hit&&res.ok)c.put(want,res.clone());return res});
  if(hit){ev.waitUntil(net.catch(()=>{}));return hit}
  return net}))});
