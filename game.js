'use strict';

// ════════════════════════════════════════
//  🎵 MÚSICA — Web Audio API
// ════════════════════════════════════════
let AC=null;
function initAudio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}
function playNote(freq,type,vol,start,dur){
  if(!AC)return;
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(vol,start);g.gain.linearRampToValueAtTime(0,start+dur);
  o.connect(g);g.connect(AC.destination);o.start(start);o.stop(start+dur+0.05);
}
function sfxJump(){if(!AC)return;playNote(300,'square',.1,AC.currentTime,.06);playNote(500,'square',.06,AC.currentTime+.04,.05);}
function sfxShoot(){if(!AC)return;playNote(800,'square',.08,AC.currentTime,.03);playNote(400,'sawtooth',.05,AC.currentTime+.02,.04);}
function sfxHurt(){if(!AC)return;[200,180,160].forEach((f,i)=>playNote(f,'sawtooth',.15,AC.currentTime+i*.04,.06));}
function sfxTrophy(){if(!AC)return;[523,659,784,1047].forEach((f,i)=>playNote(f,'sine',.16,AC.currentTime+i*.09,.18));}
function sfxTunnel(){if(!AC)return;[300,400,500,600,800].forEach((f,i)=>playNote(f,'sine',.12,AC.currentTime+i*.06,.1));}

let BGM_ON=false,BGM_TO=null;
const MELODIES=[
  [261.6,329.6,392,440,392,329.6,261.6,392],
  [220,261.6,293.7,329.6,293.7,261.6,220,293.7],
  [220,196,174.6,164.8,174.6,196,220,196],
  [261.6,293.7,349.2,440,392,349.2,261.6,349.2],
  [146.8,174.6,196,220,196,174.6,146.8,196],
  [164.8,196,220,261.6,220,196,164.8,220],
  [246.9,293.7,349.2,392,349.2,293.7,246.9,293.7],
];
function startBGM(idx){
  stopBGM(); BGM_ON=true;
  if(!AC)return;
  const notes=MELODIES[Math.min(idx,MELODIES.length-1)];
  const bpm=[148,160,120,140,110,180,200][Math.min(idx,6)];
  const beat=60/bpm;
  const master=AC.createGain();master.gain.value=0.12;master.connect(AC.destination);
  function loop(){
    if(!BGM_ON)return;
    const now=AC.currentTime+0.04;
    notes.forEach((freq,i)=>{
      const t=now+i*beat;
      const o=AC.createOscillator(),g=AC.createGain();
      o.type='square';o.frequency.value=freq;
      g.gain.setValueAtTime(0.001,t);g.gain.linearRampToValueAtTime(1,t+0.02);
      g.gain.setValueAtTime(1,t+beat*.65);g.gain.linearRampToValueAtTime(0.001,t+beat*.9);
      o.connect(g);g.connect(master);o.start(t);o.stop(t+beat);
      // bass
      const ob=AC.createOscillator(),gb=AC.createGain();
      ob.type='triangle';ob.frequency.value=freq*.5;
      gb.gain.setValueAtTime(0.001,t);gb.gain.linearRampToValueAtTime(0.5,t+0.03);
      gb.gain.linearRampToValueAtTime(0.001,t+beat*.75);
      ob.connect(gb);gb.connect(master);ob.start(t);ob.stop(t+beat);
    });
    // Kick
    for(let b=0;b<2;b++){
      const kt=AC.currentTime+0.04+b*beat*4;
      const ko=AC.createOscillator(),kg=AC.createGain();
      ko.type='sine';ko.frequency.setValueAtTime(100,kt);ko.frequency.exponentialRampToValueAtTime(30,kt+0.12);
      kg.gain.setValueAtTime(0.2,kt);kg.gain.linearRampToValueAtTime(0,kt+0.12);
      ko.connect(kg);kg.connect(master);ko.start(kt);ko.stop(kt+0.15);
    }
    BGM_TO=setTimeout(loop,notes.length*beat*1000-80);
  }
  loop();
}
function stopBGM(){BGM_ON=false;clearTimeout(BGM_TO);}

// ─── DOM HELPERS ─────────────────────────────────────────────────
const $=id=>document.getElementById(id);
function show(id){
  document.querySelectorAll('.SC').forEach(s=>s.classList.remove('on'));
  $(id).classList.add('on');
}

// ─── INPUT ───────────────────────────────────────────────────────
const K={},JP={};
window.addEventListener('keydown',e=>{
  if(!K[e.code])JP[e.code]=true;
  K[e.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyX','KeyZ','KeyQ','Enter'].includes(e.code))e.preventDefault();
});
window.addEventListener('keyup',e=>K[e.code]=false);
function clrJP(){for(const k in JP)delete JP[k];}
const jp=c=>!!JP[c];

// Touch
['tU','tL','tD','tR','tJ','tX','tQ'].forEach(id=>{
  const el=$(id);if(!el)return;
  const codes={tU:'ArrowUp',tL:'ArrowLeft',tD:'ArrowDown',tR:'ArrowRight',tJ:'ArrowUp',tX:'KeyX',tQ:'KeyQ'};
  const code=codes[id];
  const on=()=>{if(!K[code]){K[code]=true;JP[code]=true;}el.classList.add('on');};
  const off=()=>{K[code]=false;el.classList.remove('on');};
  el.addEventListener('touchstart',e=>{e.preventDefault();on();},{passive:false});
  el.addEventListener('touchend',e=>{e.preventDefault();off();},{passive:false});
  el.addEventListener('mousedown',on);
  el.addEventListener('mouseup',off);
  el.addEventListener('mouseleave',off);
});

// ─── GLOBALS ─────────────────────────────────────────────────────
let PNAME='Pulgui',SCORE=0,FRAME=0,CUR=0,UNLOCKED=0;
let HATS_OWN=['none'],HAT_EQ='none',HAT_SEL='none';
let WPNS=['pistol'],WPN='pistol';
const T=32;

// ─── CANVAS CONTEXTS ─────────────────────────────────────────────
const gCv=$('gCv'),gx=gCv.getContext('2d');
const iCv=$('iCv'),ix=iCv.getContext('2d');
const mBg=$('mBg'),mx=mBg.getContext('2d');

// ─── DRAW PULGUI (universal) ──────────────────────────────────────
function drawPulgui(c,x,y,facing,inv,hat,scale=1){
  if(inv>0&&Math.floor(inv/5)%2===1)return;
  c.save();
  if(scale!==1){c.translate(x+9*scale,y+11*scale);c.scale(scale,scale);c.translate(-9,-11);x=0;y=0;}
  if(facing<0){c.translate(x+18,0);c.scale(-1,1);x=0;}
  // Shadow
  c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(x+9,y+24,9,3,0,0,Math.PI*2);c.fill();
  // Legs
  c.fillStyle='#111';c.fillRect(x+1,y+18,5,5);c.fillRect(x+7,y+18,5,5);c.fillRect(x+13,y+18,5,5);
  // Shoes
  c.fillStyle='#222';c.fillRect(x,y+22,7,3);c.fillRect(x+6,y+22,7,3);c.fillRect(x+12,y+22,7,3);
  // Body (overalls)
  c.fillStyle='#c0392b';c.fillRect(x,y+7,18,12);
  // Shirt detail
  c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x,y+7,18,4);
  // Buttons
  c.fillStyle='#f5a623';c.fillRect(x+4,y+9,3,3);c.fillRect(x+11,y+9,3,3);
  // Straps
  c.fillStyle='#a02a1e';c.fillRect(x+3,y+7,2,7);c.fillRect(x+13,y+7,2,7);
  // Head
  c.fillStyle='#f5cba7';c.fillRect(x+2,y,14,10);
  c.fillStyle='#d4a574';c.fillRect(x+2,y+7,14,3);
  // Eye
  c.fillStyle='#111';c.fillRect(x+10,y+3,3,3);
  c.fillStyle='#fff';c.fillRect(x+10,y+3,1,1);
  // Angry brow
  c.fillStyle='#111';c.fillRect(x+8,y+1,5,2);c.fillRect(x+12,y+2,2,1);
  // Smirk
  c.fillStyle='#c0392b';c.fillRect(x+6,y+7,5,2);
  // Nose
  c.fillStyle='#d4a574';c.fillRect(x+12,y+5,2,2);
  // Cheek blush
  c.fillStyle='rgba(220,80,80,.3)';c.beginPath();c.arc(x+5,y+6,2,0,Math.PI*2);c.fill();
  // Hat
  (HATS[hat]||HATS.none).draw(c,x+2,y);
  // Gun
  c.fillStyle='#555';c.fillRect(x+14,y+10,12,4);
  c.fillStyle='#333';c.fillRect(x+24,y+9,4,6);
  c.fillStyle='#f5a623';c.fillRect(x+25,y+11,3,2);
  c.restore();
}

// ─── HATS ────────────────────────────────────────────────────────
const HATS={
  none:  {name:'Sin gorro',   draw:(c,x,y)=>{}},
  red:   {name:'Gorro Rojo',  draw:(c,x,y)=>{c.fillStyle='#c0392b';c.fillRect(x+1,y-7,12,5);c.fillStyle='#a93226';c.fillRect(x,y-3,14,3);}},
  flower:{name:'Florcita',    draw:(c,x,y)=>{c.fillStyle='#e91e63';for(let a=0;a<6;a++){const r=a*Math.PI/3;c.beginPath();c.arc(x+7+Math.cos(r)*5,y-7+Math.sin(r)*4,3,0,Math.PI*2);c.fill();}c.fillStyle='#FFD700';c.beginPath();c.arc(x+7,y-7,4,0,Math.PI*2);c.fill();}},
  army:  {name:'Militar',     draw:(c,x,y)=>{c.fillStyle='#556b2f';c.fillRect(x,y-8,14,6);c.fillRect(x-1,y-3,16,3);c.fillStyle='#8B7355';c.fillRect(x+4,y-7,4,3);}},
  crown: {name:'Corona',      draw:(c,x,y)=>{c.fillStyle='#f5a623';c.fillRect(x+1,y-10,12,8);c.fillRect(x,y-3,14,3);c.fillRect(x+1,y-13,3,5);c.fillRect(x+5,y-14,3,6);c.fillRect(x+9,y-13,3,5);c.fillStyle='#e74c3c';c.fillRect(x+2,y-10,2,2);c.fillRect(x+6,y-10,2,2);c.fillRect(x+10,y-10,2,2);}},
  cowboy:{name:'Vaquero',     draw:(c,x,y)=>{c.fillStyle='#8B6914';c.fillRect(x+2,y-9,10,7);c.fillRect(x-2,y-3,18,3);c.fillStyle='#6b5010';c.fillRect(x+3,y-9,6,2);c.fillStyle='#c0392b';c.fillRect(x+1,y-4,12,2);}},
  chef:  {name:'Chef',        draw:(c,x,y)=>{c.fillStyle='#eee';c.fillRect(x+2,y-14,10,12);c.fillRect(x+3,y-16,8,4);c.fillRect(x,y-3,14,3);}},
  wizard:{name:'Mago',        draw:(c,x,y)=>{c.fillStyle='#8e44ad';c.beginPath();c.moveTo(x+7,y-20);c.lineTo(x,y-2);c.lineTo(x+14,y-2);c.closePath();c.fill();c.fillStyle='#f5a623';c.beginPath();c.arc(x+7,y-12,2,0,Math.PI*2);c.fill();c.fillStyle='#6a0dad';c.fillRect(x-1,y-3,16,3);}},
};

// ─── WEAPONS ─────────────────────────────────────────────────────
const WD={
  pistol:    {name:'🔫 Pistolita', cd:16,spd:10,dmg:1,spread:0,  cnt:1,col:'#f5a623',ammo:Infinity},
  shotgun:   {name:'💥 Escopeta',  cd:32,spd:9, dmg:2,spread:0.3,cnt:5,col:'#e74c3c',ammo:30},
  machinegun:{name:'🔥 Metralleta',cd:5, spd:11,dmg:1,spread:0.1,cnt:1,col:'#FFD700',ammo:100},
  bazooka:   {name:'🚀 Bazuca',    cd:55,spd:7, dmg:5,spread:0,  cnt:1,col:'#e67e22',ammo:10,boom:true},
};

// ─── LEVEL DATA ──────────────────────────────────────────────────
const LEVELS=[
  {id:0,name:'El Jardín de los Mosquitos',short:'Jardín',trophy:'🥇',
   bg:['#5bb8e8','#8fd87e'],hat:'red',wpn:'shotgun',
   desc:'¡Los mosquitos invadieron el jardín! Derrota a Zbzzt para avanzar.',
   intro:[
     {who:'pulgui',txt:'Uff... eso fue MUY peligroso. Perdí mi casa, mi cama y mi dignidad en 3 segundos.'},
     {who:'mosquito',txt:'¡¡INTRUSO en el jardín!! Activando protocolo de eliminación. ¡ATACAR!'},
     {who:'pulgui',txt:'Hola, me llamo [N]. Acabo de caer de un perro. ¿Tienen un momento para escuchar?'},
     {who:'mosquito',txt:'Zona restringida. Sin excepciones. ¡ELIMINAR A LA PULGA!'},
     {who:'pulgui',txt:'Ora sí valió como mi casa... ¡Si quieren guerra, guerra tienen! 🔫'},
   ],
   end:[
     {who:'pulgui',txt:'¡TOMA! ¿Ya vieron eso? ¡Le gané YO! ¡Una pulga de 2mm! 💪'},
     {who:'pulgui',txt:'Vaya que animales más grandes... y más tontos también, la verdad.'},
   ],
   rows:[
"                                                              4",
"                  ?         ?    ?                            ",
"       ######                        ######       ###########",
"                                                             ",
"  ######         ####          ###                           ",
"                                                             ",
"================================================================",
   ],
   enemies:[{t:'mosquito',x:240,y:260},{t:'mosquito',x:390,y:230},{t:'mosquito',x:540,y:250},{t:'mosquito',x:680,y:230},{t:'zbzzt',x:900,y:210}],
   danger:{type:'dog',msg:'¡¡CUIDADO!! ¡Fido anda suelto y mojado! ¡CORRE [N]!'},
  },
  {id:1,name:'La Colonia de las Hormigas',short:'Colonia',trophy:'🥈',
   bg:['#d4a843','#6a2c08'],hat:'army',wpn:'machinegun',
   desc:'La Reina Hormiga ha ordenado tu captura. Derrota a su ejército y a ella para avanzar.',
   intro:[
     {who:'pulgui',txt:'Un hormiguero. Qué bonito. Qué enorme. ¿Me están apuntando? Sí. Me están apuntando.'},
     {who:'hormiga',txt:'¡ALTO AHÍ, criatura saltarina! ¡La Colonia no acepta intrusos!'},
     {who:'pulgui',txt:'¡Soy [N]! ¡Una pulga de 2mm! ¡Soy más chica que su antena izquierda!'},
     {who:'reina',txt:'¡La REINA ha hablado! ¡Captúrenla o ELIMÍNENLA!'},
     {who:'pulgui',txt:'¡Ay qué drama! ¿Saben qué? Ya me aburrieron. Ahí les voy. 😤🔫'},
   ],
   end:[
     {who:'pulgui',txt:'¿Lo ven? No soy mala. Solo busco un lugar donde vivir.'},
     {who:'hormiga',txt:'...Eres valiente para ser tan diminuta, pequeña [N].'},
     {who:'pulgui',txt:'¡Claro! El tamaño no importa cuando tienes actitud. Y metralleta. 💅'},
   ],
   rows:[
"                                                              4",
"            ?  ?  ?                                           ",
"  ######                  ########          ######  ##########",
"                                                             ",
"       ###       ######             ######                   ",
"                                                             ",
"================================================================",
   ],
   enemies:[{t:'hormiga',x:190,y:260},{t:'hormiga',x:320,y:240},{t:'hormiga',x:460,y:260},{t:'hormiga',x:590,y:240},{t:'hormiga_g',x:740,y:250},{t:'reina',x:980,y:210}],
   danger:{type:'cat',msg:'¡UN GATO GIGANTE! ¡Esos nos comen a TODOS! ¡CORRE [N]!'},
  },
  {id:2,name:'La Cueva del Escarabajo',short:'La Cueva',trophy:'🥉',
   bg:['#2C1810','#080808'],hat:'cowboy',wpn:'bazooka',
   desc:'En las profundidades de la cueva, el Escarabajo Boss espera. ¡Cuidado con su armadura!',
   intro:[
     {who:'pulgui',txt:'Oscuro. Húmedo. Huele a peligro. ¿Por qué SIEMPRE elijo los peores lugares?'},
     {who:'escarabajo',txt:'Bienvenida... a mi territorio. Pocos llegan. Menos aún salen.'},
     {who:'pulgui',txt:'¿Eso fue una amenaza? Porque tengo algo que mostrarte. *saca bazuca*'},
     {who:'escarabajo',txt:'¿Una bazuca? ¿TÚ, [N]? ¿Una pulga? Jajajaja... 😂'},
     {who:'pulgui',txt:'Ríete ahora. En 5 segundos no vas a poder. 💥'},
   ],
   end:[
     {who:'pulgui',txt:'¿Y? ¿Quién se ríe ahora, señor caparazón brillante?'},
     {who:'escarabajo',txt:'...Eres impresionante, [N]. Para tu tamaño.'},
     {who:'pulgui',txt:'Para mi tamaño Y para el tuyo. Andaba con BAZUCA. Adiós. 👋'},
   ],
   rows:[
"                                                              4",
"      ?       ?              ?        ?                       ",
"######   #########    ####      ########       ###############",
"                                                             ",
"    ####         ######    ###          ######               ",
"                                                             ",
"================================================================",
   ],
   enemies:[{t:'gusano',x:210,y:260},{t:'gusano',x:360,y:240},{t:'escarabajo_s',x:510,y:250},{t:'escarabajo_s',x:660,y:230},{t:'escarabajo_boss',x:930,y:210}],
   danger:{type:'boot',msg:'¡¡¡UNA BOTA APLASTANTE!!! ¡[N] MUEVE ESE CHASIS!'},
  },
  {id:3,name:'El Gran Roble — Hogar',short:'El Roble',trophy:'🏆',
   bg:['#1a3a1a','#2d5a2d'],hat:'wizard',wpn:null,
   desc:'El ENEMIGO FINAL guarda la entrada al roble. Derrótalo y encontrarás tu hogar.',
   intro:[
     {who:'pulgui',txt:'El Gran Roble. Dicen que aquí viven los mejores insectos del jardín. Mi hogar... espero.'},
     {who:'grillo',txt:'¡Una pulga! ¡Con gorro! ¡Con BAZUCA! ¿Pero qué rayos es esto?'},
     {who:'pulgui',txt:'Hola. Soy [N]. Vengo de tres batallas épicas. Estoy agotada. Por favor no ataquen.'},
     {who:'mariposa',txt:'Aquí eres bienvenida... si pasas la PRUEBA FINAL, pequeña [N].'},
     {who:'pulgui',txt:'¿PRUEBA? ¡¿EN SERIO?! ¡Tengo tres niveles de trauma acumulado! 😤'},
   ],
   end:[
     {who:'grillo',txt:'Increíble. Nunca vi una pulga tan tenaz como [N].'},
     {who:'mariposa',txt:'El roble es tuyo, [N]. Bienvenida a casa.'},
     {who:'pulgui',txt:'Finalmente. Una casa de verdad. Sin perro. Sin agua. Sin trauma. 🏠'},
     {who:'pulgui',txt:'Aunque... la verdad... extraño un poco a Fido. Solo un poco. Casi nada. ...Algo.'},
   ],
   rows:[
"                                                              4",
"  ?  ?     ?  ?     ?  ?     ?  ?                            ",
"####  ####  ####  ####  ####  ####  ####  ####  ##############",
"                                                             ",
"  ########    ########    ########    ########               ",
"                                                             ",
"================================================================",
   ],
   enemies:[{t:'mosquito',x:160,y:250},{t:'hormiga',x:310,y:230},{t:'gusano',x:460,y:250},{t:'escarabajo_s',x:610,y:230},{t:'finalBoss',x:970,y:190}],
   danger:{type:'bird',msg:'¡PÁJARO GIGANTE! ¡Ese nos come a TODOS! ¡CORRE [N]!'},
  },

  // ─── NIVEL 4: Pantano ──────────────────────────────
  {id:4,name:'El Pantano de las Arañas',short:'Pantano',trophy:'🏅',
   bg:['#1a2e1a','#0a1e0a'],hat:'chef',wpn:'laser',music:3,
   desc:'¡Un pantano lleno de arañas gigantes! Consigue el trofeo y cruza el túnel.',
   intro:[
     {who:'pulgui',txt:'Ugh. Barro. En todos lados. ¿Quién pone un pantano en medio del jardín?'},
     {who:'arana',txt:'Sssss... una pulguita sola en nuestro pantano... qué delicia.'},
     {who:'pulgui',txt:'¿Me llamaron DELICIA? Ahora sí me enojé. ¡Laser activado! ⚡'},
   ],
   tunnel:[
     {who:'pulgui',txt:'Arañas, ranas y barro... ¡y salí casi sin manchas! Casi.'},
     {who:'pulgui',txt:'Cuatro niveles completados. [N] no se rinde. [N] NUNCA se rinde.'},
   ],
   rows:[
"                                                                   4",
"            ?        ?    ?         ?                              ",
"   ######       ######       ######         ######      ###########",
"                                                                   ",
"        ####       ####          ####            ####              ",
"                                                                   ",
"=====================================================================",
   ],
   enemies:[
     {t:'mosquito',x:200,y:260},{t:'hormiga',x:340,y:240},
     {t:'gusano',x:500,y:255},{t:'escarabajo_s',x:660,y:240},
     {t:'zbzzt',x:820,y:250},{t:'reina',x:1040,y:200},
   ],
   danger:{type:'cat',msg:'¡UN GATO GIGANTE lleno de barro! ¡CORRE [N]!'},
  },
  // ─── NIVEL 5: Volcán ───────────────────────────────
  {id:5,name:'El Volcán de las Mariquitas',short:'Volcán',trophy:'🎖️',
   bg:['#8B1a00','#3a0a00'],hat:'crown',wpn:'bazooka',music:4,
   desc:'¡Lava por todos lados! Las Mariquitas Mutantes controlan el volcán.',
   intro:[
     {who:'pulgui',txt:'Caliente. MUY caliente. ¿Quién pone un volcán en el jardín de un perro?'},
     {who:'mariquita',txt:'¡INTRUSA! ¡Nadie entra al volcán sin permiso de las Mariquitas Mutantes!'},
     {who:'pulgui',txt:'¿Mariquitas mutantes? ¿EN SERIO? Bueno, ahí les voy. 💥'},
   ],
   tunnel:[
     {who:'pulgui',txt:'Mariquitas mutantes. En un volcán. En el jardín de un perro. Normal.'},
     {who:'pulgui',txt:'Cinco niveles. Cinco victorias. Soy la pulga más épica del universo.'},
   ],
   rows:[
"                                                                   4",
"          ?    ?         ?     ?                                   ",
"  ######      ######        ######         #######      ###########",
"                                                                   ",
"       ###         ###           ###              ###              ",
"                                                                   ",
"=====================================================================",
   ],
   enemies:[
     {t:'mosquito',x:210,y:260},{t:'hormiga',x:360,y:240},
     {t:'escarabajo_s',x:520,y:255},{t:'gusano',x:680,y:240},
     {t:'hormiga_g',x:840,y:250},{t:'finalBoss',x:1060,y:195},
   ],
   danger:{type:'bird',msg:'¡PÁJARO DE FUEGO! ¡ESE NOS CALCINA! ¡CORRE [N]!'},
  },
  // ─── NIVEL 6: Ciudad Subterránea ─────────────────
  {id:6,name:'La Ciudad Subterránea',short:'Ciudad',trophy:'🏵️',
   bg:['#1a1a3a','#0d0d1e'],hat:'wizard',wpn:'laser',music:5,
   desc:'Una ciudad enorme bajo tierra. ¡Los escarabajos tecnológicos son el ejército final!',
   intro:[
     {who:'pulgui',txt:'¿Una ciudad? ¿Subterránea? ¿Para insectos? Me quedé sin palabras.'},
     {who:'pulgui',txt:'Seis batallas. Este es el último. Después de este... llego a casa. 🏠'},
     {who:'pulgui',txt:'Con todo. ¡VAMOS! ⚡💥🔫'},
   ],
   tunnel:[
     {who:'pulgui',txt:'Seis niveles. SEIS. Y aquí sigo. ¡Soy imparable!'},
     {who:'pulgui',txt:'Un túnel más y llego al Gran Roble. Ya casi, [N]. Ya casi.'},
   ],
   rows:[
"                                                                   4",
"     ?  ?      ?  ?      ?  ?      ?  ?                           ",
"####   ####   ####   ####   ####   ####   ####   ####   ###########",
"                                                                   ",
"  ########      ########      ########      ########              ",
"                                                                   ",
"=====================================================================",
   ],
   enemies:[
     {t:'mosquito',x:180,y:260},{t:'hormiga',x:330,y:240},
     {t:'escarabajo_s',x:490,y:260},{t:'gusano',x:640,y:240},
     {t:'hormiga_g',x:800,y:250},{t:'zbzzt',x:960,y:240},
     {t:'finalBoss',x:1100,y:190},
   ],
   danger:{type:'dog',msg:'¡FIDO ENORME! ¡¡CORRE [N]!!'},
  },
];

// ─── MAP PARSER ──────────────────────────────────────────────────
function parseMap(rows){
  const tiles=[];let goal={x:760,y:200};
  rows.forEach((row,r)=>{
    for(let c=0;c<row.length;c++){
      const ch=row[c];
      const px=c*T,py=r*T+(460-rows.length*T);
      if(ch==='='||ch==='-')tiles.push({x:px,y:py,w:T,h:T,type:'g'});
      else if(ch==='#')tiles.push({x:px,y:py,w:T,h:T,type:'b'});
      else if(ch==='?')tiles.push({x:px,y:py,w:T,h:T,type:'q',hit:false});
      else if(ch==='4')goal={x:px,y:py-T*2};
    }
  });
  return{tiles,goal};
}

// ─── RUNTIME ─────────────────────────────────────────────────────
let PL={},BUL=[],EBL=[],PAR=[],PKS=[],TLS=[],ENS=[];
let GOAL={x:760,y:200},CAMX=0,SHDCD=0;
let BA=null,BA_X=0,BA_ON=false,BA_SH=false;

function loadLevel(idx){
  const lv=LEVELS[idx];
  const{tiles,goal}=parseMap(lv.rows);
  TLS=tiles;GOAL=goal;
  ENS=lv.enemies.map(e=>mkEn(e.t,e.x,e.y));
  BUL=[];EBL=[];PAR=[];PKS=[];CAMX=0;SHDCD=0;
  BA_ON=false;BA_SH=false;
  TROPHY_SPAWNED=false;TROPHY_COLLECTED=false;TUNNEL_OPEN=false;
  if(lv.danger){
    const sz={dog:{w:190,h:130},cat:{w:155,h:105},boot:{w:115,h:145},bird:{w:195,h:85}};
    const s=sz[lv.danger.type]||{w:150,h:100};
    BA={type:lv.danger.type,msg:lv.danger.msg.replace(/\[N\]/g,PNAME),...s};
  }
  if(lv.wpn&&!WPNS.includes(lv.wpn))WPNS.push(lv.wpn);
  WPN=lv.wpn||WPNS[WPNS.length-1]||'pistol';
  if(AC)startBGM(lv.id||0);
  PL={x:60,y:150,w:18,h:22,vx:0,vy:0,onGround:false,facing:1,hp:3,maxHp:3,inv:0,dead:false,
    ammo:WD[WPN].ammo===Infinity?999:WD[WPN].ammo};
  updateHUD();
}

function mkEn(t,x,y){
  const C={
    mosquito:      {hp:2, w:22,h:20,col:'#8B0000',stomp:true, vx:-1.4,sCd:130,pts:100},
    zbzzt:         {hp:5, w:28,h:28,col:'#4B0082',stomp:false,vx:-0.7,sCd:90, pts:300,boss:true},
    hormiga:       {hp:2, w:22,h:22,col:'#6d4c1a',stomp:true, vx:-1.1,sCd:0,  pts:120},
    hormiga_g:     {hp:4, w:28,h:26,col:'#5d3d0a',stomp:false,vx:-0.8,sCd:100,pts:250,boss:true},
    reina:         {hp:10,w:40,h:36,col:'#8B0000',stomp:false,vx:-0.4,sCd:70, pts:500,boss:true},
    gusano:        {hp:3, w:28,h:18,col:'#4a7c20',stomp:true, vx:-0.9,sCd:0,  pts:130},
    escarabajo_s:  {hp:4, w:30,h:26,col:'#1a1a6a',stomp:false,vx:-0.7,sCd:100,pts:200,boss:true},
    escarabajo_boss:{hp:12,w:44,h:38,col:'#0d0d30',stomp:false,vx:-0.3,sCd:55,pts:600,boss:true},
    // ─── Nuevos enemigos ───────────────────────────────
    arana:        {hp:3, w:24,h:20,col:'#2d0a2d',stomp:true, vx:-1.5,sCd:100,pts:140,chaseSpd:2.6,aggroRange:350,flyRange:0},
    mariquita:    {hp:2, w:22,h:20,col:'#cc0000',stomp:true, vx:-1.6,sCd:110,pts:120,chaseSpd:2.5,aggroRange:380,flyRange:50},
    mariquita_g:  {hp:5, w:30,h:26,col:'#990000',stomp:false,vx:-1.0,sCd:80, pts:280,chaseSpd:2.0,aggroRange:450,flyRange:40,boss:true},
    finalBoss:     {hp:20,w:50,h:46,col:'#2d0000',stomp:false,vx:-0.25,sCd:45,pts:1000,boss:true},
  };
  const c=C[t]||C.mosquito;
  return{x,y,vx:c.vx,vy:0,onGround:false,dead:false,type:t,
    hp:c.hp,maxHp:c.hp,w:c.w,h:c.h,col:c.col,
    stomp:!!c.stomp,sCd:c.sCd,stimer:0,boss:!!c.boss,pts:c.pts,inv:0};
}

// ─── PHYSICS ─────────────────────────────────────────────────────
function phys(o,grav=0.5){
  o.vy=Math.min(o.vy+grav,15);o.x+=o.vx;o.y+=o.vy;o.onGround=false;
  for(const t of TLS){
    if(!hit(o,t))continue;
    const pb=o.y+o.h-o.vy;
    if(o.vy>=0&&pb<=t.y+4){o.y=t.y-o.h;o.vy=0;o.onGround=true;}
    else if(o.vy<0){o.y=t.y+t.h;o.vy=0;hitQ(t);}
    else if(o.vx>0){o.x=t.x-o.w;o.vx*=-1;}
    else if(o.vx<0){o.x=t.x+t.w;o.vx*=-1;}
  }
  if(o.y>600)o.dead=true;
}
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function hitQ(t){
  if(t.type!=='q'||t.hit)return;t.hit=true;
  const r=Math.random(),px=t.x+T/2,py=t.y;
  if(r<0.4)PKS.push({x:px-8,y:py,w:16,h:16,vy:-3,type:'hp',done:false});
  else if(r<0.65)PKS.push({x:px-8,y:py,w:16,h:16,vy:-3,type:'ammo',done:false});
  else PKS.push({x:px-8,y:py,w:16,h:16,vy:-3,type:'coin',done:false});
  sparks(px,py,'#f5a623',8);
}
function sparks(x,y,col,n=8){
  for(let i=0;i<n;i++)PAR.push({x,y,vx:(Math.random()-.5)*5,vy:(Math.random()-.5)*5-2,life:22+Math.random()*16,col,s:2+Math.random()*4,txt:null});
}
function ftxt(x,y,t,col='#FFD700'){PAR.push({x,y,vx:0,vy:-1.5,life:50,col,s:0,txt:t});}

function shoot(){
  if(SHDCD>0)return;
  const w=WD[WPN];
  if(w.ammo!==Infinity&&PL.ammo<=0){ftxt(PL.x,PL.y-20,'¡Sin balas!','#e74c3c');return;}
  SHDCD=w.cd;if(w.ammo!==Infinity)PL.ammo=Math.max(0,PL.ammo-1);
  const dx=PL.facing,dy=K['ArrowUp']?-0.7:(K['ArrowDown']&&!PL.onGround)?0.7:0;
  const len=Math.sqrt(dx*dx+dy*dy)||1;
  for(let i=0;i<w.cnt;i++){
    const sp=(Math.random()-.5)*w.spread;
    BUL.push({x:PL.x+PL.w/2,y:PL.y+PL.h/2,vx:(dx/len+sp)*w.spd,vy:(dy/len+sp)*w.spd,dmg:w.dmg,life:55,w:7,h:7,col:w.col,boom:w.boom||false});
  }
  sparks(PL.x+PL.w/2,PL.y+PL.h/2,w.col,4);updateHUD();
}

// ─── GAME UPDATE ─────────────────────────────────────────────────
function gameUpdate(){
  FRAME++;
  if(K['ArrowLeft']){PL.vx=-3.8;PL.facing=-1;}
  else if(K['ArrowRight']){PL.vx=3.8;PL.facing=1;}
  else PL.vx*=0.72;
  if((jp('ArrowUp')||jp('Space')||jp('KeyZ'))&&PL.onGround){PL.vy=-10.5;sparks(PL.x+PL.w/2,PL.y+PL.h,'#aaa',5);if(AC)sfxJump();}
  if((K['ArrowUp']||K['Space']||K['KeyZ'])&&PL.vy<-5)PL.vy-=0.35;
  if(K['KeyX']||K['ControlLeft']||K['KeyC'])shoot();
  if(SHDCD>0)SHDCD--;
  if(jp('KeyQ')){const i=WPNS.indexOf(WPN);WPN=WPNS[(i+1)%WPNS.length];PL.ammo=WD[WPN].ammo===Infinity?999:WD[WPN].ammo;ftxt(PL.x,PL.y-22,WD[WPN].name,'#f5a623');updateHUD();}
  phys(PL);
  const mw=LEVELS[CUR].rows[0].length*T;
  PL.x=Math.max(0,Math.min(PL.x,mw-PL.w));
  if(PL.inv>0)PL.inv--;
  CAMX=Math.max(0,Math.min(PL.x-260,mw-800));
  BUL=BUL.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.life--;if(b.life<=0)return false;for(const t of TLS)if(hit(b,t)){if(b.boom)boomFx(b.x,b.y);else sparks(b.x,b.y,b.col,4);return false;}return true;});
  EBL=EBL.filter(b=>{b.x+=b.vx;b.y+=b.vy;b.life--;if(b.life<=0)return false;for(const t of TLS)if(hit(b,t))return false;if(PL.inv===0&&hit(b,PL)){hurtPL(2);return false;}return true;});
  PAR=PAR.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=0.1;p.life--;return p.life>0;});
  PKS=PKS.filter(pk=>{if(pk.done)return false;pk.y+=pk.vy;pk.vy=Math.min(pk.vy+0.3,4);for(const t of TLS)if(hit(pk,t)&&pk.vy>0){pk.y=t.y-pk.h;pk.vy=0;}if(hit(pk,PL)){pk.done=true;if(pk.type==='hp'){PL.hp=Math.min(PL.maxHp,PL.hp+1);ftxt(pk.x,pk.y,'❤️+1','#e74c3c');}if(pk.type==='ammo'){PL.ammo=Math.min(PL.ammo+20,999);ftxt(pk.x,pk.y,'AMMO+20','#f5a623');}if(pk.type==='coin'){SCORE+=100;ftxt(pk.x,pk.y,'+100','#FFD700');}sparks(pk.x,pk.y,'#FFD700',8);updateHUD();}return!pk.done;});
  ENS.forEach(en=>{
    if(en.dead)return;phys(en,0.4);
    if(en.sCd>0){en.stimer++;if(en.stimer>=en.sCd){en.stimer=0;const dx=PL.x-en.x,dy=PL.y-en.y,dist=Math.sqrt(dx*dx+dy*dy);if(dist<460){const spd=en.boss?4.2:3;EBL.push({x:en.x+en.w/2,y:en.y+en.h/2,vx:(dx/dist)*spd,vy:(dy/dist)*spd,life:90,w:8,h:8,col:en.col});}}}
    for(const b of BUL){if(b.life>0&&hit(b,en)){b.life=0;en.hp-=b.dmg;en.inv=18;sparks(en.x+en.w/2,en.y+en.h/2,'#e74c3c',5);ftxt(en.x+en.w/2,en.y,`-${b.dmg}`,'#ff4444');if(en.hp<=0)killEn(en);}}
    if(en.stomp&&!en.dead&&PL.vy>1&&hit(PL,{x:en.x+3,y:en.y,w:en.w-6,h:en.h*.5})){killEn(en);PL.vy=-7;const q=['STOMPED!','¡Aplastado!','¡Toma!','¡Chao!'];ftxt(en.x+en.w/2,en.y,q[Math.floor(Math.random()*q.length)],'#FFD700');}
    if(!en.dead&&en.inv===0&&PL.inv===0&&hit(PL,en))hurtPL(1);
    if(en.inv>0)en.inv--;
  });
  ENS=ENS.filter(e=>!e.dead);
  if(BA&&!BA_SH&&ENS.length<3){BA_SH=true;BA_ON=true;BA_X=900;startDlg([{who:'system',txt:BA.msg}],null);}
  if(BA_ON){BA_X-=2.5;if(PL.inv===0&&hit(PL,{x:BA_X,y:460-BA.h-T,w:BA.w,h:BA.h}))hurtPL(1);if(BA_X<-360)BA_ON=false;}
  
  // Spawn trophy when ALL enemies dead
  if(ENS.length===0&&!TROPHY_SPAWNED){
    TROPHY_SPAWNED=true; TUNNEL_OPEN=true;
    TROPHY_POS={x:GOAL.x+T*.7, y:GOAL.y-T*2.2};
    sparks(TROPHY_POS.x,TROPHY_POS.y,'#FFD700',16);
    ftxt(TROPHY_POS.x,TROPHY_POS.y-20,'🏆 ¡TROFEO!','#FFD700');
  }
  // Collect trophy
  if(TROPHY_SPAWNED&&!TROPHY_COLLECTED&&hit(PL,{x:TROPHY_POS.x-12,y:TROPHY_POS.y-12,w:24,h:24})){
    TROPHY_COLLECTED=true; SCORE+=500;
    sparks(TROPHY_POS.x,TROPHY_POS.y,'#FFD700',20);
    ftxt(TROPHY_POS.x,TROPHY_POS.y-10,'+500 ¡TROFEO!','#FFD700');
    updateHUD();
  }
  // Enter tunnel ONLY after trophy collected
  if(TROPHY_COLLECTED&&TUNNEL_OPEN){
    const tun={x:GOAL.x-8,y:GOAL.y-T*2.5,w:T*2.5,h:T*2.5};
    if(hit(PL,tun)){TUNNEL_OPEN=false; doLevelClear();}
  }

  if(PL.hp<=0||PL.dead)doGameOver();
}

function boomFx(x,y){sparks(x,y,'#e67e22',20);sparks(x,y,'#fff',12);ENS.forEach(en=>{if(Math.sqrt((en.x-x)**2+(en.y-y)**2)<84){en.hp-=5;if(en.hp<=0)killEn(en);}});ftxt(x,y,'💥BOOM💥','#e67e22');}
function killEn(en){en.dead=true;SCORE+=en.pts||100;sparks(en.x+en.w/2,en.y+en.h/2,'#f5a623',14);const q=['¡Toma eso!','¡A volar!','¿Se aprendió?','¡Chao pescao!','¡Siguiente!','No hay bronca 😤','¡Bye!'];ftxt(en.x+en.w/2,en.y-10,q[Math.floor(Math.random()*q.length)],'#FFD700');updateHUD();}
function hurtPL(dmg=1){if(PL.inv>0)return;PL.hp-=dmg;PL.inv=100;PL.vy=-5;sparks(PL.x+PL.w/2,PL.y+PL.h/2,'#e74c3c',10);const m=['¡AY!','¡Eso dolió!','¡Oye!','¡Auch!','¡No mames!'];ftxt(PL.x,PL.y-10,m[Math.floor(Math.random()*m.length)],'#e74c3c');updateHUD();if(PL.hp<=0)doGameOver();}

// ─── HUD ─────────────────────────────────────────────────────────
function updateHUD(){
  $('hName').textContent=PNAME;$('hpts').textContent=SCORE;$('hlvln').textContent=CUR+1;$('hlvlnm').textContent=LEVELS[CUR]?.short||'';$('hwpn').textContent=WD[WPN]?.name||'';
  const hb=$('hhearts');hb.innerHTML='';
  for(let i=0;i<(PL.maxHp||3);i++){const s=document.createElement('span');s.className='ht';s.textContent=i<(PL.hp||0)?'❤️':'🖤';hb.appendChild(s);}
  const ab=$('hammo');ab.innerHTML='';const w=WD[WPN];
  if(w&&w.ammo!==Infinity){const max=Math.min(w.ammo,20),cur=Math.min(PL.ammo||0,max);for(let i=0;i<max;i++){const d=document.createElement('div');d.className='pip'+(i>=cur?' e':'');ab.appendChild(d);}}
}

// ─── GAME DRAW ───────────────────────────────────────────────────
function gameDraw(){
  const lv=LEVELS[CUR];
  const g=gx.createLinearGradient(0,0,0,460);g.addColorStop(0,lv.bg[0]);g.addColorStop(1,lv.bg[1]);
  gx.fillStyle=g;gx.fillRect(0,0,800,460);
  // Bg parallax
  if(lv.id===0){gx.fillStyle='rgba(50,160,50,.22)';for(let i=0;i<9;i++){const bx=(i*130-CAMX*.2+800)%800;gx.fillRect(bx,310-i%3*22,14,90+i%3*22);gx.beginPath();gx.arc(bx+7,310-i%3*22,20,0,Math.PI*2);gx.fill();}}
  if(lv.id===1){gx.fillStyle='rgba(80,40,10,.25)';for(let i=0;i<6;i++){const bx=(i*160-CAMX*.15+800)%800;gx.beginPath();gx.ellipse(bx,375,38,18,0,0,Math.PI*2);gx.fill();}}
  if(lv.id===2){gx.fillStyle='rgba(20,10,5,.5)';for(let i=0;i<5;i++){const bx=(i*180-CAMX*.18+800)%800;gx.fillRect(bx,200,12,260);}gx.fillStyle='rgba(100,60,20,.15)';for(let i=0;i<8;i++){const bx=(i*110-CAMX*.1+800)%800;gx.beginPath();gx.arc(bx,460,30+i*5,Math.PI,0);gx.fill();}}
  if(lv.id===3){gx.fillStyle='rgba(30,60,20,.3)';for(let i=0;i<5;i++){const bx=(i*180-CAMX*.18+800)%800;gx.fillRect(bx,280-i%2*20,18,180);gx.beginPath();gx.arc(bx+9,280-i%2*20,30,0,Math.PI*2);gx.fill();}}
  // Clouds
  [[120,52,54,22],[350,34,74,28],[620,58,50,20]].forEach(([cx,cy,cw,ch],i)=>{const bx=(cx-CAMX*.22+i*220+800)%800;gx.fillStyle='rgba(255,255,255,.38)';gx.beginPath();gx.ellipse(bx,cy,cw,ch,0,0,Math.PI*2);gx.fill();gx.beginPath();gx.ellipse(bx-cw*.4,cy+ch*.55,cw*.5,ch*.5,0,0,Math.PI*2);gx.fill();gx.beginPath();gx.ellipse(bx+cw*.4,cy+ch*.55,cw*.5,ch*.5,0,0,Math.PI*2);gx.fill();});
  // Tiles
  TLS.forEach(t=>{const sx=t.x-CAMX;if(sx<-T||sx>800+T)return;drawTile(t,sx);});
  drawTunnel();drawTrophyObj();drawBigA();
  // Pickups
  PKS.forEach(pk=>{const sx=pk.x-CAMX;if(pk.type==='hp'){gx.fillStyle='#e74c3c';gx.beginPath();gx.arc(sx+8,pk.y+8,8,0,Math.PI*2);gx.fill();gx.fillStyle='#fff';gx.font='10px sans-serif';gx.textAlign='center';gx.textBaseline='middle';gx.fillText('♥',sx+8,pk.y+8);gx.textBaseline='alphabetic';}else if(pk.type==='ammo'){gx.fillStyle='#f5a623';gx.fillRect(sx,pk.y,16,16);gx.fillStyle='#111';gx.font='7px monospace';gx.textAlign='center';gx.fillText('AMO',sx+8,pk.y+11);}else{gx.fillStyle='#FFD700';gx.beginPath();gx.arc(sx+8,pk.y+8,8,0,Math.PI*2);gx.fill();gx.fillStyle='#a07000';gx.font='bold 9px monospace';gx.textAlign='center';gx.textBaseline='middle';gx.fillText('$',sx+8,pk.y+8);gx.textBaseline='alphabetic';}});
  ENS.forEach(en=>{if(!en.dead)drawEnemy(en);});
  EBL.forEach(b=>{const sx=b.x-CAMX;gx.fillStyle=b.col||'#e74c3c';gx.beginPath();gx.arc(sx+4,b.y+4,6,0,Math.PI*2);gx.fill();gx.fillStyle='rgba(255,50,0,.28)';gx.beginPath();gx.arc(sx+4,b.y+4,10,0,Math.PI*2);gx.fill();});
  BUL.forEach(b=>{const sx=b.x-CAMX;if(b.boom){gx.fillStyle='#e67e22';gx.beginPath();gx.arc(sx,b.y,8,0,Math.PI*2);gx.fill();}else{gx.fillStyle=b.col;gx.fillRect(sx-3,b.y-3,6,6);}});
  PAR.forEach(p=>{const sx=p.x-CAMX;if(p.txt){gx.save();gx.globalAlpha=Math.max(0,p.life/55);gx.fillStyle=p.col;gx.font='bold 12px monospace';gx.textAlign='center';gx.fillText(p.txt,sx,p.y);gx.restore();}else{gx.save();gx.globalAlpha=Math.max(0,p.life/36);gx.fillStyle=p.col;gx.fillRect(sx-p.s/2,p.y-p.s/2,p.s,p.s);gx.restore();}});
  drawPulgui(gx,PL.x-CAMX,PL.y,PL.facing,PL.inv,HAT_EQ);
  // Top bar
  gx.fillStyle='rgba(0,0,0,.62)';gx.fillRect(0,0,800,20);
  gx.fillStyle='#f5a623';gx.font='11px monospace';gx.textAlign='left';gx.fillText('► '+LEVELS[CUR].name,8,13);
  gx.textAlign='right';gx.fillStyle='rgba(255,255,255,.22)';gx.fillText('Q=arma  X=disparar  ←→=mover  ↑=saltar',792,13);
  // Enemy count
  const alive=ENS.filter(e=>!e.dead).length;
  if(alive>0){gx.fillStyle='#e74c3c';gx.font='bold 11px monospace';gx.textAlign='center';gx.fillText(`Enemigos restantes: ${alive}`,400,13);}
  else{gx.fillStyle='#2ecc71';gx.font='bold 11px monospace';gx.textAlign='center';gx.fillText('¡Todos derrotados! Llega a la bandera →',400,13);}
}

function drawTile(t,sx){
  const id=CUR;
  if(t.type==='g'){gx.fillStyle=id===2?'#3a2010':id===3?'#4a2c1a':id===1?'#7a4010':'#C84B11';gx.fillRect(sx,t.y,T,T);gx.fillStyle='rgba(255,255,255,.06)';gx.fillRect(sx,t.y,T,4);gx.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<3;i++)gx.fillRect(sx+2,t.y+4+i*9,T-4,3);}
  else if(t.type==='b'){gx.fillStyle=id===2?'#5c3520':id===3?'#3a5a20':'#A03010';gx.fillRect(sx,t.y,T,T);gx.strokeStyle='rgba(0,0,0,.25)';gx.lineWidth=1;gx.strokeRect(sx+1,t.y+1,T-2,T-2);gx.fillStyle='rgba(255,255,255,.07)';gx.fillRect(sx,t.y,T,4);}
  else if(t.type==='q'){gx.fillStyle=t.hit?'#666':'#f5a623';gx.fillRect(sx,t.y,T,T);gx.strokeStyle='rgba(0,0,0,.2)';gx.lineWidth=1;gx.strokeRect(sx,t.y,T,T);gx.fillStyle=t.hit?'#444':'#111';gx.font='bold 18px monospace';gx.textAlign='center';gx.textBaseline='middle';gx.fillText(t.hit?'·':'?',sx+T/2,t.y+T/2);gx.textBaseline='alphabetic';}
}

// ─── TUNNEL (replaces flag) ──────────────────────────────────────
let TROPHY_SPAWNED=false, TROPHY_POS={x:0,y:0}, TROPHY_COLLECTED=false, TUNNEL_OPEN=false;
let FADE_OUT=0, FADING_OUT=false, FADE_CB=null;

function drawTunnel(){
  const tx=GOAL.x-CAMX, ty=GOAL.y, tw=T*2.5, th=T*2.4;
  gx.fillStyle='#1a0a00'; gx.fillRect(tx-4,ty-th,tw+8,th+T);
  gx.fillStyle='#5c3010';
  gx.beginPath(); gx.moveTo(tx-4,ty); gx.lineTo(tx-4,ty-th*.6);
  gx.quadraticCurveTo(tx+tw/2,ty-th-8,tx+tw+4,ty-th*.6);
  gx.lineTo(tx+tw+4,ty); gx.closePath(); gx.fill();
  gx.fillStyle='#000a00';
  gx.beginPath(); gx.moveTo(tx+5,ty-2); gx.lineTo(tx+5,ty-th*.52);
  gx.quadraticCurveTo(tx+tw/2,ty-th+8,tx+tw-5,ty-th*.52);
  gx.lineTo(tx+tw-5,ty-2); gx.closePath(); gx.fill();
  if(TUNNEL_OPEN&&TROPHY_COLLECTED){
    const p=Math.sin(FRAME*.1)*.4+.6;
    const glow=gx.createRadialGradient(tx+tw/2,ty-th*.4,4,tx+tw/2,ty-th*.4,th*.44);
    glow.addColorStop(0,`rgba(50,255,100,${p*.35})`); glow.addColorStop(1,'rgba(0,0,0,0)');
    gx.fillStyle=glow;
    gx.beginPath(); gx.moveTo(tx+5,ty-2); gx.lineTo(tx+5,ty-th*.52);
    gx.quadraticCurveTo(tx+tw/2,ty-th+8,tx+tw-5,ty-th*.52);
    gx.lineTo(tx+tw-5,ty-2); gx.closePath(); gx.fill();
    if(Math.floor(FRAME/15)%2===0){gx.fillStyle='#2ecc71'; gx.font='bold 13px monospace'; gx.textAlign='center'; gx.fillText('▶ ENTRAR AL TÚNEL',tx+tw/2,ty-th*.22);}
  }
  gx.strokeStyle='#3a1a00'; gx.lineWidth=2;
  for(let i=0;i<4;i++){gx.strokeRect(tx-4+i*9,ty-th*.4+i*6,9,6);}
  for(let i=0;i<4;i++){gx.strokeRect(tx+tw-32+i*9,ty-th*.4+i*6,9,6);}
  gx.fillStyle='rgba(0,0,0,.65)'; gx.fillRect(tx-4,ty-th-20,tw+8,18);
  gx.fillStyle=TUNNEL_OPEN&&TROPHY_COLLECTED?'#2ecc71':'#e74c3c';
  gx.font='bold 10px monospace'; gx.textAlign='center';
  gx.fillText(TUNNEL_OPEN&&TROPHY_COLLECTED?'⬤ ABIERTO':'⬤ CERRADO — derrota a todos',tx+tw/2,ty-th-7);
}

function drawTrophyObj(){
  if(!TROPHY_SPAWNED||TROPHY_COLLECTED)return;
  const tx=TROPHY_POS.x-CAMX, ty=TROPHY_POS.y+Math.sin(FRAME*.1)*4;
  gx.fillStyle=`rgba(255,215,0,${0.15+Math.sin(FRAME*.08)*.1})`;
  gx.beginPath(); gx.arc(tx,ty,22,0,Math.PI*2); gx.fill();
  gx.font='26px sans-serif'; gx.textAlign='center'; gx.textBaseline='middle';
  gx.fillText(LEVELS[CUR].trophy||'🏆',tx,ty); gx.textBaseline='alphabetic';
  if(Math.floor(FRAME/18)%2===0){gx.fillStyle='#FFD700'; gx.font='bold 10px monospace'; gx.textAlign='center'; gx.fillText('¡RECOGE EL TROFEO!',tx,ty-28);}
}

function drawHPB(sx,sy,w,hp,max,col){gx.fillStyle='#1a1a1a';gx.fillRect(sx,sy,w,5);gx.fillStyle=col;gx.fillRect(sx,sy,w*(hp/max),5);gx.strokeStyle='#333';gx.lineWidth=.5;gx.strokeRect(sx,sy,w,5);}
function drawBigA(){
  if(!BA_ON||!BA)return;const ax=BA_X,ay=460-BA.h-T,t=BA.type;
  gx.save();
  if(t==='dog'){gx.fillStyle='#c8a870';gx.fillRect(ax,ay+40,BA.w-20,BA.h-40);gx.fillRect(ax+BA.w-80,ay,80,70);gx.fillStyle='#a07840';gx.fillRect(ax+BA.w-80,ay-20,18,28);gx.fillRect(ax+BA.w-42,ay-20,18,28);gx.fillStyle='#222';gx.fillRect(ax+BA.w-18,ay+24,14,12);gx.fillStyle='#111';gx.fillRect(ax+BA.w-65,ay+10,9,9);gx.fillStyle='#fff';gx.fillRect(ax+BA.w-64,ay+11,3,3);gx.fillStyle='#c8a870';gx.fillRect(ax+10,ay+BA.h-38,20,38);gx.fillRect(ax+48,ay+BA.h-38,20,38);gx.fillRect(ax+BA.w-68,ay+BA.h-38,20,38);gx.fillRect(ax+BA.w-30,ay+BA.h-38,20,38);if(FRAME%40<20){gx.fillStyle='#e91e63';gx.fillRect(ax+BA.w-28,ay+38,10,18);}gx.fillStyle='rgba(100,180,255,.6)';for(let i=0;i<8;i++)gx.fillRect(ax+20+i*18,ay+BA.h-18+Math.sin(FRAME*.1+i)*8,5,12);}
  else if(t==='cat'){gx.fillStyle='#888';gx.fillRect(ax,ay+28,BA.w-18,BA.h-28);gx.fillRect(ax+BA.w-68,ay,68,58);gx.fillStyle='#999';gx.fillRect(ax+BA.w-68,ay-14,14,20);gx.fillRect(ax+BA.w-30,ay-14,14,20);gx.fillStyle='#1a1a1a';gx.fillRect(ax+BA.w-18,ay+20,8,8);gx.fillStyle='#2ecc71';gx.fillRect(ax+BA.w-56,ay+8,7,9);gx.strokeStyle='#555';gx.lineWidth=1;for(let i=0;i<3;i++){gx.beginPath();gx.moveTo(ax+BA.w-18,ay+14+i*7);gx.lineTo(ax+BA.w+28,ay+11+i*7);gx.stroke();}}
  else if(t==='boot'){gx.fillStyle='#5c3d1e';gx.fillRect(ax,ay,BA.w,BA.h);gx.fillStyle='#3d2610';gx.fillRect(ax+10,ay+12,BA.w-20,28);gx.fillStyle='rgba(0,0,0,.25)';gx.fillRect(ax,ay+BA.h-14,BA.w,14);}
  else if(t==='bird'){gx.fillStyle='#e74c3c';gx.fillRect(ax,ay,BA.w,BA.h-18);gx.fillRect(ax+BA.w-58,ay-18,58,48);gx.fillStyle='#c0392b';gx.fillRect(ax-18,ay+18,BA.w*.6,18);gx.fillStyle='#FFD700';gx.fillRect(ax+BA.w-38,ay+10,18,11);gx.fillStyle='#111';gx.fillRect(ax+BA.w-53,ay,7,7);}
  gx.restore();
}
function drawEnemy(en){
  const sx=en.x-CAMX;if(sx<-90||sx>890)return;
  if(en.inv>0&&Math.floor(en.inv/3)%2===1)return;
  gx.save();const fl=en.vx>0;if(fl){gx.translate(sx+en.w,0);gx.scale(-1,1);}
  const ex=fl?0:sx,ey=en.y,t=en.type;
  if(t==='mosquito'){gx.fillStyle='#b71c1c';gx.fillRect(ex,ey+4,en.w,en.h-8);gx.fillStyle='#c62828';gx.fillRect(ex+3,ey,en.w-6,12);gx.fillStyle='rgba(100,180,255,.5)';gx.fillRect(ex-8,ey+1,10,7);gx.fillRect(ex+en.w-2,ey+1,10,7);gx.fillStyle='#444';gx.fillRect(ex+en.w,ey+4,9,2);gx.fillStyle='#ff0';gx.fillRect(ex+8,ey+2,4,4);}
  else if(t==='zbzzt'){gx.fillStyle='#4B0082';gx.fillRect(ex,ey+5,en.w,en.h-5);gx.fillStyle='#6A0DAD';gx.fillRect(ex+2,ey,en.w-4,16);gx.fillStyle='rgba(180,100,255,.4)';gx.fillRect(ex-10,ey,14,9);gx.fillRect(ex+en.w-4,ey,14,9);gx.fillStyle='#FFD700';gx.fillRect(ex+6,ey+2,5,5);gx.fillRect(ex+en.w-11,ey+2,5,5);gx.fillStyle='#00FFFF';gx.fillRect(ex+10,ey+9,4,4);drawHPB(sx,ey-10,en.w,en.hp,en.maxHp,'#6A0DAD');}
  else if(t==='hormiga'){gx.fillStyle='#6d4c1a';gx.fillRect(ex+2,ey+6,en.w-4,en.h-6);gx.fillStyle='#8d6e37';gx.fillRect(ex+4,ey,en.w-8,12);gx.fillStyle='#333';gx.fillRect(ex+5,ey+2,4,4);gx.fillRect(ex+en.w-9,ey+2,4,4);gx.fillStyle='#6d4c1a';gx.fillRect(ex-4,ey+8,7,3);gx.fillRect(ex+en.w-3,ey+8,7,3);gx.fillStyle='#a0784e';gx.fillRect(ex+en.w/2-2,ey-8,2,9);gx.fillRect(ex+en.w/2+1,ey-8,2,9);}
  else if(t==='hormiga_g'){gx.fillStyle='#5d3d0a';gx.fillRect(ex,ey+8,en.w,en.h-8);gx.fillStyle='#7b5520';gx.fillRect(ex+3,ey,en.w-6,18);gx.fillStyle='#333';gx.fillRect(ex+6,ey+3,5,5);gx.fillRect(ex+en.w-11,ey+3,5,5);gx.fillStyle='#7b5520';gx.fillRect(ex-6,ey+10,10,4);gx.fillRect(ex+en.w-4,ey+10,10,4);gx.fillStyle='#c0392b';gx.fillRect(ex+10,ey+8,4,4);drawHPB(sx,ey-10,en.w,en.hp,en.maxHp,'#7b5520');}
  else if(t==='reina'){gx.fillStyle='#8B0000';gx.fillRect(ex,ey+10,en.w,en.h-10);gx.fillStyle='#c0392b';gx.fillRect(ex+4,ey,en.w-8,20);gx.fillStyle='#FFD700';gx.fillRect(ex+7,ey-10,6,12);gx.fillRect(ex+en.w-13,ey-10,6,12);gx.fillRect(ex+8,ey-14,en.w-16,7);gx.fillStyle='#ff0';gx.fillRect(ex+8,ey+4,6,6);gx.fillRect(ex+en.w-14,ey+4,6,6);gx.fillStyle='#8B0000';gx.fillRect(ex-10,ey+12,14,5);gx.fillRect(ex+en.w-4,ey+12,14,5);drawHPB(sx,ey-16,en.w,en.hp,en.maxHp,'#c0392b');}
  else if(t==='gusano'){for(let i=0;i<4;i++){gx.fillStyle=i%2?'#6aad30':'#4a7c20';gx.beginPath();gx.arc(ex+4+i*7,ey+en.h/2,8,0,Math.PI*2);gx.fill();}gx.fillStyle='#c5e8a0';gx.fillRect(ex,ey+en.h/2-4,6,8);gx.fillStyle='#111';gx.fillRect(ex+1,ey+en.h/2-3,2,2);}
  else if(t==='escarabajo_s'){gx.fillStyle='#0d0d30';gx.fillRect(ex,ey+4,en.w,en.h-4);gx.fillStyle='#1a1a6a';gx.fillRect(ex+3,ey,en.w-6,16);gx.fillStyle='#2a2aaa';gx.fillRect(ex+5,ey+2,en.w-10,10);gx.fillStyle='#555';gx.fillRect(ex-5,ey+7,8,4);gx.fillRect(ex+en.w-3,ey+7,8,4);gx.fillStyle='#FFD700';gx.fillRect(ex+8,ey+4,4,4);drawHPB(sx,ey-10,en.w,en.hp,en.maxHp,'#2a2aaa');}
  else if(t==='escarabajo_boss'){gx.fillStyle='#050515';gx.fillRect(ex,ey+6,en.w,en.h-6);gx.fillStyle='#0d0d40';gx.fillRect(ex+4,ey,en.w-8,22);gx.fillStyle='#1a1a80';gx.fillRect(ex+6,ey+2,en.w-12,16);gx.fillStyle='#444';gx.fillRect(ex-8,ey+8,12,6);gx.fillRect(ex+en.w-4,ey+8,12,6);gx.fillStyle='#FFD700';gx.fillRect(ex+10,ey+5,5,5);gx.fillRect(ex+en.w-15,ey+5,5,5);gx.fillStyle='#e74c3c';gx.fillRect(ex+en.w/2-3,ey+12,6,6);drawHPB(sx,ey-14,en.w,en.hp,en.maxHp,'#1a1a80');}
  else if(t==='finalBoss'){gx.fillStyle='#1a0000';gx.fillRect(ex,ey+12,en.w,en.h-12);gx.fillStyle='#4a0000';gx.fillRect(ex+4,ey,en.w-8,24);gx.fillStyle='#8B0000';gx.fillRect(ex+8,ey+4,en.w-16,16);gx.fillStyle='#FFD700';gx.fillRect(ex+8,ey-12,en.w-16,10);gx.fillRect(ex+8,ey-16,4,6);gx.fillRect(ex+en.w/2-2,ey-18,4,8);gx.fillRect(ex+en.w-12,ey-16,4,6);gx.fillStyle='#ff0';gx.beginPath();gx.arc(ex+14,ey+8,4,0,Math.PI*2);gx.fill();gx.beginPath();gx.arc(ex+en.w-14,ey+8,4,0,Math.PI*2);gx.fill();gx.fillStyle='#f00';gx.beginPath();gx.arc(ex+14,ey+8,2,0,Math.PI*2);gx.fill();gx.beginPath();gx.arc(ex+en.w-14,ey+8,2,0,Math.PI*2);gx.fill();gx.fillStyle='#4a0000';gx.fillRect(ex-12,ey+14,16,6);gx.fillRect(ex+en.w-4,ey+14,16,6);gx.fillStyle='#111';gx.fillRect(ex-14,ey+12,4,4);gx.fillRect(ex+en.w+10,ey+12,4,4);drawHPB(sx,ey-18,en.w,en.hp,en.maxHp,'#8B0000');}
  gx.restore();
}

// ─── DIALOG ──────────────────────────────────────────────────────
let DLQ=[],DLG=null,DL_CHARS=0,DL_TW=null,DL_CB=null;
const WCOL={pulgui:'#f5a623',mosquito:'#e74c3c',hormiga:'#a07840',reina:'#c0392b',escarabajo:'#4a90d9',grillo:'#27ae60',mariposa:'#e91e63',system:'#ff4444'};
const WNAME={pulgui:()=>PNAME,mosquito:'Mosquito',hormiga:'Hormiga',reina:'Reina Hormiga',escarabajo:'Escarabajo',grillo:'Grillo',mariposa:'Mariposa',system:'⚠️ PELIGRO'};

function startDlg(arr,cb){
  DLQ=arr.map(d=>({...d,txt:d.txt.replace(/\[N\]/g,PNAME)}));
  DL_CB=cb||null;$('dlgOv').classList.add('on');dlgNext();
}
function dlgNext(){
  if(!DLQ.length){$('dlgOv').classList.remove('on');DLG=null;if(DL_CB){DL_CB();DL_CB=null;}return;}
  DLG=DLQ.shift();DL_CHARS=0;
  const who=DLG.who,name=typeof WNAME[who]==='function'?WNAME[who]():WNAME[who]||who;
  $('dlgWho').textContent=name+':';$('dlgWho').style.color=WCOL[who]||'#fff';$('dlgTxt').textContent='';
  // Draw avatar
  const av=$('dlgAv'),ac=av.getContext('2d');ac.clearRect(0,0,46,52);
  if(who==='pulgui')drawPulgui(ac,4,6,1,0,HAT_EQ);
  clearInterval(DL_TW);DL_TW=setInterval(()=>{if(DL_CHARS<DLG.txt.length){DL_CHARS++;$('dlgTxt').textContent=DLG.txt.substring(0,DL_CHARS);}else clearInterval(DL_TW);},20);
}
$('dlgBtn').onclick=()=>{if(DL_CHARS<(DLG?.txt.length||0)){clearInterval(DL_TW);DL_CHARS=DLG.txt.length;$('dlgTxt').textContent=DLG.txt;}else dlgNext();};

// ─── LEVEL CLEAR ─────────────────────────────────────────────────
function doLevelClear(){
  const lv=LEVELS[CUR];
  if(CUR<LEVELS.length-1){UNLOCKED=Math.max(UNLOCKED,CUR+1);}
  if(lv.hat&&!HATS_OWN.includes(lv.hat)){HATS_OWN.push(lv.hat);HAT_EQ=lv.hat;}
  if(lv.wpn&&!WPNS.includes(lv.wpn))WPNS.push(lv.wpn);
  startDlg(lv.tunnel||lv.end,()=>{
    show('sClear');
    $('cLvN').textContent=lv.name;$('cScore').textContent='PUNTOS: '+SCORE;
    // Trophy
    const tc=$('cTrophy'),tcx=tc.getContext('2d');tcx.clearRect(0,0,80,80);tcx.font='52px sans-serif';tcx.textAlign='center';tcx.textBaseline='middle';tcx.fillText(lv.trophy,40,40);
    // Hat
    if(lv.hat){const hc=$('cHatCv'),hx2=hc.getContext('2d');hx2.clearRect(0,0,66,78);drawPulgui(hx2,10,14,1,0,lv.hat);$('cHatN').textContent=HATS[lv.hat]?.name||'';$('cHatBox').style.display='';}
    else $('cHatBox').style.display='none';
    if(lv.wpn&&WD[lv.wpn]){$('cWpnN').textContent=WD[lv.wpn].name;$('cWpnBox').style.display='';}
    else $('cWpnBox').style.display='none';
    // Animate clear stars
    const sc=$('cStars'),scx=sc.getContext('2d');let st=0;
    (function anim(){st++;scx.clearRect(0,0,800,460);for(let i=0;i<80;i++){scx.fillStyle=`rgba(255,255,150,${.1+Math.sin(st*.05+i)*.08})`;scx.fillRect((i*137)%800,(i*89)%460,2,2);}if($('sClear').classList.contains('on'))requestAnimationFrame(anim);})();
  });
}
$('btnCNext').onclick=()=>{if(CUR>=LEVELS.length-1){startEnding();}else{CUR++;loadLevel(CUR);startDlg(LEVELS[CUR].intro,null);show('sGame');}};
$('btnCMap').onclick=()=>{buildMap();show('sMap');};

// ─── GAME OVER ───────────────────────────────────────────────────
function doGameOver(){
  show('sOver');
  const oc=$('oPv'),ox=oc.getContext('2d');ox.clearRect(0,0,66,78);drawPulgui(ox,10,14,1,0,HAT_EQ);
  const msgs=["Ni modo... otra vez será, ¿no?","Me hicieron lo que el agua a Fido.","Ugh. 3 niveles de trauma pa nada.","¡Eso no se hace! ¡Tenía vida!"];
  $('oQ').textContent=msgs[Math.floor(Math.random()*msgs.length)];
  $('oSc').textContent='PUNTOS: '+SCORE;
}
$('btnOR').onclick=()=>{SCORE=0;loadLevel(CUR);startDlg(LEVELS[CUR].intro,null);show('sGame');};
$('btnOM').onclick=()=>{show('sMenu');};

// ─── ENDING CINEMATIC ────────────────────────────────────────────
const eCV=$('eCv'),ex2=eCV.getContext('2d');
let END_PH=0,END_T=0,END_PY=300,END_PVY=0,END_STAIR=0;

function startEnding(){END_PH=0;END_T=0;END_PY=300;END_PVY=0;END_STAIR=0;show('sEnd');}

function endUpdate(){
  END_T++;
  if(END_PH===1){
    // Pulgui walks right
    if(END_T>60)END_PH=2;
  }
  if(END_PH===2){
    // Pulgui climbs stairs
    END_STAIR=Math.min(END_STAIR+0.5,8);
    if(END_STAIR>=8)END_PH=3;
  }
}

function endDraw(){
  const c=ex2;
  // Sky gradient — sunset
  const g=c.createLinearGradient(0,0,0,460);
  g.addColorStop(0,'#1a0a3a');g.addColorStop(0.4,'#3a1a5a');g.addColorStop(0.7,'#6a2a2a');g.addColorStop(1,'#1a3a1a');
  c.fillStyle=g;c.fillRect(0,0,800,460);
  // Stars
  for(let i=0;i<50;i++){const bx=(i*137)%800,by=(i*73)%200;c.fillStyle=`rgba(255,255,220,${.3+Math.sin(END_T*.04+i)*.2})`;c.fillRect(bx,by,1,1);}
  // Moon
  c.fillStyle='#f5e8a0';c.beginPath();c.arc(700,80,30,0,Math.PI*2);c.fill();
  c.fillStyle='#2a1a5a';c.beginPath();c.arc(688,72,25,0,Math.PI*2);c.fill();
  // Ground garden
  c.fillStyle='#1a3a1a';c.fillRect(0,360,800,100);
  c.fillStyle='#2d5a2d';c.fillRect(0,354,800,10);
  // Garden flowers
  const flowers=[[80,350],[160,348],[280,352],[380,350],[500,348],[600,351],[700,349]];
  flowers.forEach(([fx,fy])=>{
    c.fillStyle='#e91e63';c.beginPath();c.arc(fx,fy-8,6,0,Math.PI*2);c.fill();
    c.fillStyle='#FFD700';c.beginPath();c.arc(fx,fy-8,3,0,Math.PI*2);c.fill();
    c.fillStyle='#2d8a2d';c.fillRect(fx-2,fy-8,4,12);
  });
  // Trees
  [[50,220],[200,200],[620,210],[750,230]].forEach(([tx,ty])=>{
    c.fillStyle='#1a3a1a';c.fillRect(tx-8,ty,16,360-ty);
    c.fillStyle='#2d5a2d';c.beginPath();c.arc(tx,ty,35,0,Math.PI*2);c.fill();
    c.fillStyle='#3a7a3a';c.beginPath();c.arc(tx-8,ty-10,22,0,Math.PI*2);c.fill();
  });

  if(END_PH===0){
    // Fido appears
    drawFido(c,300,240);
    c.fillStyle='rgba(0,0,10,.75)';c.fillRect(60,370,680,75);
    c.strokeStyle='#f5a623';c.lineWidth=2;c.strokeRect(60,370,680,75);
    c.fillStyle='#f5a623';c.font='bold 14px monospace';c.textAlign='left';c.fillText(PNAME+':',80,394);
    c.fillStyle='#fff';c.font='13px monospace';c.fillText('"¡¡RECÓRCHOLIS!! ¡¡ES FIDO!! ¡¡ES MI PERRO!! ¡¡MI CASA!!"',80,418);
    c.fillStyle='rgba(255,255,255,.3)';c.font='11px monospace';c.textAlign='right';c.fillText('[Siguiente ▶]',730,436);
  }
  if(END_PH===1){
    // Fido + stairs appearing
    drawFido(c,300,240);
    // Stairs on Fido
    for(let i=0;i<6;i++){c.fillStyle=`hsl(30,40%,${25+i*4}%)`;c.fillRect(380+i*20,310-i*18,22,i*18+10);}
    // Pulgui walking toward Fido
    const px=80+Math.min(END_T*3,220);
    drawPulgui(c,px,332,1,0,HAT_EQ);
    c.fillStyle='rgba(0,0,0,.8)';c.fillRect(60,370,680,75);
    c.strokeStyle='#2ecc71';c.lineWidth=2;c.strokeRect(60,370,680,75);
    c.fillStyle='#2ecc71';c.font='bold 13px monospace';c.textAlign='left';c.fillText('Fido:',80,394);
    c.fillStyle='#fff';c.font='13px monospace';c.fillText('"¡¡WOOF!! *menea la cola a mil por hora*"',80,418);
    c.fillStyle='rgba(255,255,255,.3)';c.font='11px monospace';c.textAlign='right';c.fillText('[Siguiente ▶]',730,436);
  }
  if(END_PH===2){
    drawFido(c,300,240);
    // Stairs
    for(let i=0;i<8;i++){c.fillStyle=`hsl(30,40%,${22+i*3}%)`;c.fillRect(370+i*18,315-i*16,20,i*16+8);}
    // Pulgui climbing
    const step=Math.floor(END_STAIR);
    const px=370+step*18+4,py=315-step*16-22;
    drawPulgui(c,px,py,1,0,HAT_EQ);
    c.fillStyle='rgba(0,0,0,.8)';c.fillRect(60,370,680,75);
    c.strokeStyle='#f5a623';c.lineWidth=2;c.strokeRect(60,370,680,75);
    c.fillStyle='#f5a623';c.font='bold 13px monospace';c.textAlign='left';c.fillText(PNAME+':',80,394);
    c.fillStyle='#fff';c.font='13px monospace';c.fillText('"Paso a pasito... ¡ahí voy a mi casita! ¡Gracias por todo!"',80,418);
    c.fillStyle='rgba(255,255,255,.3)';c.font='11px monospace';c.textAlign='right';c.fillText('[Siguiente ▶]',730,436);
  }
  if(END_PH===3){
    drawFido(c,300,240);
    // House on Fido
    c.fillStyle='#c0392b';c.beginPath();c.moveTo(460,200);c.lineTo(500,165);c.lineTo(540,200);c.closePath();c.fill();
    c.fillStyle='#e74c3c';c.fillRect(466,200,68,50);
    c.fillStyle='#111';c.fillRect(492,218,20,32);c.fillStyle='#f5a623';c.fillRect(508,228,4,4);
    // Pulgui at door waving
    drawPulgui(c,492,196,1,0,HAT_EQ);
    // Wave hand
    c.fillStyle='#f5cba7';c.fillRect(508,200,6,6);
    // "Adiós" bubble
    c.fillStyle='rgba(0,0,0,.85)';c.beginPath();c.roundRect(510,178,120,26,6);c.fill();
    c.fillStyle='#FFD700';c.font='bold 12px monospace';c.textAlign='left';c.fillText('"¡Adiós! 🐾"',518,196);
    // Entering house animation
    c.fillStyle='rgba(0,0,0,.8)';c.fillRect(60,370,680,75);
    c.strokeStyle='#2ecc71';c.lineWidth=2;c.strokeRect(60,370,680,75);
    c.fillStyle='#2ecc71';c.font='bold 14px monospace';c.textAlign='center';c.fillText('🏠 ¡'+PNAME+' llegó a casa! 🏠',400,400);
    c.fillStyle='#aaa';c.font='12px monospace';c.fillText('Después de todo lo que vivieron juntos...',400,422);
    c.fillStyle='rgba(255,255,255,.3)';c.font='11px monospace';c.textAlign='right';c.fillText('[Siguiente ▶]',730,436);
  }
}

function drawFido(c,x,y){
  // Full Fido — detailed
  c.fillStyle='#c8a870';c.fillRect(x,y+40,180,120);
  // Head
  c.fillRect(x+130,y,80,85);
  // Ears
  c.fillStyle='#a07840';c.fillRect(x+130,y-22,22,32);c.fillRect(x+172,y-22,22,32);
  // Nose
  c.fillStyle='#222';c.fillRect(x+192,y+30,18,14);c.beginPath();c.arc(x+195,y+37,4,0,Math.PI*2);c.fill();
  // Eye
  c.fillStyle='#111';c.fillRect(x+138,y+16,12,12);c.fillStyle='#fff';c.fillRect(x+139,y+17,4,4);
  // Tongue wag
  if(Math.floor(FRAME/20)%2===0){c.fillStyle='#e91e63';c.beginPath();c.ellipse(x+196,y+48,7,10,0,0,Math.PI*2);c.fill();}
  // Legs
  c.fillStyle='#c8a870';c.fillRect(x+10,y+140,24,50);c.fillRect(x+55,y+140,24,50);c.fillRect(x+110,y+140,24,50);c.fillRect(x+150,y+140,24,50);
  // Fur details
  c.fillStyle='#a07840';c.fillRect(x+5,y+42,4,30);c.fillRect(x+12,y+40,3,25);c.fillRect(x+20,y+41,3,22);
  // Tail
  c.fillStyle='#c8a870';c.beginPath();c.arc(x+8,y+55+Math.sin(FRAME*.08)*8,10,0,Math.PI*2);c.fill();
  // Collar
  c.fillStyle='#e74c3c';c.fillRect(x+130,y+50,80,10);c.fillStyle='#FFD700';c.beginPath();c.arc(x+170,y+62,5,0,Math.PI*2);c.fill();
}

$('btnEndN').onclick=()=>{
  END_T=0;
  if(END_PH<3){END_PH++;if(END_PH===2)END_STAIR=0;}
  else{showLetter();}
};

// ─── LETTER ──────────────────────────────────────────────────────
function showLetter(){
  show('sLetter');
  $('ltTitle').textContent='Una carta para '+PNAME;
  $('ltName').textContent=PNAME;
  $('ltBody').innerHTML=`
<p>Querido/a <strong>${PNAME}</strong>,</p>
<p>¿Sabes qué? Cuando caí de Fido ese día, pensé que todo había terminado. La manguera, el agua, mi casita roja volando por los aires... fue el peor día de mi vida. Y tú estabas ahí.</p>
<p>Juntos sobrevivimos al jardín de los mosquitos. ¿Recuerdas a Zbzzt y sus alas moradas? Creía que era tan importante... y tú le demostraste que una pulga de 2mm tiene más carácter que todo su enjambre.</p>
<p>Luego la colonia de hormigas. La Reina me quería capturar. ¡La REINA! Y tú, con esa metralleta y esa actitud tan tuya, le dijiste que no. Que nadie le dice a una pulga lo que puede o no puede hacer.</p>
<p>La cueva del escarabajo me aterraba. Oscura, húmeda, enorme. Pero contigo no había miedo que valiera. La bazuca tampoco estuvo de más, la verdad.</p>
<p>Y el Gran Roble... el enemigo final. Pensé que no lo lograríamos. Pero lo logramos. Porque tú no te rendiste. Nunca te rendiste.</p>
<p>Ahora estoy en casa. En mi casita roja, en el lomo de Fido, con vista al jardín más hermoso del mundo. Y cada vez que Fido mueve la cola, pienso en ti.</p>
<p>Esta aventura fue tuya tanto como mía. Gracias por cada salto, cada disparo, cada vez que volviste a intentarlo.</p>
<p>Nunca te olvidaré, <strong>${PNAME}</strong>. 🐾</p>`;
}
$('btnLtClose').onclick=()=>{show('sCred');startCredits();};

// ─── CREDITS ─────────────────────────────────────────────────────
function startCredits(){
  const cc=$('credPv'),ccx=cc.getContext('2d');
  ccx.clearRect(0,0,90,105);ccx.save();ccx.scale(1.5,1.5);drawPulgui(ccx,8,8,1,0,HAT_EQ);ccx.restore();
  $('credBye').innerHTML=`Después de todo lo que vivieron juntos...<br><em>"Gracias por acompañarme a casa, ${PNAME}."</em><br>— Pulgui 🐾`;
  $('credSc').textContent='PUNTUACIÓN FINAL: '+SCORE;
  // Scroll animation
  const inner=$('credInner');inner.style.transform='translateY(100%)';inner.style.transition='transform 18s linear';
  setTimeout(()=>{inner.style.transform='translateY(-100%)';},100);
  setTimeout(()=>{$('btnCredMenu').style.display='';},8000);
  // Bg
  let ct=0;
  const cbg=$('credBg'),cbgx=cbg.getContext('2d');
  (function anim(){
    ct++;cbgx.clearRect(0,0,800,460);
    const g=cbgx.createLinearGradient(0,0,0,460);g.addColorStop(0,'#060c18');g.addColorStop(1,'#0a1a0a');
    cbgx.fillStyle=g;cbgx.fillRect(0,0,800,460);
    for(let i=0;i<100;i++){cbgx.fillStyle=`rgba(255,255,220,${.2+Math.sin(ct*.03+i)*.15})`;cbgx.fillRect((i*137)%800,(i*79)%460,1,1);}
    if($('sCred').classList.contains('on'))requestAnimationFrame(anim);
  })();
}
$('btnCredMenu').onclick=()=>{SCORE=0;show('sMenu');};

// ─── MAP BUILD ───────────────────────────────────────────────────
let MAP_SEL=0;
function buildMap(){
  $('mapPl').textContent='Jugando como: '+PNAME+' · Puntos: '+SCORE;
  const ng=$('mapNodes');ng.innerHTML='';
  LEVELS.forEach((lv,i)=>{
    const locked=i>UNLOCKED;
    const node=document.createElement('div');
    node.className='mn'+(MAP_SEL===i?' msel':locked?' mlocked':' mopen');
    const circle=document.createElement('div');circle.className='mn-circle';
    circle.textContent=locked?'🔒':lv.trophy;
    const label=document.createElement('div');label.className='mn-label';label.textContent=lv.name;
    const sub=document.createElement('div');sub.className='mn-sub';
    sub.textContent=locked?'Bloqueado':'Completados: '+Math.min(i,UNLOCKED)+'/4';
    node.appendChild(circle);node.appendChild(label);node.appendChild(sub);
    if(!locked)node.onclick=()=>{MAP_SEL=i;buildMap();$('miTitle').textContent=lv.name;$('miDesc').textContent=lv.desc;};
    ng.appendChild(node);
  });
  const lv=LEVELS[MAP_SEL];
  $('miTitle').textContent=lv.name;$('miDesc').textContent=lv.desc;
}
$('btnMapGo').onclick=()=>{if(MAP_SEL>UNLOCKED)return;CUR=MAP_SEL;loadLevel(CUR);startDlg(LEVELS[CUR].intro,null);show('sGame');};
$('btnMapBack').onclick=()=>show('sMenu');

// ─── WARDROBE BUILD ──────────────────────────────────────────────
function buildWard(){
  $('wTitle').textContent='👒 VESTIDOR DE '+PNAME;
  const g=$('wGrid');g.innerHTML='';
  Object.entries(HATS).forEach(([key,hat])=>{
    const owned=HATS_OWN.includes(key),eq=HAT_EQ===key;
    const card=document.createElement('div');
    card.className='hcard'+(eq?' heq':HAT_SEL===key?' hsel':'')+(owned?'':' hlocked');
    if(!owned){card.innerHTML=`<div style="font-size:24px;margin:6px 0;">🔒</div><div class="hname">${hat.name}</div>`;g.appendChild(card);return;}
    const cv=document.createElement('canvas');cv.width=60;cv.height=66;
    const cx2=cv.getContext('2d');drawPulgui(cx2,10,12,1,0,key);
    card.appendChild(cv);
    const nm=document.createElement('div');nm.className='hname';nm.textContent=hat.name;card.appendChild(nm);
    if(eq){const et=document.createElement('div');et.className='heqtag';et.textContent='✓ EQUIPADO';card.appendChild(et);}
    card.onclick=()=>{HAT_SEL=key;HAT_EQ=key;buildWard();};
    g.appendChild(card);
  });
  const pc=$('wPrev'),px2=pc.getContext('2d');px2.clearRect(0,0,66,78);drawPulgui(px2,10,14,1,0,HAT_EQ);
  $('wPrevName').textContent=HATS[HAT_EQ]?.name||'Sin gorro';
}
$('btnWardBack').onclick=()=>show('sMenu');

// ─── MENU FOREST BACKGROUND ──────────────────────────────────────
let MT=0;
const TREES=Array.from({length:14},(_,i)=>({x:i*62+Math.sin(i*1.3)*15,h:110+Math.sin(i*.7)*45,w:16+Math.cos(i*1.1)*5,layer:i%3,fol:75+Math.cos(i*.9)*25}));
const FF=Array.from({length:20},()=>({x:Math.random()*800,y:100+Math.random()*240,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.2,ph:Math.random()*Math.PI*2}));

function menuBgDraw(){
  MT++;
  const g=mx.createLinearGradient(0,0,0,460);g.addColorStop(0,'#04080f');g.addColorStop(.5,'#0a1428');g.addColorStop(1,'#071407');
  mx.fillStyle=g;mx.fillRect(0,0,800,460);
  // Stars
  for(let i=0;i<90;i++){const bx=(i*137+Math.sin(i*.3)*20)%800,by=(i*79)%290,br=Math.sin(MT*.03+i)*.4+.6;mx.fillStyle=`rgba(255,255,220,${br*.5})`;mx.fillRect(bx,by,i%7===0?2:1,i%7===0?2:1);}
  // Moon glow
  mx.fillStyle='rgba(245,232,160,.08)';mx.beginPath();mx.arc(680,70,55,0,Math.PI*2);mx.fill();
  mx.fillStyle='#f5e8a0';mx.beginPath();mx.arc(680,70,34,0,Math.PI*2);mx.fill();
  mx.fillStyle='#0a1428';mx.beginPath();mx.arc(668,62,28,0,Math.PI*2);mx.fill();
  // Far trees
  TREES.filter(t=>t.layer===2).forEach(t=>{const x=(t.x-MT*.06+800)%800;mx.fillStyle='#060f06';mx.fillRect(x-t.w/2,460-t.h,t.w,t.h);mx.beginPath();mx.arc(x,460-t.h,t.fol*.6,0,Math.PI*2);mx.fill();});
  // Mid trees
  TREES.filter(t=>t.layer===1).forEach(t=>{const x=(t.x-MT*.16+800)%800,sw=Math.sin(MT*.014+t.x*.02)*3;mx.fillStyle='#0a1a0a';mx.fillRect(x-t.w/2+sw,460-t.h,t.w,t.h);mx.beginPath();mx.arc(x+sw,460-t.h,t.fol*.72,0,Math.PI*2);mx.fill();});
  // Ground glow
  const gg=mx.createLinearGradient(0,380,0,460);gg.addColorStop(0,'rgba(15,40,15,0)');gg.addColorStop(1,'rgba(15,60,15,.7)');mx.fillStyle=gg;mx.fillRect(0,380,800,80);
  // Front trees
  TREES.filter(t=>t.layer===0).forEach(t=>{const x=(t.x-MT*.32+800)%800,sw=Math.sin(MT*.018+t.x*.025)*4;mx.fillStyle='#0f220f';mx.fillRect(x-t.w/2+sw,460-t.h*.78,t.w,t.h*.78);mx.fillStyle='#162816';mx.beginPath();mx.arc(x+sw,460-t.h*.78,t.fol*.82,0,Math.PI*2);mx.fill();mx.fillStyle='#1e3a1e';mx.beginPath();mx.arc(x+sw-7,460-t.h*.78-9,t.fol*.52,0,Math.PI*2);mx.fill();});
  // Fireflies
  FF.forEach(f=>{f.x=(f.x+f.vx+800)%800;f.y+=f.vy;if(f.y<90||f.y>370)f.vy*=-1;const glow=Math.sin(MT*.06+f.ph)*.5+.5;mx.fillStyle=`rgba(190,255,90,${glow*.65})`;mx.beginPath();mx.arc(f.x,f.y,2,0,Math.PI*2);mx.fill();mx.fillStyle=`rgba(190,255,90,${glow*.12})`;mx.beginPath();mx.arc(f.x,f.y,8,0,Math.PI*2);mx.fill();});
  // Ground
  mx.fillStyle='#0a1a0a';mx.fillRect(0,432,800,28);mx.fillStyle='#162816';mx.fillRect(0,426,800,8);
  // Mushrooms
  [[75,424],[198,420],[440,423],[635,420],[726,422]].forEach(([fx,fy])=>{const bx=(fx-MT*.32+800)%800;mx.fillStyle='#c0392b';mx.beginPath();mx.arc(bx,fy-9,11,Math.PI,0);mx.fill();mx.fillStyle='#fff';mx.fillRect(bx-2,fy-9,5,13);mx.fillStyle='rgba(255,255,255,.6)';mx.beginPath();mx.arc(bx-4,fy-13,2.5,0,Math.PI*2);mx.fill();mx.beginPath();mx.arc(bx+4,fy-11,2,0,Math.PI*2);mx.fill();});
}

// ─── INTRO ───────────────────────────────────────────────────────
const IN={ph:0,tick:0,drops:[],fy:80,fvy:0,fallen:false};
$('btnIN').onclick=()=>{IN.tick=0;if(IN.ph<3)IN.ph++;else show('sMenu');};
$('btnIS').onclick=()=>show('sMenu');
function introUpdate(){IN.tick++;if(IN.ph===1){if(IN.tick%7===0)IN.drops.push({x:80+Math.random()*200,y:-10,vy:4+Math.random()*3});IN.drops.forEach(d=>{d.y+=d.vy;d.vy+=0.3;});IN.drops=IN.drops.filter(d=>d.y<450);}if(IN.ph===2&&!IN.fallen){IN.fvy+=0.6;IN.fy+=IN.fvy;if(IN.fy>=318){IN.fy=318;IN.fvy=0;IN.fallen=true;}}}
function introDraw(){
  const{ph,tick,drops,fy,fallen}=IN;
  const g=ix.createLinearGradient(0,0,0,460);g.addColorStop(0,'#87CEEB');g.addColorStop(1,'#c8eef0');
  ix.fillStyle=g;ix.fillRect(0,0,800,460);
  // Garden
  ix.fillStyle='#4caf50';ix.fillRect(0,380,800,80);ix.fillStyle='#2d8a2d';ix.fillRect(0,374,800,10);
  for(let i=0;i<12;i++){ix.fillStyle='#e91e63';ix.beginPath();ix.arc(i*70+30,374-3,6,0,Math.PI*2);ix.fill();ix.fillStyle='#FFD700';ix.beginPath();ix.arc(i*70+30,374-3,3,0,Math.PI*2);ix.fill();}
  // Fido
  drawFido(ix,280,210);
  if(ph===0){
    // House on Fido
    ix.fillStyle='#c0392b';ix.beginPath();ix.moveTo(330,205);ix.lineTo(378,160);ix.lineTo(426,205);ix.closePath();ix.fill();
    ix.fillStyle='#e74c3c';ix.fillRect(338,205,82,60);
    ix.fillStyle='#111';ix.fillRect(368,225,22,40);ix.fillStyle='#f5a623';ix.fillRect(387,235,4,4);
    drawPulgui(ix,368,198,1,0,HAT_EQ);
    ix.fillStyle='rgba(0,0,8,.8)';ix.fillRect(60,376,680,74);ix.strokeStyle='#f5a623';ix.lineWidth=2;ix.strokeRect(60,376,680,74);
    ix.fillStyle='#f5a623';ix.font='bold 14px monospace';ix.textAlign='left';ix.fillText(PNAME+':',80,400);
    ix.fillStyle='#fff';ix.font='13px monospace';ix.fillText('"Qué bueno es vivir en Fido... tan calientito, tan suave..."',80,424);
  }
  if(ph===1){
    ix.fillStyle='rgba(100,180,255,.78)';drops.forEach(d=>{ix.beginPath();ix.arc(d.x,d.y,4,0,Math.PI*2);ix.fill();ix.fillRect(d.x-1,d.y,2,8);});
    ix.fillStyle='#2980b9';ix.font='bold 28px monospace';ix.textAlign='center';ix.fillText('💦 ¡¡HORA DEL BAÑO!!',400,55);
    drawPulgui(ix,368,185,1,0,HAT_EQ);
    ix.fillStyle='rgba(0,0,8,.8)';ix.fillRect(60,376,680,74);ix.strokeStyle='#2980b9';ix.lineWidth=2;ix.strokeRect(60,376,680,74);
    ix.fillStyle='#5dade2';ix.font='bold 13px monospace';ix.textAlign='left';ix.fillText('El dueño de Fido:',80,400);
    ix.fillStyle='#fff';ix.font='13px monospace';ix.fillText('"¡Fido, te toca baño! *saca manguera*"',80,424);
  }
  if(ph===2){
    drawPulgui(ix,200,fy-22,1,0,HAT_EQ);
    if(!fallen){ix.fillStyle='rgba(0,0,0,.78)';ix.font='15px monospace';ix.textAlign='center';ix.fillText('¡¡¡NOOOOOO MI CASAAAA!!!',216,fy-42);}
    else{for(let i=0;i<10;i++){const a=i/10*Math.PI*2;ix.fillStyle='#f5a623';ix.beginPath();ix.arc(206+Math.cos(a)*24,fy+Math.sin(a)*10,3,0,Math.PI*2);ix.fill();}ix.fillStyle='rgba(0,0,0,.78)';ix.font='14px monospace';ix.textAlign='center';ix.fillText('*BOOMF*',216,fy-30);}
    ix.fillStyle='rgba(0,0,8,.8)';ix.fillRect(60,376,680,74);ix.strokeStyle='#e74c3c';ix.lineWidth=2;ix.strokeRect(60,376,680,74);
    ix.fillStyle='#e74c3c';ix.font='bold 13px monospace';ix.textAlign='left';ix.fillText(PNAME+':',80,400);
    ix.fillStyle='#fff';ix.font='13px monospace';ix.fillText('"¡¡¡NOOOOO!!! ¡¡¡MI CASAAAA!!! ¿¡Qué le hice yo al mundo!?"',80,424);
  }
  if(ph===3){
    drawPulgui(ix,200,318-22,1,0,HAT_EQ);
    // Garden scene
    ix.fillStyle='rgba(0,0,8,.88)';ix.fillRect(60,376,680,74);ix.strokeStyle='#f5a623';ix.lineWidth=2;ix.strokeRect(60,376,680,74);
    ix.fillStyle='#f5a623';ix.font='bold 13px monospace';ix.textAlign='left';ix.fillText(PNAME+':',80,400);
    ix.fillStyle='#fff';ix.font='13px monospace';ix.fillText('"Ora sí valió como mi casa... ¿Y ahora qué hago yo aquí?"',80,424);
  }
}

// ─── NAME SCREEN SETUP ────────────────────────────────────────────
(()=>{
  // Preview pulgui in name screen
  const pc=$('nPv'),pctx=pc.getContext('2d');
  drawPulgui(pctx,8,8,1,0,'none');
  const inp=$('nInp'),err=$('nErr');
  inp.focus();
  function confirm(){
    const v=inp.value.trim();
    if(!v){err.textContent='¡Pon un nombre, campeón!';inp.style.borderColor='#e74c3c';return;}
    if(v.length>12){err.textContent='Máximo 12 caracteres';return;}
    PNAME=v;inp.style.borderColor='';
    IN.ph=0;IN.tick=0;IN.drops=[];IN.fy=80;IN.fvy=0;IN.fallen=false;
    const nc=$('nPv'),nctx=nc.getContext('2d');nctx.clearRect(0,0,54,66);drawPulgui(nctx,8,8,1,0,HAT_EQ);
    show('sDed'); // show dedication before intro
    startDedBg();
  }
  $('btnOk').onclick=confirm;
  $('btnSkip').onclick=()=>{PNAME='Pulgui';IN.ph=0;IN.tick=0;IN.drops=[];IN.fy=80;IN.fvy=0;IN.fallen=false;show('sDed');startDedBg();};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')confirm();});
})();

// ─── DEDICATION BACKGROUND ────────────────────────────────────────
let dedAnimId=null;
function startDedBg(){
  const cv=$('dedBg'),c=cv.getContext('2d');
  let t=0;
  function anim(){
    t++;
    // Deep space background
    const g=c.createLinearGradient(0,0,0,460);
    g.addColorStop(0,'#000005');g.addColorStop(.5,'#05000a');g.addColorStop(1,'#000500');
    c.fillStyle=g;c.fillRect(0,0,800,460);
    // Nebula glow
    c.fillStyle=`rgba(245,166,35,${.03+Math.sin(t*.02)*.015})`;c.beginPath();c.arc(400,230,200,0,Math.PI*2);c.fill();
    c.fillStyle=`rgba(192,57,43,${.02+Math.sin(t*.015)*.01})`;c.beginPath();c.arc(350,200,150,0,Math.PI*2);c.fill();
    // Stars
    for(let i=0;i<120;i++){
      const sx=(i*137+Math.sin(i*.5)*30)%800;
      const sy=(i*79+Math.cos(i*.4)*20)%460;
      const br=Math.sin(t*.04+i*.8)*.5+.5;
      const sz=i%11===0?2.5:i%5===0?1.5:1;
      c.fillStyle=`rgba(255,255,${200+i%55},${br*(i%7===0?.9:.45)})`;
      c.fillRect(sx,sy,sz,sz);
    }
    // Shooting stars occasionally
    if(t%180<3){
      const stx=(t*7)%700,sty=(t*3)%300;
      c.strokeStyle=`rgba(255,255,200,${1-(t%180)/3})`;c.lineWidth=1.5;
      c.beginPath();c.moveTo(stx,sty);c.lineTo(stx+40,sty+20);c.stroke();
    }
    // Floating hearts
    for(let i=0;i<5;i++){
      const hx=120+i*140+Math.sin(t*.02+i*1.2)*15;
      const hy=340+Math.cos(t*.015+i*0.9)*20;
      c.font=`${14+Math.sin(t*.03+i)*4}px sans-serif`;
      c.globalAlpha=.15+Math.sin(t*.04+i)*.1;
      c.fillText('❤️',hx,hy);
      c.globalAlpha=1;
    }
    if($('sDed').classList.contains('on')){dedAnimId=requestAnimationFrame(anim);}
    else{cancelAnimationFrame(dedAnimId);}
  }
  cancelAnimationFrame(dedAnimId);
  dedAnimId=requestAnimationFrame(anim);
}
$('btnDedNext').onclick=()=>{show('sIntro');cancelAnimationFrame(dedAnimId);};

// ─── MENU BUTTONS ─────────────────────────────────────────────────
$('btnPlay').onclick=()=>{initAudio();buildMap();show('sMap');};
$('btnWard').onclick=()=>{buildWard();show('sWard');};

// ─── MAIN LOOP ────────────────────────────────────────────────────
function loop(){
  FRAME++;
  const active=document.querySelector('.SC.on');
  if(active){
    const id=active.id;
    if(id==='sIntro'){introUpdate();introDraw();}
    if(id==='sMenu')menuBgDraw();
    if(id==='sGame'){gameUpdate();gameDraw();}
    if(id==='sEnd'){endUpdate();endDraw();}
  }
  clrJP();
  requestAnimationFrame(loop);
}
loop();