/* Le Tableau v94 — la galaxie en fond d'écran : nébuleuse, disque en rotation, étoiles en profondeur, étoiles filantes.
   Dessinée par la carte graphique (30 images/s maxi). La caméra glisse quand on change de page ou qu'on bouge la souris.
   Sans vraie carte graphique, une image fixe la remplace (html.gx-off dans cosmos.css). */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,ROOT=document.documentElement,TAU=Math.PI*2;
/* ?gl=1 : autorise le dessin sans vraie carte graphique (lent, sert aux essais) */
const FORCE=/[?&]gl=1/.test(location.search);
const cv=document.createElement('canvas');cv.className='ciel3d';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);
const gl=(()=>{const o={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:!FORCE};try{return cv.getContext('webgl2',o)||cv.getContext('webgl',o)}catch(e){return null}})();
const off=()=>{ROOT.classList.add('gx-off');cv.remove()};
export const souris={x:0,y:0,vu:0};
addEventListener('pointermove',e=>{souris.x=e.clientX/innerWidth*2-1;souris.y=e.clientY/innerHeight*2-1;souris.vu=performance.now()},{passive:true});

const V1='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const F1=`precision highp float;uniform sampler2D S,G;uniform vec2 R,So,Ss;uniform mat3 H;uniform float L,K,I,Z;uniform vec2 C;
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
 vec3 c=pow(texture2D(S,(p/R-.5)*Ss+.5+So).rgb,vec3(2.2))*1.6;
 vec3 h=H*vec3(p,1.);vec2 u=h.xy/h.z*.4717+.5,m=step(vec2(0.),u)*step(u,vec2(1.));
 c+=pow(texture2D(G,u).rgb,vec3(2.2))*4.*m.x*m.y*step(0.,h.z)*I;
 float d=length((p-C)/R.y);c+=vec3(1.,.55,.95)*K*exp(-d*d*26.);
 c*=L*(1.-.42*exp(-d*d*9.)*Z);float x=max(c.r,max(c.g,c.b)),q=1.-exp(-x);vec3 y=mix(c*(q/max(x,1e-5)),vec3(q),clamp((x-1.1)/4.,0.,1.)*.85);
 y=pow(y,vec3(.4545))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(y,1.);}`;
/* étoiles du disque : vraie position 3D, elles tournent avec lui ; e = éclat, taille, teinte, phase */
const V2=`attribute vec3 a;attribute vec4 e;uniform vec2 R,C;uniform vec4 T;uniform float A,P,t,I;varying vec4 v;
void main(){float ca=cos(A),sa=sin(A);vec2 q=vec2(a.x*ca-a.y*sa,a.x*sa+a.y*ca);float y=q.y*T.x-a.z*T.y,z=q.y*T.y+a.z*T.x,k=2.6/(2.6-z);vec2 s=vec2(q.x,y)*k;
 s=C+P*vec2(s.x*T.z-s.y*T.w,s.x*T.w+s.y*T.z);gl_Position=vec4(s.x/R.x*2.-1.,1.-s.y/R.y*2.,0.,1.);float b=e.x*I*(.62+.38*sin(t*(1.+e.w*2.)+e.w*40.));gl_PointSize=e.y*k*R.y/880.+1.;
 vec3 c=e.z<.33?mix(vec3(1.,.78,.5),vec3(1.,.55,.85),e.z*3.):e.z<.66?mix(vec3(1.,.55,.85),vec3(.72,.66,1.),e.z*3.-1.):mix(vec3(.72,.66,1.),vec3(.5,.9,1.),e.z*3.-2.);v=vec4(c,b);}`;
/* étoiles proches et lointaines : a = place (0-1), profondeur */
const V3=`attribute vec3 a;attribute vec4 e;uniform vec2 R,C,M;uniform float t,I,Z;varying vec4 v;
void main(){vec2 s=a.xy+M*a.z;s=fract(s*.5+.5)*2.-1.;vec2 c=C/R*2.-1.;s=c+(s-c)*mix(1.,Z,.35+.65*a.z);gl_Position=vec4(s.x,-s.y,0.,1.);
 float b=e.x*I*(.55+.45*sin(t*(.6+e.w*2.2)+e.w*50.));gl_PointSize=e.y*R.y/880.+1.;v=vec4(e.z<.4?vec3(.70,.85,1.):e.z<.7?vec3(1.):e.z<.87?vec3(1.,.82,.66):vec3(.93,.70,1.),b);}`;
const F2='precision mediump float;varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.5)*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(v.rgb*v.a*a,1.);}';
const F3='precision mediump float;varying vec4 v;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float d=length(p),f=1.-smoothstep(.7,1.,d);float a=exp(-d*d*70.)*1.5+exp(-d*8.)*.5+(exp(-p.y*52.)*exp(-p.x*4.2)+exp(-p.x*52.)*exp(-p.y*4.2))*.75;gl_FragColor=vec4(v.rgb*v.a*a*f,1.);}';
const V4='attribute vec3 a;varying float v;void main(){gl_Position=vec4(a.xy,0.,1.);v=a.z;}',F4='precision mediump float;varying float v;void main(){gl_FragColor=vec4(vec3(.85,.93,1.)*v*v,1.);}';

/* où placer la galaxie selon la page : derrière Jarvis à l'accueil, sur le côté ailleurs */
function cible(){const W=innerWidth,H=innerHeight,h=location.hash.slice(1),J=document.getElementById('jvx'),jo=J&&!J.hidden,el=jo?document.getElementById('jx-reactor'):!h?document.querySelector('.hc-stage'):null;
 let x=W*(W>H?.93:.80),y=H*(W>H?.24:.12),r=Math.max(W*.50,H*.86),d=.60,o=0;
 if(el){const b=el.getBoundingClientRect();if(b.width){x=b.left+b.width/2;y=b.top+b.height*(jo?.45:.455);r=Math.max(W*.60,H*1.02);d=jo?.68:.92;o=1;if(!jo&&(b.bottom<0||x<-W*.2||x>W*1.2)){y=H*.12}}}
 return {x,y,r,d,o}}
const PAGES=()=>[...document.querySelectorAll('#pager>.page')].findIndex(p=>p.id==='v-'+(location.hash.slice(1)||'home'));

function lance(IS,IG){
 const W2=!!window.WebGL2RenderingContext&&gl instanceof WebGL2RenderingContext;
 const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(p,x)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('galaxie : '+gl.getProgramInfoLog(p));
  const u={};return {p,u:n=>u[n]??=gl.getUniformLocation(p,n),a:n=>gl.getAttribLocation(p,n)}};
 const tex=(im,rep)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,rep&&W2?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(W2){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t};
 const buf=(d,dyn)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b};
 const A=prog(V1,F1),D=prog(V2,F2),F=prog(V3,F2),X=prog(V3,F3),Q=prog(V4,F4),tS=tex(IS,true),tG=tex(IG);
 let gr=7;const rnd=()=>(gr=(gr*16807)%2147483647)/2147483647,gs=()=>(rnd()+rnd()+rnd()+rnd()-2)*.85;
 const petit=Math.min(innerWidth,innerHeight)<700,ND=petit?3000:7000,NF=petit?480:1100,NX=petit?10:19;
 const bT=buf(new Float32Array([-1,-1,3,-1,-1,3])),bF=buf(new Float32Array(12),true);
 const bD=(()=>{const d=new Float32Array(ND*7);for(let i=0;i<ND;i++){let r,a,z;const u=rnd();
   if(u<.16){r=Math.abs(gs())*.11;a=rnd()*TAU;z=gs()*.045}else{r=Math.min(1.02,.05-.36*Math.log(1-rnd()*.94));const l=2.55*Math.log(r+.03),k=u<.70?Math.floor(rnd()*2)*Math.PI:Math.PI/2+Math.floor(rnd()*2)*Math.PI;a=u<.90?l+k+gs()*(.10+.055/r)*(u<.70?1:1.2):rnd()*TAU;z=gs()*.016}
   const b=Math.pow(rnd(),3);d.set([Math.cos(a)*r,Math.sin(a)*r,z,.34+.66*b,1.0+2.7*b,Math.min(.99,Math.max(0,r*.95+gs()*.12)),rnd()],i*7)}return buf(d)})();
 const champ=(n,f)=>{const d=new Float32Array(n*7);for(let i=0;i<n;i++)d.set(f(),i*7);return buf(d)};
 const bC=champ(NF,()=>{const b=Math.pow(rnd(),4);return [rnd()*2-1,rnd()*2-1,.12+rnd()*.6,.42+.58*b,.9+2.9*b,rnd(),rnd()]}),bX=champ(NX,()=>[rnd()*2-1,rnd()*2-1,.45+rnd()*.55,.45+rnd()*.5,16+Math.pow(rnd(),2.2)*44,rnd(),rnd()]);
 const lie=(P,b,...at)=>{gl.useProgram(P.p);gl.bindBuffer(gl.ARRAY_BUFFER,b);let o=0;const st=at.reduce((s,x)=>s+x[1],0)*4;for(const [n,k] of at){const l=P.a(n);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,st,o)}o+=k*4}};

 let W=0,H=0,q=1,last=0,t0=0,som=0,nb=0,fige=false,cam=null,mx=0,my=0,pan=0,talk=0,fil=null,sm=0;
 const taille=()=>{const d=Math.min(1.25,devicePixelRatio||1)*q;W=Math.max(1,Math.round(innerWidth*d));H=Math.max(1,Math.round(innerHeight*d));if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;gl.viewport(0,0,W,H)};
 const mul=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return r};
 const inv=m=>{const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return [A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(x=>x/D)};
 function image(now){if(!t0)t0=now;const t=(now-t0)/1000,dt=Math.min(.1,(now-(image.l||now))/1000);image.l=now;const c=cible(),e=RM?1:1-Math.pow(1-Math.min(1,t/2.6),3);
  /* caméra : suit doucement la souris et la page */
  const f=RM?1:1-Math.exp(-dt*2.4),g=RM?1:1-Math.exp(-dt*3.2);if(!cam)cam={...c};for(const k in cam)cam[k]+=(c[k]-cam[k])*f;
  const libre=now-souris.vu>9000;mx+=((RM?0:libre?Math.sin(t*.13)*.5:souris.x)-mx)*g*.7;my+=((RM?0:libre?Math.cos(t*.10)*.4:souris.y)-my)*g*.7;pan+=((Math.max(0,PAGES()))-pan)*f;
  talk+=((document.body.classList.contains('jx-talk')?1:0)-talk)*.15;
  const s=W/innerWidth,cx=(cam.x-mx*16)*s,cy=(cam.y-my*12)*s,P=cam.r*s*(.30+.70*e),tl=(60+my*3.5)*Math.PI/180,ro=(-18+mx*3)*Math.PI/180,an=.35+t*.0075+pan*.42,I=e;
  const cr=Math.cos(ro),sr=Math.sin(ro),ct=Math.cos(tl),st=Math.sin(tl),ca=Math.cos(an),sa=Math.sin(an);
  const M=inv(mul([P*cr,-P*sr,cx,P*sr,P*cr,cy,0,0,1],mul([1,0,0,0,ct,0,0,-st/2.6,1],[ca,-sa,0,sa,ca,0,0,0,1])));
  gl.disable(gl.BLEND);lie(A,bT,['a',2]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tS);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tG);
  const ra=W/H,rs=2048/1152,z=1.12;gl.uniform1i(A.u('S'),0);gl.uniform1i(A.u('G'),1);gl.uniform2f(A.u('R'),W,H);gl.uniform2f(A.u('Ss'),(ra>rs?1:ra/rs)/z,(ra>rs?rs/ra:1)/z);gl.uniform2f(A.u('So'),mx*.010+Math.sin(pan*.9)*.035,my*.010);
  gl.uniformMatrix3fv(A.u('H'),false,[M[0],M[3],M[6],M[1],M[4],M[7],M[2],M[5],M[8]]);gl.uniform1f(A.u('L'),cam.d*(.35+.65*e));gl.uniform1f(A.u('I'),I);gl.uniform1f(A.u('Z'),cam.o);gl.uniform2f(A.u('C'),cx,cy);gl.uniform1f(A.u('K'),talk*(.22+.16*Math.sin(t*9)));gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  lie(D,bD,['a',3],['e',4]);gl.uniform2f(D.u('R'),W,H);gl.uniform2f(D.u('C'),cx,cy);gl.uniform4f(D.u('T'),ct,st,cr,sr);gl.uniform1f(D.u('A'),an);gl.uniform1f(D.u('P'),P);gl.uniform1f(D.u('t'),t);gl.uniform1f(D.u('I'),I*(.45+cam.d*.62));gl.drawArrays(gl.POINTS,0,ND);
  for(const [pr,b,n] of [[F,bC,NF],[X,bX,NX]]){lie(pr,b,['a',3],['e',4]);gl.uniform2f(pr.u('R'),W,H);gl.uniform2f(pr.u('C'),cx,cy);gl.uniform2f(pr.u('M'),-mx*.055-pan*.23+t*.0006,-my*.05);gl.uniform1f(pr.u('t'),t);gl.uniform1f(pr.u('I'),e*(.5+cam.d*.5));gl.uniform1f(pr.u('Z'),.12+.88*e);gl.drawArrays(gl.POINTS,0,n)}
  /* étoile filante de temps en temps */
  if(!RM&&!fil&&t>4&&now>sm){const a=.25+Math.random()*.5,dr=Math.random()<.5?1:-1;fil={x:-dr*(.2+Math.random()*.7),y:.55+Math.random()*.4,a,dr,t:0};sm=now+6000+Math.random()*12000}
  if(fil){fil.t+=dt*1.25;const k=fil.t,l=.30*Math.sin(Math.min(1,k)*Math.PI),X0=fil.x+fil.dr*Math.cos(fil.a)*k*1.1,Y0=fil.y-Math.sin(fil.a)*k*1.1*W/H,X1=X0-fil.dr*Math.cos(fil.a)*l,Y1=Y0+Math.sin(fil.a)*l*W/H,w=1.7/H,b=Math.sin(Math.min(1,k)*Math.PI);
   gl.bindBuffer(gl.ARRAY_BUFFER,bF);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([X0,Y0+w,b,X0,Y0-w,b,X1,Y1,0]),gl.DYNAMIC_DRAW);lie(Q,bF,['a',3]);gl.drawArrays(gl.TRIANGLES,0,3);if(k>=1)fil=null}
  if(!image.vu){image.vu=1;requestAnimationFrame(()=>cv.classList.add('on'))}}
 /* appareil lent : on réduit la finesse, puis on ralentit */
 function mesure(d){if(d>500)return;som+=d;if(++nb<50)return;const m=som/nb;som=nb=0;if(m>50){if(q>.55){q=q>.8?.72:.5;taille()}else fige=true}}
 function boucle(now){if(!cv.isConnected)return;requestAnimationFrame(boucle);if(document.hidden||now-last<(fige?200:31))return;if(t0&&now-t0>4000&&!fige)mesure(now-last);last=now;image(now)}
 addEventListener('resize',()=>{taille();if(RM)image(performance.now()+4000)});taille();
 if(RM){t0=performance.now()-4000;const une=()=>{cam=null;image(performance.now())};une();addEventListener('hashchange',une);setInterval(une,4000)}else requestAnimationFrame(boucle)}

if(!gl)off();else{cv.addEventListener('webglcontextlost',e=>{e.preventDefault();off()});
 const im=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
 Promise.all([im('lib/ciel/ciel.webp'),im('lib/ciel/galaxie.webp')]).then(([a,b])=>lance(a,b)).catch(e=>{console.error(e);off()})}
