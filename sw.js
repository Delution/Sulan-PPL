// The immutable release directory is retained on GitHub in future releases.
importScripts('./release-1.4.2/release.js');
const R=self.SULAN_RELEASE,C='sulan-v'+R.version,scope=self.registration.scope;
const url=path=>new URL(path,scope).href;
const shell=url('index.html');
const assets=[shell,url('manifest.webmanifest'),url('icon-192.png?v=112'),url('icon-512.png?v=112'),...R.assets.map(name=>url(R.directory+'/'+name))];
const known=new Set(assets);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(C);
  try{
    await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})));
    const html=await (await cache.match(shell)).text();
    if(!html.includes('data-release="'+R.version+'"'))throw Error('Release ännu inte komplett');
  }catch(e){await caches.delete(C);throw e}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Retain at most the previous app shell for tabs still running that release.
  const keys=(await caches.keys()).filter(k=>k.startsWith('sulan-v')&&k!==C);
  await Promise.all(keys.slice(0,-1).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||!u.href.startsWith(scope))return;
  if(req.mode==='navigate'){
    // All navigations to the app use the installed, complete release.
    if(u.pathname===new URL(scope).pathname||u.pathname===new URL(shell).pathname)
      event.respondWith(caches.open(C).then(async c=>await c.match(shell)||fetch(req)));
    return;
  }
  if(known.has(u.href)){
    event.respondWith(caches.open(C).then(async c=>await c.match(req)||fetch(req)));return;
  }
  // Old tabs may still need immutable files from the prior version.
  if(u.pathname.startsWith(new URL('release-',scope).pathname))
    event.respondWith(caches.match(req).then(r=>r||fetch(req)));
});
