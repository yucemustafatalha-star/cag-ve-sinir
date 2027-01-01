/* Çağ ve Sınır: sesler. Gerçek ses kayıtlarını sesler-16.bin paketinden çalar (kaynaklar ve lisans: SES-LISANS.txt).
   Paket menüdeyken iner ve açılır, oyun sırasında yalnızca çalınır. Oyun kurallarına dokunmaz, S durumunu okur. */
window.Ses=(()=>{
'use strict';
const PAK='sesler-16.bin',buf={},kinds={},mix=(a,b,k)=>a+(b-a)*k,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;
/* paket: 4 bayt başlık boyu, başlık {ad:[yer,boy]}, ardından mp3'ler. Adın sonundaki sayı çeşittir, çalarken rastgele biri seçilir */
let left=-1,busy=false;
async function load(){if(busy||!left)return;busy=true;try{const q=await fetch(PAK);if(!q.ok)throw 0;const d=await q.arrayBuffer(),n=new DataView(d).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(d,4,n))),O=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new O(1,1,32000);
  left=Object.keys(H).length;for(const k in H){const[a,l]=H[k];try{buf[k]=buf[k]||await new Promise((r,j)=>c.decodeAudioData(d.slice(4+n+a,4+n+a+l),r,j));const t=k.replace(/\d+$/,'');(kinds[t]=kinds[t]||[]).includes(k)||kinds[t].push(k)}catch{}left--}}catch{left=-1}busy=false}
addEventListener('online',load);

/* ---------- karıştırıcı ---------- */
let ac=null,out,war,amb={},mute=false,live=0;const last={},ear={x:0,y:0,rx:1,ry:0,R:500,v:1};
const MAX=18,/* aynı anda en çok ses. Kalabalık savaşta küçük sesler MAX-6'da durur, patlamaya yer kalır */
 GAP={blade:.06,arrow:.14,bow:.1,musket:.06,mg:.13,rpg:.12,cannon:.1,sling:.15,stone:.12,boom:.09,big:.12,fall:.25,cry:.45,ouch:.3,charge:9,cruise:.05,whistle:.1,prop:.5,jet:.5,horn:2.5,nuke:.3},BIG={big:1,nuke:1,lift:1,cruise:1,siren:1,fall:1,boom:1,horn:1,win:1,lose:1,tap:1,coin:1,drum:1,whistle:1,charge:1};
function wake(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=mute?0:.9;const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.knee.value=14;c.ratio.value=5;c.attack.value=.004;c.release.value=.22;war=ac.createGain();war.connect(out);out.connect(c);c.connect(ac.destination);if(left<0)load()}if(ac.state!='running')ac.resume().catch(()=>{})}catch{}}
/* v ses, p sağ sol (-1..1), at gecikme, r hız. UI sesleri doğrudan out'a, savaş sesleri war'a gider */
function play(k,v=1,p=0,at=0,r=1,ui){if(mute||!ac||ac.state!='running'||v<.03)return false;const t=ac.currentTime+at,L=kinds[k];if(!L||last[k]!=null&&Math.abs(t-last[k])<(GAP[k]||0)||live>=(BIG[k]?MAX:MAX-6))return false;const b=buf[L[Math.random()*L.length|0]];if(!b)return false;last[k]=t;
 const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=r*(ui?1:.93+Math.random()*.14);g.gain.value=Math.min(1,v);s.connect(g);let e=g;if(p&&ac.createStereoPanner){e=ac.createStereoPanner();e.pan.value=cl(p,-.85,.85);g.connect(e)}e.connect(ui?out:war);live++;s.onended=()=>{live--;e.disconnect();g.disconnect()};s.start(t);return true}
/* haritadaki bir noktanın sesi: ekranın ortasından uzaklaştıkça kısılır, yakınlaşınca artar */
const hear=(x,y)=>{const d=Math.hypot(x-ear.x,y-ear.y)/ear.R;return ear.v/(1+d*d*1.6)},side=(x,y)=>(x-ear.x)*ear.rx+(y-ear.y)*ear.ry;
const at=(k,x,y,v=1,w=0,r=1,min=0)=>play(k,Math.max(min,hear(x,y)*v),side(x,y)*.8,w,r);

/* ---------- savaş ---------- */
let seen=new WeakSet,fell=new WeakSet,air=new WeakMap,heat={melee:0,guns:0},tick=0;
function hit(f,age){const{x,y}=f,g=age(f.o),X=f.X??x,Y=f.Y??y;
 if(f.txt||f.ping)return;
 if(f.nuke){const t=ac.currentTime,G=war.gain;play('nuke',Math.max(.75,hear(x,y)),side(x,y)*.4,0,f.nuke>1?.82:1);/* öbür sesler bir an boğulur */for(const k in amb)amb[k].g.gain.setTargetAtTime(0,t,.1);heat.melee=heat.guns=0;if(f.nuke>1)play('nuke',.7,-side(x,y)*.4,.75,.68);return}
 if(f.ruin)return at('fall',x,y,1.1),at('boom',x,y,.8,.05);
 if(f.die)return Math.random()<.4&&!f.ruin&&at('ouch',x,y,.6);
 if(f.blast)return at('big',x,y,1.3,0,1,.3);if(f.bomb)return at('boom',x,y,1.1,0,.9);if(f.crash)return at('big',x,y,.9,0,1.15);
 const v=hear(x,y);if(f.air||f.air2){heat.guns+=v;return at('mg',x,y,.7,0,f.air?1.15:1)}
 const gun=()=>{if(g<2){if(at('bow',x,y,.85))at('arrow',X,Y,.8,.25)}else if(g==2)at('musket',x,y,.75);else if(g==3)at('mg',x,y,.75);else if(at('rpg',x,y,.8))at('boom',X,Y,.65,.35,1.15)},heavy=l=>{if(g<2){if(at('sling',x,y,.9))at('stone',X,Y,1,l||.8)}else if(g<4){if(at('cannon',x,y,1,0,g==3?.88:1))at('boom',X,Y,.9,.5)}else if(at('rpg',x,y,1,0,.85))at('boom',X,Y,1,.6)};
 heat[g<2||f.u==0&&g<3?'melee':'guns']+=v;
 /* iki ordu çarpışınca nara atılır, savaş sürdükçe ara ara yinelenir */if(f.u!=null&&f.u!=3&&heat.melee+heat.guns>4)at('charge',x,y,1.1);
 if(f.u==0&&g>1&&Math.random()<.06)at('cry',x,y,.8);if(f.sg)return heavy(.9);if(f.dk)return f.dk=='gun'?heavy():gun();
 if(f.u==null||f.u==1)return gun();
 if(f.u==2&&g>2)return g>3?at('cannon',x,y,.85,0,1.25):at('mg',x,y,.7,0,.9);
 if(g>1&&f.u==0)return at(g==2?'musket':'mg',x,y,.6,0,1.1);
 at('blade',x,y,.7);if(Math.random()<.14)at('cry',x,y,.85)}
/* her karede: o = {S, fx, age, inv, w, h, zoom, run} */
function frame(o,dt){if(!ac||mute||ac.state!='running')return;const{S}=o;
 tick-=dt;if(tick<=0){tick=.1;const c=o.inv(o.w/2,o.h*.48),r=o.inv(o.w,o.h*.48);if(c&&r){const dx=r[0]-c[0],dy=r[1]-c[1],q=dx*dx+dy*dy||1;if(isFinite(c[0]+c[1]+q))Object.assign(ear,{x:c[0],y:c[1],rx:dx/q,ry:dy/q,R:Math.max(160,Math.sqrt(q)*1.1,Math.sqrt(q)*o.h/o.w),v:mix(.5,1,cl((o.zoom-.6)/2.2))})}
  for(const k in heat){heat[k]*=.86;const v=o.run?Math.min(.7,heat[k]*.05):0;if(!amb[k]&&v>.01&&buf[k+0]){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k+0];s.loop=true;s.loopStart=.1;s.loopEnd=12.1;g.gain.value=0;s.connect(g);g.connect(war);s.start();amb[k]={s,g,q:0}}const a=amb[k];if(a){a.g.gain.setTargetAtTime(v,ac.currentTime,v?.35:.5);a.q=v>.01?0:a.q+.1;if(a.q>4){a.s.stop();a.g.disconnect();delete amb[k]}}}}
 if(!o.run)return;
 for(const f of o.fx)if(!seen.has(f)){seen.add(f);hit(f,o.age)}
 for(const b of S.b){const F=o.fly(b.k),s=b.t*F,nk=F>=6;if(b.t<0)continue;if(!seen.has(b)){seen.add(b);if(s<.5)at(nk?'lift':'cruise',b.x,b.y,1.3,0,1,nk?.45:.25)}if(!fell.has(b)&&F-s<1.25){fell.add(b);at('whistle',b.X,b.Y,.9,0,nk?.8:1,nk?.35:.12)}}
 for(const a of S.a){const q=air.get(a);if(!a.st||a.w>0&&a.st==1){if(q)air.delete(a);continue}const k=o.age(a.o)>3?'jet':'prop';if(!q){air.set(a,{am:a.am});at(k,a.x,a.y,.9,0,.9)}else if(q.am==4&&a.am<4){q.am=a.am;at(k,a.X,a.Y,1);at('whistle',a.X,a.Y,.7,0,1.25)}}}
const ui=(k,v=1)=>play(k,v,0,0,1,1);
load();
return{wake,frame,ui,set mute(m){mute=m;if(ac)out.gain.setTargetAtTime(m?0:.9,ac.currentTime,.03)},sleep(){if(ac&&ac.state=='running')ac.suspend().catch(()=>{})},get info(){return{live,hazir:Object.keys(buf).length,kalan:left,durum:ac&&ac.state,ugultu:Object.keys(amb),ear}}}
})();
