/* Çağ ve Sınır: üç boyutlu görüntü.
   Oyun kuralları index.html içindedir, bu dosya yalnızca çizer.
   three.min.js yüklenemezse veya telefon WebGL desteklemezse oyun eski iki boyutlu çizimle devam eder.
   Bölümler: gürültü, geometri kalemi, arazi, deniz, ağaçlar, şehirler, askerler, parçacıklar, kamera. */
window.Grafik=function(canvas,K){
'use strict';
const T=THREE,W=640,H=1000,CX=W/2,CY=H/2,TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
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
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
const uN={value:noiseTex};

/* ---------- ışık ---------- */
const sun=new T.DirectionalLight('#fff0d2',3.5),hemi=new T.HemisphereLight('#bcd6ee','#6d6a48',.95);scene.add(sun,sun.target,hemi);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;sun.shadow.radius=2;sun.shadow.autoUpdate=false;
{const s=new T.Scene(),g=new T.SphereGeometry(50,24,16),m=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.75,.82,.88),vec3(.2,.4,.75),smoothstep(0.,.8,h));c=mix(c,vec3(.17,.17,.11),smoothstep(.02,-.12,h));c+=vec3(9.,7.4,5.)*pow(max(dot(p,normalize(vec3(-.6,.7,-.35))),0.),90.);gl_FragColor=vec4(c,1.);}'});
 s.add(new T.Mesh(g,m));const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(s,.02).texture;scene.environmentIntensity=.42;pm.dispose();g.dispose();m.dispose()}

/* ---------- geometri kalemi: köşe renkli, malzeme numaralı parçalar ---------- */
const C=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k)),shade=(a,k)=>a.map(v=>v*k);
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
  geo(units){const g=new T.BufferGeometry(),F=(q,k)=>new T.Float32BufferAttribute(q,k);g.setAttribute('position',F(p,3));g.setAttribute('normal',F(n,3));g.setAttribute('color',F(col,3));if(units){g.setAttribute('aPart',F(part,4));g.setAttribute('aMan',F(man,4))}else{g.setAttribute('uv',F(uv,2));g.setAttribute('aMat',F(mt,1))}return g}
 };return o}

/* ---------- arazi ---------- */
const E0=-70,GS=3,GW=261,GH=381;/* -70..710 x -70..1070 */
const HG=new Float32Array(GW*GH);let ctx=null,terrain=null;
const hAt=(a,b)=>{let u=cl((a-E0)/GS,0,GW-1.001),v=cl((b-E0)/GS,0,GH-1.001);const i=u|0,j=v|0,n=j*GW+i;u-=i;v-=j;return mix(mix(HG[n],HG[n+1],u),mix(HG[n+GW],HG[n+GW+1],u),v)};
const gY=(a,b)=>Math.max(-1.2,hAt(a,b));
const hTex=new T.DataTexture(new Uint8Array(GW*GH*4),GW,GH,T.RGBAFormat);hTex.magFilter=hTex.minFilter=T.LinearFilter;
const spl=document.createElement('canvas');spl.width=W*2;spl.height=H*2;const splTex=new T.CanvasTexture(spl);splTex.flipY=false;splTex.anisotropy=4;
const TW=W/2,TH=H/2,terD=new Uint8Array(TW*TH*4),terTex=new T.DataTexture(terD,TW,TH,T.RGBAFormat);terTex.magFilter=terTex.minFilter=T.LinearFilter;
const uTeam=[{value:new T.Color('#d8321f')},{value:new T.Color('#2448d8')}];
const terMat=new T.MeshStandardMaterial({roughness:1,metalness:0});
terMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN,uT,uS:{value:splTex},uTr:{value:terTex},uA:uTeam[0],uB:uTeam[1],uZ});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vG=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec3 vG;uniform sampler2D uN,uS,uTr;uniform float uT,uZ;uniform vec3 uA,uB;float gR,gB;`)
 .replace('#include <map_fragment>',`
vec2 p=vW.xz;vec4 n1=texture2D(uN,p/310.),n2=texture2D(uN,p/83.+.37),n3=texture2D(uN,p/21.),n4=texture2D(uN,p/6.3+.11);
float h=vW.y,sl=1.-normalize(vG).y;vec2 q=vec2(p.x/640.,p.y/1000.);vec4 sp=texture2D(uS,q);
float inn=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);sp*=inn;
float m=n2.r*.6+n3.r*.4;
vec3 g=mix(vec3(.085,.145,.030),vec3(.175,.205,.052),smoothstep(.3,.7,n1.r*.65+n2.b*.35));
g=mix(g,vec3(.30,.255,.10),smoothstep(.56,.82,n1.b*.6+n2.r*.4)*.65);
g*=.62+.5*n3.g+.32*n4.g;
g=mix(g,vec3(.045,.068,.020)*(.6+.8*n3.g),sp.g*.85);
vec3 dirt=mix(vec3(.30,.215,.125),vec3(.40,.31,.19),n3.r)*(.65+.6*n4.g);
g=mix(g,dirt,smoothstep(.25,.62,sp.r+(m-.5)*.5));
vec3 rock=mix(vec3(.16,.145,.125),vec3(.34,.31,.27),n3.r*.6+n4.r*.4)*(.6+.7*texture2D(uN,vec2(p.x/40.,h/9.)).g);
float rk=smoothstep(.13,.30,sl+(m-.5)*.16+smoothstep(9.,19.,h)*.14);g=mix(g,rock,rk);
float sn=smoothstep(25.,30.,h+(m-.5)*11.-sl*8.);g=mix(g,vec3(.86,.90,.95),sn);
vec3 sand=mix(vec3(.60,.49,.31),vec3(.72,.61,.42),n3.r)*(.82+.3*n4.g);float sd=smoothstep(2.3,1.1,h+(n2.r-.5)*1.6);g=mix(g,sand,sd);
g=mix(g,g*vec3(.50,.47,.43),smoothstep(.55,.05,h));
g=mix(g,vec3(.05,.12,.11),smoothstep(-.6,-7.,h));
vec4 tr=texture2D(uTr,q)*inn;float land=smoothstep(.1,.9,h);
float fa=tr.r-.5,fb=tr.g-.5;
float la=smoothstep(.0,.012*uZ,fa)*smoothstep(.034*uZ,.022*uZ,fa),lb=smoothstep(.0,.012*uZ,fb)*smoothstep(.034*uZ,.022*uZ,fb);
float ga=smoothstep(.0,.02,fa)*(.35+.65*exp(-max(fa,0.)*7.)),gb=smoothstep(.0,.02,fb)*(.35+.65*exp(-max(fb,0.)*7.));
g=mix(g,uA*.6,ga*.34*land);g=mix(g,uB*.6,gb*.34*land);
g=mix(g,uA,la*.88*land);g=mix(g,uB,lb*.88*land);
g=mix(g,vec3(.035,.030,.027)*(.5+1.2*n3.r),tr.b*.93);
g*=.86+.28*smoothstep(.35,.65,texture2D(uN,p/520.+vec2(uT*.0035,uT*.002)).r);
diffuseColor.rgb=g;gR=mix(.96,.6,max(sn*.6,smoothstep(.5,.0,h)));gB=(1.-sn*.7)*(1.-sd*.6)*(.5+rk*.35);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
 .replace('#include <normal_fragment_maps>',`{vec2 e=vec2(.35,0.);float b0=texture2D(uN,p/21.).r*2.+texture2D(uN,p/6.3).g*.7,bx=texture2D(uN,(p+e)/21.).r*2.+texture2D(uN,(p+e)/6.3).g*.7,bz=texture2D(uN,(p+e.yx)/21.).r*2.+texture2D(uN,(p+e.yx)/6.3).g*.7;
normal=normalize(normal-mat3(viewMatrix)*vec3(bx-b0,0.,bz-b0)*gB*1.5);}`)};

function coastR(coast){const t=new Float32Array(720);for(let k=0;k<720;k++){const a=k/720*TAU,dx=Math.cos(a),dy=Math.sin(a);let best=400;for(let i=0;i<coast.length;i++){const A=coast[i],B=coast[(i+1)%coast.length],x0=A[0]-CX,y0=A[1]-CY,ex=B[0]-A[0],ey=B[1]-A[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-6)continue;const r=(x0*ey-y0*ex)/den,s=(x0*dy-y0*dx)/den;if(r>0&&s>=-.01&&s<=1.01){best=r;break}}t[k]=best}
 return(a,b)=>{let v=(Math.atan2(b-CY,a-CX)/TAU+1)%1*720;const i=v|0;v-=i;return mix(t[i],t[(i+1)%720],v)}}

function land(){const{coast,scenery,M,SITES,ROADS,riverY}=ctx,cr=coastR(coast),mt=scenery.filter(s=>s[2]==2),sd=ctx.no*50;
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const a=E0+i*GS,b=E0+j*GS;let s=cr(a,b)-Math.hypot(a-CX,b-CY);s*=.82;s+=(fbm(a/26,b/26,3,0,3)-.5)*13;
  let h=s<0?Math.max(-17,s*.42):s<9?s*.17:1.53+2.6*ss(9,34,s);
  h+=(fbm(a/62+sd,b/62,3,0,21)-.45)*9*ss(16,70,s);h=mix(h,Math.max(h,3+(h-3)*.12),ss(18,40,s));
  let m=0,m2=0;const wx=(fbm(a/17,b/17,3,0,71)-.5)*20,wy=(fbm(a/17,b/17,3,0,83)-.5)*20;for(const q of mt){const dx=a-q[0]+wx,dy=b-q[1]-1+wy,r=25+5*q[3],d=dx*dx+dy*dy;if(d<r*r){const v=q[3]*Math.pow(1-Math.sqrt(d)/r,1.45);if(v>m){m2=m;m=v}else if(v>m2)m2=v}}
  if(m>0){m=Math.min(1.35,m+m2*.35);h+=33*m*(.36+.95*ridge(a/21+sd,b/21,4,40))}
  if(M.river){const d=Math.abs(b-riverY(a)+(fbm(a/18,b/18,2,0,60)-.5)*5),w=ss(17,8,d)*ss(42,50,Math.hypot(a-CX,b-CY));h=mix(h,Math.min(h,-3.6),w)}
  let c=0;for(const q of SITES){const d=Math.hypot(q[0]-a,q[1]-b);if(d<66)c=Math.max(c,ss(65,50,d))}
  if(M.river&&c)c*=1-ss(17,8,Math.abs(b-riverY(a)))*ss(42,50,Math.hypot(a-CX,b-CY));
  h=mix(h,3.4,c);
  /* nehir Köprühan'ın iki yanından sığ geçitlerle dolanır */
  if(M.river){const d=Math.hypot(a-CX,b-CY);h=mix(h,Math.min(h,-1.5),ss(7,2.5,Math.abs(d-47)))}
  HG[j*GW+i]=h}
 for(let i=0;i<GW*GH;i++){hTex.image.data[i*4]=255*cl((HG[i]+18)/36);hTex.image.data[i*4+3]=255}hTex.needsUpdate=true;
 if(!terrain){const g=new T.BufferGeometry(),ix=new Uint32Array((GW-1)*(GH-1)*6);let k=0;for(let j=0;j<GH-1;j++)for(let i=0;i<GW-1;i++){const n=j*GW+i;ix[k++]=n;ix[k++]=n+GW;ix[k++]=n+1;ix[k++]=n+1;ix[k++]=n+GW;ix[k++]=n+GW+1}
  g.setIndex(new T.BufferAttribute(ix,1));g.setAttribute('position',new T.BufferAttribute(new Float32Array(GW*GH*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(GW*GH*3),3));
  terrain=new T.Mesh(g,terMat);terrain.receiveShadow=terrain.castShadow=true;terrain.frustumCulled=false;scene.add(terrain)}
 const p=terrain.geometry.attributes.position,n=terrain.geometry.attributes.normal;
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i,x0=HG[k-(i?1:0)],x1=HG[k+(i<GW-1?1:0)],z0=HG[k-(j?GW:0)],z1=HG[k+(j<GH-1?GW:0)],dx=(x0-x1)/(2*GS),dz=(z0-z1)/(2*GS),l=Math.hypot(dx,1,dz);p.array.set([E0+i*GS,HG[k],E0+j*GS],k*3);n.array.set([dx/l,1/l,dz/l],k*3)}
 p.needsUpdate=n.needsUpdate=true;
 /* yol, orman tabanı ve şehir toprağı */
 const c=spl.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,spl.width,spl.height);c.scale(2,2);c.globalCompositeOperation='lighter';c.lineCap='round';
 const spot=(a,b,r,q,k)=>{const g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,`rgba(${q},${k})`);g.addColorStop(.6,`rgba(${q},${k*.8})`);g.addColorStop(1,`rgba(${q},0)`);c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2)};
 for(const s of scenery)if(s[2]==1)spot(s[0],s[1],19,'0,255,0',.55);
 for(const[a,b]of ROADS){const A=SITES[a],B=SITES[b],L=Math.hypot(B[0]-A[0],B[1]-A[1]),N=L/6|0;for(const[w,k]of[[7,.35],[3.6,.6]]){c.strokeStyle=`rgba(255,0,0,${k})`;c.lineWidth=w;c.beginPath();for(let i=0;i<=N;i++){const t=i/N,cx=(A[0]+B[0])/2+(a%2?14:-14),cy=(A[1]+B[1])/2,x=(1-t)*(1-t)*A[0]+2*t*(1-t)*cx+t*t*B[0]+(fbm(i/4,a*9+b,2)-.5)*9*Math.sin(t*Math.PI),y=(1-t)*(1-t)*A[1]+2*t*(1-t)*cy+t*t*B[1]+(fbm(i/4,a*7+b+50,2)-.5)*9*Math.sin(t*Math.PI);i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
 for(const s of SITES)spot(s[0],s[1],34,'255,0,0',.95);splTex.needsUpdate=true}

function territory(){const S=ctx.S,cs=[...S.c,...S.d.filter(d=>d.k=='fort'&&d.b>=1)].map(c=>[c.x,c.y,1/ctx.rad(c),c.o]),ash=S.c.filter(c=>ctx.dead(c));
 for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){const a=i*2+1,b=j*2+1,m=[1,1,1];for(const c of cs){const d=Math.hypot(c[0]-a,c[1]-b)*c[2];if(d<m[c[3]])m[c[3]]=d}
  const k=(j*TW+i)*4,f=o=>127.5+255*cl(Math.min(1,m[1-o],m[2])-m[o],-.49,.49);terD[k]=f(0);terD[k+1]=f(1);let q=0;for(const c of ash)q=Math.max(q,ss(100,50,Math.hypot(c.x-a,c.y-b)+(vn(a/9,b/9)-.5)*26));terD[k+2]=255*q;terD[k+3]=255}terTex.needsUpdate=true}

/* ---------- deniz ---------- */
const sea=new T.Mesh(new T.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uN,uT,uH:{value:hTex},uC:uCam,uSun,uDay},
 vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`varying vec3 w;uniform sampler2D uN,uH;uniform float uT;uniform vec3 uC,uSun,uDay;
void main(){vec2 p=w.xz;vec2 q=(p+70.)/vec2(783.,1143.);float o=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
float h=mix(-17.,texture2D(uH,q).r*36.-18.,o),d=max(0.,-h);
vec2 a=p/47.+vec2(uT*.012,uT*.009),b=p/29.-vec2(uT*.014,-uT*.008),c=p/150.+vec2(uT*.004,0.);
float e=.008;
#define WV(o) (texture2D(uN,a+o).r+texture2D(uN,b+o).b*.8+texture2D(uN,c+o*.4).r*1.3)
float z=WV(vec2(0.));vec3 n=normalize(vec3((z-WV(vec2(e,0.)))*1.5,1.,(z-WV(vec2(0.,e)))*1.5));
vec3 v=normalize(uC-w),r=reflect(-v,n);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
vec3 deep=vec3(.006,.050,.085),mid=vec3(.012,.125,.155),sh=vec3(.075,.33,.30);
vec3 col=mix(sh,mid,smoothstep(.3,4.5,d));col=mix(col,deep,smoothstep(4.,15.,d));col*=.82+.36*texture2D(uN,p/420.).r;
col+=(z/3.1-.5)*.10*mid;col=mix(col,mix(vec3(.60,.74,.84),vec3(.22,.42,.70),clamp(r.y,0.,1.)),f*1.1);
col+=vec3(1.,.88,.66)*pow(max(dot(r,uSun),0.),170.)*1.3;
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
if(m==11){gR=.35;gM=.7;}
diffuseColor.rgb=c*(m==6?1.:g);}`)
 .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;').replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')};

/* ---------- ağaçlar, çalılar, kayalar ---------- */
const nMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95});
nMat.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uN=uN;
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D uN;').replace('#include <color_fragment>','#include <color_fragment>\nvec4 lf=texture2D(uN,vec2(vW.x+vW.z*.6,vW.y+vW.z*.5)/9.);diffuseColor.rgb*=.35+1.25*lf.g*lf.g*2.;').replace('#include <normal_fragment_maps>','normal=normalize(normal+(vec3(lf.g,lf.b,lf.r)-.5)*1.5);');
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float k=max(0.,transformed.y-2.)*.035;float f=instanceMatrix[3].x*.11+instanceMatrix[3].z*.07;transformed.x+=sin(uT*1.5+f)*k;transformed.z+=cos(uT*1.2+f*1.3)*k*.7;}vW=(instanceMatrix*vec4(transformed,1.)).xyz;')};
const leaf=C('#4e6d27'),leaf2=C('#64782c'),fir=C('#2c4a26'),bark=C('#5a4128'),rockC=C('#877e70');
const treeG=[
 Pen().tube([0,-1,0],[.2,4,0],.55,.32,bark,6).ball(0,6.2,0,2.9,2.5,2.8,leaf,8,5,-1,0,.5).ball(1.7,5,.9,1.9,1.6,1.8,leaf,7,4,-1,0,.5).ball(-1.6,5.3,-.7,2,1.7,1.9,shade(leaf,1.15),7,4,-1,0,.5).ball(.2,8,.3,1.8,1.5,1.8,shade(leaf,1.2),7,4,-1,0,.5).geo(),
 Pen().tube([0,-1,0],[-.2,4.5,0],.5,.28,bark,6).ball(0,6.6,0,2.2,3.2,2.2,leaf2,8,6,-1,0,.5).ball(-1,5.2,.9,1.6,1.7,1.6,leaf2,7,4,-1,0,.5).geo(),
 (()=>{const p=Pen().tube([0,-1,0],[0,3,0],.42,.3,bark,5);for(let i=0;i<4;i++){const y=1.6+i*2.05,r=2.7-i*.58;p.ball(0,y,0,r,2.9,r,fir,9,2,0,0,.35)}return p.geo()})(),
 Pen().ball(0,.4,0,1.5,1.1,1.4,leaf2,7,4,-1,0,.6).ball(1.2,.2,.6,1,.8,1,leaf,6,4,-1,0,.6).geo(),
 Pen().ball(0,.1,0,1.5,1.1,1.2,rockC,6,4,-1,0,.7).ball(1.5,0,.8,.8,.6,.8,rockC,5,4,-1,0,.7).geo()];
let trees=[],grass=null;const grassG=(()=>{const p=Pen();for(let i=0;i<5;i++){const a=i*2.4,x=Math.cos(a)*.7,z=Math.sin(a)*.7,c=i%2?C('#7d8f38'):C('#5f7a2a');p.tri([x-.16,-.2,z],[x+.16,-.2,z],[x*1.9,1.7+i%3*.4,z*1.9],c).tri([x+.16,-.2,z],[x-.16,-.2,z],[x*1.9,1.7+i%3*.4,z*1.9],c)}return p.geo()})();
function plant(){const{scenery,SITES}=ctx,L=[[],[],[],[],[]],c=spl.getContext('2d'),d=c.getImageData(0,0,spl.width,spl.height).data;seed=99+ctx.no*7;
 const free=(a,b,hi)=>{if(a<8||b<8||a>W-8||b>H-8)return false;const h=hAt(a,b);if(h<1.9||h>hi)return false;if(SITES.some(s=>Math.hypot(s[0]-a,s[1]-b)<(ctx.M.river?42:51)))return false;return d[((b*2|0)*spl.width+(a*2|0))*4]<70};
 const add=(k,a,b,s)=>L[k].push([a,b,s*(.8+rnd()*.45),rnd()*TAU]);
 for(const[a,b,k,z]of scenery){if(k==1){const f=vn(a/70,b/70,0,5)>.52?2:0;for(let i=0;i<6;i++){const r=11*Math.sqrt(rnd()),t=rnd()*TAU,x=a+r*Math.cos(t),y=b+r*Math.sin(t);if(free(x,y,16))add(rnd()<.8?f:1,x,y,z*.92)}for(let i=0;i<2;i++){const x=a+(rnd()-.5)*34,y=b+(rnd()-.5)*34;if(free(x,y,12))add(3,x,y,.9)}}
  else if(k==2){for(let i=0;i<4;i++){const t=rnd()*TAU,r=13+rnd()*11,x=a+r*Math.cos(t),y=b+r*Math.sin(t);if(free(x,y,12.5))add(rnd()<.7?2:4,x,y,.8)}}
  else{if(free(a,b,10))add(rnd()<.5?1:3,a,b,.9);const x=a+rnd()*30-15,y=b+rnd()*30-15;if(free(x,y,10))add(rnd()<.6?3:4,x,y,.8)}}
 for(let i=0;i<130;i++){const x=20+rnd()*(W-40),y=20+rnd()*(H-40);if(free(x,y,10))add([0,1,3,3,4][rnd()*5|0],x,y,.75)}
 const gr=[];for(let i=0;i<5200&&gr.length<2600;i++){const x=20+rnd()*(W-40),y=20+rnd()*(H-40);if(free(x,y,12)&&vn(x/33,y/33,0,8)>.42)gr.push([x,y,.6+rnd()*.7,rnd()*TAU])}L.push(gr);
 for(const m of trees){scene.remove(m);m.dispose()}const M=new T.Matrix4(),Q=new T.Quaternion(),U=new T.Vector3(0,1,0),V=new T.Vector3(),Sc=new T.Vector3(),col=new T.Color();
 trees=L.map((l,k)=>{const m=new T.InstancedMesh(k<5?treeG[k]:grassG,nMat,Math.max(1,l.length));m.count=l.length;l.forEach(([a,b,s,r],i)=>{M.compose(V.set(a,hAt(a,b)-.2,b),Q.setFromAxisAngle(U,r),Sc.set(s,s*(.9+rnd()*.25),s));m.setMatrixAt(i,M);const v=.8+rnd()*.45;m.setColorAt(i,col.setRGB(v*(.95+rnd()*.25),v,v*.92))});m.castShadow=k<5;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m});grass=trees[5]}

/* ---------- köprüler ---------- */
let bridges=null;
function bridge(){if(bridges){scene.remove(bridges);bridges.geometry.dispose();bridges=null}if(!ctx.M.river)return;const p=Pen(),st=C('#a3927a'),wd=C('#7c5a37');
 const span=(a,b,r,len)=>{p.at(a,b,r);const N=10,rise=len*.041,y=i=>3.1+rise*Math.sin(i/N*Math.PI),z=i=>(i/N-.5)*len;
  for(let i=0;i<N;i++){const A=y(i),B=y(i+1),z0=z(i),z1=z(i+1);p.quad([-5,A,z0],[-5,B,z1],[5,B,z1],[5,A,z0],wd,8);for(const s of[-5,5]){const q=s<0?[[s,-5,z0],[s,-5,z1],[s,B+1.3,z1],[s,A+1.3,z0]]:[[s,-5,z1],[s,-5,z0],[s,A+1.3,z0],[s,B+1.3,z1]];if(i%3==1)q[0][1]=q[1][1]=(A+B)/2-1.7;p.quad(...q,st,3);p.quad(q[1],q[0],q[3],q[2],st,3);const k=.45;p.quad([s-k,A+1.3,z0],[s-k,B+1.3,z1],[s+k,B+1.3,z1],[s+k,A+1.3,z0],shade(st,1.2))}}};
 for(const a of ctx.M.bridge)span(a,ctx.riverY(a),0,46);
 for(const[i,j]of ctx.ROADS){const A=ctx.SITES[i],B=ctx.SITES[j],cx=(A[0]+B[0])/2+(i%2?14:-14),cy=(A[1]+B[1])/2,q=t=>[(1-t)*(1-t)*A[0]+2*t*(1-t)*cx+t*t*B[0],(1-t)*(1-t)*A[1]+2*t*(1-t)*cy+t*t*B[1]];
  for(let t=0;t<1;t+=.01){const u=q(t),v=q(t+.01),f=e=>Math.hypot(e[0]-CX,e[1]-CY)-47;if(f(u)*f(v)<=0)span(u[0],u[1],Math.atan2(v[0]-u[0],v[1]-u[1]),24)}}
 bridges=new T.Mesh(p.geo(),bMat);bridges.castShadow=bridges.receiveShadow=true;scene.add(bridges)}

/* ---------- şehirler ---------- */
const TC=[C('#c22a1a'),C('#2546c4'),C('#8a8272')];
function town(c,g){const p=Pen(),K=c.cap?1.24:1,o=c.o,tc=TC[o];seed=31+c.id*977+g*13;const smoke=[];
 const pick=a=>a[rnd()*a.length|0],stone=C('#a89c86'),dark=C('#4a4038');
 const walls=[['#cdb591','#bfa27a','#d9c7a4'],['#cfc0a0','#bba888','#d8ccb2'],['#d9c8a3','#c9a98a','#dcd2bd'],['#8a4a38','#76402f','#9a6048'],['#b9b7b0','#a3a6a6','#c9c3b5']][g].map(C),
  roofs=[['#a8663c','#9c7a44','#b0713f'],['#6e4032','#5b4a40','#7d4a34'],['#a24a30','#8f4129','#ad5a38'],['#4d4a4a','#5a4a42','#65605c'],['#7d7f80','#8d8a84','#6b7072']][g].map(C);
 const roof=()=>o<2&&rnd()<.42?blend(pick(roofs),tc,.62):pick(roofs);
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
 p.at(0,0,0,K);const lim=C('#d6cbb2'),tr=o<2?blend(roofs[0],tc,.75):roofs[0];
 if(g==0){p.box(0,0,0,13,.7,9.5,lim,3).box(0,.7,0,12,.7,8.5,lim,3).box(0,1.4,0,8,5.6,5,C('#c9b48c'),3);for(const z of[-3.5,3.5])for(let i=-2;i<3;i++)p.tube([i*2.4,1.4,z],[i*2.4,7,z],.55,.45,lim,8);for(const s of[-4.8,4.8])for(const z of[-1.2,1.2])p.tube([s,1.4,z],[s,7,z],.55,.45,lim,8);p.box(0,7,0,11.4,.9,8.2,lim);p.gable(0,7.9,0,11.4,2.7,8.2,tr,lim,4,0,.4)}
 else if(g==1){p.box(0,0,0,9,12,8,stone,3);for(const s of[-1,1])for(const t of[-1,1]){p.tube([s*4.6,0,t*4],[s*4.6,14,t*4],1.8,1.7,stone,10,3);p.tube([s*4.6,14,t*4],[s*4.6,18.5,t*4],2.3,0,tr,10,4)}for(let i=-2;i<3;i++)for(const t of[-3.8,3.8])p.box(i*1.6,12,t,.9,1.1,.6,stone,3);p.box(0,12,0,5,3.4,4.4,stone,3).hip(0,15.4,0,5,4.4,4.4,tr)}
 else if(g==2){p.box(0,0,0,12,8,9,lim,1).box(0,8,0,12.7,.7,9.7,shade(lim,1.05)).box(0,8.7,0,8.4,2,7.6,lim,3);p.tube([0,10.7,0],[0,13,0],3.7,3.7,lim,14,1);p.ball(0,13,0,3.9,3.9,3.9,o<2?blend(C('#6f8f86'),tc,.5):C('#6f8f86'),14,7,0,11);p.tube([0,16.6,0],[0,18.6,0],.7,.6,lim,8);p.tube([0,18.6,0],[0,21,0],.75,0,C('#c49a3a'),8,11);for(const s of[-1,1]){p.box(s*5.6,0,3.6,2.7,13,2.7,lim,1);p.hip(s*5.6,13,3.6,2.7,4.4,2.7,tr)}}
 else if(g==3){const br=C('#7d4433');p.box(0,0,1,7,9.6,6,br,5).box(0,9.6,1,7.6,.6,6.6,lim);p.box(0,0,3.4,3.4,17,3.4,br,5).box(0,17,3.4,4,.6,4,lim).hip(0,17.6,3.4,3.5,4.8,3.5,tr);p.tube([0,14.8,5.1],[0,14.8,5.25],1.15,1.15,C('#efe8d2'),14);
  for(const s of[0,1,2]){const x=-10+s*3.4;p.box(x,0,-4.5,3.4,5.2,8,br,5);p.quad([x-1.7,5.2,-.5],[x+1.7,5.2,-.5],[x+1.7,5.2,-8.5],[x-1.7,5.2,-8.5],dark);p.quad([x-1.7,5.2,-8.5],[x-1.7,5.2,-.5],[x+1.7,8,-.5],[x+1.7,8,-8.5],roofs[2],8);p.quad([x+1.7,5.2,-.5],[x+1.7,5.2,-8.5],[x+1.7,8,-8.5],[x+1.7,8,-.5],C('#8fa3ad'),6);p.tri([x-1.7,5.2,-.5],[x+1.7,5.2,-.5],[x+1.7,8,-.5],br)}
  for(const[x,z,h]of[[4.8,-5.5,20],[7.8,-4,16.5]]){p.tube([x,0,z],[x,h,z],1.15,.72,br,10,5);p.tube([x,h-.8,z],[x,h,z],.95,.95,dark,10);smoke.push([x*K,h*K+.5,z*K])}}
 else{for(const[x,z,w,h]of[[0,0,6.2,32],[-6.2,2.5,4.6,22],[6,-2.2,4.8,26]]){p.box(x,0,z,w,h,w,C('#9aa5ac'),6,C('#666c70'));p.box(x,h,z,w*.6,1.7,w*.6,C('#7b8286'),6);p.box(x,h-1.4,z,w+.14,1.1,w+.14,tc)}p.tube([0,33,0],[0,42,0],.3,.06,C('#cfd3d5'),5);p.box(0,0,0,18,1.5,12,C('#b5b3ac'),3)}
 /* sancak */
 const fh=[20,25,27,27,30][g];p.at(17*K,6*K,0,K).tube([0,0,0],[0,fh,0],.32,.2,C('#5a4630'),6).ball(0,fh,0,.5,.5,.5,C('#d6a93c'),6,4,-1,11);for(const s of[1,-1])for(let i=0;i<6;i++){const a=.2+i*1.3,b=a+1.3,y=fh-5.6,q=[[a,y,0],[b,y,0],[b,y+4.8,0],[a,y+4.8,0]],u=[a-3.5,b-3.5];const v=s>0?[0,1,2,0,2,3]:[1,0,3,1,3,2];for(const k of v)p.v(...q[k],0,0,s,u[k==1||k==2?1:0],k>1?4.8:0,tc,9)}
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
function cities(){for(const c of ctx.S.c){const g=ctx.age(c.o),k=[ctx.no,c.o,g,c.farm,c.market,c.wall,c.cap,ctx.dead(c)].join();const t=towns.get(c.id);if(t&&t.k==k)continue;if(t){scene.remove(t.m);t.m.geometry.dispose()}const m=town(c,g);scene.add(m);towns.set(c.id,{k,m})}}

/* ---------- askerler ---------- */
const skin=C('#c99770'),leather=C('#4d3420'),steel=C('#a9adb0'),bronze=C('#b1843a'),wood=C('#6b4a2a'),black=C('#1f1d1b'),khaki=C('#6d6644'),olive=C('#454f34'),hide=C('#5e3c22'),white=C('#d8d0bd');
/* parça numaraları: 0 gövde, 1 sol bacak, 2 sağ bacak, 3 silahlı kol, 4 tekerlek */
function man(p,g,o={}){const s=o.sit,cloth=g>2?(g==3?khaki:olive):null,tm=()=>p.team(cloth?.35:1),tc=cloth||C('#ffffff'),y=o.y||0;
 const arm=o.arm||3,pants=[skin,C('#5b4a35'),white,khaki,olive][g];
 for(const k of[-1,1]){if(s)p.part(0).team(0).tube([k*.8,y+3.4,0],[k*1.5,y+1.6,.9],.55,.42,pants,5).tube([k*1.5,y+1.7,.9],[k*1.5,y,.6],.4,.36,leather,5);
  else p.part(k<0?1:2,y+3.8,0).team(0).tube([k*.62,y+3.8,0],[k*.66,y+1.7,.1],.62,.46,pants,6).tube([k*.66,y+1.8,.1],[k*.66,y+.15,0],.46,.4,g?leather:skin,6).box(k*.66,y,.3,.75,.45,1.35,leather)}
 p.part(0);tm();p.tube([0,y+3.3,0],[0,y+4.6,0],g<2?1.5:1.25,1.05,tc,8,0,0,.8);p.tube([0,y+4.4,0],[0,y+6.6,0],1.05,1.42,tc,8,0,1,.72);p.team(0).tube([0,y+4.2,0],[0,y+4.6,0],1.16,1.16,leather,8,0,0,.8);
 if(g==1){p.tube([0,y+5,0],[0,y+6.7,0],1.22,1.5,steel,8,0,1,.74)}if(g>1)p.box(0,y+4.6,-1.25,1.5,1.9,.8,g==2?C('#6b4d30'):shade(cloth||khaki,.8));
 p.tube([0,y+6.5,0],[0,y+7.2,0],.34,.34,skin,6,0,0).ball(0,y+7.65,.05,.6,.76,.66,skin,8,6);
 if(g==0){p.ball(0,y+7.75,-.05,.72,.86,.78,bronze,9,4,-.1,0).team(1).box(0,y+8.3,-.1,.22,.85,1.5,C('#ffffff')).team(0)}
 else if(g==1)p.ball(0,y+7.75,-.02,.72,.92,.78,steel,9,4,-.15);
 else if(g==2){p.tube([0,y+8,0],[0,y+8.2,0],1.15,1.1,black,9).tube([0,y+8.15,0],[0,y+8.95,0],.7,.64,black,8)}
 else p.ball(0,y+7.8,-.05,.8,.78,.9,shade(cloth,.85),9,4,-.1);
 /* sol kol sabit */
 tm();p.tube([-1.45,y+6.3,0],[-1.75,y+4.9,.5],.46,.4,tc,6,0,0).team(0).tube([-1.75,y+4.9,.5],[-1.2,y+4.5,1.5],.36,.3,skin,5);
 p.part(arm,y+6.2,0);tm();p.tube([1.45,y+6.3,0],[1.8,y+5,.4],.46,.4,tc,6,0,0).team(0).tube([1.8,y+5,.4],[1.6,y+4.6,1.5],.36,.3,skin,5);return p}
const gun=(p,y,l,c=wood)=>p.tube([1.5,y+5,.2],[.9,y+5.5,2],.32,.22,c,5).tube([.9,y+5.5,2],[.1,y+6.2,l],.15,.12,black,5);
function soldier(t,g){const p=Pen();
 const A=t==0?3:g<2?5:6,inf=(x,z,f)=>{p.at(x,z,0,.92).kind(1);man(p,g,{arm:A});f(p);p.part(0).kind(0)};
 const trio=f=>{inf(0,2.8,f);inf(-3.3,-1.9,f);inf(3.3,-1.7,f)};
 if(t==0){if(g<2)trio(p=>{p.tube([1.7,1.2,1.5],[1.6,g?12.4:11.6,1.6],.15,.13,wood,5);if(g)p.tube([1.6,12.2,1.6],[1.6,14.2,1.6],.28,0,steel,4).box(1.6,10.4,2.1,.18,1.8,1.3,steel);else p.tube([1.6,11.5,1.6],[1.6,13.3,1.6],.32,0,steel,4);
   p.part(0).team(1);if(g)p.box(-1.7,3.7,1.35,2,3.1,.25,C('#ffffff')).team(0).ball(-1.7,5.4,1.6,.4,.4,.2,steel,6,4);else p.tube([-1.7,5,1.25],[-1.7,5,1.55],1.55,1.35,C('#ffffff'),12).team(0).tube([-1.7,5,1.5],[-1.7,5,1.8],.45,.1,bronze,8)});
  else trio(p=>{gun(p,0,g==2?5.8:4.4,g==4?black:wood);if(g<4)p.tube([.1,g==2?6.2:6.2,g==2?5.8:4.4],[-.05,6.35,g==2?7.6:5.8],.1,.02,steel,4)})}
 else if(t==1){
  if(g==0)trio(p=>{for(let i=0;i<6;i++){const a=-1.15+i*.383,b=a+.383,q=v=>[1.5,4.9+Math.sin(v)*3,.7+Math.cos(v)*1.7];p.tube(q(a),q(b),.14,.14,wood,4,0,0)}p.tube([1.5,2.2,1.4],[1.5,7.6,1.4],.04,.04,white,3,0,0).tube([1.5,4.9,-.3],[1.5,4.9,3],.06,.06,wood,3);p.part(0).tube([-.7,4.2,-1.1],[.6,7.2,-1.3],.42,.42,leather,6)});
  else if(g==1)trio(p=>{p.tube([1.2,5,.4],[.9,5.4,3.4],.26,.22,wood,5).tube([-.9,5.3,2.8],[2.7,5.3,2.8],.13,.13,steel,4);p.part(0).tube([-.7,4.2,-1.1],[.6,7,-1.3],.42,.42,leather,6)});
  else if(g==2)trio(p=>gun(p,0,6.4));
  else if(g==3){inf(-4,-1.6,p=>gun(p,0,4));inf(4,-2.4,()=>{});p.at(0,1,0,1.05);const st=C('#5c6156');for(const s of[-1.9,1.9]){p.part(4,2,0).tube([s-.25,2,0],[s+.25,2,0],2,2,wood,12).tube([s-.35,2,0],[s+.35,2,0],.5,.5,black,6)}p.part(0).tube([-1.9,2,0],[1.9,2,0],.2,.2,black,5).tube([0,2,-.6],[.6,.3,-5.6],.35,.25,st,5).tube([0,2,-.6],[-.6,.3,-5.6],.35,.25,st,5).box(0,2.2,.6,3.4,2.6,.2,st).tube([0,3,-1.4],[0,4.6,7],.55,.36,st,8);p.team(1).box(0,4.2,.75,1.4,.6,.1,C('#ffffff')).team(0)}
  else trio(p=>{p.tube([1.2,6.9,-2.6],[1.2,7.5,3.4],.42,.42,shade(olive,.8),8).tube([1.2,7.5,3.4],[1.2,7.65,4.9],.62,0,C('#6d6f58'),7)})}
 else if(g<3){
  const horse=(x,z,co)=>{p.at(x,z,0,1);const y=5;p.kind(2);p.part(0).team(0).ball(0,y,0,1.65,1.75,3.5,co,9,6).ball(0,y+.1,2.3,1.5,1.7,1.6,co,8,5).ball(0,y+.2,-2.4,1.6,1.7,1.6,co,8,5).tube([0,y+.8,3],[0,y+3.6,5.1],1.15,.62,co,7).tube([0,y+3.9,4.7],[0,y+2.6,7],.72,.42,co,7).tube([-.3,y+4.2,4.8],[-.4,y+5,4.8],.2,.05,co,4).tube([.3,y+4.2,4.8],[.4,y+5,4.8],.2,.05,co,4).tube([0,y+4,4.4],[0,y+1.6,2.5],.3,.4,black,4).tube([0,y+.9,-3.8],[0,y-2,-4.6],.45,.12,black,5);
   for(const[a,b,k]of[[-.9,2.4,1],[.9,2.4,2],[-.9,-2.6,2],[.9,-2.6,1]])p.part(k,y-.6,b).tube([a,y-.4,b],[a,2.3,b+.1],.6,.36,co,6).tube([a,2.4,b+.1],[a,.1,b],.34,.3,shade(co,.6),5);
   p.part(0).team(1).box(0,y+1.45,-.3,2.6,.35,3.4,C('#ffffff'));if(g==1)p.box(-1.7,y-1.8,-.3,.15,3.4,5.4,C('#ffffff')).box(1.7,y-1.8,-.3,.15,3.4,5.4,C('#ffffff'));p.team(0);
   man(p,g,{sit:1,y:4.1,arm:g==1?3:7});if(g==1)p.tube([1.9,8.6,-2.4],[1.7,9.3,9],.17,.1,wood,5).team(1).box(1.75,8.4,6.4,.06,1.2,1.6,C('#ffffff')).team(0);else p.tube([1.6,8.8,1.5],[1.9,11.6,3.2],.14,.04,steel,4).tube([1.4,8.8,1.5],[1.8,8.8,1.5],.25,.25,bronze,4);p.part(0).kind(0)};
  horse(-2.9,-1.6,hide);horse(2.9,1.4,C('#3f2a1c'))}
 else{const bc=g==3?C('#6f6b4c'):C('#59603f'),dk=shade(bc,.65);p.at(0,0,0,1);
  if(g==3){for(const s of[-1,1])for(const z of[-3.6,3.4])p.part(4,1.6,z).team(0).tube([s*2.2,1.6,z],[s*3,1.6,z],1.6,1.6,black,12).tube([s*2.9,1.6,z],[s*3.1,1.6,z],.7,.7,dk,8);p.part(0).team(.13).box(0,1.7,-.4,4.4,2.7,10,bc);p.quad([-2.2,1.8,4.6],[2.2,1.8,4.6],[1.7,3.4,7],[-1.7,3.4,7],bc).quad([-1.7,3.4,7],[1.7,3.4,7],[2.2,4.4,4.6],[-2.2,4.4,4.6],bc).tri([2.2,1.8,4.6],[2.2,4.4,4.6],[1.7,3.4,7],bc).tri([-2.2,4.4,4.6],[-2.2,1.8,4.6],[-1.7,3.4,7],bc);p.team(1).tube([0,4.3,-.4],[0,6.5,-.4],1.9,1.65,C('#cfcabb'),10);p.team(0).tube([0,5.5,1],[0,5.7,5],.24,.18,black,6)}
  else{p.part(0).team(0);for(const s of[-1,1]){p.box(s*3,.3,0,1.7,2,12,black);for(let i=-2;i<3;i++)p.tube([s*3,1.3,i*2.4],[s*3.95,1.3,i*2.4],1,1,dk,9)}p.team(.13).box(0,1.7,-.3,5,1.7,11.6,bc);p.quad([-2.5,1.7,5.5],[2.5,1.7,5.5],[2.5,3.4,3.6],[-2.5,3.4,3.6],bc).box(-3.1,2.4,-.3,1.7,.5,12.2,bc).box(3.1,2.4,-.3,1.7,.5,12.2,bc);p.team(.2).box(0,3.4,-1,4.4,1.9,5.4,bc);p.quad([-2.2,3.4,1.7],[2.2,3.4,1.7],[1.6,5.3,1.2],[-1.6,5.3,1.2],bc);p.team(1).box(0,5.3,-1.4,2.6,.35,2.6,C('#d6d2c4'));p.team(0).tube([0,4.4,1.4],[0,4.7,9.6],.36,.28,dk,7).tube([0,4.7,8.8],[0,4.7,9.9],.42,.42,dk,7).tube([-1.6,5.2,-3],[-1.7,9,-3.4],.07,.03,black,3)}}
 return p.geo(1)}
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
const uMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.06}),uDep={uA:uTeam[0],uB:uTeam[1],uT};
uMat.onBeforeCompile=s=>{Object.assign(s.uniforms,uDep);
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPart,aInst,aMan;uniform vec3 uA,uB;uniform float uT;`+RIG)
 .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 rp=position;rig(rp,objectNormal);')
 .replace('#include <begin_vertex>','vec3 transformed=rp;')
 .replace('#include <color_vertex>',`#include <color_vertex>
vec3 tc=mix(uA,uB,step(.5,mod(aInst.w,2.)))*vec3(.72,.8,.78)+.012;vColor.rgb=mix(vColor.rgb,vColor.rgb*tc,aPart.w>.9?1.:0.);if(aPart.w>.1&&aPart.w<.9)vColor.rgb=mix(vColor.rgb,tc*.55,aPart.w);if(aInst.w>1.5)vColor.rgb=vec3(.02,.017,.015);`)};
/* gölgeler de askerle birlikte hareket etsin */
const uDepM=new T.ShaderMaterial({uniforms:{uT},vertexShader:'attribute vec4 aPart,aInst,aMan;uniform float uT;'+RIG+'void main(){vec3 p=position,n=vec3(0.,1.,0.);rig(p,n);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
const CAP=160,kinds={};
const inst=(geo,mat,cap=CAP)=>{const m=new T.InstancedMesh(geo,mat,cap),a=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(T.DynamicDrawUsage);m.instanceMatrix.setUsage(T.DynamicDrawUsage);geo.setAttribute('aInst',a);m.userData.a=a;m.count=0;m.customDepthMaterial=uDepM;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
const kind=(t,g)=>kinds[t+'_'+g]||(kinds[t+'_'+g]=inst(soldier(t,g),uMat));
const carG=[(()=>{const p=Pen();p.at(0,0);p.part(0).ball(0,4,7,1.4,1.5,3,hide,8,5).tube([0,4.6,9.2],[0,7,10.8],.9,.5,hide,6).tube([0,7.2,10.4],[0,6.2,12.3],.6,.36,hide,6);for(const[a,b,k]of[[-.8,9,1],[.8,9,2],[-.8,5,2],[.8,5,1]])p.part(k,3.5,b).tube([a,3.6,b],[a,.1,b],.48,.28,shade(hide,.8),5);
 p.part(0).box(0,2,-2,4,1.2,8,wood).tube([-1.2,2.6,2],[-1.2,3.6,7],.12,.1,wood,4).tube([1.2,2.6,2],[1.2,3.6,7],.12,.1,wood,4);for(const s of[-2.2,2.2])for(const z of[-4.4,.6])p.part(4,1.5,z).tube([s-.2,1.5,z],[s+.2,1.5,z],1.5,1.5,wood,10);
 p.part(0);for(let i=0;i<8;i++){const a=i/8*Math.PI,b=(i+1)/8*Math.PI,q=(v,z)=>[Math.cos(v)*2.1,3.1+Math.sin(v)*3,z];p.team(i==3||i==4?1:0).quad(q(a,1.8),q(a,-6),q(b,-6),q(b,1.8),i==3||i==4?C('#ffffff'):C('#d9cdb0')).tri(q(a,1.8),q(b,1.8),[0,3.1,1.8],C('#8b7f66')).tri(q(b,-6),q(a,-6),[0,3.1,-6],C('#8b7f66'))}return p.geo(1)})(),
 (()=>{const p=Pen();p.at(0,0);for(const s of[-1,1])for(const z of[-4,-1.6,4])p.part(4,1.3,z).tube([s*1.7,1.3,z],[s*2.4,1.3,z],1.3,1.3,black,10);p.part(0).box(0,1.3,.4,3.6,.8,12.4,black).box(0,2,4.8,4,3.4,3,C('#8d8f86')).box(0,3.7,6.35,3.4,1.3,.1,black).team(1).box(0,2,-2.2,4.4,4.6,8.6,C('#e8e2d2')).team(0);return p.geo(1)})()];
const cars=carG.map(g=>inst(g,uMat,24));
/* yerdeki takım işaretleri: kırmızı yuvarlak, mavi kare */
const ringMat=new T.MeshBasicMaterial({transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30,toneMapped:false});
const mark=g=>{const m=new T.InstancedMesh(g.rotateX(-Math.PI/2),ringMat,400);m.setColorAt(0,new T.Color(1,1,1));m.count=0;m.frustumCulled=false;m.renderOrder=2;scene.add(m);return m};
const marks=[mark(new T.RingGeometry(6.5,7.5,28)),mark(new T.RingGeometry(7.6,8.8,4,1,Math.PI/4))];
const selRing=new T.Mesh(new T.RingGeometry(34.4,35.8,72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffe9a0',transparent:true,opacity:.9,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30}));selRing.renderOrder=2;selRing.visible=false;scene.add(selRing);

/* ---------- parçacıklar: duman, toz, ateş, ok ---------- */
const PN=1300,ps=[],pg=new T.BufferGeometry(),pP=new Float32Array(PN*3),pC=new Float32Array(PN*4),pS=new Float32Array(PN*2);
pg.setAttribute('position',new T.BufferAttribute(pP,3));pg.setAttribute('aC',new T.BufferAttribute(pC,4));pg.setAttribute('aS',new T.BufferAttribute(pS,2));
const uPx={value:1},pts=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uPx,uN},
 vertexShader:'attribute vec4 aC;attribute vec2 aS;varying vec4 c;varying vec2 s;uniform float uPx;void main(){c=aC;s=aS;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(700.,aS.x*uPx/-m.z);}',
 fragmentShader:`varying vec4 c;varying vec2 s;uniform sampler2D uN;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float n=texture2D(uN,gl_PointCoord*.22+fract(s.y*.37)).r;float g=step(1.5,s.y);
float a=mix(smoothstep(1.,.15,r+(n-.5)*1.1),smoothstep(1.,0.,r)*smoothstep(1.,0.,r),g)*c.a;vec3 k=c.rgb*(g>.5?1.:.72+.5*(.5-q.y)*n*2.);gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-g*.85));}`}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
/* tür: 0 duman/toz, 2 ateş/parıltı */
const puff=(x,y,z,o)=>{if(ps.length>=PN)ps.shift();ps.push(Object.assign({x,y,z,vx:0,vy:0,vz:0,t:0,l:1,a:.6,s0:2,s1:6,c:[.5,.5,.5],k:0,r:Math.random()},o))};
const smokeAt=(x,y,z,d=.35,s=1)=>puff(x,y,z,{vx:1.6+Math.random(),vy:4+Math.random()*2,vz:-.6,l:3+Math.random()*1.5,a:.42,s0:2.4*s,s1:10*s,c:[d,d*.97,d*.94]});
const dust=(x,z,n=1,s=1)=>{for(let i=0;i<n;i++)puff(x+(Math.random()-.5)*6*s,gY(x,z)+.8,z+(Math.random()-.5)*6*s,{vx:(Math.random()-.5)*4*s,vy:1.5+Math.random()*2,vz:(Math.random()-.5)*4*s,l:.8+Math.random()*.6,a:.3,s0:2*s,s1:6*s,c:[.52,.42,.29]})};
const boom=(x,y,z,s=1)=>{puff(x,y,z,{l:.22,a:1,s0:9*s,s1:15*s,c:[7,3.6,1.2],k:2});for(let i=0;i<6;i++)puff(x,y,z,{vx:(Math.random()-.5)*12*s,vy:5+Math.random()*9*s,vz:(Math.random()-.5)*12*s,l:.8+Math.random()*.7,a:.55,s0:3*s,s1:9*s,c:i<2?[.9,.4,.12]:[.2,.18,.16]})};
const muzzle=(x,y,z,dx,dz,s=1)=>{puff(x+dx*3*s,y,z+dz*3*s,{l:.1,a:1,s0:4.5*s,s1:7*s,c:[8,4.8,1.6],k:2});for(let i=0;i<3;i++)puff(x+dx*3*s,y,z+dz*3*s,{vx:dx*(5+i*4)*s,vy:1.8,vz:dz*(5+i*4)*s,l:.9+Math.random()*.6,a:.45,s0:2*s,s1:6.5*s,c:[.74,.72,.69]})};
const arrowM=new T.InstancedMesh(Pen().tube([0,0,-2.6],[0,0,2.2],.13,.13,C('#7b5a36'),4).tube([0,0,2.2],[0,0,3.1],.26,0,steel,4).box(0,-.35,-2.4,.08,.7,.9,white).geo(),new T.MeshStandardMaterial({vertexColors:true}),200);arrowM.count=0;arrowM.frustumCulled=false;arrowM.castShadow=true;scene.add(arrowM);
let shots=[],corpses=[];const seen=new WeakSet;
const shoot=(a,b,c,d,o)=>shots.push(Object.assign({a,b,c,d,y0:gY(a,b)+6,y1:gY(c,d)+5,t:0,l:Math.max(.22,Math.hypot(a-c,b-d)/170),k:0},o));

/* ---------- savunma binaları ---------- */
const DS=C('#a89c86'),DC=C('#9b9c98'),DW=C('#6b4a2a');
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
 else{/* roket üssü */const y=C('#c79a2c');p.box(0,-5,0,30,5.6,26,DC,3,shade(DC,.92),3);p.tube([0,.6,0],[0,.75,0],6.4,6.4,C('#4a4a48'),24).tube([0,.7,0],[0,.9,0],4.6,4.6,C('#151515'),24);for(let i=0;i<16;i++){const a=i/16*TAU;p.box(Math.cos(a)*7,.6,Math.sin(a)*7,1.1,.25,1.1,i%2?y:black)}
  for(const x of[-1,1])for(const z of[-1,1])p.tube([-8.6+x*1.5,.6,-3+z*1.5],[-8.6+x*1.2,27,-3+z*1.2],.32,.28,C('#b0432c'),5,11);for(let i=0;i<8;i++){const e=1+i*3.2;p.tube([-10,e,-1.6],[-7.3,e+3.2,-1.6],.16,.16,C('#b0432c'),4,11).tube([-7.2,e,-4.4],[-7.2,e+3.2,-1.6],.16,.16,C('#b0432c'),4,11)}for(const e of[9,17,24])p.box(-5.4,e,-2,5,.5,1.5,C('#8d9498'));p.tube([-8.6,27,-3],[-8.6,33,-3],.2,.05,steel,4);
  p.box(10,.6,5,8,4.6,7,DC,5).box(10,5.2,5,8.6,.6,7.6,tc).box(10,.6,-6,7,3,6,C('#7d8478'),5);p.tube([10,5.8,5],[10,7.6,5],.4,.4,steel,6).tube([10,7.4,5],[10.8,9.6,6],2.6,.3,C('#d5d8d6'),12);for(const z of[5,9])p.tube([-11.5,2.6,z],[-4.5,2.6,z],1.9,1.9,C('#d9d6cc'),12);flag(13,.6,-11,13)}
 return{a:p.geo(),b:h.geo(),hy}}
const rocketG=(()=>{const p=Pen(),w=C('#e9e7df');p.tube([0,0,0],[0,15,0],1.7,1.7,w,14).tube([0,15,0],[0,21.5,0],1.7,.12,C('#c22a1a'),14).tube([0,5,0],[0,6.2,0],1.75,1.75,black,14).tube([0,12.4,0],[0,13.2,0],1.75,1.75,black,14).tube([0,-1.4,0],[0,0,0],1.5,1,C('#4a4d50'),12,11);for(let i=0;i<4;i++){p.at(0,0,i*Math.PI/2);const f=C('#c22a1a');for(const e of[-.12,.12])for(const q of[[0,1,2,3],[3,2,1,0]]){const v=[[1.5,-.8,e],[4,-1.8,e],[4,1.4,e],[1.5,5,e]];p.quad(...q.map(n=>v[n]),f)}}return p.geo()})();
const defG={},defM=new Map,flyers=[];
const clearTrees=(a,b,r)=>{for(const m of trees){const v=m.instanceMatrix.array;let n=0;for(let i=0;i<m.count;i++)if(Math.hypot(v[i*16+12]-a,v[i*16+14]-b)<r){v.fill(0,i*16,i*16+11);n++}if(n)m.instanceMatrix.needsUpdate=true}};
const box3=g=>{const m=new T.Mesh(g,bMat);m.castShadow=m.receiveShadow=true;scene.add(m);return m};
const dropDef=(id,e)=>{scene.remove(e.a);if(e.b)scene.remove(e.b);if(e.r)scene.remove(e.r);defM.delete(id)};
const clearDefs=()=>{for(const[id,e]of defM)dropDef(id,e)};
function defs(S,gdt,o){const live=new Set;for(const d of S.d){live.add(d.id);const g=ctx.age(d.o),key=d.k+g+d.o;let e=defM.get(d.id);
  if(!e||e.key!=key||e.x!=d.x||e.S!=S){if(e)dropDef(d.id,e);const G=defG[key]||(defG[key]=defGeo(d.k,g,d.o)),y=gY(d.x,d.y);e={key,x:d.x,z:d.y,y,S,hy:G.hy,a:box3(G.a),b:G.b.attributes.position.count?box3(G.b):null,r:d.k=='silo'?box3(rocketG):null,to:d.o?0:Math.PI,rot:d.o?0:Math.PI,kick:0};e.a.position.set(d.x,y,d.y);if(d.k=='fort'||d.k=='tower')e.a.rotation.y=d.o?0:Math.PI;clearTrees(d.x,d.y,{tower:8,gun:12,fort:19,silo:21}[d.k]);defM.set(d.id,e)}
  const b=d.b<1?.06+.94*d.b:1;e.a.scale.set(1,b,1);if(d.b<1&&gdt&&Math.random()<gdt*9)dust(d.x+(Math.random()-.5)*16,d.y+(Math.random()-.5)*16,1,1);
  if(d.b<1&&gdt&&Math.random()<gdt*3)puff(d.x+(Math.random()-.5)*8,e.y+2+Math.random()*10*b,d.y+5,{l:.12,a:.9,s0:1,s1:3,c:[5,4,2],k:2});
  if(e.b){let v=(e.to-e.rot)%TAU;if(v>Math.PI)v-=TAU;if(v<-Math.PI)v+=TAU;e.rot+=v*Math.min(1,gdt*6);e.kick=Math.max(0,e.kick-gdt*2.6);e.b.visible=d.b>=1;e.b.position.set(d.x-Math.sin(e.rot)*e.kick*1.4,e.y+e.hy,d.y-Math.cos(e.rot)*e.kick*1.4);e.b.rotation.set(0,e.rot,0)}
  if(e.r){const fl=S.b.some(q=>q.s==d.id),w=cl(((S.p[d.o].nk||0)-S.time)/60);e.r.visible=d.b>=1&&!fl;e.r.position.set(d.x,e.y+1.2-24*w,d.y);if(e.r.visible&&w<=0&&gdt&&Math.random()<gdt*5)puff(d.x+2,e.y+4,d.y,{vx:3,vy:1,l:1.4,a:.3,s0:1.5,s1:5,c:[.85,.88,.9]})}
  if(d.b>=1&&d.hp<.6&&gdt&&Math.random()<gdt*6){smokeAt(d.x+(Math.random()-.5)*6,e.y+8,d.y,.1,.8);puff(d.x+(Math.random()-.5)*6,e.y+6,d.y,{vy:6,l:.5,a:.9,s0:3.5,s1:1,c:[5,1.9,.4],k:2})}}
 for(const[id,e]of defM)if(!live.has(id))dropDef(id,e)}
function defFire(f,g){let e=null;for(const q of defM.values())if(q.x==f.x&&q.z==f.y)e=q;if(!e)return;const L=Math.hypot(f.X-f.x,f.Y-f.y)||1,dx=(f.X-f.x)/L,dz=(f.Y-f.y)/L;e.to=Math.atan2(dx,dz);e.kick=1;const y=e.y;
 if(f.dk=='gun'){if(g<2){shoot(f.x-dx*4,f.y-dz*4,f.X,f.Y,{y0:y+14,k:3,l:1});return}muzzle(f.x+dx*9,y+(g==3?10:7),f.y+dz*9,dx,dz,1.5);if(g>3)for(let i=0;i<4;i++)shoot(f.x+dx*7,f.y+dz*7,f.X+(Math.random()-.5)*22,f.Y+(Math.random()-.5)*22,{y0:y+9,k:4,l:.6+i*.12});else shoot(f.x+dx*9,f.y+dz*9,f.X,f.Y,{y0:y+7,k:3,l:.5})}
 else{const h=f.dk=='fort'?14:g==0?15:19,r=f.dk=='fort'?13:5;if(g<2)for(let i=0;i<(f.dk=='fort'?5:3);i++)shoot(f.x+dx*r+(i-1)*2.4,f.y+dz*r,f.X+(i-1)*2.4,f.Y+(i%2)*2,{y0:y+h,k:0});else{muzzle(f.x+dx*r,y+h-1,f.y+dz*r,dx,dz,g==3&&f.dk=='tower'?.6:1);if(g==3&&f.dk=='tower')for(let i=0;i<4;i++)puff(mix(f.x,f.X,.3+i*.2),mix(y+h,gY(f.X,f.Y)+4,.3+i*.2),mix(f.y,f.Y,.3+i*.2),{l:.09+i*.02,a:1,s0:1.6,s1:1,c:[8,6,2],k:2});else shoot(f.x+dx*r,f.y+dz*r,f.X,f.Y,{y0:y+h-1,k:g>3?2:1})}}}

/* ---------- roket ve atom bombası ---------- */
let nukes=[],shake=0;const ringM=new T.Mesh(new T.RingGeometry(.9,1,96).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#fff1d0',transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));ringM.visible=false;ringM.renderOrder=4;scene.add(ringM);
const rnd1=()=>Math.random()-.5,RU=new T.Vector3(),FLY=8;
function rockets(S,gdt,still){while(flyers.length<S.b.length)flyers.push(box3(rocketG));flyers.forEach((m,i)=>{const b=S.b[i];m.visible=!!b;if(!b)return;const c=S.c[b.c],s=b.t*FLY,y0=gY(b.x,b.y)+1.2,at=u=>{const k=u*u*u*(u*(u*6-15)+10);return[mix(b.x,c.x,k),mix(y0,42,u)+1000*u*(1-u)*mix(u,.25,.75),mix(b.y,c.y,k)]};
  const u=cl((s-1.6)/(FLY-1.6)),g=Math.pow(u,1.25),p=at(g),n=at(Math.min(1,g+.012)),z=at(Math.max(0,g-.012));m.position.set(p[0]+(u?0:rnd1()*.3),p[1],p[2]);RU.set(n[0]-z[0],n[1]-z[1],n[2]-z[2]).normalize();if(!u)RU.set(0,1,0);m.quaternion.setFromUnitVectors(UPV,RU);m.scale.setScalar(mix(1,2,cl(u*4)));if(!gdt)return;
  if(s<3){shake=Math.max(shake,.25);for(let i=0;i<2;i++){const a=Math.random()*TAU,v=14+Math.random()*16;puff(b.x+Math.cos(a)*3,y0+1,b.y+Math.sin(a)*3,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:1.5+Math.random()*2,l:2.4+Math.random(),a:.5,s0:4,s1:17,c:[.86,.84,.8]})}}
  const x=p[0]-RU.x*2,y=p[1]-RU.y*2,w=p[2]-RU.z*2;for(let i=0;i<2;i++)puff(x+rnd1(),y-i*2*RU.y,w+rnd1(),{vx:-RU.x*30,vy:-RU.y*30,vz:-RU.z*30,l:.2,a:1,s0:7,s1:2.5,c:[9,4.4,1.2],k:2});
  if(s>1.6)for(let i=0;i<2;i++)puff(x-RU.x*i*4,y-RU.y*i*4,w-RU.z*i*4,{vx:rnd1()*3,vy:rnd1()*3,vz:rnd1()*3,l:2.2+Math.random()*1.4,a:.5,s0:3.5,s1:12,c:[.9,.88,.85]})});
 ringM.visible=false;nukes=nukes.filter(n=>{const f=n.t==0;n.t+=gdt;const t=n.t,x=n.x,z=n.z;
  if(f){shake=still?0:3;for(let i=0;i<26;i++){const a=Math.random()*TAU,v=Math.random()*26;puff(x,10,z,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:4+Math.random()*26,l:1.3+Math.random()*.9,a:1,s0:24,s1:56,c:[8,3.6,1],k:2})}
   for(let i=0;i<54;i++){const a=i/54*TAU,v=78+Math.random()*26;puff(x+Math.cos(a)*10,5,z+Math.sin(a)*10,{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:2,l:2+Math.random()*1.2,a:.6,s0:9,s1:30,c:[.62,.5,.36]})}}
  if(t<1.5){ringM.visible=true;const r=10+150*Math.sqrt(t/1.5);ringM.position.set(x,9,z);ringM.scale.set(r,1,r);ringM.material.opacity=.75*(1-t/1.5)}
  if(gdt&&t<6){/* gövde ve mantar şapka */const hot=Math.max(0,1-t/4.2),H1=Math.min(112,20+t*34),n2=Math.floor(gdt*78+Math.random());
   for(let i=0;i<n2;i++){const y=Math.random()*H1;puff(x+rnd1()*13,y,z+rnd1()*13,{vy:14,vx:rnd1()*3,vz:rnd1()*3,l:1.8+Math.random()*1.3,a:.85,s0:18,s1:30,c:[.34+hot*1.9,.26+hot*.42,.21+hot*.03]});
    const a=Math.random()*TAU,R0=(8+Math.min(38,t*16))*Math.sqrt(.25+.75*Math.random());puff(x+Math.cos(a)*R0,H1+rnd1()*12,z+Math.sin(a)*R0,{vx:Math.cos(a)*8,vz:Math.sin(a)*8,vy:7,l:2.4+Math.random()*1.8,a:.9,s0:32,s1:58,c:[.38+hot*1.9,.29+hot*.42,.23+hot*.03]})}
   if(hot>.2)puff(x+rnd1()*18,H1,z+rnd1()*18,{vy:12,l:.7,a:hot,s0:34,s1:46,c:[6,2.4,.5],k:2})}
  if(gdt&&t<16&&Math.random()<gdt*16){const a=Math.random()*TAU,r=Math.random()*46;puff(x+Math.cos(a)*r,5,z+Math.sin(a)*r,{vy:8,l:.7,a:.9,s0:7,s1:2,c:[5,1.7,.3],k:2});smokeAt(x+Math.cos(a)*r,8,z+Math.sin(a)*r,.07,1.3)}
  return t<16})}
const UPV=new T.Vector3(0,1,0);

/* ---------- gün ışığı ---------- */
let sunA=0,sunH=.8;const DAY=[/* zaman, güneş rengi, güç, gök, zemin, güç, ışık yönü, yükseklik, gece, deniz */
 [0,'#ffe2b8',3.3,'#bcd0e6','#6d6a48',.92,-.35,.66,0,'#fff2e2'],[.14,'#fff0d2',3.6,'#bcd6ee','#6d6a48',.98,-.1,.84,0,'#ffffff'],[.46,'#fff0d2',3.6,'#bcd6ee','#6d6a48',.98,.12,.84,0,'#ffffff'],[.60,'#ffb469',3.5,'#c3b7cf','#6b5a46',.85,.42,.46,.25,'#ffd9b4'],[.68,'#ff8c5a',2.3,'#9a93bd','#4d4650',.85,.55,.36,.8,'#d9a7a0'],
 [.76,'#9db9f5',2.2,'#8ea2d6','#465068',1.35,.2,.62,1,'#7f97c0'],[.88,'#9db9f5',2.2,'#8ea2d6','#465068',1.35,-.2,.62,1,'#7f97c0'],[.95,'#ffb48a',2.3,'#a9a4c6','#544d50',.9,-.5,.42,.5,'#dcb3ab'],[1,'#ffe2b8',3.3,'#bcd0e6','#6d6a48',.92,-.35,.66,0,'#fff2e2']].map(k=>k.map(v=>typeof v=='string'?new T.Color(v):v));
function daylight(S,o){const t=((S.time||0)/280+.10)%1;let i=0;while(i<DAY.length-2&&DAY[i+1][0]<=t)i++;const a=DAY[i],b=DAY[i+1],k=ss(0,1,(t-a[0])/(b[0]-a[0])),L=n=>mix(a[n],b[n],k);
 let fl=0;for(const n of nukes)fl+=o.calm?0:7*Math.exp(-n.t*2.4);
 sun.color.copy(a[1]).lerp(b[1],k);sun.intensity=L(2);hemi.color.copy(a[3]).lerp(b[3],k);hemi.groundColor.copy(a[4]).lerp(b[4],k);hemi.intensity=L(5)+fl;sunA=L(6);sunH=L(7);uNt.value=L(8);uDay.value.copy(a[9]).lerp(b[9],k);scene.environmentIntensity=mix(.42,.26,uNt.value)}

/* ---------- canlı çevre: tekneler ve kuşlar ---------- */
const boatG=(()=>{const p=Pen(),w=C('#6e4a2b'),s=C('#e9e0cc');for(const e of[-1,1]){const q=[[e*.9,-.6,-5],[e*2,-.6,0],[e*2.1,1.6,0],[e*1.5,1.9,-5.4]],r=[[e*2,-.6,0],[0,-.4,5],[0,2.4,6.6],[e*2.1,1.6,0]];for(const v of[q,r])p.quad(...(e>0?v.slice().reverse():v),w,8).quad(...(e>0?v:v.slice().reverse()),w,8)}
 p.quad([-1.5,1.9,-5.4],[1.5,1.9,-5.4],[.9,-.6,-5],[-.9,-.6,-5],w).box(0,.6,-1.4,3.2,.3,7,shade(w,1.3),8).tube([0,.6,.6],[0,12,.6],.2,.12,C('#5a4630'),5);for(const e of[0,1]){const v=[[0,2.6,.4],[.9,2.8,-5],[0,11.4,.5]],j=[[0,2.6,.9],[.5,2.8,5.6],[0,10.6,.8]];p.tri(...(e?v:[v[1],v[0],v[2]]),s).tri(...(e?j:[j[1],j[0],j[2]]),shade(s,.92))}return p.geo()})();
const boats=[0,1,2,3,4,5,6].map(i=>{const m=box3(boatG);m.userData={a:i*.93+.3,v:(i%2?1:-1)*(.010+.004*(i%3)),r:1.10+.035*(i%3)};return m});
const birdN=18,birdM=new T.InstancedMesh((()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,.7,0,0,-.7,2.4,1,-.3, 0,0,-.7,0,0,.7,-2.4,1,-.3, 0,.05,1.4,-.25,0,-1,.25,0,-1],3));return g})(),new T.MeshBasicMaterial({color:'#e8e6df',side:T.DoubleSide}),birdN);birdM.frustumCulled=false;birdM.castShadow=true;scene.add(birdM);
let lifeT=0;
function alive(S,dt,still){if(!still)lifeT+=dt;const t=lifeT,q=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n),at=(a,r)=>[CX+292*r*q(Math.cos(a),.62),CY+477*r*q(Math.sin(a),.62)];
 for(const m of boats){const u=m.userData,a=u.a+t*u.v,p=at(a,u.r),n=at(a+Math.sign(u.v)*.03,u.r);m.visible=hAt(p[0],p[1])<-2.2;m.position.set(p[0],Math.sin(t*1.3+u.a*9)*.25-.1,p[1]);m.rotation.set(Math.sin(t*1.1+u.a)*.04,Math.atan2(n[0]-p[0],n[1]-p[1]),Math.sin(t*.9+u.a*5)*.07);if(m.visible&&!still&&Math.random()<dt*3)puff(p[0],.4,p[1],{l:2.6,a:.32,s0:2,s1:7,c:[.85,.92,.93]})}
 for(let i=0;i<birdN;i++){const f=i/6|0,j=i%6,a=t*(.055+f*.012)+f*2.3,r=[150,210,110][f],cx=CX+[-60,40,90][f]+Math.sin(t*.03+f)*70,cz=CY+[-220,60,260][f]+Math.cos(t*.023+f)*60,h=a+Math.PI/2,b=(j+1>>1)*4.6,s=j%2?1:-1,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,dx=-Math.sin(a),dz=Math.cos(a);
  M4.compose(PV.set(x-dx*b+dz*b*s*.8,40+f*5+Math.sin(t+i)*1.2,z-dz*b-dx*b*s*.8),Q.setFromAxisAngle(UP,Math.atan2(dx,dz)),ONE.set(1,.25+Math.sin(t*(6+f)+i*1.3)*1.2,1));birdM.setMatrixAt(i,M4)}birdM.instanceMatrix.needsUpdate=true}

/* ---------- kamera ---------- */
let vw=1,vh=1,flip=false,dist=1000,pitch=1,base=[CX,CY],zoom=1,pan=[0,0],pr=2;const V=new T.Vector3(),F=new T.Vector3();
const fwd=()=>flip?[-1,0]:[0,-1];/* ekranın yukarısı */
function aim(z=zoom,px=pan[0],pz=pan[1],d=dist){const p=pitch-(z>1?.20*Math.min(1,(z-1)/2):0),[ux,uz]=fwd(),D=d/z,tx=base[0]+px,tz=base[1]+pz;F.set(tx,3,tz);
 cam.position.set(tx-ux*Math.cos(p)*D,3+Math.sin(p)*D,tz-uz*Math.cos(p)*D);cam.up.set(0,1,0);cam.lookAt(F);cam.near=D*.35;cam.far=D*3+400;cam.updateProjectionMatrix();cam.updateMatrixWorld();uCam.value.copy(cam.position)}
function fit(){cam.aspect=vw/vh;const w=flip?1040:660,h=flip?660:1040;pitch=Math.asin(cl((w*vh/vw)/h*.98,.76,.9));base=[CX,CY];const pt=[];for(let i=0;i<40;i++){const a=i/40*TAU,q=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n);pt.push([CX+299*q(Math.cos(a),.62),CY+488*q(Math.sin(a),.62)])}
 const ext=()=>{let a=9,b=-9,c=9,d=-9;for(const q of pt){V.set(q[0],2,q[1]).project(cam);a=Math.min(a,V.x);b=Math.max(b,V.x);c=Math.min(c,V.y);d=Math.max(d,V.y)}return[a,b,c,d]};
 let lo=300,hi=6500;for(let i=0;i<22;i++){dist=(lo+hi)/2;let e;for(let k=0;k<4;k++){aim(1,0,0);e=ext();const u=fwd(),m=(e[2]+e[3])/2*dist*Math.tan(cam.fov*Math.PI/360)/Math.sin(pitch);base[0]+=u[0]*m;base[1]+=u[1]*m}aim(1,0,0);e=ext();if(e[0]<-.985||e[1]>.985||e[2]<-.97||e[3]>.95)lo=dist;else hi=dist}dist=hi;clampPan()}
function clampPan(){zoom=cl(zoom,1,6.5);const k=1-1/zoom;pan[0]=cl(pan[0],-315*k,315*k);pan[1]=cl(pan[1],-485*k,485*k);aim()}
const pick=(X,Y)=>{V.set(X/vw*2-1,1-Y/vh*2,.5).unproject(cam).sub(cam.position).normalize();const o=cam.position;let t=(o.y-45)/-V.y,p=t;for(let i=0;i<220;i++){const a=o.x+V.x*t,b=o.z+V.z*t,y=o.y+V.y*t;if(y<Math.max(0,hAt(a,b))){let l=p,h=t;for(let k=0;k<8;k++){const m=(l+h)/2;o.y+V.y*m<Math.max(0,hAt(o.x+V.x*m,o.z+V.z*m))?h=m:l=m}t=h;break}p=t;t+=1.2}return[o.x+V.x*t,o.z+V.z*t]};
const project=(a,b,h=0)=>{V.set(a,gY(a,b)+h,b).project(cam);return[(V.x+1)/2*vw,(1-V.y)/2*vh]};
const scaleAt=(a,b)=>{V.set(a,3,b);return vh/(2*Math.tan(cam.fov*Math.PI/360)*V.distanceTo(cam.position))};
function light(){const[ux,uz]=fwd(),rx=-uz,rz=ux;/* güneş ekranın sol üstünde */
 const c0=Math.cos(sunA),s0=Math.sin(sunA),lx=-rx*.78+ux*.34,lz=-rz*.78+uz*.34,s=V.set(lx*c0-lz*s0,sunH,lx*s0+lz*c0).normalize();uSun.value.copy(s);const r=Math.min(580,565/zoom*1.12+18),k=sun.shadow.camera,q=r/1024,sx=Math.round((base[0]+pan[0])/q)*q,sz=Math.round((base[1]+pan[1])/q)*q;sun.target.position.set(sx,0,sz);sun.position.set(sx+s.x*700,s.y*700,sz+s.z*700);
 if(k.right!=r){k.left=k.bottom=-r;k.right=k.top=r;k.near=40;k.far=1500;k.updateProjectionMatrix()}}

/* ---------- her kare ---------- */
const st=new Map,M4=new T.Matrix4(),Q=new T.Quaternion(),Q2=new T.Quaternion(),UP=new T.Vector3(0,1,0),AX=new T.Vector3(1,0,0),AZ=new T.Vector3(0,0,1),ONE=new T.Vector3(),PV=new T.Vector3(),CO=new T.Color();let AS=1.12;
const RC=[new T.Color('#ff5a45'),new T.Color('#5f86ff')],SEL=new T.Color('#fff2b8');
const putI=(m,x,y,z,r,s,a,fall=0,ax=AX)=>{if(m.count>=m.instanceMatrix.count)return;const i=m.count++;Q.setFromAxisAngle(UP,r);if(fall)Q.multiply(Q2.setFromAxisAngle(ax,-fall));m.setMatrixAt(i,M4.compose(PV.set(x,y,z),Q,ONE.set(s,s,s)));m.userData.a.array.set(a,i*4)};
let frame=0,slow=0,q=0;
function render(S,dt,o){ctx.S=S;frame++;uZ.value=1/Math.sqrt(zoom);AS=mix(1.65,1.05,cl((zoom-1)/1.8));const still=o.calm;if(!still)uT.value+=dt;const gdt=o.running?dt*o.speed:0;
 /* yavaş telefonda çözünürlüğü düşür */
 if(dt>.034)slow++;else slow=Math.max(0,slow-.5);if(slow>70&&q<2){q++;slow=0;pr=[2,1.5,1.15][q];if(q==2){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null}R.setPixelRatio(Math.min(pr,devicePixelRatio||1));R.setSize(vw,vh,false)}
 if(grass)grass.visible=zoom>1.7&&q<2;daylight(S,o);defs(S,gdt,o);
 for(const k in kinds)kinds[k].count=0;for(const c of cars)c.count=0;for(const m of marks)m.count=0;
 const live=new Set;
 for(const u of S.u){live.add(u.id);const g=ctx.age(u.o);let e=st.get(u.id);if(!e||e.o!=u.o||e.S!=S){e={x:u.x,y:u.y,r:u.o?Math.PI:0,w:0,ph:u.id*1.7,o:u.o,S,flip};e.r=u.o?0:Math.PI;st.set(u.id,e)}
  const dx=u.x-e.x,dy=u.y-e.y,mv=Math.hypot(dx,dy);e.x=u.x;e.y=u.y;let to=null;if(u.ax!=null&&u.cd>.0&&!u.go)to=Math.atan2(u.ax-u.x,u.ay-u.y);else if(u.go&&mv>.02&&mv<20)to=Math.atan2(dx,dy);
  if(to!=null){let d=(to-e.r)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;e.r+=d*Math.min(1,gdt*7)}
  e.w+=((u.go?1:0)-e.w)*Math.min(1,gdt*8);if(o.running)e.ph+=mv*(u.t==2&&g<3?.40:.66)/AS*1.2;e.t=u.t;e.g=g;
  const h=!u.go&&u.cd>.62?Math.sin((1-u.cd)/.38*Math.PI):0,y=gY(u.x,u.y);putI(kind(u.t,g),u.x,y,u.y,e.r,AS,[e.ph,still?0:e.w,h,u.o]);
  const m=marks[u.o],i=m.count;if(i<400){m.count++;M4.makeScale(AS/1.12,1,AS/1.12).setPosition(u.x,y+.5,u.y);m.setMatrixAt(i,M4);m.setColorAt(i,o.sel&&o.sel.has(u.id)?SEL:RC[u.o])}
  if(gdt&&u.go&&Math.random()<gdt*(u.t==2?2.2:.5)&&y>.6)dust(u.x,u.y,1,u.t==2?.9:.6)}
 for(const[id,e]of st)if(!live.has(id)){st.delete(id);if(e.S==S&&e.t!=null){const burn=nukes.some(n=>n.t<1&&Math.hypot(n.x-e.x,n.z-e.y)<110);corpses.push({...e,t0:0,burn});if(e.t==2&&e.g>2){boom(e.x,gY(e.x,e.y)+4,e.y,1.1);for(let i=0;i<5;i++)smokeAt(e.x,gY(e.x,e.y)+3,e.y,.1,.9)}else dust(e.x,e.y,4)}}
 corpses=corpses.filter(c=>{c.t0+=gdt;if(c.t0>6||c.S!=S)return false;const f=Math.min(1,c.t0/.7),mech=c.t==2&&c.g>2;putI(kind(c.t,c.g),c.x,gY(c.x,c.y)-Math.max(0,c.t0-4.2)*1.5-(mech?.3:0),c.y,c.r,AS,[c.ph,0,mech?0:-Math.max(.01,f),c.o+(c.burn||mech?2:0)]);if(mech&&gdt&&Math.random()<gdt*5)smokeAt(c.x,gY(c.x,c.y)+4,c.y,.1,.7);return true});
 for(const v of S.v){const m=cars[ctx.age(v.o)>2?1:0],G=S.c[v.back?v.a:v.b];putI(m,v.x,gY(v.x,v.y),v.y,Math.atan2(G.x-v.x,G.y-v.y),.95,[(v.x+v.y)*.8,still||!o.running?0:1,0,v.o])}
 for(const m of[...Object.values(kinds),...cars]){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.userData.a.needsUpdate=true}}
 for(const m of marks){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 /* yeni atışlar */
 for(const f of o.fx){if(seen.has(f))continue;seen.add(f);if(f.txt)continue;if(f.nuke){nukes.push({x:f.x,z:f.y,t:0});continue}if(f.ruin){for(let i=0;i<4;i++)boom(f.x+(Math.random()-.5)*12,gY(f.x,f.y)+3+i*3,f.y+(Math.random()-.5)*12,.8);dust(f.x,f.y,10,1.8);continue}if(f.die)continue;if(f.dk){defFire(f,ctx.age(f.o));continue}const town=S.c.find(c=>Math.abs(c.x-f.x)<.1&&Math.abs(c.y-16-f.y)<.1),g=ctx.age(f.o),L=Math.hypot(f.X-f.x,f.Y-f.y)||1,dx=(f.X-f.x)/L,dz=(f.Y-f.y)/L,x0=f.x,z0=town?town.y:f.y+6,x1=f.X,z1=town?f.Y:f.Y+6;
  if(town){const y=3.4+(town.wall?9:12);if(g<2)for(let i=0;i<3;i++)shoot(x0+dx*20+(i-1)*3,z0+dz*18,x1+(i-1)*2.5,z1+(i%2)*2,{y0:y,k:0});else{const s=town.cap?1.5:1.1;muzzle(x0+dx*22,y-2,z0+dz*20,dx,dz,s);shoot(x0+dx*22,z0+dz*20,x1,z1,{y0:y-2,k:g>3?2:1})}}
  else if(f.l>.2){if(g<2)for(let i=0;i<3;i++)shoot(x0+(i-1)*3,z0+(i%2)*2,x1+(i-1)*2.6,z1+(i%2)*2,{k:0});else if(g==2){for(let i=0;i<3;i++)muzzle(x0+(i-1)*3+dx*3,gY(x0,z0)+6.4,z0+dz*3,dx,dz,.6)}else{muzzle(x0+dx*6,gY(x0,z0)+6.5,z0+dz*6,dx,dz,1);shoot(x0+dx*6,z0+dz*6,x1,z1,{k:g==3?1:2})}}
  else{const u=g>1;if(g>2){muzzle(x0+dx*5,gY(x0,z0)+6,z0+dz*5,dx,dz,.6)}else if(u)muzzle(x0+dx*4,gY(x0,z0)+6,z0+dz*4,dx,dz,.45);puff(mix(x0,x1,.6),gY(x1,z1)+6,mix(z0,z1,.6),{l:.12,a:.9,s0:1.5,s1:4,c:[5,4,2.2],k:2});dust(x1,z1,1,.7)}}
 let n=0;shots=shots.filter(s=>{s.t+=gdt;const k=s.t/s.l;if(k>=1){if(s.k)boom(s.c,s.y1-2,s.d,[0,.8,1,1.9,1.1][s.k]);else dust(s.c,s.d,1,.4);return false}
  const L=Math.hypot(s.a-s.c,s.b-s.d),ar=L*(s.k==2?.02:.16),x=mix(s.a,s.c,k),z=mix(s.b,s.d,k),y=mix(s.y0,s.y1,k)+4*ar*k*(1-k);
  if(s.k>2){puff(x,y,z,{l:.09,a:1,s0:s.k==3?4.4:3,s1:2,c:[4,1.8,.5],k:2});puff(x,y,z,{l:.8,a:.4,s0:2,s1:6,c:s.k==3?[.25,.23,.21]:[.8,.8,.78]})}
  else if(s.k){puff(x,y,z,{l:.07,a:1,s0:s.k==2?3:1.8,s1:1,c:s.k==2?[7,3.5,1]:[1.2,.7,.3],k:2});if(s.k==2)puff(x,y,z,{l:.6,a:.35,s0:1.4,s1:4,c:[.6,.6,.58]})}
  else if(n<200){Q.setFromAxisAngle(UP,Math.atan2(s.c-s.a,s.d-s.b));Q.multiply(Q2.setFromAxisAngle(AX,-Math.atan2((s.y1-s.y0)+4*ar*(1-2*k),L)));arrowM.setMatrixAt(n++,M4.compose(PV.set(x,y,z),Q,ONE.set(1,1,1)))}return true});arrowM.count=n;arrowM.visible=n>0;arrowM.instanceMatrix.needsUpdate=true;
 /* baca dumanı, yanan şehirler */
 if(!still)for(const c of S.c){const t=towns.get(c.id);if(!t)continue;for(const s of t.m.userData.smoke)if(Math.random()<dt*(s[3]||2.6))smokeAt(c.x+s[0],3.3+s[1],c.y+s[2],s[4]||.22,s[4]>.3?.45:.9);
  if(c.hp<.72&&gdt&&(!ctx.dead(c)||c.ash-S.time>40)){const b=(1-c.hp)*7;if(Math.random()<gdt*b*2.4){const a=(c.id*2.1+(Math.random()*4|0)*1.7),r=13;const x=c.x+Math.cos(a)*r,z=c.y+Math.sin(a)*r;puff(x+Math.random()*2,8+Math.random()*2,z,{vy:7,l:.5,a:.9,s0:5,s1:1.5,c:[5,1.9,.4],k:2});if(Math.random()<.45)smokeAt(x,11,z,.09,1.25)}}}
 rockets(S,gdt,still);alive(S,dt,still);
 let i=0;for(let k=ps.length-1;k>=0;k--){const p=ps[k];p.t+=o.running||p.k==0?dt*(o.running?o.speed:.6):0;if(p.t>=p.l){ps.splice(k,1);continue}}
 for(const p of ps){const f=p.t/p.l,d=dt*(o.running?o.speed:.6);p.x+=p.vx*d;p.y+=p.vy*d;p.z+=p.vz*d;p.vx*=1-d*.9;p.vz*=1-d*.9;pP[i*3]=p.x;pP[i*3+1]=p.y;pP[i*3+2]=p.z;pC.set([p.c[0],p.c[1],p.c[2],p.a*(p.k?1-f:Math.min(1,f*8)*(1-f))],i*4);pS[i*2]=mix(p.s0,p.s1,Math.sqrt(f));pS[i*2+1]=p.k?2:p.r;i++}
 pg.setDrawRange(0,i);for(const k in pg.attributes)pg.attributes[k].needsUpdate=true;uPx.value=vh*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360));
 const c=S.c[o.city];selRing.visible=!!c&&c.o==0;if(selRing.visible){const k=c.cap?1.12:.98;selRing.position.set(c.x,4.1,c.y);selRing.scale.set(k,1,k*.95)}
 light();if(shake>.01&&!still){aim();const a=shake*5/zoom;cam.position.x+=(Math.random()-.5)*a;cam.position.z+=(Math.random()-.5)*a;cam.updateMatrixWorld();shake*=Math.pow(.25,dt)}else if(shake){shake=0;aim()}if(frame<3||frame%2)sun.shadow.needsUpdate=true;R.render(scene,cam)}

/* ---------- düğmelerdeki asker resimleri ---------- */
function icons(cs,g){const s=new T.Scene(),c=new T.PerspectiveCamera(24,1,1,200),L=new T.DirectionalLight('#fff3dc',3.6);L.position.set(-6,9,8);s.add(L,new T.HemisphereLight('#cfe0ee','#6b6450',1.5));s.environment=scene.environment;s.environmentIntensity=.6;
 const z=R.getPixelRatio();R.setPixelRatio(1);R.setSize(160,160,false);
 cs.forEach((cv,t)=>{const m=inst(soldier(t,g),uMat,1);scene.remove(m);s.add(m);putI(m,0,0,0,.65,1,[0,0,0,0]);m.instanceMatrix.needsUpdate=m.userData.a.needsUpdate=true;const v=t==2&&g>2;c.position.set(0,v?14:11,v?37:44);c.lookAt(0,v?3:t==2?6.3:5.9,0);c.updateMatrixWorld();R.setClearColor(0,0);R.render(s,c);const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.drawImage(canvas,0,0,cv.width,cv.height);s.remove(m);m.geometry.dispose();m.dispose()});
 R.setPixelRatio(z);R.setSize(vw,vh,false)}

let lost=false;canvas.addEventListener('webglcontextlost',()=>lost=true);canvas.addEventListener('webglcontextrestored',()=>lost=false);
return{
 setMap(o){ctx={...ctx,...o};land();plant();bridge();ps.length=0;shots=[];corpses=[];nukes=[];st.clear();clearDefs()},
 refresh(S){ctx.S=S;cities();territory()},
 resize(w,h){vw=w;vh=h;flip=w>h*1.05;R.setPixelRatio(Math.min(pr,devicePixelRatio||1));R.setSize(w,h,false);fit()},
 render(...a){if(!lost)render(...a)},pick,project,scaleAt,icons,
 get zoom(){return zoom},
 /* ekrandaki bir noktayı sabit tutarak yakınlaş, sonra kaydır */
 zoomAt(k,X,Y){const a=pick(X,Y);zoom=cl(zoom*k,1,6.5);clampPan();const b=pick(X,Y);pan[0]+=a[0]-b[0];pan[1]+=a[1]-b[1];clampPan()},
 drag(X0,Y0,X1,Y1){const a=pick(X0,Y0),b=pick(X1,Y1);pan[0]+=a[0]-b[0];pan[1]+=a[1]-b[1];clampPan()},
 look(a,b,z){zoom=z;clampPan();pan=[a-base[0],b-base[1]];clampPan()},reset(){zoom=1;pan=[0,0];aim()},info:()=>R.info.render}
};
