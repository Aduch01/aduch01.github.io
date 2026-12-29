/* Le Tableau v94 — la voix de Jarvis : bouton micro, et mains libres « Jarvis, … » (ou « Ok Duch, … »).
   L'écoute est faite par le navigateur (Chrome, Edge, Safari) ou, sinon, par l'appli elle-même (ecoute.js, pour Firefox). */
import {Ecoute,microNom} from './ecoute.js?v=94';
const $=s=>document.querySelector(s);
const NATIF=window.SpeechRecognition||window.webkitSpeechRecognition,MAISON=window.WebAssembly&&navigator.mediaDevices?Ecoute:null;
const FF=/Firefox/i.test(navigator.userAgent);
/* Firefox peut annoncer une reconnaissance vocale qui refuse ensuite de marcher : on ne s'y fie jamais. Ailleurs, si celle du navigateur refuse, on passe à celle de l'appli. */
let LOCAL=!!MAISON&&(FF||!NATIF),SR=LOCAL?MAISON:NATIF||null;
const REFUS=/^(service-not-allowed|language-not-supported)$/;
function maison(err){if(LOCAL||!MAISON||!REFUS.test(err))return false;LOCAL=true;SR=MAISON;return true}
const UI=()=>window.jarvisUI,AND=/Android/i.test(navigator.userAgent);
const get=()=>{try{return localStorage.getItem('jv-wake')==='1'}catch(e){return false}},put=v=>{try{localStorage.setItem('jv-wake',v?'1':'0')}catch(e){}};
let setup=false,voulu=false,averti=false,rec=null,on=false,byVoice=false,ducked=false,wake=get(),w=null,wOn=false,fails=0,wAt=0,spokeAt=0,blocked=false,wT=0;
const speaking=()=>document.body.classList.contains('jx-talk')||(window.speechSynthesis&&speechSynthesis.speaking);
const stat=t=>{const s=$('#jx-stat');if(s)s.textContent=t||(wake?'En ligne · dis « Jarvis »':'En ligne')};
const NOSR="Ce navigateur est trop ancien pour écouter la voix. Mets-le à jour. Tu peux toujours m'écrire.";
const ERR={'not-allowed':FF?"Firefox bloque le micro. Clique sur l'icône de micro barré, à gauche de l'adresse, enlève le blocage avec la petite croix, puis recharge la page et choisis Autoriser.":"Le micro est bloqué. Touche l'icône à gauche de l'adresse, puis Autorisations, puis autorise le micro.",'service-not-allowed':"L'écoute est bloquée sur cet appareil. Autorise le micro pour ce site.",'audio-capture':'Je ne trouve pas de micro sur cet appareil.','network':"L'écoute a besoin d'Internet, et je n'ai pas de connexion."};
ERR.windows="Firefox a l'autorisation, mais Windows ne lui donne pas le micro. Ouvre Paramètres, Confidentialité et sécurité, Microphone, et active l'accès au micro, puis Firefox dans la liste. Ferme aussi les autres applis qui utilisent le micro.";
const MUET=()=>"Le micro est ouvert, mais il ne m'envoie aucun son. Regarde s'il est coupé (touche micro du clavier)"+(microNom()?', ou si ce n\'est pas le bon : là, j\'utilise « '+microNom()+' ».':", ou si Firefox utilise un autre micro.");
ERR.pause="Firefox a mis le son en pause. Clique une fois dans la page, puis réessaie.";
ERR['audio-capture']="Je ne trouve pas de micro. Branche-le, ou active-le dans Windows : Paramètres, Confidentialité et sécurité, Microphone.";
const quoi=e=>e==='muet'?MUET():ERR[e]||(/^panne/.test(e)?"L'écoute a planté. "+e:'');
function ui(){document.body.classList.toggle('jx-listen',on);document.querySelectorAll('[data-mic]').forEach(b=>{b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?"Arrêter l'écoute":'Parler à Jarvis')});
 document.querySelectorAll('[data-wake]').forEach(b=>{b.classList.toggle('on',wake);b.setAttribute('aria-pressed',wake)});stat(on?"Je t'écoute…":'')}
function duck(v){if(v===ducked)return;ducked=v;try{window.tableau.radio.duck(v)}catch(e){}}

/* ---- une phrase, avec le bouton micro ---- */
function listen(){if(!UI())return;UI().open(true);
 if(!SR){UI().say(NOSR);return}
 if(on){try{rec.stop()}catch(e){}return}
 if(LOCAL&&rec&&!rec._dead)return; /* déjà en préparation */
 try{speechSynthesis.cancel()}catch(e){}wakeOff();
 const r=rec=new SR();r.lang='fr-FR';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;let txt='',done=false,err='';const Q=$('#jx-q');
 const end=()=>{if(done)return;done=true;clearTimeout(guard);on=false;duck(false);if(Q){Q.value='';Q.placeholder=Q.dataset.ph||Q.placeholder}ui();if(maison(err)){rec=null;listen();return}const t=clean(txt);
  if(t){byVoice=true;UI().ask(t)}else if(quoi(err))UI().say(quoi(err));else{byVoice=false;stat("Je n'ai rien entendu");setTimeout(()=>{if(!on)stat('')},3000)}
  later(1200)};
 r.onstart=()=>{arm();on=true;duck(true);if(Q){Q.dataset.ph=Q.dataset.ph||Q.placeholder;Q.placeholder="Je t'écoute…";Q.value=''}ui();navigator.vibrate?.(20)};
 r.onresult=e=>{txt=[...e.results].map(x=>x[0].transcript).join(' ');if(Q)Q.value=txt};
 r.onerror=e=>{err=e.error};r.onend=end;let guard=0;const arm=()=>{clearTimeout(guard);guard=setTimeout(()=>{try{r.abort()}catch(e){}end()},LOCAL?45000:20000)};if(!LOCAL)arm();if(LOCAL)stat('Je prépare le micro…');
 setTimeout(()=>{try{r.start()}catch(e){err='';end()}},AND?250:60)}
const NAME=/(?:^|\s)(?:(?:ok|okay|hey|eh|dis|oh)[\s,]+)?(?:d?jar?vis(?:se)?|jarvice|djarvice|jervis|gervais)(?=$|[\s,.!?])|(?:^|\s)(?:ok|okay|hey)[\s,]+(?:duch|douche|dutch|douch|deutsch|duche)(?=$|[\s,.!?])/i;
const clean=t=>{t=String(t||'').trim();const m=t.match(NAME);if(m&&m.index===0)t=t.slice(m[0].length);return t.replace(/^[\s,.!?]+/,'').trim()};

/* ---- mains libres : attend son nom ---- */
function later(ms){clearTimeout(wT);if(wake)wT=setTimeout(wakeOn,ms)}
function wakeOff(){clearTimeout(wT);const x=w;w=null;wOn=false;if(x){x.onend=x.onresult=x.onerror=null;try{x.abort()}catch(e){}}}
function wakeOn(){if(!SR||!wake||wOn||on||document.hidden||blocked)return;if(speaking()||Date.now()-spokeAt<700){later(600);return}
 const x=w=new SR();x.lang='fr-FR';x.continuous=LOCAL||!AND;x.interimResults=true;x.maxAlternatives=3;x.open=()=>!$('#jvx').hidden;
 x.onstart=()=>{wOn=true;wAt=Date.now();if(setup){setup=false;UI().say("C'est prêt. Dis « Jarvis », puis ton ordre. Par exemple : Jarvis, allume le salon.")}};
 x.onresult=e=>{if(speaking()||Date.now()-spokeAt<700)return;
  for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(!r.isFinal)continue;let hit=null;for(let a=0;a<r.length&&!hit;a++){const t=r[a].transcript,m=t.match(NAME);if(m)hit=t.slice(m.index+m[0].length).replace(/^[\s,.!?]+/,'').trim();if(m&&!hit)hit=' '}
   if(!hit)continue;wakeOff();navigator.vibrate?.(20);UI().open(true);if(hit.trim().length>1){byVoice=true;UI().ask(hit);later(1500)}else listen();return}};
 x.onerror=e=>{if(maison(e.error))return;
  /* simple avertissement : l'écoute continue */
  if(e.doux){heardAt=Date.now();stat(e.error==='pause'?'Clique une fois dans la page pour réveiller le micro':"Je n'entends rien pour l'instant");if(voulu&&!averti){averti=true;UI()?.open(true);UI()?.say(quoi(e.error)+(e.error==='muet'?" Je continue d'écouter.":''))}return}
  if(LOCAL&&!/not-allowed|audio-capture/.test(e.error)&&quoi(e.error)){setWake(false);UI()?.open(true);UI()?.say(quoi(e.error));return}
  if(e.error==='not-allowed'||e.error==='service-not-allowed'||e.error==='audio-capture'){blocked=true;if(wAt)return;setWake(false);UI()?.open(true);UI()?.say(ERR[e.error])}};
 x.onend=()=>{if(w!==x)return;w=null;wOn=false;fails=Date.now()-wAt<1500?fails+1:0;later(Math.min(20000,300*2**Math.min(fails,6)))};
 try{x.start()}catch(e){w=null;later(3000)}}
function setWake(v){wake=v;voulu=v;averti=false;put(v);blocked=false;wAt=0;fails=0;if(v)wakeOn();else wakeOff();ui()}
function toggleWake(){if(!SR){UI().open(true);UI().say(NOSR);return}setWake(!wake);UI().open(true);UI().say(wake?"Mains libres activé. Dis « Jarvis », puis ton ordre. L'écran doit rester allumé sur l'appli.":'Mains libres coupé. Le bouton micro reste là.')}

document.addEventListener('click',e=>{if(document.body.classList.contains('editing'))return;
 if(e.target.closest('[data-mic]')){e.preventDefault();e.stopPropagation();listen();return}
 if(e.target.closest('[data-wake]')){e.preventDefault();e.stopPropagation();toggleWake();return}
 if(wake&&blocked&&wAt){blocked=false;later(300)}},true);
/* Jarvis a fini de parler : s'il attend un oui ou un non, il réécoute tout seul */
document.addEventListener('jv-spoken',()=>{spokeAt=Date.now();if(byVoice&&window.jarvis?.waiting()&&!$('#jvx').hidden&&!on)setTimeout(listen,500);else later(900)});
/* avancement de l'installation de l'écoute (Firefox) */
document.addEventListener('jv-ear',e=>{const {t}=e.detail;stat(t);if(t&&$('#jvx').hidden)window.TB?.toast?.(t,true)});
/* niveau du micro et phrase entendue, pour voir tout de suite si ça marche */
let heardAt=0;
document.addEventListener('jv-level',e=>{if(Date.now()-heardAt<4000||(!on&&!wOn))return;const s=$('#jx-stat');if(s)s.textContent=(on?"Je t'écoute ":'Dis « Jarvis » ')+'▮'.repeat(e.detail)+'▯'.repeat(5-e.detail)});
document.addEventListener('jv-heard',e=>{heardAt=Date.now();stat('Entendu : « '+e.detail+' »')});
/* console refermée : on arrête d'écouter */
new MutationObserver(()=>{if($('#jvx').hidden&&on){try{rec.abort()}catch(e){}}}).observe($('#jvx'),{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){wakeOff();if(on)try{rec.abort()}catch(e){}}else later(600)});
window.jarvisVoice={listen,setWake,get wake(){return wake}};
ui();
/* lien de mise en route (?voix) : active les mains libres sur cet appareil, il ne reste qu'à autoriser le micro */
if(/[?&]voix\b/.test(location.search)){history.replaceState(history.state,'',location.pathname+location.hash);
 setTimeout(()=>{UI().open(true);if(!SR){UI().say(NOSR);return}setup=true;setWake(true);stat('Touche « Autoriser » pour le micro')},2500)}
else later(2000);
