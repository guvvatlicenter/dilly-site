const C='dilly-v285';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/','/index.html','/favicon-v3.svg','/icons/icon-192-v4.png'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  /* video and audio stream with range requests straight from the network */
  if(r.headers.has('range')||/\.(mp4|webm|mp3|m4a)$/.test(u.pathname))return;
  /* pages and code always ask the server first (no stale copies); images and sounds may use the normal cache */
  const fresh=r.mode==='navigate'||/\.(html|js|json|webmanifest)$/.test(u.pathname)||u.pathname==='/';
  /* opening the app: the page from the network if it comes within 2 seconds, otherwise the saved copy at once (no long white screen on a slow connection) */
  if(r.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(C);const saved=await c.match(r);
   const net=fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'})).then(res=>{if(res.redirected)return Response.redirect(res.url,302);if(res.status===200)c.put(r,res.clone());return res});
   if(!saved)return net.catch(()=>caches.match('/'));
   return Promise.race([net.catch(()=>saved),new Promise(ok=>setTimeout(()=>ok(saved),2000))])})());return}
  e.respondWith(fetch(fresh?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):r).then(res=>{if(res.redirected&&r.mode==='navigate')return Response.redirect(res.url,302);if(res.status===200){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('/'))));
});
