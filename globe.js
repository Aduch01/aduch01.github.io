/* Le Tableau v93 — le globe holographique de Jarvis et son onde vocale (accueil et console).
   Tout est dessiné ici, 30 images/s maxi, et seulement quand c'est visible. */
const TAU=Math.PI*2,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BLEU='45,140,255',CYAN='125,222,255',OR='255,176,72',ROUGE='255,96,84';
const B=document.body.classList;
/* 0 veille, 1 écoute, 2 réflexion, 3 parole */
export const etat=()=>B.contains('jx-talk')?3:B.contains('jx-listen')?1:document.querySelector('#jx-reactor')?.classList.contains('think')?2:0;
/* lueurs dessinées une fois puis recopiées : bien plus léger qu'un flou à chaque image */
const LU={};function lueur(c){if(LU[c])return LU[c];const k=document.createElement('canvas');k.width=k.height=128;const g=k.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,`rgba(${c},1)`);r.addColorStop(.25,`rgba(${c},.45)`);r.addColorStop(1,`rgba(${c},0)`);g.fillStyle=r;g.fillRect(0,0,128,128);return LU[c]=k}
const NP=340,PT=Array.from({length:NP},(_,i)=>{const y=1-2*(i+.5)/NP,q=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*q,y,Math.sin(a)*q]});
/* liens entre points voisins : le réseau à la surface */
const LI=[];for(let i=0;i<NP;i++)for(const d of [13,21])if(i+d<NP&&(i*7+d)%3)LI.push([i,i+d]);
const ETIN=Array.from({length:46},(_,i)=>({a:i*2.4,r:.25+((i*37)%75)/100,v:.12+((i*53)%40)/200,p:((i*29)%100)/100}));

/* o : {texte, sous, mesures, visible(), alarme(), batterie()} */
export function globe(cv,o={}){const cx=cv.getContext('2d');let W=0,H=0,D=1,eco=0,som=0,nb=0,last=0,t0=0,talk=0,vif=0,batt=0,pulse=0,mort=false;const P2=PT.map(()=>[0,0,0]);
 const size=()=>{const s=cv.parentElement;W=s.clientWidth;H=s.clientHeight;if(!W||!H)return;D=Math.min(eco?1:1.5,devicePixelRatio||1);cv.width=Math.round(W*D);cv.height=Math.round(H*D);if(RM)dessine(performance.now()+4000)};
 const lum=(c,x,y,r,a)=>{cx.globalAlpha=a;cx.drawImage(lueur(c),x-r,y-r,r*2,r*2)};
 const arc=(x,y,rx,ry,a,b,c,w,al,rot=0)=>{cx.globalAlpha=al;cx.strokeStyle=`rgb(${c})`;cx.lineWidth=w;cx.beginPath();cx.ellipse(x,y,rx,ry,rot,a,b);cx.stroke()};
 function orbite(X,Y,r,t,devant,k){const rot=-.42,rx=r*1.42,ry=r*.42,a0=devant?0:Math.PI,c=Math.cos(rot),s=Math.sin(rot);
  arc(X,Y,rx,ry,a0,a0+Math.PI*k,OR,devant?2.4:1.2,devant?.95:.4,rot);arc(X,Y,rx*1.035,ry*1.1,a0,a0+Math.PI*k,OR,.8,devant?.45:.2,rot);
  for(let i=0;i<26;i++){const a=(i/26*TAU+t*(.35+talk*.5))%TAU;if((Math.sin(a)>=0)!==devant)continue;const x=Math.cos(a)*rx,y=Math.sin(a)*ry,g=i%6===0;lum(OR,X+x*c-y*s,Y+x*s+y*c,g?r*.1:r*.035,(devant?1:.4)*k)}}
 /* nom et halo : préparés une fois, recopiés ensuite */
 let NO=null;function nom(r,C,C2){const cle=[r,C,D,document.fonts?.status].join();if(NO?.cle===cle)return NO;const w=r*2.3,h=r*1.1,c=document.createElement('canvas');c.width=Math.ceil(w*D);c.height=Math.ceil(h*D);const g=c.getContext('2d');g.scale(D,D);g.translate(w/2,h/2);
  g.save();g.scale(1,.36);const q=g.createRadialGradient(0,0,0,0,0,r*.95);q.addColorStop(0,'rgba(2,14,44,.62)');q.addColorStop(1,'rgba(2,14,44,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,r*.95,0,TAU);g.fill();g.restore();
  const mot=(t,z,e,y,col)=>{g.font=`700 ${z}px Rajdhani,Inter,sans-serif`;try{g.letterSpacing=z*e+'px'}catch(x){}g.fillStyle=col;g.fillText(t,z*e/2,y)};
  g.textAlign='center';g.textBaseline='middle';g.shadowColor=`rgb(${C})`;g.shadowBlur=r*.2*D;mot(o.texte,r*.36,.13,-r*.04,'#f2fbff');if(o.sous)mot(o.sous,r*.112,.28,r*.24,`rgb(${C2})`);
  return NO={cle,c,w,h}}
 /* appareil lent : moins de pixels, puis moins de détails */
 const mesure=d=>{if(d>400)return;som+=d;if(++nb<45)return;const m=som/nb;som=nb=0;if(m>52&&eco<2){eco++;size()}};
 function dessine(now){const t=(now-t0)/1000,al=o.alarme?.(),C=al?ROUGE:BLEU,C2=al?'255,190,170':CYAN,k=RM?1:1-Math.pow(1-Math.min(1,t/1.6),3),e=etat();
  talk+=((e===3?1:0)-talk)*.2;vif+=((e?1:0)-vif)*.12;pulse*=.93;
  const r=Math.min(W*.33,H*.345),X=W/2,Y=H*.455,ys=Y+r*1.32;cx.setTransform(D,0,0,D,0,0);cx.globalCompositeOperation='source-over';cx.clearRect(0,0,W,H);cx.globalCompositeOperation='lighter';
  /* sol holographique et faisceau */
  for(let i=0;i<6;i++)arc(X,ys,r*(.35+i*.24)*k,r*(.07+i*.047)*k,0,TAU,i%2?C:C2,i===2?2.2:1,.62-i*.085);
  cx.setLineDash([r*.09,r*.06]);cx.lineDashOffset=-t*14;arc(X,ys,r*1.18*k,r*.235*k,0,TAU,C2,3,.42);cx.setLineDash([]);
  cx.save();cx.translate(X,ys);cx.scale(1,.24);lum(C,0,0,r*1.5,.75*k);cx.restore();
  const f=cx.createLinearGradient(0,ys,0,Y);f.addColorStop(0,`rgba(${C},.38)`);f.addColorStop(1,`rgba(${C},0)`);cx.globalAlpha=k;cx.fillStyle=f;cx.beginPath();cx.moveTo(X-r*.42,ys);cx.lineTo(X+r*.42,ys);cx.lineTo(X+r*.85,Y);cx.lineTo(X-r*.85,Y);cx.fill();
  for(const p of ETIN){const h=(p.p+t*p.v)%1,x=X+Math.cos(p.a+t*.15)*p.r*r*1.1,y=ys+Math.sin(p.a+t*.15)*p.r*r*.2-h*r*1.5;cx.globalAlpha=(1-h)*.75*k;cx.fillStyle=`rgb(${C2})`;cx.fillRect(x,y,1.7,1.7)}
  /* grands anneaux gradués */
  for(let i=0;i<72;i++){const a=i/72*TAU+t*.03,g=i%6===0,q=r*1.27,c=Math.cos(a),s=Math.sin(a);cx.globalAlpha=(g?.75:.3)*k;cx.strokeStyle=`rgb(${C2})`;cx.lineWidth=g?1.8:1;cx.beginPath();cx.moveTo(X+c*q,Y+s*q);cx.lineTo(X+c*(q-(g?9:4)),Y+s*(q-(g?9:4)));cx.stroke()}
  for(const [a,b,v,q,w,op] of [[0,1.3,.18,1.19,3,.65],[2.2,3.1,.18,1.19,3,.65],[4.2,5.6,.18,1.19,3,.65],[.4,2.4,-.12,1.12,1.2,.55],[3.4,5.9,-.12,1.12,1.2,.55]]){const s=t*v*(1+vif*2.5);arc(X,Y,r*q,r*q,a+s,a+s+(b-a)*k,C,w,op)}
  /* batterie de la maison : arc fin, orange si elle est basse */
  if(o.batterie){const p=o.batterie();batt+=(p-batt)*(RM?1:.06);arc(X,Y,r*1.33,r*1.33,-Math.PI/2,-Math.PI/2+TAU*Math.max(.002,batt)*k,p<.2?OR:CYAN,3,.9)}
  orbite(X,Y,r,t,false,k);
  /* sphère */
  lum(C,X,Y,r*1.75,(.5+talk*.25+pulse*.3)*k);
  cx.globalCompositeOperation='source-over';let g=cx.createRadialGradient(X,Y,r*.1,X,Y,r);g.addColorStop(0,`rgba(${al?'90,14,10':'8,58,150'},.62)`);g.addColorStop(.72,`rgba(${al?'50,8,8':'3,24,78'},.66)`);g.addColorStop(1,`rgba(${C},.38)`);cx.globalAlpha=k;cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,r,0,TAU);cx.fill();cx.globalCompositeOperation='lighter';
  const R=r*k*(1+talk*.022*Math.sin(t*15)+pulse*.05),ca=Math.cos(t*.28),sa=Math.sin(t*.28),ct=Math.cos(.32),st=Math.sin(.32);
  for(let i=0;i<NP;i++){const [x,y,z]=PT[i],x1=x*ca+z*sa,z1=z*ca-x*sa,q=P2[i];q[0]=X+x1*R;q[1]=Y+(y*ct-z1*st)*R;q[2]=y*st+z1*ct}
  if(eco<2){cx.strokeStyle=`rgb(${C})`;cx.lineWidth=.8;cx.globalAlpha=.42*k;cx.beginPath();for(const [a,b] of LI){const p=P2[a],q=P2[b];if(p[2]<0||q[2]<0)continue;cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1])}cx.stroke()}
  cx.fillStyle=`rgb(${C2})`;for(let i=0;i<NP;i++){const q=P2[i],d=(q[2]+1)/2,s=.6+d*1.9;cx.globalAlpha=(.08+d*.8)*k;cx.fillRect(q[0]-s/2,q[1]-s/2,s,s);if(i%23===0&&q[2]>.1)lum(CYAN,q[0],q[1],r*.09,.8*(.6+.4*Math.sin(t*3+i))*k)}
  for(let i=1;i<6;i++){const w=Math.abs(Math.cos(i/6*Math.PI+t*.28))*R;arc(X,Y,w,R,0,TAU,C,.8,.24*k)}
  for(const y of [-.6,-.3,0,.3,.6]){const w=Math.sqrt(1-y*y)*R;arc(X,Y+y*R*ct,w,w*st*.55,0,TAU,C,.8,.24*k)}
  arc(X,Y,R,R,0,TAU,C2,2.2,.95*k);arc(X,Y,R*1.02,R*1.02,0,TAU,C,7,.28*k);
  /* nom au centre */
  if(o.texte){const n=nom(r,C,C2);cx.globalCompositeOperation='source-over';cx.globalAlpha=k;cx.drawImage(n.c,X-n.w/2,Y-n.h/2,n.w,n.h);cx.globalCompositeOperation='lighter'}
  orbite(X,Y,r,t,true,k);
  /* traits vers les quatre mesures */
  if(o.mesures){cx.globalAlpha=.65*k;cx.strokeStyle=`rgb(${C2})`;cx.lineWidth=1;const b=Math.min(108,W*.24);for(const [sx,sy,y] of [[-1,-1,62],[1,-1,62],[-1,1,H-64],[1,1,H-64]]){const xe=X+sx*W/2,xi=xe-sx*b,a=Math.atan2(sy,sx*1.05),px=X+Math.cos(a)*r*1.36,py=Y+Math.sin(a)*r*1.36;cx.beginPath();cx.moveTo(xe,y);cx.lineTo(xi,y);if(sy<0)cx.lineTo(xi+(px-xi)*k,y+(py-y)*k);cx.stroke();lum(CYAN,sy<0?px:xi,sy<0?py:y,7,k)}}
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}
 const RO=new ResizeObserver(size);RO.observe(cv.parentElement);size();
 function loop(now){if(mort)return;requestAnimationFrame(loop);if(!cv.isConnected){mort=true;RO.disconnect();return}if(now-last<32||document.hidden||!W||!H||(o.visible&&!o.visible()))return;if(!t0)t0=now;else if(t0+2500<now)mesure(now-last);last=now;dessine(now)}
 if(RM){t0=performance.now();setInterval(()=>{if(cv.isConnected&&(!o.visible||o.visible()))dessine(performance.now()+4000)},5000)}else requestAnimationFrame(loop);
 document.fonts?.ready.then(()=>{if(RM)size()});
 return {pulse:()=>{pulse=1}}}

/* onde vocale : calme en veille, vive quand on parle ; cyan pour toi, bleu pour Jarvis */
export function onde(cv,lab,visible){const cx=cv.getContext('2d'),N=['En veille',"Je t'écoute",'Je réfléchis','Je parle'];let W=0,H=0,last=0,a=0,vu=-1;
 const size=()=>{const D=Math.min(1.75,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;if(!W)return;cv.width=W*D;cv.height=H*D;cx.setTransform(D,0,0,D,0,0)};new ResizeObserver(size).observe(cv);size();
 const maj=()=>{const e=etat();if(e!==vu){vu=e;lab.textContent=N[e];lab.dataset.e=e}return e};
 function trait(now){const e=maj(),t=now/1000;a+=([.13,.75,.42,1][e]-a)*.12;cx.clearRect(0,0,W,H);const n=Math.floor(W/5),g=cx.createLinearGradient(0,0,W,0);g.addColorStop(0,`rgba(${BLEU},0)`);g.addColorStop(.25,`rgb(${BLEU})`);g.addColorStop(.5,`rgb(${e===1?OR:CYAN})`);g.addColorStop(.75,`rgb(${BLEU})`);g.addColorStop(1,`rgba(${BLEU},0)`);cx.fillStyle=g;
  for(let i=0;i<n;i++){const x=i/n,v=Math.abs(Math.sin(i*.55+t*5)*.5+Math.sin(i*.23-t*7.3)*.32+Math.sin(i*1.31+t*3.1)*.3),h=Math.max(2,v*a*H*.95*(.35+.65*Math.sin(x*Math.PI)));cx.fillRect(i*5,(H-h)/2,2.6,h)}}
 if(RM){trait(1000);setInterval(()=>{if(visible())trait(1000)},600);return}
 requestAnimationFrame(function loop(now){if(!cv.isConnected)return;requestAnimationFrame(loop);if(now-last<32||document.hidden||!W||!visible())return;last=now;trait(now)})}
