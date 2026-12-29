/* Le Tableau v94 — écoute de la voix dans l'appli, pour les navigateurs qui n'en ont pas (Firefox).
   Même mode d'emploi que SpeechRecognition. Tout se passe sur l'appareil : le son ne part jamais sur Internet. */
const RATE=16000,BASE=new URL('lib/ecoute/',document.baseURI).href;
const say=(t,p)=>document.dispatchEvent(new CustomEvent('jv-ear',{detail:{t,p}}));

/* phrases que Jarvis connaît : reconnues d'abord avec cette liste, bien plus sûr qu'une dictée libre */
const LIST=(()=>{const G=[],N='cinq dix quinze seize dix-sept dix-huit dix-neuf vingt trente quarante cinquante soixante quatre-vingts cent'.split(' ');
 for(const [a,d] of [['le salon','du salon'],['la cuisine','de la cuisine'],['la chambre','de la chambre'],["l' atelier","de l' atelier"],['la terrasse','de la terrasse'],['la salle de bain','de la salle de bain']])
  G.push('allume '+a,'éteins '+a,a+' à','allume la lumière '+d,'éteins la lumière '+d,'baisse la lumière '+d,'monte la lumière '+d,'ouvre les volets '+d,'ferme les volets '+d,'température '+d);
 for(const n of N)G.push(n+' pour cent');for(const n of N.slice(1,9))G.push('mets le chauffage à '+n,'chauffage à '+n+' degrés');
 return G.concat(`éteins tout|allume tout|éteins toutes les lumières|éteins les lumières|allume les lumières|ouvre les volets|ferme les volets|éteins la radio|allume la radio|mets la radio|mets de la musique|mets nostalgie|mets france inter|mets skyrock|mets chérie|mets europe un|mets r t l|mets n r j|monte le son|baisse le son|station suivante|baisse le chauffage|monte le chauffage|coupe le chauffage|active l' alarme|désactive l' alarme|ouvre le portail|ferme le portail|ajoute un panier de bois|ajoute deux paniers de bois|ajoute une brouette de bois|combien il reste de bois|charge la voiture|arrête la charge de la voiture|lance la machine à laver|arrête la machine à laver|lance le lave vaisselle|allume la cafetière|éteins la cafetière|bonne nuit|je pars|je rentre|fais moi le point|quel temps demain|quel temps fait-il|quelle heure est-il|on mange quoi ce soir|la météo de demain|ouvre la météo|ouvre l' agenda|ouvre les courses|ouvre la maison|ouvre l' énergie|ouvre le bois|ouvre les recettes|ouvre la radio|oui|non|annule|merci|aide|et|puis|la batterie|niveau de la batterie|mode cinéma|jard vie|gérard vie|parvis|[unk]`.split('|'))})();
const U={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,'dix-sept':17,'dix-huit':18,'dix-neuf':19,vingt:20,trente:30,quarante:40,cinquante:50,soixante:60,'soixante-dix':70,'quatre-vingt':80,'quatre-vingts':80,'quatre-vingt-dix':90,cent:100};
function digits(t){t=t.replace(/\b(vingt|trente|quarante|cinquante|soixante) et (un|une|onze)\b/g,'$1 $2');const o=[];for(const w of t.split(' ')){const p=w.split('-'),v=U[w]??(p.length>1&&p.every(x=>U[x]!=null||x==='et')?p.filter(x=>x!=='et').reduce((a,x)=>a+U[x],0):null),l=o[o.length-1];
  if(w==='cent'&&l==='pour'){o[o.length-1]='%';continue}
  if(v==null||((w==='un'||w==='une')&&!(typeof l==='number'&&l>=20))){o.push(w);continue}
  if(typeof l==='number'&&l>=20&&l<100&&l%10===0&&v<20)o[o.length-1]=l+v;else o.push(v)}return o.join(' ')}
const NAME=/^(?:(?:ok|okay|dis|hé|eh)\s+)?(?:(?:jard|gérard|jar|jarre|char|j'arrive|jean) ?(?:vie|vis|vit|vies|avis)|parvis|gervais|jarry|jervis)(?=\s|$)\s*/;
/* petites confusions habituelles de l'oreille */
function tidy(t){t=t.replace(/\[unk\]|<unk>/g,' ').replace(/' /g,"'").replace(/\s+/g,' ').trim();const n=t.match(NAME);let r=n?t.slice(n[0].length):t;
 r=r.replace(/^(?:éteint|éteindre|étain|étaient|étais|était|est-il|et t|et de|et des|et)\s+(?=(?:la|le|les|l'|tout|tous|toutes)\b)/,'éteins ').replace(/^(éteins|allume) tous$/,'$1 tout').replace(/^(?:mais|mes|met|mai)\s+/,'mets ').replace(/^(?:chargé|charger)\s+/,'charge ').replace(/^lancer\s+/,'lance ').replace(/^(?:moniteur|minute heure|mineur)\s+(?=\S)/,'minuteur ').replace(/^(?:huit h|minute h|minute heures?|huit heures?)\s+(?=.*\bminutes?$)/,'minuteur ').replace(/^(?:c'est moi|c'est moins|fait moi)\s+le point/,'fais-moi le point').replace(/\bagent d'?as?\b/,'agenda');
 return {name:!!n,text:digits(r).replace(/ %/g,' %').trim()}}

/* ---- moteur ---- */
let model=null,loading=null,rList=null,rFree=null,queue=Promise.resolve();
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('network'));document.head.appendChild(s)});
async function prefetch(url){let done=false;try{done=localStorage.getItem('jv-ear')==='1'}catch(e){}if(done){say('Je prépare mon oreille…');return}
 const r=await fetch(url);if(!r.ok)throw new Error('network');const tot=+r.headers.get('content-length')||46e6,rd=r.body.getReader();let n=0,l=-1;for(;;){const {done:d,value}=await rd.read();if(d)break;n+=value.length;const p=Math.min(99,Math.round(n/tot*100));if(p!==l){l=p;say(`J'installe mon oreille : ${p} %`,p)}}say("J'installe mon oreille : presque fini…")}
function load(){return loading??=(async()=>{const url=BASE+'modele-fr.tar.gz';if(!window.Vosk)await script(BASE+'vosk.js');await prefetch(url);
  model=await new Promise((ok,no)=>{const m=new window.Vosk.Model(url,-1);m.on('load',e=>e.result?ok(m):no(new Error('network')));m.on('error',e=>no(new Error(e.error||'network')))});
  rList=new model.KaldiRecognizer(RATE,JSON.stringify(LIST));rList.setWords(true);rFree=new model.KaldiRecognizer(RATE);try{localStorage.setItem('jv-ear','1')}catch(e){}say('');return model})().catch(e=>{loading=null;say('');throw new Error(/network|fetch/i.test(e.message)?'network':'panne : '+e.message)})}
/* une phrase entière d'un coup : un message pour le son, un pour la fin */
function decode(rec,buf){return new Promise(ok=>{const got=[];let n=0;const t=setTimeout(()=>fin(),25000),fin=()=>{clearTimeout(t);rec.removeEventListener('result',a);rec.removeEventListener('partialresult',b);ok(got)};
  const a=e=>{const r=e.detail?.result||{};if(r.text)got.push(r);if(++n===2)fin()},b=()=>{if(++n===2)fin()};rec.addEventListener('result',a);rec.addEventListener('partialresult',b);
  rec.acceptWaveformFloat(buf.slice(),RATE);rec.retrieveFinalResult()})}
async function understand(buf,needName){const L=await decode(rList,buf),t=L.map(x=>x.text).join(' '),c=L.flatMap(x=>x.result||[]).map(w=>w.conf),mean=c.reduce((a,b)=>a+b,0)/(c.length||1),A=tidy(t);
 const open=/^(ajoute|achète|rajoute|il faut|rendez|enlève|retire|minuteur)/.test(A.text)&&!/(panier|brouette)/.test(A.text);
 if(t&&!/\[unk\]/.test(t)&&!open&&mean>=.93&&Math.min(...c)>=.45&&(!needName||A.name||mean>=.97)){A.sure=true;return A}
 const F=tidy((await decode(rFree,buf)).map(x=>x.text).join(' '));if(needName&&!F.name&&A.name&&c[0]>=.9)F.name=true;return F.text||F.name?F:needName?F:A}

/* ---- micro partagé (gardé ouvert un moment pour que Firefox ne redemande pas l'autorisation à chaque fois) ---- */
let frames=0,peak=0,ctx=null,stream=null,node=null,src=null,users=new Set(),closeT=0;
async function mic(){clearTimeout(closeT);if(stream&&stream.getAudioTracks()[0]?.readyState==='live'){if(ctx.state==='suspended')await ctx.resume().catch(()=>{});return}
 if(!navigator.mediaDevices?.getUserMedia)throw new Error('service-not-allowed');
 try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){let ok='';try{ok=(await navigator.permissions.query({name:'microphone'})).state}catch(_){}
  throw new Error(/NotFound|Overconstrained/.test(e.name)?'audio-capture':/NotReadable|Abort/.test(e.name)||ok==='granted'?'windows':/NotAllowed|Security/.test(e.name)?'not-allowed':'panne : '+e.name+' '+e.message)}
 ctx=ctx&&ctx.state!=='closed'?ctx:new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 src=ctx.createMediaStreamSource(stream);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=7200;node=ctx.createScriptProcessor(4096,1,1);const mute=ctx.createGain();mute.gain.value=0;
 const step=ctx.sampleRate/RATE;let pos=0;node.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0),o=[];for(;pos<x.length;pos+=step){const i=pos|0,f=pos-i;o.push(x[i]+((x[i+1]??x[i])-x[i])*f)}pos-=x.length;const c=Float32Array.from(o);frames++;for(const v of c)if(Math.abs(v)>peak)peak=Math.abs(v);for(const u of users)u._feed(c)};
 src.connect(lp).connect(node).connect(mute).connect(ctx.destination)}
function release(){clearTimeout(closeT);closeT=setTimeout(()=>{if(users.size)return;stream?.getTracks().forEach(t=>t.stop());stream=null;try{src?.disconnect();node?.disconnect()}catch(e){}},20000)}

export const microNom=()=>stream?.getAudioTracks()[0]?.label||'';
export class Ecoute{
 constructor(){this.continuous=false;this.local=true;this._dead=false}
 start(){(async()=>{try{await mic();await load()}catch(e){if(!this._dead){this.onerror?.({error:e.message})}this._end();return}
   if(this._dead){release();return}this._pre=[];this._buf=null;this._floor=.004;this._quiet=0;this._loud=0;this._len=0;this._wait=0;users.add(this);this.onstart?.();this._watch()})()}
 /* beaucoup de micros coupent complètement le son entre deux phrases : en mains libres on prévient, mais on n'arrête jamais d'écouter */
 _watch(){frames=0;peak=0;clearTimeout(this._w);let n=0;const tour=()=>{if(this._dead||peak>1e-5)return;n++;
   if(!frames){ctx.resume().catch(()=>{});if(n===2){if(!this.continuous){this._fail('pause');return}this.onerror?.({error:'pause',doux:true});document.addEventListener('pointerdown',()=>ctx.resume().catch(()=>{}),{once:true})}}
   else if(this.continuous&&n===4)this.onerror?.({error:'muet',doux:true});
   this._w=setTimeout(tour,5000)};this._w=setTimeout(tour,5000)}
 _fail(k){this.onerror?.({error:k});this._end()}
 stop(){if(this._buf)this._cut();else this.abort()}
 abort(){if(this._dead)return;this._end()}
 _end(){if(this._dead)return;this._dead=true;clearTimeout(this._w);users.delete(this);release();setTimeout(()=>this.onend?.(),0)}
 /* détection de parole : on n'analyse que quand quelqu'un parle, donc presque rien en silence */
 _feed(c){if(this._dead||this._busy&&!this.continuous)return;let s=0;for(let i=0;i<c.length;i++)s+=c[i]*c[i];const v=Math.sqrt(s/c.length),dt=c.length/RATE;document.dispatchEvent(new CustomEvent('jv-level',{detail:Math.min(5,Math.max(0,Math.round(Math.log2(v/.0015))))}));const on=v>Math.max(.0035,this._floor*2.8);
  if(!this._buf){this._floor+=(v-this._floor)*(v<this._floor?.3:.02);this._pre.push(c);if(this._pre.length>6)this._pre.shift();this._wait+=dt;this._loud=on?this._loud+dt:0;
   if(this._loud>=.08){this._buf=this._pre;this._pre=[];this._quiet=0;this._len=0}else if(!this.continuous&&this._wait>8){if(peak<1e-5)this._fail('muet');else this._end()}return}
  this._buf.push(c);this._len+=dt;this._quiet=on?0:this._quiet+dt;if(this._quiet>.95||this._len>12)this._cut()}
 _cut(){const B=this._buf;this._buf=null;this._loud=0;this._wait=0;const n=B.reduce((a,x)=>a+x.length,0),f=new Float32Array(n);let i=0;for(const x of B){f.set(x,i);i+=x.length}
  if(this._len-this._quiet<.2&&this.continuous)return;this._busy=true;if(!this.continuous)say('Je réfléchis…');
  queue=queue.then(()=>this._dead?null:understand(f,this.continuous)).then(r=>{this._busy=false;if(!r||this._dead)return;
   if(this.continuous){if(r.text||r.name)document.dispatchEvent(new CustomEvent('jv-heard',{detail:(r.name?'Jarvis ':'')+r.text}));if(!r.name&&!(r.sure&&/ /.test(r.text)&&this.open?.()))return;this._emit(('Jarvis '+r.text).trim());return}
   if(r.text)this._emit(r.text);this._end()}).catch(e=>{console.error(e);this._busy=false;if(!this.continuous)this._end()})}
 _emit(t){const r=[{transcript:t}];r.isFinal=true;this.onresult?.({resultIndex:0,results:[r]})}
}
export const _test={tidy,digits,LIST,understand,load};
