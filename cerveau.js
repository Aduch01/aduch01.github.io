/* Le Tableau v93 — le cerveau de Jarvis : suite de conversation, mémoire, raccourcis, phrases naturelles,
   fautes de frappe, questions sur la semaine météo. Gratuit : tout tourne sur l'appareil, rien n'est envoyé.
   jarvis-ai.js appelle before() avant de chercher une réponse, fix() si rien n'a marché, puis after(). */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’`]/g,"'").replace(/œ/g,'oe').replace(/[^a-z0-9'%,\s-]/g,' ').replace(/\s+/g,' ').trim();
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' et '+a[a.length-1];

/* ---- phrases polies -> ordre direct : « tu peux m'allumer le salon s'il te plaît » -> « allume le salon » ---- */
const INF={allumer:'allume',allumes:'allume',rallumer:'rallume',eteindre:'éteins',eteignes:'éteins',mettre:'mets',mettes:'mets',ouvrir:'ouvre',ouvres:'ouvre',fermer:'ferme',fermes:'ferme',baisser:'baisse',baisses:'baisse',monter:'monte',montes:'monte',augmenter:'augmente',lancer:'lance',lances:'lance',ajouter:'ajoute',ajoutes:'ajoute',enlever:'enlève',enleves:'enlève',retirer:'retire',couper:'coupe',coupes:'coupe',arreter:'arrête',arretes:'arrête',demarrer:'démarre',activer:'active',desactiver:'désactive',charger:'charge',regler:'règle',afficher:'affiche',montrer:'montre',rappeler:'rappelle-moi',rappelles:'rappelle-moi',prevenir:'préviens-moi',previennes:'préviens-moi'};
const POLI=/^(?:est[- ]ce que\s+)?(?:tu (?:peux|pourrais|veux bien|voudrais bien)|(?:peux|pourrais|veux)[- ]tu(?: bien)?|(?:j'aimerais|je voudrais|je veux|il faudrait|il faut) que tu|(?:j'aimerais|je voudrais)(?= (?:allumer|éteindre|eteindre|mettre|ouvrir|fermer|baisser|monter|lancer|ajouter)))\s+/i;
export function polite(raw){let q=String(raw).replace(/[’`]/g,"'").trim();
 q=q.replace(/[\s,]*\b(s'il te pla[iî]t|s'il vous pla[iî]t|stp|svp|merci d'avance)(?=$|[\s,.!?])/gi,' ').replace(/^(?:(?:euh|heu|bon|alors|ben|bah|ok|dis)[\s,]+)+(?!moi)/i,'').trim();
 const p=POLI.test(q);if(p)q=q.replace(POLI,'').replace(/^(?:me |m'|nous )/i,'').replace(/^(?:dire|dises|donner|donnes)\s+/i,'');
 q=q.split(/(\s+(?:et|puis)\s+)/i).map(s=>{const m=s.match(/^(\S+)([\s\S]*)$/),v=m&&INF[norm(m[1])];return v?v+m[2]:s}).join('');
 return q.replace(/\s+/g,' ').trim()||String(raw).trim()}

/* ---- fautes : uniquement quand la phrase telle quelle n'a rien donné ---- */
const VOC=`allume eteins ouvre ferme baisse monte lance arrete ajoute enleve active desactive affiche montre salon cuisine chambre atelier garage terrasse jardin exterieur lumiere lumieres volet volets chauffage alarme camera cameras portail cafetiere compresseur radio musique television suivante precedente volume meteo temps pluie demain aujourd'hui lundi mardi mercredi jeudi vendredi samedi dimanche semaine minuteur briefing courses liste agenda rendez-vous batterie solaire energie voiture panier paniers brouette stock nostalgie recette repas mange`.split(/\s+/),VS=new Set(VOC);
function dist(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}
 return d[a.length][b.length]}
function near(w){if(VS.has(w)||w.length<4||/\d/.test(w))return w;let best=w,bd=9;for(const v of VOC){if(v.length<5)continue;const x=dist(w,v);if(x<bd){bd=x;best=v}}return bd<=(w.length>=8?2:1)?best:w}
export function fix(q){const t=norm(q),o=t.split(' ').map(near).join(' ');return o===t?null:o}

/* une pièce ou un jour mal écrit changerait l'ordre sans prévenir (« volet de la chanbre » fermait tout) : corrigé d'office */
const SURS='salon cuisine chambre atelier garage terrasse demain lundi mardi mercredi jeudi vendredi samedi dimanche'.split(' ');
const MAISON=/\b(allume|rallume|alume|eteins|etein|ouvre|ferme|baisse|monte|volets?|lumieres?|temperature|meteo|temps|pleut|pleuvoir|mange)\b/;
function lieux(q){const t=norm(q);if(!MAISON.test(t)||/^(ajoute|rajoute|achete|souviens|retiens|quand je dis)\b/.test(t))return q;
 return q.split(/(\s+)/).map(w=>{const n=norm(w);if(n.length<5||VS.has(n))return w;const s=SURS.find(x=>dist(n,x)===1&&n!==x+'s');return s||w}).join('')}

/* ---- repères dans une phrase ---- */
const JR='lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche';
const DAY=new RegExp(`\\b(apres[- ]demain|demain|aujourd'?hui|ce soir|(?:ce |le )?week[- ]?end(?: prochain)?|(?:${JR})(?: prochain)?)\\b`);
const RM='salon|sejour|cuisine|chambre|salle de bains?|atelier|garage|exterieur|jardin';
const ROOM=new RegExp(`(?:\\b(?:au|du|dans la|dans le|dans l'|de la|a l'|a la|le|la|l')\\s*)?\\b(${RM})\\b`);
const ART={salon:'le salon',sejour:'le salon',cuisine:'la cuisine',chambre:'la chambre',atelier:"l'atelier",garage:"l'atelier",exterieur:"l'exterieur",jardin:"l'exterieur"};
const NUMR=/\b\d+(?:,\d+)?(?=\s*(?:%|degres?|pour cent|$))/;
const VERB=/^(allume|rallume|eteins|ouvre|ferme|baisse|monte|mets|regle|coupe|lance|arrete)\b\s*/;
const TDAY=/\b(meteo|temps|pleut|pleuvoir|pluie|neige|gel|vent|froid|chaud|mange|menu|repas|rendez-vous|rdv|agenda)\b/;
const CREE=/^(ajoute|rajoute|cree|note|programme|mets|achete|rendez-vous|rdv)\b/;
const STOP=new Set("le la les l un une des de du d au aux a et ou ou est es sont suis ai as que qu qui quoi quel quelle quels quelles c ce cette ces ca s se mon ma mes ton ta tes son sa ses je j tu il elle on nous vous me m te t sur dans pour avec chez par ne n pas en y deja encore dit dis moi sais savoir rappelle sujet propos fait mis range combien".split(' '));
const mots=t=>norm(t).replace(/['-]/g,' ').split(' ').filter(w=>w&&!STOP.has(w)).map(w=>w.length>3?w.replace(/[sx]$/,''):w);

const BLAGUES=["Pourquoi les plongeurs plongent-ils en arrière ? Parce que sinon, ils tomberaient dans le bateau.","Que dit une imprimante dans l'eau ? J'ai papier.","Quel est le comble pour un électricien ? De ne pas être au courant.","J'ai voulu raconter une blague sur les volets, mais je préfère la fermer.","Quel est le comble pour un peintre ? De se faire rouler."];

/* o : {wx, parseDate, home, setName, lastReply} fournis par jarvis-ai.js */
export function cerveau(o){
 let ctx=null,undo=null,joke=Math.floor(Math.random()*BLAGUES.length);
 let MEM=store.get('jv-mem',[]),RAC=store.get('jv-rac',[]),RATE=store.get('jv-rates',[]);
 const saveM=()=>store.set('jv-mem',MEM),saveR=()=>store.set('jv-rac',RAC);
 const R=(t,x)=>({r:{t,...x}});
 const jour=(d,i)=>i===0?"aujourd'hui":i===1?'demain':new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long'});

 /* ---- suite de la conversation : « et samedi ? », « et dans la cuisine ? », « plutôt à 30 », « éteins-la » ---- */
 function follow(t){if(!ctx||Date.now()-ctx.at>5*60e3)return null;const c=ctx.t;
  let s=t.replace(/^(?:(?:et|ou|plutot|non|mais|sinon|pareil|idem)[\s,]+)+/,'').replace(/^(?:ca donne quoi\s+|pour\s+)/,'').trim();if(!s)return null;
  const cree=CREE.test(c)&&/\b(rendez-vous|rdv|liste|courses)\b/.test(c)||/^(ajoute|rajoute|achete|cree|programme|rendez-vous|rdv)\b/.test(c);
  let m=s.match(new RegExp('^(?:le |ce )?'+DAY.source.replace(/^\\b/,'')+'( midi| soir)?$'));
  if(m&&TDAY.test(c)&&!cree){const d=m[1]+(m[2]||'');return DAY.test(c)?c.replace(DAY,d):c+' '+d}
  m=s.match(new RegExp('^'+ROOM.source+'(?: aussi)?$'));
  if(m&&!cree&&/\b(lumieres?|allume|rallume|eteins|volets?|temperature|baisse|monte|ouvre|ferme|coupe)\b/.test(c)){const a=ART[m[1]]||'la salle de bain';
   if(!ROOM.test(c))return /\btout(es)?\b/.test(c)?null:c+' '+a;const lie=/\b(lumieres?|lampes?|volets?|temperature)\b/.test(c);return c.replace(ROOM,(lie?'dans ':'')+a).replace(/dans dans/,'dans')}
  m=s.match(/^(?:a |mets(?:-la|-le)? a )?(\d+(?:,\d+)?)\s*(%|degres?|pour cent)?$/);
  if(m&&!cree&&/\b(lumieres?|allume|chauffage|volets?|son|volume|baisse|monte)\b/.test(c))return NUMR.test(c)?c.replace(NUMR,m[1]):c+' a '+m[1]+(m[2]==='%'?' %':'');
  if(/^(encore|encore un peu|recommence|refais(-le)?|la meme chose)$/.test(s)&&!cree&&(VERB.test(c)||/\b(suivante|precedente)\b/.test(c)))return c;
  m=s.match(/^(allume|rallume|eteins|ouvre|ferme|baisse|monte|coupe|arrete)(?:[- ](?:la|le|les|ca))?(?: (?:un peu|encore|aussi))*$/);
  if(m&&!cree){let obj=c.replace(VERB,'').replace(/\s*\b(?:a )?\d+(?:,\d+)?\s*(?:%|degres?|pour cent)?\s*$/,'').trim();
   if(!obj||!(VERB.test(c)||/^(chauffage|volets?|lumieres?|radio)\b/.test(c)))return null;
   if(/^(baisse|monte)$/.test(m[1])&&!/\b(volets?|chauffage|lumieres?|son|volume)\b/.test(obj))obj=ROOM.test(obj)?'la lumiere dans '+(ART[obj.match(ROOM)[1]]||'la salle de bain'):'le son';
   return m[1]+' '+obj}
  return null}

 /* ---- mémoire : « souviens-toi que… », « où sont… », « oublie… » ---- */
 function souvenir(q,strict){if(!MEM.length)return null;const W=mots(q);if(!W.length)return null;
  const S=MEM.map(f=>{const F=mots(f.t);return {f,n:W.filter(w=>F.includes(w)).length}}).filter(x=>x.n&&(strict?x.n===W.length:x.n/W.length>=.5)).sort((a,b)=>b.n-a.n||b.f.at-a.f.at);
  if(!S.length)return null;const top=S.filter(x=>x.n===S[0].n).slice(0,3);
  return {t:["Tu m'as dit :",...top.map(x=>'« '+esc(x.f.t)+' »')]}}
 function memoire(q,t){let m;
  if(m=q.match(/^(?:souviens[- ]toi|rappelle[- ]toi|retiens|m[ée]morise|n'oublie pas)\s*(?:bien\s+)?(?:que |qu'|de |:)?\s*(.{3,})$/i)){const f=cap(m[1].replace(/[.\s]+$/,''));
   MEM=MEM.filter(x=>norm(x.t)!==norm(f));MEM.push({t:f,at:Date.now()});MEM=MEM.slice(-200);saveM();return R("C'est retenu : « "+esc(f)+' ».')}
  if(/^(qu'est[- ]ce que tu (sais|as retenu)( de moi)?|tes souvenirs|(que|de quoi) te souviens[- ]tu|montre ta memoire|ta memoire)$/.test(t))return R(MEM.length?["Voici ce que j'ai retenu :",...MEM.slice(-10).map(x=>'• '+esc(x.t))]:"Rien pour l'instant. Dis par exemple : « souviens-toi que la clé du garage est dans le tiroir ».");
  if(m=t.match(/^oublie (?:le |mon )?raccourci (.+)$/)){const k=RAC.length;RAC=RAC.filter(x=>x.k!==m[1]);saveR();return R(k>RAC.length?'Raccourci supprimé.':'Je ne connais pas ce raccourci.')}
  if(m=q.match(/^oublie\s+(?:que |qu'|ce que je t'ai dit sur )?(.+)$/i)){const W=mots(m[1]),L=W.length?MEM.filter(f=>{const F=mots(f.t);return W.every(w=>F.includes(w))}):[];
   if(!L.length)return R("Je n'ai rien retenu là-dessus.");if(L.length>1)return R(['Plusieurs souvenirs correspondent, sois plus précis :',...L.slice(0,5).map(x=>'• '+esc(x.t))]);
   MEM=MEM.filter(x=>x!==L[0]);saveM();return R("C'est oublié : « "+esc(L[0].t)+' ».')}
  if(m=q.match(/^(?:appelle[- ]moi|je m'appelle)\s+([\p{L}' -]{2,24})$/iu)){const n=cap(m[1].trim());o.setName(n);return R('Entendu, '+esc(n)+'.')}
  if(/^(ou|c'est quoi|quel|quelle|quels|quelles|qui|quand|combien|que sais-tu|qu'est[- ]ce que tu sais|tu sais|rappelle[- ]moi)\b/.test(t)&&!/\b\d+ ?(min|minutes?|h|heures?|secondes?)\b/.test(t)){const s=souvenir(t,true);if(s)return {r:s}}
  return null}

 /* ---- raccourcis : « quand je dis apéro, allume le salon à 30 et mets Nostalgie » ---- */
 function raccourci(q,t){let m=q.match(/^(?:quand|si|lorsque) je (?:te )?dis\s+[«"“]?\s*(.+?)\s*[»"”]?\s*[,:]?\s+(?:alors\s+)?(?:tu\s+)?((?:allume|rallume|éteins|eteins|ouvre|ferme|mets|lance|baisse|monte|coupe|active|désactive|desactive|règle|regle|démarre|demarre|chauffage|fais|affiche)(?=\s)[\s\S]+)$/i);
  if(m){const k=norm(m[1]).replace(/[\s,]+$/,'');if(!k)return null;RAC=RAC.filter(x=>x.k!==k);RAC.push({k,n:m[1].replace(/[\s,]+$/,''),a:m[2].trim()});saveR();return R(`C'est noté. Quand tu diras « ${esc(m[1].replace(/[\s,]+$/,''))} », je ferai : ${esc(m[2].trim())}.`)}
  if(/^(mes |les |liste des )?raccourcis$/.test(t))return R(RAC.length?['Tes raccourcis :',...RAC.map(x=>`• « ${esc(x.n)} » : ${esc(x.a)}`)]:'Aucun raccourci. Dis par exemple : « quand je dis apéro, allume le salon à 30 et mets Nostalgie ».');
  const x=RAC.find(x=>x.k===t.replace(/[\s,]+$/,''));return x?{q:x.a,rac:1}:null}

 /* ---- la semaine météo : comparer les jours, pas seulement en lire un ---- */
 function semaine(t){const w=o.wx(),J=w?.jours;if(!J?.length)return null;const D=J.slice(0,7).map((j,i)=>({...j,i,q:jour(j.date,i)}));
  const we=/week[- ]?end/.test(t),met=/\b(meteo|temps|pleut|pleuvoir|pluie|beau|soleil|froid|chaud|gel|neige)\b/.test(t);
  if(we&&(met||/fera|fait/.test(t))){const L=D.filter(d=>[0,6].includes(new Date(d.date+'T12:00').getDay()));if(!L.length)return null;
   return {t:L.map(d=>`${cap(d.q)} : ${esc(d.cond.toLowerCase())}, de ${d.min}° à ${d.max}°, ${d.pluie} % de risque de pluie.`)}}
  if(/\b(semaine|prochains jours|7 jours)\b/.test(t)&&met){const c=D.reduce((a,b)=>b.max>a.max?b:a),f=D.reduce((a,b)=>b.min<a.min?b:a),p=D.filter(d=>d.pluie>=50);
   return {t:[`Le plus doux : ${c.q} avec ${c.max}°. Le plus froid : ${f.q} avec ${f.min}°.`,p.length===D.length?'Pluie probable tous les jours.':p.length?'Pluie probable '+list(p.map(d=>d.q))+'.':'Pas de pluie marquée cette semaine.']}}
  if(/\b(quand|quel jour)\b/.test(t)){
   if(/\b(laver|peindre|peinture|barbecue|tondre|jardin|dehors|beau|sec|soleil|meilleur)\b|pas pleu/.test(t)){const b=D.filter(d=>d.i||new Date().getHours()<16).sort((a,b)=>a.pluie-b.pluie||(a.mm||0)-(b.mm||0)||b.max-a.max)[0];
    return {t:[`Le meilleur jour est ${b.q} : ${esc(b.cond.toLowerCase())}, ${b.pluie} % de risque de pluie, de ${b.min}° à ${b.max}°, vent ${b.vent} km/h.`,...(b.pluie>=50?['Mais la pluie reste probable même ce jour-là.']:/pein/.test(t)&&b.max<=10?['Attention, il fait froid pour peindre dehors.']:[])]}}
   if(/\bpleu|\bpluie/.test(t)){const p=D.filter(d=>d.pluie>=50);return {t:p.length?`Pluie probable ${list(p.map(d=>`${d.q} (${d.pluie} %)`))}.`:'Pas de pluie marquée dans les 7 prochains jours.'}}
   if(/\bgel/.test(t)){const g=D.filter(d=>d.min<=0);return {t:g.length?`Gel prévu ${list(g.map(d=>`${d.q} (${d.min}°)`))}.`:'Pas de gel prévu dans les 7 prochains jours.'}}}
  if(/m'habill|je mets quoi|quoi mettre|\b(manteau|pull|veste)\b/.test(t)&&!CREE.test(t)){const i=/\bdemain\b/.test(t)&&!/apres/.test(t)?1:0,d=D[i]||D[0];
   return {t:`${cap(d.q)}, de ${d.min}° à ${d.max}° : ${d.max<8?'manteau chaud'+(d.min<=0?', gants et bonnet':''):d.max<15?'une bonne veste':d.max<21?'un pull léger':'tenue légère'}${d.pluie>=50?', et prends un parapluie':''}.`}}
  return null}

 /* ---- façons de parler -> ordre connu ---- */
 function facon(t){const r=t.match(ROOM),ou=r?(ART[r[1]]||'la salle de bain'):'le salon',dehors=/\b(dehors|exterieur|demain)\b/.test(t);
  if(/\bil fait (trop |tres |tout |un peu )?(sombre|noir)\b|\bon (n'y |y )?voit rien\b/.test(t))return 'allume '+ou;
  if(/\btrop de lumiere\b|m'eblouit/.test(t))return 'baisse la lumiere'+(r?' dans '+ou:'');
  if(!dehors&&/^(il fait|on a|j'ai) (un peu |trop |vraiment |tres |super )?froid( ici| a la maison)?$|^(ca caille|je gele|on se gele)( ici)?$/.test(t))return 'monte le chauffage';
  if(!dehors&&/^(il fait|on a|j'ai) (un peu |trop |vraiment |tres |super )?chaud( ici| a la maison)?$|^on creve de chaud$/.test(t))return 'baisse le chauffage';
  if(/^(mets|lance|je veux|envie d)\S*\s*(un peu )?(de |d')?(la )?musique$|^de la musique$/.test(t))return 'mets la radio';
  if(/^(c'est |le son est )?(trop fort|moins fort)$/.test(t))return 'baisse le son';
  if(/^(c'est )?(pas assez fort|plus fort)$/.test(t))return 'monte le son';
  if(/^(je vais au (boulot|travail)|on (part|s'en va|y va))$/.test(t))return 'je pars';
  if(/^(je suis (rentre|la)|on est (rentres?|la)|me revoila)$/.test(t))return 'je rentre';
  return null}

 function bavarder(t){
  if(/^(tais[- ]toi|chut|silence|stop|arrete de parler)$/.test(t)){try{speechSynthesis.cancel()}catch(e){}return R(null,{skip:1})}
  if(/^(repete|tu peux repeter|redis( le| ca)?|pardon|quoi|comment)$/.test(t)&&o.lastReply())return R(o.lastReply());
  if(/\bblague\b/.test(t)&&!CREE.test(t))return R(BLAGUES[joke++%BLAGUES.length]);
  if(/^(comment )?(ca|tu) va(s)?( bien)?$/.test(t))return R('Très bien, merci. Prêt à t\'aider.');
  if(/^ce que tu n'as pas compris$|^phrases? (non|pas) comprises?$/.test(t))return R(RATE.length?["Je n'ai pas su répondre à :",...RATE.slice(-12).map(x=>'• '+esc(x))]:"Aucune phrase en attente.");
  if(/^(annule|annuler|defais)( (ca|la derniere action|le dernier ordre))?$|^(remets|reviens) comme avant$/.test(t)&&undo){const J=o.home();if(!J)return null;Object.assign(J.H,JSON.parse(undo));undo=null;J.saveH();J.renderHome();return R("C'est annulé, la maison est comme avant.",{demo:1})}
  return null}

 let snap=null;
 return {
  /* renvoie {r:réponse} ou {q:phrase à traiter, dit:phrase reformulée à montrer} */
  before(raw){const J=o.home();snap=J?JSON.stringify(J.H):null;let q=lieux(polite(raw)),t=norm(q),dit=null;
   const c=raccourci(q,t)||memoire(q,t);if(c?.r)return c;
   if(c?.q){q=polite(c.q);t=norm(q);dit=q}
   else{const f=follow(t)||facon(t);if(f){q=f;t=norm(f);dit=f}}
   const b=dit?null:bavarder(t);if(b)return b;
   const s=semaine(t);if(s){ctx={t,at:Date.now()};if(dit)s.dit=dit;return {r:s}}
   return {q,dit}},
  fix,
  recall:q=>souvenir(q,false),
  after(q,ok){const t=norm(q);if(ok)ctx={t,at:Date.now()};
   else{RATE=[...RATE.filter(x=>norm(x)!==t),String(q).slice(0,120)].slice(-50);store.set('jv-rates',RATE)}
   const J=o.home();if(J&&snap&&JSON.stringify({...J.H,log:0})!==JSON.stringify({...JSON.parse(snap),log:0}))undo=snap;snap=null},
  /* rien compris : les ordres les plus proches, à toucher */
  suggest(q){const W=norm(q).replace(/['-]/g,' ').split(' ').filter(w=>w.length>3).map(near),S=[['Météo demain','meteo temps pluie demain soleil froid semaine'],['Allume le salon','allume lumiere lumieres salon lampe'],['Éteins tout','eteins coupe arrete tout'],['Ferme les volets','volet volets ferme ouvre'],['Chauffage à 20','chauffage chaud froid temperature'],['Mets la radio','radio musique nostalgie chanson volume'],['Minuteur 10 min','minuteur rappelle previens minutes'],['Ma liste de courses','courses liste acheter magasin'],['On mange quoi ce soir ?','mange repas recette diner cuisine'],['Mes rendez-vous','rendez agenda planning prevu'],['Combien de bois ?','bois steres poele panier'],['Briefing','briefing resume point nouvelles']];
   const L=S.map(([n,k])=>[n,W.filter(w=>k.split(' ').includes(w)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
   return [...new Set([...L,'Briefing','Météo demain','Mes rendez-vous'])].slice(0,3)}
 }}

/* ---- la meilleure voix française de l'appareil, ou celle choisie avec le bouton Voix ---- */
const note=v=>(/natural|online|premium|enhanced|neural|siri/i.test(v.name)?10:0)+(/google/i.test(v.name)?5:0)+(/henri|thomas|paul|remy|rémy|nicolas|daniel|claude|homme|male/i.test(v.name)?3:0)+(/^fr[-_]FR/i.test(v.lang)?2:0);
export function voix(){try{return speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang)).sort((a,b)=>note(b)-note(a)||a.name.localeCompare(b.name))}catch(e){return []}}
export function maVoix(){const L=voix(),n=store.get('jv-voix','');return L.find(v=>v.name===n)||L[0]||null}
export function voixSuivante(){const L=voix();if(!L.length)return null;const c=maVoix(),v=L[(L.indexOf(c)+1)%L.length];store.set('jv-voix',v.name);return {v,seule:L.length===1}}
