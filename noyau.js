/* Le Tableau v94 — le noyau de Jarvis : une sphère de verre avec une nébuleuse vivante dedans, un anneau de planète,
   un réseau d'étincelles et le projecteur au sol. Dessiné par la carte graphique, 30 images/s maxi, seulement quand c'est visible.
   Renvoie null si l'appareil n'a pas de carte graphique utilisable : globe.js prend alors le relais. */
import {etat} from './globe.js?v=94';
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,TAU=Math.PI*2;
const V='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const F=`precision highp float;uniform sampler2D N;uniform vec2 R,C;uniform float r,t,k,T,B,w,G;uniform vec3 c1,c2,c3,c4;
float n3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 q=texture2D(N,(p.xy+vec2(37.,239.)*p.z+f.xy+.5)/256.).rg;return mix(q.x,q.y,f.z);}
float fb(vec3 p){return .5*n3(p)+.27*n3(p*2.03+1.7)+.15*n3(p*4.1+5.3)+.08*n3(p*8.3+2.1);}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float li(float x,float e){x/=e;return exp(-x*x);}
void main(){vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-C)/r;float d=length(p),an=atan(p.y,p.x);vec4 o=vec4(0.);
 vec3 tour=mix(mix(c1,c2,.5+.5*sin(an+.5)),c3,smoothstep(.35,1.,.5+.5*cos(an-2.5)));
 /* projecteur au sol et faisceau */
 vec2 g=vec2(p.x,(p.y-1.33)/.20);float q=length(g),ag=atan(g.y,g.x);vec3 so=mix(c1,c2,.5+.5*sin(ag+t*.35))*1.1;float s=exp(-q*q*1.25)*.62;
 for(int j=0;j<5;j++){float f=float(j);s+=li(q-(.30+.25*f)*k,.016+.005*f)*(1.05-.17*f);}
 s+=li(q-1.19*k,.035)*smoothstep(.25,.5,abs(sin(ag*17.+t*.7)))*.55;o.rgb+=so*s*smoothstep(1.9,1.2,q);
 float up=clamp((1.33-p.y)/1.33,0.,1.),lw=mix(.38,.95,up);s=smoothstep(lw,lw*.45,abs(p.x))*step(p.y,1.33)*step(0.,p.y)*pow(1.-up,1.25)*(.44+.06*sin(p.y*70.+t*7.));o.rgb+=mix(c1,c2,.3+.4*p.x)*s;
 /* halo, graduations, arcs */
 if(d>.98){o.rgb+=tour*(exp(-(d-1.)*6.5)*(.55+.35*T+.3*G)+exp(-(d-1.)*2.2)*.16);
  float a=an/6.2831853+t*.005,c=fract(a*72.),m=step(.5,fract(a*12.+.0417))*0.+step(abs(fract(a*12.)-.5),.0)+0.;float gr=smoothstep(.10,.04,min(c,1.-c)),l6=step(min(fract(a*12.),1.-fract(a*12.)),.05);
  o.rgb+=mix(c1,vec3(1.),.4)*gr*smoothstep(1.285,1.275,d)*smoothstep(1.225-.03*l6,1.235-.03*l6,d)*(.30+.55*l6)*k;
  float b=mod(an-t*(.18+T*.3),6.2831853),e=step(b,1.3*k)+step(2.2,b)*step(b,2.2+.95*k)+step(4.2,b)*step(b,4.2+1.35*k);o.rgb+=tour*e*li(d-1.165,.012+w)*1.15;
  b=mod(an+t*.12,6.2831853);e=step(.4,b)*step(b,.4+2.*k)+step(3.4,b)*step(b,3.4+2.4*k);o.rgb+=c3*e*li(d-1.105,.004+w)*.8;
  b=mod(an+1.5707963,6.2831853);o.rgb+=(B<.2?c4:mix(c1,vec3(.3,1.,.65),.6))*step(b,6.2831853*B*k)*li(d-1.335,.011+w)*1.2+vec3(.5,.6,1.)*li(d-1.335,.003+w)*.22;}
 /* anneau de planète */
 vec2 u=ro(-.40)*p;float si=.285,rr=length(vec2(u.x,u.y/si)),ar=atan(u.y/si,u.x),av=step(0.,u.y);
 float bd=texture2D(N,vec2(rr*1.35,.31)).r*.55+texture2D(N,vec2(rr*4.3,.77)).r*.45,an2=smoothstep(1.27,1.36,rr)*(1.-smoothstep(1.60,1.74,rr))*(.22+.95*bd*bd)*(1.-.88*li(rr-1.505,.016));
 float gs=pow(n3(vec3(ar*9.-t*1.1,rr*26.,3.)),7.)*3.2;vec3 rc=mix(c4,mix(c3,c2,smoothstep(1.52,1.72,rr)),smoothstep(1.34,1.60,rr));an2*=k;
 vec4 A=vec4(rc*(an2*(1.05+.5*T)+an2*gs)+mix(c4,vec3(1.),.5)*li(rr-1.365,.010+w*2.)*.9*k,an2*.50);
 vec4 Ar=A*(1.-av)*.72;o=Ar+o*(1.-Ar.a);
 /* sphère : filaments d'énergie dans du verre */
 if(d<1.){float z=sqrt(1.-d*d);vec3 n=vec3(p,z),ac=vec3(0.);mat2 m1=ro(t*(.16+.22*T)),m2=ro(-.34);float tr=1.;
  for(int i=0;i<12;i++){vec3 q=vec3(p*.98,z*(1.-2.*(float(i)+.5)/12.));float l=length(q);q.yz=m2*q.yz;q.xz=m1*q.xz;q.xz=ro((1.1-l)*2.2)*q.xz;
   float h=n3(q*1.35+vec3(4.,t*.05,2.)),f=.62*n3(q*2.1+vec3(1.7*h,t*.09,3.))+.28*n3(q*4.4+vec3(7.,-t*.12,2.6*h))+.10*n3(q*9.3+3.);
   float g1=1.-abs(2.*f-1.),fi=smoothstep(.80,1.,g1);fi*=fi;float br=smoothstep(.46,.78,f+.035*T);
   vec3 c=mix(c1,c2,smoothstep(.32,.56,h));c=mix(c,c3,smoothstep(.54,.74,h));
   float bo=smoothstep(1.,.72,l);ac+=tr*(c*c*br*.17+mix(c,vec3(1.),.10*fi)*fi*(.27+.17*T+.3*G))*(.35+.65*bo);tr*=1.-br*.15;ac+=tr*c1*.0060/(l*l+.055)*(1.+T);}
  vec3 c=mix(vec3(.012,.008,.070),c2*.10,p.y*.5+.5)+ac*1.25;
  /* lumière qui se concentre en bas du verre */
  c+=mix(c3,c1,smoothstep(-.6,.6,p.x))*exp(-dot(p-vec2(.10,.86),p-vec2(.10,.86))*5.5)*.55;
  c*=1.-.62*exp(-pow(abs((p.y+.10)*2.9),2.4))*exp(-pow(abs(p.x*1.10),6.)); /* le nom reste lisible */
  float fr=pow(1.-z,2.2);c+=tour*fr*1.75+mix(tour,vec3(1.),.6)*smoothstep(1.-6.*w,1.-1.5*w,d)*1.2;
  /* reflets : lampe, fenêtre courbe en haut, liseré en bas */
  vec3 l1=normalize(vec3(-.46,-.62,.64));c+=vec3(1.)*pow(max(dot(n,l1),0.),260.)*1.3+vec3(.85,.92,1.)*pow(max(dot(n,l1),0.),24.)*.22;
  float ov=length((p-vec2(0.,-.03))*vec2(1.02,1.10));c+=vec3(.80,.90,1.)*smoothstep(.95,.90,ov)*smoothstep(-.34,-.98,p.y+.22*p.x*p.x)*.30;
  float mc=max(c.r,max(c.g,c.b));c*=(1.-exp(-mc*1.45))/max(mc,1e-4);c=mix(c,vec3(1.),smoothstep(1.2,3.2,mc)*.8);float a=smoothstep(1.,1.-2.2*w,d)*min(1.,k*1.4);o=vec4(c,.95)*a+o*(1.-.95*a);}
 vec4 Av=A*av;o=Av+o*(1.-Av.a);vec2 bo=min(gl_FragCoord.xy,R-gl_FragCoord.xy);o*=smoothstep(0.,R.y*.05,min(bo.x*1.6,bo.y))*min(1.,k*1.3);
 gl_FragColor=vec4(o.rgb,clamp(max(o.a,max(o.r,max(o.g,o.b))*.55),0.,1.));}`;
/* réseau à la surface, étincelles de l'anneau, poussières qui montent : m = sorte */
const V2=`attribute vec4 a;attribute float m;uniform vec2 R,C;uniform float r,t,k,T,A1,D;uniform vec3 c1,c2,c3,c4;varying vec4 v;
void main(){vec3 p=a.xyz;float z,s;if(m<.5){float c=cos(A1),n=sin(A1);p.xz=vec2(c*p.x-n*p.z,n*p.x+c*p.z);c=cos(-.34);n=sin(-.34);p.yz=vec2(c*p.y-n*p.z,n*p.y+c*p.z);p*=1.004;z=p.z;float f=smoothstep(-.05,.75,z);v=vec4(mix(c1,vec3(1.),.35),f*(.35+.65*a.w));s=1.2+2.3*f*a.w;}
 else if(m<1.5){float h=a.x+t*(.22+T*.4),q=a.y;vec2 u=vec2(cos(h)*q,sin(h)*q*.285);z=sin(h);float c=cos(.40),n=sin(.40);p.xy=vec2(c*u.x+n*u.y,-n*u.x+c*u.y);float ca=(z<0.&&length(p.xy)<1.)?0.:1.;v=vec4(mix(c4,vec3(1.,.95,.85),a.w),ca*(z>0.?1.:.55)*(.35+.65*a.z));s=1.5+3.6*a.z*a.z;}
 else{float h=fract(a.z+t*(.10+.10*a.w));p.xy=vec2(cos(a.x+t*.2)*a.y,1.33+sin(a.x+t*.2)*a.y*.2-h*1.25);v=vec4(mix(c1,c3,a.w),(1.-h)*.85*(length(p.xy)<1.?.0:1.));s=1.3+1.6*a.w;}
 vec2 q=C+p.xy*r;gl_Position=vec4(q.x/R.x*2.-1.,1.-q.y/R.y*2.,0.,1.);gl_PointSize=s*D;v.a*=k;}`;
const F2='precision mediump float;varying vec4 v;uniform float P;void main(){float a=1.;if(P>.5){float d=length(gl_PointCoord-.5)*2.;a=exp(-d*d*3.2)*(1.-smoothstep(.8,1.,d));}else a=.20;gl_FragColor=vec4(v.rgb*v.a*a,0.);}';

/* couleurs selon l'état : 0 veille, 1 écoute, 2 réflexion, 3 parole, 4 alarme */
const COUL=[[[.07,.72,1],[.42,.16,1],[1,.13,.62],[1,.68,.22]],[[1,.62,.10],[1,.25,.22],[1,.18,.62],[1,.85,.40]],[[.35,1,.85],[.10,.55,1],[.55,.30,1],[1,.80,.35]],[[.10,.85,1],[.55,.22,1],[1,.20,.70],[1,.72,.28]],[[1,.25,.18],[1,.10,.30],[1,.45,.10],[1,.70,.30]]];

export function noyau(cv,o={}){const op={alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:!/[?&]gl=1/.test(location.search)};let gl=null;try{gl=cv.getContext('webgl',op)}catch(e){}if(!gl)return null;
 const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(p,x)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error('noyau : '+gl.getProgramInfoLog(p));return null}
  const u={};return {p,u:n=>u[n]??=gl.getUniformLocation(p,n),a:n=>gl.getAttribLocation(p,n)}};
 const S=prog(V,F),E=prog(V2,F2);if(!S||!E)return null;
 /* bruit 3D rangé dans une image de 256 x 256 */
 {const n=256,h=new Uint8Array(n*n);let g=9;for(let i=0;i<n*n;i++){g=(g*16807)%2147483647;h[i]=g>>8&255}const d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;d[i]=h[y*n+x];d[i+1]=h[((y+239)&255)*n+((x+37)&255)];d[i+3]=255}
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)}
 const buf=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);return b};
 let gr=11;const rnd=()=>(gr=(gr*16807)%2147483647)/2147483647;
 const NP=230,PT=Array.from({length:NP},(_,i)=>{const y=1-2*(i+.5)/NP,q=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*q,y,Math.sin(a)*q,i%9===0?1:rnd()*.5]}),PTS=[],LIG=[];
 for(const p of PT)PTS.push(...p,0);for(let i=0;i<170;i++)PTS.push(rnd()*TAU,1.34+rnd()*.36,rnd(),rnd(),1);for(let i=0;i<46;i++)PTS.push(rnd()*TAU,.2+rnd()*.95,rnd(),rnd(),2);
 for(let i=0;i<NP;i++)for(const d of [13,21])if(i+d<NP)LIG.push(...PT[i].slice(0,3),.6,0,...PT[i+d].slice(0,3),.6,0);
 const bT=buf([-1,-1,3,-1,-1,3]),bP=buf(PTS),bL=buf(LIG),nP=PTS.length/5,nL=LIG.length/5;
 const st=cv.parentElement;
 if(o.texte){const d=document.createElement('div');d.className='hc-t';d.setAttribute('aria-hidden','true');d.innerHTML='<b></b><small></small>';d.firstChild.textContent=o.texte;d.lastChild.textContent=o.sous||'';cv.after(d)}
 let tr=null;if(o.mesures){tr=document.createElementNS('http://www.w3.org/2000/svg','svg');tr.setAttribute('class','hc-l');tr.setAttribute('aria-hidden','true');cv.after(tr)}
 let W=0,H=0,D=1,fin=1,last=0,t0=0,tv=0,T=0,G=0,B=0,som=0,nb=0,mort=false,co=COUL[0].map(c=>[...c]);
 const geo=()=>({r:Math.min(W*.315,H*.335),x:W/2,y:H*.455});
 function taille(){W=st.clientWidth;H=st.clientHeight;if(!W||!H)return;D=Math.min(1.5,devicePixelRatio||1)*fin;cv.width=Math.round(W*D);cv.height=Math.round(H*D);gl.viewport(0,0,cv.width,cv.height);const g=geo();st.style.setProperty('--r',g.r+'px');st.style.setProperty('--cy',g.y+'px');
  if(tr){tr.setAttribute('viewBox',`0 0 ${W} ${H}`);const b=Math.min(112,W*.20);tr.innerHTML=[[-1,-1,62],[1,-1,62],[-1,1,H-64],[1,1,H-64]].map(([sx,sy,y])=>{const xe=g.x+sx*W/2,xi=xe-sx*b,a=Math.atan2(sy*1.1,sx),px=g.x+Math.cos(a)*g.r*1.34,py=g.y+Math.sin(a)*g.r*1.34,X=sy<0?px:xi,Y=sy<0?py:y;return `<path d="M${xe} ${y}H${xi}${sy<0?`L${px} ${py}`:''}"/><circle cx="${X}" cy="${Y}" r="3.2"/>`}).join('')}
  if(RM)dessine(performance.now())}
 const com=(P,g,k)=>{gl.useProgram(P.p);gl.uniform2f(P.u('R'),cv.width,cv.height);gl.uniform2f(P.u('C'),g.x*D,g.y*D);gl.uniform1f(P.u('r'),g.r*D);gl.uniform1f(P.u('t'),tv);gl.uniform1f(P.u('k'),k);gl.uniform1f(P.u('T'),T);['c1','c2','c3','c4'].forEach((n,i)=>gl.uniform3fv(P.u(n),co[i]))};
 function dessine(now){const dt=Math.min(.1,(now-(dessine.l||now))/1000);dessine.l=now;const e=etat(),al=o.alarme?.(),c=COUL[al?4:e],k=RM?1:1-Math.pow(1-Math.min(1,(now-t0)/1500),3),f=RM?1:1-Math.exp(-dt*5);tv+=dt*(e===2?2.4:e===1?1.5:1);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)co[i][j]+=(c[i][j]-co[i][j])*f;T+=((e===3?.55+.45*Math.abs(Math.sin(now/95)*Math.sin(now/231)):0)-T)*(RM?1:.28);G*=Math.exp(-dt*3);const p=o.batterie?o.batterie():0;B+=(p-B)*(RM?1:.06);
  const g=geo();g.r*=1+T*.018+G*.03;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.BLEND);com(S,g,k);gl.uniform1i(S.u('N'),0);gl.uniform1f(S.u('B'),B);gl.uniform1f(S.u('w'),1/(g.r*D));gl.uniform1f(S.u('G'),G);
  gl.bindBuffer(gl.ARRAY_BUFFER,bT);let l=S.a('a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);com(E,g,k);gl.uniform1f(E.u('A1'),-(tv*(.20+.25*T)));gl.uniform1f(E.u('D'),D*Math.max(.8,g.r/190));
  for(const [b,n,m] of [[bL,nL,0],[bP,nP,1]]){gl.bindBuffer(gl.ARRAY_BUFFER,b);l=E.a('a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,20,0);l=E.a('m');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,1,gl.FLOAT,false,20,16);gl.uniform1f(E.u('P'),m);gl.drawArrays(m?gl.POINTS:gl.LINES,0,n);gl.disableVertexAttribArray(l)}}
 const mesure=d=>{if(d>400)return;som+=d;if(++nb<45)return;const m=som/nb;som=nb=0;if(m>50&&fin>.5){fin=fin>.8?.7:.5;taille()}};
 const RO=new ResizeObserver(taille);RO.observe(st);taille();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();mort=true;st.classList.add('sans3d')});
 function boucle(now){if(mort)return;requestAnimationFrame(boucle);if(!cv.isConnected){mort=true;RO.disconnect();return}if(now-last<31||document.hidden||!W||!H||(o.visible&&!o.visible()))return;if(!t0)t0=now;else if(now-t0>3000)mesure(now-last);last=now;dessine(now)}
 if(RM)setInterval(()=>{if(cv.isConnected&&(!o.visible||o.visible()))dessine(performance.now())},4000);else requestAnimationFrame(boucle);
 return {pulse:()=>{G=1}}}
