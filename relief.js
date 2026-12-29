/* Le Tableau v94 — le relief : les logos sont de vrais objets 3D (15 vues chacun) qui se tournent vers la souris,
   et l'accueil s'incline doucement comme un poste de pilotage. Au doigt, les logos se balancent lentement. */
import {souris} from './galaxie.js?v=94';
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,ROOT=document.documentElement,NOMS='maison,energie,labo,radar,recettes,repas,courses,agenda,mail,radio,tv,bois,meteo,bourse'.split(',');
/* les vues tournantes arrivent après l'affichage : au début, une seule vue par logo */
const charge=()=>Promise.all(NOMS.map(n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>(i.decode?i.decode():Promise.resolve()).then(ok,ok);i.onerror=no;i.src=`lib/ic3/${n}-15.webp`}))).then(()=>{ROOT.classList.add('i15');pret=true;suit()}).catch(()=>{});
let pret=false,raf=0,L=[],mesure=0,tours=new Map(),ix=0,iy=0;
const page=()=>document.getElementById('v-'+(location.hash.slice(1)||'home'))||document.getElementById('v-home');
function releve(){mesure=performance.now();const P=page();L=[...P.querySelectorAll('.i3')].map(e=>{const b=e.getBoundingClientRect();return {e,x:b.left+b.width/2,ok:b.width>0&&b.bottom>0&&b.top<innerHeight,f:e._f??3,v:e._v??-1}}).filter(o=>o.ok)}
const pose=(o,f)=>{o.f=o.e._f=f;const v=Math.max(0,Math.min(14,Math.round(f)));if(v!==o.v){o.v=o.e._v=v;o.e.style.setProperty('--v',v)}};
const cartes=()=>document.querySelectorAll('#v-home .widgets>.plate:not([hidden])'),COUDE=matchMedia('(min-width:900px) and (min-height:560px)');
/* inclinaison des panneaux : 9 degrés de base, plus un peu selon la souris */
function incline(){const ed=document.body.classList.contains('editing');for(const c of cartes()){const s=+c.dataset.slot;if(!COUDE.matches||ed||!s){c.style.rotate='';continue}const y=(s<3?9:-9)+ix*3.2,x=-iy*2.4,a=Math.hypot(x,y);c.style.rotate=`${x.toFixed(2)} ${y.toFixed(2)} 0 ${a.toFixed(2)}deg`}
 const h=document.getElementById('h2-time'),s=document.getElementById('sys'),n=document.getElementById('jv-core');if(h)h.style.translate=`${(-ix*7).toFixed(1)}px ${(-iy*5).toFixed(1)}px`;if(s)s.style.translate=`${(-ix*7).toFixed(1)}px ${(-iy*5).toFixed(1)}px`;if(n)n.style.translate=`${(ix*8).toFixed(1)}px ${(iy*6).toFixed(1)}px`}
function suit(){if(!raf&&!document.hidden)raf=requestAnimationFrame(image)}
function image(now){raf=0;if(RM)return;if(now-mesure>700)releve();let bouge=false;
 const actif=now-souris.vu<6000&&souris.vu>0,mx=(souris.x+1)/2*innerWidth;
 if(pret)for(const o of L){let c;const t=tours.get(o.e.closest('.app-ic')||o.e);if(t){const k=(now-t)/900;if(k>=1){tours.delete(o.e.closest('.app-ic')||o.e);c=o.f}else c=7+7*Math.sin(k*Math.PI*2)*(1-k*.4)*(o.x>innerWidth/2?-1:1);bouge=true;pose(o,c);continue}
  c=actif?7+7*Math.tanh((mx-o.x)/(innerWidth*.30)):(o.x<innerWidth/2?10.5:3.5)+1.8*Math.sin(now/2600+o.x*.006);const d=c-o.f;if(Math.abs(d)>.06){pose(o,o.f+d*.16);bouge=true}}
 if(actif&&!location.hash.slice(1)){const dx=souris.x-ix,dy=souris.y-iy;if(Math.abs(dx)>.004||Math.abs(dy)>.004){ix+=dx*.09;iy+=dy*.09;incline();bouge=true}}
 if(bouge)suit()}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')suit()},{passive:true});
/* un vrai tour sur soi quand on survole ou qu'on touche */
const tour=e=>{const a=e.target.closest?.('.app-ic');if(a&&pret&&!RM&&!tours.has(a)&&!document.body.classList.contains('editing')){tours.set(a,performance.now());suit()}};
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest?.('.app-ic')&&!e.relatedTarget?.closest?.('.app-ic'))tour(e)});
document.addEventListener('pointerdown',tour);
addEventListener('hashchange',()=>{setTimeout(()=>{releve();suit()},60);setTimeout(()=>{releve();suit()},900)});
addEventListener('resize',()=>{releve();incline();suit()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)suit()});
/* balancement lent quand personne ne bouge la souris */
if(!RM)setInterval(()=>{if(!document.hidden&&!document.body.classList.contains('jx-open'))suit()},140);
new MutationObserver(incline).observe(document.body,{attributes:true,attributeFilter:['class']});
releve();incline();(window.requestIdleCallback||(f=>setTimeout(f,1200)))(charge,{timeout:3000});
