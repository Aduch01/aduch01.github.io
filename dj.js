/* Le Tableau — DUCH·DJ : 2 platines, table de mixage, effets, pads, jeux de lumière.
   Morceaux fabriqués dans l'appli (aucun droit d'auteur) ou MP3 de l'utilisateur. */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const root=$('#gx');
if(root){
let ac=null,master=null,mAn=null,fxBus=null,lim=null;
const SR=()=>ac.sampleRate;
const NOTE=n=>440*Math.pow(2,(n-69)/12);

/* ---------- morceaux maison ---------- */
const TRACKS=[
 {id:'house',n:'Duch House',bpm:124,key:'La m',col:'#5ef0ff'},
 {id:'electro',n:'Sunset Electro',bpm:128,key:'Fa m',col:'#ff4fd8'},
 {id:'techno',n:'Techno Nuit',bpm:130,key:'Ré m',col:'#ffb020'},
 {id:'bigroom',n:'Big Room Drop',bpm:126,key:'Sol m',col:'#30d158'},
 {id:'hiphop',n:'Old School 92',bpm:92,key:'Do m',col:'#bf9bff'}];
function noiseBuf(O,len){const b=O.createBuffer(1,Math.ceil(O.sampleRate*len),O.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
async function renderTrack(t){
 const beat=60/t.bpm,bars=16,len=bars*4*beat,sr=44100,O=new OfflineAudioContext(2,Math.ceil(len*sr),sr);
 const out=O.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=4;out.connect(O.destination);
 const bus=O.createGain();bus.gain.value=.8;bus.connect(out);
 const pump=O.createGain();pump.connect(bus); // « sidechain » : les nappes respirent avec le kick
 const nz=noiseBuf(O,1);
 const kick=(tm,hard)=>{const o=O.createOscillator(),g=O.createGain();o.frequency.setValueAtTime(hard?180:150,tm);o.frequency.exponentialRampToValueAtTime(42,tm+.12);g.gain.setValueAtTime(1,tm);g.gain.exponentialRampToValueAtTime(.001,tm+(hard?.45:.32));o.connect(g).connect(bus);o.start(tm);o.stop(tm+.5);
  pump.gain.setValueAtTime(.25,tm);pump.gain.linearRampToValueAtTime(1,tm+beat*.8)};
 const clap=(tm,v=.6)=>{const s=O.createBufferSource(),f=O.createBiquadFilter(),g=O.createGain();s.buffer=nz;f.type='bandpass';f.frequency.value=1500;f.Q.value=.8;g.gain.setValueAtTime(0,tm);[0,.012,.024].forEach(d=>{g.gain.setValueAtTime(v,tm+d);g.gain.exponentialRampToValueAtTime(.1,tm+d+.01)});g.gain.exponentialRampToValueAtTime(.001,tm+.25);s.connect(f).connect(g).connect(bus);s.start(tm,Math.random()*.5,.3)};
 const hat=(tm,open,v=.18)=>{const s=O.createBufferSource(),f=O.createBiquadFilter(),g=O.createGain();s.buffer=nz;f.type='highpass';f.frequency.value=8000;g.gain.setValueAtTime(v,tm);g.gain.exponentialRampToValueAtTime(.001,tm+(open?.22:.05));s.connect(f).connect(g).connect(bus);s.start(tm,Math.random()*.5,.3)};
 const synth=(tm,dur,midi,{type='sawtooth',v=.15,cut=2000,res=1,det=0,dest=pump,env=.01,sweep=0}={})=>{const g=O.createGain(),f=O.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(cut,tm);if(sweep)f.frequency.exponentialRampToValueAtTime(Math.max(80,cut*sweep),tm+dur);f.Q.value=res;
  g.gain.setValueAtTime(0,tm);g.gain.linearRampToValueAtTime(v,tm+env);g.gain.setValueAtTime(v,tm+dur*.85);g.gain.linearRampToValueAtTime(0,tm+dur);g.connect(f).connect(dest);
  (det?[-det,0,det]:[0]).forEach(dt=>{const o=O.createOscillator();o.type=type;o.frequency.value=NOTE(midi);o.detune.value=dt;o.connect(g);o.start(tm);o.stop(tm+dur+.05)})};
 const B=i=>i*beat;
 if(t.id==='hiphop'){const bass=[48,48,51,53,48,48,55,53];
  for(let bar=0;bar<bars;bar++){const b0=bar*4;
   [0,1.5,2.5].forEach(x=>kick(B(b0+x)));[1,3].forEach(x=>clap(B(b0+x),.8));
   for(let e=0;e<8;e++)hat(B(b0+e/2+(e%2?.08:0)),false,.12);
   synth(B(b0),beat*2,bass[bar%8]-12,{type:'triangle',v:.45,cut:600,dest:bus});synth(B(b0+2.5),beat*1.2,bass[(bar+3)%8]-12,{type:'triangle',v:.4,cut:600,dest:bus});
   if(bar>=4)[60,63,67].forEach(m=>synth(B(b0),beat*3.5,m+(bar%4===3?-2:0),{type:'square',v:.04,cut:1400,env:.2}))}}
 else{const prog={house:[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],electro:[[53,56,60],[49,53,56],[56,60,63],[51,55,58]],techno:[[50,53,57],[50,53,57],[48,51,55],[46,50,53]],bigroom:[[55,58,62],[51,55,58],[53,57,60],[50,53,57]]}[t.id];
  for(let bar=0;bar<bars;bar++){const b0=bar*4,ch=prog[Math.floor(bar/1)%4],root=ch[0]-24,full=bar>=4,build=bar>=12;
   for(let q=0;q<4;q++){if(!(t.id==='bigroom'&&bar>=12&&bar<16&&q>0&&bar===15))kick(B(b0+q),t.id!=='house');hat(B(b0+q+.5),true,t.id==='techno'?.12:.16);if(t.id==='techno'){hat(B(b0+q+.25),false,.08);hat(B(b0+q+.75),false,.08)}}
   [1,3].forEach(q=>clap(B(b0+q),t.id==='techno'?.35:.6));
   // basse
   if(t.id==='techno'){for(let s=0;s<16;s++)if(s%4!==0)synth(B(b0+s/4),beat*.22,root+(s%7===3?12:0),{type:'sawtooth',v:.22,cut:300+((bar*16+s)%32)*60,res:12,dest:bus,sweep:.4})}
   else for(let q=0;q<4;q++){synth(B(b0+q+.5),beat*.45,root,{type:t.id==='house'?'square':'sawtooth',v:.28,cut:t.id==='house'?700:900,res:3,dest:bus})}
   if(full){ // accords
    if(t.id==='house'){[0,1.5,3].forEach(x=>ch.forEach(m=>synth(B(b0+x),beat*.35,m+12,{v:.06,cut:2600,det:12})))}
    else if(t.id!=='techno')ch.forEach(m=>synth(B(b0),beat*4,m+12,{v:.05,cut:3500,det:18,env:.05}));
    else ch.forEach(m=>synth(B(b0),beat*4,m,{type:'triangle',v:.05,cut:900,env:.8}))}
   if(full&&(t.id==='electro'||t.id==='bigroom')){const arp=[ch[0],ch[1],ch[2],ch[1]+12,ch[2],ch[1]];for(let s=0;s<16;s++)synth(B(b0+s/4),beat*.2,arp[s%arp.length]+24,{v:t.id==='bigroom'?.07:.05,cut:4200,det:t.id==='bigroom'?25:8,res:2})}
   if(build&&t.id!=='hiphop'){const s=O.createBufferSource(),f=O.createBiquadFilter(),g=O.createGain();s.buffer=nz;s.loop=true;f.type='bandpass';f.frequency.setValueAtTime(400,B(b0));f.frequency.exponentialRampToValueAtTime(6000,B(b0+4));g.gain.setValueAtTime(.02+(bar-12)*.02,B(b0));s.connect(f).connect(g).connect(bus);s.start(B(b0));s.stop(B(b0+4))}}}
 const r=await O.startRendering();return {L:r.getChannelData(0),R:r.getChannelData(1),sr,bpm:t.bpm,name:t.n,col:t.col,key:t.key,dur:r.duration}}

/* ---------- moteur d'une platine ---------- */
function makeDeck(i){const D={i,trk:null,pos:0,rate:0,target:0,play:false,pitch:0,scr:false,scrRate:0,cue:0,hot:[null,null,null,null],loop:null,peaks:null,
 vol:.85,eq:[0,0,0],filt:0,fx:{echo:false,verb:false}};
 D.proc=ac.createScriptProcessor(1024,0,2);
 D.proc.onaudioprocess=e=>{const oL=e.outputBuffer.getChannelData(0),oR=e.outputBuffer.getChannelData(1),T=D.trk;if(!T){oL.fill(0);oR.fill(0);return}
  const L=T.L,R=T.R,N=L.length,k=T.sr/SR();const base=D.play?(1+D.pitch/100):0;D.target=D.scr?D.scrRate:base;
  for(let n=0;n<oL.length;n++){D.rate+=(D.target-D.rate)*(D.scr?.03:(D.play?.002:.0015));let p=D.pos;
   if(D.loop&&D.rate>0&&p>=D.loop[1])p=D.pos=D.loop[0]+(p-D.loop[1]);
   p=((p%N)+N)%N;const i0=p|0,f=p-i0,i1=(i0+1)%N,a=Math.min(1,Math.abs(D.rate)*1.5);oL[n]=(L[i0]+(L[i1]-L[i0])*f)*a;oR[n]=(R[i0]+(R[i1]-R[i0])*f)*a;D.pos=p+D.rate*k}};
 D.lo=ac.createBiquadFilter();D.lo.type='lowshelf';D.lo.frequency.value=180;
 D.mid=ac.createBiquadFilter();D.mid.type='peaking';D.mid.frequency.value=1100;D.mid.Q.value=.8;
 D.hi=ac.createBiquadFilter();D.hi.type='highshelf';D.hi.frequency.value=5000;
 D.lp=ac.createBiquadFilter();D.lp.type='lowpass';D.lp.frequency.value=22000;D.lp.Q.value=4;
 D.hp=ac.createBiquadFilter();D.hp.type='highpass';D.hp.frequency.value=10;D.hp.Q.value=4;
 D.fader=ac.createGain();D.xg=ac.createGain();D.an=ac.createAnalyser();D.an.fftSize=512;
 D.echoS=ac.createGain();D.echoS.gain.value=0;D.verbS=ac.createGain();D.verbS.gain.value=0;
 D.proc.connect(D.lo).connect(D.mid).connect(D.hi).connect(D.lp).connect(D.hp).connect(D.fader).connect(D.xg);
 D.fader.connect(D.an);D.xg.connect(master);D.xg.connect(D.echoS);D.xg.connect(D.verbS);D.echoS.connect(echo.in);D.verbS.connect(verb);
 return D}
let echo=null,verb=null,decks=[],xf=.5,mvol=.9;
async function boot(){if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();
 master=ac.createGain();master.gain.value=mvol;lim=ac.createDynamicsCompressor();lim.threshold.value=-3;lim.ratio.value=20;mAn=ac.createAnalyser();mAn.fftSize=1024;master.connect(lim).connect(mAn).connect(ac.destination);
 const d=ac.createDelay(2),fb=ac.createGain(),wet=ac.createGain(),inp=ac.createGain();fb.gain.value=.45;wet.gain.value=.6;inp.connect(d);d.connect(fb).connect(d);d.connect(wet).connect(master);echo={in:inp,d};
 verb=ac.createConvolver();const len=ac.sampleRate*2.8,ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);for(let k=0;k<len;k++)x[k]=(Math.random()*2-1)*Math.pow(1-k/len,2.6)}verb.buffer=ir;const vw=ac.createGain();vw.gain.value=.55;verb.connect(vw).connect(master);
 decks=[makeDeck(0),makeDeck(1)];mixAll();for(const D of decks)drawDeck(D)}
const dB=v=>Math.pow(10,v/20);
function mixAll(){if(!ac)return;const t=ac.currentTime;
 decks.forEach((D,i)=>{const x=i===0?Math.cos(xf*Math.PI/2):Math.sin(xf*Math.PI/2);D.xg.gain.setTargetAtTime(Math.min(1,x*1.42),t,.01);D.fader.gain.setTargetAtTime(D.vol*D.vol,t,.01);
  const g=v=>v<=-25?-40:v;D.lo.gain.setTargetAtTime(g(D.eq[0]),t,.02);D.mid.gain.setTargetAtTime(g(D.eq[1]),t,.02);D.hi.gain.setTargetAtTime(g(D.eq[2]),t,.02);
  const f=D.filt;D.lp.frequency.setTargetAtTime(f<0?Math.max(120,22000*Math.pow(10,f*2.2)):22000,t,.02);D.hp.frequency.setTargetAtTime(f>0?Math.min(9000,20*Math.pow(10,f*2.6)):10,t,.02);
  D.echoS.gain.setTargetAtTime(D.fx.echo?.7:0,t,.05);D.verbS.gain.setTargetAtTime(D.fx.verb?.8:0,t,.05)});
 master.gain.setTargetAtTime(mvol,t,.02);
 const b=decks.find(D=>D.trk&&D.play)?.trk.bpm||124,bd=decks.find(D=>D.trk&&D.play);echo.d.delayTime.setTargetAtTime(60/((bd?bd.trk.bpm*(1+bd.pitch/100):b))*.75,t,.05)}

/* ---------- interface d'une platine ---------- */
function deckHTML(i){return `<div class="gx-top"><select class="gx-load" data-a="load" aria-label="Choisir un morceau"><option value="">Charger un morceau…</option>${TRACKS.map(t=>`<option value="${t.id}">${t.n} · ${t.bpm}</option>`).join('')}<option value="file">📁 Mon MP3…</option></select><input type="file" accept="audio/*" hidden class="gx-file"></div>
 <div class="gx-disp"><div class="gx-tt"><b class="gx-name">— Aucun morceau —</b><small class="gx-meta">Platine ${i?'B':'A'}</small></div><div class="gx-bpm"><b>---.-</b><small>BPM</small></div><div class="gx-time"><b>-0:00</b><small>restant</small></div></div>
 <canvas class="gx-wave"></canvas>
 <div class="gx-body"><div class="gx-jogw"><div class="gx-jog"><div class="gx-ring"></div><div class="gx-plat"><i class="gx-dot"></i><div class="gx-center"><b>${i?'B':'A'}</b></div></div></div></div>
  <div class="gx-pitchw"><small>TEMPO</small><input type="range" class="gx-pitch" min="-8" max="8" step="0.05" value="0" orient="vertical" aria-label="Tempo"><b class="gx-pv">0,0 %</b><button type="button" class="gx-sm" data-a="sync">SYNC</button></div></div>
 <div class="gx-hot">${[0,1,2,3].map(k=>`<button type="button" class="gx-hc" data-a="hot" data-k="${k}">${k+1}</button>`).join('')}<button type="button" class="gx-hc gx-lp" data-a="loop">LOOP 4</button></div>
 <div class="gx-tr"><button type="button" class="gx-big gx-cue" data-a="cue">CUE</button><button type="button" class="gx-big gx-play" data-a="play">▶︎❚❚</button></div>`}
function mixerHTML(){const ch=i=>`<div class="gx-ch" data-d="${i}"><div class="gx-chn">${i?'B':'A'}</div>
 ${['HI','MID','LOW'].map((n,k)=>`<div class="gx-knob" data-k="eq${2-k}" data-min="-26" data-max="6" data-v="0"><i></i><small>${n}</small></div>`).join('')}
 <div class="gx-knob gx-fk" data-k="filt" data-min="-1" data-max="1" data-v="0"><i></i><small>FILTER</small></div>
 <div class="gx-fxb"><button type="button" class="gx-sm" data-fx="echo">ECHO</button><button type="button" class="gx-sm" data-fx="verb">REVERB</button></div>
 <div class="gx-fadw"><canvas class="gx-vu"></canvas><input type="range" class="gx-fad" min="0" max="1" step="0.01" value="0.85" orient="vertical" aria-label="Volume ${i?'B':'A'}"></div></div>`;
 return `<div class="gx-mtop"><b>MIXER</b><div class="gx-knob" data-k="master" data-min="0" data-max="1.2" data-v="0.9"><i></i><small>MASTER</small></div></div><div class="gx-chs">${ch(0)}${ch(1)}</div>
 <div class="gx-xfw"><small>A</small><input type="range" id="gx-xf" min="0" max="1" step="0.005" value="0.5" aria-label="Crossfader"><small>B</small></div>`}
$('#gx-d0').innerHTML=deckHTML(0);$('#gx-d1').innerHTML=deckHTML(1);$('#gx-mixer').innerHTML=mixerHTML();
const PADS=[['horn','📯 AIR HORN','#ff3b30'],['siren','🚨 SIRÈNE','#ff9f0a'],['riser','🚀 MONTÉE','#5ef0ff'],['drop','💥 DROP','#bf5af2'],['clap','👏 CLAP','#30d158'],['laser','⚡ LASER','#ffd60a'],['scratch','💿 SCRATCH','#ff4fd8'],['stop','⏹ BRAKE','#8e8e93']];
$('#gx-pads').innerHTML=PADS.map(([k,n,c])=>`<button type="button" class="gx-pad" data-pad="${k}" style="--c:${c}">${n}</button>`).join('');

const el=(D,sel)=>$('#gx-d'+D.i+' '+sel);
function peaksOf(T,n=700){const P=new Float32Array(n),N=T.L.length,st=Math.floor(N/n);for(let i=0;i<n;i++){let m=0;for(let k=i*st;k<(i+1)*st;k+=8){const v=Math.abs(T.L[k]);if(v>m)m=v}P[i]=m}return P}
async function load(D,id,file){await boot();if(ac.state==='suspended')ac.resume();el(D,'.gx-name').textContent=file?'Chargement…':'Création du morceau… (quelques secondes)';
 let T;try{if(file){const ab=await file.arrayBuffer(),b=await ac.decodeAudioData(ab);T={L:b.getChannelData(0),R:b.numberOfChannels>1?b.getChannelData(1):b.getChannelData(0),sr:b.sampleRate,bpm:null,name:file.name.replace(/\.[^.]+$/,''),col:'#ffd60a',key:'',dur:b.duration}}
  else{const t=TRACKS.find(x=>x.id===id);T=await renderTrack(t)}}catch(e){el(D,'.gx-name').textContent='Fichier illisible';return}
 D.play=false;D.trk=T;D.pos=0;D.cue=0;D.hot=[null,null,null,null];D.loop=null;D.peaks=peaksOf(T);
 el(D,'.gx-name').textContent=T.name;el(D,'.gx-meta').textContent=(T.key?T.key+' · ':'')+fmt(T.dur);el(D,'.gx-name').style.color=T.col;
 $('#gx-d'+D.i).style.setProperty('--dc',T.col);ui(D)}
const fmt=s=>{s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')};
function ui(D){const r=$('#gx-d'+D.i);r.querySelector('.gx-play').classList.toggle('on',D.play);r.querySelector('.gx-lp').classList.toggle('on',!!D.loop);
 r.querySelectorAll('.gx-hc[data-k]').forEach(b=>b.classList.toggle('set',D.hot[+b.dataset.k]!=null));r.querySelector('.gx-pv').textContent=(D.pitch>0?'+':'')+D.pitch.toFixed(1).replace('.',',')+' %'}
const beatS=D=>60/(D.trk.bpm||120)*D.trk.sr;
for(const i of [0,1]){const R=$('#gx-d'+i);
 R.addEventListener('change',e=>{const D=decks[i];if(e.target.classList.contains('gx-load')){const v=e.target.value;if(v==='file'){R.querySelector('.gx-file').click()}else if(v){boot().then(()=>load(decks[i],v))}e.target.value=''}
  if(e.target.classList.contains('gx-file')&&e.target.files[0])boot().then(()=>load(decks[i],null,e.target.files[0]))});
 R.addEventListener('input',e=>{if(e.target.classList.contains('gx-pitch')&&decks[i]){decks[i].pitch=+e.target.value;ui(decks[i]);mixAll()}});
 R.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;await boot();if(ac.state==='suspended')ac.resume();const D=decks[i];if(!D.trk&&b.dataset.a!=='load')return;const a=b.dataset.a;
  if(a==='play'){D.play=!D.play}
  else if(a==='cue'){if(D.play){D.play=false;D.pos=D.cue}else{D.cue=D.pos}}
  else if(a==='hot'){const k=+b.dataset.k;if(D.hot[k]==null)D.hot[k]=D.pos;else{D.pos=D.hot[k];D.play=true}}
  else if(a==='loop'){if(D.loop)D.loop=null;else{const bs=beatS(D),st=Math.round(D.pos/bs)*bs;D.loop=[st,st+bs*4]}}
  else if(a==='sync'){const O=decks[1-i];if(O.trk&&O.trk.bpm&&D.trk.bpm){const ob=O.trk.bpm*(1+O.pitch/100);D.pitch=clamp((ob/D.trk.bpm-1)*100,-8,8);R.querySelector('.gx-pitch').value=D.pitch;
    if(O.play){const ph=(O.pos%beatS(O))/beatS(O);D.pos=Math.round(D.pos/beatS(D))*beatS(D)+ph*beatS(D)}mixAll()}}
  ui(D);mixAll()});
 R.addEventListener('contextmenu',e=>{const b=e.target.closest('.gx-hc[data-k]');if(b&&decks[i]){e.preventDefault();decks[i].hot[+b.dataset.k]=null;ui(decks[i])}});
 /* jog : scratch */
 const J=R.querySelector('.gx-jog');let a0=0,acc=0,lt=0,drag=false;const cen=()=>{const r=J.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
 J.addEventListener('pointerdown',async e=>{e.preventDefault();await boot();if(ac.state==='suspended')ac.resume();const D=decks[i];if(!D.trk)return;drag=true;J.setPointerCapture(e.pointerId);const [cx,cy]=cen();a0=Math.atan2(e.clientY-cy,e.clientX-cx);acc=0;lt=performance.now();D.scr=true;D.scrRate=0;J.classList.add('hold')});
 J.addEventListener('pointermove',e=>{if(!drag)return;const [cx,cy]=cen(),a=Math.atan2(e.clientY-cy,e.clientX-cx);let d=a-a0;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;a0=a;acc+=d});
 const up=()=>{if(!drag)return;drag=false;J.classList.remove('hold');if(decks[i])decks[i].scr=false};J.addEventListener('pointerup',up);J.addEventListener('pointercancel',up);
 J._tick=t=>{const D=decks[i];if(!drag||!D)return;const dt=Math.max(8,t-lt)/1000;lt=t;D.scrRate=clamp(acc/(2*Math.PI)/dt/0.5556,-5,5);acc=0};
 /* forme d'onde : toucher pour se placer */
 R.querySelector('.gx-wave').addEventListener('pointerdown',e=>{const D=decks[i];if(!D||!D.trk)return;const r=e.currentTarget.getBoundingClientRect();D.pos=(e.clientX-r.left)/r.width*D.trk.L.length})}
/* table de mixage */
const M=$('#gx-mixer');
M.addEventListener('input',async e=>{await boot();const t=e.target;if(t.id==='gx-xf'){xf=+t.value}else if(t.classList.contains('gx-fad')){decks[+t.closest('.gx-ch').dataset.d].vol=+t.value}mixAll()});
M.addEventListener('click',async e=>{const b=e.target.closest('[data-fx]');if(!b)return;await boot();const D=decks[+b.closest('.gx-ch').dataset.d];D.fx[b.dataset.fx]=!D.fx[b.dataset.fx];b.classList.toggle('on',D.fx[b.dataset.fx]);mixAll()});
/* boutons rotatifs */
function knobSet(k,v){const mn=+k.dataset.min,mx=+k.dataset.max;v=clamp(v,mn,mx);k.dataset.v=v;k.querySelector('i').style.transform=`rotate(${-135+(v-mn)/(mx-mn)*270}deg)`;
 const key=k.dataset.k,ch=k.closest('.gx-ch');if(!ac)return;if(key==='master'){mvol=v}else{const D=decks[+ch.dataset.d];if(key==='filt')D.filt=Math.abs(v)<.04?0:v;else D.eq[+key.slice(2)]=v}mixAll()}
root.querySelectorAll('.gx-knob').forEach(k=>{knobSet(k,+k.dataset.v);let y0=null,v0=0;
 k.addEventListener('pointerdown',async e=>{e.preventDefault();await boot();y0=e.clientY;v0=+k.dataset.v;k.setPointerCapture(e.pointerId)});
 k.addEventListener('pointermove',e=>{if(y0==null)return;const mn=+k.dataset.min,mx=+k.dataset.max;knobSet(k,v0+(y0-e.clientY)/150*(mx-mn))});
 k.addEventListener('pointerup',()=>{y0=null});k.addEventListener('dblclick',()=>knobSet(k,k.dataset.k==='master'?.9:0))});
/* pads */
function pad(k){const t=ac.currentTime,g=ac.createGain();g.connect(master);const nz=()=>{const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;return s};
 if(k==='horn'){[0,.28,.42,.56].forEach((st,j)=>{[466,554,698].forEach(f=>{const o=ac.createOscillator(),gg=ac.createGain(),lp=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(f*.97,t+st);o.frequency.linearRampToValueAtTime(f,t+st+.05);lp.type='lowpass';lp.frequency.value=3000;gg.gain.setValueAtTime(0,t+st);gg.gain.linearRampToValueAtTime(.12,t+st+.02);gg.gain.setValueAtTime(.12,t+st+(j===3?.7:.18));gg.gain.linearRampToValueAtTime(0,t+st+(j===3?.9:.24));o.connect(lp).connect(gg).connect(g);o.start(t+st);o.stop(t+st+1)})});g.gain.value=.9}
 else if(k==='siren'){const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain();o.type='square';o.frequency.value=900;l.frequency.value=3;lg.gain.value=350;l.connect(lg).connect(o.frequency);const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2500;o.connect(lp).connect(g);g.gain.setValueAtTime(.12,t);g.gain.linearRampToValueAtTime(0,t+2.2);o.start(t);l.start(t);o.stop(t+2.3);l.stop(t+2.3)}
 else if(k==='riser'){const s=nz(),f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=3;f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(9000,t+3.8);s.connect(f).connect(g);g.gain.setValueAtTime(.05,t);g.gain.linearRampToValueAtTime(.45,t+3.8);g.gain.linearRampToValueAtTime(0,t+3.9);s.loop=true;s.start(t);s.stop(t+4);
  const o=ac.createOscillator(),og=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(880,t+3.8);og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(.06,t+3.8);og.gain.linearRampToValueAtTime(0,t+3.9);o.connect(og).connect(master);o.start(t);o.stop(t+4)}
 else if(k==='drop'){const o=ac.createOscillator();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(30,t+1.4);const ws=ac.createWaveShaper(),c=new Float32Array(256);for(let i=0;i<256;i++)c[i]=Math.tanh((i/128-1)*3);ws.curve=c;o.connect(ws).connect(g);g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.001,t+1.6);o.start(t);o.stop(t+1.7);
  const s=nz(),f=ac.createBiquadFilter(),ng=ac.createGain();f.type='lowpass';f.frequency.setValueAtTime(8000,t);f.frequency.exponentialRampToValueAtTime(200,t+1.2);ng.gain.setValueAtTime(.4,t);ng.gain.exponentialRampToValueAtTime(.001,t+1.3);s.connect(f).connect(ng).connect(master);s.start(t);s.stop(t+1.4)}
 else if(k==='clap'){[0,.012,.026].forEach(d=>{const s=nz(),f=ac.createBiquadFilter(),gg=ac.createGain();f.type='bandpass';f.frequency.value=1600;gg.gain.setValueAtTime(.7,t+d);gg.gain.exponentialRampToValueAtTime(.001,t+d+.18);s.connect(f).connect(gg).connect(g);s.start(t+d,0,.2)})}
 else if(k==='laser'){for(let j=0;j<3;j++){const o=ac.createOscillator(),gg=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(2400,t+j*.12);o.frequency.exponentialRampToValueAtTime(120,t+j*.12+.25);gg.gain.setValueAtTime(.12,t+j*.12);gg.gain.exponentialRampToValueAtTime(.001,t+j*.12+.26);o.connect(gg).connect(g);o.start(t+j*.12);o.stop(t+j*.12+.3)}}
 else if(k==='scratch'){const D=decks.find(x=>x.trk&&x.play)||decks.find(x=>x.trk);if(!D)return;let n=0;D.scr=true;const seq=[2.5,-2.5,3,-3,2,-2,3.5,-3.5];const it=setInterval(()=>{D.scrRate=seq[n%seq.length];if(++n>=seq.length){clearInterval(it);D.scr=false}},85)}
 else if(k==='stop'){decks.forEach(D=>{if(D.play){D.play=false;ui(D)}})}}
$('#gx-pads').addEventListener('pointerdown',async e=>{const b=e.target.closest('[data-pad]');if(!b)return;e.preventDefault();await boot();if(ac.state==='suspended')ac.resume();pad(b.dataset.pad);b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit')});

/* ---------- dessin : formes d'onde, jogs, VU, lumières ---------- */
function drawDeck(D){const R=$('#gx-d'+D.i),cv=R.querySelector('.gx-wave'),W=cv.clientWidth,H=cv.clientHeight;if(!W)return;const d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(W*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
 const x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);x.fillStyle='#07080b';x.fillRect(0,0,W,H);
 if(!D.trk){x.fillStyle='rgba(255,255,255,.25)';x.font='12px Inter,system-ui';x.textAlign='center';x.fillText('Charge un morceau',W/2,H/2+4);return}
 const P=D.peaks,n=P.length,N=D.trk.L.length,pp=((D.pos%N)+N)%N/N,col=D.trk.col;
 for(let i=0;i<n;i++){const xx=i/n*W,h=P[i]*H*.92;x.fillStyle=i/n<pp?col:'rgba(255,255,255,.35)';x.fillRect(xx,(H-h)/2,Math.max(1,W/n),h)}
 if(D.loop){x.fillStyle='rgba(48,209,88,.22)';x.fillRect(D.loop[0]/N*W,0,(D.loop[1]-D.loop[0])/N*W,H)}
 D.hot.forEach((h,k)=>{if(h==null)return;x.fillStyle='#ff9f0a';x.fillRect(h/N*W-1,0,2,H);x.font='bold 9px Inter';x.fillText(k+1,h/N*W+3,10)});
 x.fillStyle='#fff';x.fillRect(pp*W-1,0,2,H);
 const bpm=D.trk.bpm?D.trk.bpm*(1+D.pitch/100):null;R.querySelector('.gx-bpm b').textContent=bpm?bpm.toFixed(1):'—';
 R.querySelector('.gx-time b').textContent='-'+fmt(D.trk.dur*(1-pp))}
const angs=[0,0];
function frame(t){requestAnimationFrame(frame);const vis=root.getBoundingClientRect();if(vis.bottom<0||vis.top>innerHeight||document.hidden)return;
 if(!ac){drawLights(t,0);return}
 [0,1].forEach(i=>{const D=decks[i],R=$('#gx-d'+i),J=R.querySelector('.gx-jog');J._tick&&J._tick(t);angs[i]+=D.rate*0.5556*360/60;R.querySelector('.gx-plat').style.transform=`rotate(${angs[i]%360}deg)`;R.querySelector('.gx-ring').classList.toggle('on',Math.abs(D.rate)>.05);
  drawDeck(D);
  const cv=M.querySelectorAll('.gx-vu')[i],W=cv.clientWidth,H=cv.clientHeight;if(W){if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;const x=cv.getContext('2d'),a=new Float32Array(D.an.fftSize);D.an.getFloatTimeDomainData(a);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v));D.vu=Math.max(pk,(D.vu||0)*.92);
   const sg=16,on=Math.round(Math.min(1,D.vu*1.1)*sg);x.clearRect(0,0,W,H);for(let j=0;j<sg;j++){const r=j/(sg-1);x.fillStyle=j<on?(r>.85?'#ff3b30':r>.65?'#ffcc00':'#30dc5a'):'rgba(255,255,255,.07)';x.fillRect(0,H-(j+1)*H/sg+1,W,H/sg-2)}}});
 const f=new Uint8Array(mAn.frequencyBinCount);mAn.getByteFrequencyData(f);let bass=0;for(let k=1;k<8;k++)bass+=f[k];drawLights(t,bass/7/255)}
let lv=0;
function drawLights(t,e){const cv=$('#gx-lights'),W=cv.clientWidth,H=cv.clientHeight;if(!W)return;if(cv.width!==W){cv.width=W;cv.height=H}const x=cv.getContext('2d');lv=Math.max(e,lv*.9);
 x.fillStyle='#030307';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';
 const cols=['#ff2bd6','#5ef0ff','#ffd60a','#30d158','#bf5af2','#ff3b30'];
 for(let i=0;i<10;i++){const sx=W*(i+.5)/10,a=Math.sin(t/900+i*1.3)*.6+(i%2?.3:-.3),len=H*2.6,g=x.createLinearGradient(sx,0,sx+Math.sin(a)*len,len);const c=cols[i%cols.length];g.addColorStop(0,c);g.addColorStop(1,'transparent');
  x.globalAlpha=.08+lv*.55;x.strokeStyle=g;x.lineWidth=2+lv*6;x.beginPath();x.moveTo(sx,0);x.lineTo(sx+Math.sin(a)*len,len);x.stroke();
  x.globalAlpha=.4+lv*.6;x.fillStyle=c;x.beginPath();x.arc(sx,3,3+lv*4,0,7);x.fill()}
 x.globalAlpha=1;x.globalCompositeOperation='source-over'}
requestAnimationFrame(frame);
addEventListener('resize',()=>decks.forEach(drawDeck));
setTimeout(()=>{[0,1].forEach(i=>{const R=$('#gx-d'+i),cv=R.querySelector('.gx-wave');const x=cv.getContext('2d');cv.width=cv.clientWidth;cv.height=cv.clientHeight;x.fillStyle='#07080b';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='rgba(255,255,255,.25)';x.font='12px Inter,system-ui';x.textAlign='center';x.fillText('Charge un morceau',cv.width/2,cv.height/2+4)})},400);
}
