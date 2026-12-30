/* Çağ ve Sınır: üç boyutlu görüntü.
   Oyun kuralları index.html içindedir, bu dosya yalnızca çizer.
   three.min.js yüklenemezse veya telefon WebGL desteklemezse oyun eski iki boyutlu çizimle devam eder.
   Bölümler: gürültü, geometri kalemi, arazi, deniz, ağaçlar, şehirler, askerler, parçacıklar, kamera. */
window.Grafik=function(canvas,K){
'use strict';
const T=THREE,W=480,H=760,TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,50,6000);
const uZ={value:1},uT={value:0},uCam={value:new T.Vector3()},uSun={value:new T.Vector3()};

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
 const p=[],n=[],uv=[],col=[],mt=[],part=[];let X=0,Y=0,Z=0,co=1,si=0,sc=1,pt=[0,0,0],tm=0;
 const o={
  at(x,z,r=0,s=1,y=0){X=x;Z=z;Y=y;co=Math.cos(r);si=Math.sin(r);sc=s;return o},
  part(a,b=0,c=0){pt=[a,b,c];return o},team(v){tm=v;return o},
  v(a,b,c,nx,ny,nz,u,v,cl,m){p.push(X+(a*co+c*si)*sc,Y+b*sc,Z+(-a*si+c*co)*sc);n.push(nx*co+nz*si,ny,-nx*si+nz*co);uv.push(u,v);col.push(cl[0],cl[1],cl[2]);mt.push(m);part.push(pt[0],pt[1],pt[2],tm)},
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
  geo(units){const g=new T.BufferGeometry(),F=(q,k)=>new T.Float32BufferAttribute(q,k);g.setAttribute('position',F(p,3));g.setAttribute('normal',F(n,3));g.setAttribute('color',F(col,3));if(units)g.setAttribute('aPart',F(part,4));else{g.setAttribute('uv',F(uv,2));g.setAttribute('aMat',F(mt,1))}return g}
 };return o}

/* ---------- arazi ---------- */
const E0=-70,GS=2.5,GW=249,GH=361;/* -70..550 x -70..830 */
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
float h=vW.y,sl=1.-normalize(vG).y;vec2 q=vec2(p.x/480.,p.y/760.);vec4 sp=texture2D(uS,q);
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
g*=.86+.28*smoothstep(.35,.65,texture2D(uN,p/520.+vec2(uT*.0035,uT*.002)).r);
diffuseColor.rgb=g;gR=mix(.96,.6,max(sn*.6,smoothstep(.5,.0,h)));gB=(1.-sn*.7)*(1.-sd*.6)*(.5+rk*.35);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
 .replace('#include <normal_fragment_maps>',`{vec2 e=vec2(.35,0.);float b0=texture2D(uN,p/21.).r*2.+texture2D(uN,p/6.3).g*.7,bx=texture2D(uN,(p+e)/21.).r*2.+texture2D(uN,(p+e)/6.3).g*.7,bz=texture2D(uN,(p+e.yx)/21.).r*2.+texture2D(uN,(p+e.yx)/6.3).g*.7;
normal=normalize(normal-mat3(viewMatrix)*vec3(bx-b0,0.,bz-b0)*gB*1.5);}`)};

function coastR(coast){const t=new Float32Array(720);for(let k=0;k<720;k++){const a=k/720*TAU,dx=Math.cos(a),dy=Math.sin(a);let best=300;for(let i=0;i<coast.length;i++){const A=coast[i],B=coast[(i+1)%coast.length],x0=A[0]-240,y0=A[1]-380,ex=B[0]-A[0],ey=B[1]-A[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-6)continue;const r=(x0*ey-y0*ex)/den,s=(x0*dy-y0*dx)/den;if(r>0&&s>=-.01&&s<=1.01){best=r;break}}t[k]=best}
 return(a,b)=>{let v=(Math.atan2(b-380,a-240)/TAU+1)%1*720;const i=v|0;v-=i;return mix(t[i],t[(i+1)%720],v)}}

function land(){const{coast,scenery,M,SITES,ROADS,riverY}=ctx,cr=coastR(coast),mt=scenery.filter(s=>s[2]==2),sd=ctx.no*50;
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const a=E0+i*GS,b=E0+j*GS;let s=cr(a,b)-Math.hypot(a-240,b-380);s*=.82;s+=(fbm(a/26,b/26,3,0,3)-.5)*13;
  let h=s<0?Math.max(-17,s*.42):s<9?s*.17:1.53+2.6*ss(9,34,s);
  h+=(fbm(a/62+sd,b/62,3,0,21)-.45)*9*ss(16,70,s);h=mix(h,Math.max(h,3+(h-3)*.12),ss(18,40,s));
  let m=0,m2=0;const wx=(fbm(a/17,b/17,3,0,71)-.5)*20,wy=(fbm(a/17,b/17,3,0,83)-.5)*20;for(const q of mt){const dx=a-q[0]+wx,dy=b-q[1]-1+wy,r=25+5*q[3],d=dx*dx+dy*dy;if(d<r*r){const v=q[3]*Math.pow(1-Math.sqrt(d)/r,1.45);if(v>m){m2=m;m=v}else if(v>m2)m2=v}}
  if(m>0){m=Math.min(1.35,m+m2*.35);h+=33*m*(.36+.95*ridge(a/21+sd,b/21,4,40))}
  if(M.river){const d=Math.abs(b-riverY(a)+(fbm(a/18,b/18,2,0,60)-.5)*5),w=ss(17,8,d)*ss(42,50,Math.hypot(a-240,b-380));h=mix(h,Math.min(h,-3.6),w)}
  let c=0;for(const q of SITES){const d=Math.hypot(q[0]-a,q[1]-b);if(d<66)c=Math.max(c,ss(65,50,d))}
  if(M.river&&c)c*=1-ss(17,8,Math.abs(b-riverY(a)))*ss(42,50,Math.hypot(a-240,b-380));
  h=mix(h,3.4,c);
  /* nehir Köprühan'ın iki yanından sığ geçitlerle dolanır */
  if(M.river){const d=Math.hypot(a-240,b-380);h=mix(h,Math.min(h,-1.5),ss(7,2.5,Math.abs(d-47)))}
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

function territory(){const S=ctx.S,cs=S.c.map(c=>[c.x,c.y,1/ctx.rad(c),c.o]);
 for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){const a=i*2+1,b=j*2+1,m=[1,1,1];for(const c of cs){const d=Math.hypot(c[0]-a,c[1]-b)*c[2];if(d<m[c[3]])m[c[3]]=d}
  const k=(j*TW+i)*4,f=o=>127.5+255*cl(Math.min(1,m[1-o],m[2])-m[o],-.49,.49);terD[k]=f(0);terD[k+1]=f(1);terD[k+3]=255}terTex.needsUpdate=true}

/* ---------- deniz ---------- */
const sea=new T.Mesh(new T.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uN,uT,uH:{value:hTex},uC:uCam,uSun},
 vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`varying vec3 w;uniform sampler2D uN,uH;uniform float uT;uniform vec3 uC,uSun;
void main(){vec2 p=w.xz;vec2 q=(p+70.)/vec2(622.5,902.5);float o=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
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
gl_FragColor=vec4(col,clamp(mix(.38,.97,smoothstep(.0,4.6,d))+fo*.6,0.,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sea.renderOrder=1;sea.position.set(240,0,380);scene.add(sea);

/* ---------- yapı malzemesi: taş, sıva, kiremit, cam desenleri ---------- */
const bMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
bMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN,uT});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aMat;varying float vM;varying vec2 vQ;varying vec3 vW;uniform float uT;').replace('#include <begin_vertex>',`#include <begin_vertex>
vM=aMat;vQ=uv;if(aMat>8.5&&aMat<9.5){float k=uv.x+3.5;transformed.z+=sin(k*1.1-uT*5.)*k*.13;transformed.y+=cos(k*.9-uT*4.)*k*.03;}vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vM;varying vec2 vQ;varying vec3 vW;uniform sampler2D uN;float gR=.9,gM=0.;
float ln(float x,float w){float a=fwidth(x),f=abs(fract(x-.5)-.5);return mix(1.-smoothstep(w,w+a*1.2,f),w*2.,smoothstep(.25,.7,a));}
float bx(vec2 q,vec2 s){vec2 a=fwidth(q),f=abs(fract(q)-.5);vec2 r=1.-smoothstep(s-a,s+a,f);return mix(r.x*r.y,s.x*s.y*4.,smoothstep(.3,.8,max(a.x,a.y)));}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
{int m=int(vM+.5);vec3 c=diffuseColor.rgb;vec2 q=vQ;vec4 n=texture2D(uN,vW.xz/19.+vW.y/13.),n2=texture2D(uN,vec2(vW.x+vW.z,vW.y*1.3)/5.);float g=.74+.34*n.r+.18*n2.g;
if(m==1||m==2||m==5){vec2 w=vec2(q.x/2.3+.5,q.y/3.2);float win=bx(w,vec2(.17,.24))*step(.25,q.y);
 if(m==2){float t=max(max(ln(q.x/2.3,.07),ln(q.y/3.2,.06)),ln((q.x+q.y*.72)/4.6,.04));c=mix(c,vec3(.075,.042,.022),t);}
 if(m==5){float rw=floor(q.y/.42);c*=.86+.3*fract(sin(rw*7.1+floor(q.x/.9+.5*mod(rw,2.))*3.7)*43.);c=mix(c,c*1.5+.03,max(ln(q.y/.42,.07),0.)*.5);}
 c=mix(c,vec3(.022,.026,.033),win*.92);gR=mix(.92,.3,win);c*=mix(.72,1.,smoothstep(0.,2.2,q.y));}
if(m==3){float rw=floor(q.y/1.05);float o=.5*mod(rw,2.);c*=.80+.36*fract(sin(rw*5.3+floor(q.x/1.7+o)*9.1)*57.);c*=1.-.5*max(ln(q.y/1.05,.05),ln(q.x/1.7+o,.035));c*=mix(.72,1.,smoothstep(0.,3.,q.y));}
if(m==4){float rw=q.y/.62;c*=.80+.34*fract(sin(floor(rw)*5.3+floor(q.x/.55)*9.1)*57.);c*=1.-.42*ln(rw,.12);c*=1.-.26*ln(q.x/.55,.12);gR=.78;}
if(m==6){vec2 w=vec2(q.x/1.25+.5,q.y/1.7);float gl=bx(w,vec2(.42,.40));vec2 id=floor(w);float r=fract(sin(id.x*12.7+id.y*78.2)*437.);c=mix(c,mix(vec3(.05,.10,.15),vec3(.16,.25,.32),r),gl);gR=mix(.6,.12,gl);gM=.55*gl;}
if(m==7){float f=ln(q.x/1.15,.26);c=mix(c,vec3(.14,.095,.05),f*.75);g=.7+.6*n2.g;}
if(m==8){c*=.74+.4*fract(sin(floor(q.x/.75)*9.1)*57.);c*=1.-.5*ln(q.x/.75,.06);}
if(m==9)c*=.82+.3*sin(q.x*1.6+vW.x);
if(m==10){c*=.7+.55*texture2D(uN,vec2(q.x/1.5,q.y/9.)).g;c*=1.-.25*ln(q.y/1.5,.1);}
if(m==11){gR=.35;gM=.7;}
diffuseColor.rgb=c*(m==6?1.:g);}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')};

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
let trees=[];
function plant(){const{scenery,SITES}=ctx,L=[[],[],[],[],[]],c=spl.getContext('2d'),d=c.getImageData(0,0,spl.width,spl.height).data;seed=99+ctx.no*7;
 const free=(a,b,hi)=>{if(a<8||b<8||a>472||b>752)return false;const h=hAt(a,b);if(h<1.9||h>hi)return false;if(SITES.some(s=>Math.hypot(s[0]-a,s[1]-b)<(ctx.M.river?42:51)))return false;return d[((b*2|0)*spl.width+(a*2|0))*4]<70};
 const add=(k,a,b,s)=>L[k].push([a,b,s*(.8+rnd()*.45),rnd()*TAU]);
 for(const[a,b,k,z]of scenery){if(k==1){const f=vn(a/70,b/70,0,5)>.52?2:0;for(let i=0;i<7;i++){const r=11*Math.sqrt(rnd()),t=rnd()*TAU,x=a+r*Math.cos(t),y=b+r*Math.sin(t);if(free(x,y,16))add(rnd()<.8?f:1,x,y,z*.92)}for(let i=0;i<2;i++){const x=a+(rnd()-.5)*34,y=b+(rnd()-.5)*34;if(free(x,y,12))add(3,x,y,.9)}}
  else if(k==2){for(let i=0;i<4;i++){const t=rnd()*TAU,r=13+rnd()*11,x=a+r*Math.cos(t),y=b+r*Math.sin(t);if(free(x,y,12.5))add(rnd()<.7?2:4,x,y,.8)}}
  else{if(free(a,b,10))add(rnd()<.5?1:3,a,b,.9);const x=a+rnd()*30-15,y=b+rnd()*30-15;if(free(x,y,10))add(rnd()<.6?3:4,x,y,.8)}}
 for(let i=0;i<90;i++){const x=20+rnd()*440,y=20+rnd()*720;if(free(x,y,10))add([0,1,3,3,4][rnd()*5|0],x,y,.75)}
 for(const m of trees){scene.remove(m);m.dispose()}const M=new T.Matrix4(),Q=new T.Quaternion(),U=new T.Vector3(0,1,0),V=new T.Vector3(),Sc=new T.Vector3(),col=new T.Color();
 trees=L.map((l,k)=>{const m=new T.InstancedMesh(treeG[k],nMat,Math.max(1,l.length));m.count=l.length;l.forEach(([a,b,s,r],i)=>{M.compose(V.set(a,hAt(a,b)-.2,b),Q.setFromAxisAngle(U,r),Sc.set(s,s*(.9+rnd()*.25),s));m.setMatrixAt(i,M);const v=.8+rnd()*.45;m.setColorAt(i,col.setRGB(v*(.95+rnd()*.25),v,v*.92))});m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m})}

/* ---------- köprüler ---------- */
let bridges=null;
function bridge(){if(bridges){scene.remove(bridges);bridges.geometry.dispose();bridges=null}if(!ctx.M.river)return;const p=Pen(),st=C('#a3927a'),wd=C('#7c5a37');
 const span=(a,b,r,len)=>{p.at(a,b,r);const N=10,rise=len*.041,y=i=>3.1+rise*Math.sin(i/N*Math.PI),z=i=>(i/N-.5)*len;
  for(let i=0;i<N;i++){const A=y(i),B=y(i+1),z0=z(i),z1=z(i+1);p.quad([-5,A,z0],[-5,B,z1],[5,B,z1],[5,A,z0],wd,8);for(const s of[-5,5]){const q=s<0?[[s,-5,z0],[s,-5,z1],[s,B+1.3,z1],[s,A+1.3,z0]]:[[s,-5,z1],[s,-5,z0],[s,A+1.3,z0],[s,B+1.3,z1]];if(i%3==1)q[0][1]=q[1][1]=(A+B)/2-1.7;p.quad(...q,st,3);p.quad(q[1],q[0],q[3],q[2],st,3);const k=.45;p.quad([s-k,A+1.3,z0],[s-k,B+1.3,z1],[s+k,B+1.3,z1],[s+k,A+1.3,z0],shade(st,1.2))}}};
 for(const a of ctx.M.bridge)span(a,ctx.riverY(a),0,46);
 for(const[i,j]of ctx.ROADS){const A=ctx.SITES[i],B=ctx.SITES[j],cx=(A[0]+B[0])/2+(i%2?14:-14),cy=(A[1]+B[1])/2,q=t=>[(1-t)*(1-t)*A[0]+2*t*(1-t)*cx+t*t*B[0],(1-t)*(1-t)*A[1]+2*t*(1-t)*cy+t*t*B[1]];
  for(let t=0;t<1;t+=.01){const u=q(t),v=q(t+.01),f=e=>Math.hypot(e[0]-240,e[1]-380)-47;if(f(u)*f(v)<=0)span(u[0],u[1],Math.atan2(v[0]-u[0],v[1]-u[1]),24)}}
 bridges=new T.Mesh(p.geo(),bMat);bridges.castShadow=bridges.receiveShadow=true;scene.add(bridges)}

/* ---------- şehirler ---------- */
const TC=[C('#c22a1a'),C('#2546c4'),C('#8a8272')];
function town(c,g){const p=Pen(),K=c.cap?1.24:1,o=c.o,tc=TC[o];seed=31+c.id*977+g*13;const smoke=[];
 const pick=a=>a[rnd()*a.length|0],stone=C('#a89c86'),dark=C('#4a4038');
 const walls=[['#cdb591','#bfa27a','#d9c7a4'],['#cfc0a0','#bba888','#d8ccb2'],['#d9c8a3','#c9a98a','#dcd2bd'],['#8a4a38','#76402f','#9a6048'],['#b9b7b0','#a3a6a6','#c9c3b5']][g].map(C),
  roofs=[['#a8663c','#9c7a44','#b0713f'],['#6e4032','#5b4a40','#7d4a34'],['#a24a30','#8f4129','#ad5a38'],['#4d4a4a','#5a4a42','#65605c'],['#7d7f80','#8d8a84','#6b7072']][g].map(C);
 const roof=()=>o<2&&rnd()<.42?blend(pick(roofs),tc,.62):pick(roofs);
 const house=(x,z,r)=>{p.at(x*K,z*K,r);const w=4.6+rnd()*2.6,d=3.8+rnd()*1.6,wl=pick(walls),rf=roof();
  if(g==0){const h=3.2+rnd()*1.6;if(rnd()<.35){p.box(0,0,0,w,h,d,wl,1,shade(wl,.9));p.box(0,h,d/2-.15,w,.5,.3,wl).box(0,h,-d/2+.15,w,.5,.3,wl)}else{p.box(0,0,0,w,h,d,wl,1);p.gable(0,h,0,w,1.7,d,rf,wl,rnd()<.4?10:4)}}
  else if(g==1){const h=3.4+rnd()*3.2;p.box(0,0,0,w,1,d,stone,3).box(0,1,0,w+.3,h-1,d+.3,wl,2);p.gable(0,h,0,w,3.2,d+.3,rf,wl,4,2);p.box(w*.28,h+1,-.6,.7,3,.7,stone,3)}
  else if(g==2){const h=6.4+(rnd()<.35?3.2:0);p.box(0,0,0,w,h,d,wl,1).box(0,h-.25,0,w+.5,.4,d+.5,shade(wl,1.1));p.hip(0,h+.1,0,w,2.3,d,rf);p.box(w*.25,h+.8,.4,.6,2.2,.6,wl)}
  else if(g==3){const h=6.4+(rnd()<.45?3.2:0);p.box(0,0,0,w,h,d,wl,5).box(0,h-.3,0,w+.4,.4,d+.4,C('#b5a68c'));p.gable(0,h+.1,0,w,2,d,rf,wl,4,0);p.box(-w*.3,h+.6,0,.8,2.7,.8,shade(wl,.8))}
  else{const t=rnd(),h=t<.45?6.4+rnd()*6:12+rnd()*11;if(t<.45)p.box(0,0,0,w,h,d,wl,1,shade(wl,.7));else p.box(0,0,0,w*.85,h,w*.85,C('#8c98a0'),6,C('#6b7072'));p.box(w*.1,h,0,w*.35,1.1,d*.4,C('#8d8f8e'));if(h>18)p.tube([0,h,0],[0,h+4.5,0],.14,.05,C('#bbbbbb'),4)}};
 /* ev halkaları */
 for(let i=0,n=8;i<n;i++){const a=i/n*TAU+.35+rnd()*.2;house(Math.cos(a)*13.5,Math.sin(a)*12.5,-a+Math.PI/2+(rnd()-.5)*.3)}
 for(let i=0,n=14;i<n;i++){const a=i/n*TAU+rnd()*.14;if(Math.abs(Math.sin(a)-1)<.05)continue;if(rnd()<.9)house(Math.cos(a)*22.5,Math.sin(a)*20.5,-a+Math.PI/2+(rnd()-.5)*.35)}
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
function cities(){for(const c of ctx.S.c){const g=ctx.age(c.o),k=[ctx.no,c.o,g,c.farm,c.market,c.wall,c.cap].join();const t=towns.get(c.id);if(t&&t.k==k)continue;if(t){scene.remove(t.m);t.m.geometry.dispose()}const m=town(c,g);scene.add(m);towns.set(c.id,{k,m})}}

/* ---------- askerler ---------- */
const skin=C('#c99770'),leather=C('#4d3420'),steel=C('#a9adb0'),bronze=C('#b1843a'),wood=C('#6b4a2a'),black=C('#1f1d1b'),khaki=C('#6d6644'),olive=C('#454f34'),hide=C('#5e3c22'),white=C('#d8d0bd');
/* parça numaraları: 0 gövde, 1 sol bacak, 2 sağ bacak, 3 silahlı kol, 4 tekerlek */
function man(p,g,o={}){const s=o.sit,cloth=g>2?(g==3?khaki:olive):null,tm=()=>p.team(cloth?.35:1),tc=cloth||C('#ffffff'),y=o.y||0;
 const pants=[skin,C('#5b4a35'),white,khaki,olive][g];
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
 p.part(3,y+6.2,0);tm();p.tube([1.45,y+6.3,0],[1.8,y+5,.4],.46,.4,tc,6,0,0).team(0).tube([1.8,y+5,.4],[1.6,y+4.6,1.5],.36,.3,skin,5);return p}
const gun=(p,y,l,c=wood)=>p.tube([1.5,y+5,.2],[.9,y+5.5,2],.32,.22,c,5).tube([.9,y+5.5,2],[.1,y+6.2,l],.15,.12,black,5);
function soldier(t,g){const p=Pen();
 const inf=(x,z,f)=>{p.at(x,z,0,.92);man(p,g);f(p);p.part(0)};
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
  const horse=(x,z,co)=>{p.at(x,z,0,1);const y=5;p.part(0).team(0).ball(0,y,0,1.65,1.75,3.5,co,9,6).ball(0,y+.1,2.3,1.5,1.7,1.6,co,8,5).ball(0,y+.2,-2.4,1.6,1.7,1.6,co,8,5).tube([0,y+.8,3],[0,y+3.6,5.1],1.15,.62,co,7).tube([0,y+3.9,4.7],[0,y+2.6,7],.72,.42,co,7).tube([-.3,y+4.2,4.8],[-.4,y+5,4.8],.2,.05,co,4).tube([.3,y+4.2,4.8],[.4,y+5,4.8],.2,.05,co,4).tube([0,y+4,4.4],[0,y+1.6,2.5],.3,.4,black,4).tube([0,y+.9,-3.8],[0,y-2,-4.6],.45,.12,black,5);
   for(const[a,b,k]of[[-.9,2.4,1],[.9,2.4,2],[-.9,-2.6,2],[.9,-2.6,1]])p.part(k,y-.6,b).tube([a,y-.4,b],[a,2.3,b+.1],.6,.36,co,6).tube([a,2.4,b+.1],[a,.1,b],.34,.3,shade(co,.6),5);
   p.part(0).team(1).box(0,y+1.45,-.3,2.6,.35,3.4,C('#ffffff'));if(g==1)p.box(-1.7,y-1.8,-.3,.15,3.4,5.4,C('#ffffff')).box(1.7,y-1.8,-.3,.15,3.4,5.4,C('#ffffff'));p.team(0);
   man(p,g,{sit:1,y:4.1});if(g==1)p.tube([1.9,8.6,-2.4],[1.7,9.3,9],.17,.1,wood,5).team(1).box(1.75,8.4,6.4,.06,1.2,1.6,C('#ffffff')).team(0);else p.tube([1.6,8.8,1.5],[1.9,11.6,3.2],.14,.04,steel,4).tube([1.4,8.8,1.5],[1.8,8.8,1.5],.25,.25,bronze,4);p.part(0)};
  horse(-2.9,-1.6,hide);horse(2.9,1.4,C('#3f2a1c'))}
 else{const bc=g==3?C('#6f6b4c'):C('#59603f'),dk=shade(bc,.65);p.at(0,0,0,1);
  if(g==3){for(const s of[-1,1])for(const z of[-3.6,3.4])p.part(4,1.6,z).team(0).tube([s*2.2,1.6,z],[s*3,1.6,z],1.6,1.6,black,12).tube([s*2.9,1.6,z],[s*3.1,1.6,z],.7,.7,dk,8);p.part(0).team(.13).box(0,1.7,-.4,4.4,2.7,10,bc);p.quad([-2.2,1.8,4.6],[2.2,1.8,4.6],[1.7,3.4,7],[-1.7,3.4,7],bc).quad([-1.7,3.4,7],[1.7,3.4,7],[2.2,4.4,4.6],[-2.2,4.4,4.6],bc).tri([2.2,1.8,4.6],[2.2,4.4,4.6],[1.7,3.4,7],bc).tri([-2.2,4.4,4.6],[-2.2,1.8,4.6],[-1.7,3.4,7],bc);p.team(1).tube([0,4.3,-.4],[0,6.5,-.4],1.9,1.65,C('#cfcabb'),10);p.team(0).tube([0,5.5,1],[0,5.7,5],.24,.18,black,6)}
  else{p.part(0).team(0);for(const s of[-1,1]){p.box(s*3,.3,0,1.7,2,12,black);for(let i=-2;i<3;i++)p.tube([s*3,1.3,i*2.4],[s*3.95,1.3,i*2.4],1,1,dk,9)}p.team(.13).box(0,1.7,-.3,5,1.7,11.6,bc);p.quad([-2.5,1.7,5.5],[2.5,1.7,5.5],[2.5,3.4,3.6],[-2.5,3.4,3.6],bc).box(-3.1,2.4,-.3,1.7,.5,12.2,bc).box(3.1,2.4,-.3,1.7,.5,12.2,bc);p.team(.2).box(0,3.4,-1,4.4,1.9,5.4,bc);p.quad([-2.2,3.4,1.7],[2.2,3.4,1.7],[1.6,5.3,1.2],[-1.6,5.3,1.2],bc);p.team(1).box(0,5.3,-1.4,2.6,.35,2.6,C('#d6d2c4'));p.team(0).tube([0,4.4,1.4],[0,4.7,9.6],.36,.28,dk,7).tube([0,4.7,8.8],[0,4.7,9.9],.42,.42,dk,7).tube([-1.6,5.2,-3],[-1.7,9,-3.4],.07,.03,black,3)}}
 return p.geo(1)}
const uMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.06}),uDep={uA:uTeam[0],uB:uTeam[1]};
uMat.onBeforeCompile=s=>{Object.assign(s.uniforms,uDep);
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aPart,aInst;uniform vec3 uA,uB;/* aInst: adım, yürüme, vuruş, takım */
void bend(inout vec3 v,vec3 pv,float a){float c=cos(a),s=sin(a);vec2 q=v.yz-pv.yz;v.yz=pv.yz+vec2(q.x*c-q.y*s,q.x*s+q.y*c);}
float ang(){float k=aPart.x;if(k<.5)return 0.;if(k<1.5)return sin(aInst.x)*.62*aInst.y;if(k<2.5)return -sin(aInst.x)*.62*aInst.y;if(k<3.5)return -aInst.z*.55+sin(aInst.x)*.10*aInst.y;return aInst.x*.7*aInst.y;}`)
 .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat an=ang();bend(objectNormal,vec3(0.),an);')
 .replace('#include <begin_vertex>','#include <begin_vertex>\nbend(transformed,vec3(0.,aPart.y,aPart.z),an);transformed.y+=abs(sin(aInst.x))*.35*aInst.y;transformed.z-=aInst.z*.35;')
 .replace('#include <color_vertex>','#include <color_vertex>\nvec3 tc=mix(uA,uB,step(.5,aInst.w))*vec3(.72,.8,.78)+.012;vColor.rgb=mix(vColor.rgb,vColor.rgb*tc,aPart.w>.9?1.:0.);if(aPart.w>.1&&aPart.w<.9)vColor.rgb=mix(vColor.rgb,tc*.55,aPart.w);')};
const CAP=160,kinds={};
const inst=(geo,mat,cap=CAP)=>{const m=new T.InstancedMesh(geo,mat,cap),a=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(T.DynamicDrawUsage);m.instanceMatrix.setUsage(T.DynamicDrawUsage);geo.setAttribute('aInst',a);m.userData.a=a;m.count=0;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m};
const kind=(t,g)=>kinds[t+'_'+g]||(kinds[t+'_'+g]=inst(soldier(t,g),uMat));
const carG=[(()=>{const p=Pen();p.at(0,0);p.part(0).ball(0,4,7,1.4,1.5,3,hide,8,5).tube([0,4.6,9.2],[0,7,10.8],.9,.5,hide,6).tube([0,7.2,10.4],[0,6.2,12.3],.6,.36,hide,6);for(const[a,b,k]of[[-.8,9,1],[.8,9,2],[-.8,5,2],[.8,5,1]])p.part(k,3.5,b).tube([a,3.6,b],[a,.1,b],.48,.28,shade(hide,.8),5);
 p.part(0).box(0,2,-2,4,1.2,8,wood).tube([-1.2,2.6,2],[-1.2,3.6,7],.12,.1,wood,4).tube([1.2,2.6,2],[1.2,3.6,7],.12,.1,wood,4);for(const s of[-2.2,2.2])for(const z of[-4.4,.6])p.part(4,1.5,z).tube([s-.2,1.5,z],[s+.2,1.5,z],1.5,1.5,wood,10);
 p.part(0);for(let i=0;i<8;i++){const a=i/8*Math.PI,b=(i+1)/8*Math.PI,q=(v,z)=>[Math.cos(v)*2.1,3.1+Math.sin(v)*3,z];p.team(i==3||i==4?1:0).quad(q(a,1.8),q(a,-6),q(b,-6),q(b,1.8),i==3||i==4?C('#ffffff'):C('#d9cdb0')).tri(q(a,1.8),q(b,1.8),[0,3.1,1.8],C('#8b7f66')).tri(q(b,-6),q(a,-6),[0,3.1,-6],C('#8b7f66'))}return p.geo(1)})(),
 (()=>{const p=Pen();p.at(0,0);for(const s of[-1,1])for(const z of[-4,-1.6,4])p.part(4,1.3,z).tube([s*1.7,1.3,z],[s*2.4,1.3,z],1.3,1.3,black,10);p.part(0).box(0,1.3,.4,3.6,.8,12.4,black).box(0,2,4.8,4,3.4,3,C('#8d8f86')).box(0,3.7,6.35,3.4,1.3,.1,black).team(1).box(0,2,-2.2,4.4,4.6,8.6,C('#e8e2d2')).team(0);return p.geo(1)})()];
const cars=carG.map(g=>inst(g,uMat,24));
/* yerdeki takım işaretleri: kırmızı yuvarlak, mavi kare */
const ringMat=new T.MeshBasicMaterial({transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30,toneMapped:false});
const mark=g=>{const m=new T.InstancedMesh(g.rotateX(-Math.PI/2),ringMat,300);m.setColorAt(0,new T.Color(1,1,1));m.count=0;m.frustumCulled=false;m.renderOrder=2;scene.add(m);return m};
const marks=[mark(new T.RingGeometry(6.5,7.5,28)),mark(new T.RingGeometry(7.6,8.8,4,1,Math.PI/4))];
const selRing=new T.Mesh(new T.RingGeometry(34.4,35.8,72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffe9a0',transparent:true,opacity:.9,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30}));selRing.renderOrder=2;selRing.visible=false;scene.add(selRing);

/* ---------- parçacıklar: duman, toz, ateş, ok ---------- */
const PN=700,ps=[],pg=new T.BufferGeometry(),pP=new Float32Array(PN*3),pC=new Float32Array(PN*4),pS=new Float32Array(PN*2);
pg.setAttribute('position',new T.BufferAttribute(pP,3));pg.setAttribute('aC',new T.BufferAttribute(pC,4));pg.setAttribute('aS',new T.BufferAttribute(pS,2));
const uPx={value:1},pts=new T.Points(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uPx,uN},
 vertexShader:'attribute vec4 aC;attribute vec2 aS;varying vec4 c;varying vec2 s;uniform float uPx;void main(){c=aC;s=aS;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(400.,aS.x*uPx/-m.z);}',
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

/* ---------- kamera ---------- */
let vw=1,vh=1,flip=false,dist=1000,pitch=1,base=[240,380],zoom=1,pan=[0,0],pr=2;const V=new T.Vector3(),F=new T.Vector3();
const fwd=()=>flip?[-1,0]:[0,-1];/* ekranın yukarısı */
function aim(z=zoom,px=pan[0],pz=pan[1],d=dist){const p=pitch-(z>1?.20*Math.min(1,(z-1)/2):0),[ux,uz]=fwd(),D=d/z,tx=base[0]+px,tz=base[1]+pz;F.set(tx,3,tz);
 cam.position.set(tx-ux*Math.cos(p)*D,3+Math.sin(p)*D,tz-uz*Math.cos(p)*D);cam.up.set(0,1,0);cam.lookAt(F);cam.near=D*.35;cam.far=D*3+400;cam.updateProjectionMatrix();cam.updateMatrixWorld();uCam.value.copy(cam.position)}
function fit(){cam.aspect=vw/vh;const w=flip?800:500,h=flip?500:800;pitch=Math.asin(cl((w*vh/vw)/h*.98,.76,.9));base=[240,380];const pt=[];for(let i=0;i<40;i++){const a=i/40*TAU,q=(v,n)=>Math.sign(v)*Math.pow(Math.abs(v),n);pt.push([240+224*q(Math.cos(a),.62),380+372*q(Math.sin(a),.62)])}
 const ext=()=>{let a=9,b=-9,c=9,d=-9;for(const q of pt){V.set(q[0],2,q[1]).project(cam);a=Math.min(a,V.x);b=Math.max(b,V.x);c=Math.min(c,V.y);d=Math.max(d,V.y)}return[a,b,c,d]};
 let lo=300,hi=5000;for(let i=0;i<22;i++){dist=(lo+hi)/2;let e;for(let k=0;k<4;k++){aim(1,0,0);e=ext();const u=fwd(),m=(e[2]+e[3])/2*dist*Math.tan(cam.fov*Math.PI/360)/Math.sin(pitch);base[0]+=u[0]*m;base[1]+=u[1]*m}aim(1,0,0);e=ext();if(e[0]<-.985||e[1]>.985||e[2]<-.97||e[3]>.95)lo=dist;else hi=dist}dist=hi;clampPan()}
function clampPan(){zoom=cl(zoom,1,5);const k=1-1/zoom;pan[0]=cl(pan[0],-235*k,235*k);pan[1]=cl(pan[1],-365*k,365*k);aim()}
const pick=(X,Y)=>{V.set(X/vw*2-1,1-Y/vh*2,.5).unproject(cam).sub(cam.position).normalize();const o=cam.position;let t=(o.y-45)/-V.y,p=t;for(let i=0;i<220;i++){const a=o.x+V.x*t,b=o.z+V.z*t,y=o.y+V.y*t;if(y<Math.max(0,hAt(a,b))){let l=p,h=t;for(let k=0;k<8;k++){const m=(l+h)/2;o.y+V.y*m<Math.max(0,hAt(o.x+V.x*m,o.z+V.z*m))?h=m:l=m}t=h;break}p=t;t+=1.2}return[o.x+V.x*t,o.z+V.z*t]};
const project=(a,b,h=0)=>{V.set(a,gY(a,b)+h,b).project(cam);return[(V.x+1)/2*vw,(1-V.y)/2*vh]};
const scaleAt=(a,b)=>{V.set(a,3,b);return vh/(2*Math.tan(cam.fov*Math.PI/360)*V.distanceTo(cam.position))};
function light(){const[ux,uz]=fwd(),rx=-uz,rz=ux;/* güneş ekranın sol üstünde */
 const s=V.set(-rx*.78+ux*.34,.80,-rz*.78+uz*.34).normalize();uSun.value.copy(s);const r=Math.min(440,430/zoom*1.12+18),k=sun.shadow.camera,q=r/1024,sx=Math.round((base[0]+pan[0])/q)*q,sz=Math.round((base[1]+pan[1])/q)*q;sun.target.position.set(sx,0,sz);sun.position.set(sx+s.x*700,s.y*700,sz+s.z*700);
 if(k.right!=r){k.left=k.bottom=-r;k.right=k.top=r;k.near=150;k.far=1300;k.updateProjectionMatrix()}}

/* ---------- her kare ---------- */
const st=new Map,M4=new T.Matrix4(),Q=new T.Quaternion(),Q2=new T.Quaternion(),UP=new T.Vector3(0,1,0),AX=new T.Vector3(1,0,0),AZ=new T.Vector3(0,0,1),ONE=new T.Vector3(),PV=new T.Vector3(),CO=new T.Color();let AS=1.12;
const RC=[new T.Color('#ff5a45'),new T.Color('#5f86ff')],SEL=new T.Color('#fff2b8');
const putI=(m,x,y,z,r,s,a,fall=0,ax=AX)=>{if(m.count>=m.instanceMatrix.count)return;const i=m.count++;Q.setFromAxisAngle(UP,r);if(fall)Q.multiply(Q2.setFromAxisAngle(ax,-fall));m.setMatrixAt(i,M4.compose(PV.set(x,y,z),Q,ONE.set(s,s,s)));m.userData.a.array.set(a,i*4)};
let frame=0,slow=0,q=0;
function render(S,dt,o){ctx.S=S;frame++;uZ.value=1/Math.sqrt(zoom);AS=mix(1.65,1.05,cl((zoom-1)/1.8));const still=o.calm;if(!still)uT.value+=dt;const gdt=o.running?dt*o.speed:0;
 /* yavaş telefonda çözünürlüğü düşür */
 if(dt>.034)slow++;else slow=Math.max(0,slow-.5);if(slow>70&&q<2){q++;slow=0;pr=[2,1.5,1.15][q];if(q==2){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null}R.setPixelRatio(Math.min(pr,devicePixelRatio||1));R.setSize(vw,vh,false)}
 for(const k in kinds)kinds[k].count=0;for(const c of cars)c.count=0;for(const m of marks)m.count=0;
 const live=new Set;
 for(const u of S.u){live.add(u.id);const g=ctx.age(u.o);let e=st.get(u.id);if(!e||e.o!=u.o||e.S!=S){e={x:u.x,y:u.y,r:u.o?Math.PI:0,w:0,ph:u.id*1.7,o:u.o,S,flip};e.r=u.o?0:Math.PI;st.set(u.id,e)}
  const dx=u.x-e.x,dy=u.y-e.y,mv=Math.hypot(dx,dy);e.x=u.x;e.y=u.y;let to=null;if(u.ax!=null&&u.cd>.0&&!u.go)to=Math.atan2(u.ax-u.x,u.ay-u.y);else if(u.go&&mv>.02&&mv<20)to=Math.atan2(dx,dy);
  if(to!=null){let d=(to-e.r)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;e.r+=d*Math.min(1,gdt*7)}
  e.w+=((u.go?1:0)-e.w)*Math.min(1,gdt*8);if(o.running)e.ph+=mv*(u.t==2&&g<3?.42:.62);e.t=u.t;e.g=g;
  const h=!u.go&&u.cd>.62?Math.sin((1-u.cd)/.38*Math.PI):0,y=gY(u.x,u.y);putI(kind(u.t,g),u.x,y,u.y,e.r,AS,[e.ph,still?0:e.w,h,u.o]);
  const m=marks[u.o],i=m.count;if(i<300){m.count++;M4.makeScale(AS/1.12,1,AS/1.12).setPosition(u.x,y+.5,u.y);m.setMatrixAt(i,M4);m.setColorAt(i,o.sel&&o.sel.has(u.id)?SEL:RC[u.o])}
  if(gdt&&u.go&&Math.random()<gdt*(u.t==2?2.2:.5)&&y>.6)dust(u.x,u.y,1,u.t==2?.9:.6)}
 for(const[id,e]of st)if(!live.has(id)){st.delete(id);if(e.S==S&&e.t!=null){corpses.push({...e,t0:0});if(e.t==2&&e.g>2){boom(e.x,gY(e.x,e.y)+4,e.y,1.1);for(let i=0;i<5;i++)smokeAt(e.x,gY(e.x,e.y)+3,e.y,.1,.9)}else dust(e.x,e.y,4)}}
 corpses=corpses.filter(c=>{c.t0+=gdt;if(c.t0>6||c.S!=S)return false;const f=Math.min(1,c.t0/.45),mech=c.t==2&&c.g>2;putI(kind(c.t,c.g),c.x,gY(c.x,c.y)-Math.max(0,c.t0-4.2)*2.4+(mech?-.3:.7*f),c.y,c.r,AS,[c.ph,0,0,c.o],mech?0:f*f*1.45,c.t==2?AZ:AX);if(mech&&gdt&&Math.random()<gdt*5)smokeAt(c.x,gY(c.x,c.y)+4,c.y,.1,.7);return true});
 for(const v of S.v){const m=cars[ctx.age(v.o)>2?1:0],G=S.c[v.back?v.a:v.b];putI(m,v.x,gY(v.x,v.y),v.y,Math.atan2(G.x-v.x,G.y-v.y),.95,[(v.x+v.y)*.8,still||!o.running?0:1,0,v.o])}
 for(const m of[...Object.values(kinds),...cars]){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.userData.a.needsUpdate=true}}
 for(const m of marks){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 /* yeni atışlar */
 for(const f of o.fx){if(seen.has(f))continue;seen.add(f);if(f.txt)continue;if(f.die)continue;const town=S.c.find(c=>Math.abs(c.x-f.x)<.1&&Math.abs(c.y-16-f.y)<.1),g=ctx.age(f.o),L=Math.hypot(f.X-f.x,f.Y-f.y)||1,dx=(f.X-f.x)/L,dz=(f.Y-f.y)/L,x0=f.x,z0=town?town.y:f.y+6,x1=f.X,z1=town?f.Y:f.Y+6;
  if(town){const y=3.4+(town.wall?9:12);if(g<2)for(let i=0;i<3;i++)shoot(x0+dx*20+(i-1)*3,z0+dz*18,x1+(i-1)*2.5,z1+(i%2)*2,{y0:y,k:0});else{const s=town.cap?1.5:1.1;muzzle(x0+dx*22,y-2,z0+dz*20,dx,dz,s);shoot(x0+dx*22,z0+dz*20,x1,z1,{y0:y-2,k:g>3?2:1})}}
  else if(f.l>.2){if(g<2)for(let i=0;i<3;i++)shoot(x0+(i-1)*3,z0+(i%2)*2,x1+(i-1)*2.6,z1+(i%2)*2,{k:0});else if(g==2){for(let i=0;i<3;i++)muzzle(x0+(i-1)*3+dx*3,gY(x0,z0)+6.4,z0+dz*3,dx,dz,.6)}else{muzzle(x0+dx*6,gY(x0,z0)+6.5,z0+dz*6,dx,dz,1);shoot(x0+dx*6,z0+dz*6,x1,z1,{k:g==3?1:2})}}
  else{const u=g>1;if(g>2){muzzle(x0+dx*5,gY(x0,z0)+6,z0+dz*5,dx,dz,.6)}else if(u)muzzle(x0+dx*4,gY(x0,z0)+6,z0+dz*4,dx,dz,.45);puff(mix(x0,x1,.6),gY(x1,z1)+6,mix(z0,z1,.6),{l:.12,a:.9,s0:1.5,s1:4,c:[5,4,2.2],k:2});dust(x1,z1,1,.7)}}
 let n=0;shots=shots.filter(s=>{s.t+=gdt;const k=s.t/s.l;if(k>=1){if(s.k)boom(s.c,s.y1-2,s.d,s.k==2?1:.8);else dust(s.c,s.d,1,.4);return false}
  const L=Math.hypot(s.a-s.c,s.b-s.d),ar=L*(s.k==2?.02:.16),x=mix(s.a,s.c,k),z=mix(s.b,s.d,k),y=mix(s.y0,s.y1,k)+4*ar*k*(1-k);
  if(s.k){puff(x,y,z,{l:.07,a:1,s0:s.k==2?3:1.8,s1:1,c:s.k==2?[7,3.5,1]:[1.2,.7,.3],k:2});if(s.k==2)puff(x,y,z,{l:.6,a:.35,s0:1.4,s1:4,c:[.6,.6,.58]})}
  else if(n<200){Q.setFromAxisAngle(UP,Math.atan2(s.c-s.a,s.d-s.b));Q.multiply(Q2.setFromAxisAngle(AX,-Math.atan2((s.y1-s.y0)+4*ar*(1-2*k),L)));arrowM.setMatrixAt(n++,M4.compose(PV.set(x,y,z),Q,ONE.set(1,1,1)))}return true});arrowM.count=n;arrowM.visible=n>0;arrowM.instanceMatrix.needsUpdate=true;
 /* baca dumanı, yanan şehirler */
 if(!still)for(const c of S.c){const t=towns.get(c.id);if(!t)continue;for(const s of t.m.userData.smoke)if(Math.random()<dt*2.6)smokeAt(c.x+s[0],3.3+s[1],c.y+s[2],.22,.9);
  if(c.hp<.72&&gdt){const b=(1-c.hp)*7;if(Math.random()<gdt*b*2.4){const a=(c.id*2.1+(Math.random()*4|0)*1.7),r=13;const x=c.x+Math.cos(a)*r,z=c.y+Math.sin(a)*r;puff(x+Math.random()*2,8+Math.random()*2,z,{vy:7,l:.5,a:.9,s0:5,s1:1.5,c:[5,1.9,.4],k:2});if(Math.random()<.45)smokeAt(x,11,z,.09,1.25)}}}
 let i=0;for(let k=ps.length-1;k>=0;k--){const p=ps[k];p.t+=o.running||p.k==0?dt*(o.running?o.speed:.6):0;if(p.t>=p.l){ps.splice(k,1);continue}}
 for(const p of ps){const f=p.t/p.l,d=dt*(o.running?o.speed:.6);p.x+=p.vx*d;p.y+=p.vy*d;p.z+=p.vz*d;p.vx*=1-d*.9;p.vz*=1-d*.9;pP[i*3]=p.x;pP[i*3+1]=p.y;pP[i*3+2]=p.z;pC.set([p.c[0],p.c[1],p.c[2],p.a*(p.k?1-f:Math.min(1,f*8)*(1-f))],i*4);pS[i*2]=mix(p.s0,p.s1,Math.sqrt(f));pS[i*2+1]=p.k?2:p.r;i++}
 pg.setDrawRange(0,i);for(const k in pg.attributes)pg.attributes[k].needsUpdate=true;uPx.value=vh*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360));
 const c=S.c[o.city];selRing.visible=!!c&&c.o==0;if(selRing.visible){const k=c.cap?1.12:.98;selRing.position.set(c.x,4.1,c.y);selRing.scale.set(k,1,k*.95)}
 light();if(!q||frame%2)sun.shadow.needsUpdate=true;R.render(scene,cam)}

/* ---------- düğmelerdeki asker resimleri ---------- */
function icons(cs,g){const s=new T.Scene(),c=new T.PerspectiveCamera(24,1,1,200),L=new T.DirectionalLight('#fff3dc',3.6);L.position.set(-6,9,8);s.add(L,new T.HemisphereLight('#cfe0ee','#6b6450',1.5));s.environment=scene.environment;s.environmentIntensity=.6;
 const z=R.getPixelRatio();R.setPixelRatio(1);R.setSize(160,160,false);
 cs.forEach((cv,t)=>{const m=inst(soldier(t,g),uMat,1);scene.remove(m);s.add(m);putI(m,0,0,0,.65,1,[0,0,0,0]);m.instanceMatrix.needsUpdate=m.userData.a.needsUpdate=true;const v=t==2&&g>2;c.position.set(0,v?14:11,v?37:44);c.lookAt(0,v?3:t==2?6.3:5.9,0);c.updateMatrixWorld();R.setClearColor(0,0);R.render(s,c);const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.drawImage(canvas,0,0,cv.width,cv.height);s.remove(m);m.geometry.dispose();m.dispose()});
 R.setPixelRatio(z);R.setSize(vw,vh,false)}

let lost=false;canvas.addEventListener('webglcontextlost',()=>lost=true);canvas.addEventListener('webglcontextrestored',()=>lost=false);
return{
 setMap(o){ctx={...ctx,...o};land();plant();bridge();ps.length=0;shots=[];corpses=[];st.clear()},
 refresh(S){ctx.S=S;cities();territory()},
 resize(w,h){vw=w;vh=h;flip=w>h*1.05;R.setPixelRatio(Math.min(pr,devicePixelRatio||1));R.setSize(w,h,false);fit()},
 render(...a){if(!lost)render(...a)},pick,project,scaleAt,icons,
 get zoom(){return zoom},
 /* ekrandaki bir noktayı sabit tutarak yakınlaş, sonra kaydır */
 zoomAt(k,X,Y){const a=pick(X,Y);zoom=cl(zoom*k,1,5);clampPan();const b=pick(X,Y);pan[0]+=a[0]-b[0];pan[1]+=a[1]-b[1];clampPan()},
 drag(X0,Y0,X1,Y1){const a=pick(X0,Y0),b=pick(X1,Y1);pan[0]+=a[0]-b[0];pan[1]+=a[1]-b[1];clampPan()},
 look(a,b,z){zoom=z;clampPan();pan=[a-base[0],b-base[1]];clampPan()},reset(){zoom=1;pan=[0,0];aim()},info:()=>R.info.render}
};
