/* Çağ ve Sınır: sesler. Bütün sesler kodla üretilir, ses dosyası indirilmez.
   Dalgalar menüdeyken parça parça hesaplanır (B), oyun sırasında yalnızca çalınır. Oyun kurallarına dokunmaz, S durumunu okur. */
window.Ses=(()=>{
'use strict';
const SR=32000,TAU=Math.PI*2,raw={},buf={},rn=()=>Math.random()*2-1,mix=(a,b,k)=>a+(b-a)*k,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;

/* ---------- dalga araçları ---------- */
const mk=(len,f)=>{const n=len*SR|0,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f(i/SR,i);return a};
/* f kesme frekansı: sayı ya da zamana göre değişen işlev */
const lp=(a,f)=>{let y=0,z=0,k=0;const v=typeof f=='function';if(!v)k=1-Math.exp(-TAU*f/SR);for(let i=0;i<a.length;i++){if(v&&i%16==0)k=1-Math.exp(-TAU*f(i/SR)/SR);y+=k*(a[i]-y);z+=k*(y-z);a[i]=z}return a};
const hp=(a,f)=>{let y=0;const k=1-Math.exp(-TAU*f/SR);for(let i=0;i<a.length;i++){y+=k*(a[i]-y);a[i]-=y}return a};
const bp=(a,f,q)=>{let l=0,b=0,g=0;const v=typeof f=='function',d=1/q;if(!v)g=2*Math.sin(Math.PI*Math.min(f,5000)/SR);for(let i=0;i<a.length;i++){if(v&&i%16==0)g=2*Math.sin(Math.PI*Math.min(f(i/SR),5000)/SR);l+=g*b;b+=g*(a[i]-l-d*b);a[i]=b*d}return a};
const noise=len=>mk(len,rn);
const env=(a,f)=>{for(let i=0;i<a.length;i++)a[i]*=f(i/SR);return a};
const add=(a,b,g=1,at=0,wrap)=>{const o=at*SR|0;for(let i=0;i<b.length;i++){let j=i+o;if(j>=a.length){if(!wrap)break;j%=a.length}a[j]+=b[i]*g}return a};
const drive=(a,g)=>{for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*g);return a};
const norm=(a,p=.9)=>{let m=1e-6;for(const v of a)m=Math.max(m,Math.abs(v));m=p/m;for(let i=0;i<a.length;i++)a[i]*=m;return a};
const tail=(a,s)=>{const n=Math.min(a.length,s*SR|0);for(let i=0;i<n;i++)a[a.length-1-i]*=i/n;return a};
/* açık hava yankısı; çalarken işlemci harcamasın diye dalganın içine işlenir */
const echo=(a,wet,len,dark=1800)=>{const n=a.length+(len*SR|0),o=new Float32Array(n),w=new Float32Array(n);for(const[d,g]of[[.0437,1],[.0571,-1],[.0713,1],[.0897,-1]]){const k=d*SR|0,fb=Math.pow(.001,d/(len*1.4)),c=new Float32Array(n);let z=0;for(let i=0;i<n;i++){const y=i>=k?c[i-k]:0;z+=.45*(y-z);c[i]=(i<a.length?a[i]:0)+z*fb;w[i]+=y*g}}
 lp(w,dark);for(let i=0;i<n;i++)o[i]=(i<a.length?a[i]:0)+w[i]*wet;return tail(o,len*.5)};
const sweep=(len,f,amp)=>{let p=0;return mk(len,t=>{p+=TAU*f(t)/SR;return Math.sin(p)*amp(t)})};
/* tablet ve telefon hoparlörü 200 Hz altını veremez: patlamanın gövdesini orta tonlara da taşır */
const body=(a,k)=>{const m=hp(hp(drive(a.slice(),3),260),260);lp(m,2600);hp(a,38);return drive(add(a,m,k),1.2)};
/* dağınık çıtırtı: kopan taş, tahta, toprak */
const debris=(len,n,f0,f1,late=1)=>{const o=mk(len,()=>0);for(let i=0;i<n;i++){const at=Math.pow(Math.random(),late)*len*.85,d=.012+Math.random()*.05;add(o,bp(env(noise(d*3),t=>Math.exp(-t/d*2)),mix(f0,f1,Math.random()),2),(.3+Math.random()*.7)*(1-at/len),at)}return o};

/* ---------- silahlar ---------- */
const shot=(s,body)=>{const a=env(hp(noise(.5),900),t=>Math.exp(-t*85)*1.1),b=env(lp(noise(.5),t=>400+body*Math.exp(-t*28)),t=>Math.exp(-t*19)*2.2);add(a,b);add(a,sweep(.3,t=>70+150*Math.exp(-t*35),t=>Math.exp(-t*22)*.8));drive(a,1.7);
 const o=mk(.75,()=>0);add(o,a);for(const[at,g,f]of[[.085+s*.02,.24,1500],[.17+s*.03,.15,1000],[.29+s*.03,.09,700]])add(o,lp(a.slice(),f),g,at);return tail(echo(o,.14,.45),.2)};
const blade=f=>{const P=[1,1.47,2.09,2.76,3.61,4.37],o=mk(.55,()=>0);P.forEach((m,i)=>{const F=f*m*(1+rn()*.02),d=9+i*5+Math.random()*5,g=.5/(1+i*.45);if(F<14000)add(o,mk(.5,t=>Math.sin(TAU*F*t)*Math.exp(-t*d)*g))});
 add(o,env(hp(noise(.08),2500),t=>Math.exp(-t*90)),.8);add(o,env(bp(noise(.12),420,1.2),t=>Math.exp(-t*45)),.9);return tail(echo(o,.1,.25,3000),.1)};
const bow=s=>{const o=mk(.5,()=>0);for(let j=0;j<4;j++){let p=0;const f=150+j*22+s*20,at=j*.028*Math.random()*2;add(o,lp(mk(.16,t=>{p+=f*(1+.5*Math.exp(-t*50))/SR;return(p%1*2-1)*Math.exp(-t*34)}),1500),.55,at);add(o,env(bp(noise(.34),t=>2600-t*4200,1.6),t=>Math.sin(Math.PI*cl(t/.34))**2),.5,at+.02)}return tail(o,.08)};
const cannon=s=>{const len=1.1,a=env(lp(noise(len),t=>260+2600*Math.exp(-t*16)),t=>Math.min(1,t*700)*(Math.exp(-t*7)*2.4+Math.exp(-t*2.8)*.35));add(a,env(hp(noise(.1),1200),t=>Math.exp(-t*70)),.9);add(a,sweep(.8,t=>46+s*6+130*Math.exp(-t*22),t=>Math.exp(-t*7)*1.5));return echo(body(drive(a,1.9),1.5),.3,1.1,1100)};
/* p: uzunluk, d: derinlik, b: parlaklık, n: savrulan parça */
const blast=(p,d,b,n)=>{const a=env(lp(noise(p),t=>d*2.6+b*Math.exp(-t*9/p)),t=>Math.min(1,t*500)*(Math.exp(-t*8/p)*2+Math.exp(-t*3.4/p)*.8)*(1+.25*Math.sin(t*41+Math.sin(t*17)*2)));
 add(a,env(hp(noise(.14),1500),t=>Math.exp(-t*48)),1);add(a,sweep(p*.8,t=>d*.45+d*1.3*Math.exp(-t*14),t=>Math.exp(-t*5/p)*1.5));drive(a,1.8);add(a,debris(p,n,500,3200,1.3),.34,.08);return echo(body(a,1.5),.32,p*.8,1200)};
const nuke=()=>{const len=8,a=env(lp(noise(len),t=>130+3800*Math.exp(-t*2.6)+120*Math.exp(-((t-2.2)**2))),t=>Math.min(1,t*200)*(Math.exp(-t*2.2)*1.9+1.15*Math.exp(-((t-1.5)**2)/2.2)+.75*Math.exp(-t*.42))*(1+.3*Math.sin(t*23+3*Math.sin(t*5.3))));
 add(a,env(hp(noise(.3),900),t=>Math.exp(-t*18)),1.3);add(a,sweep(6,t=>34+70*Math.exp(-t*1.8),t=>Math.min(1,t*40)*Math.exp(-t*.6)*1.5));
 /* ardından gelen rüzgar */add(a,env(bp(noise(6),t=>300+260*Math.sin(t*.9),.9),t=>Math.sin(Math.PI*cl(t/6))**2),.9,1.6);drive(a,1.5);add(a,debris(5,90,250,1400,.9),.3,.5);return echo(body(a,1.3),.3,1.6,900)};
const collapse=()=>{const a=env(lp(noise(1.9),t=>300+900*Math.exp(-t*3)),t=>Math.min(1,t*14)*Math.exp(-t*2.2)*(1+.5*Math.sin(t*31+2*Math.sin(t*11))));drive(a,2);add(a,debris(1.9,70,180,1700,.9),.9);return echo(a,.2,.6,1200)};
const stone=()=>{const a=env(lp(noise(.7),t=>220+900*Math.exp(-t*24)),t=>Math.exp(-t*11)*2);add(a,sweep(.4,t=>50+90*Math.exp(-t*30),t=>Math.exp(-t*12)*1.4));drive(a,1.5);add(a,debris(.7,16,400,2200,1.4),.5,.04);return echo(a,.15,.4)};
const sling=()=>{const o=mk(1.1,()=>0);add(o,env(bp(noise(.2),240,3),t=>Math.exp(-t*24)),2);for(const[f,g]of[[96,1],[171,.6],[263,.4]])add(o,mk(.4,t=>Math.sin(TAU*f*t)*Math.exp(-t*16)*g),.8,.03);add(o,env(bp(noise(.9),t=>500+700*Math.sin(Math.PI*t/.9),1.3),t=>Math.sin(Math.PI*cl(t/.9))**2),.55,.1);return tail(o,.1)};
/* roket: k saniyede tam güce çıkar, sonra uzaklaşır */
const rocket=(len,k,f)=>{const a=env(bp(noise(len),t=>f*(.5+1.5*cl(t/k))*mix(1,.45,cl((t-k)/(len-k))),.8),t=>(t<k?Math.pow(t/k,.6):Math.pow(1-cl((t-k)/(len-k)),1.5))),b=env(lp(noise(len),t=>420*mix(1,.5,cl((t-k)/(len-k)))),t=>(t<k?.5+.5*t/k:Math.pow(1-cl((t-k)/(len-k)),1.2))*(1+.5*Math.sin(TAU*27*t+3*Math.sin(t*19))));
 add(a,b,2.6);add(a,env(hp(noise(.12),700),t=>Math.exp(-t*40)),1);return echo(drive(a,1.8),.2,.6,1500)};
const whistle=()=>{const a=sweep(1.3,t=>2100-1250*Math.pow(t/1.3,1.4)+14*Math.sin(t*60),t=>Math.pow(t/1.3,1.6)*.6);add(a,env(bp(noise(1.3),t=>1700-800*t,2),t=>Math.pow(t/1.3,2)),.7);return tail(a,.04)};
const siren=()=>{const F=t=>t<1.5?170+290*(1-Math.exp(-t*2.3)):t<3?452:452*Math.exp(-(t-3)*.42),A=t=>Math.min(1,t*3)*cl((5-t)/1.4),o=mk(5,()=>0);for(const[m,g]of[[1,1],[1.2,.8]]){let p=0;add(o,mk(5,t=>{p+=F(t)*m/SR;const q=p*TAU;return(Math.sin(q)+.5*Math.sin(2*q)+.34*Math.sin(3*q)+.2*Math.sin(4*q)+.12*Math.sin(6*q))*A(t)*g}))}return echo(lp(o,2600),.4,1.2,1600)};
const prop=()=>{let p=0;const g=t=>Math.exp(-((t-1.9)**2)/.9),d=t=>1+.13*Math.tanh((1.9-t)*2.2),a=mk(4,t=>{p+=78*d(t)/SR;const q=p%1;return(Math.exp(-q*7)*2-.3+.4*Math.sin(TAU*p*3)+rn()*.25)*g(t)});return tail(drive(lp(a,t=>700+1700*g(t)),1.5),.3)};
const jet=()=>{const g=t=>t<1.5?Math.exp(-((t-1.5)**2)/.28):Math.exp(-((t-1.5)**2)/1.5),a=env(bp(noise(4),t=>1500-950*cl((t-1)/1.4),.9),g);add(a,env(lp(noise(4),t=>300+900*g(t)),g),2.2);add(a,sweep(4,t=>2700-1300*cl((t-1)/1.3),t=>g(t)*.1));return tail(drive(a,1.6),.4)};
/* insan sesi: boğazı yırtılırcasına bağıran asker. f perde, k söz: 0 "haaa", 1 "hurraa", 2 "hey!", 3 vurulan asker.
   Ses telleri (düzensiz, hırıltılı testere dişi) ağız boşluğunun dört tınısından geçer, tınılar söze göre kayar */
const yell=(f,len,k)=>{let p=0,j=0,g=0;const ur=.24,rr=.1,U=t=>k==1?cl((t-ur)/.1):1,pit=t=>{const u=t/len;return k==3?1.12-.5*u:k==2?.9+.35*Math.sin(Math.PI*cl(u*1.15)):.78+.34*cl(t/.28)-.26*cl((u-.72)/.28)},rough=45+Math.random()*30,
 v=mk(len,t=>{j+=rn()*.02-j*.02;g+=(rn()-g)*.25;p+=f*pit(t)*(1+j*.12+.018*Math.sin(t*36))/SR;const q=p%1;return((q<.62?q/.62:1-(q-.62)/.19)*1.1-.45)*(1+.42*Math.sin(TAU*rough*t+2*j))+g*.5*(t<.09&&k!=1?3:.7)}),
 w=(a,b)=>t=>mix(a,b,U(t)),e=k==2?t=>cl((t-.1)/(len-.1)):()=>0,o=mk(len,()=>0),T=.93+Math.random()*.16;
 for(const[F,q,G]of[[t=>T*(k==2?mix(720,480,e(t)):w(420,880)(t)),5,1],[t=>T*(k==2?mix(1700,2050,e(t)):w(950,1380)(t)),7,.95],[()=>2750*T,8,.75],[()=>3650*T,8,.5]])add(o,bp(v.slice(),F,q),G);
 env(o,t=>Math.min(1,t*(k==1?22:14))*Math.pow(cl((len-t)/(k==3?len*.8:.28)),1.2)*(k==1&&t>ur-rr&&t<ur+.04?.45+.4*Math.sin(TAU*27*t):1));return drive(norm(o,1),2.2)};
/* bir ağızdan bağıran bölük: n asker, her biri az farklı perdede ve anda */
const pitch=(a,r)=>{const o=new Float32Array(a.length/r|0);for(let i=0;i<o.length;i++){const q=i*r,j=q|0;o[i]=mix(a[j],a[j+1]||0,q-j)}return o};
const crowd=(n,len,k,far)=>{const V=[215,250,285,190,320,265].slice(0,Math.min(6,n)).map(f=>yell(f,len*(.85+Math.random()*.2),k)),o=mk(len+.45,()=>0);for(let i=0;i<n;i++)add(o,pitch(V[i%V.length],.9+Math.random()*.22),.45+Math.random()*.55,Math.pow(Math.random(),1.6)*.32);return echo(hp(o,200),far,.8,2400)};
/* boru ve davul */
const brass=(f,len)=>{let p=0;return mk(len,t=>{const e=Math.min(1,t*14)*cl((len-t)*9),b=e*(.75+.25*Math.exp(-t*5));p+=f*(1-.03*Math.exp(-t*40)+.004*Math.sin(t*33))/SR;let v=0;for(let n=1;n<10;n++)v+=Math.sin(TAU*p*n)*Math.pow(b*.78,n-1);return v*e*.4})};
const tune=(L,len)=>{const o=mk(len,()=>0);for(const[f,at,d,g=1]of L)add(o,brass(f,d),g,at);return echo(o,.28,1,2200)};
const drum=()=>{const o=mk(.9,()=>0);for(const[at,g]of[[0,.8],[.2,.55],[.4,1]]){add(o,sweep(.45,t=>72+70*Math.exp(-t*32),t=>Math.exp(-t*11)),g,at);add(o,env(bp(noise(.1),380,1),t=>Math.exp(-t*50)),g*1.3,at)}return echo(drive(o,1.6),.2,.5)};
const ring=(L,len,d)=>{const o=mk(len,()=>0);for(const[f,at]of L)for(const[m,g]of[[1,1],[2.01,.35],[3.03,.14]])add(o,mk(len-at,t=>Math.sin(TAU*f*m*t)*Math.exp(-t*d*m)*Math.min(1,t*300)),g,at);return tail(o,.05)};
/* uzaktan gelen savaş uğultusu: öbür seslerden karışan, başı sonuna bağlanan döngü */
const loopOf=(L,n,cut,len=6)=>{const o=mk(len,()=>0);for(let i=0;i<n;i++){const s=raw[L[Math.random()*L.length|0]];if(s)add(o,s,.25+Math.random()*.75,(i+Math.random())/n*len,1)}/* süzgeç iki tur döner ki dikiş duyulmasın */const w=new Float32Array(o.length*2);w.set(o);w.set(o,o.length);return lp(w,cut).slice(o.length)};

/* ad: [ses düzeyi, üretici]. Adın sonundaki sayı çeşittir, çalarken rastgele biri seçilir */
const B={tap:[.3,()=>ring([[520,0],[780,.012]],.16,30)],coin:[.3,()=>ring([[1318,0],[1760,.07],[2637,.13]],.6,9)],
 drum:[.7,drum],horn:[.6,()=>tune([[147,0,.55],[220,.42,1.0],[147,.42,1.0,.4]],1.5)],
 win:[.6,()=>tune([[262,0,.2],[330,.17,.2],[392,.34,.2],[523,.51,.9],[392,.51,.9,.5],[330,.51,.9,.4]],1.5)],lose:[.55,()=>tune([[220,0,.45],[208,.4,.45],[165,.8,1.1],[110,.8,1.1,.6]],2)],
 blade0:[.75,()=>blade(1500)],blade1:[.75,()=>blade(1950)],blade2:[.75,()=>blade(2500)],blade3:[.75,()=>blade(1150)],
 bow0:[.6,()=>bow(0)],bow1:[.6,()=>bow(1)],sling0:[.7,sling],stone0:[.85,stone],stone1:[.85,stone],
 musket0:[.8,()=>shot(0,3600)],musket1:[.8,()=>shot(1,3000)],musket2:[.8,()=>shot(2,4200)],
 mg0:[.75,()=>{const o=mk(1.1,()=>0),s=shot(0,5200);for(let i=0;i<5;i++)add(o,s,.8+Math.random()*.2,i*.082);return tail(o,.2)}],mg1:[.75,()=>{const o=mk(1,()=>0),s=shot(1,6200);for(let i=0;i<4;i++)add(o,s,.8+Math.random()*.2,i*.07);return tail(o,.2)}],
 cannon0:[.95,()=>cannon(0)],cannon1:[.95,()=>cannon(1)],boom0:[.95,()=>blast(1,85,3200,22)],boom1:[.95,()=>blast(1.2,70,2500,28)],boom2:[.95,()=>blast(.9,100,3900,18)],big0:[1,()=>blast(2.1,58,3000,50)],big1:[1,()=>blast(2.3,52,2400,60)],
 fall0:[.85,collapse],rpg0:[.7,()=>rocket(1,.12,900)],rpg1:[.7,()=>rocket(1.15,.16,760)],cruise0:[.9,()=>rocket(3,.5,620)],lift0:[1,()=>rocket(6,2.1,430)],
 whistle0:[.6,whistle],siren:[.5,siren],prop0:[.8,prop],jet0:[.85,jet],nuke0:[1,nuke],
 cry0:[.6,()=>crowd(3,.9,0,.2)],cry1:[.6,()=>crowd(4,.55,2,.2)],cry2:[.6,()=>crowd(3,1.1,1,.2)],cry3:[.6,()=>crowd(2,.75,0,.2)],ouch0:[.5,()=>echo(yell(230,.5,3),.15,.4)],ouch1:[.5,()=>echo(yell(190,.6,3),.15,.4)],
 /* hücum: bütün ordunun narası */charge0:[.8,()=>crowd(26,2.5,1,.35)],charge1:[.8,()=>crowd(26,2.3,0,.35)],
 melee:[.8,()=>loopOf(['blade0','blade1','blade2','blade3','cry0','cry1','cry2','cry3','cry0','cry3','charge0','charge1'],100,2800)],
 guns:[.8,()=>loopOf(['musket0','musket1','musket2','mg0','mg1','boom0','cannon0','cry0','cry2','charge0','charge1'],46,1500)]};
const kinds={};for(const k in B)(kinds[k.replace(/\d$/,'')]=kinds[k.replace(/\d$/,'')]||[]).push(k);
const todo=Object.keys(B);let busy=false;
function build(){const t=performance.now();do if(make())return;while(performance.now()-t<15);setTimeout(build,16)}
function make(){const k=todo.shift();if(!k){busy=false;for(const q in raw)load(q);if(ac)for(const q in raw)delete raw[q];return true}raw[k]=norm(B[k][1](),.9*B[k][0]);load(k)}
function start(){if(busy||!todo.length)return;busy=true;setTimeout(build,60)}
/* iPhone ses motoru ilk dokunuşta açılır, o zamana kadar dalgalar raw içinde bekler */
function load(k){if(!ac||buf[k]||!raw[k])return;const b=ac.createBuffer(1,raw[k].length,SR);b.getChannelData(0).set(raw[k]);buf[k]=b}

/* ---------- karıştırıcı ---------- */
let ac=null,out,war,amb={},mute=false,live=0;const last={},ear={x:0,y:0,rx:1,ry:0,R:500,v:1};
const MAX=18,/* aynı anda en çok ses. Kalabalık savaşta küçük sesler MAX-6'da durur, patlamaya yer kalır */
 GAP={blade:.07,bow:.1,musket:.06,mg:.13,rpg:.12,cannon:.1,sling:.15,stone:.12,boom:.09,big:.12,fall:.25,cry:.45,ouch:.3,charge:9,cruise:.05,whistle:.1,prop:.5,jet:.5,horn:2.5,nuke:.3},BIG={big:1,nuke:1,lift:1,cruise:1,siren:1,fall:1,boom:1,horn:1,win:1,lose:1,tap:1,coin:1,drum:1,whistle:1,charge:1};
function wake(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=mute?0:.9;const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.knee.value=14;c.ratio.value=5;c.attack.value=.004;c.release.value=.22;war=ac.createGain();war.connect(out);out.connect(c);c.connect(ac.destination);for(const k in raw)load(k);if(!todo.length)for(const k in raw)delete raw[k]}if(ac.state!='running')ac.resume().catch(()=>{})}catch{}}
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
 const gun=()=>{if(g<2)at('bow',x,y,.75);else if(g==2)at('musket',x,y,.75);else if(g==3)at('mg',x,y,.75);else if(at('rpg',x,y,.8))at('boom',X,Y,.65,.35,1.15)},heavy=l=>{if(g<2){if(at('sling',x,y,.9))at('stone',X,Y,1,l||.8)}else if(g<4){if(at('cannon',x,y,1,0,g==3?.88:1))at('boom',X,Y,.9,.5)}else if(at('rpg',x,y,1,0,.85))at('boom',X,Y,1,.6)};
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
  for(const k in heat){heat[k]*=.86;const v=o.run?Math.min(.5,heat[k]*.035):0;if(!amb[k]&&v>.01&&buf[k]){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];s.loop=true;g.gain.value=0;s.connect(g);g.connect(war);s.start();amb[k]={s,g,q:0}}const a=amb[k];if(a){a.g.gain.setTargetAtTime(v,ac.currentTime,v?.35:.5);a.q=v>.01?0:a.q+.1;if(a.q>4){a.s.stop();a.g.disconnect();delete amb[k]}}}}
 if(!o.run)return;
 for(const f of o.fx)if(!seen.has(f)){seen.add(f);hit(f,o.age)}
 for(const b of S.b){const F=o.fly(b.k),s=b.t*F,nk=F>=6;if(b.t<0)continue;if(!seen.has(b)){seen.add(b);if(s<.5)at(nk?'lift':'cruise',b.x,b.y,1.3,0,1,nk?.45:.25)}if(!fell.has(b)&&F-s<1.25){fell.add(b);at('whistle',b.X,b.Y,.9,0,nk?.8:1,nk?.35:.12)}}
 for(const a of S.a){const q=air.get(a);if(!a.st||a.w>0&&a.st==1){if(q)air.delete(a);continue}const k=o.age(a.o)>3?'jet':'prop';if(!q){air.set(a,{am:a.am});at(k,a.x,a.y,.9,0,.9)}else if(q.am==4&&a.am<4){q.am=a.am;at(k,a.X,a.Y,1);at('whistle',a.X,a.Y,.7,0,1.25)}}}
const ui=(k,v=1)=>play(k,v,0,0,1,1);
start();
return{wake,frame,ui,set mute(m){mute=m;if(ac)out.gain.setTargetAtTime(m?0:.9,ac.currentTime,.03)},sleep(){if(ac&&ac.state=='running')ac.suspend().catch(()=>{})},get info(){return{live,hazir:Object.keys(buf).length,kalan:todo.length,durum:ac&&ac.state,ugultu:Object.keys(amb),ear}},B,norm,raw}
})();
