// Oyunu güncellediğinde aşağıdaki numarayı artır, telefon yeni sürümü indirir.
const V='cag-ve-sinir-v4';
const FILES=["./", "three.min.js", "grafik.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "alegreya-sans-latin-ext-500-normal.woff2", "alegreya-sans-latin-500-normal.woff2", "alegreya-sans-latin-ext-700-normal.woff2", "alegreya-sans-latin-700-normal.woff2", "alegreya-sans-latin-ext-800-normal.woff2", "alegreya-sans-latin-800-normal.woff2", "grenze-latin-ext-800-normal.woff2", "grenze-latin-800-normal.woff2"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
/* v2 sayfası kendini yenilemeyi bilmez; v2'den geçişte açık oyunu bir kez yeniler (maç kayıtlıdır) */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(async k=>{
  const old=k.filter(n=>n.startsWith('cag-ve-sinir-')&&n!==V);
  await Promise.all(old.map(n=>caches.delete(n)));
  await self.clients.claim();
  if(old.includes('cag-ve-sinir-v2'))for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.open(V).then(async c=>await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||fetch(e.request)));
});
