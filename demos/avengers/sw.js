// network first, so changes show at once; the saved copy is only for no signal
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open('av').then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))})
