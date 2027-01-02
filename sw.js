// Oyunu güncellediğinde numarayı artır. Aynı numara index.html içinde da var: VER, grafik.js?v= ve ses.js?v=
const V='cag-ve-sinir-v22';
/* KEEP hiç değişmeyen dosyalar: telefonda varsa eski kayıttan alınır, zayıf internette güncelleme hızlı iner. Biri değişirse adını değiştir */
/* CORE inmezse kurulum olmaz. REST inmezse oyun yine kurulur, eksik dosya sonra internetten gelir */
const CORE=["./", "three.min.js", "haritalar.js?v=22", "grafik.js?v=22", "ses.js?v=22"];
const REST=["sesler-16.bin", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "alegreya-sans-latin-ext-500-normal.woff2", "alegreya-sans-latin-500-normal.woff2", "alegreya-sans-latin-ext-700-normal.woff2", "alegreya-sans-latin-700-normal.woff2", "alegreya-sans-latin-ext-800-normal.woff2", "alegreya-sans-latin-800-normal.woff2", "grenze-latin-ext-800-normal.woff2", "grenze-latin-800-normal.woff2"];
const KEEP=f=>f=='three.min.js'||REST.includes(f);
const put=async(c,f)=>{const o=KEEP(f)&&await caches.match(f);if(o)return c.put(f,o);await c.add(new Request(f,{cache:'reload'}))};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{await Promise.all(CORE.map(f=>put(c,f)));await Promise.allSettled(REST.map(f=>put(c,f)))}).then(()=>self.skipWaiting())));
/* v5 ve öncesi yeni sürümü arka plandan dönünce aramıyordu; o sürümlerden geçişte açık oyunu bir kez yeniler (maç kayıtlıdır) */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(async k=>{
  const old=k.filter(n=>n.startsWith('cag-ve-sinir-')&&n!==V);
  await Promise.all(old.map(n=>caches.delete(n)));
  await self.clients.claim();
  if(old.some(n=>+n.slice(14)<6))for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})));
/* sayfa: internet varsa hep yenisi, 3 saniyede gelmezse ya da internet yoksa kayıtlı olan */
async function page(){
  const c=await caches.open(V),old=await c.match('./');
  const net=fetch('./',{cache:'no-store'}).then(r=>r.ok?r:Promise.reject());
  if(!old)return net;
  return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),3000))]);
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(e.request.mode==='navigate'?page():caches.open(V).then(async c=>await c.match(e.request)||fetch(e.request)));
});
