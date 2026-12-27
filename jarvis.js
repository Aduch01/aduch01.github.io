/* Le Tableau v62 — « Jarvis » : Maison, Énergie, Labo, Radar + noyau de l'accueil
   Tout est simulé en mode démo (sauf le soleil, réel), puis branchable chez chacun. */
import {PLACE} from './config.js?v=86';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f1=n=>(Math.round(n*10)/10).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1});
const f0=n=>Math.round(n).toLocaleString('fr-FR');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const hhmm=d=>d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});

/* =====================================================================
   MAISON (simulation)
   ===================================================================== */
const ICO={
 light:'<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 18.5h5M10.5 21h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
 shutter:'<path d="M4 4h16v16H4zM4 8h16M4 12h16M4 16h16" fill="none" stroke="currentColor" stroke-width="1.8"/>',
 plug:'<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
 heat:'<path d="M12 3c2 3-2 5 0 8M8 5c1.5 2.5-1.5 4 0 6.5M16 5c1.5 2.5-1.5 4 0 6.5M4 15h16v5H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
 lock:'<path d="M6.5 10.5h11v10h-11zM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
 gate:'<path d="M3 20V6M21 20V6M3 9h18M3 15h18M8 9v6M13 9v6M18 9v6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
 cam:'<path d="M3 7.5h12v9H3zM15 10.5l6-3v9l-6-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
};
const svgI=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
const DEF_HOME={v:1,
 rooms:[
  {id:'salon',n:'Salon',x:10,y:10,w:200,h:140,t:20.6,dev:[{id:'l1',k:'light',n:'Plafonnier',on:true,lvl:80},{id:'l2',k:'light',n:'Lampe d\'ambiance',on:true,lvl:35},{id:'v1',k:'shutter',n:'Volet baie vitrée',pos:100},{id:'p1',k:'plug',n:'Télévision',on:false,w:110}]},
  {id:'cuisine',n:'Cuisine',x:210,y:10,w:180,h:100,t:21.1,dev:[{id:'l3',k:'light',n:'Spots',on:false,lvl:100},{id:'l4',k:'light',n:'Îlot',on:false,lvl:70},{id:'p2',k:'plug',n:'Cafetière',on:false,w:900},{id:'v2',k:'shutter',n:'Volet',pos:100}]},
  {id:'chambre',n:'Chambre',x:210,y:110,w:180,h:140,t:19.2,dev:[{id:'l5',k:'light',n:'Plafonnier',on:false,lvl:60},{id:'l6',k:'light',n:'Chevet',on:false,lvl:25},{id:'v3',k:'shutter',n:'Volet',pos:0}]},
  {id:'sdb',n:'Salle de bain',x:10,y:150,w:100,h:100,t:22.0,dev:[{id:'l7',k:'light',n:'Miroir',on:false,lvl:100},{id:'p3',k:'heat',n:'Sèche-serviettes',on:false,w:500}]},
  {id:'garage',n:'Atelier',x:110,y:150,w:100,h:100,t:14.5,dev:[{id:'l8',k:'light',n:'Néons',on:false,lvl:100},{id:'p4',k:'plug',n:'Compresseur',on:false,w:1500},{id:'p5',k:'plug',n:'Chargeur outils',on:false,w:60}]},
  {id:'ext',n:'Extérieur',x:10,y:258,w:380,h:42,t:null,dev:[{id:'l9',k:'light',n:'Terrasse',on:false,lvl:100},{id:'l10',k:'light',n:'Allée',on:false,lvl:100},{id:'g1',k:'gate',n:'Portail',open:false}]}
 ],
 heat:{on:true,set:20.5},alarm:false,cam:true,log:[]};
let H=store.get('jv-home',null);
if(!H||H.v!==1)H=structuredClone(DEF_HOME);
let selRoom=store.get('jv-room','salon');
const saveH=()=>store.set('jv-home',H);
const room=id=>H.rooms.find(r=>r.id===id)||H.rooms[0];
const allDev=()=>H.rooms.flatMap(r=>r.dev.map(d=>({...d,room:r})));
function logIt(t){H.log.unshift({t,at:Date.now()});H.log=H.log.slice(0,30);saveH();renderLog()}
function lightsOn(){return allDev().filter(d=>d.k==='light'&&d.on).length}
function homeLoadKW(){let w=0;for(const d of allDev()){if(d.k==='light'&&d.on)w+=12*(d.lvl/100)+3;if((d.k==='plug'||d.k==='heat')&&d.on)w+=d.w||50}
 if(H.heat.on){const ext=EXT??6;w+=clamp((H.heat.set-ext)*95,0,1800)}return w/1000+(typeof AP!=='undefined'&&AP?apLoadKW():0)}
let EXT=null; // température extérieure réelle (Open-Meteo)

function findDev(id){for(const r of H.rooms){const d=r.dev.find(x=>x.id===id);if(d)return [r,d]}return []}
function setDev(id,patch,quiet){const [r,d]=findDev(id);if(!d)return;Object.assign(d,patch);saveH();
 if(!quiet){let t='';if('on' in patch)t=(d.k==='light'?'Lumière ':'')+d.n+' ('+r.n+') '+(d.on?'allumé':'éteint')+(d.k==='light'?'e':'');
  else if('pos' in patch)t='Volet '+r.n.toLowerCase()+' à '+d.pos+' %';else if('open' in patch)t='Portail '+(d.open?'ouvert':'fermé');if(t)logIt(t)}
 renderHome()}
function roomLit(r){const L=r.dev.filter(d=>d.k==='light'&&d.on);return L.length?Math.max(...L.map(d=>d.lvl))/100:0}
function setRoomLights(r,on){for(const d of r.dev)if(d.k==='light')d.on=on;saveH();logIt((on?'Tout allumé':'Tout éteint')+' : '+r.n.toLowerCase());renderHome()}

const SCENES=[
 ['depart','Je pars','<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',()=>{for(const d of allDev()){const [,x]=findDev(d.id);if(x.k==='light'||x.k==='plug'||x.k==='heat')x.on=false;if(x.k==='shutter')x.pos=0;if(x.k==='gate')x.open=false}H.alarm=true;H.heat.set=17}],
 ['retour','Je rentre','<path d="M9 4H5v16h4M14 8l4 4-4 4M18 12H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',()=>{H.alarm=false;H.heat.set=20.5;H.heat.on=true;const r=room('salon');for(const d of r.dev){if(d.k==='light'){d.on=true;d.lvl=d.id==='l1'?80:40}if(d.k==='shutter')d.pos=100}const n=new Date().getHours();if(n>=17||n<8){findDev('l10')[1].on=true}}],
 ['nuit','Bonne nuit','<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',()=>{for(const d of allDev()){const [,x]=findDev(d.id);if(x.k==='light')x.on=false;if(x.k==='shutter')x.pos=0;if(x.k==='plug')x.on=false;if(x.k==='gate')x.open=false}const c=findDev('l6')[1];c.on=true;c.lvl=10;H.alarm=true;H.heat.set=18.5}],
 ['cine','Cinéma','<path d="M3 6h18v12H3zM10 9.5v5l4.5-2.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',()=>{const r=room('salon');for(const d of r.dev){if(d.id==='l1')d.on=false;if(d.id==='l2'){d.on=true;d.lvl=15}if(d.k==='shutter')d.pos=0;if(d.id==='p1')d.on=true}}],
 ['atelier','Atelier','<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',()=>{const r=room('garage');for(const d of r.dev)if(d.k==='light'||d.id==='p4')d.on=true}]
];
function renderScenes(){$('#mz-scenes').innerHTML=SCENES.map(([k,n,i])=>`<button type="button" class="jv-scene" data-sc="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><span>${n}</span></button>`).join('')}
$('#mz-scenes').addEventListener('click',e=>{const b=e.target.closest('[data-sc]');if(!b)return;const s=SCENES.find(x=>x[0]===b.dataset.sc);s[3]();saveH();logIt('Scène « '+s[1]+' » lancée');renderHome();b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse')});

function renderPlan(){const W=400,Hh=304;
 const rooms=H.rooms.map(r=>{const lit=roomLit(r),sel=r.id===selRoom,ext=r.id==='ext';
  const sh=r.dev.find(d=>d.k==='shutter');
  return `<g class="mz-r${sel?' sel':''}${lit?' lit':''}" data-room="${r.id}" style="--lit:${lit.toFixed(2)}">
   <rect x="${r.x+3}" y="${r.y+3}" width="${r.w-6}" height="${r.h-6}" rx="${ext?14:10}" class="mz-fill"/>
   ${lit?`<rect x="${r.x+3}" y="${r.y+3}" width="${r.w-6}" height="${r.h-6}" rx="${ext?14:10}" class="mz-glow"/>`:''}
   <rect x="${r.x+3}" y="${r.y+3}" width="${r.w-6}" height="${r.h-6}" rx="${ext?14:10}" class="mz-edge"/>
   ${sh?`<rect x="${r.x+14}" y="${r.y+7}" width="${(r.w-28)}" height="4" rx="2" class="mz-sh"/><rect x="${r.x+14}" y="${r.y+7}" width="${(r.w-28)*sh.pos/100}" height="4" rx="2" class="mz-shv"/>`:''}
   <text x="${r.x+14}" y="${r.y+(ext?27:32)}" class="mz-n">${esc(r.n)}</text>
   ${r.t!=null?`<text x="${r.x+14}" y="${r.y+52}" class="mz-t">${f1(r.t)}°</text>`:''}
   ${r.dev.filter(d=>d.k==='light').map((d,i)=>`<circle cx="${r.x+r.w-18-i*16}" cy="${r.y+(ext?21:24)}" r="5" class="mz-dot${d.on?' on':''}"/>`).join('')}
  </g>`}).join('');
 $('#mz-plan').innerHTML=`<svg class="mz-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Plan de la maison"><defs><pattern id="mz-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(94,240,255,.07)"/></pattern><radialGradient id="mz-lg" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#ffd36e" stop-opacity=".95"/><stop offset="1" stop-color="#ff9f0a" stop-opacity=".25"/></radialGradient></defs><rect width="${W}" height="${Hh}" fill="url(#mz-grid)"/>${rooms}<line class="mz-scan" x1="0" x2="${W}" y1="0" y2="0"/></svg>`;
 const n=lightsOn();$('#mz-sum').textContent=n?n+' lumière'+(n>1?'s':'')+' allumée'+(n>1?'s':''):'Tout est éteint'}
let lp=null;
$('#mz-plan').addEventListener('pointerdown',e=>{const g=e.target.closest('[data-room]');if(!g)return;clearTimeout(lp);lp=setTimeout(()=>{lp='done';const r=room(g.dataset.room);setRoomLights(r,!roomLit(r));navigator.vibrate&&navigator.vibrate(20)},550)});
['pointerup','pointercancel','pointerleave'].forEach(t=>$('#mz-plan').addEventListener(t,()=>{if(lp!=='done')clearTimeout(lp)}));
$('#mz-plan').addEventListener('click',e=>{const g=e.target.closest('[data-room]');if(!g)return;if(lp==='done'){lp=null;return}selRoom=g.dataset.room;store.set('jv-room',selRoom);renderHome()});

function devCard(d){
 if(d.k==='light')return `<div class="mz-dev${d.on?' on':''}" data-id="${d.id}"><button type="button" class="mz-tg" data-act="tog">${svgI('light')}</button><div class="mz-dn"><b>${esc(d.n)}</b><small>${d.on?d.lvl+' %':'Éteinte'}</small></div><input type="range" min="5" max="100" step="5" value="${d.lvl}" data-act="lvl" aria-label="Intensité ${esc(d.n)}"></div>`;
 if(d.k==='shutter')return `<div class="mz-dev${d.pos>0?' on':''}" data-id="${d.id}"><span class="mz-tg">${svgI('shutter')}</span><div class="mz-dn"><b>${esc(d.n)}</b><small>${d.pos===0?'Fermé':d.pos===100?'Ouvert':'Ouvert à '+d.pos+' %'}</small></div><div class="mz-seg"><button type="button" data-act="pos" data-v="0">Fermer</button><button type="button" data-act="pos" data-v="50">½</button><button type="button" data-act="pos" data-v="100">Ouvrir</button></div></div>`;
 if(d.k==='gate')return `<div class="mz-dev${d.open?' on warn':''}" data-id="${d.id}"><button type="button" class="mz-tg" data-act="gate">${svgI('gate')}</button><div class="mz-dn"><b>${esc(d.n)}</b><small>${d.open?'Ouvert':'Fermé'}</small></div><button type="button" class="chip" data-act="gate">${d.open?'Fermer':'Ouvrir'}</button></div>`;
 return `<div class="mz-dev${d.on?' on':''}" data-id="${d.id}"><button type="button" class="mz-tg" data-act="tog">${svgI(d.k==='heat'?'heat':'plug')}</button><div class="mz-dn"><b>${esc(d.n)}</b><small>${d.on?f0(d.w)+' W':'Arrêt'}</small></div><button type="button" class="jv-sw${d.on?' on':''}" data-act="tog" aria-label="${esc(d.n)}"><i></i></button></div>`}
function renderRoom(){const r=room(selRoom);$('#mz-room-t').innerHTML=esc(r.n)+(r.t!=null?`<span class="jv-sub">${f1(r.t)} °C</span>`:'')+`<button type="button" class="chip mz-all" data-all="${r.id}">${roomLit(r)?'Tout éteindre':'Tout allumer'}</button>`;
 $('#mz-room').innerHTML=r.dev.map(devCard).join('')}
$('#mz-room-t').addEventListener('click',e=>{const b=e.target.closest('[data-all]');if(b){const r=room(b.dataset.all);setRoomLights(r,!roomLit(r))}});
$('#mz-room').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.dataset.act==='lvl')return;const id=b.closest('[data-id]').dataset.id,[,d]=findDev(id);
 if(b.dataset.act==='tog')setDev(id,{on:!d.on});else if(b.dataset.act==='pos')setDev(id,{pos:+b.dataset.v});else if(b.dataset.act==='gate')setDev(id,{open:!d.open})});
$('#mz-room').addEventListener('input',e=>{if(e.target.dataset.act!=='lvl')return;const id=e.target.closest('[data-id]').dataset.id,[,d]=findDev(id);d.lvl=+e.target.value;d.on=true;e.target.closest('.mz-dev').classList.add('on');e.target.closest('.mz-dev').querySelector('small').textContent=d.lvl+' %';saveH();renderPlan();renderCore()});
$('#mz-room').addEventListener('change',e=>{if(e.target.dataset.act==='lvl'){const [r,d]=findDev(e.target.closest('[data-id]').dataset.id);logIt(d.n+' ('+r.n+') à '+d.lvl+' %')}});

function insideAvg(){const R=H.rooms.filter(r=>r.t!=null&&r.id!=='garage');return R.reduce((s,r)=>s+r.t,0)/R.length}
function renderClim(){const s=H.heat.set,a=insideAvg(),p=clamp((s-14)/(26-14),0,1),L=2*Math.PI*70*0.75;
 $('#mz-clim').innerHTML=`<div class="mz-th"><svg viewBox="0 0 180 160" aria-hidden="true"><defs><linearGradient id="th-g" x1="0" x2="1"><stop offset="0" stop-color="#5ecbff"/><stop offset=".6" stop-color="#ffb020"/><stop offset="1" stop-color="#ff3b5c"/></linearGradient></defs>
  <circle cx="90" cy="90" r="70" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${L} 999" transform="rotate(135 90 90)"/>
  <circle cx="90" cy="90" r="70" fill="none" stroke="url(#th-g)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${L*p} 999" transform="rotate(135 90 90)" class="${H.heat.on?'':'off'}"/>
  <text x="90" y="88" class="th-big">${f1(s)}°</text><text x="90" y="112" class="th-sm">consigne</text></svg>
  <div class="mz-thb"><button type="button" class="ghost" data-th="-">−</button><button type="button" class="jv-sw${H.heat.on?' on':''}" data-th="on" aria-label="Chauffage"><i></i></button><button type="button" class="ghost" data-th="+">+</button></div></div>
  <div class="jv-kv"><span>Intérieur</span><b>${f1(a)} °C</b></div><div class="jv-kv"><span>Extérieur (${esc(PLACE.name)})</span><b>${EXT==null?'—':f1(EXT)+' °C'}</b></div><div class="jv-kv"><span>Chauffage</span><b>${H.heat.on?(a<s-.2?'En chauffe':'Maintien'):'Arrêt'}</b></div>`}
$('#mz-clim').addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(!b)return;const k=b.dataset.th;
 if(k==='on'){H.heat.on=!H.heat.on;logIt('Chauffage '+(H.heat.on?'allumé':'coupé'))}else{H.heat.set=clamp(Math.round((H.heat.set+(k==='+'?.5:-.5))*2)/2,14,26);clearTimeout(renderClim.t);renderClim.t=setTimeout(()=>logIt('Consigne à '+f1(H.heat.set)+' °C'),900)}
 saveH();renderClim();renderCore()});
function renderSecu(){const g=findDev('g1')[1];
 $('#mz-secu').innerHTML=`<button type="button" class="mz-alarm${H.alarm?' on':''}" data-sec="alarm"><span class="mz-ring"></span>${svgI('lock')}<b>${H.alarm?'Alarme activée':'Alarme désactivée'}</b><small>${H.alarm?'Toucher pour désactiver':'Toucher pour activer'}</small></button>
 <div class="mz-dev${g.open?' on warn':''}"><span class="mz-tg">${svgI('gate')}</span><div class="mz-dn"><b>Portail</b><small>${g.open?'Ouvert':'Fermé'}</small></div><button type="button" class="chip" data-sec="gate">${g.open?'Fermer':'Ouvrir'}</button></div>
 <div class="mz-dev${H.cam?' on':''}"><span class="mz-tg">${svgI('cam')}</span><div class="mz-dn"><b>Caméras</b><small>${H.cam?'2 en surveillance':'Coupées'}</small></div><button type="button" class="jv-sw${H.cam?' on':''}" data-sec="cam" aria-label="Caméras"><i></i></button></div>`}
$('#mz-secu').addEventListener('click',e=>{const b=e.target.closest('[data-sec]');if(!b)return;const k=b.dataset.sec;
 if(k==='alarm'){H.alarm=!H.alarm;logIt('Alarme '+(H.alarm?'activée':'désactivée'))}else if(k==='gate'){setDev('g1',{open:!findDev('g1')[1].open});return}else{H.cam=!H.cam;logIt('Caméras '+(H.cam?'activées':'coupées'))}saveH();renderHome()});
function renderLog(){const L=H.log.length?H.log:[{t:'Systèmes en ligne',at:Date.now()}];$('#mz-log').innerHTML=L.slice(0,9).map(x=>`<li><time>${hhmm(new Date(x.at))}</time>${esc(x.t)}</li>`).join('')}
function renderHome(){renderPlan();renderRoom();renderClim();renderSecu();renderLog();renderCore()}
/* les températures bougent doucement vers la consigne */
function tickHome(){const ext=EXT??6;for(const r of H.rooms){if(r.t==null)continue;const tgt=r.id==='garage'?ext+8:(H.heat.on?H.heat.set+(r.id==='sdb'?1.2:r.id==='chambre'?-1.2:0):ext+9);r.t+= (tgt-r.t)*0.03+(Math.random()-.5)*0.06;r.t=Math.round(r.t*100)/100}saveH()}

/* =====================================================================
   ÉNERGIE : production solaire calculée sur l'ensoleillement réel
   ===================================================================== */
let SET=store.get('jv-pv',{kwc:6,kwh:10,prix:0.25});
let RAD=null,CLOUD=null,RADT=0; // rayonnement horaire du jour (W/m²)
async function loadSun(){if(RAD&&Date.now()-RADT<20*60e3)return;
 try{const u=`https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&hourly=shortwave_radiation,cloud_cover&current=temperature_2m,weather_code,is_day&timezone=Europe%2FParis&forecast_days=1`;
  const r=await fetch(u);const j=await r.json();RAD=j.hourly.shortwave_radiation.map(x=>x||0);CLOUD=j.hourly.cloud_cover;EXT=j.current?.temperature_2m??EXT;RADT=Date.now();if(j.current)ambFromCode(j.current.weather_code,j.current.is_day)}
 catch(e){if(!RAD){const m=new Date().getMonth(),len=[8.5,10,12,13.5,15,16,15.5,14,12.5,11,9.5,8][m],pk=[300,420,560,680,760,800,800,720,600,450,330,270][m];RAD=Array.from({length:24},(_,h)=>{const x=(h+.5-(13.5-len/2))/len;return x>0&&x<1?pk*Math.sin(Math.PI*x):0})}}}
const PROFILE=[.32,.28,.26,.26,.27,.3,.5,1.05,.95,.6,.5,.55,.8,.6,.5,.48,.55,.9,1.4,1.55,1.3,1.0,.7,.45];
const radAt=h=>{if(!RAD)return 0;const i=Math.floor(h),t=h-i;return (RAD[i]||0)*(1-t)+(RAD[Math.min(23,i+1)]||0)*t};
const pvAt=h=>radAt(h)/1000*SET.kwc*0.82;
const baseAt=h=>{const i=Math.floor(h)%24,t=h-Math.floor(h);return PROFILE[i]*(1-t)+PROFILE[(i+1)%24]*t};
/* simulation de la journée, de minuit à maintenant, par pas de 5 min */
function simDay(){const now=new Date(),hn=now.getHours()+now.getMinutes()/60+now.getSeconds()/3600,cap=SET.kwh,live=homeLoadKW();
 let soc=cap*0.78,prod=0,cons=0,imp=0,exp=0;const pts=[];const dt=5/60,N=Math.floor(hn/dt);
 for(let i=0;i<=N;i++){const h=i===N?hn:i*dt;const pv=pvAt(h),near=hn-h<0.5;const load=baseAt(h)*(near?0.6:1)+(near?live:0.35);
  let bat=0;const sur=pv-load; // + charge / - décharge
  if(sur>0){bat=Math.min(sur,cap*0.5,(cap-soc)/dt)}else{bat=-Math.min(-sur,cap*0.5,Math.max(0,soc-cap*0.08)/dt)}
  const grid=load-pv+bat; soc+=bat*dt; prod+=pv*dt; cons+=load*dt; if(grid>0)imp+=grid*dt;else exp+=-grid*dt;
  if(i%3===0||i===N)pts.push({h,pv,load,soc:soc/cap*100});
  if(i===N)return {pv,load,bat,grid,soc,socp:soc/cap*100,prod,cons,imp,exp,pts,hn}}
 return {pv:0,load:live,bat:0,grid:live,soc,socp:soc/cap*100,prod,cons,imp,exp,pts,hn}}
let E=null;
function kW(n){return Math.abs(n)<1?f0(Math.abs(n)*1000)+' W':f1(Math.abs(n))+' kW'}
function renderFlow(){const e=E,act=(v,min=.03)=>Math.abs(v)>min;
 const node=(x,y,lbl,val,cls,icon)=>`<g class="fl-n ${cls}" transform="translate(${x} ${y})"><circle r="34" class="fl-c"/><circle r="34" class="fl-r"/><g transform="translate(-12 -22) scale(1)">${icon}</g><text y="14" class="fl-v">${val}</text><text y="54" class="fl-l">${lbl}</text></g>`;
 const line=(x1,y1,x2,y2,on,rev,cls,p)=>`<path d="M${x1} ${y1}L${x2} ${y2}" class="fl-p"/>${on?`<path d="M${x1} ${y1}L${x2} ${y2}" class="fl-a ${cls}${rev?' rev':''}" style="--sp:${(2.4-clamp(p/3,0,1.6)).toFixed(2)}s;stroke-width:${(2+clamp(p,0,4)).toFixed(1)}"/>`:''}`;
 const sun='<circle cx="12" cy="10" r="5" fill="#ffd23f"/><path d="M12 1v3M12 16v3M3 10h3M18 10h3M5.5 3.5l2 2M16.5 14.5l2 2M5.5 16.5l2-2M16.5 5.5l2-2" stroke="#ffd23f" stroke-width="1.8" stroke-linecap="round"/>';
 const house='<path d="M12 2 2 10h3v9h14v-9h3z" fill="none" stroke="#5ef0ff" stroke-width="2" stroke-linejoin="round"/>';
 const bat=`<rect x="4" y="3" width="16" height="17" rx="3" fill="none" stroke="#30d158" stroke-width="2"/><rect x="9" y="0" width="6" height="3" rx="1" fill="#30d158"/><rect x="7" y="${6+11*(1-e.socp/100)}" width="10" height="${11*e.socp/100}" rx="1.5" fill="#30d158"/>`;
 const grid='<path d="M12 1 6 21M12 1l6 20M8 8h8M7 13h10M5 19h14" fill="none" stroke="#bf9bff" stroke-width="1.8" stroke-linecap="round"/>';
 const C=[180,130];
 $('#en-flow').innerHTML=`<svg class="fl-svg" viewBox="0 0 360 270" role="img" aria-label="Flux d'énergie">
  ${line(70,60,C[0],C[1],act(e.pv),false,'sun',e.pv)}
  ${line(C[0],C[1],290,60,true,false,'home',e.load)}
  ${line(70,205,C[0],C[1],act(e.bat),e.bat>0,'bat',Math.abs(e.bat))}
  ${line(290,205,C[0],C[1],act(e.grid),e.grid<0,'grid',Math.abs(e.grid))}
  <circle cx="${C[0]}" cy="${C[1]}" r="9" class="fl-hub"/><circle cx="${C[0]}" cy="${C[1]}" r="18" class="fl-hub2"/>
  ${node(70,60,'Solaire',kW(e.pv),'sun',sun)}${node(290,60,'Maison',kW(e.load),'home',house)}
  ${node(70,205,e.bat>0.03?'Charge':e.bat<-0.03?'Décharge':'Batterie',kW(e.bat),'bat',bat)}${node(290,205,e.grid>0.03?'Achat réseau':e.grid<-0.03?'Revente':'Réseau',kW(e.grid),'grid',grid)}
 </svg>`;
 $('#en-now').textContent=e.pv>0.05?(e.grid<-0.03?'Tu revends du courant':e.bat>0.03?'Le soleil recharge la batterie':'Le soleil alimente la maison'):(e.bat<-0.03?'La maison tourne sur batterie':'Nuit : courant du réseau')}
function renderBatt(){const e=E,p=e.socp,L=2*Math.PI*78,col=p>50?'#30d158':p>20?'#ffb020':'#ff3b5c';
 const aut=e.load>0.05?e.soc/e.load:0;
 $('#en-batt').innerHTML=`<div class="bt"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="78" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="16"/>
  <circle cx="100" cy="100" r="78" fill="none" stroke="${col}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${L*p/100} ${L}" transform="rotate(-90 100 100)" class="bt-arc" style="filter:drop-shadow(0 0 10px ${col})"/>
  ${Array.from({length:40},(_,i)=>{const a=i/40*6.283-1.5708;return `<line x1="${100+60*Math.cos(a)}" y1="${100+60*Math.sin(a)}" x2="${100+64*Math.cos(a)}" y2="${100+64*Math.sin(a)}" stroke="${i/40*100<p?col:'rgba(255,255,255,.15)'}" stroke-width="2"/>`}).join('')}
  <text x="100" y="108" class="bt-big">${Math.round(p)}<tspan class="bt-pc">%</tspan></text><text x="100" y="132" class="bt-sm">${f1(e.soc)} / ${f0(SET.kwh)} kWh</text></svg>
  <div class="bt-st ${e.bat>0.03?'chg':e.bat<-0.03?'dis':''}">${e.bat>0.03?'⚡ En charge · +'+kW(e.bat):e.bat<-0.03?'Décharge · '+kW(e.bat):p>98?'Pleine':'En veille'}</div>
  <div class="jv-kv"><span>Autonomie au rythme actuel</span><b>${aut>=1?'≈ '+f0(aut)+' h':aut>0?'≈ '+f0(aut*60)+' min':'—'}</b></div>
  <div class="jv-kv"><span>Consommation maison</span><b>${kW(e.load)}</b></div></div>`}
function renderChart(){const e=E,W=720,Hh=220,pad=[34,10,24,36];const X=h=>pad[3]+(W-pad[3]-pad[1])*h/24;
 const maxP=Math.max(1,SET.kwc*0.9,...e.pts.map(p=>p.load))*1.08;const Y=v=>Hh-pad[2]-(Hh-pad[0]-pad[2])*v/maxP;const Ys=s=>Hh-pad[2]-(Hh-pad[0]-pad[2])*s/100;
 const P=e.pts;const area=P.length?`M${X(P[0].h)} ${Y(0)}`+P.map(p=>`L${X(p.h).toFixed(1)} ${Y(p.pv).toFixed(1)}`).join('')+`L${X(P[P.length-1].h)} ${Y(0)}Z`:'';
 const lineL=P.map((p,i)=>`${i?'L':'M'}${X(p.h).toFixed(1)} ${Y(p.load).toFixed(1)}`).join('');
 const lineS=P.map((p,i)=>`${i?'L':'M'}${X(p.h).toFixed(1)} ${Ys(p.soc).toFixed(1)}`).join('');
 const fut=[];for(let h=e.hn;h<=24;h+=.25)fut.push(`${fut.length?'L':'M'}${X(h).toFixed(1)} ${Y(pvAt(h)).toFixed(1)}`);
 const gy=[];for(let v=0;v<=maxP;v+=maxP>6?2:1)gy.push(v);
 $('#en-chart').innerHTML=`<svg class="ch-svg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Courbes de la journée"><defs><linearGradient id="ch-pv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f" stop-opacity=".75"/><stop offset="1" stop-color="#ff9f0a" stop-opacity=".05"/></linearGradient></defs>
  ${gy.map(v=>`<line x1="${pad[3]}" x2="${W-pad[1]}" y1="${Y(v)}" y2="${Y(v)}" class="ch-g"/><text x="${pad[3]-6}" y="${Y(v)+4}" class="ch-y">${v}</text>`).join('')}
  ${[0,3,6,9,12,15,18,21,24].map(h=>`<text x="${X(h)}" y="${Hh-6}" class="ch-x">${h}h</text>`).join('')}
  <text x="${pad[3]-6}" y="${pad[0]-14}" class="ch-y">kW</text>
  <path d="${area}" fill="url(#ch-pv)"/><path d="${fut.join('')}" class="ch-fut"/><path d="${lineL}" class="ch-l"/><path d="${lineS}" class="ch-s"/>
  <line x1="${X(e.hn)}" x2="${X(e.hn)}" y1="${pad[0]-6}" y2="${Hh-pad[2]}" class="ch-now"/><circle cx="${X(e.hn)}" cy="${Y(e.pv)}" r="5" class="ch-dot"/>
 </svg><div class="ch-leg"><span class="l-pv">Production solaire</span><span class="l-fut">Prévision</span><span class="l-l">Consommation</span><span class="l-s">Batterie (%)</span></div>`;
 const auto=e.prod>0.05?(e.prod-e.exp)/e.prod*100:0,indep=e.cons>0.05?(1-e.imp/e.cons)*100:0,gain=(e.prod-e.exp)*SET.prix+e.exp*0.1,tot=Array.from({length:96},(_,i)=>pvAt(i/4)/4).reduce((a,b)=>a+b,0);
 $('#en-stats').innerHTML=[['Produit',f1(e.prod)+' kWh','sur '+f1(tot)+' prévus'],['Consommé',f1(e.cons)+' kWh',''],['Autonomie',f0(clamp(indep,0,100))+' %','sans le réseau'],['Autoconsommation',f0(clamp(auto,0,100))+' %','du solaire utilisé'],['Économie du jour',f1(gain).replace(',',',')+' €','à '+String(SET.prix).replace('.',',')+' €/kWh']].map(([a,b,c])=>`<div class="jv-stat"><small>${a}</small><b>${b}</b><span>${c}</span></div>`).join('')}
function renderSetup(){$('#en-setup').innerHTML=`<div class="en-set"><label>Panneaux (kWc)<input type="number" min="0.5" max="100" step="0.5" id="en-kwc" value="${SET.kwc}"></label><label>Batterie (kWh)<input type="number" min="1" max="200" step="0.5" id="en-kwh" value="${SET.kwh}"></label><label>Prix du kWh (€)<input type="number" min="0.05" max="1" step="0.01" id="en-prix" value="${SET.prix}"></label></div><div class="hint">Le soleil vient de la météo réelle de ${esc(PLACE.name)}. Les valeurs de la batterie sont simulées tant qu'aucun onduleur n'est branché (Huawei, Enphase, Victron, SMA… se connectent ensuite).</div>`}
$('#en-setup').addEventListener('change',e=>{const v=+e.target.value;if(!(v>0))return;if(e.target.id==='en-kwc')SET.kwc=v;if(e.target.id==='en-kwh')SET.kwh=v;if(e.target.id==='en-prix')SET.prix=v;store.set('jv-pv',SET);tickEnergy()});
let apLast=Date.now();function tickEnergy(){const n=Date.now();if(typeof AP!=='undefined'){tickAp((n-apLast)/60000);apLast=n}E=simDay();if(curPg()==='energie'){renderFlow();renderBatt();renderChart();renderAp();if(!pvPlay)renderPv()}renderCore()}


/* =====================================================================
   ÉNERGIE : appareils (lave-linge, lave-vaisselle, chauffe-eau) — conso en temps réel
   ===================================================================== */
const AP_DEF={
 linge:{n:'Lave-linge',prog:'Coton 40°',min:95,phases:[[0,15,2050,'Chauffe de l\'eau'],[15,70,230,'Lavage'],[70,82,180,'Rinçage'],[82,95,520,'Essorage']]},
 vaisselle:{n:'Lave-vaisselle',prog:'Éco 50°',min:120,phases:[[0,10,90,'Prélavage'],[10,30,1850,'Chauffe'],[30,85,150,'Lavage'],[85,100,1750,'Rinçage chaud'],[100,120,20,'Séchage']]},
 eau:{n:'Chauffe-eau',prog:'200 L',min:0}};
let AP=store.get('jv-ap',null);if(!AP||!AP.linge)AP={linge:{t0:0},vaisselle:{t0:0},eau:{temp:52,on:false,mode:'auto',kwh:0,day:''},kwh:{linge:0,vaisselle:0},day:''};
if(!AP.zoe)AP.zoe={soc:46,on:false,mode:'auto',kwh:0};
const saveAP=()=>store.set('jv-ap',AP);
function apState(k){const d=AP_DEF[k],a=AP[k];if(!a.t0)return null;const m=(Date.now()-a.t0)/60000;if(m>=d.min){a.t0=0;saveAP();logIt(d.n+' : programme terminé');return null}
 const p=d.phases.find(p=>m>=p[0]&&m<p[1])||d.phases[d.phases.length-1];return {m,left:Math.ceil(d.min-m),w:p[2]*(0.94+Math.random()*.12),ph:p[3],pct:m/d.min}}
function eauW(){return AP.eau.on?2400:0}
function zoeW(){return AP.zoe&&AP.zoe.on?7400:0}
function apLoadKW(){let w=0;for(const k of ['linge','vaisselle']){const s=apState(k);if(s)w+=s.w}return (w+eauW()+zoeW())/1000}
function tickAp(dtMin){const today=new Date().toDateString();if(AP.day!==today){AP.day=today;AP.kwh={linge:0,vaisselle:0};AP.eau.kwh=0}
 for(const k of ['linge','vaisselle']){const s=apState(k);if(s)AP.kwh[k]+=s.w/1000*dtMin/60}
 const e=AP.eau,h=new Date().getHours(),creuse=h>=22||h<6,sur=E?E.pv-E.load>1.2:false;
 const want=e.mode==='force'?true:e.mode==='off'?false:(creuse||sur);
 if(e.on){e.temp+=2400*dtMin/60/1000/0.232;if(e.temp>=60){e.temp=60;e.on=false}}else{e.temp-=0.012*dtMin*(e.temp-15)/40;if(want&&e.temp<55)e.on=true}
 if(!want&&e.on&&e.mode!=='force')e.on=false;if(e.on)e.kwh+=2.4*dtMin/60;
 const z=AP.zoe;if(AP.day===today&&z.day!==today){z.day=today;z.kwh=0}const zw=z.mode==='force'?true:z.mode==='off'?false:(creuse||(E?E.pv-E.load>2:false));
 if(z.on){z.soc+=7.4*0.9*dtMin/60/52*100;z.kwh+=7.4*dtMin/60;if(z.soc>=100){z.soc=100;z.on=false;logIt('Zoé : batterie pleine')}}if(zw&&!z.on&&z.soc<99)z.on=true;if(!zw&&z.on)z.on=false;saveAP()}
const AP_ICO={
 linge:`<svg viewBox="0 0 64 64"><rect x="10" y="6" width="44" height="52" rx="7" fill="#e9eef7"/><rect x="10" y="6" width="44" height="11" rx="7" fill="#cdd6e6"/><circle cx="19" cy="11.5" r="2.2" fill="#30d158" class="ap-led"/><rect x="40" y="9.5" width="10" height="4" rx="2" fill="#9aa6bb"/><circle cx="32" cy="37" r="15" fill="#5b6b88"/><circle cx="32" cy="37" r="11.5" fill="#1e3a6e"/><g class="ap-drum"><path d="M24 37a8 8 0 0 1 16 0" fill="none" stroke="#7cc4ff" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="33" r="1.6" fill="#bfe6ff"/><circle cx="36" cy="41" r="1.6" fill="#bfe6ff"/><path d="M26 42q6 4 12 0" fill="none" stroke="#5ecbff" stroke-width="2" opacity=".7"/></g></svg>`,
 vaisselle:`<svg viewBox="0 0 64 64"><rect x="10" y="6" width="44" height="52" rx="7" fill="#e9eef7"/><rect x="10" y="6" width="44" height="10" rx="7" fill="#cdd6e6"/><circle cx="46" cy="11" r="2.2" fill="#30d158" class="ap-led"/><rect x="16" y="20" width="32" height="32" rx="4" fill="#1e3a6e"/><g class="ap-bub"><circle cx="24" cy="44" r="2.4" fill="#bfe6ff"/><circle cx="32" cy="40" r="3" fill="#bfe6ff" opacity=".8"/><circle cx="40" cy="45" r="2" fill="#bfe6ff"/><circle cx="28" cy="32" r="1.8" fill="#bfe6ff" opacity=".7"/><circle cx="37" cy="30" r="2.4" fill="#bfe6ff" opacity=".6"/></g><path d="M20 24h24" stroke="#5ecbff" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>`,
 eau:`<svg viewBox="0 0 64 64"><rect x="18" y="4" width="28" height="56" rx="14" fill="#e9eef7"/><rect x="18" y="4" width="28" height="56" rx="14" fill="none" stroke="#cdd6e6" stroke-width="2"/><rect x="28" y="14" width="8" height="34" rx="4" fill="#1e2a44"/><rect x="29.5" y="__Y__" width="5" height="__H__" rx="2.5" fill="url(#ap-th)"/><circle cx="32" cy="50" r="5" fill="#ff5a3d"/><g class="ap-heat"><path d="M12 40c-2-3 2-5 0-8M52 40c2-3-2-5 0-8" fill="none" stroke="#ff9f0a" stroke-width="2.4" stroke-linecap="round"/></g><defs><linearGradient id="ap-th" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff5a3d"/><stop offset="1" stop-color="#ffcf33"/></linearGradient></defs></svg>`};

const ZOE_ICO=soc=>`<svg viewBox="0 0 64 64"><path d="M8 40c0-6 3-9 8-11l6-8c2-2 4-3 7-3h10c3 0 5 1 7 3l6 7c5 1 8 4 8 10v5H8z" fill="#7fd0ff"/><path d="M24 21h7v8H19zM34 21h6l6 8H34z" fill="#1e3a6e"/><circle cx="19" cy="45" r="6" fill="#20242e"/><circle cx="19" cy="45" r="2.6" fill="#9aa6bb"/><circle cx="46" cy="45" r="6" fill="#20242e"/><circle cx="46" cy="45" r="2.6" fill="#9aa6bb"/><rect x="22" y="53" width="22" height="6" rx="3" fill="#1e2a44"/><rect x="23.5" y="54.5" width="${(19*soc/100).toFixed(1)}" height="3" rx="1.5" fill="#30d158"/><path class="ap-heat" d="M33 4l-4 7h3l-2 6 5-8h-3z" fill="#ffd23f"/></svg>`;
const DREAM_SVG=`<svg class="dr-car" viewBox="0 0 300 130" role="img" aria-label="Petite sportive rouge 3 portes"><defs><linearGradient id="dr-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a4a"/><stop offset=".55" stop-color="#d0101e"/><stop offset="1" stop-color="#7a0610"/></linearGradient><linearGradient id="dr-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc4e8"/><stop offset="1" stop-color="#22324e"/></linearGradient><radialGradient id="dr-w"><stop offset="0" stop-color="#e8ecf2"/><stop offset=".7" stop-color="#9aa3b2"/><stop offset="1" stop-color="#4b5260"/></radialGradient></defs>
 <ellipse cx="150" cy="116" rx="128" ry="8" fill="#000" opacity=".45"/>
 <path d="M28 96c-2-13 4-21 17-24l36-9 30-24c7-5 14-7 23-7h60c11 0 17 4 22 12l20 32c11 2 18 8 19 17v3c0 4-3 6-6 6H34c-4 0-6-2-6-6z" fill="url(#dr-b)"/>
 <path d="M120 41c5-4 11-6 18-6h54c8 0 13 3 17 10l12 20H102z" fill="url(#dr-g)"/><path d="M170 35v30" stroke="#7a0610" stroke-width="5"/>
 <path d="M36 82h232" stroke="#ff9a8a" stroke-width="2" opacity=".45"/><path d="M40 72l40-8" stroke="#fff" stroke-width="2" opacity=".35"/>
 <rect x="30" y="76" width="16" height="7" rx="3" fill="#ffd9a0"/><rect x="262" y="70" width="7" height="13" rx="2" fill="#ff2a2a"/>
 <circle cx="270" cy="104" r="3.2" fill="#bbb"/><circle cx="262" cy="104" r="3.2" fill="#bbb"/>
 <g><circle cx="78" cy="102" r="21" fill="#15171c"/><circle cx="78" cy="102" r="14" fill="url(#dr-w)"/><path d="M78 89v26M65 102h26M69 93l18 18M87 93l-18 18" stroke="#5b6270" stroke-width="2.4"/><circle cx="78" cy="102" r="4" fill="#2b2f38"/></g>
 <g><circle cx="222" cy="102" r="21" fill="#15171c"/><circle cx="222" cy="102" r="14" fill="url(#dr-w)"/><path d="M222 89v26M209 102h26M213 93l18 18M231 93l-18 18" stroke="#5b6270" stroke-width="2.4"/><circle cx="222" cy="102" r="4" fill="#2b2f38"/></g>
 <rect x="62" y="92" width="10" height="5" rx="2" fill="#ffcf33" opacity=".9"/></svg>`;
function renderAp(){const g=$('#ap-grid');if(!g)return;
 const card=(k,on,w,line1,line2,pct,kwh,btns)=>`<div class="ap-c${on?' on':''}" data-ap="${k}"><div class="ap-ic">${k==='eau'?AP_ICO.eau.replace('__Y__',(48-34*(AP.eau.temp-15)/45).toFixed(1)).replace('__H__',(34*(AP.eau.temp-15)/45).toFixed(1)):AP_ICO[k]}</div>
  <div class="ap-t"><b>${AP_DEF[k].n}</b><small>${line1}</small></div><div class="ap-w"><b>${w>=1000?f1(w/1000)+'<i> kW</i>':f0(w)+'<i> W</i>'}</b><small>${line2}</small></div>
  <div class="ap-bar"><i style="width:${Math.round(pct*100)}%"></i></div><div class="ap-f"><span>Aujourd'hui : <b>${f1(kwh)} kWh</b> · ${f1(kwh*SET.prix).replace('.',',')} €</span>${btns}</div></div>`;
 let tot=0;const out=['linge','vaisselle'].map(k=>{const s=apState(k);if(s)tot+=s.w;return card(k,!!s,s?s.w:0,s?AP_DEF[k].prog+' · '+s.ph:'Arrêt',s?'reste '+(s.left>=60?Math.floor(s.left/60)+' h '+String(s.left%60).padStart(2,'0'):s.left+' min'):'prêt',s?s.pct:0,AP.kwh[k],`<button type="button" class="chip" data-apa="${k}">${s?'Arrêter':'▶ Lancer'}</button>`)});
 const e=AP.eau;tot+=eauW();
 out.push(card('eau',e.on,eauW(),`${Math.round(e.temp)} °C · ${e.on?'chauffe':'à température'}`,e.mode==='auto'?'heures creuses + surplus solaire':e.mode==='force'?'marche forcée':'coupé',(e.temp-15)/45,e.kwh,`<div class="mz-seg"><button type="button" data-apm="auto" class="${e.mode==='auto'?'on':''}">Auto</button><button type="button" data-apm="force" class="${e.mode==='force'?'on':''}">Forcer</button><button type="button" data-apm="off" class="${e.mode==='off'?'on':''}">Off</button></div>`));
 const z=AP.zoe,left=z.on?Math.round((100-z.soc)/100*52/(7.4*.9)*60):0;tot+=zoeW();
 out.push(`<div class="ap-c ap-zoe${z.on?' on':''}"><div class="ap-ic">${ZOE_ICO(z.soc)}</div><div class="ap-t"><b>Renault Zoé</b><small>${Math.round(z.soc)} % · ${Math.round(z.soc/100*395)} km d'autonomie</small></div>
  <div class="ap-w"><b>${z.on?'7,4<i> kW</i>':'0<i> W</i>'}</b><small>${z.on?'pleine dans '+(left>=60?Math.floor(left/60)+' h '+String(left%60).padStart(2,'0'):left+' min'):z.soc>=99?'batterie pleine':'branchée, en attente'}</small></div>
  <div class="ap-bar zb"><i style="width:${Math.round(z.soc)}%"></i></div><div class="ap-f"><span>Aujourd'hui : <b>${f1(z.kwh)} kWh</b> · ${f1(z.kwh*SET.prix).replace('.',',')} €</span><div class="mz-seg"><button type="button" data-zm="auto" class="${z.mode==='auto'?'on':''}">Auto</button><button type="button" data-zm="force" class="${z.mode==='force'?'on':''}">Charger</button><button type="button" data-zm="off" class="${z.mode==='off'?'on':''}">Off</button></div></div></div>`);
 out.push(`<div class="ap-c ap-dream"><div class="dr-txt"><small>Un jour…</small><b>La voiture de rêve</b><span>Petite sportive 3 portes, rouge, 2.0 16V atmo</span></div>${DREAM_SVG}</div>`);
 g.innerHTML=out.join('');$('#ap-sum').textContent=tot>5?'en ce moment : '+kW(tot/1000):'tout est à l\'arrêt'}
$('#ap-grid')?.addEventListener('click',e=>{const a=e.target.closest('[data-apa]'),m=e.target.closest('[data-apm]');
 const zm=e.target.closest('[data-zm]');if(zm){AP.zoe.mode=zm.dataset.zm;if(zm.dataset.zm==='force'&&AP.zoe.soc<99)AP.zoe.on=true;if(zm.dataset.zm==='off')AP.zoe.on=false;logIt('Zoé : '+{auto:'charge auto (soleil + heures creuses)',force:'charge lancée',off:'charge coupée'}[zm.dataset.zm]);saveAP();tickEnergy();renderAp();return}
 if(a){const k=a.dataset.apa;AP[k].t0=AP[k].t0?0:Date.now();logIt(AP_DEF[k].n+(AP[k].t0?' lancé ('+AP_DEF[k].prog+')':' arrêté'));saveAP();tickEnergy();renderAp()}
 if(m){AP.eau.mode=m.dataset.apm;if(m.dataset.apm==='force')AP.eau.on=AP.eau.temp<60;if(m.dataset.apm==='off')AP.eau.on=false;logIt('Chauffe-eau : '+{auto:'mode auto',force:'marche forcée',off:'coupé'}[m.dataset.apm]);saveAP();tickEnergy();renderAp()}});

/* =====================================================================
   ACCUEIL : carte Énergie (flux, batterie, appareils)
   ===================================================================== */
function renderEnCard(){const B=$('#h-en');if(!B||!E)return;const e=E,p=Math.round(e.socp),col=p>50?'#30d158':p>20?'#ffb020':'#ff3b5c',L=2*Math.PI*30;
 const ln=(x1,y1,x2,y2,on,rev,c,pw)=>`<path d="M${x1} ${y1}L${x2} ${y2}" class="fl-p"/>${on?`<path d="M${x1} ${y1}L${x2} ${y2}" class="fl-a ${c}${rev?' rev':''}" style="--sp:${(2.2-clamp(pw/3,0,1.4)).toFixed(2)}s;stroke-width:${(2+clamp(pw,0,3)).toFixed(1)}"/>`:''}`;
 const nd=(x,y,c,ic,v,l)=>`<g transform="translate(${x} ${y})"><circle r="22" class="fl-c"/><circle r="22" fill="none" stroke="${c}" stroke-width="2"/><text y="-3" text-anchor="middle" font-size="15">${ic}</text><text y="12" class="hen-v">${v}</text><text y="36" class="hen-l">${l}</text></g>`;
 const ap=[];if(typeof AP!=='undefined'&&AP){for(const k of ['linge','vaisselle']){const s=apState(k);ap.push([k==='linge'?'🧺':'🍽️',AP_DEF[k].n,s?kW(s.w/1000):'arrêt',!!s])}ap.push(['🚿','Chauffe-eau',AP.eau.on?kW(2.4):Math.round(AP.eau.temp)+' °C',AP.eau.on]);ap.push(['🚗','Zoé',AP.zoe.on?'⚡ '+Math.round(AP.zoe.soc)+' %':Math.round(AP.zoe.soc)+' %',AP.zoe.on])}
 B.innerHTML=`<svg class="hen-svg" viewBox="0 8 240 150" role="img" aria-label="Flux d'énergie">
  ${ln(40,32,120,75,e.pv>.03,false,'sun',e.pv)}${ln(120,75,200,32,true,false,'home',e.load)}${ln(40,118,120,75,Math.abs(e.bat)>.03,e.bat>0,'bat',Math.abs(e.bat))}${ln(200,118,120,75,Math.abs(e.grid)>.03,e.grid<0,'grid',Math.abs(e.grid))}
  <circle cx="120" cy="75" r="6" class="fl-hub"/>
  ${nd(40,32,'#ffd23f','☀️',kW(e.pv),'Solaire')}${nd(200,32,'#5ef0ff','🏠',kW(e.load),'Maison')}
  <g transform="translate(40 118)"><circle r="22" class="fl-c"/><circle r="22" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="4"/><circle r="22" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(2*Math.PI*22*p/100).toFixed(1)} 200" transform="rotate(-90)"/><text y="5" class="hen-b">${p}%</text><text y="36" class="hen-l">${e.bat>0.03?'Charge':e.bat<-0.03?'Décharge':'Batterie'}</text></g>
  ${nd(200,118,'#bf9bff','🔌',kW(e.grid),e.grid<-0.03?'Revente':'Réseau')}</svg>
  <div class="hen-ap">${ap.map(([i,n,v,on])=>`<div class="${on?'on':''}"><span>${i}</span><small>${n}</small><b>${v}</b></div>`).join('')}</div>
  <div class="hen-day"><span>☀️ Produit <b>${f1(e.prod)} kWh</b></span><span>🏠 Consommé <b>${f1(e.cons)} kWh</b></span></div>`}
/* =====================================================================
   NOYAU de l'accueil (réacteur)
   ===================================================================== */
function renderCore(){renderEnCard();const el=$('#jv-core-in');if(!el||!E)return;const n=lightsOn(),p=Math.round(E.socp),a=insideAvg();
 const msg=H.alarm?'Alarme activée · maison sous surveillance':E.pv>0.05?'Le soleil produit '+kW(E.pv)+' en ce moment':'Tous les systèmes sont opérationnels';
 if(!el.firstChild){el.innerHTML=`<div class="core"><div class="hc-stage"><canvas id="hc" aria-hidden="true"></canvas><button type="button" class="hc-hit" data-jx aria-label="Donner un ordre à Jarvis"></button>
   <a class="hc-r a" href="#energie"><small>Solaire</small><b id="co-pv"></b></a><a class="hc-r b" href="#energie"><small>Batterie</small><b id="co-bat"></b></a><a class="hc-r c" href="#maison"><small>Lumières</small><b id="co-li"></b></a><a class="hc-r d" href="#maison"><small>Intérieur</small><b id="co-t"></b></a></div>
   <div class="hc-n"><b>JARVIS</b><div class="co-msg" id="co-msg"></div></div><button type="button" class="co-ask" data-jx><span>Donne un ordre à Jarvis…</span><i aria-hidden="true">➤</i></button></div>`}
 $('#co-msg').textContent=msg;$('#co-pv').textContent=kW(E.pv);$('#co-bat').textContent=p+' %';$('#co-li').textContent=n+' / '+allDev().filter(d=>d.k==='light').length;$('#co-t').textContent=f1(a)+'°';
 el.querySelector('.core').classList.toggle('alarm',!!H.alarm)}

/* =====================================================================
   LABO : écrire du code et le voir tourner tout de suite
   ===================================================================== */
const TPL={
 vide:{n:'Page vide',html:'<h1>Salut !</h1>\n<p>Écris ton code ici.</p>',css:'body{font-family:system-ui;background:#0b1020;color:#e8f0ff;padding:24px}',js:"console.log('Prêt.');"},
 horloge:{n:'Horloge néon',html:'<div id="h">00:00:00</div>',css:'body{margin:0;height:100vh;display:grid;place-items:center;background:#05060f}\n#h{font:200 18vw/1 system-ui;color:#5ef0ff;text-shadow:0 0 12px #5ef0ff,0 0 40px #2b8cff;letter-spacing:-.03em}',js:"const h=document.getElementById('h');\nsetInterval(()=>{h.textContent=new Date().toLocaleTimeString('fr-FR')},250);"},
 particules:{n:'Particules',html:'<canvas id="c"></canvas>',css:'html,body{margin:0;height:100%;background:#03040a;overflow:hidden}canvas{display:block}',js:"const c=document.getElementById('c'),x=c.getContext('2d');\nlet W,H;const P=[];\nfunction size(){W=c.width=innerWidth;H=c.height=innerHeight}size();onresize=size;\nfor(let i=0;i<140;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.7,vy:(Math.random()-.5)*.7});\nlet m={x:-999,y:-999};onpointermove=e=>{m={x:e.clientX,y:e.clientY}};\n(function loop(){x.fillStyle='rgba(3,4,10,.25)';x.fillRect(0,0,W,H);\n for(const p of P){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;\n  const d=Math.hypot(p.x-m.x,p.y-m.y);if(d<120){p.x+=(p.x-m.x)/d*2;p.y+=(p.y-m.y)/d*2}\n  x.fillStyle='#5ef0ff';x.fillRect(p.x,p.y,2,2)}\n for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<90){x.strokeStyle='rgba(94,240,255,'+(1-d/90)*.5+')';x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}}\n requestAnimationFrame(loop)})();"},
 calc:{n:'Calculatrice',html:'<div class="calc"><div id="ecran">0</div><div class="t"></div></div>',css:'body{margin:0;height:100vh;display:grid;place-items:center;background:#0b1020;font-family:system-ui}\n.calc{width:280px;padding:18px;border-radius:24px;background:#151b33;box-shadow:0 20px 50px #0008}\n#ecran{color:#fff;font-size:42px;text-align:right;padding:10px 6px 18px;overflow:hidden}\n.t{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}\nbutton{height:56px;border:0;border-radius:16px;font-size:22px;background:#232b4d;color:#fff}\nbutton.o{background:#ff9f0a}',js:"const T='C ( ) / 7 8 9 * 4 5 6 - 1 2 3 + 0 . ⌫ ='.split(' '),e=document.getElementById('ecran');let s='';\nfor(const k of T){const b=document.createElement('button');b.textContent=k;if('/*-+='.includes(k))b.className='o';\n b.onclick=()=>{if(k==='C')s='';else if(k==='⌫')s=s.slice(0,-1);else if(k==='='){try{s=String(Function('return ('+s+')')())}catch(x){s='Erreur'}}else s+=k;e.textContent=s||'0'};\n document.querySelector('.t').appendChild(b)}"},
 api:{n:'Données en direct (API)',html:'<h2>Bitcoin en direct</h2><div id="p">Chargement…</div>',css:'body{font-family:system-ui;background:#0b1020;color:#fff;padding:24px}#p{font-size:48px;color:#ffb020}',js:"async function maj(){\n  const r=await fetch('https://api.coinbase.com/v2/prices/BTC-EUR/spot');\n  const j=await r.json();\n  document.getElementById('p').textContent=Number(j.data.amount).toLocaleString('fr-FR')+' €';\n}\nmaj();setInterval(maj,10000);"}
};
let LB=store.get('jv-labo',null);
if(!LB||!Array.isArray(LB.p)||!LB.p.length){LB={cur:0,p:['horloge','particules','calc'].map((k,i)=>({id:'p'+Date.now()+i,n:TPL[k].n,html:TPL[k].html,css:TPL[k].css,js:TPL[k].js}))}}
let lbTab='html',lbAuto=store.get('jv-lb-auto',true);
const proj=()=>LB.p[clamp(LB.cur,0,LB.p.length-1)];
const saveLB=()=>store.set('jv-labo',LB);
function renderLbBar(){$('#lb-bar').innerHTML=`<select id="lb-proj" aria-label="Projet">${LB.p.map((p,i)=>`<option value="${i}"${i===LB.cur?' selected':''}>${esc(p.n)}</option>`).join('')}</select>
 <button class="chip" type="button" data-lb="new">+ Nouveau</button><select id="lb-tpl" aria-label="Modèle"><option value="">Partir d'un modèle…</option>${Object.entries(TPL).map(([k,t])=>`<option value="${k}">${esc(t.n)}</option>`).join('')}</select>
 <button class="chip" type="button" data-lb="ren">Renommer</button><button class="chip" type="button" data-lb="dl">Télécharger</button><button class="chip" type="button" data-lb="del">Supprimer</button>
 <span class="lb-sp"></span><label class="lb-auto"><input type="checkbox" id="lb-autoc"${lbAuto?' checked':''}> Direct</label><button class="btn lb-run" type="button" data-lb="run">▶ Lancer</button>`}
function renderLbTabs(){$('#lb-tabs').innerHTML=['html','css','js'].map(k=>`<button type="button" class="${k===lbTab?'on':''}" data-tab="${k}">${k.toUpperCase()}</button>`).join('');const t=$('#lb-code');t.value=proj()[lbTab];t.dataset.lang=lbTab}
function lbDoc(p){const hook=`<script>(function(){function s(t,a){try{parent.postMessage({jvlab:1,t:t,m:[].map.call(a,function(x){try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}}['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){s(k,arguments);o.apply(console,arguments)}});window.onerror=function(m,u,l){s('error',[m+' (ligne '+l+')'])}})();<\/script>`;
 return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${p.css}</style>${hook}</head><body>${p.html}<script>${p.js.replace(/<\/script/gi,'<\\/script')}<\/script></body></html>`}
function lbRun(){$('#lb-con').innerHTML='';$('#lb-frame').srcdoc=lbDoc(proj())}
addEventListener('message',e=>{if(!e.data||!e.data.jvlab||e.source!==$('#lb-frame').contentWindow)return;const c=$('#lb-con'),d=document.createElement('div');d.className='c-'+e.data.t;d.textContent=e.data.m;c.appendChild(d);while(c.children.length>80)c.firstChild.remove();c.scrollTop=c.scrollHeight});
let lbT;
$('#lb-code').addEventListener('input',e=>{proj()[lbTab]=e.target.value;clearTimeout(lbT);lbT=setTimeout(()=>{saveLB();if(lbAuto)lbRun()},600)});
$('#lb-code').addEventListener('keydown',e=>{const t=e.target;
 if(e.key==='Tab'){e.preventDefault();const s=t.selectionStart;t.setRangeText('  ',s,t.selectionEnd,'end');t.dispatchEvent(new Event('input'))}
 else if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey){const s=t.selectionStart,line=t.value.slice(t.value.lastIndexOf('\n',s-1)+1,s),ind=(line.match(/^\s*/)||[''])[0]+(/[{([>]\s*$/.test(line)?'  ':'');if(ind){e.preventDefault();t.setRangeText('\n'+ind,s,t.selectionEnd,'end');t.dispatchEvent(new Event('input'))}}
 else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveLB();lbRun()}});
$('#lb-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;lbTab=b.dataset.tab;renderLbTabs()});
$('#lb-bar').addEventListener('change',e=>{if(e.target.id==='lb-proj'){LB.cur=+e.target.value;saveLB();renderLbTabs();lbRun()}
 else if(e.target.id==='lb-tpl'&&e.target.value){const t=TPL[e.target.value];LB.p.push({id:'p'+Date.now(),n:t.n,html:t.html,css:t.css,js:t.js});LB.cur=LB.p.length-1;saveLB();renderLbBar();renderLbTabs();lbRun()}
 else if(e.target.id==='lb-autoc'){lbAuto=e.target.checked;store.set('jv-lb-auto',lbAuto);if(lbAuto)lbRun()}});
$('#lb-bar').addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(!b)return;const k=b.dataset.lb,p=proj();
 if(k==='run'){saveLB();lbRun()}
 else if(k==='new'){const n=prompt('Nom du nouveau projet ?','Mon projet');if(!n)return;const t=TPL.vide;LB.p.push({id:'p'+Date.now(),n:n.slice(0,40),html:t.html,css:t.css,js:t.js});LB.cur=LB.p.length-1;saveLB();renderLbBar();renderLbTabs();lbRun()}
 else if(k==='ren'){const n=prompt('Nouveau nom ?',p.n);if(!n)return;p.n=n.slice(0,40);saveLB();renderLbBar()}
 else if(k==='del'){if(!confirm('Supprimer « '+p.n+' » ? Ce code sera perdu.'))return;LB.p.splice(LB.cur,1);if(!LB.p.length){const t=TPL.vide;LB.p.push({id:'p'+Date.now(),n:t.n,html:t.html,css:t.css,js:t.js})}LB.cur=0;saveLB();renderLbBar();renderLbTabs();lbRun()}
 else if(k==='dl'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lbDoc({...p,html:p.html,css:p.css,js:p.js}).replace(/<script>\(function\(\)\{function s[\s\S]*?<\/script>/,'')],{type:'text/html'}));a.download=(p.n.normalize('NFD').replace(/[^\w -]/g,'').trim().replace(/\s+/g,'-')||'projet')+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}});
$('#lb-full').addEventListener('click',async()=>{const f=$('#lb-frame');try{await f.requestFullscreen()}catch(e){$('#lb-main').classList.toggle('big')}});

/* =====================================================================
   RADAR : veille techno (Hacker News, en direct)
   ===================================================================== */
const CATS=[['une','À la une',null],['ia','IA','AI LLM OpenAI Anthropic Gemini model'],['robot','Robots','robot robotics humanoid drone'],['energie','Énergie','battery solar fusion nuclear grid energy'],['auto','Auto','EV electric car Tesla autonomous vehicle'],['puces','Puces','chip semiconductor Nvidia GPU TSMC quantum'],['espace','Espace','SpaceX NASA rocket space satellite moon mars']];
let rdCat=store.get('jv-rd','une'),rdQ='',rdData=[],rdT=0;
function rdUrl(){const since=Math.floor(Date.now()/1000)-7*86400;
 if(rdQ)return `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(rdQ)}&tags=story&numericFilters=created_at_i>${since-23*86400}&hitsPerPage=40`;
 const c=CATS.find(c=>c[0]===rdCat)||CATS[0];
 if(!c[2])return 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40';
 return `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(c[2])}&optionalWords=${encodeURIComponent(c[2])}&tags=story&numericFilters=created_at_i>${since},points>30&hitsPerPage=60`}
async function loadRadar(force){if(!force&&rdData.length&&Date.now()-rdT<10*60e3){renderRadar();return}
 $('#rr-list').innerHTML='<li class="rr-load">Balayage en cours…</li>';
 try{const r=await fetch(rdUrl());const j=await r.json();rdData=(j.hits||[]).filter(h=>h.title).sort((a,b)=>(b.points||0)-(a.points||0)).slice(0,30);rdT=Date.now();renderRadar()}
 catch(e){$('#rr-list').innerHTML='<li class="rr-load">Pas de connexion au radar pour le moment.</li>'}}
function ago(t){const m=(Date.now()/1000-t)/60;return m<60?'il y a '+Math.max(1,Math.round(m))+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'}
function renderCats(){$('#rr-cats').innerHTML=CATS.map(([k,n])=>`<button type="button" data-cat="${k}" class="${k===rdCat&&!rdQ?'on':''}">${n}</button>`).join('')}
function renderRadar(){const max=Math.max(1,...rdData.map(h=>h.points||0));
 $('#rr-list').innerHTML=rdData.length?rdData.map((h,i)=>{let dom='';try{dom=h.url?new URL(h.url).hostname.replace(/^www\./,''):'news.ycombinator.com'}catch(e){}
  const hot=(h.points||0)/max;
  return `<li class="rr-it" style="--hot:${hot.toFixed(2)}"><span class="rr-rank">${String(i+1).padStart(2,'0')}</span><div class="rr-b"><a href="${esc(h.url||'https://news.ycombinator.com/item?id='+h.objectID)}" target="_blank" rel="noopener noreferrer">${esc(h.title)}</a><small>${esc(dom)} · ${ago(h.created_at_i)} · <a href="https://news.ycombinator.com/item?id=${h.objectID}" target="_blank" rel="noopener noreferrer">${f0(h.num_comments||0)} commentaires</a></small></div><span class="rr-pts"><b>${f0(h.points||0)}</b><i style="width:${Math.round(hot*100)}%"></i></span></li>`}).join(''):'<li class="rr-load">Rien trouvé.</li>';
 $('#rr-maj').textContent=rdT?'mis à jour à '+hhmm(new Date(rdT)):'';renderScope()}
function renderScope(){const B=rdData.slice(0,14).map((h,i)=>{const a=(i*137.5)*Math.PI/180,r=30+((h.points||0)%55)+i*2.2;return `<circle cx="${(110+Math.cos(a)*Math.min(r,96)).toFixed(1)}" cy="${(110+Math.sin(a)*Math.min(r,96)).toFixed(1)}" r="${(2.5+Math.min(4,(h.points||0)/250)).toFixed(1)}" class="sc-b" style="animation-delay:${(-(a/(2*Math.PI))*4).toFixed(2)}s"><title>${esc(h.title)}</title></circle>`}).join('');
 $('#rr-scope').innerHTML=`<svg viewBox="0 0 220 220" class="sc-svg" aria-hidden="true"><defs><linearGradient id="sc-sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1fe0a0" stop-opacity="0"/><stop offset="1" stop-color="#1fe0a0" stop-opacity=".55"/></linearGradient></defs>
  ${[100,72,44,16].map(r=>`<circle cx="110" cy="110" r="${r}" class="sc-ring"/>`).join('')}<path d="M10 110h200M110 10v200" class="sc-ring"/>
  <g class="sc-sweep"><path d="M110 110 L210 110 A100 100 0 0 0 180.7 39.3 Z" fill="url(#sc-sw)"/><line x1="110" y1="110" x2="210" y2="110" class="sc-line"/></g>${B}<circle cx="110" cy="110" r="4" fill="#1fe0a0"/></svg>
  <div class="sc-cap"><b>${rdData.length}</b> signaux détectés</div>`}
$('#rr-cats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;rdCat=b.dataset.cat;rdQ='';$('#rr-q').value='';store.set('jv-rd',rdCat);renderCats();loadRadar(true)});
let rdQT;$('#rr-q').addEventListener('input',e=>{clearTimeout(rdQT);rdQT=setTimeout(()=>{rdQ=e.target.value.trim();renderCats();loadRadar(true)},700)});


/* =====================================================================
   AMBIANCE : fond d'écran animé de toute l'appli selon la météo du jour
   ===================================================================== */
const AMB_C=document.createElement('canvas');AMB_C.className='amb';AMB_C.setAttribute('aria-hidden','true');
document.querySelector('.aurora')?.after(AMB_C);
const ac=AMB_C.getContext('2d');let AK='',APT=[],AW=0,AH=0,ARaf=0,AFlash=0,AStar=null,AFromApp=false;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function ambFromCode(c,day){AFromApp=true;let k='cloud';if(c<=1)k='sun';else if(c<=3)k='cloud';else if(c<=48)k='fog';else if(c<=67||(c>=80&&c<=82))k='rain';else if(c<=77||c===85||c===86)k='snow';else if(c>=95)k='storm';
 if(!day&&(k==='sun'))k='night';if(!day&&k==='cloud')k='nightcloud';setAmb(k)}
function setAmb(k){if(!k||k===AK)return;AK=k;const R=document.documentElement;R.className=R.className.replace(/\bamb-\S+/g,'').trim();R.classList.add('amb-'+k);ambSize();ambSeed();if(!ARaf&&!RM)ARaf=requestAnimationFrame(ambDraw);if(RM)ambDraw(0)}
function ambSize(){const d=Math.min(1.5,devicePixelRatio||1);AW=innerWidth;AH=innerHeight;AMB_C.width=AW*d;AMB_C.height=AH*d;ac.setTransform(d,0,0,d,0,0)}
function ambSeed(){const n={sun:26,cloud:9,nightcloud:9,rain:150,storm:220,snow:130,fog:7,night:160}[AK]||20;
 APT=Array.from({length:n},(_,i)=>({x:Math.random()*AW,y:Math.random()*AH,v:.4+Math.random(),s:Math.random(),p:Math.random()*6.283,i}))}
addEventListener('resize',()=>{ambSize();ambSeed()});
function cloudBlob(x,y,r,a){const g=ac.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(225,232,245,${a})`);g.addColorStop(1,'rgba(225,232,245,0)');ac.fillStyle=g;ac.beginPath();ac.arc(x,y,r,0,7);ac.fill()}
function ambDraw(t){ARaf=0;if(document.hidden){return}ac.clearRect(0,0,AW,AH);const k=AK,W=AW,H=AH;
 if(k==='sun'){ // soleil + rayons qui tournent + poussières dorées
  const sx=W*.86,sy=H*.1,R=Math.max(W,H);ac.save();ac.translate(sx,sy);ac.rotate(t/60000);
  for(let i=0;i<14;i++){ac.rotate(Math.PI*2/14);const g=ac.createLinearGradient(0,0,R*.9,0);g.addColorStop(0,'rgba(255,214,120,.16)');g.addColorStop(1,'rgba(255,214,120,0)');ac.fillStyle=g;ac.beginPath();ac.moveTo(0,0);ac.lineTo(R*.9,-R*.05);ac.lineTo(R*.9,R*.05);ac.fill()}ac.restore();
  const g=ac.createRadialGradient(sx,sy,0,sx,sy,R*.35);g.addColorStop(0,'rgba(255,240,190,.55)');g.addColorStop(.25,'rgba(255,190,90,.18)');g.addColorStop(1,'rgba(255,170,60,0)');ac.fillStyle=g;ac.fillRect(0,0,W,H);
  for(const p of APT){p.y-=.18*p.v;p.x+=Math.sin(t/3000+p.p)*.25;if(p.y<-10){p.y=H+10;p.x=Math.random()*W}const a=.25+.35*Math.abs(Math.sin(t/1500+p.p));ac.fillStyle=`rgba(255,226,150,${a})`;ac.beginPath();ac.arc(p.x,p.y,.8+p.s*1.8,0,7);ac.fill()}}
 else if(k==='cloud'||k==='nightcloud'||k==='fog'){ // nuages ou brume qui dérivent
  const fog=k==='fog';for(const p of APT){p.x+=(.08+p.v*.12)*(fog?1.6:1);if(p.x-400>W)p.x=-400;const y=fog?H*(.25+p.i/APT.length*.8):H*(.05+(p.i%5)*.11),r=fog?W*.45:180+p.s*260;
   if(fog){const g=ac.createLinearGradient(0,y-80,0,y+80);g.addColorStop(0,'rgba(210,220,235,0)');g.addColorStop(.5,`rgba(210,220,235,${.06+p.s*.06})`);g.addColorStop(1,'rgba(210,220,235,0)');ac.fillStyle=g;ac.fillRect(0,y-80,W,160)}
   else{const a=k==='nightcloud'?.05:.09;cloudBlob(p.x,y,r,a);cloudBlob(p.x+r*.6,y+20,r*.7,a);cloudBlob(p.x-r*.5,y+30,r*.6,a)}}
  if(k==='nightcloud')ambStars(t,.35)}
 else if(k==='rain'||k==='storm'){ // pluie en biais + gouttes sur la vitre + éclairs
  const st=k==='storm';ac.lineCap='round';
  for(const p of APT){const sp=st?16:11;p.y+=sp+p.v*sp;p.x-=st?4:2;if(p.y>H){p.y=-30;p.x=Math.random()*W*1.15}const l=14+p.v*14;ac.strokeStyle=`rgba(170,205,255,${.12+p.s*.28})`;ac.lineWidth=.8+p.s*1.2;ac.beginPath();ac.moveTo(p.x,p.y);ac.lineTo(p.x-(st?4:2),p.y+l);ac.stroke()}
  for(let i=0;i<24;i++){const x=(i*137.7%1)*W||((i*373)%W),y=((i*211)%H),r=2+(i%4);ac.fillStyle='rgba(200,225,255,.07)';ac.beginPath();ac.arc((i*397)%W,y,r,0,7);ac.fill()}
  if(st){if(AFlash<=0&&Math.random()<.004)AFlash=1;if(AFlash>0){ac.fillStyle=`rgba(210,220,255,${AFlash*.35})`;ac.fillRect(0,0,W,H);AFlash-=.06}}}
 else if(k==='snow'){ // flocons en 3 plans
  for(const p of APT){const z=.4+p.s;p.y+=.35+z*1.1;p.x+=Math.sin(t/1800+p.p)*.6*z;if(p.y>H+6){p.y=-6;p.x=Math.random()*W}ac.fillStyle=`rgba(255,255,255,${.35+p.s*.55})`;ac.beginPath();ac.arc(p.x,p.y,.8+z*2.4,0,7);ac.fill()}
  const g=ac.createLinearGradient(0,H*.75,0,H);g.addColorStop(0,'rgba(220,240,255,0)');g.addColorStop(1,'rgba(220,240,255,.08)');ac.fillStyle=g;ac.fillRect(0,0,W,H)}
 else if(k==='night'){ambStars(t,1);const mx=W*(W>900?.445:.8),my=H*(W>900?.08:.05),g=ac.createRadialGradient(mx,my,0,mx,my,H*.35);g.addColorStop(0,'rgba(200,215,255,.22)');g.addColorStop(1,'rgba(200,215,255,0)');ac.fillStyle=g;ac.fillRect(0,0,W,H);
  ac.fillStyle='rgba(240,244,255,.9)';ac.beginPath();ac.arc(mx,my,16,0,7);ac.fill();ac.fillStyle='rgba(7,8,22,.92)';ac.beginPath();ac.arc(mx+7,my-5,14,0,7);ac.fill()}
 if(!RM)ARaf=requestAnimationFrame(ambDraw)}
function ambStars(t,a){for(const p of APT){const tw=.3+.7*Math.abs(Math.sin(t/1400*p.v+p.p));ac.fillStyle=`rgba(255,255,255,${tw*.75*a})`;ac.beginPath();ac.arc(p.x,p.y*.8,.5+p.s*1.3,0,7);ac.fill()}
 if(a===1){if(!AStar&&Math.random()<.0025)AStar={x:Math.random()*AW*.7,y:Math.random()*AH*.3,l:0};if(AStar){AStar.l+=.025;const x=AStar.x+AStar.l*300,y=AStar.y+AStar.l*130,g=ac.createLinearGradient(x-90,y-39,x,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(255,255,255,${.9*(1-AStar.l)})`);ac.strokeStyle=g;ac.lineWidth=1.6;ac.beginPath();ac.moveTo(x-90,y-39);ac.lineTo(x,y);ac.stroke();if(AStar.l>=1)AStar=null}}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!ARaf&&AK&&!RM)ARaf=requestAnimationFrame(ambDraw)});
/* la météo de l'accueil (déjà calculée par l'appli) a la priorité */
{const wc=document.getElementById('wxcard');const rd=()=>{const s=wc?.dataset.sky;if(s&&!AFromApp){const h=new Date().getHours();setAmb(s==='cloud'&&(h<7||h>=18)?'nightcloud':s)}};
 if(wc){new MutationObserver(rd).observe(wc,{attributes:true,attributeFilter:['data-sky']});rd()}}
if(!AK)setAmb(new Date().getHours()>=18||new Date().getHours()<7?'night':'cloud');

/* =====================================================================
   ACCUEIL : cartes Radio et Télé (pilotent les vraies pages)
   ===================================================================== */
{const HR=$('#h-radio'),HT=$('#h-tv');
 if(HR){HR.innerHTML=`<div class="hr-top"><div class="hr-f"><b id="hr-f">--.-</b><small>MHz</small></div><div class="hr-n"><b id="hr-n">Éteinte</b><small id="hr-s"></small></div></div>
  <canvas class="hr-vu" id="hr-vu" aria-hidden="true"></canvas>
  <div class="hr-ctl"><button type="button" class="hr-b" data-hr="down" aria-label="Station précédente">⏮</button><button type="button" class="hr-b hr-pw" data-hr="power" aria-label="Allumer ou éteindre"><svg viewBox="0 0 24 24"><path d="M12 3v8M6.3 6.8a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><button type="button" class="hr-b" data-hr="up" aria-label="Station suivante">⏭</button></div>
  <div class="hr-pre" id="hr-pre"></div>`;
  HR.closest('.jv-radio').addEventListener('click',e=>{const b=e.target.closest('[data-hr],[data-hp]');if(!b){location.hash='#radio';return}
   if(b.dataset.hr)$({power:'#rd-power',up:'#rd-up',down:'#rd-down'}[b.dataset.hr])?.click();
   else document.querySelectorAll('#rd-presets .rd-pre')[+b.dataset.hp]?.click();setTimeout(hrSync,60)});
  let lastPre='';
  function hrSync(){const on=$('#rd-box')?.classList.contains('on');HR.classList.toggle('on',!!on);
   $('#hr-f').textContent=$('#rd-f')?.textContent||'--.-';$('#hr-n').textContent=$('#rd-name')?.textContent||'';$('#hr-s').textContent=$('#rd-state')?.textContent||'';
   const P=[...document.querySelectorAll('#rd-presets .rd-pre')].slice(0,6),k=P.map(b=>b.className+b.textContent).join('|');
   if(k!==lastPre){lastPre=k;$('#hr-pre').innerHTML=P.map((b,i)=>`<button type="button" data-hp="${i}" class="${b.classList.contains('on')?'on':''}">${esc(b.querySelector('b')?.textContent||'')}</button>`).join('')}}
  setInterval(()=>{if(!document.hidden&&curPg()==='home')hrSync()},500);hrSync();
  const mv=$('#hr-vu'),mc=mv.getContext('2d');
  (function vu(){requestAnimationFrame(vu);if(curPg()!=='home')return;const src=$('#rd-vu');const W=mv.clientWidth,H=mv.clientHeight;if(!W)return;const d=Math.min(2,devicePixelRatio||1);
   if(mv.width!==Math.round(W*d)){mv.width=Math.round(W*d);mv.height=Math.round(H*d)}mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,mv.width,mv.height);
   if(src&&src.width&&HR.classList.contains('on')){const sw=src.width*(1-Math.min(150,src.clientWidth*.24)/src.clientWidth)-20*d;try{mc.drawImage(src,0,0,sw,src.height-12*d,0,0,mv.width,mv.height)}catch(e){}}
   else{mc.fillStyle='rgba(48,220,90,.08)';const n=28,g=3*d,bw=(mv.width-g*(n-1))/n;for(let i=0;i<n;i++)for(let j=0;j<8;j++)mc.fillRect(i*(bw+g),mv.height-(j+1)*mv.height/8+1,bw,mv.height/8-2)}})()}
 if(HT){const fill=()=>{const B=[...document.querySelectorAll('#tv-grid .tv-ch')].slice(0,12);if(!B.length)return setTimeout(fill,500);
   HT.innerHTML=`<div class="ht-grid">${B.map(b=>`<button type="button" data-ht="${b.dataset.tv}" style="${b.getAttribute('style')||''}"><span>${b.dataset.tv}</span><b>${esc(b.querySelector('b')?.textContent||'')}</b></button>`).join('')}</div>`};
  fill();HT.addEventListener('click',e=>{const b=e.target.closest('[data-ht]');if(!b)return;location.hash='#tv';setTimeout(()=>document.querySelector(`#tv-grid .tv-ch[data-tv="${b.dataset.ht}"]`)?.click(),700)})}}

/* =====================================================================
   ACCUEIL : Bourse & crypto (widget TradingView, cours en direct)
   ===================================================================== */
{const B=$('#h-mk');if(B){const cfg={colorTheme:'dark',dateRange:'1D',showChart:false,locale:'fr',isTransparent:true,showSymbolLogo:true,showFloatingTooltip:false,width:'100%',height:'100%',
  tabs:[{title:'Bourse',symbols:[{s:'INDEX:CAC40',d:'CAC 40'},{s:'INDEX:DEU40',d:'DAX'},{s:'FOREXCOM:SPXUSD',d:'S&P 500'},{s:'FOREXCOM:NSXUSD',d:'Nasdaq 100'},{s:'OANDA:XAUUSD',d:'Or (once)'},{s:'FX:EURUSD',d:'Euro / Dollar'}]},
   {title:'Crypto',symbols:[{s:'COINBASE:BTCEUR',d:'Bitcoin'},{s:'COINBASE:ETHEUR',d:'Ethereum'},{s:'COINBASE:SOLEUR',d:'Solana'},{s:'COINBASE:XRPEUR',d:'XRP'},{s:'COINBASE:ADAEUR',d:'Cardano'},{s:'COINBASE:DOGEEUR',d:'Dogecoin'}]}]};
 B.innerHTML='<div class="tradingview-widget-container" style="height:100%"><div class="tradingview-widget-container__widget" style="height:100%"></div></div>';
 const sc=document.createElement('script');sc.src='https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js';sc.async=true;sc.textContent=JSON.stringify(cfg);
 sc.onerror=()=>{B.innerHTML='<p class="h2-none">Cours indisponibles pour le moment (connexion ?).</p>'};B.firstChild.appendChild(sc)}}

/* =====================================================================
   PAGE BOURSE (tout reste dans l'appli)
   ===================================================================== */
{const MK={bourse:[['INDEX:CAC40','CAC 40'],['INDEX:DEU40','DAX'],['FOREXCOM:SPXUSD','S&P 500'],['FOREXCOM:NSXUSD','Nasdaq 100'],['OANDA:XAUUSD','Or'],['FX:EURUSD','Euro / Dollar']],
  crypto:[['COINBASE:BTCEUR','Bitcoin'],['COINBASE:ETHEUR','Ethereum'],['COINBASE:SOLEUR','Solana'],['COINBASE:XRPEUR','XRP'],['COINBASE:ADAEUR','Cardano'],['COINBASE:DOGEEUR','Dogecoin']]};
 let tab='bourse',sym=MK.bourse[0],intv='D',built=false;
 const tv=(el,name,cfg)=>{el.innerHTML='<div class="tradingview-widget-container" style="height:100%;width:100%"><div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div></div>';const sc=document.createElement('script');sc.src='https://s3.tradingview.com/external-embedding/embed-widget-'+name+'.js';sc.async=true;sc.textContent=JSON.stringify(cfg);sc.onerror=()=>{el.innerHTML='<p class="h2-none">Cours indisponibles (connexion ?).</p>'};el.firstChild.appendChild(sc)};
 function items(){$('#bx-items').innerHTML=MK[tab].map(([s,n],i)=>`<div class="bx-it${s===sym[0]?' on':''}"><div class="bx-q" id="bxq${i}"></div><button type="button" class="bx-hit" data-bs="${i}" aria-label="${esc(n)}"></button></div>`).join('');
  MK[tab].forEach(([s,n],i)=>tv($('#bxq'+i),'single-quote',{symbol:s,width:'100%',colorTheme:'dark',isTransparent:true,locale:'fr'}))}
 function chart(){$('#bx-name').textContent=sym[1];tv($('#bx-graph'),'advanced-chart',{symbol:sym[0],interval:intv,timezone:'Europe/Paris',theme:'dark',style:'3',locale:'fr',autosize:true,hide_side_toolbar:true,hide_top_toolbar:true,hide_legend:false,allow_symbol_change:false,save_image:false,calendar:false,backgroundColor:'rgba(0,0,0,0)',gridColor:'rgba(255,255,255,0.05)',support_host:'https://www.tradingview.com'})}
 $('#bx-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-bt]');if(!b||b.dataset.bt===tab)return;tab=b.dataset.bt;document.querySelectorAll('#bx-tabs button').forEach(x=>x.classList.toggle('on',x===b));sym=MK[tab][0];items();chart()});
 $('#bx-items').addEventListener('click',e=>{const b=e.target.closest('[data-bs]');if(!b)return;sym=MK[tab][+b.dataset.bs];document.querySelectorAll('.bx-it').forEach((x,i)=>x.classList.toggle('on',i===+b.dataset.bs));chart();if(innerWidth<900)$('#bx-graph').scrollIntoView({behavior:'smooth',block:'center'})});
 $('#bx-int').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;intv=b.dataset.i;document.querySelectorAll('#bx-int button').forEach(x=>x.classList.toggle('on',x===b));chart()});
 window.__bxOpen=()=>{if(!built){built=true;items();chart()}}}

/* =====================================================================
   ÉNERGIE : 4 panneaux plein sud, inclinés selon le soleil et la météo du jour
   ===================================================================== */
function sunPos(date){const d=Math.floor((date-new Date(date.getFullYear(),0,0))/864e5),r=Math.PI/180;
 const decl=23.44*Math.sin(2*Math.PI*(284+d)/365),B=2*Math.PI*(d-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
 const utc=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60,sol=utc+4*PLACE.lon+eot,H=(sol/4-180)*r,la=PLACE.lat*r,de=decl*r;
 const el=Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H));
 let az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(la)-Math.tan(de)*Math.cos(la))/r+180;return {el:el/r,az}}
let pvH=null,pvPlay=0;
function pvTilt(el,k){if(el<=0)return [0,'Nuit : panneaux à plat, en veille'];
 if(k==='storm')return [5,'Orage : position de sécurité, presque à plat'];
 if(k==='snow')return [62,'Neige : panneaux bien relevés pour que la neige glisse'];
 if(k==='rain'||k==='cloud'||k==='fog'||k==='nightcloud')return [18,'Ciel couvert : inclinaison faible pour capter la lumière du ciel'];
 const t=clamp(90-el,15,75);return [t,'Plein soleil : inclinaison face au soleil']}
function renderPv(){const box=$('#pv-scene');if(!box)return;const now=new Date(),h=pvH??(now.getHours()+now.getMinutes()/60);
 const dt=new Date(now);dt.setHours(Math.floor(h),Math.round((h%1)*60),0,0);const sp=sunPos(dt),k=AK||'cloud';
 const night=sp.el<=0,[tilt,why]=pvTilt(sp.el,night?'night':k),r=Math.PI/180;
 const W=720,Hh=320,hy=236;const sx=W/2+clamp((sp.az-180)/125,-1.1,1.1)*320,sy=hy-Math.max(-.2,sp.el)/68*190;
 /* trajectoire du soleil du jour */
 const arc=[];for(let m=0;m<=1440;m+=20){const d2=new Date(now);d2.setHours(0,m,0,0);const p=sunPos(d2);if(p.el>-2)arc.push(`${(W/2+clamp((p.az-180)/125,-1.1,1.1)*320).toFixed(1)},${(hy-p.el/68*190).toFixed(1)}`)}
 const day=!night,dark=k==='storm'||k==='rain'||k==='nightcloud',sky=night?['#050816','#101a3a']:k==='sun'?(sp.el<12?['#2a3a7a','#ff9a5a']:['#1f6fd6','#8fd3ff']):k==='snow'?['#6f8fb0','#c9dbec']:k==='fog'?['#6d7686','#aab3c0']:dark?['#2a3346','#55627a']:['#4a6d98','#9bb7d4'];
 const pv=pvAt(h),per=pv/4,cloudy=k!=='sun'&&day;
 const panels=[150,290,430,570].map((cx,i)=>{const cy=196,L=118,t=tilt*r;
  const depth=Math.sin(t)*54+6,face=Math.cos(t)*20+depth; // vue de face (côté sud) légèrement en plongée
  const yb=cy+face*.35,yt=cy-face*.65,w=L,sh=8;
  const gl=day?clamp(pv/Math.max(.5,SET.kwc*.8),0,1):0;
  const cells=[];for(let c=1;c<6;c++){const x=cx-w/2+w*c/6;cells.push(`M${x.toFixed(1)} ${yb.toFixed(1)}L${(x).toFixed(1)} ${yt.toFixed(1)}`)}
  for(let rr=1;rr<3;rr++){const y=yb+(yt-yb)*rr/3;cells.push(`M${cx-w/2} ${y.toFixed(1)}L${cx+w/2} ${y.toFixed(1)}`)}
  return `<g class="pv-p">
   <rect x="${cx-3}" y="${cy}" width="6" height="${hy+24-cy}" fill="#59606e"/><rect x="${cx-14}" y="${hy+20}" width="28" height="7" rx="2" fill="#3c414c"/>
   <path d="M${cx-w/2} ${yb+sh}L${cx+w/2} ${yb+sh}L${cx+w/2} ${yt+sh*.4}L${cx-w/2} ${yt+sh*.4}Z" fill="#1b1f2a"/>
   <path d="M${cx-w/2} ${yb}L${cx+w/2} ${yb}L${cx+w/2} ${yt}L${cx-w/2} ${yt}Z" fill="url(#pv-cell)" stroke="#c9d3e6" stroke-width="2"/>
   <path d="${cells.join('')}" stroke="rgba(190,210,255,.35)" stroke-width="1"/>
   <path d="M${cx-w/2} ${yb}L${cx+w/2} ${yb}L${cx+w/2} ${yt}L${cx-w/2} ${yt}Z" fill="url(#pv-glint)" opacity="${(.15+gl*.85).toFixed(2)}" class="pv-gl" style="animation-delay:${-i*.7}s"/>
   <text x="${cx}" y="${hy+48}" class="pv-kw">${day&&per>0.005?kW(per):'—'}</text></g>`}).join('');
 const clouds=(cloudy||k==='nightcloud')?[0,1,2,3].map(i=>`<g class="pv-cl" style="animation-duration:${38+i*9}s;animation-delay:${-i*11}s"><ellipse cx="${80+i*170}" cy="${50+(i%2)*34}" rx="70" ry="22" fill="rgba(235,240,250,${dark?.35:.6})"/><ellipse cx="${115+i*170}" cy="${40+(i%2)*34}" rx="46" ry="24" fill="rgba(235,240,250,${dark?.35:.6})"/></g>`).join(''):'';
 const rain=(k==='rain'||k==='storm')?`<g class="pv-rain">${Array.from({length:60},(_,i)=>`<line x1="${(i*37)%W}" y1="${(i*53)%hy}" x2="${(i*37)%W-6}" y2="${(i*53)%hy+16}"/>`).join('')}</g>`:'';
 const snow=k==='snow'?`<g class="pv-snow">${Array.from({length:50},(_,i)=>`<circle cx="${(i*47)%W}" cy="${(i*61)%hy}" r="${1.5+(i%3)}"/>`).join('')}</g>`:'';
 const stars=night?Array.from({length:40},(_,i)=>`<circle cx="${(i*97)%W}" cy="${(i*43)%(hy-40)}" r="${.6+(i%3)*.5}" fill="#fff" opacity="${.3+(i%4)*.15}"/>`).join(''):'';
 const beams=day&&k==='sun'?[150,290,430,570].map(cx=>`<path d="M${sx} ${sy}L${cx-50} 200L${cx+50} 200Z" fill="url(#pv-beam)"/>`).join(''):'';
 box.innerHTML=`<svg viewBox="0 0 ${W} ${Hh}" class="pv-svg" role="img" aria-label="Quatre panneaux solaires orientés plein sud"><defs>
  <linearGradient id="pv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
  <linearGradient id="pv-cell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3f8f"/><stop offset="1" stop-color="#0a1a44"/></linearGradient>
  <linearGradient id="pv-glint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#bfe6ff" stop-opacity=".0"/><stop offset=".5" stop-color="#e8f6ff" stop-opacity=".75"/><stop offset=".55" stop-color="#bfe6ff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="pv-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0" stop-opacity=".22"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient>
  <radialGradient id="pv-sun"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9f0a" stop-opacity="0"/></radialGradient>
  <linearGradient id="pv-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night?'#0d1a14':k==='snow'?'#e6eef7':'#3f7a3a'}"/><stop offset="1" stop-color="${night?'#050b08':k==='snow'?'#b9c8d8':'#24502a'}"/></linearGradient></defs>
  <rect width="${W}" height="${hy}" fill="url(#pv-sky)"/>${stars}
  ${arc.length?`<polyline points="${arc.join(' ')}" fill="none" stroke="rgba(255,255,255,.28)" stroke-dasharray="3 6"/>`:''}
  ${night?`<circle cx="${W*.82}" cy="60" r="16" fill="#eef2ff"/><circle cx="${W*.82+7}" cy="54" r="14" fill="${sky[0]}"/>`:`<circle cx="${sx}" cy="${sy}" r="${k==='sun'?46:34}" fill="url(#pv-sun)" class="pv-sun" opacity="${k==='sun'?1:.55}"/><circle cx="${sx}" cy="${sy}" r="13" fill="#fffbe6" opacity="${k==='sun'?1:.6}"/>`}
  ${beams}${clouds}
  <path d="M0 ${hy}Q180 ${hy-14} 360 ${hy-4}T${W} ${hy-10}V${Hh}H0Z" fill="url(#pv-grass)"/>
  <text x="${W-14}" y="${hy+10}" class="pv-s" text-anchor="end">S ↓ plein sud</text>
  ${panels}${rain}${snow}
  <g class="pv-badge"><rect x="12" y="12" width="150" height="46" rx="12" fill="rgba(5,10,30,.55)"/><text x="24" y="31" class="pv-b1">Inclinaison ${Math.round(tilt)}°</text><text x="24" y="49" class="pv-b2">${night?'Soleil couché':'Soleil à '+Math.round(sp.el)+'° de haut'}</text></g>
 </svg>`;
 $('#pv-info').textContent=why+' · '+(day?kW(pv)+' au total':'pas de production');
 $('#pv-hl').textContent=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round((h%1)*60)%60).padStart(2,'0');
 const rg=$('#pv-h');if(rg&&document.activeElement!==rg)rg.value=h}
$('#pv-h')?.addEventListener('input',e=>{pvH=+e.target.value;stopPv();renderPv()});
$('#pv-now')?.addEventListener('click',()=>{pvH=null;stopPv();renderPv()});
function stopPv(){cancelAnimationFrame(pvPlay);pvPlay=0;$('#pv-play').textContent='▶ Voir la journée'}
$('#pv-play')?.addEventListener('click',()=>{if(pvPlay){stopPv();return}pvH=5;$('#pv-play').textContent='■ Stop';let last=0;const step=t=>{if(t-last>60){last=t;pvH+=.12;if(pvH>21.5){stopPv();pvH=null}renderPv()}if(pvPlay)pvPlay=requestAnimationFrame(step)};pvPlay=requestAnimationFrame(step)});

/* =====================================================================
   BOÎTE MAIL : selon l'opérateur choisi
   ===================================================================== */
{const MAILS=[['gmail','Gmail','https://mail.google.com/','#ea4335'],['outlook','Outlook / Hotmail','https://outlook.live.com/mail/','#0a64d8'],['orange','Orange','https://mail.orange.fr/','#ff7900'],['sfr','SFR','https://webmail.sfr.fr/','#e2001a'],['free','Free','https://zimbra.free.fr/','#cd1e25'],['bouygues','Bouygues (Bbox)','https://mail.bbox.fr/','#009ee0'],['laposte','La Poste','https://www.laposte.net/accueil','#ffd200'],['yahoo','Yahoo','https://mail.yahoo.com/','#6001d2'],['icloud','iCloud','https://www.icloud.com/mail','#3b9eff']];
 let ML=store.get('jv-mail','');const cur=()=>MAILS.find(m=>m[0]===ML);
 const go=()=>{const m=cur();if(m)window.open(m[2],'_blank','noopener')};
 function render(){const m=cur();
  $('#ml-now').innerHTML=m?`<div class="ml-big" style="--c:${m[3]}"><div class="ml-env"><svg viewBox="0 0 24 24"><path d="M3 6.5h18v11H3zM3.5 7l8.5 6.5L20.5 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></div><div><small>Ma boîte</small><b>${esc(m[1])}</b></div><button type="button" class="btn ml-open" id="ml-open">Ouvrir ma boîte ↗</button></div>`:`<div class="ml-big"><div><small>Pour commencer</small><b>Choisis ton opérateur ci-dessous</b></div></div>`;
  $('#ml-grid').innerHTML=MAILS.map(([k,n,,c])=>`<button type="button" class="ml-op${k===ML?' on':''}" data-ml="${k}" style="--c:${c}"><i>${esc(n[0])}</i><span>${esc(n)}</span></button>`).join('')}
 $('#ml-grid')?.addEventListener('click',e=>{const b=e.target.closest('[data-ml]');if(!b)return;ML=b.dataset.ml;store.set('jv-mail',ML);render()});
 $('#ml-now')?.addEventListener('click',e=>{if(e.target.closest('#ml-open'))go()});
 /* l'icône Mail de l'accueil ouvre directement la boîte quand l'opérateur est choisi */
 document.addEventListener('click',e=>{const a=e.target.closest('.app-ic[data-v="mail"]');if(!a||!cur()||document.body.classList.contains('editing'))return;e.preventDefault();e.stopImmediatePropagation();go()},true);
 if($('#ml-grid'))render()}

/* =====================================================================
   SYSTÈME : charge, mémoire, batterie, réseau de l'appareil (ce que le navigateur laisse voir)
   ===================================================================== */
{const box=$('#sys');if(box){const ring=(id,lab)=>`<div class="sy-g" id="sy-${id}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" class="sy-bg"/><circle cx="22" cy="22" r="18" class="sy-v" transform="rotate(-90 22 22)" stroke-dasharray="0 113"/></svg><b>--</b><small>${lab}</small></div>`;
 box.innerHTML=`<div class="sy-row">${ring('cpu','CPU')}${ring('ram','RAM')}${ring('bat','Batterie')}${ring('net','Réseau')}</div><div class="sy-line"><canvas id="sy-spark"></canvas><span id="sy-txt"></span></div>`;
 const C=2*Math.PI*18,set=(id,p,txt,col)=>{const g=$('#sy-'+id);if(!g)return;const v=g.querySelector('.sy-v');v.setAttribute('stroke-dasharray',`${(C*clamp(p,0,100)/100).toFixed(1)} 113`);v.style.stroke=col||(p>80?'#ff3b5c':p>55?'#ffb020':'#5ef0ff');g.querySelector('b').textContent=txt};
 /* CPU : on mesure le retard de la boucle d'animation (plus l'appareil est chargé, plus les images sont en retard) */
 let fr=0,last=performance.now(),busy=0,lags=[],hist=[],cpu=0,fps=60;
 (function loop(t){requestAnimationFrame(loop);fr++;const dt=t-last;last=t;if(dt<250)lags.push(Math.max(0,dt-16.7))})(performance.now());
 const BAT={p:null,c:false};navigator.getBattery?.().then(b=>{const u=()=>{BAT.p=b.level*100;BAT.c=b.charging};u();b.addEventListener('levelchange',u);b.addEventListener('chargingchange',u)}).catch(()=>{});
 const cores=navigator.hardwareConcurrency||'?',dm=navigator.deviceMemory;
 function tick(){if(document.hidden)return;const L=lags.splice(0);fps=Math.min(60,fr);fr=0;const avg=L.length?L.reduce((a,b)=>a+b,0)/L.length:0;
  const tgt=clamp(6+avg*4.5+(60-fps)*1.1+Math.random()*4,2,100);cpu+=(tgt-cpu)*.5;hist.push(cpu);if(hist.length>40)hist.shift();
  set('cpu',cpu,Math.round(cpu)+'%');
  const pm=performance.memory;if(pm){const used=pm.usedJSHeapSize/1048576,lim=pm.jsHeapSizeLimit/1048576;set('ram',used/Math.min(lim,(dm||4)*1024)*100*6,Math.round(used)+' Mo')}
  else set('ram',dm?40:0,dm?dm+' Go':'—');
  if(BAT.p!=null)set('bat',BAT.p,Math.round(BAT.p)+'%'+(BAT.c?'⚡':''),BAT.p<20?'#ff3b5c':'#30d158');else set('bat',0,'—');
  const cn=navigator.connection;const dl=cn?.downlink;set('net',navigator.onLine?(dl?Math.min(100,dl*4):80):0,!navigator.onLine?'Hors':dl?(dl>=10?Math.round(dl):dl.toFixed(1))+' Mb':'OK','#bf9bff');
  $('#sy-txt').textContent=`${cores} cœurs${dm?' · '+dm+' Go':''} · ${fps} img/s${cn?.effectiveType?' · '+cn.effectiveType.toUpperCase():''}`;
  const cv=$('#sy-spark'),W=Math.min(400,cv.clientWidth),Hh=Math.min(40,cv.clientHeight);if(W){const d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(W*d))cv.width=Math.round(W*d);if(cv.height!==Math.round(Hh*d))cv.height=Math.round(Hh*d);const x=cv.getContext('2d');x.scale(d,d);x.beginPath();hist.forEach((v,i)=>{const px=i/39*W,py=Hh-2-v/100*(Hh-4);i?x.lineTo(px,py):x.moveTo(px,py)});x.strokeStyle='#5ef0ff';x.lineWidth=1.6;x.shadowColor='#5ef0ff';x.shadowBlur=6;x.stroke();x.lineTo(W,Hh);x.lineTo(0,Hh);x.closePath();x.fillStyle='rgba(94,240,255,.12)';x.shadowBlur=0;x.fill()}}
 setInterval(tick,1000)}}


/* =====================================================================
   BOIS DE CHAUFFAGE : gestion complète (page Bois) + carte de l'accueil, mêmes données
   ===================================================================== */
let BOIS=null; // accès pour Jarvis
{const HB=$('#h-bois'),PG=$('#v-bois');if(HB||PG){
 const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
 const addD=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
 let W=store.get('jv-bois2',null);
 if(!W){const old=store.get('jv-bois',null);W={lots:[],man:{},temps:{},saison:old?.saison||8,base:old?.base||17,cap:12,panier:.03,brouette:.12};
  W.lots.push({id:'l'+Date.now(),ess:'Mélange feuillus',st:old?.stock??6,prix:0,date:old?.stockAt||T0(),hum:20,lg:'50 cm'})}
 const save=()=>store.set('jv-bois2',W);
 const fr2=n=>(Math.round(n*100)/100).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const K=()=>W.saison/2300;
 const tOf=d=>W.temps[d];
 const est=d=>{const t=tOf(d);return t==null?null:Math.max(0,W.base-t)*K()};
 const avgEst=()=>{const v=Object.keys(W.temps).filter(d=>d<=T0()).sort().slice(-7).map(est).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:.04};
 const conso=d=>W.man[d]!=null?W.man[d]:(est(d)??avgEst());
 const firstLot=()=>W.lots.length?W.lots.map(l=>l.date).sort()[0]:T0();
 const sumRange=(a,b)=>{let s=0;for(let d=a;d<=b;d=addD(d,1))s+=conso(d);return s};
 const stockNow=()=>{const T=T0(),inn=W.lots.filter(l=>l.date<=T).reduce((a,l)=>a+ +l.st,0);return Math.max(0,inn-sumRange(firstLot(),T))};
 const seasonStart=()=>{const d=new Date();const y=d.getMonth()>=8?d.getFullYear():d.getFullYear()-1;return y+'-10-01'};
 const prixMoy=()=>{const L=W.lots.filter(l=>+l.prix>0);const st=L.reduce((a,l)=>a+ +l.st,0);return st?L.reduce((a,l)=>a+ +l.prix,0)/st:0};
 async function load(){try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&daily=temperature_2m_mean&past_days=92&forecast_days=7&timezone=Europe%2FParis`);const j=await r.json();
   j.daily.time.forEach((d,i)=>{const t=j.daily.temperature_2m_mean[i];if(t!=null)W.temps[d]=Math.round(t*10)/10});save()}catch(e){}renderAll()}
 /* dessins */
 const LOG=(x,y,w,h)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect width="${w.toFixed(1)}" height="${h}" rx="${h/2}" fill="url(#bo-bark)"/><ellipse cx="${(w-h*.32).toFixed(1)}" cy="${h/2}" rx="${h*.32}" ry="${h/2-0.6}" fill="#e9b778"/><ellipse cx="${(w-h*.32).toFixed(1)}" cy="${h/2}" rx="${h*.18}" ry="${h*.3}" fill="none" stroke="#b97a3e" stroke-width="1"/></g>`;
 const DEFS=`<defs><linearGradient id="bo-bark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86a3a"/><stop offset=".5" stop-color="#6e3f1c"/><stop offset="1" stop-color="#4a2810"/></linearGradient><linearGradient id="bo-fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3b1f"/><stop offset=".6" stop-color="#ff9f0a"/><stop offset="1" stop-color="#ffe27a"/></linearGradient><radialGradient id="bo-end"><stop offset="0" stop-color="#f3c98e"/><stop offset=".7" stop-color="#d9a066"/><stop offset="1" stop-color="#7a4a22"/></radialGradient></defs>`;
 function bars(list,lab,unit,H=78){const Wd=320,n=list.length,mx=Math.max(.05,...list.map(x=>x.v)),bw=Wd/n,lh=7;
  return `<svg class="bo-ch" viewBox="0 0 ${Wd} ${H+28}" preserveAspectRatio="xMidYMax meet">${DEFS}${list.map((x,i)=>{const h=Math.max(0,x.v/mx*H),cnt=Math.max(x.v>0?1:0,Math.round(h/lh)),bx=i*bw+bw*.14,ww=bw*.72;
   let logs='';for(let k=0;k<cnt;k++)logs+=LOG(bx+(k%2?bw*.06:0),H-(k+1)*lh+.5,ww-bw*.06,lh-1);
   const fl=x.today?`<path d="M${bx+ww/2} ${H-cnt*lh-16}c-6 6-7 10-4 14 1-3 3-4 4-6 1 3 4 4 4 6 3-4 2-9-4-14z" fill="url(#bo-fl)" class="bo-flame"/>`:'';
   return `<g class="${x.fut?'bo-fut':''}${x.man?' bo-man':''}">${logs}${fl}<text x="${bx+ww/2}" y="${H+12}" class="bo-x${x.today?' on':''}">${lab(x)}</text><text x="${bx+ww/2}" y="${H+25}" class="bo-v">${unit(x)}</text></g>`}).join('')}</svg>`}
 function series(kind,I0){const T=T0();
  if(kind==='j'){const L=[];for(let k=-I0[0];k<=I0[1];k++){const d=addD(T,k);L.push({d,v:conso(d),t:tOf(d),today:d===T,fut:d>T,man:W.man[d]!=null})}return L}
  if(kind==='s'){const L=[];for(let w=I0-1;w>=0;w--){const e=addD(T,-w*7),a=addD(e,-6);L.push({d:a,v:sumRange(a,e),today:w===0})}return L}
  const L=[];const d=new Date();for(let m=5;m>=0;m--){const x=new Date(d.getFullYear(),d.getMonth()-m,1),a=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-01',e0=new Date(x.getFullYear(),x.getMonth()+1,0),e=[e0.getFullYear(),String(e0.getMonth()+1).padStart(2,'0'),String(e0.getDate()).padStart(2,'0')].join('-');L.push({d:a,v:sumRange(a,e<T?e:T),today:m===0,lab:x.toLocaleDateString('fr-FR',{month:'short'}).replace('.','')})}return L}
 const dayLab=x=>x.today?'auj.':new Date(x.d+'T12:00').toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','');
 const wkLab=x=>x.today?'cette sem.':new Date(x.d+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace('.','');
 /* ---- carte de l'accueil ---- */
 let hv='j';
 function renderCard(){if(!HB)return;const T=T0(),td=conso(T),wk=sumRange(addD(T,-6),T),st=stockNow(),a7=wk/7,days=a7>0?Math.round(st/a7):0;
  const body=hv==='s'?bars(series('s',8),wkLab,x=>fr2(x.v)):bars(series('j',[6,2]),dayLab,x=>x.t!=null?Math.round(x.t)+'°':'');
  HB.innerHTML=`<div class="bo-kpi"><div><small>Aujourd'hui${W.man[T]!=null?' ✍️':''}</small><b>${fr2(td)}<i> st</i></b><span>${'🪵'.repeat(Math.min(5,Math.max(1,Math.round(td/0.02))))}</span></div><div><small>7 derniers jours</small><b>${fr2(wk)}<i> st</i></b><span>≈ ${Math.round(wk*450/5)*5} kg</span></div><div class="${days<15?'low':''}"><small>Stock</small><b>${fr2(st)}<i> st</i></b><span>${days?'≈ '+days+' jours':'—'}</span></div></div>${body}`}
 $('#bo-tabs')?.addEventListener('click',e=>{const b=e.target.closest('[data-bv]');if(!b)return;if(b.dataset.bv==='r'){location.hash='#bois';return}hv=b.dataset.bv;document.querySelectorAll('#bo-tabs button').forEach(x=>x.classList.toggle('on',x===b));renderCard()});
 /* ---- page Bois ---- */
 let pv='j';
 function pile(st){const cap=Math.max(1,W.cap),p=clamp(st/cap,0,1),cols=12,rows=6,n=Math.round(p*(cols*rows-3)),Wd=360,Hh=230,r=12.5;let ends='';
  let k=0;for(let row=0;row<rows&&k<n;row++){const nc=row%2?cols-1:cols;for(let c=0;c<nc&&k<n;c++,k++){const x=42+c*25+(row%2?12.5:0),y=Hh-30-row*22;ends+=`<g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#bo-end)" stroke="#5a2f12" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${r*.55}" fill="none" stroke="#b97a3e" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2" fill="#8a5426"/></g>`}}
  return `<svg class="bw-svg" viewBox="0 0 ${Wd} ${Hh}">${DEFS}<path d="M14 ${Hh-12}V58L180 14 346 58V${Hh-12}" fill="rgba(60,30,12,.35)" stroke="#7a4a22" stroke-width="4" stroke-linejoin="round"/><path d="M4 62 180 12 356 62" fill="none" stroke="#a05a26" stroke-width="10" stroke-linecap="round"/>
   <rect x="14" y="${Hh-14}" width="332" height="8" rx="3" fill="#4a2810"/>${ends}
   <text x="180" y="${Hh-170}" text-anchor="middle" class="bw-pt">${fr2(st)} st</text><text x="180" y="${Hh-150}" text-anchor="middle" class="bw-ps">${Math.round(p*100)} % de l'abri</text></svg>`}
 function renderPage(){if(!PG)return;const T=T0(),st=stockNow(),wk=sumRange(addD(T,-6),T),a7=wk/7,days=a7>0?Math.round(st/a7):0,ss=seasonStart(),sea=sumRange(ss>firstLot()?ss:firstLot(),T),pm=prixMoy(),fin=days?new Date(Date.now()+days*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):'—';
  $('#bw-season').textContent=ss.slice(0,4)+'-'+String(+ss.slice(0,4)+1).slice(2);
  $('#bw-pile').innerHTML=pile(st);$('#bw-cap').textContent='abri de '+W.cap+' st';
  $('#bw-kpis').innerHTML=[['Stock restant',fr2(st)+' st',days?'≈ '+days+' jours · fin vers le '+fin:'',days<15?'low':''],['Cette semaine',fr2(wk)+' st','≈ '+Math.round(wk*450/5)*5+' kg'],['Depuis le 1ᵉʳ octobre',fr2(sea)+' st',pm?'≈ '+Math.round(sea*pm)+' € brûlés':''],['Prix moyen',pm?Math.round(pm)+' €/st':'—',W.lots.length+' livraison'+(W.lots.length>1?'s':'')]].map(([a,b,c,cl])=>`<div class="bw-k ${cl||''}"><small>${a}</small><b>${b}</b><span>${c||''}</span></div>`).join('');
  const td=conso(T),man=W.man[T]!=null,e=est(T);
  $('#bw-today').innerHTML=`<div class="bw-td"><div class="bw-fire">${'🪵'.repeat(Math.min(8,Math.max(1,Math.round(td/0.02))))}<span class="bw-flame">🔥</span></div><b>${fr2(td)} st</b><small>${man?'noté à la main':'estimé avec la température ('+(tOf(T)!=null?Math.round(tOf(T))+'°':'—')+')'}</small></div>
   <div class="bw-btns"><button type="button" class="btn" data-ad="${W.panier}">+ 1 panier <small>${fr2(W.panier)} st</small></button><button type="button" class="btn" data-ad="${W.brouette}">+ 1 brouette <small>${fr2(W.brouette)} st</small></button><button type="button" class="chip" data-ad="-${W.panier}">− 1 panier</button>${man?'<button type="button" class="chip" data-auto>Revenir à l\'estimation'+(e!=null?' ('+fr2(e)+')':'')+'</button>':''}</div>`;
  const wl=pv==='j'?series('j',[13,0]):pv==='s'?series('s',12):series('m');
  $('#bw-chart').innerHTML=bars(wl,pv==='j'?dayLab:pv==='s'?wkLab:x=>x.lab,x=>pv==='j'?(x.t!=null?Math.round(x.t)+'°':''):fr2(x.v),110)+'<p class="h2-none">✍️ jours plus clairs = notés à la main</p>';
  const L=[...W.lots].sort((a,b)=>b.date.localeCompare(a.date));
  $('#bw-lots').innerHTML=L.length?`<ul class="bw-list">${L.map(l=>{const h=+l.hum,hs=h<=20?['Sec','ok']:h<=25?['Presque sec','mid']:['Trop humide','bad'];return `<li><span class="bw-le">🪵</span><div><b>${esc(l.ess)} · ${fr2(+l.st)} st</b><small>${new Date(l.date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})} · ${esc(l.lg||'')}${+l.prix?' · '+Math.round(+l.prix)+' € ('+Math.round(l.prix/l.st)+' €/st)':''}</small></div><em class="bw-h ${hs[1]}">${h} % · ${hs[0]}</em><button type="button" class="chip" data-del="${l.id}" aria-label="Supprimer">✕</button></li>`}).join('')}</ul>`:'<p class="h2-none">Aucune livraison enregistrée.</p>';
  const row=(lab,k,step,unit,dec)=>`<label>${lab}<span><button type="button" data-st="${k}" data-sv="-${step}">−</button><b>${dec?fr2(W[k]):W[k]} ${unit}</b><button type="button" data-st="${k}" data-sv="${step}">+</button></span></label>`;
  $('#bw-set').innerHTML=row('Bois brûlé par hiver (pour l\'estimation)','saison',1,'st')+row('On chauffe quand il fait moins de','base',1,'°C')+row('Taille de l\'abri','cap',1,'st')+row('Un panier','panier',.01,'st',1)+row('Une brouette','brouette',.01,'st',1)+`<p class="h2-none">Les jours où tu ne notes rien, la conso est estimée avec la vraie température de ${esc(PLACE.name)}. Ce que tu notes à la main remplace l'estimation pour ce jour-là.</p>`}
 function renderAll(){renderCard();renderPage()}
 if(PG){$('#bw-d').value=T0();
  $('#bw-form').addEventListener('submit',e=>{e.preventDefault();const q=+$('#bw-q').value;if(!(q>0))return;W.lots.push({id:'l'+Date.now(),ess:$('#bw-ess').value,st:q,prix:+$('#bw-p').value||0,date:$('#bw-d').value||T0(),hum:+$('#bw-h').value||20,lg:$('#bw-l').value});save();renderAll();logIt?.('Bois : livraison de '+fr2(q)+' st ajoutée')});
  PG.addEventListener('click',e=>{const T=T0(),a=e.target.closest('[data-ad]'),au=e.target.closest('[data-auto]'),dl=e.target.closest('[data-del]'),st=e.target.closest('[data-st]'),tb=e.target.closest('[data-w]');
   if(a){const v=+a.dataset.ad;const cur=W.man[T]!=null?W.man[T]:0;W.man[T]=Math.max(0,Math.round((cur+v)*1000)/1000);save();renderAll()}
   if(au){delete W.man[T];save();renderAll()}
   if(dl){const l=W.lots.find(x=>x.id===dl.dataset.del);if(l&&confirm('Supprimer la livraison '+l.ess+' de '+fr2(+l.st)+' st ?')){W.lots=W.lots.filter(x=>x!==l);save();renderAll()}}
   if(st){const k=st.dataset.st,v=+st.dataset.sv,lim={saison:[1,40],base:[10,22],cap:[1,100],panier:[.01,.2],brouette:[.03,.5]}[k];W[k]=clamp(Math.round((W[k]+v)*100)/100,lim[0],lim[1]);save();renderAll()}
   if(tb){pv=tb.dataset.w;document.querySelectorAll('#bw-tabs button').forEach(x=>x.classList.toggle('on',x===tb));renderPage()}})}
 BOIS={fr:fr2,stock:stockNow,week:()=>sumRange(addD(T0(),-6),T0()),days:()=>{const a=sumRange(addD(T0(),-6),T0())/7;return a>0?Math.round(stockNow()/a):0},
  add:(k,q)=>{const T=T0();W.man[T]=Math.max(0,Math.round(((W.man[T]??0)+W[k]*q)*1000)/1000);save();renderAll();return W.man[T]}};
 renderAll();load();setInterval(load,3*3600e3)}}

/* =====================================================================
   ACCUEIL : cases des cartes (suivent l'ordre choisi en les faisant glisser)
   ===================================================================== */
{const G=document.querySelector('#v-home .widgets');if(G){const slot=()=>{let n=0;for(const el of G.children){if(el.hidden){delete el.dataset.slot;continue}el.dataset.slot=String(++n)}};
 slot();new MutationObserver(slot).observe(G,{childList:true})}}

/* toucher l'en-tête d'une carte (icône ou titre) ouvre sa page */
{const G=document.querySelector('#v-home .widgets');if(G){const PAGE={meteo:'meteo',energie:'energie',radio:'radio',bois:'bois'};
 G.addEventListener('click',e=>{if(document.body.classList.contains('editing'))return;const h=e.target.closest('.plate>h2');if(!h||e.target.closest('button,a,.bo-tabs,.wxd-back'))return;const k=PAGE[h.parentElement.dataset.k];if(k){e.stopPropagation();location.hash='#'+k}});
 G.querySelectorAll('.plate>h2').forEach(h=>{if(PAGE[h.parentElement.dataset.k])h.classList.add('jv-hlink')})}}

/* bouton plein écran à côté des réglages */
{const b=$('#jv-fs');if(b){const el=document.documentElement,on=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 const upd=()=>b.classList.toggle('on',on());
 b.addEventListener('click',async()=>{try{if(on())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}catch(e){}upd()});
 document.addEventListener('fullscreenchange',upd);document.addEventListener('webkitfullscreenchange',upd);
 if(!(el.requestFullscreen||el.webkitRequestFullscreen))b.hidden=true}}

/* =====================================================================
   JARVIS : on lui écrit un ordre, il l'exécute et répond à voix haute
   (aucune écoute du micro ; tout se passe dans l'appli, rien n'est envoyé ailleurs)
   ===================================================================== */
{const TB=()=>window.tableau||{};
 const nz=t=>String(t).replace(/(\d)\.(\d)/g,'$1,$2').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,"'").replace(/œ/g,'oe').replace(/[^a-z0-9':,\s-]/g,' ').replace(/\s+/g,' ').trim();
 const NB={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10};
 const num=t=>{const m=t.match(/(\d+(?:,\d+)?)/);return m?parseFloat(m[1].replace(',','.')):null};
 const lst=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' et '+a[a.length-1];
 const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s);
 const deg=n=>f1(n).replace(',0','')+' degrés';
 const OFF=/\b(eteins|eteint|eteindre|coupe|couper|arrete|arreter|stoppe|stop|desactive|debranche)\b/,ON=/\b(allume|allumer|rallume|mets|met|active|lance|demarre|branche)\b/;
 const ROOMS=[['salon',/\b(salon|sejour)\b/],['cuisine',/\bcuisine\b/],['chambre',/\bchambre\b/],['sdb',/\bsalle de bains?\b/],['garage',/\b(atelier|garage)\b/],['ext',/\b(exterieur|dehors|jardin)\b/]];
 const IN={salon:'au salon',cuisine:'dans la cuisine',chambre:'dans la chambre',sdb:'dans la salle de bain',garage:"à l'atelier",ext:'dehors'};
 const roomsIn=t=>ROOMS.filter(([,re])=>re.test(t)).map(([id])=>id);
 const demo=t=>({t,demo:true}),ok=(t,go)=>({t,go});
 const HELP=['Éteins tout','Allume le salon à 40 %','Chauffage à 20','Ferme les volets','Mets Nostalgie','Ajoute un panier de bois','Ajoute du lait et 2 baguettes','Rendez-vous demain à 14 h garage','Quel temps demain ?','Charge la voiture','Fais-moi le point'];
 let wait=null; // question en attente de oui / non

 function meteo(t){const w=TB().wx?.();if(!w?.jours?.length)return ok("La météo n'est pas encore chargée. Réessaie dans un instant.");
  const P=TB().parseDate(t),i=Math.max(0,w.jours.findIndex(j=>j.date===P.date)),j=w.jours[i];
  if(P.found&&w.jours[i].date!==P.date)return ok("Je n'ai la météo que pour les 7 prochains jours.");
  const q=i===0?"Aujourd'hui":i===1?'Demain':cap1(new Date(j.date+'T12:00').toLocaleDateString('fr-FR',{weekday:'long'}));
  return ok(`${q} : ${j.cond.toLowerCase()}, de ${j.min} à ${j.max} degrés, ${j.pluie} % de risque de pluie.`+(i===0?` Il fait ${w.actuelle} degrés en ce moment.`:''))}
 const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
 function rdvTxt(d,quand){const L=TB().rdvs().filter(r=>r.date===d);return L.length?`${quand}, tu as ${pl(L.length,'rendez-vous','rendez-vous')} : ${lst(L.map(r=>r.title+(r.heure?' à '+r.heure.replace(':',' h ').replace(' h 00',' h'):'')))}.`:`Aucun rendez-vous ${quand.toLowerCase()}.`}
 function point(){const w=TB().wx?.(),o=[];if(w?.jours?.length)o.push(`Il fait ${w.actuelle} degrés, ${(w.condNow||w.jours[0].cond).toLowerCase()}.`);
  const T=TB().today?.();if(T)o.push(rdvTxt(T,"Aujourd'hui"));
  if(BOIS){const s=BOIS.stock(),d=BOIS.days();o.push(`Il reste ${BOIS.fr(s)} stères de bois${d?', environ '+d+' jours':''}.`)}
  const n=lightsOn();o.push(n?`${pl(n,'lumière allumée','lumières allumées')}, batterie de la maison à ${Math.round(E.socp)} %.`:`Tout est éteint, batterie de la maison à ${Math.round(E.socp)} %.`);
  return demo(o.join(' '))}

 /* ---- un ordre ---- */
 function one(raw){const t=nz(raw),off=OFF.test(t),n=num(t);let m;
  if(!t)return null;
  if(/^(aide|help|commandes?|que sais-tu|qu'est-ce que tu (sais|peux))/.test(t))return {t:'Écris-moi simplement ce que tu veux. Voici des exemples, touche-les pour essayer.',help:1};
  if(/^(merci|super|parfait|top|nickel)\b/.test(t))return ok('Avec plaisir.');
  if(/^(ferme(-toi)?|au revoir|bye|a plus|c'est bon|rien)$/.test(t))return {t:'À plus tard.',close:1};
  if(/^(bonjour|bonsoir|salut|yo+|coucou|hello)\b/.test(t)||/\b(fais[- ]moi le point|le point|rapport|resume|bilan|briefing|quoi de neuf|etat de la maison)\b/.test(t)){const p=point();if(/^(bon|sal|yo|cou|hel)/.test(t))p.t=(new Date().getHours()>=18?'Bonsoir. ':'Bonjour. ')+p.t;return p}
  /* scènes */
  const sc=/^je (pars|m'en vais)|\bmode depart\b/.test(t)?'depart':/^je (rentre|suis rentre)|\bmode retour\b/.test(t)?'retour':/\bbonne nuit\b|je vais (me coucher|dormir|au lit)|\bmode nuit\b/.test(t)?'nuit':/\b(mode |scene )?(cinema|film)\b/.test(t)&&!/\btele\b/.test(t)?'cine':/\b(mode|scene) atelier\b/.test(t)?'atelier':null;
  if(sc){const s=SCENES.find(x=>x[0]===sc);s[3]();saveH();logIt('Scène « '+s[1]+' » lancée');renderHome();
   return demo({depart:"Tout est éteint, les volets se ferment et l'alarme est activée. Bonne route.",retour:"Bon retour. Alarme coupée, salon allumé et chauffage à 20,5 degrés.",nuit:"Bonne nuit. Tout est éteint, volets fermés, alarme activée.",cine:'Mode cinéma : volet du salon fermé, lumière tamisée.',atelier:"L'atelier est allumé et le compresseur est en marche."}[sc])}
  /* tout éteindre */
  if(off&&/\btout(es)?\b/.test(t)&&!roomsIn(t).length&&!/\b(lumieres?|lampes?|volets?)\b/.test(t)){for(const d of allDev()){const [,x]=findDev(d.id);if(['light','plug','heat'].includes(x.k))x.on=false}saveH();logIt('Tout éteint');renderHome();if(TB().radio?.on())TB().radio.power(false);return demo("C'est fait : lumières, prises et radio éteintes.")}
  /* radio et son ; télé */
  const R=TB().radio,find=(L)=>L.filter(x=>{const k=nz(x.n);return k&&new RegExp('(^|\\s)'+k.replace(/[^a-z0-9 ]/g,'.')+'(\\s|$)').test(t)}).sort((a,b)=>b.n.length-a.n.length)[0];
  if(R&&!/^(ouvre|affiche|montre|va)\b/.test(t)&&!/\b(rendez-vous|rdv|liste|courses)\b/.test(t)){const st=find(R.list()),ch=find(TB().tv.list()),tv=/\b(tele|television|tv)\b/.test(t);
   if(tv||(ch&&(!st||ch.n.length>st.n.length))){if(off){const p=findDev('p1')[1];if(p.on)setDev('p1',{on:false});return ok('Télé coupée.','')}return {t:ch?ch.n+', tout de suite.':'Voici la télé.',tv:ch?ch.n:true}}
   if(/\b(son|volume)\b/.test(t)){const v=R.vol();let x=n!=null?n/100:/\b(monte|augmente|plus)\b/.test(t)?v+.2:/\b(baisse|diminue|moins)\b/.test(t)?v-.2:off||/\bmuet\b/.test(t)?0:null;if(x==null)return ok(`Le son de la radio est à ${Math.round(v*100)} %.`);x=clamp(x,0,1);R.setVol(x);return ok(`Son de la radio à ${Math.round(x*100)} %.`)}
   if(/\b(station|radio) suivante\b|^suivante$/.test(t)){R.next(1);return ok('Station suivante.')}
   if(/\b(station|radio) precedente\b|^precedente$/.test(t)){R.next(-1);return ok('Station précédente.')}
   if(st||/\b(radio|musique)\b/.test(t)){if(off){R.power(false);return ok('Radio éteinte.')}R.play(st);return ok(st?`Je mets ${st.n}.`:'Radio allumée.')}}
  /* appareils */
  const ap=/\blave[- ]vaisselle\b/.test(t)?'vaisselle':/\blave[- ]linge\b|\bmachine( a laver)?\b|\blessive\b/.test(t)&&!/^(ajoute|achete|rajoute|il )/.test(t)?'linge':null;
  if(ap){const N2=ap==='linge'?'Le lave-linge':'Le lave-vaisselle',s=apState(ap);const go=()=>{saveAP();tickEnergy();renderAp()};
   if(off){if(!s)return demo(N2+' est déjà arrêté.');AP[ap].t0=0;logIt(AP_DEF[ap].n+' arrêté');go();return demo(N2+' est arrêté.')}
   if(ON.test(t)||/\bfais tourner\b/.test(t)){if(s)return demo(`${N2} tourne déjà, il reste ${s.left} minutes.`);AP[ap].t0=Date.now();logIt(AP_DEF[ap].n+' lancé ('+AP_DEF[ap].prog+')');go();return demo(`${N2} est lancé, programme ${AP_DEF[ap].prog.replace('°',' degrés')}, ${AP_DEF[ap].min} minutes.`)}
   return demo(s?`${N2} tourne : ${s.ph.toLowerCase()}, il reste ${s.left} minutes.`:N2+' est arrêté.')}
  if(/\bchauffe[- ]eau\b|\bballon\b|\beau chaude\b/.test(t)){const e=AP.eau,set=(md,on)=>{e.mode=md;if(on!=null)e.on=on;saveAP();tickEnergy();renderAp()};
   if(off){set('off',false);logIt('Chauffe-eau : coupé');return demo('Chauffe-eau coupé.')}
   if(/\bauto/.test(t)){set('auto');logIt('Chauffe-eau : mode auto');return demo('Chauffe-eau en automatique.')}
   if(ON.test(t)||/\bforce\b/.test(t)){set('force',e.temp<60);logIt('Chauffe-eau : marche forcée');return demo(`Chauffe-eau en marche forcée, l'eau est à ${Math.round(e.temp)} degrés.`)}
   return demo(`L'eau est à ${Math.round(e.temp)} degrés, le chauffe-eau ${e.on?'chauffe':'est en veille'}.`)}
  if(/\b(zoe|voiture)\b/.test(t)&&!/^(ajoute|achete)|rendez-vous|rdv/.test(t)){const z=AP.zoe,set=(md,on)=>{z.mode=md;if(on!=null)z.on=on;saveAP();tickEnergy();renderAp()};
   if(off){set('off',false);logIt('Zoé : charge coupée');return demo(`Charge arrêtée, la Zoé est à ${Math.round(z.soc)} %.`)}
   if(/\bauto/.test(t)){set('auto');logIt('Zoé : charge auto');return demo('La Zoé se chargera avec le soleil ou en heures creuses.')}
   if(/\b(charge|recharge|branche|lance)\b/.test(t)&&!/\b(combien|quel|niveau|ou en est)\b/.test(t)){if(z.soc>=99)return demo('La Zoé est déjà pleine.');set('force',true);logIt('Zoé : charge lancée');const mn=Math.round((100-z.soc)/100*52/(7.4*.9)*60);return demo(`Charge lancée. La Zoé est à ${Math.round(z.soc)} %, pleine dans ${mn>=60?Math.floor(mn/60)+' h '+String(mn%60).padStart(2,'0'):mn+' minutes'}.`)}
   return demo(`La Zoé est à ${Math.round(z.soc)} %, soit ${Math.round(z.soc/100*395)} kilomètres${z.on?', en charge':''}.`)}
  /* sécurité */
  if(/\balarme\b/.test(t)){if(!off&&!ON.test(t))return demo(`L'alarme est ${H.alarm?'activée':'désactivée'}.`);H.alarm=!off;logIt('Alarme '+(H.alarm?'activée':'désactivée'));saveH();renderHome();return demo('Alarme '+(H.alarm?'activée.':'désactivée.'))}
  if(/\bcameras?\b/.test(t)){if(!off&&!ON.test(t))return demo(`Les caméras sont ${H.cam?'en surveillance':'coupées'}.`);H.cam=!off;logIt('Caméras '+(H.cam?'activées':'coupées'));saveH();renderHome();return demo('Caméras '+(H.cam?'activées.':'coupées.'))}
  if(/\bportail\b/.test(t)){const o=/\bouvre\b/.test(t),f=/\bferme\b/.test(t);if(!o&&!f)return demo(`Le portail est ${findDev('g1')[1].open?'ouvert':'fermé'}.`);setDev('g1',{open:o});return demo('Portail '+(o?'ouvert.':'fermé.'))}
  /* volets */
  if(/\bvolets?\b/.test(t)){const V=allDev().filter(d=>d.k==='shutter'),rs=roomsIn(t),L=rs.length?V.filter(d=>rs.includes(d.room.id)):V;
   if(!L.length)return demo("Il n'y a pas de volet ici.");
   const p=n!=null?clamp(Math.round(n),0,100):/\bmoitie\b/.test(t)?50:/\b(ferme|baisse|descends)\b/.test(t)?0:/\b(ouvre|monte|leve|remonte)\b/.test(t)?100:null;
   if(p==null)return demo(lst(L.map(d=>`${d.room.n.toLowerCase()} : ${d.pos===0?'fermé':d.pos===100?'ouvert':'ouvert à '+d.pos+' %'}`))+'.');
   for(const d of L)findDev(d.id)[1].pos=p;saveH();logIt((rs.length?'Volet '+rs.map(r=>room(r).n.toLowerCase()).join(', '):'Tous les volets')+' à '+p+' %');renderHome();
   return demo((L.length>1?'Volets ':'Volet ')+(p===0?(L.length>1?'fermés':'fermé'):p===100?(L.length>1?'ouverts':'ouvert'):'à '+p+' %')+(rs.length?' '+rs.map(r=>IN[r]).join(' et '):'')+'.')}
  /* chauffage */
  if(/\bchauffage\b|\bconsigne\b|\bthermostat\b/.test(t)||/^(j'ai|il fait) (trop )?(froid|chaud)$/.test(t)){const h=H.heat;
   const up=/\b(monte|augmente|plus)\b|froid/.test(t),dn=/\b(baisse|diminue|moins)\b|chaud$/.test(t);
   if(n!=null){const v=clamp(Math.round(n*2)/2,14,26);h.set=v;h.on=true}else if(up){h.on=true;h.set=clamp(h.set+1,14,26)}else if(dn)h.set=clamp(h.set-1,14,26);
   else if(off)h.on=false;else if(ON.test(t))h.on=true;else return demo(`Chauffage ${h.on?'réglé à '+deg(h.set):'coupé'}, il fait ${deg(insideAvg())} dans la maison.`);
   saveH();logIt(h.on?'Consigne à '+f1(h.set)+' °C':'Chauffage coupé');renderHome();
   return demo(h.on?`Chauffage réglé à ${deg(h.set)}.${n!=null&&(n<14||n>26)?' Je reste entre 14 et 26.':''}`:'Chauffage coupé.')}
  /* prises */
  const pr=[['p2',/\bcafetiere\b|\bcafe\b/,'La cafetière','allumée','éteinte'],['p4',/\bcompresseur\b/,'Le compresseur','allumé','éteint'],['p5',/\bchargeur\b/,"Le chargeur d'outils",'allumé','éteint'],['p3',/\bseche-serviettes?\b/,'Le sèche-serviettes','allumé','éteint']].find(p=>p[1].test(t));
  if(pr&&(off||ON.test(t)||/\bfais\b/.test(t))&&!/\b(liste|courses)\b/.test(t)){setDev(pr[0],{on:!off});return demo(`${pr[2]} est ${off?pr[4]:pr[3]}.`)}
  /* lumières */
  {const rs=roomsIn(t),L=allDev().filter(d=>d.k==='light'),NM=[['l2',/\bambiance\b/],['l3',/\bspots?\b/],['l4',/\bilot\b/],['l6',/\bchevet\b/],['l7',/\bmiroir\b/],['l8',/\bneons?\b/],['l9',/\bterrasse\b/],['l10',/\ballee\b/]].filter(x=>x[1].test(t)).map(x=>x[0]);
   const word=/\b(lumieres?|lampes?|eclairage|plafonniers?|tout)\b/.test(t),up=/\b(monte|augmente)\b/.test(t),dn=/\b(baisse|tamise|diminue)\b/.test(t),act=off||/\b(allume|allumer|rallume)\b/.test(t)||up||dn||(n!=null&&/\b(mets|met|regle)\b|^(le |la |l'|les )?(lumieres?|salon|cuisine|chambre|atelier)/.test(t))||(word&&ON.test(t));
   if((rs.length||NM.length||word)&&act){let S=NM.length?L.filter(d=>NM.includes(d.id)):L;if(rs.length&&!NM.length)S=S.filter(d=>rs.includes(d.room.id));if(/\bplafonnier\b/.test(t))S=S.filter(d=>d.n==='Plafonnier');if(!S.length)return demo("Je ne trouve pas cette lumière.");
    if((up||dn)&&n==null){const O=S.filter(d=>d.on);S=O.length?O:S}
    for(const d of S){const x=findDev(d.id)[1];if(off||n===0)x.on=false;else{x.on=true;if(n!=null)x.lvl=clamp(Math.round(n),5,100);else if(up)x.lvl=clamp(x.lvl+25,5,100);else if(dn)x.lvl=clamp(x.lvl-25,5,100)}}
    const no=off||n===0,ou=NM.length?S.map(d=>d.n.toLowerCase()).join(', '):rs.length?rs.map(r=>IN[r]).join(' et '):'partout';saveH();logIt('Lumières '+(NM.length?'':rs.map(r=>room(r).n.toLowerCase()).join(', ')||'partout')+(NM.length?ou:'')+' : '+(no?'éteint':'allumé'));renderHome();
    if(NM.length)return demo(`${cap1(lst(S.map(d=>d.n)))} : ${no?'éteint':n!=null||up||dn?S[0].id&&findDev(S[0].id)[1].lvl+' %':'allumé'}.`);
    return demo(no?`Lumières éteintes ${ou}.`:n!=null?`Lumière à ${clamp(Math.round(n),5,100)} % ${ou}.`:up?`Je monte la lumière ${ou}.`:dn?`Je baisse la lumière ${ou}.`:`Lumières allumées ${ou}.`)}
   if(/\b(lumieres?|lampes?)\b/.test(t)){const O=L.filter(d=>d.on);return demo(O.length?`${pl(O.length,'lumière allumée','lumières allumées')} : ${lst(O.map(d=>d.n.toLowerCase()+' '+IN[d.room.id]))}.`:'Toutes les lumières sont éteintes.')}}
  /* bois */
  if(BOIS&&(m=t.match(/(?:(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+)?(paniers?|brouettes?)(?:\s+de\s+bois)?(?:\s+dans le poele)?$/))&&/\b(ajoute|rajoute|mets|remets|mis|brule|enleve|retire|note)\b/.test(t)){const q=+m[1]||NB[m[1]]||1,k=/^panier/.test(m[2])?'panier':'brouette',mi=/\b(enleve|retire)\b/.test(t);const d=BOIS.add(k,mi?-q:q);return ok(`${pl(q,k)} ${mi?(k==='panier'?'retiré':'retirée'):(k==='panier'?'ajouté':'ajoutée')}${q>1?'s':''}. ${BOIS.fr(d)} stère${d>=2?'s':''} aujourd'hui, il en reste ${BOIS.fr(BOIS.stock())} en stock.`)}
  if(BOIS&&/\b(bois|steres?|buches?)\b/.test(t)&&!/^(ouvre|affiche|montre|va)\b/.test(t)){if(/^(ajoute|rajoute|mets|remets)\b/.test(t))return {t:'Un panier ou une brouette ?',chips:['Ajoute un panier de bois','Ajoute une brouette de bois']};const d=BOIS.days();return ok(`Il reste ${BOIS.fr(BOIS.stock())} stères${d?', environ '+d+' jours au rythme actuel':''}. Tu en as brûlé ${BOIS.fr(BOIS.week())} sur 7 jours.`)}
  /* questions */
  if(/\bquelle heure\b|^heure$/.test(t))return ok('Il est '+new Date().getHours()+' h '+String(new Date().getMinutes()).padStart(2,'0')+'.');
  if(/\bquel jour\b|\bquelle date\b|^date$/.test(t))return ok('On est '+new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.');
  if(/\btemperature\b/.test(t)&&(roomsIn(t).filter(r=>r!=='ext').length||/\b(maison|interieure?|dedans)\b/.test(t))){const r=roomsIn(t).filter(r=>r!=='ext');return demo(r.length?`Il fait ${lst(r.map(x=>deg(room(x).t)+' '+IN[x]))}.`:`Il fait ${deg(insideAvg())} dans la maison.`)}
  if(/\b(batterie|solaire|panneaux?|production|consommation|consomme|energie|electricite)\b/.test(t)&&!/^(ouvre|affiche|montre|va|ajoute|achete)\b/.test(t)){const e=E;const u=v=>kW(v).replace(/ kW$/,' kilowatts').replace(/ W$/,' watts');return demo(`La maison consomme ${u(e.load)}, le solaire produit ${u(e.pv)} et la batterie est à ${Math.round(e.socp)} %.`)}
  const NAVV=/^(ouvre|affiche|montre|va|vas|retourne|retour|reviens|emmene|voir)\b/;
  if(/\b(meteo|pleuvoir|pleut|pleuvra|neige|neiger|neigera|temperature|fait-il|fera-t-il)\b|\bquel temps\b|\btemps (demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd)/.test(t)&&!NAVV.test(t)&&!/\b(rendez-vous|rdv)\b/.test(t))return meteo(t);
  if(/^(j'ai quoi|qu'est-ce que j'ai|quels?|quand|mes|mon prochain|prochain|ai-je|est-ce que|lis|combien)\b/.test(t)&&/\b(rendez-vous|rdv|agenda|planning|prevu|j'ai quoi)\b/.test(t)){const P=TB().parseDate(t),T=TB().today();if(P.found)return ok(rdvTxt(P.date,P.date===T?"Aujourd'hui":cap1(new Date(P.date+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))));
   const L=TB().rdvs().filter(r=>r.date>=T).slice(0,3);return ok(L.length?'À venir : '+lst(L.map(r=>r.title+' '+new Date(r.date+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+(r.heure?' à '+r.heure.replace(':',' h ').replace(' h 00',' h'):'')))+'.':"Aucun rendez-vous à venir.")}
  if(/^(qu'est-ce qu'il|qu'est-ce que je|il reste quoi|lis|dis-moi|quoi)\b.*\b(liste|courses|acheter)\b/.test(t)){const L=TB().courses();return ok(L.length?`${pl(L.length,'article')} : ${lst(L.slice(0,12).map(x=>x.toLowerCase()))}${L.length>12?'…':''}.`:'La liste de courses est vide.')}
  if(/^(vide|efface|remets? a zero)\s+(la\s+|ma\s+)?(liste|courses)/.test(t)){const L=TB().courses();if(!L.length)return ok('La liste de courses est déjà vide.');wait=()=>TB().run('vide la liste',true)[0]||'Liste vidée.';return {t:`Je vide la liste de courses, ${pl(L.length,'article')} ? Ça ne se rattrape pas.`,chips:['Oui','Non']}}
  if(/\bplein ecran\b/.test(t)){$('#jv-fs')?.click();return ok(document.fullscreenElement?'Je quitte le plein écran.':'Plein écran.')}
  if(/^(recharge|actualise|mets a jour)\b/.test(t)){setTimeout(()=>location.reload(),1500);return ok("Je recharge l'appli.")}
  /* ouvrir une page */
  const PAGES=[['bois',/\bbois\b/,'le bois'],['energie',/\benergie|solaire\b/,"l'énergie"],['labo',/\blabo|code\b/,'le labo'],['radar',/\bradar\b/,'le radar'],['repas',/\brepas|menus?\b/,'les repas'],['courses',/\bcourses?|liste\b/,'les courses'],['agenda',/\bagenda|calendrier|rendez-vous|planning\b/,"l'agenda"],['mail',/\bmails?|boite\b/,'la boîte mail'],['radio',/\bradio|platines?|dj\b/,'la radio'],['tv',/\btele|tv|television\b/,'la télé'],['meteo',/\bmeteo\b/,'la météo'],['bourse',/\bbourse|crypto\b/,'la bourse'],['recettes',/\brecettes$/,'les recettes'],['maison',/\bmaison\b/,'la maison'],['',/\baccueil|debut\b/,"l'accueil"]];
  if(NAVV.test(t)||/^(accueil|agenda|labo|radar|maison|courses|mails?|bourse|recettes|repas)$/.test(t)){const p=PAGES.find(p=>p[1].test(t));if(p&&!/\brecette (de|du|des)\b/.test(t))return ok("J'ouvre "+p[2]+'.',p[0])}
  /* le reste : ce que l'appli sait déjà faire */
  if(/\bnotes?\b/.test(t)&&/^(ajoute|cree|ecris|nouvelle|prends)/.test(t))return ok("Il n'y a plus de notes dans l'appli. Je peux le mettre à l'agenda : écris « rendez-vous demain », puis ton texte.");
  const quiet=/\b(rendez[- ]vous|rdv)\b/.test(t)||/^(ajoute|rajoute|achete|acheter|il (me |nous )?faut|il manque|enleve|retire|plus besoin)\b/.test(t)||/\b(liste|courses)\b/.test(t),opens=/\brecette\b/.test(t)||/\b(qu.?est.?ce qu.?on mange|on mange quoi|au menu)\b/.test(t)||/\b(parametres?|reglages?)\b/.test(t);
  if((quiet||opens)&&TB().run){const said=TB().run(raw,quiet&&!opens);if(said.length)return {t:said[said.length-1],keep:quiet&&!opens,left:!quiet||opens}}
  return {t:`Je n'ai pas compris « ${raw.trim().slice(0,60)} ». Essaie par exemple :`,help:1,bad:1}}

 /* plusieurs ordres dans une phrase : « éteins le salon et ferme les volets » */
 const VERB=/^(allume|eteins|ouvre|ferme|mets|met|lance|demarre|arrete|coupe|ajoute|rajoute|enleve|retire|monte|baisse|active|desactive|charge|affiche|montre|achete|regle|rendez-vous|rdv)\b/;
 const TMP=x=>x.replace(/[“”«»]/g,'').trim();
 function split(raw){const P=TMP(raw).split(/\s*(,(?!\d)|;|\bpuis\b|\bet\b)\s*/i),o=[P[0]];for(let i=1;i<P.length;i+=2){const sep=P[i],s=(P[i+1]||'').replace(/^(puis|et|ensuite)\s+/i,'');if(!s)continue;if(VERB.test(nz(s)))o.push(s);else o[o.length-1]+=(sep===','?', ':' et ')+s}return o.filter(x=>x.trim())}
 function exec(raw){const t=nz(raw);
  if(wait){const f=wait;wait=null;if(/^(oui|ok|vas-y|yes|ouais|go|confirme|d'accord)\b/.test(t))return {t:f()};if(/^(non|annule|laisse|stop|pas)\b/.test(t))return {t:"D'accord, je ne touche à rien."}}
  else if(/^(oui|non|ok)$/.test(t))return {t:"Je t'écoute, qu'est-ce que je fais ?"};
  const R=split(raw).slice(0,6).map(p=>{try{return one(p)}catch(e){console.error(e);return {t:"Cet ordre n'a pas marché, rien d'autre n'a changé.",bad:1}}}).filter(Boolean);
  if(!R.length)return null;return Object.assign({},...R,{t:R.map(r=>r.t).join(' '),demo:R.some(r=>r.demo)})}

 /* ---- voix (synthèse du navigateur) ---- */
 let mute=store.get('jv-mute',false),talkT=0;
 const talking=on=>{document.body.classList.toggle('jx-talk',on);TB().radio?.duck?.(on)};
 function speak(t){if(mute||!('speechSynthesis' in window))return;const S=speechSynthesis;S.cancel();
  const u=new SpeechSynthesisUtterance(t.replace(/«|»/g,'').replace(/°/g,' degrés').replace(/…/g,'')),V=S.getVoices().filter(v=>/^fr/i.test(v.lang));
  const v=V.find(v=>/fr[-_]FR/i.test(v.lang)&&/henri|paul|thomas|nicolas|claude|antoine|guillaume|male/i.test(v.name)&&!/female/i.test(v.name))||V.find(v=>/fr[-_]FR/i.test(v.lang))||V[0];
  u.lang='fr-FR';if(v)u.voice=v;u.pitch=.85;u.rate=1.05;u.onstart=()=>talking(true);u.onend=u.onerror=()=>{clearTimeout(talkT);talking(false)};clearTimeout(talkT);talkT=setTimeout(()=>talking(false),2500+t.length*95);S.speak(u)}
 try{speechSynthesis.getVoices()}catch(e){}

 /* ---- console ---- */
 const X=document.createElement('div');X.className='jx';X.id='jx';X.hidden=true;
 X.innerHTML=`<div class="jx-card" role="dialog" aria-modal="true" aria-label="Jarvis"><div class="jx-head"><div class="jx-orb" aria-hidden="true"><i></i><i></i><i></i><b></b></div><div class="jx-t"><b>JARVIS</b><small id="jx-st">À tes ordres</small></div>
  <button type="button" class="jx-b" id="jx-mute"></button><button type="button" class="jx-b" id="jx-x" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>
  <div class="jx-log" id="jx-log" aria-live="polite"></div><div class="jx-chips" id="jx-chips"></div>
  <form class="jx-f" id="jx-f"><input id="jx-i" type="text" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" maxlength="200" placeholder="Écris un ordre…" aria-label="Ordre pour Jarvis"><button type="submit" aria-label="Envoyer"><svg viewBox="0 0 24 24"><path d="M4 12h15M13 5.5 19.5 12 13 18.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form></div>`;
 document.body.appendChild(X);
 const I=$('#jx-i'),LG=$('#jx-log');let hist=store.get('jv-hist',[]),hi=-1;
 const chips=L=>{$('#jx-chips').innerHTML=L.map(c=>`<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')};
 const mUI=()=>{const b=$('#jx-mute');b.classList.toggle('off',mute);b.setAttribute('aria-label',mute?'Remettre la voix':'Couper la voix');b.innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${mute?'<path d="M16 9.5l5 5M21 9.5l-5 5"':'<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"'} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;$('#jx-st').textContent=mute?'À tes ordres (voix coupée)':'À tes ordres'};mUI();
 const line=(c,t,tag)=>{const d=document.createElement('div');d.className='jx-l '+c;d.textContent=t;if(tag){const s=document.createElement('small');s.textContent='Démo : maison pas encore branchée';d.appendChild(s)}LG.appendChild(d);while(LG.children.length>30)LG.firstChild.remove();LG.scrollTop=LG.scrollHeight};
 function send(raw){raw=raw.trim();if(!raw)return;line('me',raw);hist=[raw,...hist.filter(x=>x!==raw)].slice(0,20);store.set('jv-hist',hist);hi=-1;I.value='';
  const r=exec(raw);if(!r)return;line('jv'+(r.bad?' bad':''),r.t,r.demo);speak(r.t);window.hudPulse?.();chips(r.chips||(r.help?HELP:sug()));
  if(r.tv){close(()=>TB().tv.open(r.tv===true?null:r.tv));return}
  if(r.go!=null){TB().toast?.(r.t);close(()=>TB().nav(r.go));return}
  if(r.left)TB().toast?.(r.t);
  if(r.close)setTimeout(()=>close(),900)}
 const sug=()=>{const h=new Date().getHours(),L=['Fais-moi le point'];L.push(lightsOn()?'Éteins tout':'Allume le salon');L.push(TB().radio?.on()?'Éteins la radio':'Mets la radio');L.push('Ajoute un panier de bois');L.push(h>=20||h<5?'Bonne nuit':h<11?'Je pars':'Je rentre');L.push('Aide');return L};
 function open(){if(!X.hidden){I.focus();return}X.hidden=false;TB().ov?.push('jarvis');if(!LG.children.length)line('jv',"Je t'écoute. Écris ce que je dois faire.");chips(sug());LG.scrollTop=LG.scrollHeight;I.focus()}
 function close(then){if(X.hidden){then&&then();return}if(TB().ov)TB().ov.close('jarvis',then);else{X.hidden=true;then&&then()}}
 if(TB().ov)TB().ov.add('jarvis',()=>{X.hidden=true;I.blur()},()=>!X.hidden);
 $('#jx-f').addEventListener('submit',e=>{e.preventDefault();send(I.value)});
 $('#jx-chips').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)send(b.dataset.c)});
 $('#jx-x').addEventListener('click',()=>close());X.addEventListener('click',e=>{if(e.target===X)close()});
 $('#jx-mute').addEventListener('click',()=>{mute=!mute;store.set('jv-mute',mute);if(mute){try{speechSynthesis.cancel()}catch(e){}talking(false)}mUI()});
 I.addEventListener('keydown',e=>{if(e.key==='ArrowUp'&&hist.length){e.preventDefault();hi=Math.min(hist.length-1,hi+1);I.value=hist[hi]}else if(e.key==='ArrowDown'){e.preventDefault();hi=Math.max(-1,hi-1);I.value=hi<0?'':hist[hi]}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!X.hidden){e.preventDefault();close()}else if((e.key==='j'||e.key==='k')&&(e.ctrlKey||e.metaKey)){e.preventDefault();open()}});
 document.addEventListener('click',e=>{if(e.target.closest('[data-jx]')&&!document.body.classList.contains('editing')){e.preventDefault();open()}});
 window.jarvis={exec,open};
}

/* =====================================================================
   RÉACTEUR HOLOGRAPHIQUE de l'accueil (dessin sur canevas, 30 images/s maxi)
   ===================================================================== */
{let cv=null,cx=null,W=0,Hh=0,D=1,LY=[],PT=[],last=0,t0=performance.now(),talk=0,pulse=0,batt=0;
 const TAU=Math.PI*2,CY='111,233,255',AM='255,180,84';
 /* anneaux fixes dessinés une seule fois, puis simplement tournés */
 function layer(R,fn){const c=document.createElement('canvas'),s=Math.ceil((R+6)*2*D);c.width=c.height=s;const g=c.getContext('2d');g.scale(D,D);g.translate(R+6,R+6);g.strokeStyle=`rgb(${CY})`;g.fillStyle=`rgb(${CY})`;fn(g,R);return {c,s:(R+6)*2}}
 const arc=(g,r,a,b,w,o)=>{g.globalAlpha=o;g.lineWidth=w;g.beginPath();g.arc(0,0,r,a,b);g.stroke()};
 const ticks=(g,r,n,l,every,L,o)=>{for(let i=0;i<n;i++){const big=i%every===0,a=i/n*TAU,c=Math.cos(a),s=Math.sin(a),e=big?L:l;g.globalAlpha=big?o:o*.5;g.lineWidth=big?1.8:1;g.beginPath();g.moveTo(c*r,s*r);g.lineTo(c*(r-e),s*(r-e));g.stroke()}};
 function build(){const r=Math.min(W*.37,Hh*.46);LY=[
   {...layer(r,(g,R)=>{arc(g,R,0,TAU,1,.35);ticks(g,R,120,5,10,11,.8)}),v:.012},
   {...layer(r*.9,(g,R)=>{for(const [a,b] of [[.1,1.25],[1.7,2.1],[2.5,3.9],[4.3,4.6],[5,6]])arc(g,R-4,a,b,7,.42);arc(g,R-12,0,TAU,.8,.3)}),v:-.09},
   {...layer(r*.77,(g,R)=>{arc(g,R,.4,2.6,2,.95);arc(g,R,3.5,5.7,2,.95);for(const a of [.4,2.6,3.5,5.7]){g.globalAlpha=1;g.beginPath();g.arc(Math.cos(a)*R,Math.sin(a)*R,3.2,0,TAU);g.fill()}ticks(g,R-7,60,4,5,8,.6)}),v:.2},
   {...layer(r*.62,(g,R)=>{for(let i=0;i<24;i++)if(i%6!==5)arc(g,R-3,i/24*TAU+.03,(i+1)/24*TAU-.03,5,.55)}),v:-.14}];
  LY.r=r;const n=230;PT=Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,q=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*q,y,Math.sin(a)*q]})}
 function size(){const s=cv.parentElement;W=s.clientWidth;Hh=s.clientHeight;if(!W||!Hh)return;D=Math.min(1.75,devicePixelRatio||1);cv.width=Math.round(W*D);cv.height=Math.round(Hh*D);build()}
 function draw(now){const t=(now-t0)/1000,al=!!H.alarm,C=al?'255,120,100':CY,X=W/2,Y=Hh/2,r=LY.r,boot=RM?1:Math.min(1,t/1.4),k=1-Math.pow(1-boot,3);
  cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,Hh);
  talk+=((document.body.classList.contains('jx-talk')?1:0)-talk)*.2;pulse*=.93;
  /* traits vers les quatre mesures */
  cx.strokeStyle=`rgba(${CY},.5)`;cx.fillStyle=`rgb(${CY})`;cx.lineWidth=1;const sd=[[-1,-1,62],[1,-1,62],[-1,1,Hh-64],[1,1,Hh-64]];
  for(const [sx,sy,y] of sd){const xe=X+sx*(W/2),xi=X+sx*(W/2-108*k),a=Math.atan2(sy,sx*1.15),px=X+Math.cos(a)*(r+5),py=Y+Math.sin(a)*(r+5);cx.beginPath();cx.moveTo(xe,y);cx.lineTo(xi,y);cx.lineTo(xi+(px-xi)*k,y+(py-y)*k);cx.stroke();cx.beginPath();cx.arc(px,py,2.4*k,0,TAU);cx.fill()}
  /* halo */
  const g=cx.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,`rgba(${C},${.34+talk*.2+pulse*.3})`);g.addColorStop(.45,`rgba(${C},.09)`);g.addColorStop(1,`rgba(${C},0)`);cx.globalAlpha=k;cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,r,0,TAU);cx.fill();
  LY.forEach((l,i)=>{const kk=Math.max(0,Math.min(1,k*1.6-i*.15));if(!kk)return;cx.save();cx.translate(X,Y);cx.rotate(t*l.v*(1+talk*2)+(1-kk)*2.5);cx.scale(kk,kk);cx.globalAlpha=kk;cx.drawImage(l.c,-l.s/2,-l.s/2,l.s,l.s);cx.restore()});
  /* batterie de la maison : arc ambre si elle est basse */
  const p=E?E.socp/100:0;batt+=(p-batt)*.06;cx.globalAlpha=k;cx.strokeStyle=`rgb(${p<.2?AM:C})`;cx.lineWidth=4;cx.lineCap='round';cx.beginPath();cx.arc(X,Y,r*.695,-Math.PI/2,-Math.PI/2+TAU*Math.max(.001,batt)*k);cx.stroke();cx.lineCap='butt';
  /* onde : calme au repos, vive quand Jarvis parle */
  const R0=r*.5,am=r*(.012+.075*talk+.05*pulse);cx.strokeStyle=`rgba(${C},.9)`;cx.lineWidth=1.6;cx.beginPath();for(let i=0;i<=120;i++){const a=i/120*TAU,q=R0+am*(Math.sin(a*8+t*6)*.6+Math.sin(a*13-t*9)*.4+Math.sin(a*3+t*2.4)*.5);const x=X+Math.cos(a)*q,y=Y+Math.sin(a)*q;i?cx.lineTo(x,y):cx.moveTo(x,y)}cx.stroke();
  /* globe de points */
  const Rg=r*.4*k*(1+talk*.05*Math.sin(t*14)+pulse*.12),ca=Math.cos(t*.35),sa=Math.sin(t*.35),ct=Math.cos(.4),st=Math.sin(.4);cx.fillStyle=`rgb(${C})`;
  for(const [x,y,z] of PT){const x1=x*ca+z*sa,z1=z*ca-x*sa,y2=y*ct-z1*st,z2=y*st+z1*ct,o=(z2+1)/2;cx.globalAlpha=(.12+o*.88)*k;const s=.7+o*1.7;cx.fillRect(X+x1*Rg-s/2,Y+y2*Rg-s/2,s,s)}
  cx.globalAlpha=1}
 function loop(now){requestAnimationFrame(loop);if(now-last<32||document.hidden)return;const c=document.getElementById('hc');if(!c)return;
  if(c!==cv){cv=c;cx=c.getContext('2d');size();new ResizeObserver(size).observe(c.parentElement);t0=now}
  if(curPg()!=='home'||!W||(RM&&last))return;last=now;draw(now)}
 requestAnimationFrame(loop);if(RM)setInterval(()=>{if(W&&curPg()==='home')draw(performance.now()+5000)},5000);
 window.hudPulse=()=>{pulse=1}}
/* =====================================================================
   démarrage + rafraîchissements
   ===================================================================== */
function curPg(){const pg=$('#pager');if(!pg)return '';const i=Math.round(pg.scrollLeft/Math.max(1,pg.clientWidth));return pg.children[i]?.dataset.page||''}
let labOk=false,radOk=false;
function onPage(){const k=curPg();
 if(k==='labo'&&!labOk){labOk=true;lbRun()}
 if(k==='radar'&&!radOk){radOk=true;loadRadar()}
 if(k==='energie')tickEnergy();
 if(k==='bourse')window.__bxOpen&&window.__bxOpen()}
renderScenes();renderHome();renderSetup();renderLbBar();renderLbTabs();renderCats();renderScope();
E=simDay();renderCore();loadSun().catch(()=>{}).then(()=>{tickEnergy();renderClim()});
let pgT;$('#pager')?.addEventListener('scroll',()=>{clearTimeout(pgT);pgT=setTimeout(onPage,180)},{passive:true});
setTimeout(onPage,300);
setInterval(()=>{if(document.hidden)return;tickHome();tickEnergy();if(curPg()==='maison'){renderPlan();if(!document.activeElement?.closest('#mz-clim'))renderClim();const r=room(selRoom),sb=$('#mz-room-t .jv-sub');if(sb&&r.t!=null)sb.textContent=f1(r.t)+' °C'}},6000);
setInterval(()=>{loadSun().then(()=>tickEnergy())},20*60e3);
document.addEventListener('jv-amb',e=>{AFromApp=true;AK='';setAmb(e.detail)});
