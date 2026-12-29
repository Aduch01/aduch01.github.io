/* Le Tableau v93 — J.A.R.V.I.S. : assistant personnel qui tourne sur l'appareil (inspiré d'OpenJarvis).
   Il comprend des phrases simples, répond avec les vraies données de l'app (météo, agenda, repas, courses,
   maison, énergie, bois), fait un briefing, surveille et prévient tout seul, et peut agir (lumières, volets,
   alarme, scènes, minuteurs, calculs, conversions d'atelier). Rien n'est envoyé sur internet. */
import {cerveau,maVoix,voixSuivante} from './cerveau.js?v=94';
import {globe} from './globe.js?v=94';
import {noyau} from './noyau.js?v=94';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const TB=()=>window.TB||{},JV=()=>window.JV||null,BO=()=>window.JV_BOIS||null;
const fr1=n=>(Math.round(n*10)/10).toLocaleString('fr-FR');
const hm=d=>d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const isoD=o=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let NAME=store.get('jvx-name','Alex'),LAST=null;
let VOICE=store.get('jvx-voice',true);
const DEMO='<small class="jx-demo">Démo : maison pas encore branchée</small>';
const B0=cerveau({wx:()=>TB().wx&&TB().wx(),home:JV,setName:n=>{NAME=n;store.set('jvx-name',n)},lastReply:()=>LAST});

/* ---------------- interface ---------------- */
const W=document.createElement('div');W.id='jvx';W.hidden=true;W.setAttribute('role','dialog');W.setAttribute('aria-label','Jarvis');
W.innerHTML=`<div class="jx-grid" aria-hidden="true"></div>
<header class="jx-top"><div class="jx-id"><b>J.A.R.V.I.S.</b><small id="jx-stat">En ligne</small></div>
 <div class="jx-tbtn"><button type="button" class="jx-b jx-wake" data-wake aria-pressed="false">Mains libres</button><button type="button" id="jx-brief" class="jx-b">⚡ Briefing</button><button type="button" id="jx-vx" class="jx-b" title="Changer de voix">Voix</button><button type="button" id="jx-voice" class="jx-b" aria-pressed="true">🔊</button><button type="button" id="jx-x" class="jx-b jx-close" aria-label="Fermer">✕</button></div></header>
<div class="jx-main">
 <aside class="jx-side">
  <div class="jx-reactor" id="jx-reactor" aria-hidden="true"><canvas id="jx-globe"></canvas>
   <div class="jx-timers" id="jx-timers"></div></div>
  <div class="jx-alerts"><h3>Surveillance <span id="jx-acount"></span></h3><div id="jx-alerts"></div></div>
 </aside>
 <section class="jx-chat"><div class="jx-log" id="jx-log" aria-live="polite"></div>
  <div class="jx-chips" id="jx-chips"></div>
  <form class="jx-in" id="jx-form" autocomplete="off"><span class="jx-prompt">›</span><input id="jx-q" type="text" placeholder="Demande-moi quelque chose…" maxlength="160" enterkeyhint="send"><button type="button" class="jx-mic" data-mic aria-label="Parler à Jarvis"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M8.500 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button type="submit" class="jx-send" aria-label="Envoyer">➤</button></form>
 </section>
</div>`;
document.body.appendChild(W);
const LOG=$('#jx-log');
{const c=$('#jx-globe'),o={visible:()=>!W.hidden,alarme:()=>JV()?.H.alarm};noyau(c,o)||globe(c,o)}

function openJ(brief,quiet){if(!W.hidden)return;W.hidden=false;TB().ovOpen&&TB().ovOpen();document.body.classList.add('jx-open');renderAlerts();renderChips();
 const today=isoD(0);if(quiet){}else if(brief||store.get('jvx-last','')!==today){store.set('jvx-last',today);briefing()}else if(!LOG.children.length)reply(greet()+' Que puis-je faire pour toi ?');
 setTimeout(()=>{if(matchMedia('(pointer:fine)').matches)$('#jx-q').focus()},350)}
function closeJ(){if(W.hidden)return;try{speechSynthesis.cancel()}catch(e){}document.body.classList.remove('jx-talk');if(TB().ovClose)TB().ovClose();else W.hidden=true}
new MutationObserver(()=>{document.body.classList.toggle('jx-open',!W.hidden);if(W.hidden)try{speechSynthesis.cancel()}catch(e){}}).observe(W,{attributes:true,attributeFilter:['hidden']});
$('#jx-x').addEventListener('click',closeJ);
$('#jx-brief').addEventListener('click',()=>briefing());
const vb=$('#jx-voice');const vUI=()=>{vb.textContent=VOICE?'🔊':'🔇';vb.setAttribute('aria-pressed',VOICE);vb.title=VOICE?'Jarvis parle':'Jarvis muet'};vUI();
vb.addEventListener('click',()=>{VOICE=!VOICE;store.set('jvx-voice',VOICE);vUI();if(!VOICE)try{speechSynthesis.cancel()}catch(e){}});
function autreVoix(){const x=voixSuivante();if(!x){reply('Aucune voix française sur cet appareil.');return}reply(x.seule?"Je n'ai qu'une voix française sur cet appareil.":'Voici ma nouvelle voix. Elle te convient ?')}
$('#jx-vx').addEventListener('click',autreVoix);
/* toucher le réacteur coupe la parole à Jarvis */
$('#jx-reactor').addEventListener('click',()=>{try{speechSynthesis.cancel()}catch(e){}});
document.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea,select'))return;if(e.key==='j'||e.key==='J'){if(W.hidden)openJ();}if(e.key==='Escape'&&!W.hidden){e.stopPropagation();closeJ()}},true);
/* le réacteur et la barre d'ordre de l'accueil ouvrent Jarvis */
document.addEventListener('click',e=>{if(!e.target.closest?.('[data-jx]')||document.body.classList.contains('editing'))return;e.preventDefault();e.stopPropagation();openJ();$('#jx-q').focus()},true);

/* ---------------- dialogue ---------------- */
function line(who,html,cls=''){const d=document.createElement('div');d.className='jx-l '+who+' '+cls;d.innerHTML=html;LOG.appendChild(d);while(LOG.children.length>60)LOG.firstChild.remove();LOG.scrollTop=LOG.scrollHeight;return d}
let speakT,speakN=0;
/* phrase par phrase : certains navigateurs coupent les textes longs */
function speak(t){const id=++speakN;clearTimeout(speak.t);if(!VOICE||W.hidden||!window.speechSynthesis){setTimeout(()=>document.dispatchEvent(new Event('jv-spoken')),900);return}
 try{speechSynthesis.cancel();const P=t.replace(/[•·›«»]/g,' ').replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+/).filter(x=>/[\p{L}\d]/u.test(x)),v=maVoix(),R=$('#jx-reactor');
  const tk=on=>{if(id!==speakN)return;R.classList.toggle('talk',on);if(on===document.body.classList.contains('jx-talk'))return;document.body.classList.toggle('jx-talk',on);window.tableau?.radio.duck(on);if(!on)document.dispatchEvent(new Event('jv-spoken'))};
  if(!P.length){tk(false);return}
  speak.t=setTimeout(()=>tk(false),3500+t.length*110);
  P.forEach((x,i)=>{const u=new SpeechSynthesisUtterance(x);u.lang='fr-FR';u.rate=1.04;u.pitch=.95;if(v)u.voice=v;
   u.onstart=()=>tk(true);u.onerror=()=>{clearTimeout(speak.t);tk(false)};if(i===P.length-1)u.onend=()=>{clearTimeout(speak.t);tk(false)};speechSynthesis.speak(u)})}catch(e){}}
/* réponse de Jarvis : texte qui s'écrit, réacteur qui pulse, voix */
function reply(text,opts={}){LAST=text;const d=line('jx-a','<span class="jx-tag">JARVIS</span><div class="jx-txt"></div>'+(opts.acts?`<div class="jx-acts">${opts.acts.map((a,i)=>`<button type="button" class="jx-act" data-ai="${i}">${esc(a[0])}</button>`).join('')}</div>`:''));
 const T=d.querySelector('.jx-txt'),R=$('#jx-reactor');R.classList.add('think');const parts=Array.isArray(text)?text:[text];
 if(opts.acts)d.querySelector('.jx-acts').addEventListener('click',e=>{const b=e.target.closest('[data-ai]');if(!b)return;const a=opts.acts[+b.dataset.ai];b.disabled=true;a[1]()});
 const full=parts.map(p=>`<p>${p}</p>`).join('');const plain=parts.map(p=>p.replace(/<small class="jx-demo">.*?<\/small>/g,'').replace(/<[^>]+>/g,'')).join(' ').replace(/°C?/g,' degrés').replace(/kWh/g,'kilowattheures').replace(/km\/h/g,'kilomètres heure').replace(/\p{Extended_Pictographic}\uFE0F?/gu,'');
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){T.innerHTML=full;R.classList.remove('think');speak(plain);return}
 let i=0;const tmp=document.createElement('div');tmp.innerHTML=full;const txt=tmp.textContent;T.classList.add('typing');
 clearInterval(speakT);const step=Math.max(1,Math.round(txt.length/60));
 speakT=setInterval(()=>{i+=step;if(i>=txt.length){clearInterval(speakT);T.innerHTML=full;T.classList.remove('typing');R.classList.remove('think');LOG.scrollTop=LOG.scrollHeight;return}T.textContent=txt.slice(0,i);LOG.scrollTop=LOG.scrollHeight},16);
 speak(plain)}
$('#jx-form').addEventListener('submit',e=>{e.preventDefault();const q=$('#jx-q').value.trim();if(!q)return;$('#jx-q').value='';ask(q)});
$('#jx-chips').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b)ask(b.dataset.q)});
const J0=()=>JV()?.lightsOn()>0;
function renderChips(){const h=new Date().getHours(),L=['Briefing',J0()?'Éteins tout':'Allume le salon à 40 %','Chauffage à 20',window.tableau?.radio.on()?'Éteins la radio':'Mets Nostalgie','Ajoute un panier de bois','Météo demain','Minuteur 10 min','15 Nm en lb.ft'];
 if(h>=21||h<5)L.splice(1,0,'Bonne nuit');if(h>=15&&h<21)L.splice(1,0,'On mange quoi ce soir ?');
 $('#jx-chips').innerHTML=L.slice(0,8).map(q=>`<button type="button" class="jx-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}

/* ordres (jarvis.js) : tout ce qui agit passe d'abord par là ; le reste (briefing, météo, calculs, conversions, énergie) par think() */
const DOC=/^(briefing|resume|recap|rapport|quoi de neuf|fais (le|un|moi)|le point|point du jour|salut|bonjour|bonsoir|hello|yo+\b|coucou|hey|merci|super|parfait|top|genial|aide|help)|qui es[- ]tu|que sais[- ]tu|\b(minuteurs?|timer|chrono|compte a rebours|rappelle[- ]moi|previens[- ]moi)\b|^-?\d.*\b(en|vers)\b|\d\s*[a-z°.\/]+\s+(en|vers)\s+[a-z°.\/ -]+\??$|^(calcul|combien (font|fait|ca fait))|^[\d(][\d\s+*x×÷\/().,-]*$|\d\s*%\s*de\s*\d|\b(meteo|pleuvoir|pleut|pluie|vent|gel|geler|parapluie|alertes?|surveillance|probleme|tout va bien|statut|batterie|solaire|production|consommation)\b|\bquel temps\b|\bon mange\b|^(ma |la )?liste( de courses)?$|\bau menu\b/;
function orders(q,t,all){if(!window.jarvis||(!all&&DOC.test(t)&&!window.jarvis.waiting()&&!/^(ouvre|affiche|montre|va)\b|\b(rendez[- ]vous|rdv|chauffage|zoe)\b/.test(t)))return null;
 const r=window.jarvis.exec(q);if(!r||r.bad)return null;
 const o={t:[esc(r.t)+(r.demo?'<small class="jx-demo">Démo : maison pas encore branchée</small>':'')]};
 if(r.chips)o.acts=r.chips.map(c=>[c,()=>ask(c)]);
 if(r.tv){TB().toast?.(r.t,true);window.tableau.tv.open(r.tv===true?null:r.tv)}
 else if(r.go!=null){TB().toast?.(r.t,true);TB().nav(r.go)}
 else if(r.left)TB().toast?.(r.t,true);else if(r.close)setTimeout(closeJ,900);
 return o}
/* cherche une réponse avec tout ce que l'app sait faire ; null si rien n'a compris */
function solve(q){const t=N(q);let r=null;
 try{r=orders(q,t)||think(t,q)||orders(q,t,true)}catch(err){return {t:'Petit souci de calcul de mon côté : '+esc(err.message)}}
 if(r)return r;
 /* « mets … » sans parler de liste : ne pas l'ajouter aux courses par erreur */
 if(/^(mets?|prends?)\b/.test(t)&&!/\b(liste|courses)\b/.test(t))return null;
 /* sinon, on passe la demande au reste de l'app (courses, agenda, recettes, radio, télé, navigation) */
 let said=null;const L=ev=>{said=ev.detail};document.addEventListener('tb-say',L);window.__jvQuiet=true;window.__jvNoNav=!/^(ouvre|affiche|montre|va |aller|lance|mets|regarde|ecoute|passe)/.test(t);const p0=TB().page&&TB().page();
 try{TB().handle&&TB().handle(q)}catch(e){}
 window.__jvQuiet=false;window.__jvNoNav=false;document.removeEventListener('tb-say',L);
 if(!said||/n'ai pas compris/.test(said))return null;
 const p1=TB().page&&TB().page();return {t:esc(said),moved:p1!==p0}}
const avec=(r,dit)=>dit&&r.t?{...r,t:[...(Array.isArray(r.t)?r.t:[r.t]),'<small class="jx-demo">Compris : '+esc(dit)+'</small>']}:r;
function ask(q){line('jx-u',esc(q));setTimeout(renderAlerts,700);
 if(/^(change|changer|autre) (de |la )?voix$/.test(N(q).replace(/[.!?]+$/,''))){autreVoix();return}
 if(window.jarvis?.waiting()){const r=solve(q);if(r){reply(r.t,r);return}}
 const b=B0.before(q);
 if(b.r){if(!b.r.skip)reply(...(x=>[x.t,x])(avec(b.r.demo?{...b.r,t:[b.r.t,DEMO]}:b.r,b.r.dit)));return}
 let u=b.q,dit=b.dit,r=solve(u);
 if(!r){const f=B0.fix(u);if(f&&(r=solve(f))){u=f;dit=f}}
 if(!r)r=B0.recall(q);
 B0.after(r?u:q,!!r);
 if(!r){reply(["Je n'ai pas bien saisi. Tu voulais peut-être :"],{acts:B0.suggest(q).map(x=>[x,()=>ask(x)])});return}
 if(!r.skip)reply(...(x=>[x.t,x])(avec(r,dit)));
 if(r.moved)setTimeout(closeJ,1600)}

/* ---------------- compréhension ---------------- */
const greet=()=>{const h=new Date().getHours();return (h<5?'Bonsoir':h<12?'Bonjour':h<18?'Bon après-midi':'Bonsoir')+' '+NAME+'.'};
function think(t,raw){let m;
 if(/^(briefing|resume|recap|quoi de neuf|point du jour|rapport|fais (le|un) point)/.test(t)){briefing(true);return {t:null,skip:1}}
 if(/^(salut|bonjour|bonsoir|hello|yo+|coucou|hey)\b/.test(t))return {t:greet()+' Tous les systèmes sont opérationnels. Que puis-je faire pour toi ?'};
 if(/^(merci|super|parfait|top|genial)/.test(t))return {t:'À ton service, '+NAME+'.'};
 if(/(qui es[- ]tu|t'es qui|tu es qui|que sais[- ]tu faire|aide|help|tu sers a quoi)/.test(t))return {t:['Je suis J.A.R.V.I.S., l\'assistant du Tableau. Je tourne ici, sur l\'appareil : tes données restent ici. Avec Firefox, ta voix aussi est comprise ici même ; avec Chrome, elle passe par Internet.','Je connais la météo, l\'agenda, les repas, les courses, la maison, l\'énergie et le bois. Je peux allumer ou éteindre, ouvrir les volets, lancer une scène, poser un minuteur, calculer et convertir des unités d\'atelier (couples, pressions, longueurs).']};
 if(/\b(quelle heure|l'heure)\b/.test(t))return {t:'Il est '+hm(new Date()).replace(':',' h ')+'.'};
 if(/\b(quel jour|quelle date|on est le combien)\b/.test(t))return {t:'Nous sommes '+new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.'};
 /* minuteurs */
 if(m=t.match(/(?:minuteur|timer|chrono|compte a rebours|rappelle[- ]moi dans|previens[- ]moi dans)\s*(?:de\s*)?(\d+(?:[.,]\d+)?)\s*(h|heures?|min(?:utes?)?|mn|s(?:ec(?:ondes?)?)?)\b(?:\s*(?:pour|de)?\s*(.+))?/)){
  const n=parseFloat(m[1].replace(',','.')),u=m[2][0],sec=Math.round(u==='h'?n*3600:u==='s'?n:n*60);if(!sec)return null;const lr=raw.match(/\b(?:pour|de)\s+(?!\d)(.+)$/i),lab=(lr?lr[1]:'').trim();addTimer(sec,lab);
  return {t:'Minuteur lancé : '+fmtDur(sec)+(lab?' pour '+esc(lab):'')+'. Je te préviens à la fin.'}}
 if(/\b(annule|stoppe|arrete)\b.*\b(minuteurs?|timers?)\b/.test(t)){TM.length=0;renderTimers();return {t:'Tous les minuteurs sont annulés.'}}
 /* conversions d'atelier */
 if(m=t.match(/(-?\d+(?:[.,]\d+)?)\s*([a-z°.\/ -]+?)\s+(?:en|vers|=|to)\s+([a-z°.\/ -]+?)\s*\??$/)){const c=conv(parseFloat(m[1].replace(',','.')),m[2],m[3]);if(c)return {t:c}}
 /* calculs */
 if(m=t.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:de|of)\s*(\d+(?:[.,]\d+)?)/)){const r=parseFloat(m[1].replace(',','.'))*parseFloat(m[2].replace(',','.'))/100;return {t:esc(m[1])+' % de '+esc(m[2])+' = <b>'+fr1(r)+'</b>'}}
 {const e=t.replace(/^(combien (font|fait|ca fait)|calcule|calcul|ca fait|=)\s*/,'').replace(/\bfois\b|x|×/g,'*').replace(/\bdivise par\b|÷/g,'/').replace(/\bplus\b/g,'+').replace(/\bmoins\b/g,'-').replace(/,/g,'.').replace(/\s/g,'').replace(/\?$/,'');
  if(/^[0-9+\-*/().]+$/.test(e)&&/\d[+\-*/]/.test(e)){const v=Function('"use strict";return ('+e+')')();if(isFinite(v))return {t:esc(e.replace(/\*/g,'×'))+' = <b>'+(Math.round(v*1e6)/1e6).toLocaleString('fr-FR')+'</b>'}}}
 /* maison */
 const J=JV();
 if(J&&(m=t.match(/^(allume|eteins|eteint|etein|coupe|ferme|ouvre|monte|baisse|descends?)\s+(?:moi\s+)?(?:la |les |le |l')?(lumieres?|lampes?|eclairage|volets?|tout|partout)?\s*(?:du |de la |de l'|des |dans (?:le |la |l')?|au |a la |le |la |l')?\s*(.*)$/))){
  const verb=m[1],what=m[2]||'',where=(m[3]||'').replace(/\b(svp|stp|s'il te plait)\b/,'').trim();
  const shut=/volet/.test(what)||/^(monte|baisse|descends?)$/.test(verb)||(/^(ferme|ouvre)$/.test(verb)&&!/lumi|lamp|eclai/.test(what));
  const R=J.H.rooms,rm=where?R.find(r=>N(r.n).includes(where.replace(/s$/,''))||where.includes(N(r.n).split(' ')[0])):null,all=!rm&&(/tout|partout/.test(what+where)||!where);
  if(where&&!rm&&!/tout|partout|maison/.test(where)){if(!/lumi|lamp|eclai|volet/.test(what))return null;return {t:'Je ne trouve pas la pièce « '+esc(where)+' ». Pièces connues : '+R.map(r=>r.n).join(', ')+'.'}}
  if(!where&&!what)return null;
  const targets=rm?[rm]:R;
  if(shut){const pos=/^(ouvre|monte)$/.test(verb)?100:0;let n=0;for(const r of targets)for(const d of r.dev)if(d.k==='shutter'){d.pos=pos;n++}J.saveH();J.logIt('Volets '+(pos?'ouverts':'fermés')+' par Jarvis');J.renderHome();
   return {t:n?`${n} volet${n>1?'s':''} ${pos?'ouvert':'fermé'}${n>1?'s':''}${rm?' ('+esc(rm.n)+')':''}.`:'Aucun volet à cet endroit.'}}
  const on=/^allume$/.test(verb);for(const r of targets)J.setRoomLights(r,on);
  return {t:(on?'Lumières allumées':'Lumières éteintes')+(rm?' : '+esc(rm.n.toLowerCase()):all?' dans toute la maison':'')+'. '+J.lightsOn()+' lumière'+(J.lightsOn()>1?'s':'')+' allumée'+(J.lightsOn()>1?'s':'')+' au total.'}}
 if(J&&/\b(lumieres?|lampes?)\b.*\b(allumees?|qui sont)\b|\bqu.?est.?ce qui est allume\b/.test(t)){const L=J.allDev().filter(d=>d.k==='light'&&d.on);return {t:L.length?L.length+' lumière'+(L.length>1?'s':'')+' allumée'+(L.length>1?'s':'')+' : '+L.map(d=>esc(d.n)+' ('+esc(d.room.n.toLowerCase())+')').join(', ')+'.':'Toutes les lumières sont éteintes.',acts:L.length?[['Tout éteindre',()=>ask('éteins tout')]]:null}}
 if(J&&/\balarme\b/.test(t)){const on=/\b(active|mets|arme|enclenche|allume)\b/.test(t)&&!/desactive/.test(t),off=/\b(desactive|coupe|enleve|eteins)\b/.test(t);
  if(on||off){J.H.alarm=on;J.saveH();J.logIt('Alarme '+(on?'activée':'désactivée')+' par Jarvis');J.renderHome();return {t:on?'Alarme activée. Je surveille la maison.':'Alarme désactivée.'}}
  return {t:J.H.alarm?'L\'alarme est activée.':'L\'alarme est désactivée.',acts:[[J.H.alarm?'Désactiver':'Activer',()=>ask(J.H.alarm?'désactive l\'alarme':'active l\'alarme')]]}}
 if(J){const sc=[['depart',/\b(je pars|depart|on sort|je m'en vais)\b/],['retour',/\b(je rentre|retour|me voila|je suis la)\b/],['nuit',/\b(bonne nuit|au lit|je vais (me )?coucher|mode nuit)\b/]].find(([,re])=>re.test(t));
  if(sc){const S=J.SCENES.find(x=>x[0]===sc[0]);if(S){S[3]();J.saveH();J.logIt('Scène « '+S[1]+' » lancée par Jarvis');J.renderHome();
   const msg={depart:'Scène « Je pars » : lumières et prises coupées, alarme activée. Bonne route '+NAME+'.',retour:'Bienvenue à la maison. Chauffage à 20,5 °C, lumières du salon allumées, alarme coupée.',nuit:'Bonne nuit '+NAME+'. Lumières éteintes, volets fermés. Je veille.'}[sc[0]];return {t:msg}}}}
 if(J&&/\b(temperature|chauffage|il fait combien|fait-il chaud|fait-il froid)\b/.test(t)&&!/\b(dehors|exterieur|demain|meteo)\b/.test(t)){const rm=J.H.rooms.find(r=>t.includes(N(r.n)));
  if(rm&&rm.t!=null)return {t:esc(rm.n)+' : '+fr1(rm.t)+' °C.'};const w=TB().wx&&TB().wx();return {t:'Intérieur : '+fr1(J.insideAvg())+' °C en moyenne'+(J.H.heat?' (chauffage '+(J.H.heat.on?'en marche, consigne '+fr1(J.H.heat.set)+' °C':'coupé')+')':'')+'.'+(w&&w.actuelle!=null?' Dehors : '+w.actuelle+' °C.':'')}}
 /* énergie */
 if(J&&J.E&&/\b(batterie|energie|solaire|panneaux|production|produit|consommation|consomme|electricite|reseau)\b/.test(t)){const E=J.E;
  return {t:[`Batterie à <b>${Math.round(E.socp)} %</b>. Le soleil produit ${J.kW(E.pv)} en ce moment, la maison consomme ${J.kW(E.load)}.`,`Aujourd'hui : ${fr1(E.prod)} kWh produits, ${fr1(E.cons)} kWh consommés${E.imp!=null?', '+fr1(E.imp)+' kWh pris au réseau':''}.`+DEMO],acts:[['Voir l\'énergie',()=>{closeJ();TB().nav('energie')}]]}}
 /* bois */
 if(BO()&&/\b(bois|steres?|buches?|poele|cheminee)\b/.test(t)){const B=BO(),st=B.stock(),a7=B.a7(),j=a7>0?Math.round(st/a7):null;
  return {t:`Il reste <b>${fr1(st)} stères</b> de bois.`+(a7>0?` Au rythme de la semaine (${a7.toLocaleString('fr-FR',{maximumFractionDigits:2})} stère/jour), ça fait environ <b>${j} jours</b>.`:'')+(j!=null&&j<21?' Pense à recommander.':''),acts:[['Voir le bois',()=>{closeJ();TB().nav('bois')}]]}}
 /* météo (réponse détaillée, sans quitter Jarvis) */
 if(/\b(meteo|temps qu.?il|pleuvoir|pleut|pluie|neige|geler|gel|vent|rafales?|soleil|parapluie|froid dehors|temperature dehors|fera)\b/.test(t)){const w=TB().wx&&TB().wx();if(!w?.jours?.length)return {t:'Je n\'ai pas encore reçu la météo. Réessaie dans un instant.'};
  let i=/apres[- ]demain/.test(t)?2:/demain/.test(t)?1:0;const jn=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'].findIndex(x=>t.includes(x));
  if(jn>=0){const k=w.jours.findIndex((j,ix)=>ix>0&&new Date(j.date+'T12:00').getDay()===jn);if(k>0)i=k}
  const j=w.jours[i]||w.jours[0],q=i===0?'Aujourd\'hui':i===1?'Demain':new Date(j.date+'T12:00').toLocaleDateString('fr-FR',{weekday:'long'}).replace(/^./,c=>c.toUpperCase());
  const out=[`${q} à ${esc(w.ville)} : ${esc(j.cond.toLowerCase())}, de <b>${j.min}°</b> à <b>${j.max}°</b>, ${j.pluie} % de risque de pluie${j.mm?' ('+j.mm+' mm)':''}, vent ${j.vent} km/h.`];
  if(i===0&&w.actuelle!=null)out.push(`En ce moment : ${w.actuelle}°, ressenti ${w.ressenti}°${w.rafNow?', rafales à '+w.rafNow+' km/h':''}.`);
  if(i===0&&w.heures?.length){const r=w.heures.slice(0,12).find(h=>h.p>=60);if(r)out.push(`Pluie probable vers ${r.h} h (${r.p} %).`)}
  if(j.min<=0)out.push('⚠️ Gel prévu : pense à protéger la voiture et à rentrer une brassée de bois.');
  if(/parapluie/.test(t))out.push(j.pluie>=50?'Oui, prends un parapluie.':'Pas besoin de parapluie a priori.');
  return {t:out}}
 /* repas */
 if(/\b(on mange quoi|qu.?est.?ce qu.?on mange|menu|repas|diner|dejeuner)\b/.test(t)&&!/\b(ajoute|planifie)\b/.test(t)){const P=window.tableau?.parseDate(t),o=P?.found?Math.round((new Date(P.date+'T12:00')-new Date(isoD(0)+'T12:00'))/864e5):0,sl=/midi|dejeuner/.test(t)?'midi':'soir',v=TB().meal&&TB().meal(o,sl),Q=quand(isoD(o));
  return v?{t:`${Q[0].toUpperCase()+Q.slice(1)} ${sl} : <b>${esc(v)}</b>.`}:{t:`Rien de prévu pour ${o?Q:'ce'} ${sl}.`,acts:[['Planifier les repas',()=>{closeJ();TB().nav('repas')}]]}}
 /* agenda */
 if(/\b(agenda|rendez[- ]vous|rdv|planning|programme)\b/.test(t)&&!/\b(ajoute|cree|nouveau|mets|programme un)\b/.test(t)){const R=(TB().rdvs?TB().rdvs():[]).filter(a=>a.date>=isoD(0)).slice(0,5);
  return R.length?{t:['Prochains rendez-vous :',...R.map(a=>`• ${quand(a.date)}${a.heure?' à '+a.heure.replace(':','h'):''} — ${esc(a.title)}`)]}:{t:'Aucun rendez-vous à venir.'}}
 /* courses */
 if(/\b(courses|liste)\b/.test(t)&&!/^(ajoute|rajoute|mets|enleve|retire|vide)/.test(t)){const L=TB().cs?TB().cs():[];return L.length?{t:`${L.length} article${L.length>1?'s':''} sur la liste : ${L.slice(0,12).map(esc).join(', ')}${L.length>12?'…':''}.`,acts:[['Ouvrir la liste',()=>{closeJ();TB().nav('courses')}]]}:{t:'La liste de courses est vide.'}}
 /* surveillance */
 if(/\b(alertes?|surveillance|probleme|tout va bien|statut|etat)\b/.test(t)){const A=alerts();return {t:A.length?['Points d\'attention :',...A.map(a=>'• '+a.t)]:['Tout est en ordre. Aucun point d\'attention.']}}
 return null}
const quand=d=>d===isoD(0)?'aujourd\'hui':d===isoD(1)?'demain':new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});

/* conversions utiles à l'atelier et à la maison */
const U={km:['L',1000],kilometre:['L',1000],kilometres:['L',1000],m:['L',1],metre:['L',1],metres:['L',1],cm:['L',.01],mm:['L',.001],mile:['L',1609.344],miles:['L',1609.344],mi:['L',1609.344],
 pied:['L',.3048],pieds:['L',.3048],ft:['L',.3048],pouce:['L',.0254],pouces:['L',.0254],in:['L',.0254],'"':['L',.0254],yard:['L',.9144],
 kg:['M',1],kilo:['M',1],kilos:['M',1],g:['M',.001],gramme:['M',.001],grammes:['M',.001],lb:['M',.45359237],lbs:['M',.45359237],livre:['M',.45359237],livres:['M',.45359237],oz:['M',.0283495],once:['M',.0283495],onces:['M',.0283495],
 l:['V',1],litre:['V',1],litres:['V',1],ml:['V',.001],cl:['V',.01],gallon:['V',3.785411784],gallons:['V',3.785411784],gal:['V',3.785411784],cc:['V',.001],cm3:['V',.001],
 nm:['T',1],'n.m':['T',1],newtonmetre:['T',1],'lb.ft':['T',1.3558179],lbft:['T',1.3558179],'ft.lb':['T',1.3558179],ftlb:['T',1.3558179],'lb-ft':['T',1.3558179],'ft-lb':['T',1.3558179],'lb.in':['T',.112984829],lbin:['T',.112984829],kgm:['T',9.80665],'kg.m':['T',9.80665],mkg:['T',9.80665],
 bar:['P',100000],bars:['P',100000],psi:['P',6894.757],kpa:['P',1000],pa:['P',1],atm:['P',101325],
 ch:['W',735.49875],cv:['W',735.49875],hp:['W',745.699872],kw:['W',1000],w:['W',1],watt:['W',1],watts:['W',1],
 'km/h':['S',1/3.6],kmh:['S',1/3.6],mph:['S',.44704],'m/s':['S',1],noeud:['S',.514444],noeuds:['S',.514444],
 c:['C'],'°c':['C'],celsius:['C'],degre:['C'],degres:['C'],f:['F'],'°f':['F'],fahrenheit:['F']};
const DISP={nm:'N·m','n.m':'N·m',lbft:'lb·ft','lb.ft':'lb·ft','lb-ft':'lb·ft','ft.lb':'ft·lb',ftlb:'ft·lb','ft-lb':'ft·lb',lbin:'lb·in','lb.in':'lb·in',kgm:'kg·m','kg.m':'kg·m',mkg:'m·kg',kmh:'km/h',c:'°C','°c':'°C',celsius:'°C',degre:'°C',degres:'°C',f:'°F','°f':'°F',fahrenheit:'°F',l:'L',kw:'kW',kpa:'kPa',ch:'ch',cv:'ch',w:'W'};const dn=u=>DISP[u]||u;
function conv(v,a,b){a=N(a).replace(/\s/g,'');b=N(b).replace(/\s/g,'');const A=U[a],B=U[b];if(!A||!B)return null;
 const T=x=>x==='C'||x==='F'?'K':x;if(T(A[0])!==T(B[0]))return 'Je ne peux pas convertir des '+esc(a)+' en '+esc(b)+'.';
 let r;if(A[0]==='C'&&B[0]==='F')r=v*9/5+32;else if(A[0]==='F'&&B[0]==='C')r=(v-32)*5/9;else if(A[0]===B[0]&&(A[0]==='C'||A[0]==='F'))r=v;else r=v*A[1]/B[1];
 const p=Math.abs(r)>=100?1:Math.abs(r)>=1?2:4;return `${v.toLocaleString('fr-FR')} ${esc(dn(a))} = <b>${(Math.round(r*10**p)/10**p).toLocaleString('fr-FR')} ${esc(dn(b))}</b>`}

/* ---------------- minuteurs ---------------- */
const TM=[];let tmT=null;
const fmtDur=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return ((h?h+' h ':'')+(m?m+' min ':'')+(x&&!h?x+' s':'')).trim()||'0 s'};
function addTimer(sec,lab){TM.push({id:Date.now(),end:Date.now()+sec*1000,tot:sec,lab});renderTimers();if(!tmT)tmT=setInterval(tickTimers,500)}
function tickTimers(){const n=Date.now();for(const t of [...TM])if(t.end<=n){TM.splice(TM.indexOf(t),1);ring(t)}renderTimers();if(!TM.length){clearInterval(tmT);tmT=null}}
function renderTimers(){const E=$('#jx-timers');if(!E)return;const n=Date.now();E.innerHTML=TM.map(t=>{const left=Math.max(0,Math.ceil((t.end-n)/1000)),p=1-left/t.tot;
 return `<div class="jx-tm" style="--p:${p}"><b>${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}</b><small>${esc(t.lab||'Minuteur')}</small><button type="button" data-tmx="${t.id}" aria-label="Annuler">✕</button></div>`}).join('');
 const c=$('#jv-core');if(c)c.dataset.tm=TM.length?(()=>{const t=TM.reduce((a,b)=>a.end<b.end?a:b),l=Math.max(0,Math.ceil((t.end-n)/1000));return String(Math.floor(l/60)).padStart(2,'0')+':'+String(l%60).padStart(2,'0')})():''}
$('#jx-timers').addEventListener('click',e=>{const b=e.target.closest('[data-tmx]');if(!b)return;const i=TM.findIndex(t=>t.id===+b.dataset.tmx);if(i>=0)TM.splice(i,1);renderTimers()});
function ring(t){try{const C=new (window.AudioContext||window.webkitAudioContext)();[0,.35,.7,1.4,1.75,2.1].forEach(d=>{const o=C.createOscillator(),g=C.createGain();o.frequency.value=880;o.type='sine';g.gain.setValueAtTime(0,C.currentTime+d);g.gain.linearRampToValueAtTime(.3,C.currentTime+d+.02);g.gain.linearRampToValueAtTime(0,C.currentTime+d+.25);o.connect(g).connect(C.destination);o.start(C.currentTime+d);o.stop(C.currentTime+d+.3)})}catch(e){}
 if(navigator.vibrate)navigator.vibrate([300,150,300,150,600]);const msg='⏰ Minuteur terminé'+(t.lab?' : '+t.lab:'')+' ('+fmtDur(t.tot)+')';
 if(W.hidden){TB().toast&&TB().toast(msg,true);openJ()}reply(esc(msg))}

/* ---------------- surveillance (alertes calculées sur les vraies données) ---------------- */
function alerts(){const A=[],w=TB().wx&&TB().wx(),h=new Date().getHours(),J=JV();
 if(w?.jours?.length){const d0=w.jours[0],d1=w.jours[1];
  if(h>=14&&d1&&d1.min<=0)A.push({lv:'warn',ic:'❄️',t:`Gel cette nuit et demain matin (${d1.min}°) : protège la voiture, rentre du bois.`});else if(d0.min<=0&&h<10)A.push({lv:'warn',ic:'❄️',t:`Gel ce matin (${d0.min}°) : attention au verglas.`});
  const raf=Math.max(w.rafNow||0,d0.vent||0);if(raf>=55)A.push({lv:'warn',ic:'🌬️',t:`Vent fort : jusqu'à ${raf} km/h. Rentre ce qui peut s'envoler.`});
  const r=(w.heures||[]).slice(0,8).find(x=>x.p>=60);if(r)A.push({lv:'info',ic:'🌧️',t:`Pluie probable vers ${r.h} h (${r.p} %).`});
  if(d0.uv>=6)A.push({lv:'info',ic:'🕶️',t:`UV élevés aujourd'hui (${d0.uv}).`})}
 const R=(TB().rdvs?TB().rdvs():[]).filter(a=>a.date===isoD(0)||(a.date===isoD(1)&&h>=18));
 for(const a of R.slice(0,3))A.push({lv:'info',ic:'📅',t:`${a.date===isoD(0)?'Aujourd\'hui':'Demain'}${a.heure?' à '+a.heure.replace(':','h'):''} : ${esc(a.title)}.`});
 if(h>=15&&h<21&&TB().meal&&!TB().meal(0,'soir'))A.push({lv:'info',ic:'🍽️',t:'Rien de prévu pour le dîner.',act:['Choisir',()=>{closeJ();TB().nav('repas')}]});
 if(BO()){const B=BO(),st=B.stock(),a7=B.a7();if(a7>0&&st/a7<21)A.push({lv:'warn',ic:'🪵',t:`Bois : environ ${Math.round(st/a7)} jours de stock (${fr1(st)} stères).`})}
 if(J?.E&&J.E.socp<20)A.push({lv:'warn',ic:'🔋',t:`Batterie basse : ${Math.round(J.E.socp)} % (démo).`});
 if(J&&(h>=23||h<6)&&J.lightsOn()>0)A.push({lv:'info',ic:'💡',t:`${J.lightsOn()} lumière${J.lightsOn()>1?'s':''} encore allumée${J.lightsOn()>1?'s':''}.`,act:['Tout éteindre',()=>ask('éteins tout')]});
 if(J&&(h>=22||h<6)&&!J.H.alarm)A.push({lv:'info',ic:'🛡️',t:'L\'alarme n\'est pas activée pour la nuit.',act:['Activer',()=>ask('active l\'alarme')]});
 return A}
function renderAlerts(){const A=alerts(),E=$('#jx-alerts');$('#jx-acount').textContent=A.length?A.length:'';
 E.innerHTML=A.length?A.map((a,i)=>`<div class="jx-al ${a.lv}"><span>${a.ic}</span><p>${a.t}</p>${a.act?`<button type="button" data-al="${i}">${esc(a.act[0])}</button>`:''}</div>`).join(''):'<p class="jx-ok">✓ Tout est en ordre.</p>';
 E.onclick=e=>{const b=e.target.closest('[data-al]');if(!b)return;const a=A[+b.dataset.al];b.disabled=true;a.act[1]();setTimeout(renderAlerts,400)};
 const c=$('#jv-core');if(c)c.dataset.al=A.filter(a=>a.lv==='warn').length||''}
setInterval(()=>{if(!document.hidden)renderAlerts()},120000);setTimeout(renderAlerts,4000);

/* ---------------- briefing ---------------- */
function briefing(){const w=TB().wx&&TB().wx(),J=JV(),B=BO(),out=[greet()+' Voici le point de '+hm(new Date()).replace(':',' h ')+'.'];
 if(w?.jours?.length){const d=w.jours[0];out.push(`🌤️ Dehors ${w.actuelle}°, ${esc((w.condNow||d.cond).toLowerCase())}. Aujourd'hui de ${d.min}° à ${d.max}°, pluie ${d.pluie} %.`+(w.jours[1]?` Demain : ${esc(w.jours[1].cond.toLowerCase())}, ${w.jours[1].min}° à ${w.jours[1].max}°.`:''))}
 const R=(TB().rdvs?TB().rdvs():[]).filter(a=>a.date>=isoD(0)&&a.date<=isoD(1));out.push(R.length?'📅 '+R.map(a=>`${quand(a.date)}${a.heure?' '+a.heure.replace(':','h'):''} : ${esc(a.title)}`).join(' · ')+'.':'📅 Pas de rendez-vous aujourd\'hui ni demain.');
 const m=TB().meal&&(TB().meal(0,'soir')||TB().meal(0,'midi'));out.push(m?'🍽️ Au menu : '+esc(m)+'.':'🍽️ Aucun repas prévu aujourd\'hui.');
 const L=TB().cs?TB().cs():[];if(L.length)out.push(`🛒 ${L.length} article${L.length>1?'s':''} sur la liste de courses.`);
 if(J?.E)out.push(`⚡ Batterie ${Math.round(J.E.socp)} %, ${fr1(J.E.prod)} kWh produits aujourd'hui. Maison : ${fr1(J.insideAvg())} °C, ${J.lightsOn()} lumière${J.lightsOn()>1?'s':''} allumée${J.lightsOn()>1?'s':''}, alarme ${J.H.alarm?'activée':'désactivée'}.`+DEMO);
 if(B){const st=B.stock(),a7=B.a7();out.push(`🪵 Bois : ${fr1(st)} stères${a7>0?', environ '+Math.round(st/a7)+' jours':''}.`)}
 const A=alerts().filter(a=>a.lv==='warn');if(A.length)out.push('⚠️ '+A.map(a=>a.t).join(' '));
 reply(out)}

/* accès pour la voix (voice.js) */
window.jarvisUI={open:q=>openJ(false,q),close:closeJ,ask,say:t=>reply(esc(t))};
