/* Çağ ve Sınır: üç boyutlu görüntü.
   Oyun kuralları index.html içindedir, bu dosya yalnızca çizer.
   three.min.js yüklenemezse veya telefon WebGL desteklemezse oyun eski iki boyutlu çizimle devam eder.
   Bölümler: gürültü, geometri kalemi, arazi, deniz, ağaçlar, şehirler, askerler, parçacıklar, kamera. */
window.Grafik=function(canvas,K){
'use strict';
const T=THREE,W=2016,H=3096,NO=9,CX=W/2,CY=H/2,MK=1.8,/* MK: harita kaç kat büyüdü, index.html ile aynı */TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
/* kenar yumuşatmayı son işlem katmanı (post) zaten yapıyor. Ekranın kendi yumuşatması yalnız post'un kapalı olduğu düşük kalitede açılır, yoksa aynı iş iki kez yapılır ve cihaz ısınır */
const Vk='cag-kalite-12',q0=(()=>{try{return Math.min(3,+localStorage.getItem(Vk)||0)}catch{return 0}})(),aa=q0>1;
const R=new T.WebGLRenderer({canvas,antialias:aa,alpha:true,powerPreference:'high-performance'});
R.info.autoReset=false;R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,50,6000);
const uNt={value:0},uDay={value:new T.Color(1,1,1)},uZ={value:1},uT={value:0},uCam={value:new T.Vector3()},uSun={value:new T.Vector3()};

/* ---------- gürültü ---------- */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const hash=(i,j,s=0)=>{let h=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y,p=0,s=0)=>{const i=Math.floor(x),j=Math.floor(y),q=p?v=>((v%p)+p)%p:v=>v;let u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 return mix(mix(hash(q(i),q(j),s),hash(q(i+1),q(j),s),u),mix(hash(q(i),q(j+1),s),hash(q(i+1),q(j+1),s),u),v)};
const fbm=(x,y,o=4,p=0,s=0)=>{let a=.5,t=0,n=0;for(let i=0;i<o;i++){t+=a*vn(x,y,p,s+i);n+=a;a*=.5;x*=2;y*=2;p*=2}return t/n};
const ridge=(x,y,o=4,s=0)=>{let a=.5,t=0,n=0;for(let i=0;i<o;i++){const v=1-Math.abs(2*vn(x,y,0,s+i)-1);t+=a*v*v;n+=a;a*=.5;x*=2.1;y*=2.1}return t/n};
const noiseTex=(()=>{const n=256,d=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4,u=i/n,v=j/n;
 d[k]=255*cl((fbm(u*6,v*6,5,6,1)-.5)*1.7+.5);d[k+1]=255*cl((fbm(u*32,v*32,3,32,9)-.5)*1.6+.5);d[k+2]=255*cl((fbm(u*10,v*10,4,10,17)-.5)*1.7+.5);d[k+3]=255*hash(i,j,5)}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t})();
const uN={value:noiseTex};let RTC=null;

/* ---------- ışık ---------- */
const sun=new T.DirectionalLight('#fff0d2',3.5),hemi=new T.HemisphereLight('#bcd6ee','#6d6a48',.95);scene.add(sun,sun.target,hemi);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;sun.shadow.radius=2;sun.shadow.autoUpdate=false;
{const s=new T.Scene(),g=new T.SphereGeometry(50,24,16),m=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.75,.82,.88),vec3(.2,.4,.75),smoothstep(0.,.8,h));c=mix(c,vec3(.17,.17,.11),smoothstep(.02,-.12,h));c+=vec3(9.,7.4,5.)*pow(max(dot(p,normalize(vec3(-.6,.7,-.35))),0.),90.);gl_FragColor=vec4(c,1.);}'});
 s.add(new T.Mesh(g,m));const pm=new T.PMREMGenerator(R),er=pm.fromScene(s,.02);RTC=er.isWebGLCubeRenderTarget?Object.getPrototypeOf(er.constructor):er.constructor;scene.environment=er.texture;scene.environmentIntensity=.42;pm.dispose();g.dispose();m.dispose()}

/* ---------- geometri kalemi: köşe renkli, malzeme numaralı parçalar ---------- */
const C=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),shade=(a,k)=>a.map(v=>v*k);
/* aynı köşeleri birleştirir: ekran kartı her köşeyi bir kez hesaplar. Geri dönen işlev bir diziyi birleşmiş özniteliğe çevirir */
function weld(L,g){const N=L[0][0].length/3,K=L.reduce((s,a)=>s+a[1],0),d=new Float32Array(N*K),u=new Int32Array(d.buffer);for(let i=0,o=0;i<N;i++)for(const[a,k]of L)for(let j=0;j<k;j++)d[o++]=Math.round(a[i*k+j]*4096)/4096+0;
 let S=1024;while(S<N*2)S*=2;const tb=new Int32Array(S).fill(-1),ix=new Uint32Array(N),keep=[];
 for(let i=0;i<N;i++){const o=i*K;let h=7;for(let j=0;j<K;j++){h=Math.imul(h^u[o+j],16777619);h^=h>>>15}h&=S-1;for(;;h=h+1&S-1){const e=tb[h];if(e<0){tb[h]=ix[i]=keep.length;keep.push(i);break}const q=keep[e]*K;let j=0;while(j<K&&u[q+j]==u[o+j])j++;if(j==K){ix[i]=e;break}}}
 g.setIndex(new T.BufferAttribute(keep.length<65536?new Uint16Array(ix):ix,1));return(a,k)=>{const r=new Float32Array(keep.length*k);keep.forEach((s,i)=>{for(let j=0;j<k;j++)r[i*k+j]=a[s*k+j]});return new T.BufferAttribute(r,k)}}
function Pen(){
 const p=[],n=[],uv=[],col=[],mt=[],part=[],man=[];let mk=0,X=0,Y=0,Z=0,co=1,si=0,sc=1,pt=[0,0,0],tm=0;
 const o={
  at(x,z,r=0,s=1,y=0){X=x;Z=z;Y=y;co=Math.cos(r);si=Math.sin(r);sc=s;return o},
  part(a,b=0,c=0){pt=[a,b,c];return o},team(v){tm=v;return o},
  v(a,b,c,nx,ny,nz,u,v,cl,m){p.push(X+(a*co+c*si)*sc,Y+b*sc,Z+(-a*si+c*co)*sc);n.push(nx*co+nz*si,ny,-nx*si+nz*co);uv.push(u,v);col.push(cl[0],cl[1],cl[2]);mt.push(m);part.push(pt[0],Y+pt[1]*sc,Z+pt[2]*sc*co,tm);man.push(X,Z,mk,sc)},kind(v){mk=v;return o},
  quad(a,b,c,d,cl,m=0){const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],q=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...q)||1,L=Math.hypot(...e),h=Math.hypot(...f);q[0]/=l;q[1]/=l;q[2]/=l;
   const V=(s,u,v)=>o.v(s[0],s[1],s[2],q[0],q[1],q[2],u,v,cl,m);V(a,-L/2,0);V(b,L/2,0);V(c,L/2,h);V(a,-L/2,0);V(c,L/2,h);V(d,-L/2,h);return o},
  tri(a,b,c,cl,m=0){const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],q=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...q)||1,L=Math.hypot(...e),h=l/L;
   for(const[s,u,v]of[[a,-L/2,0],[b,L/2,0],[c,0,h]])o.v(s[0],s[1],s[2],q[0]/l,q[1]/l,q[2]/l,u,v,cl,m);return o},
  /* taban merkezli kutu: x,y,z merkez taban; w,h,d */
  box(x,y,z,w,h,d,c,m=0,top=c,tm2=0){const a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+h;
   o.quad([a,y,f],[b,y,f],[b,t,f],[a,t,f],c,m).quad([b,y,e],[a,y,e],[a,t,e],[b,t,e],c,m).quad([b,y,f],[b,y,e],[b,t,e],[b,t,f],c,m).quad([a,y,e],[a,y,f],[a,t,f],[a,t,e],c,m);
   return o.quad([a,t,f],[b,t,f],[b,t,e],[a,t,e],top,tm2)},
  /* beşik çatı, mahya x yönünde */
  gable(x,y,z,w,h,d,c,wall,m=4,wm=0,ov=.5){const a=x-w/2-ov,b=x+w/2+ov,e=z-d/2-ov,f=z+d/2+ov,t=y+h,i=x-w/2,j=x+w/2,yb=y-ov*h/(d/2);
   o.quad([a,yb,f],[b,yb,f],[b,t,z],[a,t,z],c,m).quad([b,yb,e],[a,yb,e],[a,t,z],[b,t,z],c,m);
   return o.tri([j,y,f-ov],[j,y,e+ov],[j,t,z],wall,wm).tri([i,y,e+ov],[i,y,f-ov],[i,t,z],wall,wm)},
  hip(x,y,z,w,h,d,c,m=4,ov=.4){const a=x-w/2-ov,b=x+w/2+ov,e=z-d/2-ov,f=z+d/2+ov,t=y+h,r=Math.max(0,(w-d)/2);
   if(r<.01){const q=[x,t,z];return o.tri([a,y,f],[b,y,f],q,c,m).tri([b,y,f],[b,y,e],q,c,m).tri([b,y,e],[a,y,e],q,c,m).tri([a,y,e],[a,y,f],q,c,m)}
   return o.quad([a,y,f],[b,y,f],[x+r,t,z],[x-r,t,z],c,m).quad([b,y,e],[a,y,e],[x-r,t,z],[x+r,t,z],c,m).tri([b,y,f],[b,y,e],[x+r,t,z],c,m).tri([a,y,e],[a,y,f],[x-r,t,z],c,m)},
  /* iki nokta arasında koni/silindir */
  tube(a,b,r0,r1,c,k=7,m=0,cap=1,fl=1){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d)||1;d[0]/=L;d[1]/=L;d[2]/=L;const h=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
   let u=[d[1]*h[2]-d[2]*h[1],d[2]*h[0]-d[0]*h[2],d[0]*h[1]-d[1]*h[0]];const ul=Math.hypot(...u);u=u.map(q=>q/ul);const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],s=(r0-r1)/L;
   const pt=(e,r,t)=>{const g=Math.cos(t),q=Math.sin(t)*fl;return[e[0]+(u[0]*g+w[0]*q)*r,e[1]+(u[1]*g+w[1]*q)*r,e[2]+(u[2]*g+w[2]*q)*r]},nn=t=>{const g=Math.cos(t),q=Math.sin(t),z=[u[0]*g+w[0]*q+d[0]*s,u[1]*g+w[1]*q+d[1]*s,u[2]*g+w[2]*q+d[2]*s],l=Math.hypot(...z);return z.map(v=>v/l)};
   for(let i=0;i<k;i++){const t=i/k*TAU,t2=(i+1)/k*TAU,A=pt(a,r0,t),B=pt(a,r0,t2),D=pt(b,r1,t2),E=pt(b,r1,t),N=nn(t),M=nn(t2),us=r0*t,ue=r0*t2,V=(q,z,x,y)=>o.v(q[0],q[1],q[2],z[0],z[1],z[2],x,y,c,m);
    V(A,N,us,0);V(B,M,ue,0);V(D,M,ue,L);if(r1>.001){V(A,N,us,0);V(D,M,ue,L);V(E,N,us,L)}
    if(cap&&r1>.001){o.v(...b,...d,0,0,c,0);o.v(...E,...d,0,0,c,0);o.v(...D,...d,0,0,c,0)}}return o},
  ball(x,y,z,rx,ry,rz,c,k=8,l=6,from=-1,m=0,jag=0){const f=(i,j)=>{const t=(i%k)/k*TAU,q=mix(from*Math.PI/2,Math.PI/2,j/l),a=Math.cos(q)*Math.cos(t),b=Math.sin(q),e=Math.cos(q)*Math.sin(t),g=jag?1+jag*(hash(i%k,j==l||j==0?0:j,Math.round(x*7+y*13+z*3))-.5):1;
     return[[x+a*rx*g,y+b*ry*g,z+e*rz*g],(q=>{const w=Math.hypot(...q);return q.map(v=>v/w)})([a/rx,b/ry,e/rz]),t*rx,b*ry]};
   for(let i=0;i<k;i++)for(let j=0;j<l;j++){const A=f(i,j),B=f(i+1,j),D=f(i+1,j+1),E=f(i,j+1),V=q=>{const s=jag?mix(.55,1.25,cl((q[0][1]-y)/ry*.5+.5)):1;o.v(...q[0],...q[1],q[2],q[3],jag?shade(c,s):c,m)};V(A);V(D);V(B);if(j<l-1){V(A);V(E);V(D)}}return o},
  geo(units){const g=new T.BufferGeometry(),F=weld(units?[[p,3],[n,3],[col,3],[part,4],[man,4],[mt,1]]:[[p,3],[n,3],[col,3],[uv,2],[mt,1]],g);g.setAttribute('position',F(p,3));g.setAttribute('normal',F(n,3));g.setAttribute('color',F(col,3));if(units){g.setAttribute('aPart',F(part,4));g.setAttribute('aMan',F(man,4));g.setAttribute('aTx',F(mt,1))}else{g.setAttribute('uv',F(uv,2));g.setAttribute('aMat',F(mt,1))}return g}
 };return o}

/* ---------- arazi ---------- */
const E0=-80,GS=4.5334,GW=481,GH=721,CXN=6,CYN=9;/* -80..2096 x -80..3184, 54 parça. Harita büyürken nokta sayısı aynı kalır, aralık (GS) açılır: telefon fazladan yorulmasın. Parça kenarı 80 kare: uzaktan iki karede bir çizilir */
const HG=new Float32Array(GW*GH);let ctx=null,terrain=null;
const hAt=(a,b)=>{let u=cl((a-E0)/GS,0,GW-1.001),v=cl((b-E0)/GS,0,GH-1.001);const i=u|0,j=v|0,n=j*GW+i;u-=i;v-=j;return mix(mix(HG[n],HG[n+1],u),mix(HG[n+GW],HG[n+GW+1],u),v)};
let decks=[];/* köprüler: üstünden geçen birlik tabliyede yürür. Denizde köprü yoktur, birlik gemiyle geçer */
const gY=(a,b)=>{let y=Math.max(-1.2,hAt(a,b));for(const d of decks){const p=a-d.x,q=b-d.y,u=p*d.s+q*d.c,v=p*d.c-q*d.s;if(u>-d.l&&u<d.l&&v>-d.w&&v<d.w)y=Math.max(y,3.2+d.h*Math.sin((u/d.l+1)*Math.PI/2))}return y};
const hTex=new T.DataTexture(new Uint8Array(GW*GH*4),GW,GH,T.RGBAFormat);hTex.magFilter=hTex.minFilter=T.LinearFilter;
const spl=document.createElement('canvas');const SP=25/24;spl.width=Math.round(W*SP);spl.height=Math.round(H*SP);const splTex=new T.CanvasTexture(spl);splTex.flipY=false;splTex.anisotropy=8;
const TW=W/4,TH=H/4,ashD=new Uint8Array(TW*TH*4),ashTex=new T.DataTexture(ashD,TW,TH,T.RGBAFormat);ashTex.magFilter=ashTex.minFilter=T.LinearFilter;
const terTx=[0,1].map(()=>{const t=new T.DataTexture(new Uint8Array(TW*TH*4),TW,TH,T.RGBAFormat);t.magFilter=t.minFilter=T.LinearFilter;return t});
const uTeam={value:['#d8321f','#2448d8','#e6e8de','#9a3fd0','#f0a818','#62d02e','#e8559a','#12a8bc'].map(c=>new T.Color(c))},uDye={value:['#c22a1c','#2650c4','#dcddd4','#8638b0','#dc9a1c','#4a9c28','#d24f8b','#10919f'].map(c=>new T.Color(c))};
const uPal={value:0},uKl={value:new T.Vector4(-1e5,-2e5,1e5,2e5)},uRad={value:[0,1,2].map(()=>new T.Vector4())};
const terMat=new T.MeshStandardMaterial({roughness:1,metalness:0});
terMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN,uT,uS:{value:splTex},uTr:{value:terTx[0]},uTr2:{value:terTx[1]},uH:{value:hTex},uAs:{value:ashTex},uTm:uTeam,uZ,uP:uPal,uRd:uRad,uKl});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vG=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec3 vG;uniform sampler2D uN,uS,uTr,uTr2,uAs,uH;uniform float uT,uZ,uP;uniform vec4 uKl;uniform vec3 uTm[8];uniform vec4 uRd[3];float h11(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}
float gR,gB;`)
 .replace('#include <map_fragment>',`
vec2 p=vW.xz;vec4 n1=texture2D(uN,p/310.),n2=texture2D(uN,p/83.+.37),n3=texture2D(uN,p/21.),n4=texture2D(uN,p/6.3+.11),n5=texture2D(uN,mat2(.8,.6,-.6,.8)*p/47.+.2);float nr=1.-smoothstep(.45,.85,uZ);
float h=vW.y,sl=1.-normalize(vG).y;vec2 q=vec2(p.x/${W}.,p.y/${H}.);vec4 sp=texture2D(uS,q);
float inn=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);sp*=inn;
float m=n2.r*.6+n3.r*.4;
float lush=texture2D(uH,(p+80.)/vec2(${(GW*GS).toFixed(1)},${(GH*GS).toFixed(1)})).b;
vec3 g=mix(vec3(.082,.138,.036),vec3(.178,.215,.066),smoothstep(.3,.7,n1.r*.65+n2.b*.35));
g=mix(g,vec3(.33,.29,.13),smoothstep(.58,.84,n1.b*.6+n2.r*.4)*.5);
if(uP>1.5){vec3 w=mix(vec3(.60,.66,.74),vec3(.78,.82,.88),n1.r);g=mix(w,vec3(.20,.22,.13),smoothstep(.50,.74,n2.r*.5+n1.b*.5)*.75);}
else if(uP>.5){float du=sin((p.x*.35+p.y*.9)/8.+n1.r*13.+n2.b*4.);vec3 w=mix(vec3(.60,.41,.20),vec3(.74,.55,.30),n1.r*.6+n2.b*.4)*(1.+.075*du);g=mix(w,g*vec3(1.05,1.,.9),smoothstep(.25,.72,lush+(m-.5)*.45));}
float kN=smoothstep(uKl.x,uKl.y,p.y+(m-.5)*260.),kS=smoothstep(uKl.z,uKl.w,p.y+(m-.5)*300.);
if(kS>0.)g=mix(g,mix(vec3(.40,.33,.15),vec3(.58,.45,.24),n1.r*.6+n2.b*.4),kS*.8);
if(kN>0.)g=mix(g,mix(vec3(.58,.64,.72),vec3(.78,.82,.88),n1.r),kN*smoothstep(.30,.55,n2.r*.5+n1.b*.5+kN*.3)*.92);
g*=.66+.42*n3.g+.26*n4.g+.10*n5.r;
{/* çimen tutamları ve yakında çiçekler */float tu=smoothstep(.50,.70,n3.b*.45+n5.g*.55);g=mix(g,g*vec3(.60,.72,.55),tu*(uP>.5?.25:.55));
if(uP<.5&&nr>0.){vec2 fc=floor(p/1.5);float f=h11(fc),o=length(fract(p/1.5)-.5-(vec2(h11(fc+3.1),h11(fc+5.7))-.5)*.5);g=mix(g,f>.988?vec3(.95,.90,.72):f>.980?vec3(.95,.70,.10):vec3(.80,.25,.30),step(.972,f)*smoothstep(.24,.15,o)*nr*smoothstep(.45,.62,n2.b*.5+n5.b*.5));}}
g=mix(g,vec3(.040,.085,.022)*(.6+.8*n3.g),sp.g*(uP>1.5?.45:.85));
/* tarla parselleri: her parsel ayrı ürün, sürülmüş izler */
if(sp.b>.02){vec2 w=p+(vec2(n2.r,n2.b)-.5)*7.;float ca=.42+.5*floor(p.x/260.);w=mat2(cos(ca),-sin(ca),sin(ca),cos(ca))*w;vec2 c0=vec2(17.,11.5);w.x+=floor(w.y/c0.y)*6.3;vec2 id=floor(w/c0),fr=fract(w/c0);float hh=h11(id),h2=h11(id+7.3);
vec3 cr=hh<.24?vec3(.36,.27,.085):hh<.45?vec3(.13,.20,.040):hh<.62?vec3(.20,.135,.075):hh<.80?vec3(.27,.26,.075):vec3(.075,.135,.032);float aa=clamp(uZ*1.15-.25,0.,1.),row=sin((h2>.5?w.x:w.y)*4.4);cr*=(.80+.34*n3.g)*(1.+.24*row*(1.-aa));
float ed=min(min(fr.x,1.-fr.x)*c0.x,min(fr.y,1.-fr.y)*c0.y);cr*=1.25;if(uP>1.5)cr=mix(cr,vec3(.62,.66,.72),.45);cr=mix(vec3(.055,.095,.022),cr,smoothstep(.25,.75,ed));g=mix(g,cr,smoothstep(.35,.5,sp.b+(m-.5)*.35)*step(.16,h2)*smoothstep(.16,.09,sl)*.92);}
vec3 dirt=mix(vec3(.38,.27,.15),vec3(.52,.40,.24),n3.r)*(uP>.5&&uP<1.5?.82:1.)*(.65+.6*n4.g);
g=mix(g,dirt,smoothstep(.25,.62,sp.r+(m-.5)*.5));
float str=texture2D(uN,vec2((p.x+p.y)/95.,h/7.)).g,str2=texture2D(uN,vec2((p.x-p.y)/30.,h/2.6)).r;vec3 rock=mix(vec3(.125,.112,.10),vec3(.33,.30,.26),clamp(n3.r*.45+n4.r*.25+str*.55-.12,0.,1.))*(.62+.55*str2);rock=mix(rock,vec3(.10,.115,.045),smoothstep(.52,.75,n2.g*.5+n3.b*.5)*smoothstep(20.,9.,h)*.6);
float rk=smoothstep(.13,.30,sl+(m-.5)*.16+smoothstep(9.,19.,h)*.14);g=mix(g,rock,rk);
float sn=smoothstep(uP>1.5?13.:28.5,uP>1.5?21.:33.,h+(m-.5)*17.-sl*17.+(str-.5)*7.);g=mix(g,vec3(.70,.75,.82)*(.86+.2*n3.g),sn);
vec3 sand=mix(vec3(.60,.49,.31),vec3(.72,.61,.42),n3.r)*(.82+.3*n4.g);float sd=smoothstep(2.3,1.1,h+(n2.r-.5)*1.6);g=mix(g,sand,sd);
g=mix(g,g*vec3(.50,.47,.43),smoothstep(.55,.05,h));
g=mix(g,vec3(.05,.12,.11),smoothstep(-.6,-7.,h));
vec4 tf=texture2D(uTr,q)*inn-.5,tf2=texture2D(uTr2,q)*inn-.5;float ash=texture2D(uAs,q).r*inn;ash=smoothstep(.12,.85,ash+(n2.b*.6+n3.b*.25+n4.b*.15-.5)*1.1*smoothstep(0.,.3,ash));float land=smoothstep(.1,.9,h);
for(int k=0;k<8;k++){float f=k<4?tf[k]:tf2[k-4];if(f<=0.)continue;float tl=smoothstep(0.,.010*uZ,f)*smoothstep(.040*uZ,.028*uZ,f),tk=smoothstep(0.,.006*uZ,f)*smoothstep(.060*uZ,.046*uZ,f),wz=smoothstep(.70,1.05,uZ),tg=smoothstep(0.,.02,f)*mix(.05+.36*exp(-f*11.),.34+.22*exp(-f*7.),wz)*land;float lm=dot(g,vec3(.3,.6,.1));g=mix(g,uTm[k]*(.36+lm*2.4),tg);g=mix(g,g*.35,tk*.6*land);g=mix(g,uTm[k],tl*.95*land);}
g=mix(g,vec3(.035,.030,.027)*(.5+1.2*n3.r),ash*.93);
g*=.86+.28*smoothstep(.35,.65,texture2D(uN,p/520.+vec2(uT*.0035,uT*.002)).r);
for(int k=0;k<3;k++){vec4 z=uRd[k];if(z.w<=0.)continue;float d=length(p-z.xy)/z.z+(n2.b-.5)*.10;if(d>1.08)continue;float vein=smoothstep(.44,.66,texture2D(uN,p/187.+vec2(uT*.004,-uT*.003)+(n2.rb-.5)*.09).r*.72+n4.b*.28),pu=.8+.2*sin(uT*2.6-d*9.),e=smoothstep(1.02,.96,d);g=mix(g,vec3(.30,.40,.035)*(.45+1.5*vein*pu),e*z.w*(.38+.32*vein));g+=vec3(.42,.62,.04)*smoothstep(.90,.985,d)*smoothstep(1.03,.985,d)*pu*z.w;}
float ao=texture2D(uH,(p+80.)/vec2(${(GW*GS).toFixed(1)},${(GH*GS).toFixed(1)})).g;g*=mix(.42,1.12,ao);g*=1.-.34*smoothstep(.12,.6,sp.g);
diffuseColor.rgb=g;gR=mix(.96,.6,max(sn*.6,smoothstep(.5,.0,h)));gB=(1.-sn*.7)*(1.-sd*.6)*(.5+rk*.35);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
 .replace('#include <normal_fragment_maps>',`{vec2 e=vec2(.35,0.);float b0=texture2D(uN,p/21.).r*2.+texture2D(uN,p/6.3).g*.7,bx=texture2D(uN,(p+e)/21.).r*2.+texture2D(uN,(p+e)/6.3).g*.7,bz=texture2D(uN,(p+e.yx)/21.).r*2.+texture2D(uN,(p+e.yx)/6.3).g*.7;
normal=normalize(normal-mat3(viewMatrix)*vec3(bx-b0,0.,bz-b0)*gB*2.1);}`)};

function coastR(coast){const t=new Float32Array(720);for(let k=0;k<720;k++){const a=k/720*TAU,dx=Math.cos(a),dy=Math.sin(a);let best=900*MK;for(let i=0;i<coast.length;i++){const A=coast[i],B=coast[(i+1)%coast.length],x0=A[0]-CX,y0=A[1]-CY,ex=B[0]-A[0],ey=B[1]-A[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-6)continue;const r=(x0*ey-y0*ex)/den,s=(x0*dy-y0*dx)/den;if(r>0&&s>=-.01&&s<=1.01){best=r;break}}t[k]=best}
 return(a,b)=>{let v=(Math.atan2(b-CY,a-CX)/TAU+1)%1*720;const i=v|0;v-=i;return mix(t[i],t[(i+1)%720],v)}}

const LU=new Uint8Array(GW*GH);let terI=null,terL=0;/* arazinin sık ve seyrek üçgenleri */
function land(){uPal.value=ctx.M.pal||0;{/* gerçek harita: kuzeyde kar, güneyde kuraklık */const k=ctx.M.iklim;if(k)uKl.value.set(...k.map(y=>CY+(y-860)*MK));else uKl.value.set(-1e5,-2e5,1e5,2e5)}const{coast,scenery,M,SITES,ROADS,riverY}=ctx,cr=coastR(coast),mt=scenery.filter(s=>s[2]==2),sd=ctx.no*50;
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const a=E0+i*GS,b=E0+j*GS;let s=cr(a,b)-Math.hypot(a-CX,b-CY);s*=.82;s+=(fbm(a/26,b/26,3,0,3)-.5)*13;
  let h=s<0?Math.max(-17,s*.42):s<9?s*.17:1.53+2.6*ss(9,34,s);
  h+=(fbm(a/62+sd,b/62,3,0,21)-.45)*9*ss(16,70,s);h=mix(h,Math.max(h,3+(h-3)*.12),ss(18,40,s));
  let m=0,m2=0;const wx=(fbm(a/17,b/17,3,0,71)-.5)*20,wy=(fbm(a/17,b/17,3,0,83)-.5)*20;for(const q of mt){const dx=a-q[0]+wx,dy=b-q[1]-1+wy,r=31+6*q[3],d=dx*dx+dy*dy;if(d<r*r){const v=q[3]*Math.pow(1-Math.sqrt(d)/r,1.3);if(v>m){m2=m;m=v}else if(v>m2)m2=v}}
  if(m>0){m=Math.min(1.25,m+m2*.3);const e1=ridge(a/38+sd,b/38,3,40),e2=ridge(a/14+sd,b/14,3,44);h+=30*m*(.30+.78*e1+.34*e2*Math.min(1,m*1.6))-3.2*Math.abs(vn(a/7,b/7,0,9)-.5)*Math.min(1,m*2)}
  if(M.river){const d=Math.abs(b-riverY(a)+(fbm(a/18,b/18,2,0,60)-.5)*5),w=ss(17,8,d)*ss(42,50,Math.hypot(a-CX,b-CY));h=mix(h,Math.min(h,-3.6),w)}
  let wt=-999;if(M.su){wt=ctx.wet(a,b)+(fbm(a/20,b/20,2,0,60)-.5)*7;if(wt>-24)h=mix(h,Math.min(h,2.4),ss(-24,-9,wt));if(wt>-7)h=mix(h,Math.min(h,-1.4-Math.min(M.kara?15.6:11,Math.max(0,wt)*.34)),ss(-7,3,wt))}
  LU[j*GW+i]=255*ss(M.rivers?-88:-60,-8,wt);
  let c=0;for(const q of SITES){const d=Math.hypot(q[0]-a,q[1]-b);if(d<66)c=Math.max(c,ss(65,50,d))}
  if(M.river&&c)c*=1-ss(17,8,Math.abs(b-riverY(a)))*ss(42,50,Math.hypot(a-CX,b-CY));
  LU[j*GW+i]=Math.max(LU[j*GW+i],150*c);h=mix(h,3.4,c);
  /* nehir Köprühan'ın iki yanından sığ geçitlerle dolanır */
  if(M.river){const d=Math.hypot(a-CX,b-CY);h=mix(h,Math.min(h,-1.5),ss(7,2.5,Math.abs(d-47)))}
  HG[j*GW+i]=h}
 for(let i=0;i<GW*GH;i++){hTex.image.data[i*4]=255*cl((HG[i]+18)/36);hTex.image.data[i*4+2]=LU[i];hTex.image.data[i*4+3]=255}{const st=5,d=hTex.image.data;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){let o=0;const h0=Math.max(0,HG[j*GW+i]);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])for(const k of[2,st]){const x=Math.round(cl(i+u*k,0,GW-1)),y=Math.round(cl(j+v*k,0,GH-1)),e=(Math.max(0,HG[y*GW+x])-h0)/(k*GS);o+=Math.max(-.35,Math.min(1.2,e))}d[(j*GW+i)*4+1]=255*cl(.86-o/16*1.5)}}
 hTex.needsUpdate=true;
 const sx=(GW-1)/CXN,sy=(GH-1)/CYN,pw=sx+1,ph=sy+1;
 if(!terrain){const ix=new Uint32Array(sx*sy*6);let k=0;for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){const n=j*pw+i;ix[k++]=n;ix[k++]=n+pw;ix[k++]=n+1;ix[k++]=n+1;ix[k++]=n+pw;ix[k++]=n+pw+1}const I=new T.BufferAttribute(ix,1),iy=new Uint32Array(sx*sy*6/4);k=0;for(let j=0;j<sy;j+=2)for(let i=0;i<sx;i+=2){const n=j*pw+i,a=n+2*pw;iy[k++]=n;iy[k++]=a;iy[k++]=n+2;iy[k++]=n+2;iy[k++]=a;iy[k++]=a+2}terI=[I,new T.BufferAttribute(iy,1)];
  terrain=[];for(let c=0;c<CXN*CYN;c++){const g=new T.BufferGeometry();g.setIndex(I);g.setAttribute('position',new T.BufferAttribute(new Float32Array(pw*ph*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(pw*ph*3),3));const m=new T.Mesh(g,terMat);m.receiveShadow=m.castShadow=true;scene.add(m);terrain.push(m)}}
 terrain.forEach((m,c)=>{const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,oi=c%CXN*sx,oj=(c/CXN|0)*sy;for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){const I=i+oi,J=j+oj,k=J*GW+I,q=(j*pw+i)*3,x0=HG[k-(I?1:0)],x1=HG[k+(I<GW-1?1:0)],z0=HG[k-(J?GW:0)],z1=HG[k+(J<GH-1?GW:0)],dx=(x0-x1)/(2*GS),dz=(z0-z1)/(2*GS),l=Math.hypot(dx,1,dz);p.array[q]=E0+I*GS;p.array[q+1]=HG[k];p.array[q+2]=E0+J*GS;n.array[q]=dx/l;n.array[q+1]=1/l;n.array[q+2]=dz/l}
  p.needsUpdate=n.needsUpdate=true;let top=0;for(let i=1;i<p.array.length;i+=3)top=Math.max(top,p.array[i]);m.castShadow=top>13;m.geometry.computeBoundingSphere()});
 /* yol, orman tabanı ve şehir toprağı */
 const c=spl.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,spl.width,spl.height);c.scale(SP,SP);c.globalCompositeOperation='lighter';c.lineCap='round';
 const spot=(a,b,r,q,k)=>{const g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,`rgba(${q},${k})`);g.addColorStop(.6,`rgba(${q},${k*.8})`);g.addColorStop(1,`rgba(${q},0)`);c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2)};
 for(const s of scenery)if(s[2]==1)spot(s[0],s[1],19,'0,255,0',.55);if(M.rivers)for(const[w,p]of M.rivers)p.forEach((q,i)=>{for(const e of[-1,1])if(vn(i*.9,e*3,0,4)>.36)spot(q[0]+e*(w+31),q[1],23,'0,0,255',.85)});
 for(const[a,b]of ROADS){const A=SITES[a],B=SITES[b],L=Math.hypot(B[0]-A[0],B[1]-A[1]),N=L/6|0;for(const[w,k]of[[7,.35],[3.6,.6]]){c.strokeStyle=`rgba(255,0,0,${k})`;c.lineWidth=w;c.beginPath();for(let i=0;i<=N;i++){const t=i/N,cx=(A[0]+B[0])/2+(a%2?14:-14),cy=(A[1]+B[1])/2,x=(1-t)*(1-t)*A[0]+2*t*(1-t)*cx+t*t*B[0]+(fbm(i/4,a*9+b,2)-.5)*9*Math.sin(t*Math.PI),y=(1-t)*(1-t)*A[1]+2*t*(1-t)*cy+t*t*B[1]+(fbm(i/4,a*7+b+50,2)-.5)*9*Math.sin(t*Math.PI);i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
 for(const s of SITES){for(let k=0;k<5;k++){const a=k*1.257+s[0],r=52+vn(s[0]/9,k,0,3)*26;spot(s[0]+Math.cos(a)*r,s[1]+Math.sin(a)*r,27,'0,0,255',.8)}spot(s[0],s[1],34,'255,0,0',.95)}splTex.needsUpdate=true}

/* her ülkenin sınırı kendi kanalında: yalnız şehrin çevresindeki kareler gezilir */
const terM=Array.from({length:10},()=>new Float32Array(TW*TH));
function territory(){const S=ctx.S,ash=S.c.filter(c=>ctx.dead(c)),used=new Set;for(const m of terM)m.fill(1.2);
 for(const c of[...S.c,...S.d.filter(d=>d.k=='fort'&&d.b>=1)]){const R0=ctx.rad(c),R=R0*1.2,m=terM[c.o];used.add(c.o);for(let j=Math.max(0,(c.y-R)/4|0);j<=Math.min(TH-1,(c.y+R)/4|0);j++)for(let i=Math.max(0,(c.x-R)/4|0);i<=Math.min(TW-1,(c.x+R)/4|0);i++){const d=Math.hypot(c.x-i*4-2,c.y-j*4-2)/R0;if(d<m[j*TW+i])m[j*TW+i]=d}}
 const L=[...used];for(let k=0;k<TW*TH;k++){let a=1,b=1,w=-1;for(const o of L){const v=terM[o][k];if(v<a){b=a;a=v;w=o}else if(v<b)b=v}
  for(let o=0;o<8;o++)terTx[o>>2].image.data[k*4+o%4]=127.5+255*cl(Math.min(1,o==w?b:a)-terM[o][k],-.49,.49)}
 ashD.fill(0);if(ash.length)for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){let q=0;for(const c of ash)q=Math.max(q,ss(112,38,Math.hypot(c.x-i*4-2,c.y-j*4-2)/(c.ak||1)));ashD[(j*TW+i)*4]=255*q}ashTex.needsUpdate=true;for(const t of terTx)t.needsUpdate=true}

/* ---------- deniz ---------- */
const sea=new T.Mesh(new T.PlaneGeometry(8000,8000).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uN,uT,uH:{value:hTex},uC:uCam,uSun,uDay},
 vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`varying vec3 w;uniform sampler2D uN,uH;uniform float uT;uniform vec3 uC,uSun,uDay;
void main(){vec2 p=w.xz;vec2 q=(p+80.)/vec2(${(GW*GS).toFixed(1)},${(GH*GS).toFixed(1)});float o=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
float h=mix(-17.,texture2D(uH,q).r*36.-18.,o),d=max(0.,-h);
vec2 a=p/47.+vec2(uT*.012,uT*.009),b=p/29.-vec2(uT*.014,-uT*.008),c=p/150.+vec2(uT*.004,0.);
float e=.008;
#define WV(o) (texture2D(uN,a+o).r+texture2D(uN,b+o).b*.8+texture2D(uN,c+o*.4).r*1.3)
float z=WV(vec2(0.));vec3 n=normalize(vec3((z-WV(vec2(e,0.)))*1.5,1.,(z-WV(vec2(0.,e)))*1.5));
vec3 v=normalize(uC-w),r=reflect(-v,n);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
vec3 deep=vec3(.006,.050,.085),mid=vec3(.012,.125,.155),sh=vec3(.10,.42,.37);
vec3 col=mix(sh,mid,smoothstep(.3,4.5,d));col=mix(col,deep,smoothstep(5.,16.,d));{float ca=abs(texture2D(uN,p/23.+vec2(uT*.013,uT*.008)).r-texture2D(uN,p/19.-vec2(uT*.011,uT*.012)).b);col+=vec3(.16,.26,.20)*smoothstep(.10,.0,ca)*smoothstep(3.6,.6,d);}col*=.82+.36*texture2D(uN,p/420.).r;
col+=(z/3.1-.5)*.10*mid;col=mix(col,mix(vec3(.60,.74,.84),vec3(.22,.42,.70),clamp(r.y,0.,1.)),f*1.1);
col+=vec3(1.,.88,.66)*pow(max(dot(r,uSun),0.),170.)*1.3;{float g1=texture2D(uN,p/5.1+vec2(uT*.05,0.)).g*texture2D(uN,p/7.3-vec2(0.,uT*.045)).g;float gl=smoothstep(.44,.60,g1)*smoothstep(.45,.75,texture2D(uN,p/210.+uT*.003).r);col+=vec3(1.,.93,.76)*gl*.55;}
float k=texture2D(uN,p/15.+uT*.01).g*.6+texture2D(uN,p/37.-uT*.008).r*.5,w1=sin(d*2.6+uT*1.1+texture2D(uN,p/60.).r*9.)*.5+.5;
float fo=smoothstep(.75,.0,d+(k-.5)*.7)+smoothstep(.72,.98,w1*k*1.75)*smoothstep(3.2,.4,d)*.75;fo=clamp(fo,0.,1.)*o;
col=mix(col,vec3(.86,.93,.94),fo*.85);
col*=uDay;gl_FragColor=vec4(col,clamp(mix(.38,.97,smoothstep(.0,4.6,d))+fo*.6,0.,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sea.renderOrder=1;sea.position.set(CX,0,CY);scene.add(sea);

/* ---------- yapı malzemesi: taş, sıva, kiremit, cam desenleri ---------- */
const bMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
bMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN,uT,uNt});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aMat;varying float vM;varying vec2 vQ;varying vec3 vW;uniform float uT;').replace('#include <begin_vertex>',`#include <begin_vertex>
vM=aMat;vQ=uv;if(aMat>8.5&&aMat<9.5){float k=uv.x+3.5;transformed.z+=sin(k*1.1-uT*5.)*k*.13;transformed.y+=cos(k*.9-uT*4.)*k*.03;}vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vM;varying vec2 vQ;varying vec3 vW;uniform sampler2D uN;uniform float uNt;float gR=.9,gM=0.;vec3 gE=vec3(0.);
float ln(float x,float w){float a=fwidth(x),f=abs(fract(x-.5)-.5);return mix(1.-smoothstep(w,w+a*1.2,f),w*2.,smoothstep(.25,.7,a));}
float bx(vec2 q,vec2 s){vec2 a=fwidth(q),f=abs(fract(q)-.5);vec2 r=1.-smoothstep(s-a,s+a,f);return mix(r.x*r.y,s.x*s.y*4.,smoothstep(.3,.8,max(a.x,a.y)));}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
{int m=int(vM+.5);vec3 c=diffuseColor.rgb;vec2 q=vQ;vec4 n=texture2D(uN,vW.xz/19.+vW.y/13.),n2=texture2D(uN,vec2(vW.x+vW.z,vW.y*1.3)/5.);float g=.74+.34*n.r+.18*n2.g;
if(m==1||m==2||m==5){vec2 w=vec2(q.x/2.3+.5,q.y/3.2);float win=bx(w,vec2(.17,.24))*step(.25,q.y);
 if(m==2){float t=max(max(ln(q.x/2.3,.07),ln(q.y/3.2,.06)),ln((q.x+q.y*.72)/4.6,.04));c=mix(c,vec3(.075,.042,.022),t);}
 if(m==5){float rw=floor(q.y/.42);c*=.86+.3*fract(sin(rw*7.1+floor(q.x/.9+.5*mod(rw,2.))*3.7)*43.);c=mix(c,c*1.5+.03,max(ln(q.y/.42,.07),0.)*.5);}
 c=mix(c,vec3(.022,.026,.033),win*.92);gE=vec3(1.9,.95,.30)*win*step(.35,fract(sin(dot(floor(w)+floor(vW.xz/9.),vec2(12.7,78.2)))*437.))*uNt;gR=mix(.92,.3,win);c*=mix(.72,1.,smoothstep(0.,2.2,q.y));}
if(m==3){float rw=floor(q.y/1.05);float o=.5*mod(rw,2.);c*=.80+.36*fract(sin(rw*5.3+floor(q.x/1.7+o)*9.1)*57.);c*=1.-.5*max(ln(q.y/1.05,.05),ln(q.x/1.7+o,.035));c*=mix(.72,1.,smoothstep(0.,3.,q.y));}
if(m==4){float rw=q.y/.62;c*=.80+.34*fract(sin(floor(rw)*5.3+floor(q.x/.55)*9.1)*57.);c*=1.-.42*ln(rw,.12);c*=1.-.26*ln(q.x/.55,.12);gR=.78;}
if(m==6){vec2 w=vec2(q.x/1.25+.5,q.y/1.7);float gl=bx(w,vec2(.42,.40));vec2 id=floor(w);float r=fract(sin(id.x*12.7+id.y*78.2)*437.);c=mix(c,mix(vec3(.05,.10,.15),vec3(.16,.25,.32),r),gl);gR=mix(.6,.12,gl);gM=.55*gl;gE=mix(vec3(1.5,1.05,.5),vec3(.7,1.,1.4),r)*gl*step(.45,fract(r*7.3))*uNt;}
if(m==7){float f=ln(q.x/1.15,.26);c=mix(c,vec3(.14,.095,.05),f*.75);g=.7+.6*n2.g;}
if(m==8){c*=.74+.4*fract(sin(floor(q.x/.75)*9.1)*57.);c*=1.-.5*ln(q.x/.75,.06);}
if(m==9)c*=.82+.3*sin(q.x*1.6+vW.x);
if(m==10){c*=.7+.55*texture2D(uN,vec2(q.x/1.5,q.y/9.)).g;c*=1.-.25*ln(q.y/1.5,.1);}
if(m==11){gR=.38;gM=.55;}
if(m==14){gE=c*(1.2+4.*uNt);g=1.;}
diffuseColor.rgb=c*(m==6?1.:g);}`)
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;').replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')};

/* ---------- ağaçlar, çalılar, kayalar ---------- */
const nMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95});
nMat.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uN=uN;
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D uN;').replace('#include <color_fragment>','#include <color_fragment>\nvec4 lf=texture2D(uN,vec2(vW.x+vW.z*.6,vW.y+vW.z*.5)/9.);vec4 lg=texture2D(uN,vec2(vW.x-vW.z*.7,vW.y*1.1-vW.z*.4)/3.1);diffuseColor.rgb*=(.50+2.9*lf.g*lf.g)*(.66+.78*lg.r);').replace('#include <normal_fragment_maps>','normal=normalize(normal+(vec3(lf.g,lf.b,lf.r)-.5)*1.5);');
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float k=max(0.,transformed.y-2.)*.035;float f=instanceMatrix[3].x*.11+instanceMatrix[3].z*.07;transformed.x+=sin(uT*1.5+f)*k;transformed.z+=cos(uT*1.2+f*1.3)*k*.7;}vW=(instanceMatrix*vec4(transformed,1.)).xyz;')};
const leaf=C('#46602a'),leaf2=C('#566a30'),fir=C('#2c4a26'),bark=C('#5a4128'),rockC=C('#877e70');
const treeG=[
 Pen().tube([0,-1,0],[.2,4,0],.55,.32,bark,6).ball(0,6.2,0,2.9,2.5,2.8,leaf,8,5,-1,0,.5).ball(1.7,5,.9,1.9,1.6,1.8,leaf,7,4,-1,0,.5).ball(-1.6,5.3,-.7,2,1.7,1.9,shade(leaf,1.15),7,4,-1,0,.5).ball(.2,8,.3,1.8,1.5,1.8,shade(leaf,1.2),7,4,-1,0,.5).geo(),
 Pen().tube([0,-1,0],[-.2,4.5,0],.5,.28,bark,6).ball(0,6.6,0,2.2,3.2,2.2,leaf2,8,6,-1,0,.5).ball(-1,5.2,.9,1.6,1.7,1.6,leaf2,7,4,-1,0,.5).geo(),
 (()=>{const p=Pen().tube([0,-1,0],[0,3,0],.42,.3,bark,5);for(let i=0;i<4;i++){const y=1.6+i*2.05,r=2.7-i*.58;p.ball(0,y,0,r,2.9,r,fir,9,2,0,0,.35)}return p.geo()})(),
 Pen().ball(0,.4,0,1.5,1.1,1.4,leaf2,7,4,-1,0,.6).ball(1.2,.2,.6,1,.8,1,leaf,6,4,-1,0,.6).geo(),
 Pen().ball(0,.1,0,1.5,1.1,1.2,rockC,6,4,-1,0,.7).ball(1.5,0,.8,.8,.6,.8,rockC,5,4,-1,0,.7).geo()];
treeG.push((()=>{const p=Pen();let y=0,x=0;for(let i=0;i<4;i++){const X=x+.35+i*.12;p.tube([x,y-(i?0:1),0],[X,y+2.1,0],.42-i*.05,.37-i*.05,C('#7a5a38'),6);x=X;y+=2.1}for(let i=0;i<9;i++){const a=i/9*TAU,c=i%2?C('#5f8a2c'):C('#4a7424'),q=(r,h,w)=>[x+Math.cos(a)*r-Math.sin(a)*w,y+h,Math.sin(a)*r+Math.cos(a)*w];for(const[r0,h0,w0,r1,h1,w1]of[[0,0,.25,2,.9,.6],[2,.9,.6,3.7,-.5,.12]]){const A=q(r0,h0,-w0),B=q(r1,h1,-w1),D=q(r1,h1,w1),E=q(r0,h0,w0);p.quad(A,B,D,E,c).quad(E,D,B,A,c)}}return p.geo()})());
/* uzak ağaçlar: aynı biçim, beşte bir parça */
const treeL=[Pen().ball(0,5.9,0,3.5,3.5,3.4,leaf,6,3,-1,0,.35).geo(),Pen().ball(0,5.9,0,2.5,3.9,2.5,leaf2,5,3,-1,0,.35).geo(),Pen().tube([0,.6,0],[0,6,0],3,1.5,fir,6,0,0).tube([0,4.6,0],[0,11.2,0],2.1,0,shade(fir,1.15),6,0,0).geo(),Pen().ball(0,.4,0,1.9,1.3,1.8,leaf2,5,2,-1,0,.4).geo(),Pen().ball(0,.1,0,1.9,1.2,1.6,rockC,5,2,-1,0,.5).geo(),
 (()=>{const p=Pen().tube([0,-1,0],[1.4,8.2,0],.45,.3,C('#7a5a38'),4,0,0);for(let i=0;i<5;i++){const a=i/5*TAU,x=1.4+Math.cos(a)*3.4,z=Math.sin(a)*3.4,w=[-Math.sin(a)*.8,Math.cos(a)*.8];p.tri([1.4+w[0],8.6,w[1]],[x,7.9,z],[1.4-w[0],8.6,-w[1]],C('#547f28')).tri([1.4-w[0],8.6,-w[1]],[x,7.9,z],[1.4+w[0],8.6,w[1]],C('#547f28'))}return p.geo()})()];
let trees=[],grass=[],treeSh=true;const grassG=(()=>{const p=Pen();for(let i=0;i<5;i++){const a=i*2.4,x=Math.cos(a)*.7,z=Math.sin(a)*.7,c=i%2?C('#7d8f38'):C('#5f7a2a');p.tri([x-.16,-.2,z],[x+.16,-.2,z],[x*1.9,1.7+i%3*.4,z*1.9],c).tri([x+.16,-.2,z],[x-.16,-.2,z],[x*1.9,1.7+i%3*.4,z*1.9],c)}return p.geo()})();
function plant(){const{scenery,SITES}=ctx,L=[[],[],[],[],[]],c=spl.getContext('2d'),d=c.getImageData(0,0,spl.width,spl.height).data;seed=99+ctx.no*7;
 const free=(a,b,hi)=>{if(a<8||b<8||a>W-8||b>H-8)return false;const h=hAt(a,b);if(h<1.9||h>hi)return false;if(SITES.some(s=>Math.hypot(s[0]-a,s[1]-b)<(ctx.M.river?42:51)))return false;return d[((b*SP|0)*spl.width+(a*SP|0))*4]<70};
 const add=(k,a,b,s)=>L[k].push([a,b,s*(.8+rnd()*.45),rnd()*TAU]);
 for(const[a,b,k,z]of scenery){if(k==1){const f=vn(a/70,b/70,0,5)>.52?2:0;for(let i=0;i<6;i++){const r=11*Math.sqrt(rnd()),t=rnd()*TAU,x=a+r*Math.cos(t),y=b+r*Math.sin(t);if(free(x,y,16))add(rnd()<.8?f:1,x,y,z*.92)}for(let i=0;i<2;i++){const x=a+(rnd()-.5)*34,y=b+(rnd()-.5)*34;if(free(x,y,12))add(3,x,y,.9)}}
  else if(k==2){for(let i=0;i<4;i++){const t=rnd()*TAU,r=13+rnd()*11,x=a+r*Math.cos(t),y=b+r*Math.sin(t);if(free(x,y,12.5))add(rnd()<.7?2:4,x,y,.8)}}
  else{if(free(a,b,10))add(rnd()<.5?1:3,a,b,.9);const x=a+rnd()*30-15,y=b+rnd()*30-15;if(free(x,y,10))add(rnd()<.6?3:4,x,y,.8)}}
 if(ctx.M.pal!=1)for(let i=0;i<1120;i++){const x=20+rnd()*(W-40),y=20+rnd()*(H-40);if(free(x,y,10))add([0,1,3,3,4][rnd()*5|0],x,y,.75)}
 const gr=[];for(let i=0;i<44600&&gr.length<20000;i++){const x=20+rnd()*(W-40),y=20+rnd()*(H-40);if(free(x,y,12)&&vn(x/33,y/33,0,8)>.42)gr.push([x,y,.6+rnd()*.7,rnd()*TAU])}
 const pal=ctx.M.pal||0,TG=[0,1,2,3,4];if(pal==1){TG[0]=TG[1]=TG[2]=5;gr.length=gr.length*.12|0;for(let i=0;i<28800&&L[0].length<1260;i++){const x=20+rnd()*(W-40),y=20+rnd()*(H-40),w=ctx.wet(x,y);if(w>-75&&w<-10&&free(x,y,9)&&rnd()<ss(-75,-10,w))add(0,x,y,.95)}}else if(pal==2){TG[0]=TG[1]=2;gr.length=gr.length*.1|0}L.push(gr);
 for(const m of trees){scene.remove(m);m.dispose()}const M=new T.Matrix4(),Q=new T.Quaternion(),U=new T.Vector3(0,1,0),V=new T.Vector3(),Sc=new T.Vector3(),col=new T.Color();
 trees=[];grass=[];treeSh=null;L.forEach((all,k)=>{/* çalı ve kaya az parçadır, daha büyük kümelerde çizilir */const zx=k==3||k==4?4:6,zy=k==3||k==4?6:9,Z=Array.from({length:zx*zy},()=>[]);for(const t of all)Z[Math.min(zx-1,t[0]/W*zx|0)+zx*Math.min(zy-1,t[1]/H*zy|0)].push(t);for(const l of Z){if(!l.length)continue;for(let i=l.length-1;i>0;i--){const j=rnd()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}const m=new T.InstancedMesh(k<5?treeG[TG[k]]:grassG,nMat,l.length);l.forEach(([a,b,s,r],i)=>{M.compose(V.set(a,hAt(a,b)-.2,b),Q.setFromAxisAngle(U,r),Sc.set(s,s*(.9+rnd()*.25),s));m.setMatrixAt(i,M);const v=.8+rnd()*.45;m.setColorAt(i,(pal==2||ctx.M.iklim&&b<mix(uKl.value.y,uKl.value.x,.45))&&k<4?col.setRGB(v*1.5,v*1.75,v*2.3):col.setRGB(v*(.95+rnd()*.25),v*1.0,v*.9))});m.castShadow=k<5;m.receiveShadow=true;m.computeBoundingSphere();m.userData={n:l.length,hi:m.geometry,lo:k<5?treeL[TG[k]]:null};scene.add(m);trees.push(m);if(k==5)grass.push(m)}})}


/* ---------- köprüler ---------- */
let bridges=null;
function bridge(){if(bridges){scene.remove(bridges);bridges.geometry.dispose();bridges=null}decks=[];if(!ctx.M.river&&!ctx.M.br.length)return;const p=Pen(),st=C('#a3927a'),wd=C('#8a6540');
 const span=(a,b,r,len,hw=5)=>{p.at(a,b,r);const N=Math.max(10,len/7|0),rise=Math.min(3.4,len*.041),y=i=>3.1+rise*Math.sin(i/N*Math.PI),z=i=>(i/N-.5)*len;
  for(let i=0;i<N;i++){const A=y(i),B=y(i+1),z0=z(i),z1=z(i+1);if(!i)decks.push({x:a,y:b,s:Math.sin(r),c:Math.cos(r),l:len/2,w:hw+1.5,h:rise});p.quad([-hw,A,z0],[-hw,B,z1],[hw,B,z1],[hw,A,z0],wd,8);if(hw>5&&i%3==0&&i)for(const s of[-1,1])p.box(s*(hw-1.4),-9,z0,2.4,A+8.6,3,st,3);for(const s of[-hw,hw]){const q=s<0?[[s,A-1.6,z0],[s,B-1.6,z1],[s,B+1.3,z1],[s,A+1.3,z0]]:[[s,B-1.6,z1],[s,A-1.6,z0],[s,A+1.3,z0],[s,B+1.3,z1]];if(i%3==1)q[0][1]=q[1][1]=(A+B)/2-1.7;p.quad(...q,st,3);p.quad(q[1],q[0],q[3],q[2],st,3);const k=.45;p.quad([s-k,A+1.3,z0],[s-k,B+1.3,z1],[s+k,B+1.3,z1],[s+k,A+1.3,z0],shade(st,1.2))}}};
 /* deniz yolu: köprü yerine iki kıyıda iskele, arada şamandıralar ve kesik çizgi. Birlikler burada gemiye biner */
 const lane=q=>{p.at(q.x,q.y,q.r);const L=q.len/2,s=Math.sin(q.r),c=Math.cos(q.r),deep=z=>hAt(q.x+z*s,q.y+z*c)<-.8;let a=-L-10,b=L+10;while(a<0&&!deep(a))a+=2;while(b>0&&!deep(b))b-=2;const pl=shade(wd,1.05),post=shade(wd,.62);
  for(const[e,d]of[[a,1],[b,-1]])for(const x of[-12.5,12.5]){const M=Math.min(13,(b-a)*.3),z=e+d*(M-9)/2;p.box(x,1.5,z,4.2,.6,M+9,pl,8);for(let i=0;i<4;i++)for(const k of[-1.9,1.9])p.tube([x+k,-5,e+d*(-3+i*(M+2)/3)],[x+k,2.9,e+d*(-3+i*(M+2)/3)],.36,.3,post,5)}
  const W0=b-a-26,n=Math.max(0,Math.round(W0/17)),wh=C('#a9cdd0');for(let i=0;i<n;i++){const z=(a+b)/2+(i-(n-1)/2)*17;p.quad([-.5,.3,z+3.5],[.5,.3,z+3.5],[.5,.3,z-3.5],[-.5,.3,z-3.5],wh)}
  const k=Math.floor(W0/52);for(let i=0;i<k;i++)for(const x of[-13,13]){const z=(a+b)/2+(i-(k-1)/2)*52;p.tube([x,-.6,z],[x,1.3,z],1.25,1.05,C('#b8321f'),8).tube([x,1.3,z],[x,3.9,z],.7,.12,C('#e9e4d6'),6)}};
 for(const q of ctx.M.br)q.sea?lane(q):span(q.x,q.y,q.r,q.len,q.w);
 if(ctx.M.river)for(const a of ctx.M.bridge)span(a,ctx.riverY(a),0,46);
 if(ctx.M.river)for(const[i,j]of ctx.ROADS){const A=ctx.SITES[i],B=ctx.SITES[j],cx=(A[0]+B[0])/2+(i%2?14:-14),cy=(A[1]+B[1])/2,q=t=>[(1-t)*(1-t)*A[0]+2*t*(1-t)*cx+t*t*B[0],(1-t)*(1-t)*A[1]+2*t*(1-t)*cy+t*t*B[1]];
  for(let t=0;t<1;t+=.01){const u=q(t),v=q(t+.01),f=e=>Math.hypot(e[0]-CX,e[1]-CY)-47;if(f(u)*f(v)<=0)span(u[0],u[1],Math.atan2(v[0]-u[0],v[1]-u[1]),24)}}
 bridges=new T.Mesh(p.geo(),bMat);bridges.castShadow=bridges.receiveShadow=true;scene.add(bridges)}

/* ---------- şehirler ---------- */
/* şehirlerin gerçek bayrakları: tek dokuda sekiz bayrak, hepsi tek çizimde */
let flagDraw=null;const flagM=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=96;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;flagDraw=ul=>{g.fillStyle='#ccc';g.fillRect(0,0,1024,96);ul.forEach((u,o)=>BAYRAK(g,u,o*128,0,128,96));t.needsUpdate=true};
 const G=new T.PlaneGeometry(8.8,6.6,8,1).translate(4.6,0,0),mt=new T.MeshStandardMaterial({map:t,roughness:.9,side:T.DoubleSide});mt.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aF;uniform float uT;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2((aF+.01+uv.x*.98)/8.,uv.y);').replace('#include <begin_vertex>','#include <begin_vertex>\n{float k=position.x;transformed.z+=sin(k*1.1-uT*5.+aF)*k*.11;transformed.y+=cos(k*.9-uT*4.)*k*.025;}')};
 const a=new T.InstancedBufferAttribute(new Float32Array(64),1);G.setAttribute('aF',a);const m=new T.InstancedMesh(G,mt,64);m.count=0;m.frustumCulled=false;m.castShadow=true;scene.add(m);return m})(),poleH=[20,25,27,27,30];
function flags(){const m=new T.Matrix4();let n=0;for(const c of ctx.S.c){if(c.o>=NO||ctx.dead(c)||n>63)continue;const K=c.cap?1.24:1;m.makeScale(K,K,K).setPosition(c.x+17*K,3.3+(poleH[ctx.age(c.o)]-3.6)*K,c.y+6*K);flagM.setMatrixAt(n,m);flagM.geometry.attributes.aF.array[n++]=c.o}flagM.count=n;flagM.instanceMatrix.needsUpdate=flagM.geometry.attributes.aF.needsUpdate=true}
const TC=[C('#c22a1a'),C('#2a50c4'),C('#d4d5ca'),C('#8438a8'),C('#d6981e'),C('#4f9a2c'),C('#c84f86'),C('#128594')];TC[NO]=C('#8a8272');
function town(c,g){const p=Pen(),K=c.cap?1.24:1,o=c.o,tc=TC[o];seed=31+c.id*977+g*13;const smoke=[];
 const pick=a=>a[rnd()*a.length|0],stone=C('#a89c86'),dark=C('#4a4038');
 const walls=[['#cdb591','#bfa27a','#d9c7a4'],['#cfc0a0','#bba888','#d8ccb2'],['#d9c8a3','#c9a98a','#dcd2bd'],['#8a4a38','#76402f','#9a6048'],['#b9b7b0','#a3a6a6','#c9c3b5']][g].map(C),
  roofs=[['#a8663c','#9c7a44','#b0713f'],['#6e4032','#5b4a40','#7d4a34'],['#a24a30','#8f4129','#ad5a38'],['#4d4a4a','#5a4a42','#65605c'],['#7d7f80','#8d8a84','#6b7072']][g].map(C);
 const roof=()=>o<NO&&rnd()<.6?blend(pick(roofs),tc,.74):pick(roofs);
 const ruin=ctx.dead(c),house=(x,z,r)=>{if(ruin){p.at(x*K,z*K,r);const b=C('#2a2522');for(let i=0;i<3;i++)p.box((rnd()-.5)*5,-.4,(rnd()-.5)*4,.6+rnd()*2.6,.8+rnd()*3.4,.5+rnd()*.7,shade(b,.6+rnd()*.8),3);if(rnd()<.35)smoke.push([x*K,2,z*K,.8,.07]);return}if(g<4&&rnd()<.16)smoke.push([x*K,g?8:6,z*K,.35,.5]);p.at(x*K,z*K,r);const w=4.6+rnd()*2.6,d=3.8+rnd()*1.6,wl=pick(walls),rf=roof();
  if(g==0){const h=3.2+rnd()*1.6;if(rnd()<.35){p.box(0,0,0,w,h,d,wl,1,shade(wl,.9));p.box(0,h,d/2-.15,w,.5,.3,wl).box(0,h,-d/2+.15,w,.5,.3,wl)}else{p.box(0,0,0,w,h,d,wl,1);p.gable(0,h,0,w,1.7,d,rf,wl,rnd()<.4?10:4)}}
  else if(g==1){const h=3.4+rnd()*3.2;p.box(0,0,0,w,1,d,stone,3).box(0,1,0,w+.3,h-1,d+.3,wl,2);p.gable(0,h,0,w,3.2,d+.3,rf,wl,4,2);p.box(w*.28,h+1,-.6,.7,3,.7,stone,3)}
  else if(g==2){const h=6.4+(rnd()<.35?3.2:0);p.box(0,0,0,w,h,d,wl,1).box(0,h-.25,0,w+.5,.4,d+.5,shade(wl,1.1));p.hip(0,h+.1,0,w,2.3,d,rf);p.box(w*.25,h+.8,.4,.6,2.2,.6,wl)}
  else if(g==3){const h=6.4+(rnd()<.45?3.2:0);p.box(0,0,0,w,h,d,wl,5).box(0,h-.3,0,w+.4,.4,d+.4,C('#b5a68c'));p.gable(0,h+.1,0,w,2,d,rf,wl,4,0);p.box(-w*.3,h+.6,0,.8,2.7,.8,shade(wl,.8))}
  else{const t=rnd(),h=t<.45?6.4+rnd()*6:12+rnd()*11;if(t<.45)p.box(0,0,0,w,h,d,wl,1,shade(wl,.7));else p.box(0,0,0,w*.85,h,w*.85,C('#8c98a0'),6,C('#6b7072'));p.box(w*.1,h,0,w*.35,1.1,d*.4,C('#8d8f8e'));if(h>18)p.tube([0,h,0],[0,h+4.5,0],.14,.05,C('#bbbbbb'),4)}};
 /* ev halkaları */
 for(let i=0,n=8;i<n;i++){const a=i/n*TAU+.35+rnd()*.2;house(Math.cos(a)*13.5,Math.sin(a)*12.5,-a+Math.PI/2+(rnd()-.5)*.3)}
 for(let i=0,n=14;i<n;i++){const a=i/n*TAU+rnd()*.14;if(Math.abs(Math.sin(a)-1)<.05)continue;if(rnd()<.9)house(Math.cos(a)*22.5,Math.sin(a)*20.5,-a+Math.PI/2+(rnd()-.5)*.35)}
 if(ruin){const b=C('#322c28');p.at(0,0,0,K);for(let i=0;i<9;i++){const a=i/9*TAU;p.box(Math.cos(a)*5,-.5,Math.sin(a)*4.4,2.4,2+rnd()*7,1.4,shade(b,.6+rnd()*.7),3)}smoke.push([0,4,0,1.6,.07]);const m=new T.Mesh(p.geo(),bMat);m.castShadow=m.receiveShadow=true;m.position.set(c.x,3.3,c.y);m.userData={smoke};return m}
 /* meydandaki büyük yapı */
 p.at(0,0,0,K);const lim=C('#d6cbb2'),tr=o<NO?blend(roofs[0],tc,.75):roofs[0];
 if(g==0){p.box(0,0,0,13,.7,9.5,lim,3).box(0,.7,0,12,.7,8.5,lim,3).box(0,1.4,0,8,5.6,5,C('#c9b48c'),3);for(const z of[-3.5,3.5])for(let i=-2;i<3;i++)p.tube([i*2.4,1.4,z],[i*2.4,7,z],.55,.45,lim,8);for(const s of[-4.8,4.8])for(const z of[-1.2,1.2])p.tube([s,1.4,z],[s,7,z],.55,.45,lim,8);p.box(0,7,0,11.4,.9,8.2,lim);p.gable(0,7.9,0,11.4,2.7,8.2,tr,lim,4,0,.4)}
 else if(g==1){p.box(0,0,0,9,12,8,stone,3);for(const s of[-1,1])for(const t of[-1,1]){p.tube([s*4.6,0,t*4],[s*4.6,14,t*4],1.8,1.7,stone,10,3);p.tube([s*4.6,14,t*4],[s*4.6,18.5,t*4],2.3,0,tr,10,4)}for(let i=-2;i<3;i++)for(const t of[-3.8,3.8])p.box(i*1.6,12,t,.9,1.1,.6,stone,3);p.box(0,12,0,5,3.4,4.4,stone,3).hip(0,15.4,0,5,4.4,4.4,tr)}
 else if(g==2){p.box(0,0,0,12,8,9,lim,1).box(0,8,0,12.7,.7,9.7,shade(lim,1.05)).box(0,8.7,0,8.4,2,7.6,lim,3);p.tube([0,10.7,0],[0,13,0],3.7,3.7,lim,14,1);p.ball(0,13,0,3.9,3.9,3.9,o<NO?blend(C('#6f8f86'),tc,.5):C('#6f8f86'),14,7,0,11);p.tube([0,16.6,0],[0,18.6,0],.7,.6,lim,8);p.tube([0,18.6,0],[0,21,0],.75,0,C('#c49a3a'),8,11);for(const s of[-1,1]){p.box(s*5.6,0,3.6,2.7,13,2.7,lim,1);p.hip(s*5.6,13,3.6,2.7,4.4,2.7,tr)}}
 else if(g==3){const br=C('#7d4433');p.box(0,0,1,7,9.6,6,br,5).box(0,9.6,1,7.6,.6,6.6,lim);p.box(0,0,3.4,3.4,17,3.4,br,5).box(0,17,3.4,4,.6,4,lim).hip(0,17.6,3.4,3.5,4.8,3.5,tr);p.tube([0,14.8,5.1],[0,14.8,5.25],1.15,1.15,C('#efe8d2'),14);
  for(const s of[0,1,2]){const x=-10+s*3.4;p.box(x,0,-4.5,3.4,5.2,8,br,5);p.quad([x-1.7,5.2,-.5],[x+1.7,5.2,-.5],[x+1.7,5.2,-8.5],[x-1.7,5.2,-8.5],dark);p.quad([x-1.7,5.2,-8.5],[x-1.7,5.2,-.5],[x+1.7,8,-.5],[x+1.7,8,-8.5],roofs[2],8);p.quad([x+1.7,5.2,-.5],[x+1.7,5.2,-8.5],[x+1.7,8,-8.5],[x+1.7,8,-.5],C('#8fa3ad'),6);p.tri([x-1.7,5.2,-.5],[x+1.7,5.2,-.5],[x+1.7,8,-.5],br)}
  for(const[x,z,h]of[[4.8,-5.5,20],[7.8,-4,16.5]]){p.tube([x,0,z],[x,h,z],1.15,.72,br,10,5);p.tube([x,h-.8,z],[x,h,z],.95,.95,dark,10);smoke.push([x*K,h*K+.5,z*K])}}
 else{for(const[x,z,w,h]of[[0,0,6.2,32],[-6.2,2.5,4.6,22],[6,-2.2,4.8,26]]){p.box(x,0,z,w,h,w,C('#9aa5ac'),6,C('#666c70'));p.box(x,h,z,w*.6,1.7,w*.6,C('#7b8286'),6);p.box(x,h-1.4,z,w+.14,1.1,w+.14,tc)}p.tube([0,33,0],[0,42,0],.3,.06,C('#cfd3d5'),5);p.box(0,0,0,18,1.5,12,C('#b5b3ac'),3)}
 /* sancak */
 const fh=[20,25,27,27,30][g];p.at(17*K,6*K,0,K).tube([0,0,0],[0,fh,0],.32,.2,C('#5a4630'),6).ball(0,fh,0,.5,.5,.5,C('#d6a93c'),6,4,-1,11);if(o>=NO)for(const s of[1,-1])for(let i=0;i<6;i++){const a=.2+i*1.3,b=a+1.3,y=fh-5.6,q=[[a,y,0],[b,y,0],[b,y+4.8,0],[a,y+4.8,0]],u=[a-3.5,b-3.5];const v=s>0?[0,1,2,0,2,3]:[1,0,3,1,3,2];for(const k of v)p.v(...q[k],0,0,s,u[k==1||k==2?1:0],k>1?4.8:0,tc,9)}
 /* tarlalar ve pazar */
 const crop=[C('#b99a35'),C('#7f8f35'),C('#a8842c')];
 [[-33,14,.35],[-31,-15,-.45],[34,-12,.4]].slice(0,c.farm).forEach(([x,z,r],i)=>{p.at(x*K,z*K,r).box(0,-.6,0,15,1,11.5,crop[i],7,crop[i],7);const f=C('#6e5233');for(let k=-3;k<4;k++)for(const s of[-6.1,6.1])p.box(k*2.5,.2,s,.25,1.3,.25,f);for(const s of[-6.1,6.1])p.box(0,1.05,s,15.4,.2,.15,f);if(g<3)p.tube([5.6,0,3.6],[5.6,2.3,3.6],1.3,.2,C('#c9a64b'),7,10);else p.box(5.2,.4,3.4,2,1.4,3.2,C('#b03c26'))});
 for(let i=0;i<c.market*4;i++){const a=.12+(i/12)*1.0+(i%2)*.05,r=29.5+(i%2)*4.6;p.at(Math.cos(a)*r*K,Math.sin(a)*r*K*.93,-a+1.57);const cc=i%3==0?tc:pick([C('#d8c9a4'),C('#a94f34'),C('#c79a3c'),C('#4f7f79')]);p.box(0,0,0,3,1.3,1.6,C('#7a5836'),8);for(const s of[-1.5,1.5])for(const t of[-1.1,1.1])p.tube([s,0,t],[s,3.2,t],.12,.12,C('#5a4630'),4,0,0);p.gable(0,3,0,3.2,1,2.6,cc,cc,0,0,.3);p.ball(-.7,1.5,.2,.5,.4,.5,C('#c2662b'),5,3).ball(.6,1.5,-.1,.5,.4,.5,C('#8a9a35'),5,3)}
 /* sur */
 const L=c.wall;if(L){const n=c.cap?16:14,rx=28.5*K,rz=26.5*K,h=[3.6,5,6.6][L-1],w=1.3+.35*L,wc=g>3?C('#9b9c98'):g>1?C('#b59f80'):stone,N=[];for(let i=0;i<n;i++){const a=(i+.5)/n*TAU+Math.PI/2;N.push([Math.cos(a)*rx,Math.sin(a)*rz])}
  for(let i=0;i<n;i++){const A=N[i],B=N[(i+1)%n],mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,l=Math.hypot(B[0]-A[0],B[1]-A[1]),r=-Math.atan2(B[1]-A[1],B[0]-A[0]),gate=i==n-1;
   p.at(A[0],A[1]);const tr2=1.5+.3*L;p.tube([0,-1,0],[0,h+1.8,0],tr2*1.15,tr2,wc,9,3);if(L>1&&g<3)p.tube([0,h+1.8,0],[0,h+5,0],tr2*1.25,0,tr,9,4);else p.tube([0,h+1.8,0],[0,h+2.6,0],tr2*1.2,tr2*1.2,wc,9,3);
   p.at(mx,mz,r);if(gate){for(const s of[-1,1])p.box(s*(l*.36),-.5,0,l*.28,h+2.4,w+1.6,wc,3);p.box(0,h*.72,0,l*.5,h*.28+1.6,w+.8,wc,3).box(0,0,0,l*.46,h*.72,.5,C('#4d331d'),8);p.box(0,h+.2,(w+.8)/2+.1,2,2.2,.1,tc).box(0,h+.2,-(w+.8)/2-.1,2,2.2,.1,tc)}
   else{p.box(0,-.6,0,l,h+.6,w,wc,3);const k=Math.floor(l/1.9);for(let j=0;j<k;j++)p.box((j-(k-1)/2)*1.9,h,w/2-.25,1,.9,.5,wc,3).box((j-(k-1)/2)*1.9,h,-w/2+.25,1,.9,.5,wc,3)}}}
 const m=new T.Mesh(p.geo(),bMat);m.castShadow=m.receiveShadow=true;m.position.set(c.x,3.3,c.y);m.userData={smoke};return m}
const towns=new Map;
function cities(){for(const[i,t]of towns)if(!ctx.S.c.some(c=>c.id==i)){/* önceki haritadan kalan ya da yıkılan şehir */scene.remove(t.m);t.m.geometry.dispose();towns.delete(i)}for(const c of ctx.S.c){const g=ctx.age(c.o),k=[c.x|0,c.y|0,c.o,g,c.farm,c.market,c.wall,c.cap,ctx.dead(c)].join();const t=towns.get(c.id);if(t&&t.k==k)continue;if(t){scene.remove(t.m);t.m.geometry.dispose()}const m=town(c,g);scene.add(m);towns.set(c.id,{k,m})}flags()}

/* ---------- askerler ---------- */
const skin=C('#b98a66'),leather=C('#46301e'),steel=C('#8f9498'),bronze=C('#9a7434'),wood=C('#5d4027'),black=C('#1b1a19'),khaki=C('#6b6345'),olive=C('#4b5338'),hide=C('#563822'),white=C('#cfc8b6'),mail=C('#75797c'),hairC=C('#2c2019');
/* dokular: 0 kumaş, 1 metal, 2 kamuflaj, 3 zırh örgüsü, 4 deri/ten, 5 boyalı metal. LO: uzak görünüm, az parça */
let LO=0;
/* parça numaraları: 0 gövde, 1-2 bacak, 3 mızrak kolu, 4 tekerlek, 5 yay, 6 tüfek, 7 kılıç kolu */
function man(p,g,o={}){const s=o.sit,y=o.y||0,arm=o.arm||3,W1=C('#ffffff'),k1=LO?5:9,k2=LO?4:7,v=o.v||0,modern=g>2,cl=g==3?khaki:olive,ct=g==4?2:0,
 pants=[skin,C('#4b4033'),white,khaki,olive][g],pt=g==0?4:ct,tm=k=>p.team(modern?0:k),cloth=modern?cl:W1;
 const P2=(a,b)=>[a,y+b];
 for(const k of[-1,1]){const x=k*.56;if(s)p.part(0).team(0).tube([k*.7,y+3.5,0],[k*1.55,y+2,1.1],.6,.44,pants,k2,pt).tube([k*1.55,y+2.1,1.1],[k*1.6,y+.1,.5],.42,.3,leather,k2,4).box(k*1.6,y-.35,.8,.5,.45,1.2,leather,4);
  else{p.part(k<0?1:2,y+3.8,0).team(0).tube([x,y+3.95,0],[x*1.05,y+2.85,.1],.62,.52,pants,k2,pt).tube([x*1.05,y+2.9,.1],[x*1.08,y+1.85,.1],.52,.38,pants,k2,pt);
   if(g==4&&!LO)p.box(x*1.08,y+1.85,.38,.5,.55,.3,black,4);
   p.tube([x*1.08,y+1.88,.06],[x*1.1,y+1.25,-.06],.38,.42,g==0?bronze:g>2?pants:leather,k2,g==0?1:g>2?pt:4).tube([x*1.1,y+1.27,-.06],[x*1.1,y+.3,-.02],.42,.25,g==0?bronze:leather,k2,g==0?1:4);
   p.box(x*1.12,y,.24,.52,.36,1.22,g==0?C('#6b4a2c'):leather,4)}}
 /* gövde: kalça, bel, göğüs, omuz */
 p.part(0);
 if(g<2){tm(1);p.tube([0,y+2.95,0],[0,y+4.35,0],g?1.32:1.28,.98,cloth,k1+1,0,0,.78);if(g==0&&!LO)for(let i=0;i<8;i++){const a=i/8*TAU;p.team(0).box(Math.cos(a)*1.06,y+3.15,Math.sin(a)*.84,.42,.95,.12,C('#7b5a36'),4)}}
 else{tm(1);p.tube([0,y+3.55,0],[0,y+4.45,0],1,.92,cloth,k1,ct,0,.74);if(g==2){p.tube([0,y+2.5,-.15],[0,y+4,-.05],1.25,.98,W1,k1,0,0,.7)}}
 const ar=g==0?bronze:g==1?mail:null;if(ar)p.team(0);else tm(1);
 p.tube([0,y+4.3,0],[0,y+5.4,.03],.93,1.22,ar||cloth,k1,ar?(g?3:1):ct,0,.70).tube([0,y+5.4,.03],[0,y+6.35,0],1.22,1.08,ar||cloth,k1,ar?(g?3:1):ct,0,.66).tube([0,y+6.35,0],[0,y+6.72,0],1.08,.42,ar||cloth,k1,ar?(g?3:1):ct,0,.7);
 if(g==1){p.team(1).box(0,y+3.4,.78,1.35,3,.12,W1,0).box(0,y+3.4,-.78,1.35,3,.12,W1,0)}
 p.team(0).tube([0,y+4.2,0],[0,y+4.5,0],1.02,1.02,leather,k1,4,0,.76);
 if(!LO){if(g==2){p.quad([.6,y+4.45,.86],[.9,y+4.45,.84],[-.62,y+6.3,.76],[-.92,y+6.3,.74],white,0);p.box(0,y+4.22,.76,.3,.3,.08,bronze,1);p.box(.55,y+3.6,-.8,1,.9,.4,leather,4);for(const k of[-1,1])p.ball(k*1.18,y+6.3,0,.48,.2,.5,bronze,7,3,0,1)}
  if(g==3){for(const k of[-1,1]){p.box(k*.5,y+4.5,.72,.16,1.9,.1,leather,4);for(let i=0;i<2;i++)p.box(k*(.42+i*.42),y+4.1,.78,.36,.44,.26,C('#5a5138'),0)}p.box(0,y+4.7,-1.02,1.5,1.7,.66,C('#5e563b'),0).tube([-.9,y+6.5,-1],[.9,y+6.5,-1],.28,.28,C('#7d7352'),6,0)}
  if(g==4){p.box(0,y+4.65,.62,1.6,1.65,.42,C('#3f4531'),0).box(0,y+4.65,-.7,1.7,1.75,.4,C('#3f4531'),0);for(let i=-1;i<2;i++)p.box(i*.5,y+4.55,.92,.4,.62,.26,C('#363b2a'),0);p.box(0,y+4.9,-1.15,1.45,1.7,.6,C('#424936'),2).tube([.75,y+6.3,-1],[.8,y+8.6,-1.1],.05,.02,black,3,5)}}
 else if(g>2)p.box(0,y+4.6,-.95,1.5,1.8,.7,g==3?C('#5e563b'):C('#424936'),ct);
 /* ülke rengi: kol bandı / omuz */
 if(modern)p.team(1).tube([-1.42,y+6,.02],[-1.52,y+5.55,.1],.46,.45,W1,k2,0).team(0);
 /* boyun, baş, yüz */
 p.tube([0,y+6.55,0],[0,y+7.1,.05],.33,.3,skin,k2,4,0).ball(0,y+7.55,.06,.46,.62,.54,skin,LO?6:9,LO?4:7,-1,4);
 if(!LO){p.box(0,y+7.42,.58,.13,.24,.16,skin,4).ball(0,y+7.12,.24,.3,.2,.3,skin,6,3,-1,4);if(v%3==1)p.ball(0,y+7.2,.26,.38,.3,.36,hairC,7,3,-1,0);for(const k of[-1,1])p.box(k*.19,y+7.58,.55,.13,.06,.06,black,4)}
 if(g==0){p.ball(0,y+7.68,-.02,.58,.7,.68,bronze,LO?6:10,4,-.15,1);if(!LO){for(const k of[-1,1])p.box(k*.42,y+7,.3,.12,.72,.42,bronze,1);p.box(0,y+7.35,.66,.1,.45,.08,bronze,1)}p.team(1);for(let i=0;i<(LO?1:5);i++){const a=LO?1.57:.5+i*.55;p.box(0,y+7.75+Math.sin(a)*.62,Math.cos(a)*.75-.05,.16,.52,LO?1.7:.44,W1,0)}p.team(0)}
 else if(g==1){p.ball(0,y+7.62,-.02,.58,.86,.66,steel,LO?6:10,5,-.2,1).tube([0,y+6.75,-.02],[0,y+7.3,-.02],.72,.56,mail,k1,3,0);if(!LO)p.box(0,y+7.5,.6,.7,.1,.12,black,4)}
 else if(g==2){p.tube([0,y+7.85,.05],[0,y+7.95,.05],.66,.64,black,k1,4).tube([0,y+7.9,-.02],[0,y+9,-.02],.54,.6,black,k1,4).box(0,y+7.82,.6,.8,.08,.42,black,4).box(0,y+8.25,.56,.4,.4,.08,bronze,1);p.team(1).ball(0,y+9.2,.35,.16,.36,.16,W1,5,3,-1).team(0)}
 else if(g==3)p.tube([0,y+7.78,0],[0,y+7.92,0],.95,.72,C('#5a573c'),k1+1,5,0).ball(0,y+7.9,0,.72,.42,.76,C('#5a573c'),LO?6:10,3,0,5);
 else{p.ball(0,y+7.72,-.06,.62,.66,.72,C('#4c533a'),LO?6:10,4,-.12,2);if(!LO){for(const k of[-1,1])p.box(k*.6,y+7.3,0,.16,.45,.42,black,5);p.box(0,y+8,.6,.3,.26,.16,black,5).box(0,y+7.5,.56,.72,.2,.1,C('#22282b'),1)}}
 /* sol kol: silahı destekler; sağ kol: omuzdan döner */
 const slv=g==0?skin:cloth,st=g==0?4:g==1?3:ct,sc2=g==1?mail:slv,hand=g>2?C('#3d3a2f'):skin;
 if(g==0||g==1)p.team(0);else tm(1);if(g==0){tm(1);p.ball(-1.22,y+6.15,0,.46,.42,.46,W1,k2,4,-1,0);p.team(0)}
 p.tube([-1.2,y+6.25,0],[-1.52,y+5.15,.3],.43,.33,sc2,k2,st).team(g==2?1:0).tube([-1.52,y+5.2,.3],[-.95,y+4.75,1.45],.33,.24,g==2?W1:sc2,k2,st).team(0).ball(-.9,y+4.75,1.55,.25,.22,.27,hand,5,3,-1,4);
 p.part(arm,y+6.2,0);if(g==0){tm(1);p.ball(1.22,y+6.15,0,.46,.42,.46,W1,k2,4,-1,0);p.team(0)}else if(g!=1)tm(1);
 p.tube([1.2,y+6.25,0],[1.6,y+5.2,.1],.43,.33,sc2,k2,st).tube([1.6,y+5.25,.1],[1.45,y+4.7,1.3],.33,.24,sc2,k2,st).team(0).ball(1.45,y+4.7,1.42,.25,.22,.27,hand,5,3,-1,4);return p}
/* tüfek: dipçik, gövde, namlu; g çağ */
const gun=(p,y,g)=>{if(g==2)p.tube([1.35,y+5.5,-.3],[1.2,y+5.2,1],.2,.17,wood,5,4).tube([1.2,y+5.2,1],[.5,y+5.5,4.6],.15,.11,wood,5,4).tube([1.12,y+5.36,1.2],[.4,y+5.68,5.6],.08,.07,steel,5,1).tube([.4,y+5.66,5.5],[.25,y+5.76,7],.05,.01,steel,3,1);
 else if(g==3)p.tube([1.35,y+5.5,-.3],[1.2,y+5.2,1],.2,.17,wood,5,4).tube([1.2,y+5.2,1],[.7,y+5.45,3.6],.16,.12,wood,5,4).tube([1.15,y+5.36,1.2],[.55,y+5.62,4.5],.07,.06,black,5,5).tube([.55,y+5.6,4.4],[.42,y+5.68,5.5],.045,.01,steel,3,1);
 else p.box(1.25,y+5.2,-.2,.22,.5,1,black,5).box(1.18,y+5.15,1.1,.26,.55,1.9,black,5).box(1.12,y+4.55,1.2,.18,.7,.34,black,5).tube([1.1,y+5.45,2],[.8,y+5.5,4.2],.09,.08,black,5,5).box(1.18,y+5.75,1,.14,.22,.7,black,5)};
/* uzaktaki ve kalabalıktaki asker: aynı duruş, aynı renkler, yaklaşık yirmide bir üçgen */
function mini(p,g,t,armed,sit=0,y=0){const W1=C('#ffffff'),cl=g==3?khaki:olive,md=g>2,cloth=md?cl:W1,pants=[skin,C('#4b4033'),white,khaki,olive][g],ar=g==0?bronze:g==1?mail:cloth,ct=g==4?2:0,tm=g==2?1:0;
 if(!sit)for(const k of[-1,1])p.part(k<0?1:2,y+3.8,0).team(0).tube([k*.56,y+3.95,0],[k*.62,y+1.3,0],.6,.42,pants,4,ct,0).tube([k*.62,y+1.4,0],[k*.63,y,.2],.44,.5,g?leather:bronze,4,4,0);
 p.part(0);if(g<2&&!sit)p.team(1).tube([0,y+2.95,0],[0,y+4.4,0],1.3,.98,W1,6,0,0,.78);if(g==1)p.team(1).box(0,y+3.4,.1,1.3,3,1.75,W1,0);
 p.team(tm).tube([0,y+(g<2?4.3:3.5),0],[0,y+5.5,0],g==2?1.15:.96,1.24,ar,6,g?ct:1,0,.7).tube([0,y+5.5,0],[0,y+6.7,0],1.24,.45,ar,6,g?ct:1,1,.7);
 p.team(0).ball(0,y+7.4,.08,.48,.6,.54,skin,5,3,-1,4);const hc=g==0?bronze:g==1?steel:g==2?black:g==3?C('#5a573c'):C('#4c533a');if(g==2)p.tube([0,y+7.8,0],[0,y+9,0],.6,.62,hc,5,4);else p.tube([0,y+7.55,0],[0,y+8.35,0],g==3?.92:.68,.28,hc,6,g<2?1:5);if(g==0)p.team(1).box(0,y+7.9,-.05,.18,.8,1.5,W1,0);if(md)p.team(1).tube([-1.42,y+6.1,0],[-1.52,y+5.5,.1],.5,.48,W1,4,0,0);
 const sl=g==0?skin:g==1?mail:cloth;p.team(tm).tube([-1.2,y+6.25,0],[-1.5,y+5.1,.4],.43,.34,sl,4,4,0).tube([-1.5,y+5.2,.4],[-.9,y+4.75,1.6],.34,.24,sl,4,4,0);
 const arm=sit?(g==1?3:7):t==0?3:g<2?5:6;p.part(arm,y+6.2,0).tube([1.2,y+6.25,0],[1.6,y+5.2,.2],.43,.34,sl,4,4,0).tube([1.6,y+5.3,.2],[1.45,y+4.7,1.5],.34,.24,sl,4,4,0).team(0);if(!armed)return;
 if(sit){if(g==1)p.tube([1.6,y+4.7,-2.2],[1.5,y+5.3,9.6],.13,.05,wood,3,4,0);else p.tube([1.45,y+4.8,1.45],[1.75,y+7.5,2.9],.1,.02,steel,3,1,0)}
 else if(g>1){p.tube([1.35,y+5.45,-.4],[.45,y+5.6,g==4?4.2:5.6],.2,.1,g==2?wood:black,4,g==2?4:5);if(g==4&&t==1)p.tube([1.15,y+6.75,-2.2],[1.15,y+7.25,4],.3,.26,shade(olive,.75),5,5)}
 else if(t==0){p.tube([1.5,y+.9,1.45],[1.42,y+11,1.5],.1,.09,wood,3,4,0).tube([1.42,y+10.8,1.5],[1.42,y+12.9,1.5],.22,0,steel,4,1);p.part(0).team(1);if(g)p.box(-1.35,y+3.7,1.72,1.7,2.5,.2,W1,5);else p.tube([-1.35,y+4.9,1.62],[-1.35,y+4.9,1.9],1.4,1.2,W1,7,5)}
 else if(g==0){for(let i=0;i<2;i++){const q=i?1:-1;p.tube([1.4,y+4.8,2.2],[1.4,y+4.8+q*2.45,1.3],.1,.07,wood,3,4,0)}}
 else p.tube([1.3,y+5.1,0],[1,y+5.2,3],.18,.14,wood,3,4,0).box(.95,y+5.15,2.7,3.1,.14,.2,steel,1)}
function horse2(p,g,x,z,co){p.at(x,z,0,.92).kind(2);const y=5;p.part(0).team(0).tube([0,y+.2,-3.4],[0,y+.1,-1],1.05,1.45,co,6,4).tube([0,y+.1,-1],[0,y+.25,2.9],1.45,1.05,co,6,4).tube([0,y+.5,2.3],[0,y+3.6,4.6],1.15,.52,co,5,4).tube([0,y+3.8,4.3],[0,y+2.5,6.7],.6,.3,co,5,4).tube([0,y+.9,-3.3],[0,y-2,-4.7],.34,.1,shade(co,.35),4,0,0);
 for(const[a,b,k]of[[-.75,2.2,1],[.75,2.2,2],[-.8,-2.5,2],[.8,-2.5,1]])p.part(k,y-.6,b).tube([a,y+.1,b],[a,2.3,b],.68,.3,co,4,4,0).tube([a,2.4,b],[a,0,b],.28,.26,shade(co,.5),4,4,0);
 p.part(0).team(1).tube([0,y+.25,-1.9],[0,y+.25,1.3],1.58,1.56,C('#ffffff'),6,0,0);mini(p,g,2,1,1,3.9);p.team(0).part(0).kind(0)}
/* ikmal arabası: at arabası ya da kamyon, üstünde ülke renginde örtü ve sandıklar */
function supply(p,g,lo){const cr=C('#8a6538'),K=lo>1?5:lo?7:12;p.at(0,0,0,1.12);p.part(0).team(0);
 if(g<3){p.ball(0,4,7,1.4,1.5,3,hide,K,5,-1,4).tube([0,4.6,9.2],[0,7,10.8],.9,.5,hide,6,4).tube([0,7.2,10.4],[0,6.2,12.3],.6,.36,hide,6,4);for(const[a,b,k]of[[-.8,9,1],[.8,9,2],[-.8,5,2],[.8,5,1]])p.part(k,3.5,b).tube([a,3.6,b],[a,.1,b],.48,.28,shade(hide,.8),5,4);
  p.part(0).box(0,2,-2,4.4,1.2,8.6,wood,4).tube([-1.2,2.6,2],[-1.2,3.6,7],.12,.1,wood,4,4).tube([1.2,2.6,2],[1.2,3.6,7],.12,.1,wood,4,4);for(const e of[-2.4,2.4])for(const z of[-4.6,.6])p.part(4,1.6,z).tube([e-.2,1.6,z],[e+.2,1.6,z],1.6,1.6,wood,K,4)}
 else{for(const e of[-1,1])for(const z of[-4,-1.4,4])p.part(4,1.35,z).tube([e*1.6,1.35,z],[e*2.5,1.35,z],1.35,1.35,black,K,4);p.part(0).box(0,1.4,.4,3.8,.8,12.4,black,5).box(0,2.1,4.8,4,3.2,3,g==3?C('#68654a'):C('#5a6046'),5).box(0,3.7,6.35,3.4,1.2,.1,black,5).box(0,2.1,-2,4.4,1,8.4,wood,4)}
 p.part(0);const y=3.1;p.box(0,y,1,3.6,2,2,cr,4).box(-1,y+2,1.1,1.6,1.4,1.6,shade(cr,1.2),4).tube([1,y+2,1],[1,y+3.6,1],.7,.7,C('#6d4a28'),7,4);
 for(let i=0;i<6;i++){const a=i/6*Math.PI,b=(i+1)/6*Math.PI,q=(v,z)=>[Math.cos(v)*2.3,y+Math.sin(v)*3.2,z];p.team(1).quad(q(a,-.4),q(a,-6),q(b,-6),q(b,-.4),C('#ffffff'),0).tri(q(a,-.4),q(b,-.4),[0,y,-.4],C('#bbbbbb'),0).tri(q(b,-6),q(a,-6),[0,y,-6],C('#bbbbbb'),0)}p.team(0);
 const w=C('#f4f0e2');p.box(0,y+3.16,-3.2,.7,.12,2.6,w,5).box(0,y+3.17,-3.2,2.2,.12,.8,w,5)}
function soldier(t,g,lo=0){LO=lo;const p=Pen();let nn=0;
 const A=t==0?3:g<2?5:6,inf=(x,z,f)=>{p.at(x,z,0,.84).kind(1);if(lo>1){mini(p,g,t,f.length);nn++}else{man(p,g,{arm:A,v:nn++});f(p)}p.part(0).kind(0)};
 const squad=f=>{for(const[x,z]of[[-3.5,2.3],[0,3.1],[3.5,2.4],[-1.8,-1.9],[1.9,-2.2]])inf(x,z,f)};
 const k=lo?4:6;
 if(t==9){inf(0,0,p=>{p.tube([1.45,1.2,1.4],[1.45,8.6,1.4],.09,.09,wood,4,4).box(1.45,8.2,1.9,.12,.5,1.3,steel,1)});return p.geo(1)}
 if(t==0){if(g<2)squad(p=>{p.tube([1.5,.9,1.45],[1.42,g?11.6:10.9,1.5],.09,.08,wood,k,4);if(g)p.tube([1.42,11.4,1.5],[1.42,13.2,1.5],.16,0,steel,4,1).box(1.42,10,1.95,.1,1.5,.95,steel,1);else p.tube([1.42,10.8,1.5],[1.42,12.3,1.5],.2,0,steel,4,1);
   p.part(0).team(1);if(g){p.box(-1.35,3.7,1.72,1.7,2.5,.18,C('#ffffff'),5).team(0);if(!lo)p.box(-1.35,3.9,1.83,.25,2.1,.05,white,5).box(-1.35,4.9,1.83,1.4,.25,.05,white,5)}else p.tube([-1.35,4.9,1.62],[-1.35,4.9,1.85],1.42,1.3,C('#ffffff'),lo?8:16,5).team(0).tube([-1.35,4.9,1.8],[-1.35,4.9,2.05],.4,.08,bronze,8,1)});
  else squad(p=>gun(p,0,g))}
 else if(t==1){
  if(g==0)squad(p=>{const N=lo?3:6;for(let i=0;i<N;i++){const S=2.3/N,a=-1.15+i*S,b=a+S,q=v=>[1.4,4.8+Math.sin(v)*2.7,.7+Math.cos(v)*1.5];p.tube(q(a),q(b),.09,.09,wood,4,4,0)}if(!lo)p.tube([1.4,2.35,1.3],[1.4,7.25,1.3],.025,.025,white,3,0,0);p.tube([1.4,4.8,-.4],[1.4,4.8,2.9],.045,.045,wood,3);p.part(0).tube([-.6,4.3,-.9],[.5,6.9,-1.05],.3,.32,leather,k,4)});
  else if(g==1)squad(p=>{p.tube([1.3,5.1,0],[1,5.2,3],.17,.14,wood,5,4).tube([-.6,5.2,2.7],[2.5,5.2,2.7],.08,.08,steel,4,1);p.part(0).tube([-.6,4.3,-.9],[.5,6.8,-1.05],.3,.32,leather,k,4)});
  else if(g==2)squad(p=>gun(p,0,2));
  else if(g==3){squad(p=>gun(p,0,3));p.at(0,6.2,0,.8);p.part(0).team(0);for(const e of[-1,0,1])p.tube([0,2,0],[e*2.2,0,e?-1.6:2.4],.14,.12,black,4,5);p.tube([0,2.3,-2],[0,2.5,1.2],.5,.5,C('#4e5447'),lo?6:9,5).tube([0,2.5,1.2],[0,2.6,4.6],.16,.13,black,6,5).box(.9,1.6,-.6,1,1.1,1.3,C('#5d6048'),5).box(0,2.3,-.2,3,2.2,.14,C('#5a6046'),5)}
  else squad(p=>{if(nn%2)p.tube([1.15,6.75,-2.2],[1.15,7.15,2.8],.27,.27,shade(olive,.75),lo?5:9,5).tube([1.15,7.15,2.8],[1.15,7.28,4.2],.4,0,C('#5d6048'),7,5).tube([1.15,6.73,-2.6],[1.15,6.75,-2.1],.42,.28,shade(olive,.6),7,5);else gun(p,0,4)})}
 else if(t==4)supply(p,g,lo);
 else if(t==3){const K=lo>1?6:lo?8:14;
  if(g<2){inf(-5,-3.4,()=>{});inf(5,-4.2,()=>{});p.at(0,0,0,1.15);p.part(0).team(0);for(const e of[-1,1]){p.box(e*2.2,1.5,0,.8,1,11,wood,4).tube([e*2.2,2.2,2.6],[e*1.9,8.2,.6],.42,.34,wood,5,4).tube([e*2.2,2.2,-2],[e*1.9,8.2,.4],.34,.3,wood,5,4);for(const z of[-3.8,3.8]){p.part(4,1.6,z).tube([e*2.7,1.6,z],[e*3.3,1.6,z],1.6,1.6,wood,K,4).tube([e*3.25,1.6,z],[e*3.45,1.6,z],.45,.4,steel,6,1);p.part(0)}}
   for(const z of[-4.6,0,4.6])p.box(0,1.6,z,4.6,.8,.8,wood,4);p.tube([-2.3,8,.5],[2.3,8,.5],.42,.42,wood,6,4).team(1).box(0,4.6,3.4,3.4,2.6,.16,C('#ffffff'),0).team(0);p.part(7,2.6,.4).tube([0,2.6,.4],[0,5.4,-6.4],.42,.3,wood,6,4).ball(0,5.6,-6.8,1.2,.8,1.2,leather,7,4,-1,4).ball(0,6.2,-6.8,.8,.8,.8,C('#8a8378'),6,4,-1,4);p.part(0)}
  else if(g==2){inf(-4.4,-3,()=>{});inf(4.4,-3.6,()=>{});inf(-4,2.4,p=>gun(p,0,2));p.at(0,.6,0,1.12);for(const e of[-1.8,1.8]){p.part(4,2.1,0).team(0).tube([e-.22,2.1,0],[e+.22,2.1,0],2.1,2.1,wood,K+2,4).tube([e-.36,2.1,0],[e+.36,2.1,0],.42,.42,steel,6,1)}p.part(0).tube([0,2.9,-3],[0,3.4,4.8],.86,.6,bronze,K,1).ball(0,2.85,-3.2,.84,.84,.84,bronze,8,5,-1,1).tube([0,3.35,4.4],[0,3.42,5.1],.76,.76,bronze,K,1).box(0,1.7,-1.4,1.7,1,3.4,wood,4).tube([-.7,2,-2],[-.9,.4,-6.4],.34,.26,wood,5,4).tube([.7,2,-2],[.9,.4,-6.4],.34,.26,wood,5,4).team(1).box(0,2.75,-.6,1.95,.35,1.3,C('#ffffff'),0).team(0)}
  else if(g==3){inf(-4.2,-1.4,p=>gun(p,0,3));inf(4,-2.2,()=>{});inf(-3.4,-5,()=>{});p.at(0,1,0,1.02);const st=C('#555a4e');for(const s of[-1.9,1.9]){p.part(4,2,0).tube([s-.2,2,0],[s+.2,2,0],2,2,wood,lo?8:18,4).tube([s-.35,2,0],[s+.35,2,0],.4,.4,black,6,5)}p.part(0).tube([-1.9,2,0],[1.9,2,0],.16,.16,black,5,5).tube([0,2,-.6],[.9,.3,-5.6],.26,.2,st,5,5).tube([0,2,-.6],[-.9,.3,-5.6],.26,.2,st,5,5).box(-1.1,2.1,.7,1.7,2.4,.12,st,5).box(1.1,2.1,.7,1.7,2.4,.12,st,5).tube([0,3,-1.6],[0,3.6,1],.52,.48,st,lo?6:10,5).tube([0,3.6,1],[0,4.8,7.2],.32,.26,st,lo?6:10,5).box(0,2.6,.2,.8,.5,3,st,5);p.team(1).box(1.1,3.4,.79,.7,.5,.04,C('#ffffff'),5).team(0)}
  else{const bc=C('#5a6046'),dk=shade(bc,.6);p.at(0,0,0,1.06);for(const e of[-1,1])for(const z of[-4.4,-1.5,4.2])p.part(4,1.4,z).team(0).tube([e*1.7,1.4,z],[e*2.6,1.4,z],1.4,1.4,black,K,4);p.part(0).box(0,1.6,0,4,.9,13,dk,5).box(0,2.4,5,4.2,3.2,3,bc,5).box(0,4.1,6.55,3.6,1.2,.12,black,5).team(1).box(0,5.6,5,3,.1,2,C('#ffffff'),5).team(0);for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=(i-1.5)*1.05,y=3.6+j*1.1;p.tube([x,y,-6],[x,y+2.6,2.6],.5,.5,C('#6d7358'),lo?5:8,5).tube([x,y+2.6,2.6],[x,y+2.62,2.7],.34,.34,black,5,5)}p.tube([0,2.4,-2],[0,3.8,-2],1.3,1,dk,8,5)}}
 else if(g<3){
  const horse=(x,z,co)=>{if(lo>1)return horse2(p,g,x,z,co);p.at(x,z,0,.92);const y=5,K=lo?6:11,L=lo?4:7;p.kind(2);p.part(0).team(0).ball(0,y+.05,-.2,1.35,1.55,3.2,co,K,L,-1,4).ball(0,y+.25,2.05,1.2,1.6,1.4,co,K,L-1,-1,4).ball(0,y+.35,-2.3,1.35,1.5,1.45,co,K,L-1,-1,4)
   .tube([0,y+.7,2.6],[0,y+2.3,4],1.05,.68,co,K,4).tube([0,y+2.25,3.95],[0,y+3.5,4.7],.7,.5,co,K,4).ball(0,y+3.6,4.85,.5,.58,.68,co,K-2,L-1,-1,4).tube([0,y+3.5,5],[0,y+2.6,6.5],.46,.3,co,K,4).ball(0,y+2.6,6.5,.31,.3,.32,shade(co,.7),6,3,-1,4);
   for(const e of[-1,1])p.tube([e*.24,y+4,4.7],[e*.3,y+4.6,4.75],.13,.02,co,4,4);const mn=shade(co,.35);for(let i=0;i<(lo?2:6);i++){const n=lo?2:6,u=i/n,v2=(i+1)/n,q=w=>[0,y+1.3+w*2.7,2+w*2.5];p.tube(q(u),q(v2),.3,.26,mn,4,0)}p.tube([0,y+.9,-3.6],[0,y+.1,-4.4],.28,.34,mn,5,0).tube([0,y+.15,-4.4],[0,y-2.2,-4.7],.34,.08,mn,5,0);
   for(const[a,b,k3]of[[-.75,2.2,1],[.75,2.2,2],[-.8,-2.5,2],[.8,-2.5,1]]){const bk=b<0;p.part(k3,y-.6,b).tube([a,y+.1,b],[a,y-1.3,b+(bk?-.15:.05)],bk?.78:.62,.4,co,k+1,4).tube([a,y-1.25,b+(bk?-.15:.05)],[a,2.35,b+(bk?-.35:.1)],.4,.27,co,k,4).tube([a,2.4,b+(bk?-.35:.1)],[a,.65,b+(bk?-.05:.05)],.25,.17,shade(co,.55),k,4).tube([a,.7,b],[a,0,b+.12],.2,.34,black,k,4)}
   p.part(0).team(1).ball(0,y+1.05,-.3,1.42,.72,1.7,C('#ffffff'),K,3,0,0);if(g==1)for(const e of[-1,1])p.quad(...(e>0?[[1.42,y-1.6,2.8],[1.42,y-1.6,-2.9],[1.3,y+.9,-2.9],[1.25,y+.9,2.8]]:[[-1.42,y-1.6,-2.9],[-1.42,y-1.6,2.8],[-1.25,y+.9,2.8],[-1.3,y+.9,-2.9]]),C('#ffffff'),0);p.team(0);if(!lo)for(const e of[-1,1])p.tube([e*.35,y+3,5.7],[e*.7,y+3.6,1.4],.05,.05,leather,3,4);
   man(p,g,{sit:1,y:3.9,arm:g==1?3:7});if(g==1)p.tube([1.6,8.6,-2.2],[1.5,9.1,8.6],.11,.06,wood,k,4).tube([1.5,9.1,8.6],[1.5,9.16,9.8],.12,0,steel,4,1).team(1).box(1.52,8.2,6.6,.05,1,1.7,C('#ffffff'),0);else p.tube([1.45,8.7,1.45],[1.75,11.4,2.9],.08,.02,steel,4,1).tube([1.3,8.65,1.45],[1.65,8.7,1.5],.2,.2,bronze,5,1);p.team(0).part(0).kind(0)};
  horse(-3.5,-1.9,hide);horse(.1,2.3,C('#3a281c'));horse(3.7,-1.5,C('#6d5a48'))}
 else{const bc=g==3?C('#68654a'):C('#5a6046'),dk=shade(bc,.6),K=lo>1?6:lo?8:16;p.at(0,0,0,1.06);const pm=5;
  if(g==3){for(const s of[-1,1])for(const z of[-3.4,-.9,3.4])p.part(4,1.45,z).team(0).tube([s*2,1.45,z],[s*2.75,1.45,z],1.45,1.45,black,K,4).tube([s*2.7,1.45,z],[s*2.85,1.45,z],.75,.7,bc,8,pm);p.part(0).team(0).box(0,1.5,-.8,4.2,1.1,8.6,bc,pm);
   for(const e of[-1,1])p.quad(...(e>0?[[2.1,2.6,3.6],[2.1,2.6,-5],[1.65,4.5,-4.4],[1.65,4.5,2.2]]:[[-2.1,2.6,-5],[-2.1,2.6,3.6],[-1.65,4.5,2.2],[-1.65,4.5,-4.4]]),bc,pm);p.quad([-2.1,2.6,3.6],[2.1,2.6,3.6],[1.65,4.5,2.2],[-1.65,4.5,2.2],bc,pm).quad([2.1,2.6,-5],[-2.1,2.6,-5],[-1.65,4.5,-4.4],[1.65,4.5,-4.4],bc,pm).quad([-1.65,4.5,2.2],[1.65,4.5,2.2],[1.65,4.5,-4.4],[-1.65,4.5,-4.4],shade(bc,1.1),pm);
   p.box(0,1.7,4.6,2.7,1.7,2.6,bc,pm).box(0,1.9,5.92,1.9,1.2,.1,black,5);for(const e of[-1,1])p.box(e*2.35,2.3,3.4,.75,.16,3.2,dk,pm).ball(e*1.6,2.9,5.9,.32,.32,.2,C('#d8d2b0'),6,4,-1,1);if(!lo)p.box(0,3.2,3.05,1.7,.28,.1,black,5).box(-1.5,3.4,-4.9,1,1.1,.4,C('#574f36'),0);
   p.tube([0,4.4,-1.2],[0,6,-1.2],1.55,1.35,bc,K,pm).team(1).tube([0,5.98,-1.2],[0,6.08,-1.2],1,1,C('#ffffff'),K,5).team(0).tube([.2,5.3,0],[.2,5.4,3.9],.17,.13,black,7,5).tube([-.5,5.2,0],[-.5,5.25,2.2],.1,.1,black,5,5)}
  else{p.part(0).team(0);for(const s of[-1,1]){p.box(s*2.75,.35,0,1.35,1.5,10.4,black,4);p.tube([s*2.08,1.15,5],[s*3.42,1.15,5],.8,.8,black,K,4).tube([s*2.08,1.15,-5],[s*3.42,1.15,-5],.8,.8,black,K,4);for(let i=-3;i<4;i++)p.tube([s*3.3,.95,i*1.5],[s*3.5,.95,i*1.5],.62,.55,dk,lo?6:10,pm);p.box(s*2.95,1.75,-.2,1.75,.5,11,bc,pm);if(!lo)for(let i=0;i<4;i++)p.box(s*3.75,.95,-3.6+i*2.5,.1,1.05,2.3,shade(bc,.9),pm)}
   p.box(0,1.3,-.6,4.2,1.25,9.8,bc,pm);p.quad([-2.1,1.3,5.6],[2.1,1.3,5.6],[2.1,2.6,3.2],[-2.1,2.6,3.2],shade(bc,1.08),pm);if(!lo)p.box(0,2.55,-4.2,3.6,.18,2.4,dk,pm).box(-1,2.6,3,.7,.2,.6,black,5);
   /* kama biçimli kule */
   const q=[[-1.1,2.6,3.1],[1.1,2.6,3.1],[2.3,2.6,.9],[2.2,2.6,-3.6],[-2.2,2.6,-3.6],[-2.3,2.6,.9]],h=q.map(([a,b,c])=>[a*.82,4.1,c*.86-.1]);for(let i=0;i<6;i++){const j=(i+1)%6;p.quad(q[i],q[j],h[j],h[i],shade(bc,1.02),pm)}for(let i=1;i<5;i++)p.tri(h[0],h[i],h[i+1],shade(bc,1.12),pm);
   p.tube([0,3.3,2.4],[0,3.45,5.2],.36,.3,dk,K-4,pm).tube([0,3.45,5.2],[0,3.7,10.4],.22,.2,dk,K-6,pm).tube([0,3.52,6.6],[0,3.57,7.7],.32,.32,dk,K-6,pm).tube([-.8,4.1,-.9],[-.8,4.45,-.9],.62,.58,dk,K-4,pm).box(.9,4.1,-.2,.7,.45,.6,dk,pm);p.team(1).box(0,4.12,-2.2,1.5,.04,1.1,C('#ffffff'),5).team(0);if(!lo)p.tube([-.8,4.5,-.7],[-.8,4.8,1.6],.07,.06,black,4,5).tube([1.4,4,-3],[1.5,8,-3.4],.04,.02,black,3,5).box(0,3,-3.9,3.2,.9,.7,C('#4a4d3a'),2)}}
 LO=0;return p.geo(1)}
/* iskelet. aInst: adım, yürüme, vuruş (eksi: ölüm), takım (+2: yanık). aMan: kişinin yeri, tür (0 araç, 1 yaya, 2 atlı), ölçek.
   parçalar: 0 gövde, 1-2 bacak, 3 mızrak kolu, 4 tekerlek, 5 yay kolu, 6 tüfek kolu, 7 kılıç kolu */
const RIG=`
void rx(inout vec3 v,vec3 pv,float a){float c=cos(a),s=sin(a);vec2 q=v.yz-pv.yz;v.yz=pv.yz+vec2(q.x*c-q.y*s,q.x*s+q.y*c);}
void ry(inout vec3 v,vec3 pv,float a){float c=cos(a),s=sin(a);vec2 q=v.xz-pv.xz;v.xz=pv.xz+vec2(q.x*c+q.y*s,-q.x*s+q.y*c);}
void rz(inout vec3 v,vec3 pv,float a){float c=cos(a),s=sin(a);vec2 q=v.xy-pv.xy;v.xy=pv.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c);}
#define BOTH(f,P,A) {f(v,P,A);f(n,vec3(0.),A);}
void rig(inout vec3 v,inout vec3 n){
 float k=aPart.x,ty=aMan.z,sc=aMan.w,sd=fract(sin(aMan.x*12.9+aMan.y*78.2+floor(aInst.x*0.))*437.5),w=aInst.y,hit=max(aInst.z,0.),die=max(-aInst.z,0.);
 vec3 root=vec3(aMan.x,0.,aMan.y),pv=vec3(0.,aPart.y,aPart.z);float ph=aInst.x+(ty>.5?(sd-.5)*1.6:0.),live=1.-step(.001,die),oy=v.y;
 if(k>.5&&k<2.5){float q=ph+(k>1.5?3.14159:0.),knee=max(0.,cos(q-.5))*(ty>1.5?1.15:.95)*w+die*(.5+sd*.7);
  if(oy<pv.y-1.9*sc)BOTH(rx,vec3(0.,pv.y-2.05*sc,pv.z),knee)
  BOTH(rx,pv,-sin(q)*(ty>1.5?.68:.60)*w-die*.45*sd+(ty<1.5?(k<1.5?-.24:.2)*hit:0.))}
 else if(k>3.5&&k<4.5)BOTH(rx,pv,aInst.x*.7*w)
 else if(k>2.5){float a=sin(ph)*.16*w+sin(uT*1.7+sd*6.)*.025;
  if(k<3.5){v.z+=hit*1.9*sc;a-=hit*.42+w*.05;}else if(k<5.5){v.z-=hit*.5;a-=.10+hit*.32-w*.35;}else if(k<6.5){v.z-=hit*.75;a-=hit*.17-w*.30;}else a+=-1.5*hit+.5*sin(hit*6.28)-.25*w;
  BOTH(rx,pv,a+die*1.1)}
 if(ty>.5&&ty<1.5){float hip=3.8*sc,up=k<.5||k>2.5?1.:0.;
  if(up>.5&&oy>hip-.6){v.y+=sin(uT*1.9+sd*6.3)*.07*(1.-w)*smoothstep(4.,6.,oy);
   if(k<.5&&oy>6.85*sc)BOTH(ry,root,sin(uT*.55+sd*19.)*.55*(1.-w)*(1.-hit)*live)
   BOTH(ry,root,sin(ph)*.13*w-hit*.18)
   BOTH(rx,vec3(0.,hip,root.z),.13*w+hit*(aPart.x>4.5?-.07:.20))}
  v.y+=abs(cos(ph))*.32*w;v.z+=hit*(A_MELEE)*.5;
  if(die>0.){float f=clamp(die*1.35-sd*.35,0.,1.);f*=f;float a=sd*6.28;BOTH(ry,root,a*.3*f)if(sd<.5)BOTH(rx,root,(sd<.25?-1.:1.)*1.50*f)else BOTH(rz,root,(sd<.75?-1.:1.)*1.50*f)v.y+=.75*f;}}
 else if(ty>1.5){float up=k<.5||k>2.5?1.:.35;
  BOTH(rx,vec3(0.,4.5,root.z),sin(ph*1.0+.6)*.085*w*up-hit*.16*up)v.y+=(sin(ph+1.2)*.5+.4)*w*.9;
  if(k<.5&&oy>7.&&v.z-root.z>3.)BOTH(rx,vec3(0.,6.,root.z+2.5),sin(uT*.8+sd*9.)*.10*(1.-w)+sin(ph+2.)*.09*w)
  if(die>0.){float f=clamp(die*1.25-sd*.25,0.,1.);f*=f;BOTH(rz,root,(sd<.5?-1.:1.)*1.42*f)v.y+=1.3*f;}}
 else{v.z-=hit*.55;v.y+=sin(uT*31.+v.z)*.045*w;if(k<.5)BOTH(rx,vec3(0.,1.5,-3.),-hit*.045+sin(aInst.x*.33)*.018*w)}
}`.replace('A_MELEE','aPart.x>4.5?-.3:1.');
const uMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0}),uDep={uTm:uDye,uT,uN};
uMat.onBeforeCompile=s=>{Object.assign(s.uniforms,uDep);
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPart,aInst,aMan;attribute float aTx;uniform vec3 uTm[8];uniform float uT;varying float vX;varying vec3 vL;`+RIG)
 .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 rp=position;rig(rp,objectNormal);')
 .replace('#include <begin_vertex>','vec3 transformed=rp;vX=aTx;vL=position;')
 .replace('#include <color_vertex>',`#include <color_vertex>
vec3 tc=uTm[int(mod(aInst.w,8.)+.5)];vColor.rgb=mix(vColor.rgb,vColor.rgb*tc,aPart.w);if(aInst.w>7.5)vColor.rgb=vec3(.02,.017,.015);`);
 /* kumaş, metal, kamuflaj ve örgü dokusu */
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vX;varying vec3 vL;uniform sampler2D uN;float gR=.85,gM=0.;').replace('#include <color_fragment>',`#include <color_fragment>
{int m=int(vX+.5);vec3 c=diffuseColor.rgb;vec4 n=texture2D(uN,vL.xy*.21+vL.z*.13),w=texture2D(uN,vec2(vL.x+vL.z,vL.y)*.9);
if(m==0){c*=.66+.5*n.r+.22*w.g;c*=.86+.22*sin(vL.y*2.2+n.b*9.)*n.g;gR=.95;}
else if(m==1){c*=.8+.45*n.g;gR=.34+.25*n.r;gM=.82;}
else if(m==2){float a=smoothstep(.47,.53,n.r),b=smoothstep(.56,.60,texture2D(uN,vL.yz*.23+vL.x*.17+.4).r);c=mix(c,vec3(.115,.085,.05),a*.8);c=mix(c,vec3(.035,.04,.028),b*.85);c*=.8+.35*w.g;gR=.95;}
else if(m==3){vec2 q=vec2(atan(vL.x,vL.z)*5.,vL.y*6.);c*=.55+.75*abs(sin(q.x+floor(q.y)*1.57)*sin(q.y*3.14));gR=.5;gM=.6;}
else if(m==4){c*=.80+.34*n.r;gR=.68;}
else{c*=.78+.34*n.r+.12*w.r;c=mix(c,vec3(.17,.14,.10),smoothstep(1.9,.2,vL.y)*.42);gR=.62;gM=.12;}
c*=mix(.72,1.12,smoothstep(-.2,4.6,vL.y));diffuseColor.rgb=c;}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')};
/* gölgeler de askerle birlikte hareket etsin */
const uDepM=new T.ShaderMaterial({uniforms:{uT},vertexShader:'attribute vec4 aPart,aInst,aMan;uniform float uT;'+RIG+'void main(){vec3 p=position,n=vec3(0.,1.,0.);rig(p,n);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
const CAP=420,kinds={};
const inst=(geo,mat,cap=CAP)=>{const m=new T.InstancedMesh(geo,mat,cap),a=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(T.DynamicDrawUsage);m.instanceMatrix.setUsage(T.DynamicDrawUsage);geo.setAttribute('aInst',a);m.userData.a=a;m.count=0;m.customDepthMaterial=uDepM;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
/* ayrıntı: 0 yakın, 1 orta, 2 sade. Ekranın ortasına en yakın birlikler ayrıntılı çizilir, kalabalıkta gerisi sade kalır (lodR: uzaklık karesi sınırları) */
let lodR=[0,0],lodN=0;
const lodAt=(a,b)=>{const d=(a-base[0]-pan[0])**2+(b-base[1]-pan[1])**2;return d<lodR[0]?0:d<lodR[1]?1:2};
function lods(S){if(lodN++%12)return;if(zoom<2.3||q>2){lodR=[0,0];return}const L=[];for(const u of S.u)if(seenAt(u.x,u.y))L.push((u.x-base[0]-pan[0])**2+(u.y-base[1]-pan[1])**2);L.sort((a,b)=>a-b);
 const n=L.length,a=zoom<3.3||q>1?0:n<=(q?25:70)?n:q?10:24,b=q>1?24:q?45:70,at=k=>k>=n?1e12:k?L[k]:0;lodR=[a&&at(a),at(Math.max(a,b))]}
/* birlikleri denizden geçiren gemiler, çağa göre: kürekli kadırga, yelkenli, kalyon, buharlı, çıkarma gemisi. Ortası boştur, yükü (asker, tank, araba) güvertede görünür */
const DECK=1.5;
function ship(g){const p=Pen(),wd=[C('#8a5c33'),C('#76492a'),C('#5f3a20'),C('#3c4146'),C('#76818a')][g],in_=g<3?shade(wd,1.35):shade(wd,1.2),dk=shade(wd,.62),sail=C('#f1ead8'),tan=C('#5a4630'),m=g<3?4:4;p.at(0,0,0,1).kind(0);p.part(0).team(0);
 /* yüzü verilen yöne bakan dörtgen */
 const Q4=(a,b,c,d,o,cl)=>{const e=b.map((v,i)=>v-a[i]),f=c.map((v,i)=>v-a[i]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];n[0]*o[0]+n[1]*o[1]+n[2]*o[2]>=0?p.quad(a,b,c,d,cl,m):p.quad(a,d,c,b,cl,m)};
 /* kesitler: z, alt yarı en, üst yarı en, küpeşte yüksekliği */
 const H=[[[-9,.4,1.1,4.6],[-7,1.5,2.5,3.1],[-3,2.2,3.1,2.5],[3,2.2,3.1,2.5],[6.6,1.3,2.1,2.9],[9.6,.1,.15,4.9]],[[-8.6,1.5,2.5,4.4],[-5,2.1,3.2,3.2],[0,2.4,3.5,2.8],[4,2.1,3.2,3],[7,1.1,2,3.7],[9.4,.1,.2,4.8]],[[-8.8,1.9,2.6,5.6],[-5.4,2.3,3.3,4.2],[-5,2.3,3.3,3.2],[3,2.4,3.5,3.1],[6.8,1.3,2.3,3.9],[9.6,.1,.3,4.7]],[[-9,1.7,2.4,3.2],[-5,2.5,3.1,2.9],[3,2.6,3.2,2.9],[7,1.3,2,3.5],[10,.1,.15,4.3]],[[-9,2.9,3.4,3],[-4,3,3.5,2.9],[5,3,3.5,2.9],[8.6,2.5,3.2,3.1]]][g];
 for(let i=1;i<H.length;i++){const A=H[i-1],B=H[i];for(const s of[-1,1]){const lo=([z,w])=>[s*w,-1.3,z],md=([z,w,W,y])=>[s*mix(w,W,.55),.75,z],hi=([z,w,W,y])=>[s*W,y,z],hi2=([z,w,W,y])=>[s*Math.max(0,W-.35),y,z],dd=([z,w,W])=>[s*Math.max(0,W-.35),DECK,z];
   Q4(lo(A),lo(B),md(B),md(A),[s,0,0],g==3?C('#7c2a20'):g==4?shade(wd,.5):dk);Q4(md(A),md(B),hi(B),hi(A),[s,0,0],wd);p.team(g<3?1:0);Q4(hi(A),hi(B),hi2(B),hi2(A),[0,1,0],g<3?C('#ffffff'):shade(wd,1.3));p.team(0);Q4(hi2(A),hi2(B),dd(B),dd(A),[-s,0,0],in_);Q4(dd(A),dd(B),[0,DECK,B[0]],[0,DECK,A[0]],[0,1,0],shade(in_,.9))}}
 for(const[E,d]of[[H[0],-1],...(g==4?[[H[H.length-1],1]]:[])]){const[z,w,W,y]=E;Q4([-w,-1.3,z],[w,-1.3,z],[W,y,z],[-W,y,z],[0,0,d],wd);Q4([-W,y,z],[W,y,z],[W,DECK,z],[-W,DECK,z],[0,0,-d],in_)}
 const both=(q,cl)=>{p.quad(...q,cl,0);p.quad(...q.slice().reverse(),cl,0)},tri2=(a,b,c,cl)=>{p.tri(a,b,c,cl,0);p.tri(a,c,b,cl,0)},flag=(x,y,z)=>{p.team(1);both([[x,y,z],[x,y+1.6,z],[x,y+1.3,z-3],[x,y+.1,z-3]],C('#ffffff'));p.team(0)};
 /* rüzgârla şişmiş dört köşe yelken, ortası ülke renginde */
 const sq=(z,y,w,h,k=1)=>{const n=4,zz=v=>z+1.5*Math.sin(v*Math.PI)*k+.3,N=[0,.3,.7,1];for(let i=0;i<n;i++)for(let j=0;j<3;j++){const a=i/n,b=(i+1)/n,X=(u,v)=>(N[u]-.5)*w*(1-.14*v);p.team(j==1?1:0);both([[X(j,a),y+a*h,zz(a)],[X(j+1,a),y+a*h,zz(a)],[X(j+1,b),y+b*h,zz(b)],[X(j,b),y+b*h,zz(b)]],j==1?C('#ffffff'):sail)}p.team(0).tube([-w*.5,y+h,z],[w*.5,y+h,z],.15,.15,tan,4,4)};
 const mast=(z,h)=>p.tube([0,DECK,z],[0,h,z],.27,.14,tan,5,4);
 if(g==0){mast(-5.2,13);sq(-5.2,6.4,8,5.6);p.ball(0,5,9.7,.5,.9,.6,C('#b88a3a'),6,4,-1,1);for(let i=0;i<5;i++)for(const s of[-1,1]){const z=-4.4+i*2.1;p.part(4,2.3,z).tube([s*2.6,2.5,z],[s*6.6,.2,z],.13,.11,shade(wd,1.5),4,4).box(s*6.7,-.1,z,1.3,.12,.5,shade(wd,1.5),4);p.part(0)}}
 if(g==1){mast(-5,14);p.tube([0,7,2.4],[0,15,-8.6],.17,.1,tan,4,4);for(const[a,b]of[[0,.5],[.5,1]]){const at=t=>[0,mix(7,15,t),mix(2.4,-8.6,t)],c=[1.1,6.4,-7.8];p.team(a?1:0);tri2(at(a),at(b),c,a?C('#ffffff'):sail)}p.team(0).box(0,3.2,-7.2,4.8,.35,2.8,in_,4);flag(0,13.6,-5)}
 if(g==2){mast(-5.4,15.5);mast(5.6,13.5);sq(-5.4,6.2,7.6,4.4);sq(-5.4,11,5.6,3,.7);sq(5.6,6,6.4,3.8);sq(5.6,10.2,4.6,2.4,.7);p.tube([0,4.4,8.8],[0,6.6,13],.2,.1,tan,4,4).box(0,4.3,-7.2,5,.35,3.2,in_,4).box(0,3.1,-8.95,3.8,1.2,.12,C('#c79a3c'),1);flag(0,15,-5.4);for(const s of[-1,1])for(let i=0;i<4;i++){const z=-3.4+i*2;p.box(s*3.02,1.25,z,.5,.8,.8,C('#1b1512'),4).tube([s*3,1.6,z],[s*3.9,1.65,z],.2,.17,black,5,1)}}
 if(g==3){p.box(0,DECK,-6.2,3.8,3,3.4,C('#d8d2c2'),4).box(0,4.5,-6.2,4.4,.25,4,C('#8b6a42'),4).box(0,3.2,-4.47,3,.8,.06,C('#1d2a33'),4).tube([0,4.6,-6.9],[0,9.6,-7.3],.85,.78,C('#2b2b2c'),9,4);p.team(1).tube([0,7.2,-7.1],[0,8.5,-7.2],.9,.88,C('#ffffff'),9,4,0).team(0);mast(7.4,10);flag(0,8.3,7.4)}
 if(g==4){p.box(-1.1,DECK,-7,3.2,3.5,2.8,shade(wd,1.05),4).box(-1.1,4,-5.57,2.7,.7,.06,C('#15222b'),4).box(-1.1,5,-7,3.6,.25,3.2,shade(wd,.8),4).tube([-1.1,5.2,-7.6],[-1.1,9.4,-7.6],.16,.1,dk,4,4).box(-1.1,8,-7.6,2.2,.35,.3,shade(wd,1.3),4).tube([2,DECK,-7],[2,3.8,-7],.5,.4,dk,6,4).tube([2,3.9,-7],[2,4.3,-4.6],.13,.1,black,4,1);Q4([-3.1,1.2,8.7],[3.1,1.2,8.7],[3.1,4.5,9.5],[-3.1,4.5,9.5],[0,0,1],shade(wd,.85));Q4([-3.1,1.2,8.6],[3.1,1.2,8.6],[3.1,4.5,9.4],[-3.1,4.5,9.4],[0,0,-1],dk);p.team(1);for(const s of[-1,1])p.box(s*3.42,1.5,-1,.16,.9,3.4,C('#ffffff'),4);p.team(0);flag(-1.1,7.8,-7.8)}
 return p.geo(1)}
const kind=(t,g,l)=>kinds[t+'_'+g+l]||(kinds[t+'_'+g+l]=inst(t=='b'?ship(g):soldier(t,g,l),uMat));
/* su derinse ve üstünde köprü yoksa gemi gerekir. Dar hendeklerde yaya geçilir */
const afloat=(a,b)=>hAt(a,b)<-1.6&&gY(a,b)<0;
/* gemiyi ve üstündeki yükü çizer. k: biniş (0 kıyıda, 1 denizde) */
function sail(m,g,o,x,y,z,r,s,a,k,id,still){const t=still?0:uT.value,dy=Math.sin(t*1.5+id*1.9)*.22*k,ro=(Math.sin(t*1.1+id*2.3)*.055+Math.sin(t*2.1+id)*.02)*k,S=s*.8;putI(kind('b',g,0),x,dy-.1-(1-k)*2.2,z,r,S*mix(.55,1,k),[a[0],a[1],0,o],ro,AZ);putI(m,x,mix(y,dy+DECK*S,k),z,r,s*mix(1,.6,k),[a[0],a[1]*(1-k),a[2],a[3]],ro,AZ)}
const wake=(x,z,r,g,s,gdt)=>{const dx=Math.sin(r),dz=Math.cos(r);if(Math.random()<gdt*7*few)puff(x-dx*8*s+Rn()*3,.5,z-dz*8*s+Rn()*3,{l:1.8,a:.3,s0:1.6*s,s1:6*s,c:[.3,.38,.4],k:2});if(Math.random()<gdt*5*few){const e=Math.random()<.5?-1:1;puff(x+dx*6*s+dz*2.2*e*s,.7,z+dz*6*s-dx*2.2*e*s,{vx:dz*e*5,vz:-dx*e*5,vy:1,l:.7,a:.5,s0:.8,s1:3*s,c:[.4,.47,.49],k:2})}if(g==3&&Math.random()<gdt*3*few)smokeAt(x-dx*6.2*s,8.6*s,z-dz*6.2*s,.16,.42)};
const carG=[(()=>{const p=Pen();p.at(0,0);p.part(0).ball(0,4,7,1.4,1.5,3,hide,8,5).tube([0,4.6,9.2],[0,7,10.8],.9,.5,hide,6).tube([0,7.2,10.4],[0,6.2,12.3],.6,.36,hide,6);for(const[a,b,k]of[[-.8,9,1],[.8,9,2],[-.8,5,2],[.8,5,1]])p.part(k,3.5,b).tube([a,3.6,b],[a,.1,b],.48,.28,shade(hide,.8),5);
 p.part(0).box(0,2,-2,4,1.2,8,wood).tube([-1.2,2.6,2],[-1.2,3.6,7],.12,.1,wood,4).tube([1.2,2.6,2],[1.2,3.6,7],.12,.1,wood,4);for(const s of[-2.2,2.2])for(const z of[-4.4,.6])p.part(4,1.5,z).tube([s-.2,1.5,z],[s+.2,1.5,z],1.5,1.5,wood,10);
 p.part(0);for(let i=0;i<8;i++){const a=i/8*Math.PI,b=(i+1)/8*Math.PI,q=(v,z)=>[Math.cos(v)*2.1,3.1+Math.sin(v)*3,z];p.team(i==3||i==4?1:0).quad(q(a,1.8),q(a,-6),q(b,-6),q(b,1.8),i==3||i==4?C('#ffffff'):C('#b9ad90')).tri(q(a,1.8),q(b,1.8),[0,3.1,1.8],C('#8b7f66')).tri(q(b,-6),q(a,-6),[0,3.1,-6],C('#8b7f66'))}return p.geo(1)})(),
 (()=>{const p=Pen();p.at(0,0);for(const s of[-1,1])for(const z of[-4,-1.6,4])p.part(4,1.3,z).tube([s*1.7,1.3,z],[s*2.4,1.3,z],1.3,1.3,black,10);p.part(0).box(0,1.3,.4,3.6,.8,12.4,black).box(0,2,4.8,4,3.4,3,C('#8d8f86')).box(0,3.7,6.35,3.4,1.3,.1,black).team(1).box(0,2,-2.2,4.4,4.6,8.6,C('#e8e2d2')).team(0);return p.geo(1)})()];
const cars=carG.map(g=>inst(g,uMat,60));
/* yerdeki takım işareti: içi hafif dolu halka, bütün birlikler tek çizimde */
const marks=(()=>{const m=new T.InstancedMesh(new T.PlaneGeometry(18,18).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30,uniforms:{uZ},
 vertexShader:'varying vec2 u;varying vec3 c;void main(){u=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 u;varying vec3 c;uniform float uZ;void main(){float r=length(u),w=fwidth(r)*1.2,z=smoothstep(.45,.72,uZ);float ring=smoothstep(mix(.82,.70,z)-w,mix(.83,.72,z),r)*smoothstep(.90+w,.88,r),fill=smoothstep(.88,.80,r)*mix(.07,.34,z);gl_FragColor=vec4(c*(.55+.9*ring),max(ring*mix(.55,.92,z),fill));\n#include <colorspace_fragment>\n}'}),900);m.setColorAt(0,new T.Color(1,1,1));m.count=0;m.frustumCulled=false;m.renderOrder=2;scene.add(m);return m})();
const selRing=new T.Mesh(new T.RingGeometry(34.4,35.8,72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffe9a0',transparent:true,opacity:.9,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30}));selRing.renderOrder=2;selRing.visible=false;scene.add(selRing);

/* ---------- patlama ışığı: en parlak dört parıltı bütün malzemeleri aydınlatır ---------- */
const uFl={value:[0,1,2,3].map(()=>new T.Vector4())},uFc={value:[0,1,2,3].map(()=>new T.Vector3())};let flashes=[];
const flash=(x,y,z,r,c,l=.2)=>{if(flashes.length>30)flashes.shift();flashes.push({x,y,z,r,c,l,t:0})};
[terMat,bMat,nMat,uMat].forEach((m,i)=>{const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.uniforms.uFl=uFl;s.uniforms.uFc=uFc;
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uFl[4];uniform vec3 uFc[4];').replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
for(int i=0;i<4;i++){vec4 l=uFl[i];if(l.w<=0.)continue;vec3 d=l.xyz+vViewPosition;float q=length(d)+.01,a=max(0.,1.-q/l.w);totalEmissiveRadiance+=diffuseColor.rgb*uFc[i]*a*a*.42*(.3+.7*max(0.,dot(normal,d/q)));}`)};m.customProgramCacheKey=()=>'cag'+i});
const flashV=new T.Vector3();
function lights(gdt){flashes=flashes.filter(f=>(f.t+=gdt)<f.l);const w=f=>(1-f.t/f.l)*f.c[0]*f.r,L=q>2?[]:flashes.slice().sort((a,b)=>w(b)-w(a));for(let i=0;i<4;i++){const f=L[i];if(!f){uFl.value[i].w=0;continue}const k=Math.pow(1-f.t/f.l,1.5);flashV.set(f.x,f.y,f.z).applyMatrix4(cam.matrixWorldInverse);uFl.value[i].set(flashV.x,flashV.y,flashV.z,f.r);uFc.value[i].set(f.c[0]*k,f.c[1]*k,f.c[2]*k)}}

/* ---------- parçacıklar: duman, toz, ateş, ok ---------- */
/* duman dokusu: dört ayrı kabarık küme. rg yüzey yönü, b yükseklik, a yoğunluk */
const puffTex=(()=>{const n=144,N=n*2,d=new Uint8Array(N*N*4),h=new Float32Array(n*n);
 for(let c=0;c<4;c++){const B=[[.5,.5,.24,.16]];for(let i=0;i<44;i++){const a=hash(i,c,61)*TAU,r=Math.sqrt(hash(i,c,62))*.29,s=mix(.16,.065,r/.29)*(.75+.5*hash(i,c,63));B.push([.5+Math.cos(a)*r,.5+Math.sin(a)*r,s,.2*(1-r*r/.0841)])}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n+(fbm(i/22,j/22,3,0,70+c)-.5)*.10,v=j/n+(fbm(i/22,j/22,3,0,80+c)-.5)*.10;let z=0;for(const b of B){const x=u-b[0],y=v-b[1],e=1-(x*x+y*y)/(b[2]*b[2]);if(e>0)z=Math.max(z,Math.sqrt(e)*b[2]+b[3]*Math.min(1,e*3))}h[j*n+i]=z+(fbm(i/9,j/9,3,0,90)-.5)*.03*Math.min(1,z*8)}
  const X=c%2*n,Y=(c>>1)*n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const g=(a,b)=>h[cl(b,0,n-1)*n+cl(a,0,n-1)],k=((j+Y)*N+i+X)*4,z=h[j*n+i],nx=(g(i-1,j)-g(i+1,j))*n*.5,ny=(g(i,j-1)-g(i,j+1))*n*.5,l=Math.hypot(nx,ny,1);
   d[k]=127.5+127*nx/l;d[k+1]=127.5+127*ny/l;d[k+2]=255*cl(z/.38);d[k+3]=255*cl(z*3.4)*ss(.5,.42,Math.max(Math.abs(i/n-.5),Math.abs(j/n-.5)))}}
 const t=new T.DataTexture(d,N,N,T.RGBAFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
const PN=2200,ps=[],pg=new T.BufferGeometry(),pP=new Float32Array(PN*3),pC=new Float32Array(PN*4),pS=new Float32Array(PN*4);
pg.setAttribute('position',new T.BufferAttribute(pP,3));pg.setAttribute('aC',new T.BufferAttribute(pC,4));pg.setAttribute('aS',new T.BufferAttribute(pS,4));for(const k in pg.attributes)pg.attributes[k].setUsage(T.DynamicDrawUsage);
const uPx={value:1},uSv={value:new T.Vector3(-.5,.7,.5)},premul={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};
const pts=new T.Points(pg,new T.ShaderMaterial({...premul,uniforms:{uPx,uN,uP:{value:puffTex},uSv,uDay},
 /* aS: boy, tür (0 duman, 2 parıltı, 3 alevli duman), ömür 0..1, tohum */
 vertexShader:'attribute vec4 aC,aS;varying vec4 c;varying vec4 s;uniform float uPx;void main(){c=aC;s=aS;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(700.,aS.x*uPx/-m.z*(aS.y>1.5&&aS.y<2.5?1.:1.22));}',
 fragmentShader:`varying vec4 c;varying vec4 s;uniform sampler2D uN,uP;uniform vec3 uSv,uDay;void main(){vec2 q=gl_PointCoord-.5;vec3 k;float a,g=0.;
if(s.y>1.5&&s.y<2.5){float r=length(q)*2.;if(r>1.)discard;a=(pow(1.-r,3.)*.55+pow(1.-r,8.)*.9)*c.a;k=c.rgb;g=1.;}
else{float an=s.w*6.283+(s.w-.5)*s.z*1.6,co=cos(an),si=sin(an);vec2 w=vec2(q.x*co-q.y*si,q.x*si+q.y*co);if(max(abs(w.x),abs(w.y))>.49)discard;
vec4 t=texture2D(uP,(w+.5+vec2(floor(fract(s.w*7.)*2.),floor(fract(s.w*13.)*2.)))*.5);float d=texture2D(uN,w*.55+s.w*3.).g,e=s.z*.62;a=smoothstep(e,e+.62,mix(t.a*(.28+.85*t.b+.75*(d-.5)),1.05-length(q)*2.25+(texture2D(uN,w*.23+s.w*5.).r-.5)*1.3,s.y>2.5?.3:.6))*smoothstep(.49,.36,length(q))*c.a;if(a<.004)discard;
vec2 m=t.rg*2.-1.;m=vec2(m.x*co+m.y*si,m.x*si-m.y*co);vec3 n=normalize(vec3(m*.62-vec2(-q.x,q.y)*1.3,.9));float li=.50+.72*max(0.,dot(n,uSv))+.20*n.y+.14*t.b+.35*(d-.5);
k=c.rgb*li*mix(vec3(1.),uDay,.6);
if(s.y>2.5){float h=clamp(1.2-s.z*1.75,0.,1.2),T=h*1.55-(1.-(t.b*.55+d*.45))*1.15;k=k*(1.-.6*h)+vec3(2.9,.62,.045)*smoothstep(0.,.6,T)+vec3(3.0,1.9,.50)*smoothstep(.5,1.25,T);}}
gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-g*.9));}`}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
let few=1;/* kalabalık savaşta ve uzaktan bakınca efekt parçaları azalır */
const Qn=()=>[1,.75,.5,.35][q],Rn=()=>Math.random()-.5,many=n=>{n*=Qn()*few;return Math.floor(n)+(Math.random()<n%1?1:0)};
const puff=(x,y,z,o)=>{if(ps.length>=PN)ps.shift();ps.push(Object.assign({x,y,z,vx:0,vy:0,vz:0,t:0,l:1,a:.6,s0:2,s1:6,c:[.5,.5,.5],k:0,r:Math.random()},o))};
const smokeAt=(x,y,z,d=.35,s=1)=>puff(x,y,z,{vx:1.6+Math.random(),vy:4+Math.random()*2,vz:-.6,l:3+Math.random()*1.5,a:.6,s0:2.6*s,s1:11*s,c:[d,d*.97,d*.94]});
const dust=(x,z,n=1,s=1)=>{for(let i=0;i<n;i++)puff(x+Rn()*6*s,gY(x,z)+.8,z+Rn()*6*s,{vx:Rn()*4*s,vy:1.5+Math.random()*2,vz:Rn()*4*s,l:1+Math.random()*.8,a:.34,s0:2*s,s1:7*s,c:[.46,.38,.27]})};
const flame=(x,y,z,s=1)=>puff(x,y,z,{vx:Rn()*2,vy:6+Math.random()*4,vz:Rn()*2,l:.55+Math.random()*.45,a:.95,s0:4.2*s,s1:5.2*s,c:[.09,.08,.075],k:3});

/* çizgiler: iz mermisi, kıvılcım, savrulan toprak, namlu alevi. Hepsi tek çizim */
const SN=1500,sg=new T.BufferGeometry(),sA=new Float32Array(SN*3),sB=new Float32Array(SN*3),sC=new Float32Array(SN*4),sW=new Float32Array(SN*2);let sn=0;
sg.setAttribute('position',new T.Float32BufferAttribute([0,-1,0, 1,-1,0, 1,1,0, 0,-1,0, 1,1,0, 0,1,0],3));for(const[k,a,n]of[['iA',sA,3],['iB',sB,3],['iC',sC,4],['iW',sW,2]]){const b=new T.InstancedBufferAttribute(a,n);b.setUsage(T.DynamicDrawUsage);sg.setAttribute(k,b)}
const uRes={value:new T.Vector2(1,1)},streaks=new T.InstancedMesh(sg,new T.ShaderMaterial({...premul,side:T.DoubleSide,uniforms:{uRes,uN},
 vertexShader:`attribute vec3 iA,iB;attribute vec4 iC;attribute vec2 iW;varying vec4 c;varying vec3 u;uniform vec2 uRes;void main(){vec4 a=projectionMatrix*viewMatrix*vec4(iA,1.),b=projectionMatrix*viewMatrix*vec4(iB,1.);vec2 d=(b.xy/b.w-a.xy/a.w)*uRes;d=length(d)<.01?vec2(1.,0.):normalize(d);
vec4 p=mix(a,b,position.x);float w=max(iW.x*projectionMatrix[1][1]*uRes.y*.5/p.w,.9);p.xy+=vec2(-d.y,d.x)*position.y*w*2./uRes*p.w;gl_Position=p;c=iC;u=vec3(position.xy,iW.y);}`,
 fragmentShader:`varying vec4 c;varying vec3 u;uniform sampler2D uN;void main(){float v=u.y*u.y,a,g=0.;if(u.z<.5)a=(1.-v)*(1.-v)*u.x*u.x;else if(u.z<1.5){a=(1.-v)*smoothstep(0.,.5,u.x);g=1.;}else if(u.z>2.9){a=(1.-v)*(1.-v)*mix(u.z-3.,c.a,u.x);g=1.;}
else{float w=smoothstep(0.,.22,u.x)*pow(1.-u.x,.7)*1.35+.02,n=texture2D(uN,vec2(u.x*.12+c.a*3.7,u.y*.05+c.a)).g;a=smoothstep(1.,.15,abs(u.y)/w+(n-.5)*.9)*(1.-u.x*.6)*c.a;}
if(u.z<1.5)a*=c.a;gl_FragColor=vec4(c.rgb,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*g);}`}),SN);streaks.count=0;streaks.frustumCulled=false;streaks.renderOrder=6;scene.add(streaks);
const streak=(a,b,c,x,y,z,r,g,bl,al,w,k=0)=>{if(sn>=SN)return;const i=sn++;sA[i*3]=a;sA[i*3+1]=b;sA[i*3+2]=c;sB[i*3]=x;sB[i*3+1]=y;sB[i*3+2]=z;sC[i*4]=r;sC[i*4+1]=g;sC[i*4+2]=bl;sC[i*4+3]=al;sW[i*2]=w;sW[i*2+1]=k};
/* savrulan parçalar. k: 0 kıvılcım, 1 toprak; tongue: kısa ömürlü namlu alevi */
let bits=[],tongues=[],chunks=[],fires=[];
const spray=(x,y,z,n,v,k,s=1)=>{for(let i=many(n);i>0&&bits.length<420;i--){const a=Math.random()*TAU,e=.35+Math.random()*1.05,w=v*(.35+Math.random()*.8);bits.push({x,y,z,vx:Math.cos(a)*Math.cos(e)*w,vy:Math.sin(e)*w,vz:Math.sin(a)*Math.cos(e)*w,t:0,l:k?.9+Math.random()*.7:.35+Math.random()*.6,k,s:s*(.6+Math.random()*.7)})}};
const tongue=(x,y,z,dx,dy,dz,L,w)=>{if(tongues.length<120)tongues.push({x,y,z,dx,dy,dz,L,w,t:0,l:.07+Math.random()*.03,r:Math.random()})};
const chunkM=new T.InstancedMesh(Pen().ball(0,0,0,.8,.55,.65,[1,1,1],6,4,-1,0,.9).geo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),150);chunkM.setColorAt(0,new T.Color(1,1,1));chunkM.count=0;chunkM.frustumCulled=false;chunkM.castShadow=chunkM.receiveShadow=true;scene.add(chunkM);
const toss=(x,y,z,n,v,c,s=1)=>{for(let i=many(n);i>0;i--){if(chunks.length>=150)chunks.shift();const a=Math.random()*TAU,w=v*(.3+Math.random()*.8);chunks.push({x,y,z,vx:Math.cos(a)*w*.6,vy:w*(.7+Math.random()*.6),vz:Math.sin(a)*w*.6,a,r:Math.random()*6,w:4+Math.random()*12,t:0,l:5+Math.random()*5,s:s*(.35+Math.random()*.75),c})}};

/* yerde kalan izler: 0 patlama çukuru, 1 tekerlek ve palet izi, 2 ezilmiş toprak */
const DN=260,dA=new T.InstancedBufferAttribute(new Float32Array(DN*4),4),marksG=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);dA.setUsage(T.DynamicDrawUsage);marksG.setAttribute('iD',dA);let decal=[];
const decM=new T.InstancedMesh(marksG,new T.ShaderMaterial({...premul,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-20,uniforms:{uN,uDay,uSun},
 vertexShader:'attribute vec4 iD;varying vec4 d;varying vec2 u;varying vec2 l;uniform vec3 uSun;void main(){d=iD;u=position.xz;mat3 m=mat3(instanceMatrix);l=vec2(dot(m[0],uSun)/length(m[0]),dot(m[2],uSun)/length(m[2]));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec4 d;varying vec2 u;varying vec2 l;uniform sampler2D uN;uniform vec3 uDay;void main(){float r=length(u),a;vec3 c;vec4 n=texture2D(uN,u*.16+d.z*5.3),m=texture2D(uN,u*.45+d.z*2.1);
if(d.x<.5){vec2 v=u/max(r,.001);float ray=texture2D(uN,v*.21+d.z*3.).g,e=r+(n.r-.5)*.5+(ray-.5)*.75*r;float soot=smoothstep(1.,.30,e),hole=smoothstep(.40,.26,r+(m.g-.5)*.16),rim=smoothstep(.24,.38,r+(m.g-.5)*.16)*smoothstep(.62,.42,r+(n.b-.5)*.25);float s=dot(v,l);
c=mix(vec3(.034,.029,.024),vec3(.155,.110,.070)*(.6+.8*m.r)*(1.+.75*s),rim);c=mix(c,vec3(.050,.038,.028)*(1.-.75*s)*(.6+.8*m.g),hole);a=max(soot*.84,max(rim*.9,hole*.95))*smoothstep(1.,.86,r);}
else if(d.x<1.5){float t=smoothstep(.22,.12,abs(abs(u.x)-.72)+(m.g-.5)*.10);c=vec3(.10,.072,.045)*(.7+.5*step(.5,fract(u.y*4.+.2*m.r)));a=t*.55*smoothstep(1.,.75,abs(u.y));}
else{a=smoothstep(1.,.2,r+(n.r-.5)*1.1)*.5;c=vec3(.16,.115,.07)*(.6+.8*m.r);}
a*=d.y;gl_FragColor=vec4(c*1.45*uDay,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`}),DN);decM.count=0;decM.frustumCulled=false;decM.renderOrder=1.5;scene.add(decM);
const dN=new T.Vector3(),dQ=new T.Quaternion(),dM=new T.Matrix4(),dS=new T.Vector3(),dP=new T.Vector3(),dU=new T.Vector3(0,1,0);
const stain=(x,z,k,s,l,r=Math.random()*TAU,sz=s)=>{const y=hAt(x,z);if(y<1.2)return;for(const d of decks)if(gY(x,z)>y+1)return;const same=decal.filter(d=>d.k==k);if(same.length>=(k==1?120:k?50:90))decal.splice(decal.indexOf(same[0]),1);const e=Math.max(2.5,s*.6);dN.set(hAt(x-e,z)-hAt(x+e,z),2*e,hAt(x,z-e)-hAt(x,z+e)).normalize();
 dQ.setFromUnitVectors(dU,dN).multiply(new T.Quaternion().setFromAxisAngle(dU,r));decal.push({k,t:0,l,r:Math.random(),m:new T.Matrix4().compose(dP.set(x,y+.28,z),dQ,dS.set(s,1,sz)).elements.slice()})};
const DUST=[.40,.32,.22],DUSTc=()=>uPal.value>1.5?[.78,.82,.88]:uPal.value>.5?[.66,.52,.34]:DUST;
/* patlama: ışık, ateş topu, kara duman, halka toz, kıvılcım, toprak ve çukur. e.gr: yerde mi, e.met: metal parça */
const explode=(x,y,z,s=1,e={})=>{const gr=e.gr??(y-gY(x,z)<9),D=DUSTc();flash(x,y+5*s,z,46+34*s,[9*s+3,4.6*s+1.4,1.4*s],.32+.12*s);
 puff(x,y+2*s,z,{l:.10+.03*s,a:1,s0:22*s,s1:34*s,c:[8,5,2.4],k:2});puff(x,y+2*s,z,{l:.4,a:.5,s0:20*s,s1:28*s,c:[3,1.05,.22],k:2});
 if(gr&&hAt(x,z)<.2){for(let i=many(12);i>0;i--)puff(x+Rn()*4*s,1,z+Rn()*4*s,{vx:Rn()*9*s,vy:14*s+Math.random()*16*s,vz:Rn()*9*s,l:.9+Math.random()*.5,a:.7,s0:3*s,s1:9*s,c:[.86,.92,.95]});return}
 for(let i=many(6+4*s);i>0;i--)puff(x+Rn()*5*s,y+Math.random()*3*s,z+Rn()*5*s,{vx:Rn()*24*s,vy:4+Math.random()*17*s,vz:Rn()*24*s,l:.75+Math.random()*.65,a:1,s0:7*s,s1:16*s,c:[.085,.075,.068],k:3});
 for(let i=many(4+3*s);i>0;i--)puff(x+Rn()*5*s,y+3*s,z+Rn()*5*s,{vx:Rn()*7*s+1.5,vy:6+Math.random()*9*s,vz:Rn()*7*s,l:2.2+Math.random()*2.2,a:.66,s0:7*s,s1:22*s,c:i%3?[.105,.098,.092]:[.20,.18,.16]});
 if(gr){for(let i=0,n=many(7+3*s);i<n;i++){const a=(i+Math.random()*.6)/n*TAU,v=(20+Math.random()*12)*Math.sqrt(s);puff(x+Math.cos(a)*3*s,y+1,z+Math.sin(a)*3*s,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:1.5,l:1.1+Math.random()*.7,a:.42,s0:3.4*s,s1:12*s,c:D})}
  for(let i=many(3*s);i>0;i--)puff(x+Rn()*3*s,y+1,z+Rn()*3*s,{vx:Rn()*7*s,vy:17*s+Math.random()*13*s,vz:Rn()*7*s,l:.8+Math.random()*.5,a:.75,s0:2.5*s,s1:8*s,c:D.map(v=>v*.55)});
  spray(x,y+1,z,11*s,34*Math.sqrt(s),1,.55*s);toss(x,y+1,z,4*s,24*Math.sqrt(s),e.met?[.05,.05,.05]:D.map(v=>v*.5),e.met?1.1*s:s*.8);if(!e.noHole)stain(x,z,0,8.2*s,75)}
 spray(x,y+2,z,9*s,42*Math.sqrt(s),0,.17)};
const thud=(x,z,s=1)=>{const y=gY(x,z),D=DUSTc();if(hAt(x,z)<.2)return explode(x,1,z,s*.6);for(let i=many(9);i>0;i--)puff(x+Rn()*4*s,y+1,z+Rn()*4*s,{vx:Rn()*22*s,vy:3+Math.random()*10*s,vz:Rn()*22*s,l:1.2+Math.random()*.9,a:.55,s0:3.4*s,s1:12*s,c:i%2?D:D.map(v=>v*.65)});spray(x,y+1,z,10*s,26,1,.5);toss(x,y+1,z,5*s,18,[.34,.31,.27],.8*s);stain(x,z,2,6*s,40)};
const boom=(x,y,z,s=1,e)=>explode(x,y,z,s*.62,e);
/* namlu alevi: ileri uzanan dil, iki yan dil, kısa parıltı, duman. pw: kara barut dumanı */
const muzzle=(x,y,z,dx,dz,s=1,pw=0)=>{const h=Math.random()*.5+.75;tongue(x,y,z,dx,.04,dz,7.5*s*h,1.05*s);for(const e of[-1,1])tongue(x,y,z,dx*.75-dz*.62*e,.12,dz*.75+dx*.62*e,3.4*s*h,.7*s);
 puff(x+dx*2*s,y,z+dz*2*s,{l:.075,a:.8,s0:4.6*s,s1:6*s,c:[6,3.4,1.2],k:2});if(s>.5||Math.random()<.4)flash(x+dx*3*s,y+1,z+dz*3*s,16+20*s,[5*s,2.9*s,1.1*s],.11);
 for(let i=many(pw?2.5:s>.9?3:1.3);i>0;i--)puff(x+dx*2.6*s,y,z+dz*2.6*s,{vx:dx*(4+i*5)*s+Rn()*2,vy:1.2+Math.random(),vz:dz*(4+i*5)*s+Rn()*2,l:pw?2.4+Math.random()*2:.8+Math.random()*.7,a:pw?.34:.28,s0:(pw?4:2.4)*s,s1:(pw?20:9)*s,c:pw?[.62,.61,.585]:[.50,.48,.455]});if(s>1.1)dust(x+dx*4,z+dz*4,2,1.1)};
/* her karede: parçaları yürüt, çizgileri ve izleri yaz */
function battle(gdt){for(const b of bits){b.t+=gdt;b.vy-=(b.k?62:46)*gdt;const d=1-(b.k?.8:1.6)*gdt;b.vx*=d;b.vz*=d;b.x+=b.vx*gdt;b.y+=b.vy*gdt;b.z+=b.vz*gdt;const g=gY(b.x,b.z);if(b.y<g){if(b.k||b.vy>-6)b.t=b.l;b.y=g;b.vy*=-.38;b.vx*=.6;b.vz*=.6}}bits=bits.filter(b=>b.t<b.l);
 for(const b of bits){const f=1-b.t/b.l,k=b.k?.030:.034;streak(b.x-b.vx*k,b.y-b.vy*k,b.z-b.vz*k,b.x,b.y,b.z,...(b.k?[.10,.072,.045,Math.min(1,f*2.5)]:[9*f+1,4.4*f*f+.4,1.3*f*f*f,1]),b.s,b.k)}
 for(const p of tongues){p.t+=gdt||.001;const f=1-p.t/p.l,L=p.L*(1.15-.35*f);streak(p.x,p.y,p.z,p.x+p.dx*L,p.y+p.dy*L,p.z+p.dz*L,8*f+2.5,3.7*f+.8,1*f+.12,Math.max(.25,Math.min(1,.55+f*.45)),p.w*2,2)}tongues=tongues.filter(p=>p.t<p.l);
 let n=0;chunks=chunks.filter(c=>{c.t+=gdt;const g=gY(c.x,c.z)+.25*c.s;if(c.y>g||c.vy>0){c.vy-=52*gdt;c.x+=c.vx*gdt;c.y+=c.vy*gdt;c.z+=c.vz*gdt;c.r+=c.w*gdt;if(c.y<g){c.y=g;if(c.vy<-9){c.vy*=-.32;c.vx*=.5;c.vz*=.5;c.w*=.5}else c.vy=0}}if(c.t>c.l||g<.1)return false;Q.setFromAxisAngle(dN.set(Math.cos(c.a),.3,Math.sin(c.a)).normalize(),c.r);const s=c.s*Math.min(1,(c.l-c.t)*1.5);chunkM.setMatrixAt(n,M4.compose(PV.set(c.x,c.y,c.z),Q,ONE.set(s,s,s)));chunkM.setColorAt(n++,CO.setRGB(...c.c));return true});chunkM.count=n;chunkM.visible=n>0;if(n){chunkM.instanceMatrix.needsUpdate=true;chunkM.instanceColor.needsUpdate=true}
 fires=fires.filter(f=>{f.t+=gdt;if(f.t>f.l)return false;if(!gdt||!seenAt(f.x,f.z))return true;const k=1-ss(.55,1,f.t/f.l),r=()=>Rn()*4*f.s;if(Math.random()<gdt*17*k*Qn())flame(f.x+r(),f.y+1+Math.random()*2,f.z+r(),f.s*(.6+.5*k));if(Math.random()<gdt*7*(.35+.65*k)*Qn())puff(f.x+r()*.6,f.y+4,f.z+r()*.6,{vx:2.2+Math.random()*1.5,vy:7+Math.random()*4,vz:-1+Rn(),l:3+Math.random()*2.4,a:.7,s0:3.2*f.s,s1:15*f.s,c:[.055,.052,.05]});if(k>.1&&Math.random()<gdt*14)flash(f.x+r(),f.y+4,f.z+r(),32*f.s,[1.9*k,.8*k,.2*k],.16);if(Math.random()<gdt*2.2*k)spray(f.x,f.y+3,f.z,1.5,20,0,.2);return true});
 n=0;decal=decal.filter(d=>{d.t+=gdt;return d.t<d.l});for(const d of decal){decM.instanceMatrix.array.set(d.m,n*16);dA.array.set([d.k,Math.min(1,(d.l-d.t)/(d.l*.4))*(uPal.value>1.5&&d.k?.7:1),d.r,0],n*4);n++}decM.count=n;decM.visible=n>0;if(n){decM.instanceMatrix.needsUpdate=true;dA.needsUpdate=true}
 streaks.count=sn;streaks.visible=sn>0;if(sn)for(const k of['iA','iB','iC','iW'])sg.attributes[k].needsUpdate=true;sn=0;uRes.value.set(vw*R.getPixelRatio(),vh*R.getPixelRatio());uSv.value.copy(uSun.value).transformDirection(cam.matrixWorldInverse)}
const arrowM=new T.InstancedMesh(Pen().tube([0,0,-2.6],[0,0,2.2],.13,.13,C('#7b5a36'),4).tube([0,0,2.2],[0,0,3.1],.26,0,steel,4).box(0,-.35,-2.4,.08,.7,.9,white).geo(),new T.MeshStandardMaterial({vertexColors:true}),420);arrowM.count=0;arrowM.frustumCulled=false;arrowM.castShadow=true;scene.add(arrowM);
let shots=[],corpses=[],stuck=[];const seen=new WeakSet;
const shoot=(a,b,c,d,o)=>shots.push(Object.assign({a,b,c,d,y0:gY(a,b)+6,y1:gY(c,d)+5,t:0,l:Math.max(.22,Math.hypot(a-c,b-d)/170),k:0},o));

/* ---------- savunma binaları ---------- */
LO=0;const DS=C('#a89c86'),DC=C('#9b9c98'),DW=C('#6b4a2a');
/* alt: sabit gövde, üst: hedefe dönen parça (ikisi de ileri = +z) */
function defGeo(k,g,o){const p=Pen(),h=Pen(),tc=TC[o],tr=blend(C(g<3?'#8a4632':'#55585a'),tc,.7),st=g>2?DC:g==2?C('#b59f80'):DS;let hy=0;
 const flag=(x,y,z,l=9)=>{p.tube([x,y,z],[x,y+l,z],.24,.16,C('#5a4630'),5);for(const s of[1,-1])for(let i=0;i<4;i++){const a=.2+i*1.1,b=a+1.1,e=y+l-3.6,q=[[a+x,e,z],[b+x,e,z],[b+x,e+3.3,z],[a+x,e+3.3,z]];for(const n of s>0?[0,1,2,0,2,3]:[1,0,3,1,3,2])p.v(...q[n],0,0,s,(n==1||n==2?b:a)-3.5,n>1?3.3:0,tc,9)}};
 const bags=(r,n,y=0)=>{for(let i=0;i<n;i++){const a=i/n*TAU;p.ball(Math.cos(a)*r,y+.6,Math.sin(a)*r,1.5,.75,.95,shade(C('#a08c62'),.85+hash(i,3)*.3),6,4)}};
 const cren=(r,y,n,m)=>{for(let i=0;i<n;i++){const a=i/n*TAU;p.box(Math.cos(a)*r,y,Math.sin(a)*r,1.15,1.3,1.15,st,m)}};
 if(k=='tower'){
  if(g==0){for(const x of[-1,1])for(const z of[-1,1])p.tube([x*3.6,-4,z*3.6],[x*2.6,13,z*2.6],.5,.4,DW,6,10);for(const s of[-1,1]){p.tube([-3.3,2,s*3.3],[2.8,9,s*2.8],.22,.22,DW,4).tube([s*3.3,2,-3.3],[s*2.8,9,2.8],.22,.22,DW,4)}
   p.box(0,11,0,8,.7,8,DW,8);for(const s of[-1,1]){p.box(s*3.8,11.7,0,.35,2,8,DW,8).box(0,11.7,s*3.8,8,2,.35,DW,8);for(const z of[-1,1])p.tube([s*3.5,11.7,z*3.5],[s*3.5,17,z*3.5],.28,.24,DW,5)}p.hip(0,16.8,0,8,4,8,tr,4,.8);flag(0,20,0,6)}
  else if(g<3){const r=g==1?4.4:5.2;p.tube([0,-5,0],[0,2.5,0],r*1.25,r*1.12,st,12,3).tube([0,2.5,0],[0,17,0],r,r*.92,st,12,3).tube([0,17,0],[0,19.4,0],r*1.22,r*1.22,st,12,3);cren(r*1.08,19.4,9,3);for(let i=0;i<4;i++){const a=i/4*TAU+.4;p.box(Math.cos(a)*r*.93,9,Math.sin(a)*r*.93,.8,2.6,.8,black)}
   if(g==1){p.tube([0,19.4,0],[0,22,0],r*.8,r*.8,st,10,3).tube([0,22,0],[0,29,0],r*1.15,0,tr,12,4);flag(0,28,0,6)}else{for(let i=0;i<4;i++){const a=i/4*TAU;p.tube([Math.cos(a)*3,18.4,Math.sin(a)*3],[Math.cos(a)*8,18.2,Math.sin(a)*8],.7,.55,black,7)}flag(0,19,0,11)}p.box(0,0,r*1.02,2.4,4,1,C('#4d331d'),8)}
  else if(g==3){p.box(0,-4,0,11,9,11,st,3).box(0,5,0,8,8,8,st,3).box(0,13,0,10,1,10,shade(st,.8));for(const s of[-1,1])p.box(s*4.05,8.5,0,.2,1.1,5,black).box(0,8.5,s*4.05,5,1.1,.2,black);bags(4.6,12,14);flag(-3.5,14,-3.5,9);hy=14.4;h.tube([0,0,0],[0,2,0],.8,.6,steel,7).box(0,2,0,1.3,1.3,3.4,C('#4c5046')).tube([0,2.7,1.5],[0,2.9,6.6],.32,.26,black,6).tube([.8,2.7,1.2],[.8,2.9,5.6],.22,.2,black,6)}
  else{p.box(0,-4,0,10,6,10,DC,3);for(const x of[-1,1])for(const z of[-1,1])p.tube([x*3.8,2,z*3.8],[x*2,17,z*2],.42,.34,C('#8d9498'),5,11);for(let i=0;i<4;i++){const y=3+i*3.6,w=3.7-i*.42,u=3.7-(i+1)*.42;for(const s of[-1,1])p.tube([-w,y,s*w],[u,y+3.6,s*u],.18,.18,C('#8d9498'),4,11).tube([s*w,y,-w],[s*u,y+3.6,u],.18,.18,C('#8d9498'),4,11)}p.box(0,17,0,7,1,7,tc);hy=18;h.tube([0,0,0],[0,2.4,0],1.2,.9,C('#6d7468'),8);for(const s of[-1,1])for(const y of[2.4,4.2])h.box(s*2.2,y,.4,1.7,1.6,6.4,C('#5d6552')).tube([s*2.2,y+.8,3.4],[s*2.2,y+.8,4.6],.5,.08,C('#d9d5c8'),7);h.box(0,3,0,2.8,2.4,2.4,C('#4c5344')).tube([0,5.4,-1],[0,7,-1.6],1.7,.2,C('#c9cdcb'),10)}}
 else if(k=='gun'){hy=1.2;
  if(g<2){p.tube([0,-5,0],[0,.9,0],8.6,8,st,14,3);bags(7.4,0);for(const s of[-1,1]){h.box(s*2.6,.8,0,1,1.2,12,DW,8).tube([s*2.6,2,2.4],[s*2.3,8,.4],.5,.4,DW,6,10).tube([s*2.6,2,-2.4],[s*2.3,8,-.2],.4,.35,DW,6,10);for(const z of[-4.4,4.4])h.tube([s*3.1,1.3,z],[s*3.7,1.3,z],1.5,1.5,wood,10)}h.box(0,7.6,.1,5.6,.9,.9,DW,8).box(0,1.2,-4.6,5.4,.9,.9,DW).tube([0,7.8,.2],[0,4,-8.6],.42,.34,wood,6,10).ball(0,4.6,-8.8,1.5,1,1.5,leather,7,4).ball(0,5.4,-8.8,1,1,1,C('#6d665c'),7,5).box(0,8.2,3.4,2,3,2.6,C('#7c7264'),3).tube([0,7.8,.2],[0,9.4,3.4],.4,.4,wood,6);p.at(0,0);flag(-6.4,0,-5,11)}
  else if(g==2){p.tube([0,-5,0],[0,1,0],9.4,8.8,st,14,3);cren(8.2,1,16,3);h.tube([0,3.3,-3],[0,4.4,8],1.25,.85,bronze,12,11).ball(0,3.1,-3.4,1.2,1.2,1.2,bronze,8,5,-1,11).tube([0,4.3,7.4],[0,4.45,8.2],1.1,1.1,bronze,12,11);for(const s of[-1,1])h.tube([s*1.7,2.2,.5],[s*2.3,2.2,.5],2.2,2.2,wood,12).box(s*1.3,1.4,-2,.7,1.5,8,wood,8);for(let i=0;i<5;i++)p.ball(-5+i%3*1.1,1.6+(i>2?.9:0),-5,.6,.6,.6,black,6,4);flag(5.6,1,-4.6,11)}
  else if(g==3){p.box(0,-4,0,17,4.8,17,DC,3);bags(7.6,18,.8);h.box(0,.4,0,5,1.2,5,C('#5c6156')).box(0,1.4,1.4,6,4.4,.35,C('#5c6156')).tube([0,3.6,-3],[0,8.4,10.4],1.05,.7,C('#4e534a'),10).tube([0,3.4,-1],[0,6,5],.5,.5,steel,7).tube([0,8.2,9.8],[0,8.6,11],1,1,C('#3b3f38'),10);for(const s of[-1,1])h.tube([s*2.6,1.9,-.4],[s*3.4,1.9,-.4],1.9,1.9,black,12);flag(6.8,.8,-6.4,11)}
  else{p.box(0,-4,0,17,4.8,17,DC,3);for(const s of[-1,1])p.box(s*7,.8,-5,2.4,2.2,4,C('#59603f'));h.tube([0,-.4,0],[0,1.8,0],3,2.6,C('#4c5344'),10).box(0,1.8,-1,6.4,1.4,4,C('#59603f'));for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=(i-1.5)*1.7,y=3.6+j*1.6;h.tube([x,y,-3.4],[x,y+3.2,5.4],.72,.72,C('#666d50'),7).tube([x,y+3.2,5.4],[x,y+3.25,5.5],.5,.5,black,7)}h.box(0,2.8,-3.6,7.2,5,.4,tc);flag(6.8,.8,-6.4,11)}}
 else if(k=='fort'){const R=11,H0=g>2?6:7.5,r=3;p.box(0,-5,0,R*2+3,5.4,R*2+3,shade(st,.85),3);for(const s of[-1,1])for(const e of[-1,1]){p.tube([s*R,-3,e*R],[s*R,H0+3.4,e*R],r*1.1,r,st,10,3).tube([s*R,H0+3.4,e*R],[s*R,H0+5,e*R],r*1.25,r*1.25,st,10,3);if(g<3)p.tube([s*R,H0+5,e*R],[s*R,H0+10,e*R],r*1.4,0,tr,10,4);else p.tube([s*R,H0+5,e*R],[s*R,H0+6,e*R],r*.9,r*.9,black,9).tube([s*R,H0+5.4,e*R],[s*R*1.42,H0+5.8,e*R*1.42],.5,.36,black,6)}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;p.at(Math.sin(a)*R,Math.cos(a)*R,a);p.box(0,-1,0,R*2,H0+1,1.8,st,3);for(let j=-4;j<5;j++)p.box(j*2,H0,.5,1.1,1.1,.7,st,3);if(!i)p.box(0,0,.75,4.4,5.4,.7,C('#4d331d'),8).box(0,5.6,1,3.4,1.8,.2,tc)}p.at(0,0);
  p.box(0,0,-1.5,10,13,9,st,g>2?5:3);for(let i=-2;i<3;i++)for(const z of[-5.6,2.6])p.box(i*2.1,13,z,1.2,1.3,.9,st,3);if(g<3)p.box(0,13,-1.5,6,2.6,5.4,st,1).hip(0,15.6,-1.5,6,4.4,5.4,tr);else p.box(0,13,-1.5,5,2.8,5,DC,5).tube([1.4,15.8,-1.5],[1.4,24,-1.5],.2,.06,steel,4);flag(-3.6,13,1.5,15)}
 else if(k=='air'){/* hava alanı: pist, taksi yolu, hangarlar, kule */const as=C('#4a4c4e'),cn=C('#8f8e88'),wl=C('#d9d8d0');p.box(0,-7,-1,48,7.5,33,shade(cn,.55),3,C('#6f7a44'),0);p.box(0,.5,-4,46,.12,6.4,as,0,as).box(-2,.5,9.5,38,.1,9,cn,0,cn).box(-17,.5,2,4,.1,8,cn,0,cn).box(15,.5,2,4,.1,8,cn,0,cn);
  for(let i=-5;i<6;i++)p.box(i*3.6,.62,-4,1.9,.03,.32,wl);for(const e of[-1,1])for(let i=0;i<5;i++)p.box(e*20.6,.62,-6.2+i*1.1,2.6,.03,.5,wl);for(const z of[-7.4,-.6])for(let i=-7;i<8;i++)p.box(i*3.1,.6,z,.22,.4,.22,C('#fff0b0'),14);
  for(let i=0;i<4;i++)p.box(-13+i*8.6,.61,9,.25,.03,7,C('#d8b23a'));
  for(const x of[-14,-4]){const n=8,L=8;for(let i=0;i<n;i++){const a=i/n*Math.PI,b=(i+1)/n*Math.PI,q=(v,z)=>[x+Math.cos(v)*4.4,.5+Math.sin(v)*4,z];p.quad(q(a,-9.2),q(a,-9.2-L),q(b,-9.2-L),q(b,-9.2),i==3||i==4?blend(cn,tc,.7):shade(cn,1.05),8);p.tri(q(a,-9.2),q(b,-9.2),[x,.5,-9.2],C('#3a4044'),8).tri(q(b,-9.2-L),q(a,-9.2-L),[x,.5,-9.2-L],shade(cn,.8),8)}}
  p.box(9,.5,-13,9,3.4,5,wl,5,C('#77756e')).box(9,3.9,-13,9.4,.5,5.4,tc);p.box(17,.5,-13,3.2,9,3.2,wl,1).tube([17,9.4,-13],[17,12,-13],2.1,2.9,C('#22333c'),8,6).tube([17,12,-13],[17,12.6,-13],3.1,2.6,tc,8).tube([17,12.6,-13],[17,17,-13],.12,.04,steel,4);if(g>3)p.tube([12,4.2,-13],[12,5.8,-13],.3,.3,steel,5).tube([12,5.6,-13],[12.6,7.4,-12.3],2.2,.25,C('#e2e4e2'),12);
  p.tube([-22,.5,-12],[-22,6,-12],.12,.1,wl,4).tube([-22,5.6,-12],[-19.4,5.3,-12],.5,.25,C('#d8622a'),7);flag(21.5,.5,8,12)}
 else{/* roket üssü: beton rampa, çelik kule, dikey füze hücreleri, radar */const yl=C('#c79a2c'),gs=C('#59626a'),wl=C('#d5d6d2');p.box(0,-6,0,32,6.6,28,DC,3,shade(DC,.88),3);p.tube([-1,.6,0],[-1,.72,0],7.4,7.4,C('#3d3e3e'),28).tube([-1,.7,0],[-1,.86,0],4.2,4.2,C('#101010'),24);for(let i=0;i<20;i++){const a=i/20*TAU;p.box(-1+Math.cos(a)*7.8,.6,Math.sin(a)*7.8,1,.16,1,i%2?yl:black)}
  for(const x of[-1,1])for(const z of[-1,1])p.box(-9+x*1.5,.6,z*1.5,.42,29,.42,gs,11);for(let i=0;i<9;i++){const e=.8+i*3.2;p.box(-9,e+3,0,3.4,.22,3.4,shade(gs,.8),11);for(const z of[-1.5,1.5])p.tube([-10.5,e,z],[-7.5,e+3.1,z],.12,.12,gs,4,11);for(const x of[-10.5,-7.5])p.tube([x,e,-1.5],[x,e+3.1,1.5],.12,.12,gs,4,11)}for(const e of[10,19,25])p.box(-5.6,e,0,5.4,.7,1.3,wl,8).box(-5.6,e+.7,.55,5.4,.7,.1,gs);p.box(-9,29.6,0,4.4,1.4,4.4,wl).tube([-9,31,0],[-9,37,0],.14,.05,steel,4).ball(-9,31.3,1.4,.35,.35,.35,C('#ff3a20'),6,4,-1,14);
  for(const e of[-1,1])p.tube([-1+e*13,.6,e>0?-12:12],[-1+e*13,20,e>0?-12:12],.26,.12,wl,5,11);
  p.box(9.8,.6,-7,9,2.6,8,C('#6a7176'),3,C('#4a5054'));for(let i=0;i<3;i++)for(let j=0;j<2;j++)p.box(7+i*2.8,3.2,-8.8+j*3.6,2.2,.3,2.8,i+j&1?C('#7f878b'):C('#8c9498'),8);
  p.box(10.5,.6,6,8.6,4.2,7,wl,5,C('#8c8d88')).box(10.5,4.8,6,9,.45,7.4,tc);p.tube([10.5,5.2,6],[10.5,7.4,6],.5,.4,steel,7).tube([10.5,7,6],[11.4,9.6,7],3,.3,C('#e4e6e4'),16).tube([11.4,9.6,7],[12.2,11,7.8],.12,.12,steel,4);
  for(const z of[7,10.6])p.tube([-13,2.4,z],[-5.4,2.4,z],1.7,1.7,wl,14).ball(-13,2.4,z,1.2,1.7,1.7,wl,8,6).ball(-5.4,2.4,z,1.2,1.7,1.7,wl,8,6);p.box(-9,.6,8.8,1.2,1.2,6,gs);flag(14,.6,12,13)}
 return{a:p.geo(),b:h.geo(),hy}}
/* kıtalararası füze: iki kademe, sivri koruma kapağı, motor çanları */
const rocketG=(()=>{const p=Pen(),w=C('#e6e7e4'),gr=C('#5b6268'),bk=C('#17181a'),N=22,rs=[[0,1.75],[9,1.75],[9.6,1.5],[10,1.5],[10.6,1.42],[16,1.42]];for(let i=0;i<rs.length-1;i++)p.tube([0,rs[i][0],0],[0,rs[i+1][0],0],rs[i][1],rs[i+1][1],i==1||i==2||i==3?bk:w,N,0,0);
 let y=16;for(let i=0;i<8;i++){const u=i/8,v=(i+1)/8,r=q=>1.42*Math.sqrt(Math.max(0,1-Math.pow(q,1.9)))+.02;p.tube([0,16+u*6.4,0],[0,16+v*6.4,0],r(u),r(v),i>5?bk:gr,N,11,0)}
 for(const e of[.4,8.2,11.2,15.4])p.tube([0,e,0],[0,e+.28,0],e<9?1.79:1.46,e<9?1.79:1.46,gr,N,11,0);for(let i=0;i<8;i++){const a=i/8*TAU;if(i%2)p.box(Math.cos(a)*1.5,2.2,Math.sin(a)*1.5,.7,1.9,.7,bk)}p.box(0,1,1.78,.36,7.2,.22,gr,11).box(0,10.8,1.44,.3,4.6,.2,gr,11);p.box(0,5,-1.78,1.5,2,.06,C('#c22a1a'));
 for(let i=0;i<4;i++){const a=i/4*TAU+.78,x=Math.cos(a)*.8,z=Math.sin(a)*.8;p.tube([x,-1.5,z],[x,0,z],.68,.3,C('#34373b'),12,11,0).tube([x,-1.45,z],[x,-1.3,z],.5,.5,C('#ff9a4a'),10,14);p.at(0,0,i*Math.PI/2);for(const f of[0,1]){const v=[[1.7,.2,0],[3.1,-.7,0],[3.1,.8,0],[1.7,3,0]];p.quad(...(f?v:v.slice().reverse()),gr,11)}p.at(0,0)}return p.geo()})();
/* seyir füzesi: ince gövde, kısa kanat */
const missG=(()=>{const p=Pen(),b=C('#aeb4b6'),d=C('#4d555b');p.tube([0,0,0],[0,6.6,0],.55,.55,b,12,11,0).tube([0,6.6,0],[0,7.9,0],.55,.36,d,12,11,0).tube([0,7.9,0],[0,8.5,0],.36,.02,black,12,11,0).tube([0,-.6,0],[0,0,0],.34,.5,C('#2c2f33'),10,11).tube([0,5.6,0],[0,5.8,0],.57,.57,C('#c22a1a'),12,0,0).box(0,1.6,-.6,.5,2,.4,d,11);
 for(const e of[-1,1])for(const f of[0,1]){const v=[[e*.5,2.6,0],[e*3,2,0],[e*3,3,0],[e*.5,4.4,0]];p.quad(...(f?v:v.slice().reverse()),b,11)}for(let i=0;i<4;i++){p.at(0,0,i*Math.PI/2+.78);for(const f of[0,1]){const v=[[.45,.1,0],[1.6,-.2,0],[1.6,.7,0],[.45,1.5,0]];p.quad(...(f?v:v.slice().reverse()),d,11)}}return p.geo()})();
const DEFR={fort:11,silo:14,air:22},FLT={cruise:5,salvo:5.5,nuke:6,hydro:9},BIG={nuke:1,hydro:1.4},defG={},defM=new Map,flyers=[];
const clearTrees=(a,b,r)=>{for(const m of trees){const v=m.instanceMatrix.array;let n=0;for(let i=0;i<(m.userData.n||m.count);i++)if(Math.hypot(v[i*16+12]-a,v[i*16+14]-b)<r){v.fill(0,i*16,i*16+11);n++}if(n)m.instanceMatrix.needsUpdate=true}};
const box3=g=>{const m=new T.Mesh(g,bMat);m.castShadow=m.receiveShadow=true;scene.add(m);return m};
const dropDef=(id,e)=>{scene.remove(e.a);if(e.b)scene.remove(e.b);if(e.r)scene.remove(e.r);defM.delete(id)};
const clearDefs=()=>{for(const[id,e]of defM)dropDef(id,e)};
function defs(S,gdt,o){const live=new Set;for(const d of S.d){live.add(d.id);const g=ctx.age(d.o),key=d.k+g+d.o;let e=defM.get(d.id);
  if(!e||e.key!=key||e.x!=d.x||e.S!=S){if(e)dropDef(d.id,e);const G=defG[key]||(defG[key]=defGeo(d.k,g,d.o)),R0=DEFR[d.k]||0,y=R0?Math.max(gY(d.x,d.y),...[[1,1],[1,-1],[-1,1],[-1,-1],[0,1],[1,0],[-1,0],[0,-1]].map(([a,b])=>gY(d.x+a*R0,d.y+b*R0*.7)))-.3:gY(d.x,d.y);e={key,x:d.x,z:d.y,y,S,hy:G.hy,a:box3(G.a),b:G.b.attributes.position.count?box3(G.b):null,r:d.k=='silo'?box3(rocketG):null,to:d.o?0:Math.PI,rot:d.o?0:Math.PI,kick:0};e.a.position.set(d.x,y,d.y);if(d.k=='fort'||d.k=='tower')e.a.rotation.y=d.o?0:Math.PI;clearTrees(d.x,d.y,{tower:8,gun:12,fort:19,silo:22,air:28}[d.k]);defM.set(d.id,e)}
  const b=d.b<1?.06+.94*d.b:1;e.a.scale.set(1,b,1);if(d.b<1&&gdt&&Math.random()<gdt*9)dust(d.x+(Math.random()-.5)*16,d.y+(Math.random()-.5)*16,1,1);
  if(d.b<1&&gdt&&Math.random()<gdt*3)puff(d.x+(Math.random()-.5)*8,e.y+2+Math.random()*10*b,d.y+5,{l:.12,a:.9,s0:1,s1:3,c:[5,4,2],k:2});
  if(e.b){let v=(e.to-e.rot)%TAU;if(v>Math.PI)v-=TAU;if(v<-Math.PI)v+=TAU;e.rot+=v*Math.min(1,gdt*6);e.kick=Math.max(0,e.kick-gdt*2.6);e.b.visible=d.b>=1;e.b.position.set(d.x-Math.sin(e.rot)*e.kick*1.4,e.y+e.hy,d.y-Math.cos(e.rot)*e.kick*1.4);e.b.rotation.set(0,e.rot,0)}
  if(e.r){const P0=S.p[d.o],fl=S.b.some(q=>q.s==d.id&&BIG[q.k]),w=BIG[P0.last]?cl(((P0.nk||0)-S.time)/60):0;e.r.visible=d.b>=1&&!fl;e.r.position.set(d.x-1,e.y+2.2-26*w,d.y);if(e.r.visible&&w<=0&&gdt&&Math.random()<gdt*5)puff(d.x+2,e.y+4,d.y,{vx:3,vy:1,l:1.4,a:.3,s0:1.5,s1:5,c:[.85,.88,.9]})}
  if(d.b>=1&&d.hp<.6&&gdt&&Math.random()<gdt*6){smokeAt(d.x+(Math.random()-.5)*6,e.y+8,d.y,.1,.8);flame(d.x+(Math.random()-.5)*6,e.y+6,d.y,1)}}
 for(const[id,e]of defM)if(!live.has(id))dropDef(id,e)}
function defFire(f,g){let e=null;for(const q of defM.values())if(q.x==f.x&&q.z==f.y)e=q;if(!e)return;const L=Math.hypot(f.X-f.x,f.Y-f.y)||1,dx=(f.X-f.x)/L,dz=(f.Y-f.y)/L;e.to=Math.atan2(dx,dz);e.kick=1;const y=e.y;
 if(f.dk=='gun'){if(g<2){shoot(f.x-dx*4,f.y-dz*4,f.X,f.Y,{y0:y+14,k:3,st:1,l:1});return}muzzle(f.x+dx*9,y+(g==3?10:7),f.y+dz*9,dx,dz,1.5);if(g>3)for(let i=0;i<4;i++)shoot(f.x+dx*7,f.y+dz*7,f.X+(Math.random()-.5)*22,f.Y+(Math.random()-.5)*22,{y0:y+9,k:4,l:.6+i*.12});else shoot(f.x+dx*9,f.y+dz*9,f.X,f.Y,{y0:y+7,k:3,l:.5})}
 else{const h=f.dk=='fort'?14:g==0?15:19,r=f.dk=='fort'?13:5;if(g<2)for(let i=0;i<(f.dk=='fort'?5:3);i++)shoot(f.x+dx*r+(i-1)*2.4,f.y+dz*r,f.X+(i-1)*2.4,f.Y+(i%2)*2,{y0:y+h,k:0});else{muzzle(f.x+dx*r,y+h-1,f.y+dz*r,dx,dz,g==3&&f.dk=='tower'?.6:1);if(g==3&&f.dk=='tower')for(let i=0;i<4;i++)puff(mix(f.x,f.X,.3+i*.2),mix(y+h,gY(f.X,f.Y)+4,.3+i*.2),mix(f.y,f.Y,.3+i*.2),{l:.09+i*.02,a:1,s0:1.6,s1:1,c:[8,6,2],k:2});else shoot(f.x+dx*r,f.y+dz*r,f.X,f.Y,{y0:y+h-1,k:g>3?2:1})}}}

/* ---------- roket ve atom bombası ---------- */
let nukes=[],shake=0;const ringM=new T.Mesh(new T.RingGeometry(.9,1,96).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#fff1d0',transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));ringM.visible=false;ringM.renderOrder=4;scene.add(ringM);
const rnd1=()=>Math.random()-.5,RU=new T.Vector3();
function rockets(S,gdt,still){const used={nuke:0,cruise:0};for(const m of flyers)m.visible=false;
 for(const b of S.b){if(b.t<0)continue;const nk=BIG[b.k],key=nk?'nuke':'cruise',F=FLT[b.k];let m=flyers.filter(f=>f.userData.k==key)[used[key]++];if(!m){m=box3(nk?rocketG:missG);m.userData.k=key;flyers.push(m)}m.visible=true;
  const ig=nk?1.6:.2,s=b.t*F,bx=b.x+(nk?-1:7+(b.i||0)%3*2.8),bz=b.y+(nk?0:-8.8+((b.i||0)/3|0)*3.6),y0=gY(b.x,b.y)+1.2,H1=nk?1000:560,at=u=>{const k=u*u*u*(u*(u*6-15)+10);return[mix(bx,b.X,k),mix(y0,nk?42:14,u)+H1*u*(1-u)*mix(u,.25,.75),mix(bz,b.Y,k)]};
  const u=cl((s-ig)/(F-ig)),g=Math.pow(u,1.25),p=at(g),n=at(Math.min(1,g+.012)),z=at(Math.max(0,g-.012));m.position.set(p[0]+(u||!nk?0:rnd1()*.3),p[1],p[2]);RU.set(n[0]-z[0],n[1]-z[1],n[2]-z[2]).normalize();if(!u)RU.set(0,1,0);m.quaternion.setFromUnitVectors(UPV,RU);m.scale.setScalar(nk?mix(1,2*nk,cl(u*4)):mix(1,2,cl(u*5)));if(!gdt)continue;
  if(s<(nk?3:.7)){shake=Math.max(shake,nk?.25:.1);for(let i=0;i<(nk?3:1);i++){const a=Math.random()*TAU,v=14+Math.random()*16;puff(bx+Math.cos(a)*3,y0+1,bz+Math.sin(a)*3,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:1.5+Math.random()*2,l:2.4+Math.random(),a:.55,s0:nk?5:3,s1:nk?20:11,c:[.86,.84,.8]})}}
  const q=nk?1:.5,x=p[0]-RU.x*2,y=p[1]-RU.y*2,w=p[2]-RU.z*2;for(let i=0;i<2;i++)puff(x+rnd1()*q,y-i*2*RU.y,w+rnd1()*q,{vx:-RU.x*30,vy:-RU.y*30,vz:-RU.z*30,l:.18,a:1,s0:8*q,s1:2.5*q,c:[10,5.4,1.8],k:2});
  if(s>ig)for(let i=0;i<2;i++)puff(x-RU.x*i*4,y-RU.y*i*4,w-RU.z*i*4,{vx:rnd1()*3,vy:rnd1()*3,vz:rnd1()*3,l:(nk?2.2:1.2)+Math.random()*1.2,a:.5,s0:4*q,s1:13*q,c:[.9,.88,.85]})}
 ringM.visible=false;nukes=nukes.filter(n=>{const f=n.t==0,k=n.k,hy=n.hy;n.t+=gdt;const t=n.t,x=n.x,z=n.z;
  /* k: büyüklük. Hidrojen bombasında önce mavi beyaz ışık topu, çevresinde yoğuşma halkaları olur */
  if(f){shake=still?0:hy?5:3;for(let i=0;i<26;i++){const a=Math.random()*TAU,v=Math.random()*26*k;puff(x,10*k,z,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:(4+Math.random()*26)*k,l:(1.3+Math.random()*.9)*(hy?1.3:1),a:1,s0:24*k,s1:56*k,c:hy&&i<12?[7,7.6,9]:[8,3.6,1],k:2})}
   for(let i=0;i<54;i++){const a=i/54*TAU,v=(78+Math.random()*26)*k;puff(x+Math.cos(a)*10,5,z+Math.sin(a)*10,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:2,l:2+Math.random()*1.2,a:.6,s0:18*k,s1:52*k,c:[.50,.41,.30]})}}
  if(hy&&!still)for(const[at,h,R1]of[[.5,64,74],[.95,112,58],[1.5,30,120]])if(t>=at&&t-gdt<at)for(let i=0;i<40;i++){const a=i/40*TAU;puff(x+Math.cos(a)*R1*.5,h,z+Math.sin(a)*R1*.5,{vx:Math.cos(a)*R1*.8,vz:Math.sin(a)*R1*.8,vy:5,l:2.2,a:.5,s0:24,s1:58,c:[.82,.85,.9]})}
  if(t<1.5*k){ringM.visible=true;const q=t/(1.5*k),r=10+150*k*Math.sqrt(q);ringM.position.set(x,9,z);ringM.scale.set(r,1,r);ringM.material.opacity=.75*(1-q)}
  const T1=hy?9:6;if(gdt&&t<T1){/* gövde ve mantar şapka */const hot=Math.max(0,1-t/(T1*.7)),H1=Math.min(112*(hy?1.45:1),20+t*34*(hy?1.25:1)),n2=Math.floor(gdt*78+Math.random());
   for(let i=0;i<n2;i++){const y=Math.random()*H1;puff(x+rnd1()*13*k,y,z+rnd1()*13*k,{vy:14,vx:rnd1()*3,vz:rnd1()*3,l:1.8+Math.random()*1.3,a:.9,s0:22*k,s1:38*k,...(hot>.2&&Math.random()<hot*.8?{k:3,t:.55+.4*Math.random()}:{}),c:[.17+hot*.14,.145+hot*.08,.125+hot*.03]});
    const a=Math.random()*TAU,R0=(8+Math.min(38,t*16))*k*Math.sqrt(.25+.75*Math.random());puff(x+Math.cos(a)*R0,H1+rnd1()*12*k,z+Math.sin(a)*R0,{vx:Math.cos(a)*8*k,vz:Math.sin(a)*8*k,vy:7,l:2.4+Math.random()*1.8,a:.92,s0:34*k,s1:64*k,...(hot>.2&&Math.random()<hot*.7?{k:3,t:.8+.6*Math.random()}:{}),c:[.25+hot*.16,.215+hot*.09,.19+hot*.03]})}
   if(hot>.2)puff(x+rnd1()*18*k,H1,z+rnd1()*18*k,{vy:12,l:.6,a:hot*.14,s0:26*k,s1:38*k,c:[3.4,1.1,.16],k:2})}
  if(gdt&&t<(hy?26:16)&&Math.random()<gdt*16*k){const a=Math.random()*TAU,r=Math.random()*46*k*k;puff(x+Math.cos(a)*r,5,z+Math.sin(a)*r,{vy:8,l:.7,a:.9,s0:7,s1:2,c:[5,1.7,.3],k:2});smokeAt(x+Math.cos(a)*r,8,z+Math.sin(a)*r,.07,1.3)}
  return t<(hy?26:16)});
 /* radyasyon: arazide parlayan leke, üstünde sarı yeşil sis ve kıvılcım */
 for(let i=0;i<3;i++){const z=(S.z||[])[i];if(!z){uRad.value[i].set(0,0,0,0);continue}const q=z.t-S.time;uRad.value[i].set(z.x,z.y,z.r,cl(q/4)*cl((30-q)/2.5));if(!gdt)continue;
  for(let j=0,n=Math.floor(gdt*13*cl(q/3)+Math.random());j<n;j++){const a=Math.random()*TAU,r=z.r*.95*Math.sqrt(Math.random()),x=z.x+Math.cos(a)*r,y=z.y+Math.sin(a)*r,g=Math.max(0,gY(x,y));if(j%3==0)puff(x,g+2,y,{vy:7+Math.random()*6,l:1.6,a:.9,s0:1.7,s1:.5,c:[2.2,4,.5],k:2});else puff(x,g+4,y,{vx:rnd1()*7,vz:rnd1()*7,vy:1.4,l:3.4,a:.2,s0:12,s1:32,c:[.50,.62,.12]})}}}
const UPV=new T.Vector3(0,1,0);

/* ---------- uçaklar ---------- */
function planeGeo(jet,o){const p=Pen(),tc=TC[o],b=jet?C('#8a949b'):C('#8d8560'),b2=jet?C('#5d676e'):C('#5e5f3f'),d=shade(b,.6),blk=C('#2c2a26'),steel=C('#3a3e42');
 const wing=(pts,y,h,c,m)=>{for(const e of[-1,1]){const q=pts.map(([a,z])=>[a*e,y,z]),t=q.map(v=>[v[0],v[1]+h,v[2]]),n=q.length,f=e>0;for(let i=1;i<n-1;i++){p.tri(...(f?[t[0],t[i+1],t[i]]:[t[0],t[i],t[i+1]]),c,m).tri(...(f?[q[0],q[i],q[i+1]]:[q[0],q[i+1],q[i]]),shade(c,.8),m)}for(let i=0;i<n;i++){const j=(i+1)%n;p.quad(...(f?[q[j],q[i],t[i],t[j]]:[q[i],q[j],t[j],t[i]]),shade(c,.9),m)}}};
 /* kanat işareti: beyaz halka içinde ülke rengi */
 const mark=(x,y,z,r)=>{for(const e of[-1,1])for(const[R,h,c]of[[r,0,white],[r*.66,.02,tc]])for(let i=0;i<12;i++){const q=i/12*TAU,w=(i+1)/12*TAU;p.tri([e*x,y+h,z],[e*x+Math.sin(q)*R,y+h,z+Math.cos(q)*R],[e*x+Math.sin(w)*R,y+h,z+Math.cos(w)*R],c,0)}};
 if(jet){p.tube([0,0,3],[0,.06,6],.74,.44,b,14,11).tube([0,.06,6],[0,0,8.4],.44,.06,b2,14,11).tube([0,0,8.4],[0,0,9.4],.05,.02,steel,5).tube([0,0,-4.6],[0,0,3],.64,.74,b,14,11);
  for(const e of[-1,1]){p.tube([e*.68,-.08,-5.4],[e*.74,-.08,2],.54,.5,b,12,11).tube([e*.68,-.08,-5.4],[e*.68,-.08,-6],.54,.5,steel,12,11).tube([e*.68,-.08,-6],[e*.68,-.08,-6.7],.5,.36,blk,12,11).box(e*1,-.55,2,.56,.9,1.3,b2,11).box(e*1,-.5,2.67,.42,.7,.05,blk)}
  p.ball(0,.66,3,.4,.5,1.55,C('#16242d'),12,7,-.2,11).ball(0,.5,1.1,.42,.42,1.9,b,9,5,-.2,11).box(0,1.02,3,.06,.14,.5,b2);
  wing([[.5,4.4],[1.15,2.1],[.5,1.6]],.08,.1,b2,11);wing([[.5,2.1],[5.4,-2.5],[5.4,-3.5],[.5,-3.4]],-.05,.15,b,11);wing([[1.2,1.3],[3.1,-.5],[2.5,-2.2],[1.1,-1.4]],.103,.01,b2,0);wing([[.6,-3.9],[2.9,-5.9],[2.9,-6.7],[.6,-6.3]],-.05,.12,b2,11);wing([[4.5,-1.72],[5.4,-2.55],[5.4,-3.5],[4.5,-3.48]],.105,.02,tc,0);mark(3.7,.13,-2.1,.62);
  for(const e of[-1,1]){for(const f of[0,1]){const v=[[e*.8,.3,-3.4],[e*.8,.3,-6],[e*1.35,2.7,-6.5],[e*1.35,2.7,-5.5]],t=[[e*1.14,1.8,-4.95],[e*1.14,1.8,-6.33],[e*1.355,2.72,-6.5],[e*1.355,2.72,-5.5]].map(q=>[q[0]+(f?.03:-.03),q[1],q[2]]);p.quad(...(f?v:v.slice().reverse()),b,11).quad(...(f?t:t.slice().reverse()),tc,0)}
   for(const x of[2,3.3]){p.tube([e*x,-.42,-3],[e*x,-.42,.1],.15,.15,white,7).tube([e*x,-.42,.1],[e*x,-.42,.8],.15,0,steel,7).box(e*x,-.42,-2.8,.7,.04,.4,steel)}p.tube([e*5.4,0,-3.7],[e*5.4,0,-.9],.09,.07,white,6)}}
 else{p.tube([0,.12,-5.5],[0,.1,1],.2,.72,b,12,1).tube([0,.1,1],[0,.1,2.5],.72,.76,b2,14,11).tube([0,.1,2.5],[0,.1,3.5],.84,.8,steel,14,11).tube([0,.1,3.5],[0,.1,3.7],.8,.5,blk,14,11).tube([0,.1,3.6],[0,.1,4.3],.24,.05,tc,9,11);for(const e of[-1,1])p.tube([e*.78,-.2,2.6],[e*.86,-.3,.7],.11,.09,blk,6);
  wing([[0,2.2],[5.9,2],[6.4,1.3],[6,.2],[0,.2]],-.45,.13,b,0);wing([[0,2.6],[6.1,2.4],[6.7,1.6],[6.2,.6],[0,.6]],1.5,.13,b,0);wing([[1.1,2.56],[2.8,2.5],[2.2,.62],[.8,.62]],1.632,.01,b2,0);wing([[5.4,2.42],[6.1,2.38],[6.6,1.6],[6.15,.65],[5.4,.65]],1.632,.02,tc,0);mark(4.1,1.65,1.55,.72);
  wing([[0,-4],[2.1,-4.5],[2.3,-5.2],[1.9,-5.6],[0,-5.5]],.2,.1,b2,0);for(const e of[-1,1])for(const x of[1,4.4]){for(const z of[.7,2])p.tube([e*x,-.4,z],[e*x,1.6,z],.06,.06,wood,4)}
  for(const e of[-1,1])for(const[u,v]of[[-.35,1.5],[1.5,-.35]])p.tube([e*1,u,1.35],[e*4.4,v,1.35],.025,.025,steel,3);for(const f of[0,1]){const v=[[0,.2,-4.1],[0,.2,-5.8],[0,1.5,-6],[0,2,-5.5],[0,1.7,-4.8]],t=[v[0],v[1],v[2],v[4]];p.quad(...(f?t:t.slice().reverse()),tc,0).tri(...(f?[v[2],v[3],v[4]]:[v[4],v[3],v[2]]),tc,0)}
  p.ball(0,.9,-.4,.3,.36,.32,leather,8,5).ball(0,.72,-.4,.46,.2,.75,blk,9,4,-.2).quad([-.34,.75,.35],[.34,.75,.35],[.26,1.2,.2],[-.26,1.2,.2],C('#a9c4cc'),0);for(const e of[-1,1])p.tube([e*.4,-.3,1.6],[e*.9,-1.3,1.6],.07,.07,black,4).tube([e*.85,-1.4,1.6],[e*1,-1.4,1.6],.44,.44,black,12).tube([e*.99,-1.4,1.6],[e*1.03,-1.4,1.6],.2,.2,b,8)}
 return p.geo()}
/* motor izi: uçağın geçtiği noktalar çizgiyle birleşir, geriye doğru genişleyip silinir. Hepsi iz mermileriyle aynı tek çizimde */
function trail(e,x,y,z,s,c,jet){const n=q>1?8:13,g=jet?15:9,L=e.tr||(e.tr=[]);if(!L.length||Math.hypot(L[0][0]-x,L[0][2]-z)>g){L.unshift([x,y,z,s,c]);if(L.length>n)L.pop()}
 if(sn>SN-500)return;const A=jet?.36:.34,rgb=jet?[.93,.95,.98]:[.34,.32,.29],two=jet&&q<2&&zoom>2.2;for(const k of two?[-.72,.72]:[0]){let a=x+c*k,b=y,d=z-s*k;for(let i=0;i<L.length;i++){const t=L[i],u=t[0]+t[4]*k,v=t[1]+(jet?0:i*.35),w=t[2]-t[3]*k,f=i/n,h=(i+1)/n;if(i||Math.hypot(u-a,w-d)>1)streak(u,v,w,a,b,d,...rgb,A*(1-f)**1.4*(i?1:.8),(jet?two?.34:.6:.5)+f*(jet?1.3:2.4),3+Math.min(.9,A*(1-h)**1.4));a=u;b=v;d=w}}}
const propM=new T.MeshBasicMaterial({color:'#d8d4c4',transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}),propG=(()=>{/* dönen pervane: bulanık daire ve iki koyu kanat izi */const g=new T.RingGeometry(.2,1.85,24);return g})(),bladeM=new T.MeshBasicMaterial({color:'#3a2f22',transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide}),bladeG=new T.PlaneGeometry(.26,3.6);
const plM=new Map,plG={},bombG=Pen().tube([0,0,-.9],[0,0,.6],.28,.32,C('#33372e'),7,11).tube([0,0,.6],[0,0,1.2],.32,0,C('#33372e'),7,11).box(0,-.4,-1.1,.06,.8,.5,C('#33372e')).box(0,-.03,-1.1,.8,.06,.5,C('#33372e')).geo(),bombM=new T.InstancedMesh(bombG,bMat,80);bombM.frustumCulled=false;bombM.castShadow=true;scene.add(bombM);
const EU=new T.Euler(0,0,0,'YXZ');
function planesDraw(S,gdt,al){const live=new Set;for(const a0 of S.a){const a={...a0};if(a0.px!=null){a.x=mix(a0.px,a0.x,al);a.y=mix(a0.py,a0.y,al);a.z=mix(a0.pz,a0.z,al)}live.add(a.id);const jet=ctx.age(a.o)>3,key=(jet?'j':'b')+a.o;let e=plM.get(a.id);if(!e||e.key!=key){if(e)scene.remove(e.m);e={key,m:box3(plG[key]||(plG[key]=planeGeo(jet,a.o))),b:0};if(!jet){const q=new T.Mesh(propG,propM);q.position.set(0,.1,4.05);const w=new T.Mesh(bladeG,bladeM);w.position.z=.02;q.add(w);e.m.add(q);e.p=q}plM.set(a.id,e)}
  const D=defY(a.h),g=(D==null?gY(a.x,a.y):mix(D,gY(a.x,a.y),cl(a.z/30)))+1.9;e.b+=((a.bank||0)-e.b)*Math.min(1,gdt*4);const dz=a.z-(e.z||a.z);e.z=a.z;e.pt=mix(e.pt||0,gdt?cl(dz/gdt/60,-.3,.3):e.pt||0,.1);e.m.position.set(a.x,g+a.z,a.y);EU.set(-e.pt,a.r,-e.b*.85);e.m.quaternion.setFromEuler(EU);e.m.scale.setScalar(1.12);if(e.p){e.p.visible=a.st>0&&(a.st==2||a.w<=0);e.p.rotation.z+=gdt*31}if(!a.st)e.tr=null;
  if(a.st&&a.v>30){const s=Math.sin(a.r),c=Math.cos(a.r),y=g+a.z,see=seenAt(a.x,a.y);if(see&&jet&&zoom>1.4){const L=3.2+(a.v/150)*3.4+Math.random()*.9;for(const k of[-.76,.76]){const u=a.x-s*7.3+c*k,w=a.y-c*7.3-s*k;streak(u,y-.1,w,u-s*L,y-.1,w-c*L,1.5,1.25,2.6,.7+Math.random()*.2,.95,2)}}
   if(see&&a.z>7)trail(e,a.x-s*(jet?8.5:1.5),y,a.y-c*(jet?8.5:1.5),s,c,jet);else e.tr=null;
   if(gdt&&!jet&&see&&a.v<60&&a.z<9&&Math.random()<gdt*9)puff(a.x+s*2,y-.3,a.y+c*2,{l:.8,a:.3,s0:.9,s1:3.4,c:[.3,.28,.26]});
   if(gdt&&a.hp<.55&&Math.random()<gdt*26)puff(a.x-s*3,g+a.z,a.y-c*3,{l:1.5,a:.5,s0:1.5,s1:6,c:[.12,.11,.1]})}}
 for(const[id,e]of plM)if(!live.has(id)){scene.remove(e.m);plM.delete(id)}
 let n=0;for(const b of S.m){if(n>=80)break;Q.setFromAxisAngle(UP,Math.atan2(b.vx,b.vy));Q.multiply(Q2.setFromAxisAngle(AX,1.1-b.z/50));bombM.setMatrixAt(n++,M4.compose(PV.set(b.x,gY(b.x,b.y)+b.z,b.y),Q,ONE.set(1.3,1.3,1.3)))}bombM.count=n;bombM.instanceMatrix.needsUpdate=true}
const defY=id=>{const e=defM.get(id);return e?e.y+.7:null};
const flakFx=f=>{const y=gY(f.X,f.Y)+f.air2,g=ctx.age(f.o);for(let i=0;i<5;i++)puff(mix(f.x,f.X,.15+i*.17),mix(gY(f.x,f.y)+16,y,.15+i*.17),mix(f.y,f.Y,.15+i*.17),{l:.07+i*.03,a:1,s0:1.6,s1:.8,c:[8,5.5,2],k:2});if(g>1){puff(f.X+rnd1()*8,y+rnd1()*6,f.Y+rnd1()*8,{l:.14,a:1,s0:4,s1:7,c:[7,4,1.5],k:2});for(let i=0;i<2;i++)puff(f.X+rnd1()*9,y+rnd1()*6,f.Y+rnd1()*9,{l:1.4,a:.6,s0:2.5,s1:7,c:[.12,.12,.12]})}};
const blastFx=(x,z,s=1,y=gY(x,z))=>explode(x,y+1,z,s*1.05);

/* ---------- halk: tarlaya ve pazara gidip gelen köylüler ---------- */
let civM=null,civT=0;
function civ(S,dt,still){if(!civM)civM=inst(soldier(9,0,1),uMat,260);civM.count=0;if(!still)civT+=dt;if(zoom<2.6||q>2){civM.visible=false;return}
 for(const c of S.c){if(c.o==NO||ctx.dead(c)||!seenAt(c.x,c.y))continue;const K=c.cap?1.24:1,F=[[-33,14],[-31,-15],[34,-12]],n=5+c.farm*3+c.market*2;for(let i=0;i<n;i++){const w=i>=5&&i<5+c.farm*3,sp=.10+hash(i,c.id)*.05,t=(civT*sp+hash(c.id,i,3))%1;let x,z,r,mv=1,h=0;
  if(w){const f=F[(i-5)/3|0],a=hash(i,c.id,1)*TAU,b=t*TAU;x=f[0]*K+Math.cos(a+b)*4.6;z=f[1]*K+Math.sin(a+b)*3.4;r=a+b+(Math.sin(a+b)>0?0:Math.PI);mv=0;h=Math.max(0,Math.sin(civT*3+i*2))*.8}
  else{const a=i*2.399+c.id,R0=8.5*K,R1=(i%2?31:27)*K,u=t<.5?t*2:2-t*2,q1=mix(R0,R1,ss(0,1,u));x=Math.cos(a)*q1;z=Math.sin(a)*q1*.94;r=Math.atan2(Math.cos(a),Math.sin(a))+(t<.5?0:Math.PI)}
  putI(civM,c.x+x,Math.max(3.4,gY(c.x+x,c.y+z)),c.y+z,r,.62,[civT*7+i,still?0:mv,h,c.o])}}
 civM.visible=civM.count>0;if(civM.count)send(civM)}

/* ---------- gün ışığı ---------- */
let sunA=0,sunH=.8;const DAY=[/* zaman, güneş rengi, güç, gök, zemin, güç, ışık yönü, yükseklik, gece, deniz */
 [0,'#ffe6c2',3.5,'#c4d8ee','#7a7450',1.05,-.35,.68,0,'#fff4e6'],[.2,'#fff3da',3.8,'#c6def4','#7a7450',1.1,-.1,.86,0,'#ffffff'],[.55,'#fff3da',3.8,'#c6def4','#7a7450',1.1,.14,.86,0,'#ffffff'],[.74,'#ffd09a',3.7,'#cfc8dc','#7a6850',1.05,.42,.54,.12,'#ffe9d2'],[.86,'#ffba84',3.3,'#c3bcd6','#6f6258',1.1,.1,.50,.3,'#f6d5c2'],[1,'#ffe6c2',3.5,'#c4d8ee','#7a7450',1.05,-.35,.68,0,'#fff4e6']].map(k=>k.map(v=>typeof v=='string'?new T.Color(v):v));
function daylight(S,o){const t=((S.time||0)/280+.10)%1;let i=0;while(i<DAY.length-2&&DAY[i+1][0]<=t)i++;const a=DAY[i],b=DAY[i+1],k=ss(0,1,(t-a[0])/(b[0]-a[0])),L=n=>mix(a[n],b[n],k);
 let fl=0;for(const n of nukes)fl+=o.calm?0:7*Math.exp(-n.t*2.4);
 sun.color.copy(a[1]).lerp(b[1],k);sun.intensity=L(2);hemi.color.copy(a[3]).lerp(b[3],k);hemi.groundColor.copy(a[4]).lerp(b[4],k);hemi.intensity=L(5)+fl;sunA=L(6);sunH=L(7);uNt.value=L(8);uDay.value.copy(a[9]).lerp(b[9],k);scene.environmentIntensity=mix(.42,.26,uNt.value)}

/* ---------- canlı çevre: tekneler ve kuşlar ---------- */
const boatG=(()=>{const p=Pen(),w=C('#6e4a2b'),s=C('#e9e0cc');for(const e of[-1,1]){const q=[[e*.9,-.6,-5],[e*2,-.6,0],[e*2.1,1.6,0],[e*1.5,1.9,-5.4]],r=[[e*2,-.6,0],[0,-.4,5],[0,2.4,6.6],[e*2.1,1.6,0]];for(const v of[q,r])p.quad(...(e>0?v.slice().reverse():v),w,8).quad(...(e>0?v:v.slice().reverse()),w,8)}
 p.quad([-1.5,1.9,-5.4],[1.5,1.9,-5.4],[.9,-.6,-5],[-.9,-.6,-5],w).box(0,.6,-1.4,3.2,.3,7,shade(w,1.3),8).tube([0,.6,.6],[0,12,.6],.2,.12,C('#5a4630'),5);for(const e of[0,1]){const v=[[0,2.6,.4],[.9,2.8,-5],[0,11.4,.5]],j=[[0,2.6,.9],[.5,2.8,5.6],[0,10.6,.8]];p.tri(...(e?v:[v[1],v[0],v[2]]),s).tri(...(e?j:[j[1],j[0],j[2]]),shade(s,.92))}return p.geo()})();
const boats=[0,1,2,3,4,5,6].map(i=>{const m=box3(boatG);m.userData={a:i*.93+.3,v:(i%2?1:-1)*(.010+.004*(i%3)),r:1.10+.035*(i%3)};return m});
const birdN=18,birdM=new T.InstancedMesh((()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.7,0,0,-.7,2.4,1,-.3, 0,0,-.7,0,0,.7,-2.4,1,-.3, 0,.05,1.4,-.25,0,-1,.25,0,-1],3));return g})(),new T.MeshBasicMaterial({color:'#e8e6df',side:T.DoubleSide}),birdN);birdM.frustumCulled=false;birdM.castShadow=true;scene.add(birdM);
let lifeT=0;
function alive(S,dt,still){if(!still)lifeT+=dt;const t=lifeT,q=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n),at=(a,r)=>[CX+404*MK*r*q(Math.cos(a),.62),CY+650*MK*r*q(Math.sin(a),.62)];
 for(const m of boats){const u=m.userData,a=u.a+t*u.v,p=at(a,u.r),n=at(a+Math.sign(u.v)*.03,u.r);m.visible=hAt(p[0],p[1])<-2.2;m.position.set(p[0],Math.sin(t*1.3+u.a*9)*.25-.1,p[1]);m.rotation.set(Math.sin(t*1.1+u.a)*.04,Math.atan2(n[0]-p[0],n[1]-p[1]),Math.sin(t*.9+u.a*5)*.07);if(m.visible&&!still&&Math.random()<dt*3)puff(p[0],.4,p[1],{l:2.6,a:.32,s0:2,s1:7,c:[.85,.92,.93]})}
 for(let i=0;i<birdN;i++){const f=i/6|0,j=i%6,a=t*(.055+f*.012)+f*2.3,r=[190,260,140][f],cx=CX+[-90,60,130][f]+Math.sin(t*.03+f)*70,cz=CY+[-320,60,380][f]+Math.cos(t*.023+f)*60,h=a+Math.PI/2,b=(j+1>>1)*4.6,s=j%2?1:-1,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,dx=-Math.sin(a),dz=Math.cos(a);
  M4.compose(PV.set(x-dx*b+dz*b*s*.8,40+f*5+Math.sin(t+i)*1.2,z-dz*b-dx*b*s*.8),Q.setFromAxisAngle(UP,Math.atan2(dx,dz)),ONE.set(1,.25+Math.sin(t*(6+f)+i*1.3)*1.2,1));birdM.setMatrixAt(i,M4)}birdM.instanceMatrix.needsUpdate=true}

/* ---------- kamera ---------- */
let inset=0,insB=0,vw=1,vh=1,flip=false,dist=1000,pitch=1,base=[CX,CY],zoom=1/MK,pan=[0,0],pr=2;const V=new T.Vector3(),F=new T.Vector3();
const turn=()=>{flip=vw>vh*1.05&&!ctx?.M?.kara},tall=()=>ctx?.M?.kara&&vw>vh*1.05?.62:1;/* gerçek haritada kuzey hep yukarıda. Yan ekranda harita boyuna sığdırılmaz, yukarı aşağı kaydırılır */
const fwd=()=>flip?[-1,0]:[0,-1];/* ekranın yukarısı */
let eyeN=0,eye0=0;/* kamera her kıpırdadığında artar */
function aim(z=zoom,px=pan[0],pz=pan[1],d=dist){eyeN++;const p=pitch-(z>1?.20*Math.min(1,(z-1)/2)+.12*ss(6,14,z):0),[ux,uz]=fwd(),D=d/z,tx=base[0]+px,tz=base[1]+pz;F.set(tx,3,tz);
 cam.position.set(tx-ux*Math.cos(p)*D,3+Math.sin(p)*D,tz-uz*Math.cos(p)*D);cam.up.set(0,1,0);cam.lookAt(F);cam.near=D*.35;cam.far=D*3+400;cam.updateProjectionMatrix();cam.updateMatrixWorld();uCam.value.copy(cam.position)}
function fit(){cam.aspect=vw/vh;const w=(flip?1770:1142)*MK,h=(flip?1142:1770)*MK*tall(),e0=ctx?.M?.kara?.34:.62;pitch=Math.asin(cl((w*vh/vw)/h*.98,.76,.9));base=[CX,CY];const pt=[];for(let i=0;i<40;i++){const a=i/40*TAU,q=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n);pt.push([CX+524*MK*q(Math.cos(a),e0),CY+837*MK*tall()*q(Math.sin(a),e0)])}
 const ext=()=>{let a=9,b=-9,c=9,d=-9;for(const q of pt){V.set(q[0],2,q[1]).project(cam);a=Math.min(a,V.x);b=Math.max(b,V.x);c=Math.min(c,V.y);d=Math.max(d,V.y)}return[a,b,c,d]};
 let lo=500,hi=15000;for(let i=0;i<22;i++){dist=(lo+hi)/2;let e;for(let k=0;k<4;k++){aim(1,0,0);e=ext();const u=fwd(),m=((e[2]+e[3])/2+(inset-insB)/vh)*dist*Math.tan(cam.fov*Math.PI/360)/Math.sin(pitch);base[0]+=u[0]*m;base[1]+=u[1]*m}aim(1,0,0);e=ext();if(e[0]<-.985||e[1]>.985||e[2]<-.98+2*insB/vh||e[3]>.97-2*inset/vh)lo=dist;else hi=dist}dist=hi/MK;clampPan()}/* zoom 1/MK bütün haritayı gösterir, böylece aynı sayı eski haritadaki yakınlığı verir */
function clampPan(){zoom=cl(zoom,1/MK,19);const k=(1-1/MK/zoom)*MK;pan[0]=cl(pan[0],-541*k,541*k);const k2=(1-tall()/MK/zoom)*MK;pan[1]=cl(pan[1],-841*k2,841*k2);aim()}
let tgt=null,vel=[0,0],vT=0;/* tgt: uçulacak yer, vel: parmak kalkınca süren kayma */
function glide(dt){if(tgt){const k=1-Math.exp(-dt*6.5);zoom=mix(zoom,tgt[2],k);pan[0]=mix(pan[0],tgt[0],k);pan[1]=mix(pan[1],tgt[1],k);if(Math.hypot(pan[0]-tgt[0],pan[1]-tgt[1])<1.5&&Math.abs(zoom-tgt[2])<.02||(tgt[3]-=dt)<0)tgt=null;clampPan()}
 else if(vT&&Math.hypot(...vel)>4){pan[0]+=vel[0]*dt;pan[1]+=vel[1]*dt;const k=Math.exp(-dt*4.6);vel[0]*=k;vel[1]*=k;clampPan()}else vT=0}
const pick=(X,Y)=>{V.set(X/vw*2-1,1-Y/vh*2,.5).unproject(cam).sub(cam.position).normalize();const o=cam.position;let t=(o.y-45)/-V.y,p=t;for(let i=0;i<220;i++){const a=o.x+V.x*t,b=o.z+V.z*t,y=o.y+V.y*t;if(y<Math.max(0,hAt(a,b))){let l=p,h=t;for(let k=0;k<8;k++){const m=(l+h)/2;o.y+V.y*m<Math.max(0,hAt(o.x+V.x*m,o.z+V.z*m))?h=m:l=m}t=h;break}p=t;t+=1.2}return[o.x+V.x*t,o.z+V.z*t]};
const project=(a,b,h=0)=>{V.set(a,gY(a,b)+h,b).project(cam);return[(V.x+1)/2*vw,(1-V.y)/2*vh]};
const scaleAt=(a,b)=>{V.set(a,3,b);return vh/(2*Math.tan(cam.fov*Math.PI/360)*V.distanceTo(cam.position))};
function light(){const[ux,uz]=fwd(),rx=-uz,rz=ux;/* güneş ekranın sol üstünde */
 const c0=Math.cos(sunA),s0=Math.sin(sunA),lx=-rx*.78+ux*.34,lz=-rz*.78+uz*.34,s=V.set(lx*c0-lz*s0,sunH,lx*s0+lz*c0).normalize();uSun.value.copy(s);const r=Math.min(1000*MK,975/zoom*1.12+18),k=sun.shadow.camera,q=r/1024,sx=Math.round((base[0]+pan[0])/q)*q,sz=Math.round((base[1]+pan[1])/q)*q;sun.target.position.set(sx,0,sz);const sd=Math.max(1600,r*1.07);sun.position.set(sx+s.x*sd,s.y*sd,sz+s.z*sd);
 if(k.right!=r){k.left=k.bottom=-r;k.right=k.top=r;k.near=40;k.far=3350*Math.max(1,r/1500);k.updateProjectionMatrix()}}

/* ---------- son işlem: ışık parlaması, renk, keskinlik. Yavaş telefonda kapanır ---------- */
const post=(()=>{try{const HF={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false};const A=new RTC(4,4,{...HF,samples:4,resolveDepthBuffer:false}),B=new RTC(4,4,{...HF,depthBuffer:false}),D=new RTC(4,4,{...HF,depthBuffer:false}),cm=new T.OrthographicCamera(-1,1,1,-1,0,1),
 vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',mk=(uniforms,f)=>new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false,toneMapped:false}),
 br=mk({t:{value:null},p:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 p;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(.85,1.9,l);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}'),
 bl=mk({t:{value:null},d:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}'),
 fi=mk({t:{value:null},b:{value:null},p:{value:new T.Vector2()},n:uNt,tm:uT},`uniform sampler2D t,b;uniform vec2 p;uniform float n,tm;
vec3 aces(vec3 v){v*=.95/.6;v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec3 c=texture2D(t,u).rgb;vec3 s=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;
c=max(c+clamp(c-s,-.12,.12)*.48,0.);c+=texture2D(b,u).rgb*(.42+.35*n);vec2 vg=u-.5;c*=1.05-.42*dot(vg,vg);c=aces(c*1.42);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.0);c=mix(c,c*c*(3.-2.*c),.22);c+=mix(vec3(-.010,.002,.016),vec3(.014,.007,-.012),smoothstep(.1,.75,l));
c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`),
 q1=new T.Mesh(new T.PlaneGeometry(2,2),br),sc=new T.Scene();q1.frustumCulled=false;sc.add(q1);let w=0,h=0;const V2=new T.Vector2();
 const pass=(m,to)=>{q1.material=m;R.setRenderTarget(to);R.render(sc,cm)};
 return()=>{R.getDrawingBufferSize(V2);if(V2.x!=w||V2.y!=h){w=V2.x;h=V2.y;A.setSize(w,h);const a=Math.max(2,w>>2),b=Math.max(2,h>>2);B.setSize(a,b);D.setSize(a,b);br.uniforms.p.value.set(1/w,1/h);fi.uniforms.p.value.set(1/w,1/h)}
  R.setRenderTarget(A);R.render(scene,cam);const sh=R.shadowMap.enabled;R.shadowMap.enabled=false;br.uniforms.t.value=A.texture;pass(br,B);for(const k of[1,2.2,4]){bl.uniforms.t.value=B.texture;bl.uniforms.d.value.set(k*4/w,0);pass(bl,D);bl.uniforms.t.value=D.texture;bl.uniforms.d.value.set(0,k*4/h);pass(bl,B)}
  fi.uniforms.t.value=A.texture;fi.uniforms.b.value=B.texture;pass(fi,null);R.shadowMap.enabled=sh}}catch(e){console.warn('son işlem yok',e);return null}})();

/* ---------- her kare ---------- */
const st=new Map,M4=new T.Matrix4(),Q=new T.Quaternion(),Q2=new T.Quaternion(),UP=new T.Vector3(0,1,0),AX=new T.Vector3(1,0,0),AZ=new T.Vector3(0,0,1),ONE=new T.Vector3(),PV=new T.Vector3(),CO=new T.Color();let AS=1.12;
const RC=['#ff5a45','#5f86ff','#ffffff','#cf7bff','#ffc23a','#8bf04a','#ff8dbd','#4fe0ee'].map(c=>new T.Color(c)),SEL=new T.Color('#fff2b8');
/* bilgisayarda en üst kademe ekrandan sık çizilir, kenarlar ve dokular keskinleşir */
const fine=matchMedia('(pointer:fine)').matches&&R.capabilities.maxTextureSize>=8192,ratio=()=>Math.min(pr,Math.max(devicePixelRatio||1,fine&&!q?1.5:1));
const setQ=()=>{pr=[2,1.6,1.4,1.1][q];const z=q>1?1024:fine&&!q?4096:2048;if(sun.shadow.mapSize.x!=z){sun.shadow.mapSize.set(z,z);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true}R.setPixelRatio(ratio());R.setSize(vw,vh,false)};
/* yalnız dolu kısmı ekran kartına gönderir */
const send=m=>{for(const[a,k]of[[m.instanceMatrix,16],[m.userData.a,4]]){a.clearUpdateRanges();a.addUpdateRange(0,m.count*k);a.needsUpdate=true}};
const putI=(m,x,y,z,r,s,a,fall=0,ax=AX)=>{if(m.count>=m.instanceMatrix.count)return;const i=m.count++;Q.setFromAxisAngle(UP,r);if(fall)Q.multiply(Q2.setFromAxisAngle(ax,-fall));m.setMatrixAt(i,M4.compose(PV.set(x,y,z),Q,ONE.set(s,s,s)));m.userData.a.array.set(a,i*4)};
const U1={};let warm=[];let frame=0,q=0,qs=[],qw=40,FB=[0,0,0,0];
/* ekranın yerdeki izdüşümü: görünmeyen askerler hesaba katılmaz */
const frus=()=>{const c=[[0,0],[vw,0],[vw,vh],[0,vh]].map(([a,b])=>pick(a,b)),x=c.map(v=>v[0]),z=c.map(v=>v[1]);FB=[Math.min(...x)-30,Math.max(...x)+30,Math.min(...z)-30,Math.max(...z)+30]},seenAt=(a,b)=>a>FB[0]&&a<FB[1]&&b>FB[2]&&b<FB[3];
function render(S,dt,o){ctx.S=S;frame++;uZ.value=1.13/Math.sqrt(zoom);AS=mix(2.5,1.28,cl((zoom*.575-.575)/2.2));const still=o.calm;if(!still)uT.value+=dt;const gdt=o.running?dt*o.speed:0;
 /* yavaş telefonda çözünürlüğü düşür */
 if(o.running&&dt<.099){qs.push(dt);if(qs.length>=qw){const a=qs.sort((a,b)=>a-b)[qs.length>>1];qs=[];qw=60;if(a>.0235&&q<(aa?3:2)){q++;setQ();try{localStorage.setItem(Vk,q)}catch{}}}}
 if(warm.length&&frame%14==0){const[t,g,l]=warm.shift();kind(t,g,l)}
 for(const m of grass)m.visible=zoom>3.4&&q<2;{const l=zoom<(q>1?3:1.7)?1:0;if(l!=terL){terL=l;for(const m of terrain)m.geometry.setIndex(terI[l])}}{const c=zoom>(q>1?6:3.4)?2:zoom>1.9&&q<3?1:zoom>1.05?0:-1;/* -1: harita bütün görünürken ağaçlar iyice küçüktür, daha azı çizilir */if(c!==treeSh){treeSh=c;for(const m of trees)if(m.userData.lo){m.castShadow=c>0;m.geometry=c>1?m.userData.hi:m.userData.lo;m.count=Math.ceil(m.userData.n*(c>0?1:c?.56:.8))}}}daylight(S,o);defs(S,gdt,o);
 for(const k in kinds)kinds[k].count=0;for(const c of cars)c.count=0;marks.count=0;
 const live=new Set;frus();lods(S);const crowd=cl(1.25-ps.length/[1300,900,600,400][q],.12,1)*mix(.5,1,ss(.7,2.4,zoom));few=crowd;
 const al=o.al??1,ip=(a,b)=>a==null||Math.abs(a-b)>30?b:a+(b-a)*al;for(const u0 of S.u){const u=U1;u.x=ip(u0.px,u0.x);u.y=ip(u0.py,u0.y);u.id=u0.id;u.o=u0.o;u.t=u0.t;u.go=u0.go;u.cd=u0.cd;u.ax=u0.ax;u.ay=u0.ay;live.add(u.id);const g=ctx.age(u.o);let e=st.get(u.id);if(!e||e.o!=u.o||e.S!=S){e={id:u.id,x:u.x,y:u.y,r:u.o?Math.PI:0,w:0,ph:u.id*1.7,o:u.o,S,flip};e.r=u.o?0:Math.PI;st.set(u.id,e)}
  const dx=u.x-e.x,dy=u.y-e.y,mv=Math.hypot(dx,dy);e.x=u.x;e.y=u.y;let to=null;if(u.ax!=null&&u.cd>.0&&!u.go)to=Math.atan2(u.ax-u.x,u.ay-u.y);else if(u.go&&mv>.02&&mv<20)to=Math.atan2(dx,dy);
  if(to!=null){let d=(to-e.r)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;e.r+=d*Math.min(1,gdt*7)}
  e.w+=((u.go?1:0)-e.w)*Math.min(1,gdt*8);if(o.running)e.ph+=mv*(u.t==2&&g<3?.40:.66)/AS*1.2;e.t=u.t;e.g=g;if(gdt&&u.go&&mv<20&&(u.t>2||u.t==2&&g>2)){e.tr=(e.tr||0)+mv;if(e.tr>7){e.tr=0;if(zoom>2.4)stain(u.x,u.y,1,3.5*AS/1.12,26,e.r,4.4)}}
  const k0=u.t==3?2:0,h=!u.go&&u.cd-k0>.62?Math.sin((1+k0-u.cd)/.38*Math.PI):0,y=gY(u.x,u.y);{const w=afloat(u.x,u.y)?1:0;e.b=e.b==null?w:cl(e.b+(w?1:-1)*gdt*2.6)}if(!seenAt(u.x,u.y))continue;{const m=kind(u.t,g,lodAt(u.x,u.y)),a=[e.ph,still?0:e.w,h,u.o];if(e.b>0){sail(m,g,u.o,u.x,y,u.y,e.r,AS,a,e.b,u.id,still);if(gdt&&u.go&&e.b>.6)wake(u.x,u.y,e.r,g,AS*.8,gdt)}else putI(m,u.x,y,u.y,e.r,AS,a)}
  const m=marks,i=m.count;if(i<900){m.count++;M4.makeScale(AS/1.12,1,AS/1.12).setPosition(u.x,(e.b>0?Math.max(y,0):y)+.5,u.y);m.setMatrixAt(i,M4);m.setColorAt(i,o.sel&&o.sel.has(u.id)?SEL:RC[u.o])}
  if(gdt&&u.go&&Math.random()<gdt*(u.t==2?2.2:.5)*few&&y>.6)dust(u.x,u.y,1,u.t==2?.9:.6)}
 for(const[id,e]of st)if(!live.has(id)){st.delete(id);if(e.S==S&&e.t!=null){const burn=nukes.some(n=>n.t<1&&Math.hypot(n.x-e.x,n.z-e.y)<n.r);corpses.push({...e,t0:0,l0:e.b>.5?4.5:14,burn});if(e.b>.5){/* gemi batar */if(e.g>1)boom(e.x,4,e.y,1.1);else toss(e.x,3,e.y,7,15,[.16,.1,.05],1);spray(e.x,1,e.y,9,20,0,.5);for(let i=many(7);i>0;i--)puff(e.x+Rn()*9,.8,e.y+Rn()*9,{vy:5+Math.random()*5,l:1.2,a:.5,s0:2,s1:8,c:[.85,.92,.93]})}else if(e.t==3||e.t==4||e.t==2&&e.g>2){const y=gY(e.x,e.y);if(e.g>1){boom(e.x,y+3,e.y,1.35,{met:1});fires.push({x:e.x,y:y+2,z:e.y,s:1,t:0,l:13})}else{dust(e.x,e.y,8,1.3);toss(e.x,y+3,e.y,9,17,[.12,.075,.04],1.2);fires.push({x:e.x,y:y+1,z:e.y,s:.7,t:0,l:8})}if(fires.length>14)fires.shift()}else{dust(e.x,e.y,3);if(zoom>2.4)stain(e.x,e.y,2,7,30)}if(corpses.length>70)corpses.shift()}}
 corpses=corpses.filter(c=>{c.t0+=gdt;if(c.t0>c.l0||c.S!=S)return false;if(c.b>.5){if(seenAt(c.x,c.y)){const k=c.t0/c.l0;putI(kind('b',c.g,0),c.x,-.2-k*k*13*AS,c.y,c.r,AS*.8,[c.ph,0,0,c.o],Math.min(1.1,c.t0*.42),c.id%2?AZ:AX);if(gdt&&Math.random()<gdt*5*few)puff(c.x+Rn()*8,.5,c.y+Rn()*8,{l:1.5,a:.35,s0:1.5,s1:6,c:[.85,.92,.93]})}return true}const f=Math.min(1,c.t0/.7),mech=c.t>2||c.t==2&&c.g>2;if(seenAt(c.x,c.y))putI(kind(c.t,c.g,lodAt(c.x,c.y)),c.x,gY(c.x,c.y)-Math.max(0,c.t0-c.l0+2.4)*1.2-(mech?.3:0),c.y,c.r,AS,[c.ph,0,mech?0:-Math.max(.01,f),c.o+(c.burn||mech?8:0)]);return true});
 for(const v of S.v){const m=cars[ctx.age(v.o)>2?1:0],G=S.c.find(c=>c.id==(v.back?v.a:v.b))||v;{const vx=ip(v.px,v.x),vy=ip(v.py,v.y),to=v.wx!=null?Math.atan2(v.wx-v.x,v.wy-v.y):Math.atan2(G.x-v.x,G.y-v.y);let d=(to-(v.rr??to))%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;v.rr=(v.rr??to)+d*Math.min(1,dt*5);const w=afloat(vx,vy)?1:0,a=[(v.x+v.y)*.8,still||!o.running?0:1,0,v.o];v.fl=v.fl==null?w:cl(v.fl+(w?1:-1)*gdt*2.6);if(v.fl>0){const g=ctx.age(v.o);sail(m,g,v.o,vx,gY(vx,vy),vy,v.rr,1.1,a,v.fl,v.a+v.b,still);if(gdt&&v.fl>.6)wake(vx,vy,v.rr,g,.95,gdt)}else putI(m,vx,gY(vx,vy),vy,v.rr,.95,a)}}
 civ(S,dt,still);
 for(const m of[...Object.values(kinds),...cars]){m.visible=m.count>0;m.castShadow=zoom>1.5;if(m.count)send(m)}
 marks.visible=marks.count>0;marks.instanceMatrix.needsUpdate=true;marks.instanceColor.needsUpdate=true;
 /* yeni atışlar */
 for(const f of o.fx){if(seen.has(f))continue;seen.add(f);if(f.txt||f.ping||!f.nuke&&!seenAt(f.x,f.y)&&!(f.X!=null&&seenAt(f.X,f.Y)))continue;if(f.sg){const g=ctx.age(f.o),L=Math.hypot(f.X-f.x,f.Y-f.y)||1,dx=(f.X-f.x)/L,dz=(f.Y-f.y)/L,z0=f.y+6;if(g<2)shoot(f.x,z0,f.X,f.Y+6,{y0:gY(f.x,z0)+10,k:3,st:1,l:.9});else{muzzle(f.x+dx*7,gY(f.x,z0)+5,z0+dz*7,dx,dz,g==2?1.5:1.7,g==2);if(g>3)for(let i=0;i<4;i++)shoot(f.x+dx*3,z0+dz*3,f.X+(Math.random()-.5)*18,f.Y+6+(Math.random()-.5)*18,{y0:gY(f.x,z0)+7,k:4,l:.55+i*.12});else shoot(f.x+dx*7,z0+dz*7,f.X,f.Y+6,{y0:gY(f.x,z0)+5,k:3,l:.5})}continue}if(f.nuke){{const hy=f.nuke>1;nukes.push({x:f.x,z:f.y,t:0,hy,k:hy?1.75:1,r:(f.r||96)*1.15});clearTrees(f.x,f.y,hy?120:52);if(!still)flash(f.x,60,f.y,hy?520:300,[16,9,4],3)};continue}if(f.ruin){for(let i=0;i<4;i++)boom(f.x+(Math.random()-.5)*12,gY(f.x,f.y)+3+i*3,f.y+(Math.random()-.5)*12,.8);dust(f.x,f.y,10,1.8);continue}if(f.die)continue;if(f.blast){blastFx(f.x,f.y,1.5);shake=Math.max(shake,.7);continue}if(f.bomb){blastFx(f.x,f.y,.75);shake=Math.max(shake,.2);continue}if(f.crash){blastFx(f.x,f.y,.8,gY(f.x,f.y)+f.crash);continue}if(f.air){const n=5;for(let i=0;i<n;i++)puff(mix(f.x,f.X,i/n),gY(f.x,f.y)+2+mix(f.air,f.air2,i/n),mix(f.y,f.Y,i/n),{l:.08+i*.03,a:1,s0:1.6,s1:.8,c:[9,6,2],k:2});continue}if(f.air2){flakFx(f);continue}if(f.dk){defFire(f,ctx.age(f.o));continue}const town=S.c.find(c=>Math.abs(c.x-f.x)<.1&&Math.abs(c.y-16-f.y)<.1),g=ctx.age(f.o),L=Math.hypot(f.X-f.x,f.Y-f.y)||1,dx=(f.X-f.x)/L,dz=(f.Y-f.y)/L,x0=f.x,z0=town?town.y:f.y+6,x1=f.X,z1=town?f.Y:f.Y+6;
  if(town){const y=3.4+(town.wall?9:12);if(g<2)for(let i=0;i<3;i++)shoot(x0+dx*20+(i-1)*3,z0+dz*18,x1+(i-1)*2.5,z1+(i%2)*2,{y0:y,k:0});else{const s=town.cap?1.5:1.1;muzzle(x0+dx*22,y-2,z0+dz*20,dx,dz,s);shoot(x0+dx*22,z0+dz*20,x1,z1,{y0:y-2,k:g>3?2:1})}}
  else{const y=gY(x0,z0)+6.3,y1=gY(x1,z1),V=[[-3.5,2.3],[0,3.1],[3.5,2.4],[-1.8,-1.9],[1.9,-2.2]],/* mangadaki kişinin namlusu */at=i=>{const[a,b]=V[i%5];return[x0+(a*dz+b*dx)*.84*AS+dx*5.2,z0+(-a*dx+b*dz)*.84*AS+dz*5.2]},bang=(n,s,pw,tr)=>{n=Math.max(1,Math.round(n*few));for(let i=0,o=Math.random()*5|0;i<n;i++){const[a,b]=at(o+i);muzzle(a,y*1,b,dx,dz,s,pw);if(tr)shoot(a,b,x1+Rn()*9,z1+Rn()*9,{y0:y,y1:y1+1+Math.random()*4,k:5,l:Math.max(.06,L/tr),wait:i*.05})}};
   if(f.l>.2){if(g<2)for(let i=0;i<5;i++){const[a,b]=at(i);shoot(a-dx*4,b-dz*4,x1+Rn()*9,z1+Rn()*9,{k:0,y1:y1+(i%2?0:4)})}else if(g==2)bang(4,.5,1,520);else if(g==3)bang(5,.45,0,560);else{muzzle(x0+dx*6,y,z0+dz*6,dx,dz,.9);puff(x0-dx*5,y,z0-dz*5,{vx:-dx*16,vz:-dz*16,l:.9,a:.4,s0:2,s1:8,c:[.6,.58,.55]});shoot(x0+dx*6,z0+dz*6,x1,z1,{k:2})}}
   else if(g>2&&f.u==2){const r=g>3?11.5:5.5;muzzle(x0+dx*r,gY(x0,z0)+5,z0+dz*r,dx,dz,g>3?1.35:.7);shoot(x0+dx*r,z0+dz*r,x1+Rn()*5,z1+Rn()*5,{y0:gY(x0,z0)+5,y1:y1+2,k:g>3?1:5,l:Math.max(.08,L/480)})}
   else if(g>1&&f.u!=2)bang(g==2?3:3,g==2?.45:.38,g==2,540);
   else{const mx=mix(x0,x1,.6),mz=mix(z0,z1,.6);spray(mx,y1+6,mz,5,17,0,.17);puff(mx,y1+6,mz,{l:.09,a:.7,s0:1.2,s1:3,c:[4,3.4,2.2],k:2});dust(x1,z1,2,.8)}}}
 let n=0;shots=shots.filter(s=>{if(s.wait>0){s.wait-=gdt;return true}s.t+=gdt;const k=s.t/s.l;if(k>=1){if(s.k==5){if(Math.random()<.5){spray(s.c,s.y1,s.d,2,13,1,.22);puff(s.c,s.y1,s.d,{vy:4,l:.6,a:.4,s0:1,s1:3.6,c:DUSTc()})}else spray(s.c,s.y1,s.d,2,16,0,.15)}else if(s.st)thud(s.c,s.d,1);else if(s.k)boom(s.c,s.y1-2,s.d,[0,.85,1.05,1.75,1.2][s.k]);else{dust(s.c,s.d,1,.4);const y=gY(s.c,s.d);if(y>1){if(stuck.length>=200)stuck.shift();Q.setFromAxisAngle(UP,Math.atan2(s.c-s.a,s.d-s.b)+Rn()*.3);Q.multiply(Q2.setFromAxisAngle(AX,.75+Math.random()*.4));stuck.push({t:9,m:M4.compose(PV.set(s.c,y+1.6,s.d),Q,ONE.set(1,1,1)).clone()})}}return false}
  const L=Math.hypot(s.a-s.c,s.b-s.d),ar=L*(s.k==2||s.k==1?.02:s.k==5?0:.16),x=mix(s.a,s.c,k),z=mix(s.b,s.d,k),y=mix(s.y0,s.y1,k)+4*ar*k*(1-k);
  if(s.st){if(gdt)puff(x,y,z,{l:.5,a:.22,s0:1,s1:2.6,c:[.5,.46,.4]});streak(x-(s.c-s.a)/L*.7,y,z-(s.d-s.b)/L*.7,x+(s.c-s.a)/L*.7,y,z+(s.d-s.b)/L*.7,.16,.145,.13,1,1.1,1)}
  else if(s.k>2&&s.k<5){puff(x,y,z,{l:.09,a:1,s0:s.k==3?4.4:3,s1:2,c:[4,1.8,.5],k:2});puff(x,y,z,{l:.8,a:.4,s0:2,s1:6,c:s.k==3?[.25,.23,.21]:[.8,.8,.78]})}
  else if(s.k==5||s.k==1){const e=Math.min(k,(s.k==1?13:10)/Math.max(1,L)),u=k-e;streak(mix(s.a,s.c,u),mix(s.y0,s.y1,u),mix(s.b,s.d,u),x,y,z,...(s.k==1?[7,2.9,.7,1]:[6,3.4,1.1,.8]),s.k==1?.24:.13)}
  else if(s.k){puff(x,y,z,{l:.07,a:1,s0:3,s1:1,c:[7,3.5,1],k:2});if(s.k==2)puff(x,y,z,{l:.6,a:.35,s0:1.4,s1:4,c:[.6,.6,.58]})}
  else if(n<200){Q.setFromAxisAngle(UP,Math.atan2(s.c-s.a,s.d-s.b));Q.multiply(Q2.setFromAxisAngle(AX,-Math.atan2((s.y1-s.y0)+4*ar*(1-2*k),L)));arrowM.setMatrixAt(n++,M4.compose(PV.set(x,y,z),Q,ONE.set(1,1,1)))}return true});stuck=stuck.filter(a=>{a.t-=gdt;if(a.t<=0||n>=420)return false;arrowM.setMatrixAt(n++,a.m);return true});arrowM.count=n;arrowM.visible=n>0;arrowM.instanceMatrix.needsUpdate=true;
 /* baca dumanı, yanan şehirler */
 if(!still)for(const c of S.c){const t=towns.get(c.id);if(!t)continue;for(const s of t.m.userData.smoke)if(Math.random()<dt*(s[3]||2.6))smokeAt(c.x+s[0],3.3+s[1],c.y+s[2],s[4]||.22,s[4]>.3?.45:.9);
  if(c.hp<.72&&gdt&&(!ctx.dead(c)||c.ash-S.time>40)){const b=(1-c.hp)*7;if(Math.random()<gdt*b*2.4){const a=(c.id*2.1+(Math.random()*4|0)*1.7),r=13;const x=c.x+Math.cos(a)*r,z=c.y+Math.sin(a)*r;flame(x+Math.random()*2,8+Math.random()*2,z,1.25);if(Math.random()<.3)flash(x,12,z,40,[1.8,.75,.2],.18);if(Math.random()<.5)puff(x,11,z,{vx:2.4,vy:8,vz:-1,l:3.4+Math.random()*2,a:.7,s0:4,s1:19,c:[.075,.07,.066]})}}}
 rockets(S,gdt,still);planesDraw(S,gdt,al);alive(S,dt,still);
 let i=0;for(let k=ps.length-1;k>=0;k--){const p=ps[k];p.t+=o.running||p.k==0?dt*(o.running?o.speed:.6):0;if(p.t>=p.l){ps.splice(k,1);continue}}
 for(const p of ps){const f=p.t/p.l,d=dt*(o.running?o.speed:.6);p.x+=p.vx*d;p.y+=p.vy*d;p.z+=p.vz*d;p.vx*=1-d*.9;p.vz*=1-d*.9;pP[i*3]=p.x;pP[i*3+1]=p.y;pP[i*3+2]=p.z;pC.set([p.c[0],p.c[1],p.c[2],p.a*(p.k==2?1-f:Math.min(1,f*14+(p.k?.5:0))*(1-f*f))],i*4);pS[i*4]=mix(p.s0,p.s1,Math.sqrt(f));pS[i*4+1]=p.k;pS[i*4+2]=f;pS[i*4+3]=p.r;i++}
 pg.setDrawRange(0,i);for(const k in pg.attributes)pg.attributes[k].needsUpdate=true;uPx.value=vh*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360));
 const c=S.c.find(c=>c.id==o.city);selRing.visible=!!c&&c.o==0;if(selRing.visible){const k=c.cap?1.12:.98;selRing.position.set(c.x,4.1,c.y);selRing.scale.set(k,1,k*.95)}
 glide(dt);light();if(shake>.01&&!still){aim();const a=shake*5/zoom;cam.position.x+=(Math.random()-.5)*a;cam.position.z+=(Math.random()-.5)*a;cam.updateMatrixWorld();shake*=Math.pow(.25,dt)}else if(shake){shake=0;aim()}/* uzaktan bakınca asker gölgesi yoktur: kamera ve gök durgunsa gölgeler seyrek yenilenir */{const go=zoom>1.5||eyeN!=eye0||plM.size||S.b.length;eye0=eyeN;if(frame<3||frame%(go?q>1?3:2:6)==1)sun.shadow.needsUpdate=true}lights(gdt);battle(gdt);R.info.reset();if(post&&(q<2||!aa))post();else R.render(scene,cam)}

/* ---------- düğmelerdeki asker resimleri ---------- */
function icons(cs,g){for(const v of uFl.value)v.w=0;const s=new T.Scene(),c=new T.PerspectiveCamera(24,1,1,200),L=new T.DirectionalLight('#fff3dc',3.6);L.position.set(-6,9,8);s.add(L,new T.HemisphereLight('#cfe0ee','#6b6450',1.5));s.environment=scene.environment;s.environmentIntensity=.6;
 const z=R.getPixelRatio();R.setPixelRatio(1);R.setSize(448,384,false);
 cs.forEach((cv,t)=>{const m=inst(soldier(t,g,0),uMat,1);if(t>2)m.geometry.scale(.9,.9,.9);scene.remove(m);s.add(m);putI(m,0,0,0,.65,1,[0,0,0,0]);m.instanceMatrix.needsUpdate=m.userData.a.needsUpdate=true;const v=t>2||t==2&&g>2;c.aspect=cv.width/cv.height;c.updateProjectionMatrix();c.position.set(0,v?15:11,v?41:40);c.lookAt(0,v?3:t==2?6.3:5.9,0);c.updateMatrixWorld();R.setClearColor(0,0);R.render(s,c);const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';x.drawImage(canvas,0,0,cv.width,cv.height);s.remove(m);m.geometry.dispose();m.dispose()});
 R.setPixelRatio(z);R.setSize(vw,vh,false)}

let lost=false;canvas.addEventListener('webglcontextlost',()=>lost=true);canvas.addEventListener('webglcontextrestored',()=>lost=false);
q=q0;setQ();
/* maçtaki ülkelerin renkleri (rk: renk numaraları) ve bayrakları (ul). Renkle üretilmiş modeller yeniden yapılır */
const PAL=[TC.slice(0,8),RC.slice(),uTeam.value.slice(),uDye.value.slice()];let rkK='';
function renk(rk,ul){flagDraw(ul);const k=rk.join();if(k==rkK)return;rkK=k;[TC,RC,uTeam.value,uDye.value].forEach((a,i)=>{for(let o=0;o<8;o++)a[o]=PAL[i][rk[o]]});
 clearDefs();for(const[,t]of towns){scene.remove(t.m);t.m.geometry.dispose()}towns.clear();for(const[,e]of plM)scene.remove(e.m);plM.clear();for(const q of[defG,plG])for(const i in q)delete q[i]}
return{
 renk,get kalite(){return q},setMap(o){const k0=ctx?.M?.kara;ctx={...ctx,...o};if(!!k0!=!!ctx.M.kara&&vw>1){turn();fit()}land();plant();bridge();ps.length=0;shots=[];corpses=[];stuck=[];decal=[];bits=[];tongues=[];chunks=[];fires=[];flashes=[];nukes=[];st.clear();clearDefs()},
 refresh(S){ctx.S=S;cities();territory();warm=[];const L=S.p.filter(p=>!p.out).map(p=>p.age),W0=new Set([...L,...L.map(a=>Math.min(4,a+1))]);for(const g of W0)for(let t=0;t<5;t++)for(const l of[2,1,0])if(!kinds[t+'_'+g+l])warm.push([t,g,l]);if(ctx.M.br.some(q=>q.sea)||ctx.M.river)for(const g of W0)if(!kinds['b_'+g+0])warm.push(['b',g,0])},
 resize(w,h,top=0,bot=0){inset=top;insB=bot;vw=w;vh=h;turn();R.setPixelRatio(ratio());R.setSize(w,h,false);fit()},
 render(...a){if(!lost)render(...a)},pick,project,scaleAt,icons,
 get zoom(){return zoom},get eye(){return eyeN},get busy(){return warm.length>0||!!tgt||vT>0},zmin:1/MK,
 /* ekrandaki bir noktayı sabit tutarak yakınlaş, sonra kaydır */
 zoomAt(k,X,Y){tgt=null;vel=[0,0];const a=pick(X,Y);zoom=cl(zoom*k,1/MK,19);clampPan();const b=pick(X,Y);pan[0]+=a[0]-b[0];pan[1]+=a[1]-b[1];clampPan()},
 drag(X0,Y0,X1,Y1,keep){tgt=null;const a=pick(X0,Y0),b=pick(X1,Y1),t=performance.now(),h=Math.max(8,t-(this.t0||0))/1000;this.t0=t;pan[0]+=a[0]-b[0];pan[1]+=a[1]-b[1];if(keep){const k=Math.min(1,h*22),m=1500/zoom;vel[0]=mix(vel[0],cl((a[0]-b[0])/h,-m,m),k);vel[1]=mix(vel[1],cl((a[1]-b[1])/h,-m,m),k)}clampPan()},
 halt(){tgt=null;vel=[0,0];vT=0},release(){if(performance.now()-(this.t0||0)<70)vT=1},fly(a,b,z=zoom){vel=[0,0];tgt=[a-base[0],b-base[1],z,1.6]},
 look(a,b,z){tgt=null;vel=[0,0];zoom=z;clampPan();pan=[a-base[0],b-base[1]];clampPan()},reset(){zoom=1/MK;pan=[0,0];aim()},info:()=>R.info.render,parts:()=>{const t=m=>(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);return{agac:trees.reduce((n,m)=>n+t(m),0)|0,sehir:[...towns.values()].reduce((n,e)=>n+t(e.m),0)|0,arazi:terrain.reduce((n,m)=>n+t(m),0)|0,asker:Object.values(kinds).reduce((n,m)=>n+t(m),0)|0}}}
};
