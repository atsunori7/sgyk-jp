// 電波がないときも開けるように、ツールのファイル一式を端末に保存しておく。
// ファイルを差し替えるときは VERSION も変える（変わると、次に開いたとき新しい版になる）
const VERSION='08a789e639',CACHE='keisoku-'+VERSION;
const FILES=['./','app.js','dxf.js','pdfx.js','walls.js','clip.js','pdflib.js','pdfworker.js','cmaps.json','manifest.json','favicon-sg.png','icon-sg-180.png','icon-sg-192.png','icon-sg-512.png'];
const key=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  // 1つでも取れなければ保存を中止し、前の版を使い続ける
  await Promise.all(FILES.map(async p=>{const r=await fetch(key(p)+'?v='+VERSION,{cache:'reload'});if(!r.ok)throw Error(p+' '+r.status);await c.put(key(p),new Response(await r.blob(),{headers:{'Content-Type':r.headers.get('Content-Type')||''}}))})).catch(async x=>{await caches.delete(CACHE);throw x});
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('keisoku-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
  const k=e.request.mode==='navigate'?key('./'):u.origin+u.pathname;
  e.respondWith((async()=>{const c=await caches.open(CACHE),r=await c.match(k);return r||fetch(e.request)})());
});
