// playable-game.js v3 — Pope Dec 31 2026 combat pass (helper 3/4, no push):
// shooting feel (bloom/recoil/hitmarker/dmg numbers/tracer-from-muzzle),
// real MP3 gunshots layered over crack/body/tail synth through a loud
// compressor+limiter master, Pink safe zone enforced (no enemy entry/
// target/damage inside), faction fights with causes (turf/money/robbery/
// revenge) instead of instant player aggro, buy/equip/ammo API for phone
// (window.__playableApp + cpl:* events), 900+ combinatorial NPC lines,
// desktop mouse: click ground=walk, click enemy=attack, hold=fire at
// point, crosshair follows mouse, R/E/1-9/Esc. Zoom/scroll UNTOUCHED.
// playable-game.js v2 — Pope Dec 30 2026 ~2:41 PM CST: BUILD THE GAME FIRST.
// No phone-grade gating, no shrinking world/graphics/mechanics for phone.
// All the missing stuff built INTO the foundation city, additive only:
// Phase 0 unfreeze/feel (spawn crash fix, ONE shooting authority + ammo,
//   per-frame body, camera ~6 + aim shoulder, accel/turn smoothing in
//   index tick, joystick curve, animation states, pick loading, dispose).
// Phase 1 guns in hands: 23 made guns (11 hero + 4 approved rifles +
//   4 SMG + 4 heavy; wave-2 pistols rejected stay out) as real GLBs in
//   assets/guns + assets/rifles, attached to right-hand bones of player
//   and fighters — no black box, no camera-float. Blueprint gunfx
//   transplanted: crossed muzzle-flash planes + core + light, pooled
//   smoke, brass, sparks, impact, visual explosion, single tracer system.
// Phase 2 rigs as population: cloned CC0 rigs USED — KayKit elites with
//   aim/shoot/reload/death clips, gobkit minions, low-poly civilians
//   visible in Market Row (split streaming cap), void crews animated,
//   real loader behind rig-roster tap (spawnRig).
// Phase 3 creator assembler: Soul Studio recipe -> 7 donor slot GLBs
//   (assets/creator/pieces, 55 files) assembled into a playable body
//   swap. Pieces are static (no skeleton) — procedural bob/sway/lean,
//   labeled honestly, gun held at right-hand position.
// CPL world/sky/layout/market untouched, glow bloom .22/exposure .62,
// screen clean MOVE+FIRE+crosshair+phone, debug/constants in phone.
// Spawn outside city + walk-in streaming stays (Pope ordered it).
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { splitClipTracks, findSpineBone, createRecoilSpring, applyWeaponPoseAndIK } from './core/combat-feel.js';
import { pickCharacterCraft, pickFactionGun, applyGunFinish, applyCharacterTone } from './core/world-craft.js';
import { applyFighterImpulse, stepFighterPhysics, stepDropPhysics, createPlayerPhysics } from './core/physics-weight.js';
import { createStreetPropsManager } from './core/street-props.js';
import { buildRealGunMesh } from './core/real-guns-mesh.js';

const NAMES=['Mendie','Honey Blossom','Blackbunny','Drippy','Spike Pink Poison','Jester','Listen','Tag'];
let savedK={};
try{ savedK=JSON.parse(localStorage.getItem('pope-constants')||'{}')||{}; }catch(e){ savedK={}; }
const K=Object.assign({bloom:.22,exposure:.62,damage:34,enemyDmg:6,aggression:1,autoAim:14,fireMs:170,enemyHp:100,volume:.8,speed:1,streamR:95,activeCap:18},savedK);
const saveK=()=>{ try{localStorage.setItem('pope-constants',JSON.stringify(K));}catch(e){} };
window.__popeSpeed=K.speed;

// ---- 23 made guns: real GLBs, barrel +X in file, Muzzle node in file ----
const GUNS=[
 {id:'glock',name:'Glock',file:'guns/glock.glb',dmg:34,rate:170,pellets:1,snd:'glock_shot',cls:'pistol',mag:17,price:0,spread:.012,kick:.5,auto:false,reloadMs:900},
 {id:'beretta',name:'Beretta',file:'guns/beretta.glb',dmg:30,rate:150,pellets:1,snd:'glock_shot',cls:'pistol',mag:15,price:250,spread:.011,kick:.45,auto:false,reloadMs:900},
 {id:'revolver',name:'Revolver',file:'guns/revolver.glb',dmg:58,rate:340,pellets:1,snd:'gold1911_shot',cls:'pistol',mag:6,price:600,spread:.007,kick:1.1,auto:false,reloadMs:1500},
 {id:'gold-1911',name:'Gold 1911',file:'guns/gold-1911.glb',dmg:55,rate:280,pellets:1,snd:'gold1911_shot',cls:'pistol',mag:7,price:900,spread:.008,kick:1.0,auto:false,reloadMs:1000},
 {id:'tec9',name:'Tec-9',file:'guns/tec9.glb',dmg:16,rate:80,pellets:1,snd:'glock_shot',cls:'smg',mag:32,price:700,spread:.032,kick:.35,auto:true,reloadMs:1100},
 {id:'vector',name:'Vector',file:'guns/vector.glb',dmg:18,rate:72,pellets:1,snd:'vector_suppressed_shot',cls:'smg',mag:33,price:1100,spread:.024,kick:.28,auto:true,reloadMs:1100},
 {id:'mp5',name:'MP5',file:'guns/mp5.glb',dmg:20,rate:90,pellets:1,snd:'glock_shot',cls:'smg',mag:30,price:1000,spread:.02,kick:.32,auto:true,reloadMs:1200},
 {id:'shotgun',name:'Shotgun',file:'guns/shotgun.glb',dmg:11,rate:850,pellets:7,snd:'shotgun_shot',cls:'shotgun',mag:6,price:800,spread:.06,kick:1.8,auto:false,reloadMs:1900},
 {id:'scar',name:'SCAR',file:'guns/scar.glb',dmg:38,rate:130,pellets:1,snd:'scar_shot',cls:'rifle',mag:20,price:1800,spread:.009,kick:.8,auto:true,reloadMs:1400},
 {id:'fal',name:'FAL',file:'guns/fal.glb',dmg:44,rate:160,pellets:1,snd:'fal_shot',cls:'rifle',mag:20,price:1600,spread:.008,kick:1.0,auto:true,reloadMs:1400},
 {id:'lmg',name:'LMG',file:'guns/lmg.glb',dmg:22,rate:85,pellets:1,snd:'lmg_shot',cls:'lmg',mag:100,price:2400,spread:.034,kick:.55,auto:true,reloadMs:2800},
 {id:'ak47',name:'AK-47',file:'rifles/ak47.glb',dmg:37,rate:110,pellets:1,snd:'ar_shot',cls:'rifle',mag:30,price:1400,spread:.013,kick:.85,auto:true,reloadMs:1400},
 {id:'m4',name:'M4',file:'rifles/m4.glb',dmg:32,rate:95,pellets:1,snd:'ar_shot',cls:'rifle',mag:30,price:1500,spread:.01,kick:.65,auto:true,reloadMs:1300},
 {id:'hk416',name:'HK416',file:'rifles/hk416.glb',dmg:34,rate:95,pellets:1,snd:'scar_shot',cls:'rifle',mag:30,price:1700,spread:.009,kick:.62,auto:true,reloadMs:1300},
 {id:'svd',name:'Dragunov SVD',file:'rifles/svd.glb',dmg:85,rate:700,pellets:1,snd:'fal_shot',cls:'sniper',mag:10,price:2600,spread:.0025,kick:1.7,auto:false,reloadMs:1800},
 {id:'uzi',name:'Uzi',file:'guns/uzi.glb',dmg:17,rate:70,pellets:1,snd:'glock_shot',cls:'smg',mag:32,price:650,spread:.036,kick:.34,auto:true,reloadMs:1100},
 {id:'p90',name:'P90',file:'guns/p90.glb',dmg:19,rate:80,pellets:1,snd:'vector_suppressed_shot',cls:'smg',mag:50,price:1200,spread:.026,kick:.3,auto:true,reloadMs:1500},
 {id:'mp7',name:'MP7',file:'guns/mp7.glb',dmg:18,rate:75,pellets:1,snd:'vector_suppressed_shot',cls:'smg',mag:40,price:1050,spread:.025,kick:.3,auto:true,reloadMs:1150},
 {id:'thompson',name:'Thompson',file:'guns/thompson.glb',dmg:24,rate:100,pellets:1,snd:'ar_shot',cls:'smg',mag:30,price:1300,spread:.028,kick:.5,auto:true,reloadMs:1400},
 {id:'barrett-50',name:'Barrett .50',file:'guns/barrett-50.glb',dmg:130,rate:1150,pellets:1,snd:'explosion',cls:'sniper',mag:5,price:4500,spread:.0015,kick:2.6,auto:false,reloadMs:2200},
 {id:'aa12',name:'AA-12',file:'guns/aa12.glb',dmg:13,rate:340,pellets:6,snd:'shotgun_shot',cls:'shotgun',mag:20,price:2200,spread:.055,kick:1.3,auto:true,reloadMs:2100},
 {id:'rpg7',name:'RPG-7',file:'guns/rpg7.glb',dmg:160,rate:1450,pellets:1,snd:'explosion',cls:'rpg',mag:1,price:5000,spread:.006,kick:2.2,auto:false,reloadMs:2600,boom:6.5},
 {id:'minigun',name:'Minigun',file:'guns/minigun.glb',dmg:14,rate:45,pellets:1,snd:'lmg_shot',cls:'lmg',mag:200,price:6000,spread:.045,kick:.3,auto:true,reloadMs:3400},
];
// ---- cloned CC0 rigs USED as population (curated shipped set) ----
const RIGS_ELITE=['barbarian','knight','rogue','skeleton_minion','skeleton_warrior'];
const RIGS_HERO=['heroes/mage','heroes/archer-rogue-hooded','heroes/skeleton-mage','heroes/skeleton-archer'];
const RIGS_MINION=['minion-a01','minion-a02','minion-b01','minion-b02','minion-c01','minion-c02','minion-d01','minion-d02'];
const RIGS_CIV=['crowd_spectator_man_blue_tshirt','crowd_spectator_woman_pink_tshirt','crowd_spectator_man_red_shirt_cap','crowd_spectator_woman_purple_jacket','crowd_spectator_old_man_straw_hat','crowd_spectator_old_woman_headscarf','crowd_worker_man_light_blue_shirt','crowd_marshal_man_orange_vest','crowd_mechanic_woman_orange_overalls','crowd_spectator_man_navy_suit_tie','crowd_spectator_woman_green_polo','crowd_spectator_man_white_tshirt_beard','farmer_bento','mentor_zelia','radio_host_lu','team_boss_rosa'];
// Hand-bone priority (verified in GLB node lists Dec 31): main eight =
// hand.R (Mendie/Honey/Drippy/Spike/Tag files), HandR (Blackbunny),
// hand_R (Jester/Listen); KayKit elites/heroes = handslot.r (socket child
// of hand.r); gobkit minions = RightArm (whole arm, no hand bone);
// low-poly civs = Mao_D (Portuguese right hand). Priority order matters:
// handslot.r must win over hand.r, hand.R over decoy hand_-1/hand_1 nodes.
const HAND_NAMES=['handslot.r','hand.R','HandR','hand_R','hand.r','R_Hand','hand_r','Mao_D','RightArm'];
const HAND_NAMES_L=['handslot.l','hand.L','HandL','hand_L','hand.l','L_Hand','hand_l','Mao_E','LeftArm'];
const ARM_R=['upper_arm.R','UpperArmR','upper_arm_R','upperarm.r','RightArm'];
const FORE_R=['forearm.R','ForearmR','forearm_R','lowerarm.r'];
const ARM_L=['upper_arm.L','UpperArmL','upper_arm_L','upperarm.l','LeftArm'];
const FORE_L=['forearm.L','ForearmL','forearm_L','lowerarm.l'];
const CLIPMAP={ // state -> clip name candidates across packs
 idle:['Idle','parado','2H_Ranged_Aiming','movement'],
 walk:['Walking_A','Walking_B','andar','Walk','movement'],
 run:['Running_A','Running_B','correr','Walk','movement'],
 aim:['2H_Ranged_Aiming','1H_Ranged_Aiming','Idle','parado'],
 shoot:['2H_Ranged_Shooting','2H_Ranged_Shoot','1H_Ranged_Shooting','1H_Ranged_Shoot'],
 reload:['2H_Ranged_Reload','1H_Ranged_Reload'],
 death:['Death_A','Death_B'],
 hit:['Hit_A','Hit_B'],
 jump:['Jump_Idle','Jump_Full_Short','pular','Idle'],
 wave:['Wave','acenar','Cheer'],
};
const DONOR_DIR={'Mendie':'mendie','Honey Blossom':'honey-blossom','Blackbunny':'blackbunny','Drippy':'drippy','Spike Pink Poison':'spike-pink-poison','Jester':'jester','Listen':'listen','Tag':'tag'};

// NPC-LINES-BEGIN — combinatorial bark lines: opener x core x closer per
// situation. {F}=speaker faction, {D}=district, {C}=fight cause. Unique
// count is computed exactly at load (NPC_LINES.total) and exposed on the
// API; per-NPC no-repeat + cooldown enforced in bark() below.
function buildNpcLines(){
  const SIT={
  idle:{o:['Yo, ','Listen, ','Real talk, ','Man, ','Hey, '],
    c:['{F} runs {D}, everybody knows it','we just holding {D} down today','money slow but the block still ours','keep your eyes open around {D}','nobody eats in {D} without checking in','word travels fast when {F} is outside'],
    t:['.',' — remember that.','. No lie.','. That is law.']},
  market:{o:['Fresh prices, ','Step up, ','Look here, ','Come see, ','Good deal, '],
    c:['best goods on Market Row, no contest','{F} tax is paid, so shop in peace','plushies, cash, supplies — we got it all','buy something before the crews start tripping','Market Row money spends everywhere','haggle with me, not with {F}'],
    t:['!',' — today only.','! Tell your people.','! Cash talks.']},
  safe:{o:['Breathe easy, ','You good here, ','Pink Cloud rules, ','Relax, ','Safe ground, '],
    c:['nobody shoots inside the Pink block','guns down, money up, that is the law here','{F} respects the safe zone, always','step outside and it is a different story','eat, trade, heal — then handle business','the Pink block is the only peace in this city'],
    t:['.',' — enjoy it.','. For now.','. Spread the word.']},
  combat:{o:['Get down! ','Contact! ','There they go! ','Light em up! ','Move, move! '],
    c:['{F} is fighting over {C} in {D}','this is about {C}, and {F} does not lose','cover me, {D} is ours to take','they crossed {F}, now they pay for {C}','watch the corners, {D} is hot','nobody takes {D} from {F}'],
    t:['!','! Stay sharp!','! No mercy!','! Hold the line!']},
  hurt:{o:['Ahh! ','I am hit! ','Medic! ','Damn it! ','Cover me! '],
    c:['{F} needs backup in {D} right now','that shot came out of nowhere','I am still standing, keep pushing','tell {F} I did not fold','blood on my vest, but I am not done','whoever shot me just bought a war over {C}'],
    t:['!','! Hurry!','! I can still fight!','! Do not leave me!']},
  kill:{o:['Down! ','Got one! ','That is ours! ','Clean! ','Sleep tight! '],
    c:['{F} collects, that is the {C} settled','{D} just learned who runs it','one less mouth eating off {F} turf','tell their crew {F} sent the message','money and respect, both collected','that is what crossing {F} costs'],
    t:['!','! Next!','! Who else wants it?','! Count it!']},
  flee:{o:['Run! ','Fall back! ','Too hot! ','Not today! ','Scatter! '],
    c:['{F} will be back for {D}, count on it','live to collect another day','this {C} fight is not worth dying for','get to the Pink block, nobody shoots there','they got numbers, we need a new plan','retreat now, revenge later'],
    t:['!','! Move it!','! Go, go, go!','! Do not look back!']},
  recruit:{o:['Ride with us, ','You look solid, ','{F} could use you, ','Join up, ','Hear me out, '],
    c:['{F} pays in cash, plushies and respect','we hold {D} together or fall alone','your gun plus {F} colors equals money','press E and ride with {F} for a while','loyalty to {F} is the best armor in {D}','we watch your back, you watch ours'],
    t:['.',' — what do you say?','. Think fast.','. Doors do not stay open.']},
  };
  const bySit={}; const all=new Set();
  for(const sit of Object.keys(SIT)){
    const {o,c,t}=SIT[sit]; const lines=[];
    for(const a of o) for(const b of c) for(const d of t){
      const line=a+b+d; lines.push(line); all.add(line);
    }
    bySit[sit]=lines;
  }
  return {bySit,total:all.size,perSit:Object.fromEntries(
    Object.entries(bySit).map(([k,v])=>[k,new Set(v).size]))};
}
const NPC_LINES=buildNpcLines();
const CAUSES=['turf','money','robbery','revenge'];
// NPC-LINES-END

export function installPlayableGame(ctx){
  const {THREE,scene,camera,renderer,player}=ctx;
  if(window.__playable) return window.__playable;
  const root=new THREE.Group(); scene.add(root);
  const SPAWN=[0,.9,165];
  const logErr=(scope,e)=>{ if(window.__cplLogError) window.__cplLogError('playable:'+scope,e); else console.warn('[playable:'+scope+']',e); };
  const wallet=window.__cplWallet||null;
  let savedProg={};
  try{ savedProg=JSON.parse(localStorage.getItem('cpl-progress-v1')||'{}')||{}; }catch(e){ logErr('progress.load',e); }
  const saveProg=()=>{ try{ localStorage.setItem('cpl-progress-v1',JSON.stringify({kills:state.kills,gun:state.gun,owned:state.owned,ammo:state.ammo,supply,updatedAt:Date.now()})); }catch(e){ logErr('progress.save',e); } };
  const state={picked:-1,kills:savedProg.kills||0,health:100,money:wallet?wallet.get():222,started:false,fighters:[],ships:[],cars:[],raids:0,spawn:SPAWN,built:0,
    gun:(GUNS.some(g=>g.id===savedProg.gun)?savedProg.gun:'glock'),gunsLoaded:[],rigsLoaded:[],customBody:null,shots:0,
    owned:[],ammo:(savedProg.ammo&&typeof savedProg.ammo==='object')?savedProg.ammo:{},heat:0,reloadingUntil:0};
  state.owned=[...new Set(['glock',state.gun,...(Array.isArray(savedProg.owned)?savedProg.owned:[])])]
    .filter(id=>GUNS.some(g=>g.id===id));
  function ammoOf(g){ if(!state.ammo[g.id]) state.ammo[g.id]={mag:g.mag,reserve:g.mag*3};
    return state.ammo[g.id]; }
  if(wallet) wallet.bindProperty(state,'money','playable');
  player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]);
  const assetBase=new URL('../assets/',import.meta.url).href;

  // ---------- sound ----------
  const sndBase=new URL('../sounds/',import.meta.url).href;
  const pool={};
  function sfx(name,vol=1,rate=1){
    try{ const a=(pool[name]=pool[name]||new Audio(sndBase+name+'.mp3'));
      const c=a.cloneNode(); c.volume=Math.min(1,K.volume*vol); c.playbackRate=rate;
      c.play().catch(()=>{}); }catch(e){}
  }
  let ambient=null;
  function unlockAudio(){ sfx('cash_register',.5); ensureAudio(); loadSamples();
    if(!ambient){ ambient=new Audio(sndBase+'papa_plt.mp3'); ambient.loop=true; ambient.volume=K.volume*.18; ambient.play().catch(()=>{}); } }

  // ---------- DOM ----------
  const html=document.documentElement;
  const banner=document.createElement('div');
  banner.style.cssText='position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:10020;color:#ffd700;font:900 34px system-ui;text-shadow:0 2px 14px #000,0 0 26px #ff2e88;pointer-events:none;opacity:0;transition:opacity .18s;text-align:center';
  html.appendChild(banner);
  let bannerT=null;
  function showBanner(txt,color='#ffd700'){ banner.textContent=txt; banner.style.color=color; banner.style.opacity=1;
    clearTimeout(bannerT); bannerT=setTimeout(()=>banner.style.opacity=0,1500); }
  const toast=document.createElement('div');
  toast.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:10020;background:rgba(10,4,24,.88);border:2px solid #ff77cc;border-radius:14px;padding:10px 16px;color:#fff;font:800 16px system-ui;pointer-events:none;opacity:0;transition:opacity .25s;max-width:92vw;text-align:center';
  html.appendChild(toast);
  let toastT=null;
  function showToast(txt,ms=4200){ toast.textContent=txt; toast.style.opacity=1;
    clearTimeout(toastT); toastT=setTimeout(()=>toast.style.opacity=0,ms); }
  const hurt=document.createElement('div');
  hurt.style.cssText='position:fixed;inset:0;z-index:10010;pointer-events:none;background:radial-gradient(transparent 55%,rgba(255,0,60,.55));opacity:0;transition:opacity .3s';
  html.appendChild(hurt);
  const hitmark=document.createElement('div');
  hitmark.textContent='✕';
  hitmark.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10020;color:#fff;font:900 30px system-ui;text-shadow:0 0 10px #f00;pointer-events:none;opacity:0';
  html.appendChild(hitmark);
  // crosshair: 4 ticks + dot; gap blooms while firing, recovers after.
  // Desktop: follows the mouse. Touch: center screen (FIRE aiming).
  const cross=document.createElement('div');
  cross.style.cssText='position:fixed;left:50%;top:50%;width:0;height:0;z-index:10020;pointer-events:none;filter:drop-shadow(0 0 3px #000)';
  cross.innerHTML=['top','bottom','left','right'].map(d=>
    '<span data-tick="'+d+'" style="position:absolute;background:#fff;border-radius:2px"></span>').join('')+
    '<span style="position:absolute;left:-2px;top:-2px;width:4px;height:4px;border-radius:50%;background:#ff2e88"></span>';
  html.appendChild(cross);
  const crossTicks={};
  cross.querySelectorAll('[data-tick]').forEach(el=>crossTicks[el.dataset.tick]=el);
  let crossGap=-1;
  function setCrosshair(x,y,gap,hot){
    cross.style.left=x+'px'; cross.style.top=y+'px';
    if(Math.abs(gap-crossGap)<.5&&cross.dataset.hot===String(!!hot)) return;
    crossGap=gap; cross.dataset.hot=String(!!hot);
    const col=hot?'#ff3344':'#ffffff', L=11,T=3;
    const put=(el,left,top,w,h)=>{ el.style.left=left+'px'; el.style.top=top+'px';
      el.style.width=w+'px'; el.style.height=h+'px'; el.style.background=col; };
    put(crossTicks.top,-T/2,-gap-L,T,L); put(crossTicks.bottom,-T/2,gap,T,L);
    put(crossTicks.left,-gap-L,-T/2,L,T); put(crossTicks.right,gap,-T/2,L,T);
  }
  setCrosshair(innerWidth/2,innerHeight/2,7,false);
  // damage numbers: pooled floating divs projected from the hit point
  const dmgPool=[];
  for(let i=0;i<24;i++){
    const d=document.createElement('div');
    d.style.cssText='position:fixed;z-index:10021;pointer-events:none;color:#ffd700;font:900 20px system-ui;text-shadow:0 2px 6px #000;opacity:0;transform:translate(-50%,-50%)';
    html.appendChild(d); dmgPool.push(d);
  }
  let dmgIdx=0;
  function damageNumber(worldPos,amount,crit,kill){
    const v=worldPos.clone().project(camera);
    if(v.z>1) return;
    const d=dmgPool[dmgIdx++%dmgPool.length];
    d.textContent=(crit?'💥':'')+Math.round(amount)+(kill?' ☠':'');
    d.style.color=kill?'#ff3344':crit?'#ff8c1a':'#ffd700';
    d.style.fontSize=kill?'28px':crit?'24px':'19px';
    d.style.left=((v.x*.5+.5)*innerWidth+(Math.random()-.5)*36)+'px';
    d.style.top=((-v.y*.5+.5)*innerHeight-14)+'px';
    d.style.transition='none'; d.style.opacity=1;
    d.style.transform='translate(-50%,-50%) scale(1.25)';
    requestAnimationFrame(()=>{ d.style.transition='all .75s ease-out';
      d.style.opacity=0; d.style.transform='translate(-50%,-190%) scale(1)'; });
  }
  // NPC bark bubble (speaker + line), one at a time, above the FIRE button
  const barkUI=document.createElement('div');
  barkUI.style.cssText='position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:10020;background:rgba(8,2,20,.88);border:2px solid #2ee6c8;border-radius:14px;padding:8px 14px;color:#fff;font:800 15px system-ui;pointer-events:none;opacity:0;transition:opacity .2s;max-width:88vw;text-align:center';
  html.appendChild(barkUI);
  let barkUIT=null;
  function showBark(speaker,css,line){
    barkUI.innerHTML='<span style="color:'+(css||'#2ee6c8')+'">'+speaker+':</span> '+line;
    barkUI.style.opacity=1;
    clearTimeout(barkUIT); barkUIT=setTimeout(()=>barkUI.style.opacity=0,2600);
  }
  const safeBadge=document.createElement('div');
  safeBadge.textContent='🏠 SAFE — Pink Cloud (no shooting here)';
  safeBadge.style.cssText='position:fixed;left:50%;top:118px;transform:translateX(-50%);z-index:10020;background:rgba(0,60,44,.9);border:2px solid #00ffcc;border-radius:999px;padding:6px 14px;color:#d8fff4;font:900 14px system-ui;pointer-events:none;opacity:0;transition:opacity .25s';
  html.appendChild(safeBadge);

  // ---------- character pick with loading state ----------
  const pickUI=document.createElement('div');
  pickUI.style.cssText='position:fixed;inset:0;z-index:10030;background:linear-gradient(180deg,rgba(8,2,20,.72),rgba(30,2,34,.86));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;box-sizing:border-box';
  pickUI.innerHTML='<div style="color:#fff;font:900 30px system-ui;text-align:center;text-shadow:0 0 22px #ff2e88">👑 PICK YOUR CHARACTER</div>'+
    '<div style="color:#ffd7ea;font:700 16px system-ui;text-align:center">You start OUTSIDE the city. Walk north into it — it loads as you approach. Only the Pink Cloud block is safe. Your made guns are in your hands — swap them in your cell phone 📱</div>'+
    '<div id="pg-pick-grid" style="display:grid;grid-template-columns:repeat(2,minmax(140px,220px));gap:10px;width:100%;max-width:480px"></div>';
  html.appendChild(pickUI);
  const grid=pickUI.querySelector('#pg-pick-grid');
  const pickBtns=NAMES.map((n,i)=>{
    const b=document.createElement('button');
    b.textContent=n+' ⏳';
    b.style.cssText='padding:16px 8px;border-radius:16px;border:3px solid #ff77cc;background:rgba(60,8,44,.92);color:#fff;font:900 18px system-ui;cursor:pointer;opacity:.55';
    b.onclick=()=>pick(i);
    grid.appendChild(b); return b;
  });
  const pickPoll=setInterval(()=>{
    let ready=0;
    pickBtns.forEach((b,i)=>{ const w=walkerByIdx(i);
      b.textContent=NAMES[i]+(w?'':' ⏳ loading…'); b.style.opacity=w?1:.55; if(w)ready++; });
    if(ready>=8) clearInterval(pickPoll);
  },400);

  function walkerByIdx(i){ return (window.__walkers||[]).find(w=>w.idx===i); }
  let playerGun=null, playerHand=null, lastShotAt=0, facing=0, lastPos=player.position.clone();
  let playerAnim={state:'',actions:{},mixer:null,walkerIdx:-1};
  function pick(i,keepPos){
    const first=!state.started;
    state.picked=i; state.started=true; state.customBody=null;
    pickUI.style.display='none';
    unlockAudio();
    player.visible=false;
    if(first&&!keepPos) player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]);
    showToast('👑 You are '+NAMES[i]+' — outside the city, looking north at it. Walk in: Market Row, then Pink Cloud (only safe block). Factions hold turf all over the city. Desktop: click ground to walk, click enemy to attack, R reload, E talk/recruit, 1-9 guns.');
    sfx('character_bark',.8);
    attachPlayerGun(); updateFireLabel();
  }

  // ---------- asset templates: made guns + cloned rigs, real loader ------
  const gunTemplates={}, rigTemplates={};
  let gltfLoader=null;
  async function getLoader(){
    if(gltfLoader) return gltfLoader;
    const m=await import('three/addons/loaders/GLTFLoader.js');
    gltfLoader=new m.GLTFLoader(); return gltfLoader;
  }
  function loadGLB(url){ return getLoader().then(l=>new Promise((res,rej)=>l.load(url,res,undefined,rej))); }
  // staggered background load: default gun first, then all 23 guns, then rigs.
  // Build-the-game: everything loads, nothing is phone-only/lazy-forever.
  const loadQueue=[];
  GUNS.forEach(g=>loadQueue.push({kind:'gun',id:g.id,url:assetBase+g.file}));
  RIGS_CIV.forEach(id=>loadQueue.push({kind:'rig',id,url:assetBase+'rigs/'+id+'.glb'}));
  RIGS_ELITE.concat(RIGS_MINION).forEach(id=>loadQueue.push({kind:'rig',id,url:assetBase+'rigs/'+id+'.glb'}));
  RIGS_HERO.forEach(id=>loadQueue.push({kind:'rig',id,url:assetBase+id+'.glb'}));
  let loadingNow=0;
  function pumpLoads(){
    while(loadingNow<3&&loadQueue.length){
      const job=loadQueue.shift(); loadingNow++;
      loadGLB(job.url).then(gltf=>{
        if(job.kind==='gun'){ gunTemplates[job.id]=gltf.scene; state.gunsLoaded.push(job.id);
          if(job.id===state.gun) attachPlayerGun();
          state.fighters.forEach(f=>{ if(f.group&&f.gunId===job.id&&!f.gunReal) attachFighterGun(f); });
        } else { rigTemplates[job.id]={scene:gltf.scene,animations:gltf.animations||[]};
          state.rigsLoaded.push(job.id);
          state.fighters.forEach(f=>{ if(f.rigId===job.id&&f.active&&f.group&&!f.rigReal){ dropBody(f); f.active=true; queueBuild(f); } });
        }
      }).catch(e=>console.warn('asset load',job.id,e&&e.message))
        .finally(()=>{ loadingNow--; pumpLoads(); });
    }
  }
  pumpLoads();

  function findBone(obj,names){
    for(const name of names){ let found=null;
      obj.traverse(o=>{ if(!found&&o.name===name) found=o; });
      if(found) return found; }
    return null;
  }
  function findHand(obj){ return findBone(obj,HAND_NAMES); }
  function disposeObj(obj){
    obj.traverse(o=>{
      if(o.geometry) o.geometry.dispose();
      if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{
        if(m.map)m.map.dispose(); m.dispose(); }); }
    });
  }
  // detailed procedural gun (multi-part, NOT a black box) used only until
  // the real made-gun GLB template lands, then swapped for the real thing.
  function proceduralGun(color){
    const g=new THREE.Group();
    const steel=new THREE.MeshStandardMaterial({color:0x1c1e24,roughness:.35,metalness:.85});
    const accent=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35,roughness:.5});
    const add=(geo,mat,x,y,z,rx=0)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.rotation.x=rx; g.add(m); return m; };
    add(new THREE.BoxGeometry(.055,.07,.42),steel,0,.03,.14);            // receiver/slide
    add(new THREE.CylinderGeometry(.016,.016,.3,10),steel,0,.045,.48,Math.PI/2); // barrel
    add(new THREE.BoxGeometry(.05,.16,.07),steel,0,-.09,.02,.3);          // grip
    add(new THREE.BoxGeometry(.045,.2,.06),steel,0,-.13,.2,.15);          // magazine
    add(new THREE.BoxGeometry(.06,.09,.16),accent,0,.01,.3);              // handguard accent
    add(new THREE.BoxGeometry(.02,.05,.02),steel,0,.1,.55);               // front sight
    const mz=new THREE.Object3D(); mz.name='Muzzle'; mz.position.set(0,.045,.64); g.add(mz);
    g.userData.procedural=true;
    return g;
  }
  // attach a made gun to a hand bone: barrel +X in file -> body forward +Z
  function attachGunToHand(hand,gunId,factionColor,gunFinish){
    if(!hand) return null;
    const old=hand.children.find(c=>c.userData&&c.userData.heldGun);
    if(old){ hand.remove(old); disposeObj(old); }
    const wrap=new THREE.Group(); wrap.userData.heldGun=true;
    hand.updateWorldMatrix(true,false);
    const ws=new THREE.Vector3(); hand.getWorldScale(ws);
    const inv=1/Math.max(.0001,(Math.abs(ws.x)+Math.abs(ws.y)+Math.abs(ws.z))/3);
    wrap.scale.setScalar(inv);
    let gunObj,real=false,socketName=null;
    if(gunTemplates[gunId]){ gunObj=gunTemplates[gunId].clone(true); real=true;
      gunObj.rotation.y=-Math.PI/2; // +X barrel (Muzzle at +X in file) -> +Z forward
      gunObj.position.set(0,-.02,-.02);
      if(gunFinish) applyGunFinish(THREE,gunObj,gunFinish);
    } else {
      // Real multi-part proportioned firearm (PCC / TEC ext / suppressed Glock / ext+light / tan mag)
      gunObj=buildRealGunMesh(THREE,gunId,factionColor||0x22252a);
      real=true;
    }
    wrap.add(gunObj);
    hand.add(wrap);
    if(real){ // seat the file's own GripSocket/GripPoint exactly in the palm
      let sock=null;
      gunObj.traverse(o=>{ if(!sock&&(o.name==='GripSocket'||o.name==='GripPoint')) sock=o; });
      if(sock){ socketName=sock.name;
        wrap.updateWorldMatrix(true,true);
        const sw=new THREE.Vector3(); sock.getWorldPosition(sw);
        const local=wrap.worldToLocal(sw.clone());
        gunObj.position.sub(local); // socket now at hand origin, barrel +Z
      }
    }
    wrap.userData.gunObj=gunObj; wrap.userData.real=real; wrap.userData.gunId=gunId;
    wrap.userData.handName=hand.name||'(mount)'; wrap.userData.socketName=socketName;
    wrap.userData.basePos=wrap.position.clone();
    return wrap;
  }
  function muzzleWorldOf(wrap,fallback){
    if(wrap){
      let mz=null;
      wrap.traverse(o=>{ if(!mz&&(o.name==='Muzzle'||/Muzzle$/.test(o.name))) mz=o; });
      if(mz){ const v=new THREE.Vector3(); mz.getWorldPosition(v); return v; }
      const v=new THREE.Vector3(); wrap.getWorldPosition(v); v.y+=.05; return v;
    }
    return fallback;
  }
  function attachPlayerGun(){
    if(state.picked<0&&!state.customBody) return;
    if(state.customBody){ // static-piece body: gun at right-hand position
      if(playerGun&&playerGun.parent) playerGun.parent.remove(playerGun);
      playerGun=attachGunToHand(state.customBody.handAnchor,state.gun,0xff2e88);
      return;
    }
    const w=walkerByIdx(state.picked);
    if(!w) return; // pick loading state covers this; attach on walker arrival poll
    const hand=findHand(w.m);
    if(!hand) return;
    playerHand=hand;
    playerGun=attachGunToHand(hand,state.gun,0xff2e88);
  }
  setInterval(()=>{ if(state.started&&state.picked>=0&&!state.customBody&&(!playerGun||!playerGun.userData.real)) attachPlayerGun(); },900);
  function findGun(idOrName){
    return GUNS.find(x=>x.id===idOrName||
      x.name.toLowerCase()===String(idOrName||'').toLowerCase())||null;
  }
  function updateFireLabel(){
    const btn=document.getElementById('fireBtn'); if(!btn) return;
    const g=currentGun(), a=ammoOf(g);
    btn.textContent=performance.now()<state.reloadingUntil?'🔄 RELOADING'
      :(a.mag<=0&&a.reserve<=0?'🔥 DRY — buy ammo 📱':'🔥 FIRE '+a.mag+'/'+a.reserve);
  }
  function equipGun(idOrName,opts={}){
    const g=findGun(idOrName);
    if(!g) return {ok:false,reason:'unknown-gun',id:idOrName};
    // sync ownership from the phone gun store if it sold this gun there
    try{ const st=window.__gunStore&&window.__gunStore.store;
      if(st&&st.owned&&st.owned(g.id)&&!state.owned.includes(g.id)) state.owned.push(g.id);
    }catch(e){ logErr('equipGun.storeSync',e); }
    if(!state.owned.includes(g.id)&&!opts.force){
      showToast('🔫 '+g.name+' is $'+g.price+' — buy it first (phone Gun Store / Debug)',2600);
      return {ok:false,reason:'not-owned',gun:g.id,price:g.price,money:state.money};
    }
    if(!state.owned.includes(g.id)) state.owned.push(g.id);
    state.gun=g.id; state.reloadingUntil=0;
    saveProg(); attachPlayerGun(); updateFireLabel();
    showToast('🔫 In hand: '+g.name+' · '+ammoOf(g).mag+'/'+ammoOf(g).reserve+
      (gunTemplates[g.id]?'':' (loading real GLB…)'),2200);
    try{ dispatchEvent(new CustomEvent('cpl:gun-equipped',{detail:getState()})); }catch(e){}
    return {ok:true,gun:g.id,name:g.name,...ammoOf(g)};
  }
  function buyGun(idOrName){
    const g=findGun(idOrName);
    if(!g) return {ok:false,reason:'unknown-gun',id:idOrName};
    if(state.owned.includes(g.id)){ const r=equipGun(g.id);
      return {...r,alreadyOwned:true}; }
    let paid=false;
    if(wallet) paid=wallet.spend(g.price,'playable.buyGun.'+g.id);
    else if(state.money>=g.price){ state.money-=g.price; paid=true; }
    if(!paid){ showToast('💸 '+g.name+' is $'+g.price+' — you have $'+state.money+
        '. Earn it: kills, loot, Market Row.',3200); sfx('empty_click',.8);
      return {ok:false,reason:'cash',gun:g.id,price:g.price,money:state.money}; }
    state.owned.push(g.id);
    const a=ammoOf(g); a.mag=g.mag; a.reserve+=g.mag*2; // bought loaded + 2 mags
    saveProg(); sfx('cash_register',1);
    showToast('🛒 BOUGHT '+g.name+' for $'+g.price+' — in your hand, loaded.',3000);
    const r=equipGun(g.id);
    try{ dispatchEvent(new CustomEvent('cpl:gun-bought',{detail:getState()})); }catch(e){}
    return {...r,bought:true,price:g.price,money:state.money};
  }
  function addAmmo(n,gunId){
    const g=gunId?findGun(gunId):currentGun(); if(!g) return null;
    const a=ammoOf(g); a.reserve=Math.max(0,a.reserve+Math.round(+n||0));
    saveProg(); updateFireLabel();
    try{ dispatchEvent(new CustomEvent('cpl:ammo-added',{detail:getState()})); }catch(e){}
    return {ok:true,gun:g.id,mag:a.mag,reserve:a.reserve};
  }
  function startReload(){
    const g=currentGun(), a=ammoOf(g);
    if(performance.now()<state.reloadingUntil) return false;
    if(a.mag>=g.mag||a.reserve<=0) return false;
    state.reloadingUntil=performance.now()+g.reloadMs;
    if(playerAnim&&playerAnim.actions) setAnim(playerAnim,'reload',{once:true,force:true,layer:'upper'});
    mechSound('reload',.95); updateFireLabel();
    return true;
  }
  function finishReloadIfDue(now){
    if(!state.reloadingUntil||now<state.reloadingUntil) return;
    state.reloadingUntil=0;
    const g=currentGun(), a=ammoOf(g);
    const take=Math.min(g.mag-a.mag,a.reserve);
    a.mag+=take; a.reserve-=take; saveProg(); updateFireLabel();
    showToast('🔄 '+g.name+' reloaded · '+a.mag+'/'+a.reserve,1100);
  }
  function getState(){
    const g=currentGun(), a=ammoOf(g);
    return {money:state.money,health:Math.round(state.health),kills:state.kills,
      gun:g.id,gunName:g.name,mag:a.mag,reserve:a.reserve,owned:[...state.owned],
      heat:+state.heat.toFixed(2),inSafe:inSafePos(player.position.x,player.position.z),
      pos:{x:+player.position.x.toFixed(1),y:+player.position.y.toFixed(1),
        z:+player.position.z.toFixed(1)},
      reloading:performance.now()<state.reloadingUntil,shots:state.shots,
      picked:state.picked>=0?NAMES[state.picked]:(state.customBody?'custom soul':null)};
  }
  window.__equipGun=equipGun;
  window.__buyGun=buyGun;
  // phone / world-life event seams
  addEventListener('cpl:equip-gun',e=>equipGun(e.detail&&(e.detail.id||e.detail)));
  addEventListener('cpl:buy-gun',e=>buyGun(e.detail&&(e.detail.id||e.detail)));
  addEventListener('cpl:add-ammo',e=>{ const d=e.detail||{};
    addAmmo(typeof d==='number'?d:d.n,d.gun||d.id); });

  // ---------- blueprint gunfx transplanted: flash/smoke/brass/sparks -----
  const fx={flashes:[],smokes:[],brass:[],sparks:[],booms:[],tracers:[]};
  const flashLight=new THREE.PointLight(0xffa63e,0,14,1.8); root.add(flashLight);
  function makeFlash(){
    const g=new THREE.Group();
    for(let i=0;i<3;i++){
      const m=new THREE.Mesh(new THREE.PlaneGeometry(.55,.2),
        new THREE.MeshBasicMaterial({color:0xffc44d,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
      m.rotation.z=i*Math.PI/3; m.position.z=.12; g.add(m);
    }
    const core=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),
      new THREE.MeshBasicMaterial({color:0xfff3c4,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));
    core.position.z=.06; g.add(core);
    g.visible=false; root.add(g);
    return {g,until:0};
  }
  for(let i=0;i<6;i++) fx.flashes.push(makeFlash());
  let flashIdx=0;
  function muzzleFlash(pos,dir,cls){
    const f=fx.flashes[flashIdx++%fx.flashes.length];
    f.g.position.copy(pos);
    f.g.lookAt(pos.clone().add(dir));
    f.g.rotation.z=Math.random()*Math.PI;
    const big={shotgun:1.9,sniper:2.2,rpg:2.6,lmg:1.35,rifle:1.25,smg:.95,pistol:1}[cls]||1;
    const s=(.8+Math.random()*.7)*big; f.g.scale.set(s,s,s);
    f.g.visible=true; f.until=performance.now()+55;
    flashLight.position.copy(pos); flashLight.intensity=55*big;
    spawnSmoke(pos,dir); if(cls!=='rpg') ejectBrass(pos,dir);
  }
  let smokeTex=null;
  try{ const cv=document.createElement('canvas'); cv.width=cv.height=64;
    const c2=cv.getContext('2d'); const gr=c2.createRadialGradient(32,32,2,32,32,30);
    gr.addColorStop(0,'rgba(215,215,220,0.5)'); gr.addColorStop(1,'rgba(215,215,220,0)');
    c2.fillStyle=gr; c2.fillRect(0,0,64,64); smokeTex=new THREE.CanvasTexture(cv);
  }catch(e){}
  for(let i=0;i<24;i++){
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,opacity:0,depthWrite:false}));
    sp.visible=false; root.add(sp);
    fx.smokes.push({sp,vel:new THREE.Vector3(),life:0});
  }
  let smokeIdx=0;
  function spawnSmoke(pos,dir){
    const s=fx.smokes[smokeIdx++%fx.smokes.length];
    s.sp.position.copy(pos).addScaledVector(dir,.25);
    s.vel.copy(dir).multiplyScalar(.7); s.vel.y+=.55;
    s.life=1; s.sp.visible=true; s.sp.scale.setScalar(.22);
  }
  for(let i=0;i<24;i++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(.014,.014,.034),
      new THREE.MeshStandardMaterial({color:0xc9a227,metalness:.9,roughness:.3,transparent:true}));
    m.visible=false; root.add(m);
    fx.brass.push({m,vel:new THREE.Vector3(),spin:new THREE.Vector3(),life:0,floorY:0});
  }
  let brassIdx=0;
  function ejectBrass(pos,dir){
    const b=fx.brass[brassIdx++%fx.brass.length];
    const right=new THREE.Vector3(dir.z,0,-dir.x).normalize();
    b.m.position.copy(pos).addScaledVector(right,-.06);
    b.vel.copy(right).multiplyScalar(1.1+Math.random()*.7);
    b.vel.y=1.9+Math.random()*.8;
    b.spin.set((Math.random()-.5)*24,(Math.random()-.5)*24,(Math.random()-.5)*24);
    b.life=1.4; b.floorY=pos.y-1.25; b.m.visible=true; b.m.material.opacity=1;
  }
  function spawnSparks(pos,color,n=10,speed=3.4){
    for(let i=0;i<n;i++){
      const m=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.09),
        new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));
      m.position.copy(pos); root.add(m);
      const v=new THREE.Vector3((Math.random()-.5),Math.random()*.9,(Math.random()-.5)).normalize().multiplyScalar(speed*(0.5+Math.random()));
      fx.sparks.push({m,vel:v,life:.45});
    }
  }
  function explosionFX(pos,radius=4){
    const core=new THREE.Mesh(new THREE.SphereGeometry(.5,16,12),
      new THREE.MeshBasicMaterial({color:0xffcc66,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
    core.position.copy(pos); root.add(core);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.6,.09,8,36),
      new THREE.MeshBasicMaterial({color:0xff7722,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
    ring.position.copy(pos); ring.rotation.x=Math.PI/2; root.add(ring);
    fx.booms.push({core,ring,t:0,radius});
    spawnSparks(pos,0xffaa33,26,6.5);
    for(let i=0;i<5;i++) spawnSmoke(pos,new THREE.Vector3((Math.random()-.5),.6,(Math.random()-.5)));
    flashLight.position.copy(pos); flashLight.intensity=160;
  }
  const tracerPool=[];
  for(let i=0;i<36;i++){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1,5,1,true),
      new THREE.MeshBasicMaterial({color:0xffdd55,transparent:true,opacity:0,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    m.visible=false; root.add(m); tracerPool.push({m,until:0});
  }
  let tracerIdx=0;
  const _tDir=new THREE.Vector3(), _tMid=new THREE.Vector3(), _tUp=new THREE.Vector3(0,1,0);
  function tracer(from,to,color){
    const tr=tracerPool[tracerIdx++%tracerPool.length];
    _tDir.copy(to).sub(from); const len=Math.max(.1,_tDir.length());
    _tMid.copy(from).addScaledVector(_tDir,.5);
    tr.m.position.copy(_tMid);
    tr.m.scale.set(1,len,1);
    tr.m.quaternion.setFromUnitVectors(_tUp,_tDir.normalize());
    tr.m.material.color.setHex(color); tr.m.material.opacity=.95;
    tr.m.visible=true; tr.until=performance.now()+80;
  }
  function fxTick(dt,now){
    for(const f of fx.flashes) if(f.g.visible&&now>f.until) f.g.visible=false;
    flashLight.intensity*=Math.pow(.0001,dt*3);
    for(const s of fx.smokes){ if(s.life<=0) continue; s.life-=dt*.8;
      s.sp.position.addScaledVector(s.vel,dt); s.vel.y+=dt*.3;
      const sc=s.sp.scale.x+dt*.55; s.sp.scale.setScalar(sc);
      s.sp.material.opacity=Math.max(0,s.life)*.42;
      if(s.life<=0) s.sp.visible=false; }
    for(const b of fx.brass){ if(b.life<=0) continue; b.life-=dt;
      b.vel.y-=9.8*dt; b.m.position.addScaledVector(b.vel,dt);
      b.m.rotation.x+=b.spin.x*dt; b.m.rotation.y+=b.spin.y*dt;
      if(b.m.position.y<b.floorY){ b.m.position.y=b.floorY; b.vel.y*=-.35; b.vel.x*=.6; b.vel.z*=.6; }
      b.m.material.opacity=Math.min(1,b.life);
      if(b.life<=0) b.m.visible=false; }
    for(let i=fx.sparks.length-1;i>=0;i--){ const s=fx.sparks[i]; s.life-=dt;
      s.vel.y-=7*dt; s.m.position.addScaledVector(s.vel,dt);
      s.m.material.opacity=Math.max(0,s.life/.45);
      if(s.life<=0){ root.remove(s.m); disposeObj(s.m); fx.sparks.splice(i,1); } }
    for(let i=fx.booms.length-1;i>=0;i--){ const b=fx.booms[i]; b.t+=dt*2.6;
      const s=.5+b.t*b.radius; b.core.scale.setScalar(s);
      b.core.material.opacity=Math.max(0,.95-b.t);
      b.ring.scale.setScalar(.6+b.t*b.radius*1.5);
      b.ring.material.opacity=Math.max(0,.9-b.t);
      if(b.t>=1){ root.remove(b.core); root.remove(b.ring); disposeObj(b.core); disposeObj(b.ring); fx.booms.splice(i,1); } }
    for(const tr of tracerPool) if(tr.m.visible){
      tr.m.material.opacity*=Math.pow(.000001,dt*4);
      if(now>tr.until||tr.m.material.opacity<.03) tr.m.visible=false; }
  }

  // ---------- GUN SOUNDS: real MP3 shot layered over synth crack/body --
  // Pope: "sounds like drums not gunshots" + louder. Fix: (1) the real
  // recorded shot from sounds/*.mp3 (glock/ar/scar/fal/lmg/shotgun/
  // gold1911/vector_suppressed/explosion) decoded once and played as the
  // top layer, capped+ faded so auto fire does not mush; (2) synth layers
  // UNDER it with a true gunshot envelope — <3ms attack noise crack
  // (highpass), sine body thump dropping 2.2x, lowpassed noise tail;
  // (3) master gain 2.2 into compressor -> limiter so it is WAY louder
  // without clipping; (4) distance gain + lowpass darkening for enemy
  // shots. Pre-generated noise buffer reused (old code allocated two
  // buffers per shot). Pope grade owed — not claimed "real" until heard.
  let audioCtx=null, masterGain=null, noiseBuf=null;
  const sampleBufs={}, sampleLoading={};
  function ensureAudio(){
    if(audioCtx){ if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{}); return true; }
    try{ audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      const comp=audioCtx.createDynamicsCompressor();
      comp.threshold.value=-14; comp.knee.value=16; comp.ratio.value=8;
      comp.attack.value=.002; comp.release.value=.16;
      const limiter=audioCtx.createDynamicsCompressor();
      limiter.threshold.value=-3; limiter.knee.value=0; limiter.ratio.value=20;
      limiter.attack.value=.001; limiter.release.value=.08;
      masterGain=audioCtx.createGain(); masterGain.gain.value=2.2; // LOUD
      masterGain.connect(comp); comp.connect(limiter); limiter.connect(audioCtx.destination);
      noiseBuf=audioCtx.createBuffer(1,audioCtx.sampleRate,audioCtx.sampleRate);
      const ch=noiseBuf.getChannelData(0);
      for(let i=0;i<ch.length;i++) ch[i]=Math.random()*2-1;
      loadSamples();
      return true;
    }catch(e){ return false; }
  }
  function loadSamples(){
    if(!audioCtx) return;
    const names=[...new Set([...GUNS.map(g=>g.snd),'reload','empty_click','hit_marker'])];
    for(const name of names){
      if(sampleBufs[name]||sampleLoading[name]) continue;
      sampleLoading[name]=true;
      fetch(sndBase+name+'.mp3').then(r=>r.arrayBuffer())
        .then(ab=>audioCtx.decodeAudioData(ab))
        .then(buf=>{ sampleBufs[name]=buf; })
        .catch(()=>{ /* synth layers still carry the shot */ });
    }
  }
  // per class: crackHP Hz, bodyHz, bodyGain, tailSec, gain, sampleGain,
  // sampleCapSec, sampleRate. Distinct pistol/SMG/rifle/shotgun/sniper/RPG.
  const GUN_SOUND={
    pistol: {crack:1700,body:150,bodyGain:.85,tail:.16,gain:1.05,sample:1.15,cap:.5, rate:1.0},
    smg:    {crack:2000,body:175,bodyGain:.7, tail:.10,gain:.95, sample:1.0, cap:.34,rate:1.06},
    rifle:  {crack:1300,body:108,bodyGain:1.15,tail:.30,gain:1.3, sample:1.25,cap:.6, rate:.98},
    lmg:    {crack:1200,body:95, bodyGain:1.1,tail:.26,gain:1.25,sample:1.2, cap:.5, rate:.94},
    shotgun:{crack:720, body:72, bodyGain:1.7,tail:.5, gain:1.65,sample:1.45,cap:.85,rate:.92},
    sniper: {crack:950, body:58, bodyGain:1.6,tail:.85,gain:1.8, sample:1.5, cap:1.05,rate:.86},
    rpg:    {crack:480, body:44, bodyGain:2.0,tail:1.15,gain:1.95,sample:1.6,cap:1.3,rate:.8},
  };
  function gunClass(g){ return g.cls||'rifle'; }
  function gunSound(g,vol=1,dist=0){
    if(!ensureAudio()){ sfx(g.snd,vol); return; }
    const t=audioCtx.currentTime, spec=GUN_SOUND[gunClass(g)]||GUN_SOUND.rifle;
    const distGain=1/(1+dist*.055);                    // distance falloff
    const bus=audioCtx.createGain();
    bus.gain.value=spec.gain*vol*distGain*Math.max(.05,K.volume);
    const lp=audioCtx.createBiquadFilter(); lp.type='lowpass'; // far = darker
    lp.frequency.value=Math.max(650,Math.min(17000,17000/(1+dist*.32)));
    bus.connect(lp); lp.connect(masterGain);
    // 1) REAL recorded shot (top layer), capped + fade-out envelope
    const buf=sampleBufs[g.snd];
    if(buf){
      const src=audioCtx.createBufferSource(); src.buffer=buf;
      src.playbackRate.value=spec.rate*(0.97+Math.random()*.06);
      const sg=audioCtx.createGain();
      const cap=Math.min(buf.duration,spec.cap);
      sg.gain.setValueAtTime(spec.sample,t);
      sg.gain.setValueAtTime(spec.sample,t+Math.max(0,cap-.09));
      sg.gain.exponentialRampToValueAtTime(.001,t+cap);
      src.connect(sg); sg.connect(bus); src.start(t); src.stop(t+cap+.02);
    }
    // 2) crack: noise burst, <3ms attack, highpass, 55ms decay
    const crack=audioCtx.createBufferSource(); crack.buffer=noiseBuf;
    crack.playbackRate.value=.9+Math.random()*.25;
    const hp=audioCtx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=spec.crack;
    const cg=audioCtx.createGain();
    cg.gain.setValueAtTime(0,t);
    cg.gain.linearRampToValueAtTime(buf?0.85:1.6,t+.0025);
    cg.gain.exponentialRampToValueAtTime(.001,t+.055);
    crack.connect(hp); hp.connect(cg); cg.connect(bus);
    crack.start(t,Math.random()*.5); crack.stop(t+.07);
    // 3) transient punch: tight <42ms sub-kick backing the MP3 (no booming sine drum)
    const osc=audioCtx.createOscillator(); osc.type='sine';
    osc.frequency.setValueAtTime(spec.body*2.4,t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40,spec.body*.7),t+.038);
    const og=audioCtx.createGain();
    og.gain.setValueAtTime(spec.bodyGain*0.35,t);
    og.gain.exponentialRampToValueAtTime(.001,t+.042);
    osc.connect(og); og.connect(bus); osc.start(t); osc.stop(t+.055);
    // 4) tail: lowpassed noise decay (world echo off the buildings)
    const tail=audioCtx.createBufferSource(); tail.buffer=noiseBuf;
    tail.playbackRate.value=.7;
    const tlp=audioCtx.createBiquadFilter(); tlp.type='lowpass';
    tlp.frequency.value=spec.crack*1.1;
    const tg=audioCtx.createGain();
    tg.gain.setValueAtTime(.0001,t);
    tg.gain.exponentialRampToValueAtTime(buf?0.3:0.55,t+.012);
    tg.gain.exponentialRampToValueAtTime(.001,t+spec.tail);
    tail.connect(tlp); tlp.connect(tg); tg.connect(bus);
    tail.start(t+.008,Math.random()*.4); tail.stop(t+spec.tail+.02);
  }
  function mechSound(name,vol=.9){ // reload / dry click: real mp3 + synth tick
    if(!ensureAudio()){ sfx(name,vol); return; }
    const t=audioCtx.currentTime, buf=sampleBufs[name];
    if(buf){ const src=audioCtx.createBufferSource(); src.buffer=buf;
      const g=audioCtx.createGain(); g.gain.value=vol*1.3*Math.max(.05,K.volume);
      src.connect(g); g.connect(masterGain); src.start(t);
      src.stop(t+Math.min(buf.duration,1.1)); return; }
    sfx(name,vol);
  }
  function pickupSound(kind){
    if(!ensureAudio()){ sfx(kind==='heart'?'hit_marker':'cash_register',.8); return; }
    const t=audioCtx.currentTime;
    const notes=kind==='heart'?[523,659,784]:kind==='plushie'?[659,784,988]:[880,1175,1568];
    notes.forEach((f,i)=>{
      const o=audioCtx.createOscillator(); o.type='triangle'; o.frequency.value=f;
      const g=audioCtx.createGain(); const st=t+i*.055;
      g.gain.setValueAtTime(.0001,st); g.gain.exponentialRampToValueAtTime(.5*Math.max(.05,K.volume),st+.015);
      g.gain.exponentialRampToValueAtTime(.001,st+.22);
      o.connect(g); g.connect(masterGain); o.start(st); o.stop(st+.25);
    });
  }

  // ---------- loot drops: money bags, cash, hearts, REAL plushies --------
  // Real plushie assets we made: main-eight GLB bodies (assets/people in
  // repo, same files walkers load) shrunk to plushie size. Money bag /
  // cash / heart are built assets (bag+tie+$ , bill stack, extruded heart).
  const drops=[];
  // Shared drop asset cache: avoids allocating fresh geometries, materials & CanvasTextures per kill
  const dropAssets=(()=>{
    const bagGeo=new THREE.SphereGeometry(.34,14,12);
    const bagMat=new THREE.MeshStandardMaterial({color:0x2e8b57,roughness:.85});
    const neckGeo=new THREE.CylinderGeometry(.13,.2,.22,10);
    const neckMat=new THREE.MeshStandardMaterial({color:0x257a4a,roughness:.85});
    const tieGeo=new THREE.TorusGeometry(.14,.035,8,16);
    const goldMat=new THREE.MeshStandardMaterial({color:0xffd700,metalness:.8,roughness:.3});
    const signGeo=new THREE.PlaneGeometry(.42,.42);
    const cv=document.createElement('canvas'); cv.width=cv.height=128;
    const c2=cv.getContext('2d'); c2.fillStyle='#2e8b57'; c2.fillRect(0,0,128,128);
    c2.fillStyle='#ffe98a'; c2.font='900 84px system-ui'; c2.textAlign='center';
    c2.fillText('$',64,96);
    const signTex=new THREE.CanvasTexture(cv);
    const signMat=new THREE.MeshBasicMaterial({map:signTex,transparent:true});
    const billGeo=new THREE.BoxGeometry(.52,.025,.26);
    const billMats=[
      new THREE.MeshStandardMaterial({color:0x5cb86e,roughness:.7}),
      new THREE.MeshStandardMaterial({color:0x7fd08a,roughness:.7})
    ];
    const bandGeo=new THREE.BoxGeometry(.14,.17,.28);
    const hs=new THREE.Shape();
    hs.moveTo(0,.28);
    hs.bezierCurveTo(.34,.62,.72,.28,.72,-.02);
    hs.bezierCurveTo(.72,-.34,.36,-.55,0,-.82);
    hs.bezierCurveTo(-.36,-.55,-.72,-.34,-.72,-.02);
    hs.bezierCurveTo(-.72,.28,-.34,.62,0,.28);
    const heartGeo=new THREE.ExtrudeGeometry(hs,{depth:.22,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:18});
    heartGeo.center();
    const heartMat=new THREE.MeshStandardMaterial({color:0xff2255,emissive:0xaa0033,emissiveIntensity:.55,roughness:.3});
    const plushBodyGeo=new THREE.SphereGeometry(.3,14,12);
    const plushEarGeo=new THREE.ConeGeometry(.11,.3,8);
    const plushCols=[0xff5fa2,0xffd700,0x2ee6c8,0xff3344,0x19c8ff,0xff8c1a,0xb26bff,0x33ff73];
    const plushMats=plushCols.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.95}));
    return {bagGeo,bagMat,neckGeo,neckMat,tieGeo,goldMat,signGeo,signMat,billGeo,billMats,bandGeo,heartGeo,heartMat,plushBodyGeo,plushEarGeo,plushMats};
  })();
  function moneyBagMesh(){
    const g=new THREE.Group(); g.userData.sharedAssets=true;
    const bag=new THREE.Mesh(dropAssets.bagGeo,dropAssets.bagMat);
    bag.scale.set(1,1.15,1); bag.position.y=.36; g.add(bag);
    const neck=new THREE.Mesh(dropAssets.neckGeo,dropAssets.neckMat);
    neck.position.y=.82; g.add(neck);
    const tie=new THREE.Mesh(dropAssets.tieGeo,dropAssets.goldMat);
    tie.rotation.x=Math.PI/2; tie.position.y=.74; g.add(tie);
    const sign=new THREE.Mesh(dropAssets.signGeo,dropAssets.signMat);
    sign.position.set(0,.38,.35); g.add(sign);
    const sign2=sign.clone(); sign2.rotation.y=Math.PI; sign2.position.z=-.35; g.add(sign2);
    return g;
  }
  function cashMesh(){
    const g=new THREE.Group(); g.userData.sharedAssets=true;
    for(let i=0;i<5;i++){
      const bill=new THREE.Mesh(dropAssets.billGeo,dropAssets.billMats[i%2]);
      bill.position.set((Math.random()-.5)*.08,.04+i*.028,(Math.random()-.5)*.06);
      bill.rotation.y=(Math.random()-.5)*.5; g.add(bill);
    }
    const band=new THREE.Mesh(dropAssets.bandGeo,dropAssets.goldMat);
    band.position.y=.09; g.add(band);
    return g;
  }
  function heartMesh(){
    const m=new THREE.Mesh(dropAssets.heartGeo,dropAssets.heartMat);
    m.scale.setScalar(.55);
    const g=new THREE.Group(); g.userData.sharedAssets=true; g.add(m); g.position.y=.15;
    return g;
  }
  function plushieMesh(idx){
    const w=walkerByIdx(idx%8);
    if(w){ const body=SkeletonUtils.clone(w.m);
      body.scale.multiplyScalar(.34); // real plushie asset, plushie size
      body.position.set(0,0,0); body.rotation.set(0,Math.random()*6.28,0);
      const g=new THREE.Group(); g.add(body); g.userData.realPlushie=true; g.userData.sharedAssets=true; return g; }
    const g=new THREE.Group(); g.userData.sharedAssets=true;
    const mat=dropAssets.plushMats[idx%8];
    const body=new THREE.Mesh(dropAssets.plushBodyGeo,mat);
    body.position.y=.32; body.scale.set(1,1.1,.9); g.add(body);
    [-1,1].forEach(s2=>{ const ear=new THREE.Mesh(dropAssets.plushEarGeo,mat);
      ear.position.set(s2*.18,.72,0); ear.rotation.z=-s2*.35; g.add(ear); });
    return g;
  }
  function spawnDrop(kind,x,y,z,idx=0){
    let mesh;
    if(kind==='bag') mesh=moneyBagMesh();
    else if(kind==='cash') mesh=cashMesh();
    else if(kind==='heart') mesh=heartMesh();
    else mesh=plushieMesh(idx);
    mesh.position.set(x,y+.15,z);
    root.add(mesh);
    const d={kind,mesh,x,y,z,idx,vx:(Math.random()-.5)*4.4,vy:3.6+Math.random()*2.6,vz:(Math.random()-.5)*4.4,
      life:26,phase:Math.random()*9,landed:false};
    drops.push(d); return d;
  }
  function lootBurst(f){
    // killed people burst real loot (Pope): plushies + cash, sometimes
    // a money bag, sometimes a heart
    for(let i=0;i<4;i++) spawnDrop('plushie',f.x,f.y,f.z,Math.floor(Math.random()*8));
    for(let i=0;i<3;i++) spawnDrop('cash',f.x,f.y,f.z);
    if(Math.random()<.55) spawnDrop('bag',f.x,f.y,f.z);
    if(Math.random()<.4) spawnDrop('heart',f.x,f.y,f.z);
  }
  let supply=savedProg.supply||0;
  function dropsTick(dt,now){
    const p=player.position;
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i]; d.life-=dt;
      const dx=p.x-d.mesh.position.x, dz=p.z-d.mesh.position.z;
      const dist=Math.hypot(dx,dz);
      if(state.started&&dist<7&&d.life<25.4){ // magnet to player
        const pull=dist<2.2?14:5.5;
        d.mesh.position.x+=dx/Math.max(dist,.01)*pull*dt;
        d.mesh.position.z+=dz/Math.max(dist,.01)*pull*dt;
        d.mesh.position.y+=((p.y+.2)-d.mesh.position.y)*Math.min(1,dt*6);
      } else if(!d.landed){
        stepDropPhysics(d,dt);
      } else {
        d.mesh.position.y=d.y+.15+Math.abs(Math.sin(now/420+d.phase))*.14;
        d.mesh.rotation.y+=dt*1.8;
      }
      if(state.started&&dist<1.35&&d.life<25.5){
        if(d.kind==='bag'){ state.money+=120; showToast('💰 Money bag +$120',1500); }
        else if(d.kind==='cash'){ state.money+=25; showToast('💵 Cash +$25',1200); }
        else if(d.kind==='heart'){ state.health=Math.min(100,state.health+35);
          showToast('❤️ Heart +35 HP ('+Math.round(state.health)+')',1500); }
        else { supply++; state.money+=10; saveProg();
          showToast('🧸 Plushie to supply ('+supply+') +$10',1400);
          try{ if(window.__plushieDrop&&window.__plushieDrop.addSupply) window.__plushieDrop.addSupply(1); }catch(e){ logErr('plushieDrop.addSupply',e); }
          try{ if(window.__cplDirector&&window.__cplDirector.onSupplyPickup) window.__cplDirector.onSupplyPickup(1); }catch(e){ logErr('director.supply',e); } }
        pickupSound(d.kind);
        root.remove(d.mesh); if(!d.mesh.userData.sharedAssets) disposeObj(d.mesh); drops.splice(i,1);
        continue;
      }
      if(d.life<=0){ root.remove(d.mesh); if(!d.mesh.userData.sharedAssets) disposeObj(d.mesh); drops.splice(i,1); }
    }
  }

  // ---------- layered upper/lower-body animation state machine -----------
  const UPPER_STATES=new Set(['aim','shoot','reload','hit']);
  function makeActions(mixer,clips){
    const actions={}, upperActions={}, lowerActions={};
    (clips||[]).forEach(c=>{
      if(!c) return;
      actions[c.name]=mixer.clipAction(c);
      const u=splitClipTracks(THREE,c,'upper');
      const l=splitClipTracks(THREE,c,'lower');
      if(u) upperActions[c.name]=mixer.clipAction(u);
      if(l) lowerActions[c.name]=mixer.clipAction(l);
    });
    actions.__upper=upperActions; actions.__lower=lowerActions;
    return actions;
  }
  function setAnim(holder,stateName,opts={}){
    if(!holder||!holder.actions) return;
    const isUpper=opts.layer==='upper'||(opts.layer!=='full'&&UPPER_STATES.has(stateName));
    const names=CLIPMAP[stateName]||[stateName];
    // Layered upper-body action (aim/shoot/reload/hit) runs alongside legs!
    if(isUpper&&holder.actions.__upper){
      if(holder.upperState===stateName&&!opts.force) return;
      let action=null, clipName=null;
      for(const n of names){ if(holder.actions.__upper[n]){ action=holder.actions.__upper[n]; clipName=n; break; } }
      if(action){
        const prev=holder.upperAction;
        action.reset();
        action.setLoop(opts.once?THREE.LoopOnce:THREE.LoopRepeat,opts.once?1:Infinity);
        action.clampWhenFinished=!!opts.once;
        action.timeScale=opts.timeScale||1;
        action.fadeIn(.12); action.play();
        if(prev&&prev!==action) prev.fadeOut(.12);
        holder.upperAction=action; holder.upperState=stateName; holder.upperClipName=clipName;
        return;
      }
    }
    // Lower-body or full-body action (idle/walk/run/jump/death)
    const pool=(!opts.once&&stateName!=='death'&&holder.actions.__lower&&Object.keys(holder.actions.__lower).length)?holder.actions.__lower:holder.actions;
    if(holder.animState===stateName&&!opts.force) return;
    let action=null,clipName=null;
    for(const n of names){ if(pool[n]){ action=pool[n]; clipName=n; break; } }
    if(!action){
      for(const n of names){ if(holder.actions[n]){ action=holder.actions[n]; clipName=n; break; } }
    }
    if(!action) return;
    const prev=holder.currentAction;
    if(stateName==='death'&&holder.upperAction){ holder.upperAction.fadeOut(.08); holder.upperAction=null; holder.upperState=''; }
    action.reset();
    action.setLoop(opts.once?THREE.LoopOnce:THREE.LoopRepeat,opts.once?1:Infinity);
    action.clampWhenFinished=!!opts.once;
    action.timeScale=opts.timeScale||1;
    action.fadeIn(.16); action.play();
    if(prev&&prev!==action) prev.fadeOut(.16);
    holder.currentAction=action; holder.animState=stateName; holder.clipName=clipName;
  }
  function clearUpperAnim(holder){
    if(holder&&holder.upperAction){ holder.upperAction.fadeOut(.14); holder.upperAction=null; holder.upperState=''; }
  }
  // Per-weapon pose + additive spine aim + analytical left-hand Foregrip IK
  // (replaces the old 4 hard-coded angles). Applied AFTER mixer.update().
  const _aimCache=new WeakMap();
  function aimPose(body,amount,cls='rifle',aimPitch=0,gunWrap=null,recoilBack=0,recoilLift=0,flinch=0){
    if(!body||amount<=0.001) return;
    let bones=_aimCache.get(body);
    if(!bones){
      bones={
        spine:findSpineBone(body),
        uaR:findBone(body,ARM_R),faR:findBone(body,FORE_R),
        uaL:findBone(body,ARM_L),faL:findBone(body,FORE_L)
      };
      _aimCache.set(body,bones);
    }
    applyWeaponPoseAndIK(THREE,bones,cls,amount,aimPitch,gunWrap,recoilBack,recoilLift,flinch);
  }

  // ---------- SAFE ZONE: Pink Cloud block, the ONLY safe space ----------
  // Rect matches index pinkHud/__safeZone: |x|<16, -38<z<20. Enforced
  // here: enemies never enter, never target/fire into it, no damage to
  // anyone inside, player spawns/respawns outside-and-safe from aggro.
  const SAFE={x:16,zMin:-38,zMax:20};
  window.__safeZoneRect={...SAFE};
  function inSafePos(x,z){ return Math.abs(x)<SAFE.x&&z>SAFE.zMin&&z<SAFE.zMax; }
  function inSafe(){ return inSafePos(player.position.x,player.position.z); }

  // ---------- NPC BARKS: 960 lines, no-repeat per NPC, director-gated ---
  let lastBarkAt=0;
  function bark(f,situation,priority=1){
    if(!f||!state.started) return false;
    const now=performance.now();
    if(priority<3&&now-lastBarkAt<1900) return false;      // chill spacing
    if(f._barkUntil&&now<f._barkUntil&&priority<3) return false; // per-NPC cooldown
    const dP=Math.hypot(player.position.x-f.x,player.position.z-f.z);
    if(dP>46) return false;                                 // earshot
    const pool=NPC_LINES.bySit[situation]||NPC_LINES.bySit.idle;
    let line=pool[Math.floor(Math.random()*pool.length)];
    for(let i=0;i<6&&line===f._lastLine;i++)
      line=pool[Math.floor(Math.random()*pool.length)];     // no-repeat per NPC
    // existing bark-director gate (speaker/line cooldowns, cap, spacing)
    try{ const dir=window.__bark&&window.__bark.director;
      if(dir){ const dec=dir.request({speaker:f.faction.id+'-'+f.seq,
        lineId:situation+'-'+Math.abs([...line].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))%997,
        priority,dist:dP,dur:2.2});
        if(!dec.play&&priority<3) return false; }
    }catch(e){ logErr('bark.director',e); }
    f._lastLine=line; f._barkUntil=now+16000+Math.random()*14000;
    lastBarkAt=now;
    const text=line.replaceAll('{F}',f.faction.name)
      .replaceAll('{D}',f.district||'the city')
      .replaceAll('{C}',f.cause||'turf');
    showBark(f.faction.name+(f.kind==='civ'?' (civilian)':''),f.faction.css,text);
    return true;
  }

  // ---------- fighters: rigs + main eight, guns in hands ------------------
  const FACTIONS=[
    {id:'receipts',name:'Receipts',color:0xe01f2e,css:'#ff3344',home:[24,-32]},
    {id:'teal',name:'Teal Kings',color:0x0fbfae,css:'#2ee6c8',home:[40,-34]},
    {id:'police',name:'Police',color:0x2f7bff,css:'#5aa2ff',home:[54,-31]},
  ];
  let fighterSeq=0;
  function makeFighter(faction,x,y,z,walkerIdx,kind='fighter',district='city'){
    const seq=fighterSeq++;
    // rig assignment: civilians = low-poly shoppers; every 3rd fighter =
    // KayKit elite; every 5th = gobkit minion; void crews = heroes/elites;
    // rest = main eight identity bodies.
    let rigId=null;
    if(kind==='civ') rigId=RIGS_CIV[seq%RIGS_CIV.length];
    else if(district&&!['War Row','Rust Colony','Crystal Bazaar','Garden Dome','Pink Matrix Quarter','North blocks','West blocks','East blocks','South-west blocks','South-east blocks','Center-west','Center-east','Market Row','Library steps','Police patrol','City streets'].includes(district))
      rigId=(seq%3!==2?RIGS_HERO[seq%RIGS_HERO.length]:RIGS_ELITE[seq%RIGS_ELITE.length]); // all 4 heroes incl mage/skeleton-mage
    else if(seq%3===0) rigId=RIGS_ELITE[seq%RIGS_ELITE.length];
    else if(seq%5===0) rigId=RIGS_MINION[seq%RIGS_MINION.length];
    const craft=pickCharacterCraft(seq,faction.id,district,kind);
    const chosenGun=(kind==='civ')?'glock':pickFactionGun(seq,faction.id,district,craft.archetype);
    const roleHp=Math.round(K.enemyHp*craft.hpMult);
    // enemies never spawn inside the Pink safe block (civs/showcase exempt)
    if(kind!=='civ'&&district!=='Rig showcase'&&inSafePos(x,z)) x=x>=0?SAFE.x+2:-SAFE.x-2;
    const f={faction,group:null,mixer:null,actions:null,animState:'',currentAction:null,hpBar:null,
      x,y,z,home:[x,y,z],hp:roleHp,maxHp:roleHp,alive:true,fireT:Math.random()*1.4,provoked:0,respawnT:0,
      phase:Math.random()*9,riding:null,walkerIdx,kind,district,active:false,queued:false,animTimer:0,hideTimer:0,
      fallback:false,rigId,rigReal:false,gunId:chosenGun,gunWrap:null,gunReal:false,seq,
      craft,archetype:craft.archetype,
      cause:CAUSES[seq%CAUSES.length],aimAmt:0,gunKick:0,barkT:4+Math.random()*22,
      followerUntil:0,feud:null,fleeUntil:0,_lastLine:'',_barkUntil:0,_fightToastAt:0};
    state.fighters.push(f);
    return f;
  }
  function scaleBodyTo(body,targetH){
    const box=new THREE.Box3().setFromObject(body);
    const h=box.max.y-box.min.y;
    if(h>0) body.scale.multiplyScalar(targetH/h);
    const box2=new THREE.Box3().setFromObject(body);
    body.position.y-=box2.min.y;
  }
  function attachFighterGun(f){
    if(!f.group||f.kind==='civ') return;
    const finish=f.craft&&f.craft.gunFinish;
    const hand=findHand(f.group);
    if(hand){ f.gunWrap=attachGunToHand(hand,f.gunId,f.faction.color,finish);
      f.gunReal=!!(f.gunWrap&&f.gunWrap.userData.real); return; }
    // no hand bone found: shoulder-height mount on body group (still a real
    // made gun, never a black box)
    const mount=new THREE.Group(); mount.position.set(.34,1.32,.18); f.group.add(mount);
    f.gunWrap=attachGunToHand(mount,f.gunId,f.faction.color,finish);
    f.gunReal=!!(f.gunWrap&&f.gunWrap.userData.real);
  }
  function buildBody(f){
    if(f.group) return;
    const faction=f.faction;
    const g=new THREE.Group(); g.position.set(f.x,f.y,f.z);
    let mixer=null,actions=null; f.fallback=false; f.rigReal=false;
    const rig=f.rigId&&rigTemplates[f.rigId];
    if(rig){
      const body=SkeletonUtils.clone(rig.scene);
      // hide embedded medieval weapons so the made gun is what they hold
      body.traverse(o=>{ if(/^(1H_|2H_|.*_Shield|Spellbook|.*_Axe|.*_Sword|.*_Staff|.*_Wand)/.test(o.name)) o.visible=false; });
      g.add(body);
      scaleBodyTo(body,(f.rigId.startsWith('minion-')?1.25:1.78)*(f.craft?f.craft.heightMult:1));
      if(f.craft){ body.scale.x*=f.craft.widthMult/f.craft.heightMult; body.scale.z*=f.craft.widthMult/f.craft.heightMult; applyCharacterTone(THREE,body,f.craft); }
      mixer=new THREE.AnimationMixer(body);
      actions=makeActions(mixer,rig.animations);
      f.rigReal=true; f.bodyObj=body;
    } else {
      const src=walkerByIdx(f.walkerIdx%8);
      if(src){
        const body=SkeletonUtils.clone(src.m);
        body.position.set(0,0,0); body.rotation.set(0,0,0);
        if(f.craft){
          body.scale.y*=f.craft.heightMult;
          body.scale.x*=f.craft.widthMult;
          body.scale.z*=f.craft.widthMult;
          applyCharacterTone(THREE,body,f.craft);
        }
        g.add(body);
        const clips=(src.clips&&src.clips.length)?src.clips:
          (src.mixer&&src.mixer._actions?src.mixer._actions.map(a=>a.getClip()):[]);
        mixer=new THREE.AnimationMixer(body);
        actions=makeActions(mixer,clips);
        f.bodyObj=body;
      } else {
        f.fallback=true;
        const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.85,4,10),
          new THREE.MeshStandardMaterial({color:faction.color,emissive:faction.color,emissiveIntensity:.25}));
        body.position.y=.95; g.add(body); f.bodyObj=body;
      }
    }
    if(f.kind!=='civ'){
      const arch=f.archetype||'street';
      // Role-specific muted marker (no copy-paste glowing plastic collar on everyone!)
      if(arch==='captain'){
        const crest=new THREE.Mesh(new THREE.TorusGeometry(.25,.038,6,20),
          new THREE.MeshStandardMaterial({color:0xd8b25a,emissive:faction.color,emissiveIntensity:.35,roughness:.35,metalness:.75}));
        crest.rotation.x=Math.PI/2; crest.position.y=1.45*(f.craft?f.craft.heightMult:1); g.add(crest);
      } else if(arch==='bruiser'||arch==='enforcer'){
        const patch=new THREE.Mesh(new THREE.BoxGeometry(.14,.09,.04),
          new THREE.MeshStandardMaterial({color:faction.color,roughness:.75,metalness:.15}));
        patch.position.set(0.24,1.34*(f.craft?f.craft.heightMult:1),0.04); g.add(patch);
      }
      const ringOpacity=(f.craft&&f.craft.ringOpacity)||0.3;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(arch==='bruiser'?.98:arch==='scout'?.72:.82,.045,8,28),
        new THREE.MeshBasicMaterial({color:faction.color,transparent:true,opacity:ringOpacity,depthWrite:false}));
      ring.rotation.x=Math.PI/2; ring.position.y=.05; g.add(ring);
      if(streetProps&&streetProps.createContactShadow){
        const csh=streetProps.createContactShadow(arch==='bruiser'?1.05:arch==='scout'?0.72:0.86);
        g.add(csh);
      }
      const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(arch==='captain'?1.28:1.0,.11),new THREE.MeshBasicMaterial({color:0x220011,side:THREE.DoubleSide}));
      hpBg.position.y=2.12*(f.craft?f.craft.heightMult:1); hpBg.userData.hpPlane=true; g.add(hpBg);
      const hpBar=new THREE.Mesh(new THREE.PlaneGeometry(arch==='captain'?1.22:0.94,.075),new THREE.MeshBasicMaterial({color:faction.color,side:THREE.DoubleSide}));
      hpBar.position.set(0,2.12*(f.craft?f.craft.heightMult:1),.01); hpBar.userData.hpPlane=true; g.add(hpBar);
      f.hpBar=hpBar;
    }
    g.visible=f.alive&&!f.riding;
    root.add(g);
    f.group=g; f.mixer=mixer; f.actions=actions; f.animState=''; f.currentAction=null;
    setAnim(f,'idle');
    attachFighterGun(f);
    state.built++;
  }
  function dropBody(f){
    if(!f.group) return;
    root.remove(f.group); disposeObj(f.group);
    f.group=null; f.mixer=null; f.actions=null; f.hpBar=null; f.gunWrap=null;
    f.gunReal=false; f.rigReal=false; f.active=false;
  }
  const buildQueue=[];
  function queueBuild(f){ if(!f.queued){ f.queued=true; buildQueue.push(f); } }
  function streamTick(){
    const p=player.position;
    const cand=[];
    for(const f of state.fighters){
      if(!f.alive||f.riding) continue;
      const d=Math.hypot(p.x-f.x,p.z-f.z)+Math.abs(p.y-f.y)*2;
      f._d=d;
      if(d<K.streamR) cand.push(f);
      else if(f.active&&d>K.streamR+35) dropBody(f);
    }
    // split cap: fighters + reserved civilian slots so Market Row shoppers
    // are actually visible (playtest run 1: 0 civilians under old sort)
    const cap=Math.max(4,K.activeCap);
    const civCap=cap>=12?6:Math.max(1,Math.floor(cap/3));
    const fighters=cand.filter(f=>f.kind!=='civ').sort((a,b)=>a._d-b._d).slice(0,cap-civCap);
    const civs=cand.filter(f=>f.kind==='civ').sort((a,b)=>a._d-b._d).slice(0,civCap);
    const want=new Set(fighters.concat(civs));
    // if one side underfills, backfill from the other
    if(want.size<cap){
      cand.sort((a,b)=>a._d-b._d);
      for(const f of cand){ if(want.size>=cap) break; want.add(f); }
    }
    for(const f of state.fighters)
      if(f.active&&!want.has(f)) dropBody(f);
    for(const f of want){
      if(f.active){
        const rigReady=f.rigId&&rigTemplates[f.rigId]&&!f.rigReal;
        const walkerReady=f.fallback&&(window.__walkers||[]).length>=4;
        if((rigReady||walkerReady)&&f.group) queueBuild(f);
        continue;
      }
      f.active=true;
      if(!f.group) queueBuild(f);
      else f.group.visible=f.alive&&!f.riding;
    }
    buildQueue.sort((a,b)=>(a._d||0)-(b._d||0));
  }
  setInterval(streamTick,450);
  setInterval(()=>{
    let n=0;
    while(buildQueue.length&&n<2){
      const f=buildQueue.shift(); f.queued=false;
      if(!f.active) continue;
      if(f.group&&(f.fallback||(f.rigId&&rigTemplates[f.rigId]&&!f.rigReal))){ dropBody(f); f.active=true; }
      buildBody(f); n++;
    }
  },120);
  function distribution(){
    const by={};
    for(const f of state.fighters){
      const k=f.district+' · '+f.faction.name+' · '+f.kind;
      by[k]=(by[k]||0)+1;
    }
    const byDistrict={},byFaction={};
    let cityFighters=0,voidFighters=0,civs=0,inSafeCount=0;
    for(const f of state.fighters){
      byDistrict[f.district]=(byDistrict[f.district]||0)+1;
      byFaction[f.faction.name]=(byFaction[f.faction.name]||0)+1;
      if(f.kind==='civ') civs++;
      else if(Math.abs(f.home[0])<200&&Math.abs(f.home[2])<200) cityFighters++;
      else voidFighters++;
      if(f.kind!=='civ'&&inSafePos(f.x,f.z)) inSafeCount++;
    }
    return {total:state.fighters.length,active:state.fighters.filter(f=>f.active).length,
      built:state.built,ships:state.ships.length,cars:state.cars.length,by,byDistrict,byFaction,
      cityFighters,voidFighters,civs,voidCities:(window.__voidCities||[]).length,
      enemiesInSafe:inSafeCount,npcLines:NPC_LINES.total,
      gunsLoaded:state.gunsLoaded.length,rigsLoaded:state.rigsLoaded.length,
      gunInHand:state.gun,gunReal:!!(playerGun&&playerGun.userData.real),
      handName:playerGun?playerGun.userData.handName:null,
      socketName:playerGun?playerGun.userData.socketName:null,supply,drops:drops.length};
  }
  // SPRINKLED THROUGHOUT (Pope): factions hold turf all over the huge city
  // + every void city; civilians ambient everywhere; only Pink block safe.
  // Market/everything existing stays exactly where it is — additive only.
  let seed=222;
  const rnd=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
  const CITY_FACTIONS=[
    ...FACTIONS,
    {id:'facets',name:'THE 222 FACETS',color:0xff2e88,css:'#ff2e88'},
    {id:'rust',name:'Rust Colony Crew',color:0xff5a1f,css:'#ff5a1f'},
    {id:'crystal',name:'Crystal Bazaar Crew',color:0x19c8ff,css:'#19c8ff'},
    {id:'garden',name:'Garden Dome Crew',color:0x33ff73,css:'#33ff73'},
    {id:'matrix',name:'Pink Matrix Crew',color:0xff1493,css:'#ff1493'},
    {id:'pink',name:'Pink Cloud',color:0xff5fa2,css:'#ff5fa2'},
  ];
  const CIV={id:'civ',name:'Civilian',color:0xcccccc,css:'#cccccc'};
  let spawned=false;
  function sprinkle(fac,cx,cz,n,spread,district,wi){
    for(let i=0;i<n;i++)
      makeFighter(fac,cx+(rnd()-.5)*2*spread,0,cz+(rnd()-.5)*2*spread,wi+i,'fighter',district);
  }
  function spawnAll(){
    if(spawned) return; spawned=true;
    const F=id=>CITY_FACTIONS.find(f=>f.id===id);
    // War Row stays (existing), but it is ONE turf among many now
    FACTIONS.forEach((fac,fi)=>{
      for(let i=0;i<4;i++)
        makeFighter(fac,fac.home[0]+(i%2)*3-1.5,0,fac.home[1]+Math.floor(i/2)*3,fi*3+i,'fighter','War Row');
    });
    // four districts, own crew each
    sprinkle(F('rust'),-78,-72,5,9,'Rust Colony',0);
    sprinkle(F('crystal'),78,-72,5,9,'Crystal Bazaar',2);
    sprinkle(F('garden'),-78,72,5,9,'Garden Dome',4);
    sprinkle(F('matrix'),78,72,5,9,'Pink Matrix Quarter',6);
    // turf across the grid: north / west / east / south / center ring
    sprinkle(F('receipts'),-42,-70,4,12,'North blocks',1);
    sprinkle(F('teal'),42,-70,4,12,'North blocks',3);
    sprinkle(F('facets'),-70,0,5,12,'West blocks',5);
    sprinkle(F('facets'),70,-14,5,12,'East blocks',7);
    sprinkle(F('pink'),-56,56,4,10,'South-west blocks',0);
    sprinkle(F('matrix'),56,56,4,10,'South-east blocks',2);
    sprinkle(F('receipts'),-42,-14,3,8,'Center-west',4);
    sprinkle(F('teal'),42,28,3,8,'Center-east',6);
    // Market Row (z=49, stays put): guards + shoppers; Library steps
    sprinkle(F('police'),0,49,3,26,'Market Row',1);
    sprinkle(F('facets'),42,-2,3,7,'Library steps',3);
    // police patrols sprinkled on roads
    [[-56,-42],[56,-42],[-56,28],[56,28],[0,-84],[0,84],[-84,0],[84,0]].forEach((pt,i)=>
      makeFighter(F('police'),pt[0],0,pt[1],i,'fighter','Police patrol'));
    // civilians ambient throughout the whole city (roads/plazas/market)
    for(let i=0;i<56;i++){
      const x=(rnd()-.5)*168, z=(rnd()-.5)*168;
      if(Math.abs(x)<17&&z>-39&&z<21) continue; // not inside safe block houses
      makeFighter(CIV,x,0,z,i,'civ',Math.abs(z-49)<9?'Market Row':'City streets');
    }
    for(let i=0;i<10;i++) // market shoppers
      makeFighter(CIV,(rnd()-.5)*104,0,49+(rnd()-.5)*8,i,'civ','Market Row');
    // EVERY void city: its own faction, own color/outfit, 3 present + ship
    (window.__voidCities||[]).forEach((c,ci)=>{
      const known={ 'Soul Home':F('pink'),'Arena Core':FACTIONS[0],'New City':FACTIONS[1],
        'Neon Citadel':FACTIONS[2],'Soul Arena':F('facets') }[c[0]];
      const fac=known||{id:'void'+ci,name:c[0]+' Crew',color:c[4],css:'#'+c[4].toString(16).padStart(6,'0')};
      const crew=[];
      for(let i=0;i<3;i++)
        crew.push(makeFighter(fac,c[1]+(i-1)*4,c[2],c[3]+(i%2)*4,ci+i,'fighter',c[0]));
      makeShip(fac,c,crew);
    });
    makeCars();
    streamTick();
  }
  spawnAll(); // descriptors only: instant, first frame never waits on bodies

  // ---------- faction cars: drive War Row, crew rides ---------------------
  function makeCars(){
    FACTIONS.forEach((fac,fi)=>{
      const g=new THREE.Group();
      const body=new THREE.Mesh(new THREE.BoxGeometry(2,0.65,4.4),
        new THREE.MeshStandardMaterial({color:fac.color,emissive:fac.color,emissiveIntensity:.18,metalness:.6,roughness:.35}));
      body.position.y=.65; g.add(body);
      const cab=new THREE.Mesh(new THREE.BoxGeometry(1.7,.6,2.1),
        new THREE.MeshStandardMaterial({color:0x0a0a18,metalness:.8,roughness:.2}));
      cab.position.set(0,1.25,-.2); g.add(cab);
      const wheels=[];
      [[-.95,1.45],[.95,1.45],[-.95,-1.45],[.95,-1.45]].forEach(p=>{
        const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.3,14),
          new THREE.MeshStandardMaterial({color:0x111111}));
        w.rotation.z=Math.PI/2; w.position.set(p[0],.42,p[1]); g.add(w); wheels.push(w);
      });
      g.position.set(16+fi*14,0,-30-fi*2); g.visible=false;
      root.add(g);
      state.cars.push({faction:fac,group:g,wheels,t:fi*2.2,dir:1,lane:-30-fi*2});
    });
  }

  // ---------- faction ships: raid other void worlds -----------------------
  function makeShip(fac,city,crew){
    // descriptor only; hull built lazily when player is near (streaming)
    state.ships.push({faction:fac,city,crew,group:null,mode:'docked',t:20+Math.random()*50,
      pos:new THREE.Vector3(city[1]+13,city[2],city[3]+10),from:null,to:null,prog:0});
  }
  function ensureShipGroup(s){
    if(s.group) return;
    const fac=s.faction, g=new THREE.Group();
    const hull=new THREE.Mesh(new THREE.ConeGeometry(2.6,11,8),
      new THREE.MeshStandardMaterial({color:fac.color,emissive:fac.color,emissiveIntensity:.22,metalness:.75,roughness:.3}));
    hull.rotation.x=Math.PI/2; hull.position.y=2.2; g.add(hull);
    const wing=new THREE.Mesh(new THREE.BoxGeometry(11,.28,3.2),
      new THREE.MeshStandardMaterial({color:0x14142a,emissive:fac.color,emissiveIntensity:.3,metalness:.7}));
    wing.position.set(0,2.2,-2.4); g.add(wing);
    g.position.copy(s.pos);
    root.add(g); s.group=g;
  }
  function raidTick(dt){
    for(const s of state.ships){
      if(s.mode==='docked'){
        s.t-=dt;
        if(s.t<=0){
          const cities=window.__voidCities||[];
          const target=cities[Math.floor(Math.random()*cities.length)];
          if(!target||target[0]===s.city[0]){ s.t=8; continue; }
          s.target=target; s.mode='fly'; s.prog=0;
          s.from=s.pos.clone();
          s.to=new THREE.Vector3(target[1]+13,target[2],target[3]+10);
          s.crew.forEach(f=>{ if(f.alive){ f.riding=s; f.active=false; if(f.group)f.group.visible=false; } });
          const dP=player.position.distanceTo(s.from);
          if(dP<260){ showToast('🚀 '+s.faction.name+' ship launching — raiding '+target[0]+'!'); sfx('explosion',.5,.7); }
        }
      } else if(s.mode==='fly'){
        s.prog+=dt/26; // ~26s flight between worlds
        const p=Math.min(1,s.prog);
        s.pos.lerpVectors(s.from,s.to,p);
        s.pos.y+=Math.sin(p*Math.PI)*130;
        if(p>=1){
          s.mode='attack'; s.t=26; state.raids++;
          s.crew.forEach((f,i)=>{ f.riding=null; if(f.group)f.group.visible=f.alive;
            f.x=s.to.x+(i-1)*4; f.z=s.to.z-6; f.y=s.target[2];
            if(f.group)f.group.position.set(f.x,f.y,f.z); f.provoked=8; });
          if(player.position.distanceTo(s.to)<300){
            showToast('⚔️ '+s.faction.name+' landed at '+s.target[0]+' — attacking the local crew!');
            sfx('soldier_bark',.9);
          }
        }
      } else if(s.mode==='attack'){
        s.t-=dt;
        if(s.t<=0){ s.mode='return'; s.prog=0;
          s.from=s.pos.clone();
          s.to=new THREE.Vector3(s.city[1]+13,s.city[2],s.city[3]+10);
          s.crew.forEach(f=>{ if(f.alive){ f.riding=s; f.active=false; if(f.group)f.group.visible=false; } });
        }
      } else if(s.mode==='return'){
        s.prog+=dt/26;
        const p=Math.min(1,s.prog);
        s.pos.lerpVectors(s.from,s.to,p);
        s.pos.y+=Math.sin(p*Math.PI)*130;
        if(p>=1){ s.mode='docked'; s.t=45+Math.random()*60; s.pos.copy(s.to);
          s.crew.forEach((f,i)=>{ f.riding=null; if(f.group)f.group.visible=f.alive;
            f.x=s.city[1]+(i-1)*4; f.z=s.city[3]+(i%2)*4; f.y=s.city[2];
            if(f.group)f.group.position.set(f.x,f.y,f.z); });
        }
      }
      // streaming: hull exists only near player; far ships are state only
      const nearShip=player.position.distanceTo(s.pos)<320;
      if(nearShip){ ensureShipGroup(s); s.group.position.copy(s.pos);
        s.group.lookAt(s.to?s.to.x:s.pos.x+1,s.pos.y,s.to?s.to.z:s.pos.z); }
      else if(s.group){ root.remove(s.group); s.group=null; }
    }
  }

  // ---------- line-of-sight AABB raycast (stops shooting through walls) ---
  // NOTE: duplicate shadowed 7-arg tracer() removed — all shots now use the
  // pooled/disposed tracer(from, to, color) above (fixes NaN geometry + leak).
  function lineBlockedByCollider(a,b){
    const cols=window.__colliders;
    if(!Array.isArray(cols)||!cols.length) return null;
    const dx=b.x-a.x, dz=b.z-a.z;
    let bestT=1, hitPt=null;
    for(const c of cols){
      const h=(c.kind==='gateway-pillar'||c.kind==='god-placed')?5.2:4.5;
      const hw=(c.w||4)/2, hd=(c.d||4)/2;
      const minX=c.x-hw, maxX=c.x+hw, minZ=c.z-hd, maxZ=c.z+hd;
      let tmin=0, tmax=bestT;
      if(Math.abs(dx)<1e-6){ if(a.x<minX||a.x>maxX) continue; }
      else {
        const inv=1/dx;
        let t1=(minX-a.x)*inv, t2=(maxX-a.x)*inv;
        if(t1>t2){ const tmp=t1; t1=t2; t2=tmp; }
        tmin=Math.max(tmin,t1); tmax=Math.min(tmax,t2);
        if(tmin>tmax) continue;
      }
      if(Math.abs(dz)<1e-6){ if(a.z<minZ||a.z>maxZ) continue; }
      else {
        const inv=1/dz;
        let t1=(minZ-a.z)*inv, t2=(maxZ-a.z)*inv;
        if(t1>t2){ const tmp=t1; t1=t2; t2=tmp; }
        tmin=Math.max(tmin,t1); tmax=Math.min(tmax,t2);
        if(tmin>tmax) continue;
      }
      if(tmin>0.01&&tmin<bestT){
        const hy=a.y+(b.y-a.y)*tmin;
        if(hy>=0&&hy<=h){
          bestT=tmin;
          hitPt=new THREE.Vector3(a.x+dx*tmin,hy,a.z+dz*tmin);
        }
      }
    }
    return hitPt;
  }


  // ---------- combat: ONE shooting system / damage authority -------------
  // Feel state: crosshair bloom (spread grows while firing, recovers),
  // recoil (aim kick + gun kick + body yaw kick; window.__recoil published
  // for the camera owner), ADS (right-mouse / firing) tightens spread.
  let bloom=0, gunKick=0, recoilYaw=0, recoilPitch=0, adsHeld=false;
  const recoilSpring=createRecoilSpring();
  const playerPhys=createPlayerPhysics();
  const streetProps=createStreetPropsManager({THREE,scene});
  window.__streetProps=streetProps;
  let _lastCamOff={p:0,y:0,r:0};
  let lastGunfireAt=0, lastGunfirePos=null, dryToastAt=0;
  window.__recoil={pitch:0,yaw:0,roll:0,bloom:0,shake:0};
  const FRIENDLY=new Set(['pink','facets','rig']);
  function killFighter(f,byPlayer){
    f.alive=false; f.respawnT=14; f.animTimer=0; f.provoked=0; f.feud=null;
    f.flinchTimer=0; f.fallProg=0; f.fallVy=2.4+Math.random()*1.4; f.fallRoll=(Math.random()-0.5)*1.2; f.fallBounce=0;
    if(f.group){
      setAnim(f,'death',{once:true,force:true});
      f.hasDeathClip=!!(f.actions&&(f.actions['Death_A']||f.actions['Death_B']));
      f.hideTimer=f.hasDeathClip?1.4:1.35; // multi-axis tumble/bounce collapse
    }
    if(byPlayer) recoilSpring.addShake(0.32,0.035);
    lootBurst(f); // money bags, cash, hearts, REAL plushies burst out
    const blastPos=new THREE.Vector3(f.x,f.y+1,f.z);
    explosionFX(blastPos,2.6);
    if(streetProps) streetProps.applyExplosionShockwave(blastPos,4.2,state.fighters,drops,applyFighterImpulse);
    try{ if(window.__plushieDrop) window.__plushieDrop.killAt({x:f.x,y:f.y,z:f.z},f.faction.css); }catch(e){ logErr('plushieDrop.killAt',e); }
    try{ if(window.__cplDirector&&window.__cplDirector.onKill) window.__cplDirector.onKill(f,byPlayer); }catch(e){ logErr('director.onKill',e); }
    try{ if(window.__blockMemory&&window.__blockMemory.recordFall) window.__blockMemory.recordFall(f.x,f.z,f.faction?f.faction.color:0xff77cc,f.archetype==='captain'); }catch(e){}
    if(byPlayer){
      state.kills++; state.money+=35; state.heat=Math.min(5,state.heat+1); saveProg();
      showBanner('☠ KILL CONFIRMED  +$35');
      sfx('cash_register',1); mechSound('hit_marker',1);
      // his crew saw it: revenge cause, nearby same-faction provoked
      for(const o of state.fighters)
        if(o.alive&&o.faction.id===f.faction.id&&o.kind!=='civ'&&
           Math.hypot(o.x-f.x,o.z-f.z)<42){ o.provoked=Math.max(o.provoked,9); o.cause='revenge'; }
      const witness=state.fighters.find(o=>o.alive&&o.active&&o.faction.id===f.faction.id&&o.kind!=='civ');
      if(witness&&Math.random()<.7) bark(witness,'kill',3);
    } else if(Math.random()<.5) bark(f,'kill',2);
  }
  let hitmarkTimer=null;
  function damageFighter(f,dmg,byPlayer,hitPt,crit){
    if(!f.alive||f.kind==='civ') return false;
    if(inSafePos(f.x,f.z)) return false; // SAFE: nobody takes damage inside Pink
    const wasAlive=f.alive;
    f.hp-=dmg;
    if(f.hpBar) f.hpBar.scale.x=Math.max(0,f.hp/(f.maxHp||K.enemyHp));
    // Mass-scaled physics knockback velocity + stagger + flinch (replaces teleport nudge!)
    f.flinchTimer=0.22;
    if(byPlayer&&hitPt){
      const kx=f.x-player.position.x, kz=f.z-player.position.z;
      const force=Math.min(11,2.6+dmg*0.11);
      applyFighterImpulse(f,kx,kz,force);
    }
    if(byPlayer){ f.provoked=10; f.cause='revenge';
      hitmark.style.opacity=1; hitmark.style.color=f.hp<=0?'#ff3344':crit?'#ff8c1a':'#fff';
      hitmark.style.fontSize=f.hp<=0?'40px':'30px';
      clearTimeout(hitmarkTimer); hitmarkTimer=setTimeout(()=>hitmark.style.opacity=0,130);
      mechSound('hit_marker',.75);
      if(crit) recoilSpring.addShake(0.18,0.024);
      if(hitPt) damageNumber(hitPt,dmg,crit,f.hp<=0);
      if(f.hp>0&&Math.random()<.45) bark(f,'hurt',3);
    }
    if(f.hp<=0&&wasAlive) killFighter(f,byPlayer);
    else if(f.group&&f.actions&&(f.actions['Hit_A']||f.actions['Hit_B'])){
      setAnim(f,'hit',{once:true,force:true,layer:'upper'});
      f.animTimer=0.35;
    }
    return true;
  }
  function currentGun(){ return GUNS.find(g=>g.id===state.gun)||GUNS[0]; }
  // opts: {dir, point, targetF, heldRepeat, force} — desktop click/hold
  // passes point/targetF (shoot where pointed); touch FIRE / X pass none
  // (camera-forward + auto-aim cone). One authority either way.
  function playerShoot(opts={}){
    if(!state.started||window.__bp&&window.__bp.active) return false;
    const gun=currentGun(), now=performance.now();
    const rateMs=Math.max(40,gun.rate*(K.fireMs/170));
    if(!opts.force&&now-lastShotAt<rateMs-9) return false;      // real fire rate
    if(!gun.auto&&opts.heldRepeat) return false;              // semi: re-click
    if(now<state.reloadingUntil) return false;
    const a=ammoOf(gun);
    if(a.mag<=0){
      if(a.reserve>0){ startReload(); showToast('🔄 Reloading '+gun.name+'…',1100); }
      else { mechSound('empty_click',.9);
        if(now-dryToastAt>2400){ dryToastAt=now;
          showToast('🔫 DRY — buy ammo in your phone Gun Store, or addAmmo()',2400); } }
      return false;
    }
    a.mag--; state.shots++; lastShotAt=now; window.__aiming=1;
    lastGunfireAt=now; lastGunfirePos=player.position.clone();
    updateFireLabel();
    if(now-(playerShoot._savedAt||0)>2500){ playerShoot._savedAt=now; saveProg(); }
    gunSound(gun,1,0); // real mp3 + crack/body/tail, LOUD, limited
    try{ if(window.__citySound&&window.__citySound.playGunEcho) window.__citySound.playGunEcho(0); }catch(e){}
    try{ if(window.__soulNotesWorld){ window.__soulNotesWorld.triggerChimeScream(); window.__soulNotesWorld.scatterDominoes(); } }catch(e){}
    const from=camera.position.clone();
    const camDir=new THREE.Vector3(); camera.getWorldDirection(camDir);
    const muzzlePos=muzzleWorldOf(playerGun,
      from.clone().addScaledVector(camDir,1.2).add(new THREE.Vector3(0,-.3,0)));
    // aim direction: explicit desktop point/target beats camera-forward
    let baseDir=camDir.clone(), best=opts.targetF&&opts.targetF.alive?opts.targetF:null;
    if(best) baseDir=new THREE.Vector3(best.x,best.y+1.25,best.z).sub(muzzlePos).normalize();
    else if(opts.point) baseDir=opts.point.clone().sub(muzzlePos).normalize();
    else if(opts.dir) baseDir=opts.dir.clone().normalize();
    else { // touch/keyboard: auto-aim assist, closest in cone, wall-checked
      let bestAng=K.autoAim*Math.PI/180;
      for(const f of state.fighters){
        if(!f.alive||f.riding||!f.active||!f.group||f.kind==='civ'||f.kind==='ally') continue;
        if(inSafePos(f.x,f.z)) continue;
        const targetPt=new THREE.Vector3(f.x,f.y+1.25,f.z);
        const to=targetPt.clone().sub(from), d=to.length(); if(d>95) continue;
        const ang=camDir.angleTo(to.normalize());
        if(ang<bestAng&&!lineBlockedByCollider(muzzlePos,targetPt)){
          bestAng=ang; best=f; }
      }
      if(best) baseDir=new THREE.Vector3(best.x,best.y+1.25,best.z).sub(muzzlePos).normalize();
    }
    muzzleFlash(muzzlePos,baseDir,gun.cls); // flash+light+smoke+brass AT GUN TIP
    // spring-damped camera kick + bloom + physical weapon recoil
    const ads=adsHeld||!!opts.point||!!opts.targetF;
    bloom=Math.min(1,bloom+(gun.cls==='shotgun'||gun.cls==='sniper'||gun.cls==='rpg'?.34:
      gun.cls==='smg'||gun.cls==='lmg'?.09:.15)*(ads?.55:1));
    recoilSpring.kick(gun.cls,(gun.kick||1)*(ads?0.72:1));
    recoilPitch=recoilSpring.state.pitch;
    recoilYaw=recoilSpring.state.yaw;
    gunKick=Math.min(1,gunKick+.55*(gun.kick||1));
    window.__recoil={pitch:recoilSpring.state.pitch,yaw:recoilSpring.state.yaw,roll:recoilSpring.state.roll,bloom,shake:recoilSpring.state.shake};
    const dmgBase=gun.dmg*(K.damage/34);
    const spreadEff=gun.spread*(ads?.45:.8)*(1+bloom*5)+bloom*.016;
    const right=new THREE.Vector3().crossVectors(baseDir,new THREE.Vector3(0,1,0)).normalize();
    const up=new THREE.Vector3().crossVectors(right,baseDir).normalize();
    if(gun.boom){
      const rawEnd=best?new THREE.Vector3(best.x,best.y+1,best.z)
        :muzzlePos.clone().addScaledVector(baseDir,70);
      const wallHit=lineBlockedByCollider(muzzlePos,rawEnd);
      const end=wallHit||rawEnd;
      tracer(muzzlePos,end,0xffaa33);
      explosionFX(end,gun.boom);
      if(streetProps) streetProps.applyExplosionShockwave(end,gun.boom*1.45,state.fighters,drops,applyFighterImpulse);
      try{ if(window.__structuralPhysics) window.__structuralPhysics.applyDamageInRadius(end,gun.boom*1.6,90); }catch(e){}
      sfx('explosion',1,.9);
      for(const f of state.fighters){
        if(!f.alive||f.kind==='civ'||f.kind==='ally'||inSafePos(f.x,f.z)) continue;
        const d=Math.hypot(f.x-end.x,f.z-end.z);
        if(d<gun.boom) damageFighter(f,dmgBase*(1-d/(gun.boom*1.6)),true,
          new THREE.Vector3(f.x,f.y+1.4,f.z),false);
      }
      return true;
    }
    let hits=0,totalDmg=0;
    for(let p=0;p<gun.pellets;p++){
      const aimDir=baseDir.clone()
        .addScaledVector(right,(Math.random()-.5)*2*spreadEff)
        .addScaledVector(up,(Math.random()-.5)*2*spreadEff).normalize();
      const rawEnd=muzzlePos.clone().addScaledVector(aimDir,110);
      const wallHit=lineBlockedByCollider(muzzlePos,rawEnd);
      const maxD=wallHit?muzzlePos.distanceTo(wallHit):110;
      let hitF=null,hitDist=maxD,hitPt=wallHit||rawEnd;
      for(const f of state.fighters){
        if(!f.alive||f.riding||!f.active||!f.group||f.kind==='civ') continue;
        if(inSafePos(f.x,f.z)) continue; // cannot shoot into the safe block
        const center=new THREE.Vector3(f.x,f.y+1.15,f.z);
        const rel=center.clone().sub(muzzlePos);
        const proj=rel.dot(aimDir);
        if(proj<=0||proj>hitDist) continue;
        const perpSq=rel.lengthSq()-proj*proj;
        const hitRadius=gun.pellets>1?0.95:0.75;
        if(perpSq<=hitRadius*hitRadius){
          hitDist=proj; hitF=f;
          hitPt=muzzlePos.clone().addScaledVector(aimDir,proj);
        }
      }
      tracer(muzzlePos,hitPt,0xffdd55); // tracer FROM THE MUZZLE TIP
      if(hitF){
        hits++;
        const crit=hitPt.y>hitF.y+1.52; // headshot band
        let dmg=dmgBase*(crit?1.8:1);
        dmg*=gun.cls==='shotgun'?Math.max(.22,1-hitDist/48)
          :hitDist<20?1:Math.max(.45,1-(hitDist-20)/150); // range falloff
        totalDmg+=dmg;
        spawnSparks(hitPt,crit?0xff8c1a:0xffcc55,6,2.6);
        damageFighter(hitF,dmg,true,hitPt,crit);
      } else {
        spawnSparks(hitPt,0xffe9a8,3,1.8);
        if(streetProps){
          streetProps.hitPropsInRadius(hitPt,0.9,dmgBase,4.8);
          if(wallHit) streetProps.addDecal(hitPt,0.2,false);
        }
        try{ if(window.__structuralPhysics) window.__structuralPhysics.applyDamageInRadius(hitPt,1.4,dmgBase); }catch(e){}
      }
    }
    // gunfire provokes the victim's nearby crew + scares civilians
    if(best&&best.alive) for(const o of state.fighters)
      if(o.alive&&o.faction.id===best.faction.id&&o.kind!=='civ'&&
         Math.hypot(o.x-best.x,o.z-best.z)<36) o.provoked=Math.max(o.provoked,7);
    return true;
  }
  let firing=null;
  const stopFiring=()=>{ clearInterval(firing); firing=null; window.__aiming=0; };
  function startHoldFire(getOpts){
    stopFiring();
    let first=true;
    const pull=()=>{ playerShoot({...getOpts(),heldRepeat:!first}); first=false; };
    pull();
    firing=setInterval(pull,Math.max(40,currentGun().rate*(K.fireMs/170)));
  }
  function bindFireButton(){
    const btn=document.getElementById('fireBtn');
    if(!btn||btn.dataset.pgBound) return false;
    btn.dataset.pgBound='1';
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault(); e.stopPropagation();
      startHoldFire(()=>({}));
    });
    updateFireLabel();
    return true;
  }
  if(!bindFireButton()){
    const fbPoll=setInterval(()=>{ if(bindFireButton()) clearInterval(fbPoll); },250);
  }
  ['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,stopFiring,true));
  addEventListener('blur',stopFiring);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stopFiring(); });
  addEventListener('keydown',e=>{ if(e.code==='KeyX'&&!e.repeat) playerShoot(); });

  function hurtPlayer(dmg,fromX,fromZ){
    if(inSafe()) return; // SAFE: no damage inside the Pink block, period
    state.health-=dmg;
    recoilSpring.addShake(0.22,0.018);
    if(fromX!==undefined&&fromZ!==undefined)
      playerPhys.hitImpulse(fromX,fromZ,player.position.x,player.position.z,3.8+dmg*0.18);
    hurt.style.opacity=1; setTimeout(()=>hurt.style.opacity=0,260);
    if(state.health<=0){
      state.health=100; state.money=Math.max(0,state.money-60); state.heat=0;
      player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]); // wake outside city, un-aggroed
      state.fighters.forEach(f=>{ f.provoked=0; f.feud=null; });
      moveTarget=null; attackTarget=null;
      showBanner('🏠 YOU WENT DOWN — woke up outside the city (-$60)','#ff77cc');
      explosionFX(player.position.clone(),3);
      sfx('explosion',.8,.8);
    }
  }

  // ---------- creator assembler: recipe -> playable custom body ----------
  async function assembleSoul(recipe){
    if(!recipe||!recipe.slots){ showToast('🧬 Pick pieces in Soul Studio first'); return null; }
    showToast('🧬 Assembling your soul from real pieces…',6000);
    const group=new THREE.Group();
    const slots=['hair','head','torso','arms','legs','shoes','accessory'];
    let loaded=0; const used=[];
    for(const slot of slots){
      const sel=recipe.slots[slot];
      if(!sel) continue;
      const dir=DONOR_DIR[sel.character];
      if(!dir) continue;
      const url=assetBase+'creator/pieces/'+dir+'/'+slot+'.glb';
      try{
        const gltf=await loadGLB(url);
        group.add(gltf.scene); loaded++; used.push(sel.character+' '+slot);
      }catch(e){ console.warn('creator piece',url,e&&e.message); }
    }
    if(!loaded){ showToast('🧬 No pieces loaded — recipe needs filled slots'); return null; }
    scaleBodyTo(group,1.8);
    // right-hand anchor for the held gun (static pieces, no skeleton)
    const handAnchor=new THREE.Group();
    handAnchor.position.set(.42,1.28,.18); group.add(handAnchor);
    if(state.customBody&&state.customBody.group){ root.remove(state.customBody.group); disposeObj(state.customBody.group); }
    (window.__walkers||[]).forEach(w=>{ w.asPlayer=false; });
    state.customBody={group,handAnchor,used,phase:0};
    state.started=true; pickUI.style.display='none'; player.visible=false;
    root.add(group);
    attachPlayerGun();
    showBanner('🧬 YOUR SOUL, ASSEMBLED',' #2ee6c8'.trim());
    showToast('🧬 Playing as your custom soul: '+used.join(' · ')+'. Static pieces — procedural walk sway, gun in right hand.',6000);
    sfx('cash_register',.8);
    return state.customBody;
  }
  window.__assembleSoul=assembleSoul;
  // rig roster tap = real loader: spawn that rig body in front of player
  function spawnRig(name){
    const key=String(name||'').toLowerCase().replace(/\.glb$/,'');
    const ALIAS={rogue_hooded:'heroes/archer-rogue-hooded',skeleton_mage:'heroes/skeleton-mage',
      skeleton_rogue:'heroes/skeleton-archer',mage:'heroes/mage'};
    const all=RIGS_ELITE.concat(RIGS_MINION,RIGS_CIV);
    const id=ALIAS[key]||all.find(x=>x===key)||RIGS_HERO.find(x=>x===key);
    const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
    const px=player.position.x+dir.x*5, pz=player.position.z+dir.z*5;
    const fac={id:'rig',name:name||'Rig',color:0xffd700,css:'#ffd700'};
    const f=makeFighter(fac,px,0,pz,0,'fighter','Rig showcase');
    f.rigId=id||f.rigId; f.active=true; queueBuild(f);
    showToast(id?('🦴 '+(name||'Rig')+' body loading in front of you — real rig, real clips, gun in hand.'):('🦴 '+(name||'Rig')+' body not shipped yet — default fighter spawns instead.'),4000);
    return f;
  }
  window.__spawnRig=spawnRig;

  // ---------- per-frame: body, AI, fx, drops ------------------------------
  // inSafe()/inSafePos() defined with SAFE rect above (one authority)
  let last=performance.now(), facingSmooth=0, playerAimAmt=0;
  function angleLerp(a,b,t){
    let d=(b-a)%(Math.PI*2);
    if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2;
    return a+d*Math.min(1,t);
  }
  function playerBodyTick(dt,now){
    if(!state.started) return;
    const dx=player.position.x-lastPos.x, dz=player.position.z-lastPos.z;
    const speed=Math.hypot(dx,dz)/Math.max(dt,.001);
    lastPos.copy(player.position);
    const aiming=performance.now()-lastShotAt<900||window.__aiming||adsHeld||!!attackTarget;
    window.__shoulder=aiming?1:0;
    playerAimAmt+=((aiming?1:0)-playerAimAmt)*Math.min(1,dt*9);
    let targetFacing=facingSmooth;
    if(aiming){
      if(attackTarget&&attackTarget.alive)
        targetFacing=Math.atan2(attackTarget.x-player.position.x,
          attackTarget.z-player.position.z)+recoilYaw;
      else if(desktopAimPoint)
        targetFacing=Math.atan2(desktopAimPoint.x-player.position.x,
          desktopAimPoint.z-player.position.z)+recoilYaw;
      else { const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
        targetFacing=Math.atan2(dir.x,dir.z)+recoilYaw; }
    } else if(Math.hypot(dx,dz)>.004) targetFacing=Math.atan2(dx,dz);
    facingSmooth=angleLerp(facingSmooth,targetFacing,dt*10);
    facing=facingSmooth;
    if(state.customBody){
      const g=state.customBody.group;
      const bob=speed>.4?Math.abs(Math.sin(now/(speed>10?95:140)))*.09:0;
      g.position.set(player.position.x,Math.max(0,player.position.y-.9)+bob,player.position.z);
      g.rotation.y=facingSmooth;
      g.rotation.z=speed>.4?Math.sin(now/140)*.045:0;
      g.rotation.x=aiming?-.06:(speed>10?.1:speed>.4?.04:0);
      if(playerGun){ playerGun.position.set(0,gunKick*.035,-gunKick*.09);
        playerGun.rotation.x=-gunKick*.55; }
      player.visible=false;
      return;
    }
    if(state.picked<0) return;
    const w=walkerByIdx(state.picked);
    player.visible=false;
    if(!w) return;
    w.asPlayer=true;
    w.m.position.set(player.position.x,Math.max(0,player.position.y-.9),player.position.z);
    w.m.rotation.y=facingSmooth;
    // animation states from existing clips (Idle/Walk; run = Walk faster;
    // jump/fire = procedural, main-eight have no such clips — labeled)
    if(playerAnim.walkerIdx!==state.picked){
      playerAnim={state:'',upperState:'',actions:{},upperAction:null,mixer:w.mixer,walkerIdx:state.picked,currentAction:null};
      const clips=w.clips||(w.mixer&&w.mixer._actions?w.mixer._actions.map(a=>a.getClip()):[]);
      playerAnim.actions=makeActions(w.mixer,clips);
      // stop the old all-clips-at-once blend on the player body
      Object.values(playerAnim.actions).forEach(a=>{ if(a&&a.stop) a.stop(); });
    }
    const airborne=player.position.y>1.15;
    if(airborne) setAnim(playerAnim,'jump');
    else if(speed>10) setAnim(playerAnim,'run',{timeScale:1.9});
    else if(speed>.5) setAnim(playerAnim,'walk',{timeScale:Math.max(.7,speed/7)});
    else setAnim(playerAnim,'idle');
    if(playerAnim.currentAction&&speed>.5&&!airborne)
      playerAnim.currentAction.timeScale=speed>10?1.9:Math.max(.7,speed/7);
    const pGun=currentGun();
    const camAimDir=new THREE.Vector3(); camera.getWorldDirection(camAimDir);
    const aimPitch=Math.asin(Math.max(-0.8,Math.min(0.8,camAimDir.y)));
    aimPose(w.m,playerAimAmt,pGun.cls,aimPitch,playerGun,recoilSpring.state.gunBack,recoilSpring.state.gunLift,0);
    if(playerGun){ // gun kick + reload dip, in the hand
      const reloading=performance.now()<state.reloadingUntil;
      playerGun.position.set(0,gunKick*.035-(reloading?.09:0),-gunKick*.09-recoilSpring.state.gunBack);
      playerGun.rotation.x=-gunKick*.55-(reloading?.7:0)-recoilSpring.state.gunLift*0.4;
    }
    if(!playerGun||!playerGun.userData.real) attachPlayerGun();
  }
  function frame(now){
    requestAnimationFrame(frame);
    const rawDt=Math.min((now-last)/1000,.05); last=now;
    if(window.__bp&&window.__bp.active) return;
    // spring-damped recoil + micro screen shake + brief hitstop + player weight/landing dip
    const rs=recoilSpring.step(rawDt);
    const pp=playerPhys.step(player.position,rawDt);
    const dt=rs.hitstop>0?rawDt*0.18:rawDt;
    recoilPitch=rs.pitch; recoilYaw=rs.yaw;
    bloom=Math.max(0,bloom-rawDt*(window.__aiming?1.1:2.4));
    gunKick*=Math.pow(.0001,rawDt*3.2);
    // Apply micro shake + roll + landing dip delta onto camera.rotation (index.html owns pitch via window.__recoil.pitch * 0.35)
    const shX=(Math.random()-0.5)*rs.shake*0.022+pp.landDip*0.18;
    const shY=(Math.random()-0.5)*rs.shake*0.022;
    const shZ=(Math.random()-0.5)*rs.shake*0.016;
    const nextP=shX, nextY=rs.yaw+shY, nextR=rs.roll+shZ;
    camera.rotation.x+=nextP-_lastCamOff.p;
    camera.rotation.y+=nextY-_lastCamOff.y;
    camera.rotation.z+=nextR-_lastCamOff.r;
    _lastCamOff={p:nextP,y:nextY,r:nextR};
    window.__recoil={pitch:rs.pitch,yaw:rs.yaw,roll:rs.roll,bloom,shake:rs.shake};
    finishReloadIfDue(now);
    { const g=currentGun(),a=ammoOf(g); // auto-reload on empty
      if(state.started&&a.mag<=0&&a.reserve>0&&now-lastShotAt>320) startReload(); }
    state.heat=Math.max(0,state.heat-dt*.02);
    safeBadge.style.opacity=state.started&&inSafe()?1:0;
    window.__safeZone=inSafe();
    { const hot=!!(attackTarget&&attackTarget.alive);
      if(desktopMouse.inside) setCrosshair(desktopMouse.x,desktopMouse.y,6+bloom*36,hot);
      else setCrosshair(innerWidth/2,innerHeight/2,6+bloom*36,hot); }
    clickMoveTick(dt,now);
    fxTick(dt,now);
    dropsTick(dt,now);
    if(streetProps) streetProps.step(dt);
    playerBodyTick(dt,now);
    for(const c of state.cars){
      c.group.visible=player.position.distanceTo(c.group.position)<K.streamR+40;
      if(!c.group.visible) continue;
      c.t+=dt*c.dir*.55;
      if(c.t>3.4)c.dir=-1; if(c.t<0)c.dir=1;
      c.group.position.x=14+c.t*13;
      c.group.position.z=-30-Math.sin(c.t*2)*1.6;
      c.group.rotation.y=c.dir>0?Math.PI/2:-Math.PI/2;
      c.wheels.forEach(w=>w.rotation.x+=dt*7*c.dir);
    }
    raidTick(dt);
    const p=player.position;
    for(const f of state.fighters){
      if(!f.alive){
        f.respawnT-=dt;
        if(f.group&&!f.hasDeathClip&&f.hideTimer>0){
          // Multi-axis pseudo-ragdoll death tumble + bounce on ground
          f.fallProg=Math.min(1,(f.fallProg||0)+dt*2.8);
          f.fallVy=(f.fallVy||0)-13.5*dt;
          let py=f.group.position.y+f.fallVy*dt;
          if(py<=f.y-0.14){
            py=f.y-0.14;
            if((f.fallBounce||0)<2){ f.fallVy=-f.fallVy*0.32; f.fallBounce=(f.fallBounce||0)+1; }
            else f.fallVy=0;
          }
          f.group.position.y=py;
          f.group.rotation.x=Math.sin(f.fallProg*Math.PI/2)*(Math.PI/2);
          f.group.rotation.z=(f.fallRoll||0)*f.fallProg;
        }
        if(f.hideTimer>0){ f.hideTimer-=dt; if(f.hideTimer<=0&&f.group&&!f.alive) f.group.visible=false; }
        if(f.mixer) f.mixer.update(dt);
        if(f.respawnT<=0&&!f.riding){
          // Phase 1: captured blocks stop respawning enemy guards forever!
          if(f.kind!=='civ'&&f.kind!=='ally'&&window.__cplDirector&&window.__cplDirector.isBlockCaptured(f.district)){
            f.respawnT=10; continue;
          }
          f.alive=true; f.hp=f.kind==='ally'?140:(f.maxHp||K.enemyHp); f.hideTimer=0; f.animTimer=0; f.fallProg=0; f.flinchTimer=0; f.fallBounce=0;
          if(f.kind==='ally'){ f.x=p.x+(Math.random()-.5)*4; f.y=0; f.z=p.z+(Math.random()-.5)*4; }
          else { f.x=f.home[0]; f.y=f.home[1]; f.z=f.home[2]; }
          if(f.group){ f.group.position.set(f.x,f.y,f.z); f.group.rotation.x=0; f.group.rotation.z=0; f.group.visible=true; }
          if(f.hpBar) f.hpBar.scale.x=1;
          f.animState=''; clearUpperAnim(f); }
        continue;
      }
      if(f.flinchTimer>0) f.flinchTimer=Math.max(0,f.flinchTimer-dt);
      stepFighterPhysics(f,dt,inSafePos,null);
      if(f.animTimer>0){ f.animTimer-=dt; if(f.animTimer<=0) f.animState=''; }
      if(f.riding||!f.active||!f.group) continue;
      const dP=Math.hypot(p.x-f.x,p.z-f.z);
      if(f.mixer) f.mixer.update(dt);
      if(f.hpBar){ // hpBar null for civilians — the old spawn crash, guarded
        f.group.children.forEach(ch=>{ if(ch.userData.hpPlane)
          ch.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z)-f.group.rotation.y; });
      }
      // ---- who fights whom, and WHY (not instant player aggro) ----
      // Friendly (Pink/Facets/showcase): never aggro unless shot.
      // Police: only provoked or player heat (kills) up. Hostile crews:
      // provoked, or player deep in their turf (<24). Everyone else:
      // faction-vs-faction over f.cause (turf/money/robbery/revenge).
      // SAFE: player inside Pink = untargetable; targets inside Pink =
      // untargetable; enemies never enter the rect (movement clamp below).
      let tx=null,tz=null,targetF=null,wantPlayer=false;
      if(f.kind==='ally'){
        let bd=32;
        for(const o of state.fighters){
          if(o===f||!o.alive||o.riding||!o.active||!o.group||o.kind==='civ'||o.kind==='ally'||o.faction.id==='pink'||inSafePos(o.x,o.z)) continue;
          const d=Math.hypot(o.x-f.x,o.z-f.z);
          if(d<bd){ bd=d; targetF=o; }
        }
        if(targetF){ tx=targetF.x; tz=targetF.z; }
        else if(dP>6){ tx=p.x+Math.cos(f.phase)*3.5; tz=p.z+Math.sin(f.phase)*3.5; }
        else { tx=f.x; tz=f.z; }
      }
      const playerSafe=inSafe();
      const following=f.followerUntil>now;
      if(f.kind!=='civ'&&f.kind!=='ally'&&state.started&&!playerSafe&&!following){
        const hostile=!FRIENDLY.has(f.faction.id)&&f.faction.id!=='police';
        if(f.provoked>0&&dP<52) wantPlayer=true;
        else if(f.faction.id==='police'&&state.heat>0.6&&dP<42) wantPlayer=true;
        else if(hostile&&dP<24) wantPlayer=true; // standing on their turf
        if(wantPlayer){ tx=p.x; tz=p.z; }
      }
      if(!wantPlayer&&f.kind!=='civ'&&f.kind!=='ally'){
        if(f.feud&&f.feud.alive&&!f.feud.riding&&
           Math.hypot(f.feud.x-f.x,f.feud.z-f.z)<75&&!inSafePos(f.feud.x,f.feud.z))
          targetF=f.feud;
        else {
          let bd=following?46:36; // rivals only engage close — no world war
          for(const o of state.fighters){
            if(o===f||!o.alive||o.riding||!o.active||!o.group||o.kind==='civ') continue;
            if(o.faction.id===f.faction.id||inSafePos(o.x,o.z)) continue;
            if(following&&FRIENDLY.has(o.faction.id)&&o.provoked<=0) continue;
            const d=Math.hypot(o.x-f.x,o.z-f.z);
            if(d<bd){ bd=d; targetF=o; }
          }
        }
        if(targetF){ tx=targetF.x; tz=targetF.z;
          // fight-start cause label, throttled, only if player can hear it
          if(dP<70&&now-f._fightToastAt>26000&&Math.hypot(tx-f.x,tz-f.z)<34){
            f._fightToastAt=now;
            showToast('⚔️ '+f.faction.name+' vs '+targetF.faction.name+' — '+
              f.cause+' fight in '+f.district,3400);
            bark(f,'combat',2);
          }
        }
      }
      f.provoked=Math.max(0,f.provoked-dt);
      // flee: hurt fighters + civilians near gunfire run for safety
      const gunfireNear=lastGunfirePos&&now-lastGunfireAt<2600&&
        Math.hypot(lastGunfirePos.x-f.x,lastGunfirePos.z-f.z)<26;
      const fleeing=(f.kind==='civ'&&gunfireNear&&!inSafePos(f.x,f.z))||
        (f.kind!=='civ'&&f.faction.id!=='police'&&f.hp<K.enemyHp*.26&&
         (wantPlayer||targetF)&&f.fleeUntil>now);
      if(f.kind!=='civ'&&f.hp<K.enemyHp*.26&&f.fleeUntil<=now&&Math.random()<dt*.25){
        f.fleeUntil=now+5200; if(dP<40) bark(f,'flee',3);
      }
      if(fleeing){
        const away=wantPlayer?p:(targetF||p);
        tx=f.x+(f.x-away.x)*2; tz=f.z+(f.z-away.z)*2;
        if(f.kind==='civ'&&Math.random()<dt*.3) bark(f,'flee',2);
      } else if(following){
        const a=f.phase, gx=p.x+Math.sin(a)*3.2, gz=p.z+Math.cos(a)*3.2;
        if(!targetF){ tx=gx; tz=gz; }
      } else if(tx===null){
        tx=f.home[0]+Math.sin(now/2400+f.phase)*3; tz=f.home[2]+Math.cos(now/2900+f.phase)*3;
      }
      const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);
      const targetRot=Math.atan2(dx,dz);
      f.group.rotation.y=angleLerp(f.group.rotation.y,targetRot,dt*7);
      let moving=false;
      const stopD=fleeing?0:(wantPlayer||targetF)?11:1.2;
      if(d>stopD&&!(f.staggerTimer>0)){
        const roleSp=(f.craft&&f.craft.speedMult)||1;
        const sp=(fleeing?5.6:following?6.4:3.4)*roleSp*dt;
        let nx=f.x+dx/d*sp, nz=f.z+dz/d*sp;
        // SAFE clamp: enemies never enter Pink (slide along the edge)
        if(f.kind!=='civ'&&f.district!=='Rig showcase'&&inSafePos(nx,nz)&&!inSafePos(f.x,f.z)){
          if(!inSafePos(nx,f.z)) nz=f.z;
          else if(!inSafePos(f.x,nz)) nx=f.x;
          else { nx=f.x; nz=f.z; }
        }
        moving=Math.hypot(nx-f.x,nz-f.z)>.001;
        f.x=nx; f.z=nz;
      }
      f.group.position.set(f.x,f.y,f.z);
      if(f.leanBack>0) f.group.rotation.x=-f.leanBack;
      else if(f.group.rotation.x<0&&f.alive) f.group.rotation.x*=Math.pow(.001,dt*3);
      // ambient barks by situation (market/safe/idle/recruit), earshot only
      f.barkT-=dt;
      if(f.barkT<=0){ f.barkT=9+Math.random()*26;
        if(state.started&&dP<38&&!wantPlayer&&!targetF&&Math.random()<.55){
          const sit=inSafePos(f.x,f.z)||playerSafe?'safe'
            :f.district==='Market Row'?'market'
            :(f.kind!=='civ'&&FRIENDLY.has(f.faction.id)&&dP<14)?'recruit':'idle';
          bark(f,sit,1);
        }
      }
      // layered animation: legs walk/run independently while upper body aims/shoots!
      const inCombat=f.kind!=='civ'&&!fleeing&&d<36&&(wantPlayer||targetF);
      f.aimAmt+=((inCombat?1:0)-f.aimAmt)*Math.min(1,dt*8);
      if(moving) setAnim(f,(fleeing||d>26)?'run':'walk',{timeScale:(f.craft&&f.craft.animRate)||1});
      else if(inCombat&&f.rigReal&&f.animTimer<=0) setAnim(f,'aim',{layer:'upper'});
      else setAnim(f,'idle');
      if(inCombat&&f.animTimer<=0) setAnim(f,'aim',{layer:'upper'});
      else if(!inCombat&&f.animTimer<=0&&f.upperState) clearUpperAnim(f);
      const fgunObj=GUNS.find(g=>g.id===f.gunId)||GUNS[0];
      const fFlinch=f.flinchTimer>0?f.flinchTimer/0.22:0;
      // Expand character-rig two-hand pipeline to ALL combat bodies (main eight + rigged elites/heroes!)
      if(f.kind!=='civ'&&f.bodyObj){
        if(f.bodyObj.updateMatrixWorld) f.bodyObj.updateMatrixWorld(true);
        const effAim=f.rigReal?Math.max(0.35,f.aimAmt)*0.65:f.aimAmt;
        aimPose(f.bodyObj,effAim,fgunObj.cls,0,f.gunWrap,f.gunKick*0.07,f.gunKick*0.12,fFlinch);
      }
      if(f.gunWrap){ f.gunKick*=Math.pow(.0001,dt*3.2);
        f.gunWrap.position.set(0,f.gunKick*.03,-f.gunKick*.08);
        f.gunWrap.rotation.x=-f.gunKick*.5; }
      f.fireT-=dt*K.aggression;
      const range=wantPlayer?34:30;
      if(f.kind!=='civ'&&!fleeing&&f.fireT<=0&&d<range&&(wantPlayer||targetF)){
        if(wantPlayer&&playerSafe){ f.fireT=.6; } // SAFE: hold fire, always
        else if(targetF&&inSafePos(targetF.x,targetF.z)){ f.fireT=.6; }
        else {
          const ty=wantPlayer?p.y+.4:(targetF?targetF.y+1.25:1.25);
          const mz=muzzleWorldOf(f.gunWrap,new THREE.Vector3(f.x,f.y+1.3,f.z));
          const aimEnd=new THREE.Vector3(tx+(Math.random()-.5)*1.4,ty,tz+(Math.random()-.5)*1.4);
          const wallBlock=lineBlockedByCollider(mz,aimEnd);
          f.fireT=.9+Math.random()*.9;
          setAnim(f,'shoot',{once:true,force:true,layer:'upper'});
          f.animTimer=0.42; f.gunKick=Math.min(1,f.gunKick+.6);
          const fwd=new THREE.Vector3(Math.sin(f.group.rotation.y),0,Math.cos(f.group.rotation.y));
          const fgun=GUNS.find(g=>g.id===f.gunId)||GUNS[0];
          muzzleFlash(mz,fwd,fgun.cls);
          tracer(mz,wallBlock||aimEnd,f.faction.color);
          spawnSparks(wallBlock||aimEnd,f.faction.color,4,2.2);
          if(dP<95){ gunSound(fgun,.8,dP); // distance falloff + darkening
            lastGunfireAt=now; lastGunfirePos=new THREE.Vector3(f.x,f.y,f.z); }
          if(Math.random()<.16) bark(f,'combat',2);
          if(!wallBlock){
            const hitProb=Math.max(0.1,Math.min(0.55,0.58-d*0.012));
            if(wantPlayer){ if(Math.random()<hitProb) hurtPlayer(K.enemyDmg,f.x,f.z); }
            else if(targetF&&Math.random()<hitProb){
              damageFighter(targetF,11,false);
              if(targetF.alive&&Math.random()<.3) bark(targetF,'hurt',2);
              if(targetF.alive){ targetF.feud=f; targetF.cause=f.cause; }
            }
          }
        }
      }
    }
  }
  requestAnimationFrame(frame);


  // ---------- DESKTOP: mouse point-and-click + keys (Pope Dec 31) -------
  // Click ground = walk there. Click enemy = attack (walk into range,
  // then shoot). Hold on ground >350ms = fire toward the pointed spot.
  // Drag (>7px fast) = drag-look (index owns yaw/pitch) — click cancels.
  // Crosshair follows mouse; right-hold = ADS. WASD/arrows cancel
  // click-move (index movement untouched: WASD/Shift-run/Space-jump and
  // scroll zoom are EXACTLY as Pope graded them — not modified here).
  // Touch pointers are ignored completely: joystick/FIRE/phone untouched.
  // Clicks on UI/phone/buttons never reach here (canvas-target only).
  let moveTarget=null, attackTarget=null, desktopAimPoint=null;
  const desktopMouse={x:innerWidth/2,y:innerHeight/2,inside:false};
  const moveMarker=new THREE.Mesh(new THREE.TorusGeometry(.7,.06,8,28),
    new THREE.MeshBasicMaterial({color:0x00ffcc,transparent:true,opacity:0}));
  moveMarker.rotation.x=Math.PI/2; moveMarker.visible=false; root.add(moveMarker);
  let moveMarkerUntil=0, stuckT=0, lastMovePos=null;
  function setMoveTarget(pt){
    moveTarget={x:pt.x,z:pt.z}; stuckT=0; lastMovePos=player.position.clone();
    moveMarker.position.set(pt.x,Math.max(.12,player.position.y-.78),pt.z);
    moveMarker.visible=true; moveMarkerUntil=performance.now()+2600;
  }
  function clickMoveTick(dt,now){
    if(moveMarker.visible){
      moveMarker.material.opacity=Math.max(0,Math.min(.95,(moveMarkerUntil-now)/900));
      const sc=1+Math.sin(now/160)*.12; moveMarker.scale.set(sc,sc,sc);
      if(now>moveMarkerUntil) moveMarker.visible=false;
    }
    // attack target: close to shooting range, then hold position
    if(attackTarget){
      if(!attackTarget.alive||attackTarget.riding) attackTarget=null;
      else {
        const d=Math.hypot(attackTarget.x-player.position.x,attackTarget.z-player.position.z);
        if(d>27) moveTarget={x:attackTarget.x,z:attackTarget.z};
        else if(moveTarget&&Math.hypot(moveTarget.x-attackTarget.x,moveTarget.z-attackTarget.z)<3)
          moveTarget=null;
      }
    }
    if(!moveTarget||!state.started) return;
    const dx=moveTarget.x-player.position.x, dz=moveTarget.z-player.position.z;
    const d=Math.hypot(dx,dz);
    if(d<1.15){ moveTarget=null; return; }
    const run=keysDown.ShiftLeft||keysDown.ShiftRight;
    const sp=(run?16:8)*(K.speed||1)*dt;
    player.position.x+=dx/d*Math.min(sp,d);
    player.position.z+=dz/d*Math.min(sp,d);
    player.position.x=Math.max(-4500,Math.min(4500,player.position.x));
    player.position.z=Math.max(-4500,Math.min(4500,player.position.z));
    // same collider footprint push-out index applies to WASD movement
    if(player.position.y<5.9&&Array.isArray(window.__colliders))
      for(const b of window.__colliders){
        const hw=(b.w||4)/2+.7, hd=(b.d||4)/2+.7;
        const cx=player.position.x-b.x, cz=player.position.z-b.z;
        if(Math.abs(cx)<hw&&Math.abs(cz)<hd){
          const px=hw-Math.abs(cx), pz=hd-Math.abs(cz);
          if(px<pz) player.position.x+=cx>=0?px:-px;
          else player.position.z+=cz>=0?pz:-pz;
        }
      }
    // stuck on a wall: give up quietly instead of grinding forever
    if(lastMovePos&&player.position.distanceTo(lastMovePos)<dt*1.2){
      stuckT+=dt; if(stuckT>.7){ moveTarget=null; stuckT=0; }
    } else stuckT=0;
    lastMovePos=player.position.clone();
  }
  const keysDown={};
  const raycaster=new THREE.Raycaster();
  function pointerRay(e){
    const ndc=new THREE.Vector2((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1);
    raycaster.setFromCamera(ndc,camera);
    return raycaster.ray;
  }
  function pickEnemy(e){
    // screen-space pick: nearest active fighter within 46px of the click
    let bestF=null,bestPx=46;
    const v=new THREE.Vector3();
    for(const f of state.fighters){
      if(!f.alive||f.riding||!f.active||!f.group||f.kind==='civ') continue;
      if(inSafePos(f.x,f.z)) continue;
      if(Math.hypot(f.x-player.position.x,f.z-player.position.z)>130) continue;
      v.set(f.x,f.y+1.2,f.z).project(camera);
      if(v.z>1) continue;
      const px=Math.hypot((v.x*.5+.5)*innerWidth-e.clientX,(-v.y*.5+.5)*innerHeight-e.clientY);
      if(px<bestPx){ bestPx=px; bestF=f; }
    }
    return bestF;
  }
  function groundPoint(e){
    const ray=pointerRay(e);
    const planeY=player.position.y-.9; // ground under the player (city/void)
    if(Math.abs(ray.direction.y)<1e-4) return null;
    const t=(planeY-ray.origin.y)/ray.direction.y;
    if(t<0||t>600) return null;
    return ray.origin.clone().addScaledVector(ray.direction,t);
  }
  const isUIEvent=e=>{ const t=e.target;
    return !t||t!==renderer.domElement||
      (t.closest&&t.closest('button,#pce-phone,input,select,textarea,a')); };
  let mouseDown=null, holdFireTimer=null;
  renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('pointermove',e=>{
    if(e.pointerType==='touch') return;
    desktopMouse.x=e.clientX; desktopMouse.y=e.clientY;
    desktopMouse.inside=!isUIEvent(e); // crosshair hides over phone/UI
    if(mouseDown&&!mouseDown.dragging&&
       Math.hypot(e.clientX-mouseDown.x,e.clientY-mouseDown.y)>7&&
       performance.now()-mouseDown.at<300){
      mouseDown.dragging=true; // drag-look: index rotates camera, click dies
      clearTimeout(holdFireTimer); stopFiring();
      if(mouseDown.wasGround) moveTarget=null;
    }
    if(mouseDown&&mouseDown.firingGround){
      const pt=groundPoint(e); if(pt) desktopAimPoint=pt;
    }
  });
  renderer.domElement.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||!state.started||isUIEvent(e)) return;
    if(pickUI.style.display!=='none') return;
    if(e.button===2){ adsHeld=true; return; }        // right-hold = ADS
    if(e.button!==0) return;
    unlockAudio();
    const enemy=pickEnemy(e);
    const pt=enemy?null:groundPoint(e);
    mouseDown={x:e.clientX,y:e.clientY,at:performance.now(),dragging:false,
      enemy,point:pt,wasGround:!!pt,firingGround:false};
    if(enemy){ // click enemy = attack now, hold = keep shooting him
      attackTarget=enemy; desktopAimPoint=new THREE.Vector3(enemy.x,enemy.y+1.25,enemy.z);
      startHoldFire(()=>({targetF:attackTarget}));
    } else if(pt){ // click ground = walk there; HOLD = fire at the spot
      attackTarget=null; setMoveTarget(pt); desktopAimPoint=pt;
      holdFireTimer=setTimeout(()=>{
        if(mouseDown&&!mouseDown.dragging){
          mouseDown.firingGround=true; moveTarget=null; // hold = shoot, not walk
          startHoldFire(()=>({point:desktopAimPoint}));
        }
      },350);
    }
  });
  addEventListener('pointerup',e=>{
    if(e.pointerType==='touch') return;
    if(e.button===2){ adsHeld=false; return; }
    if(e.button!==0) return;
    clearTimeout(holdFireTimer);
    if(mouseDown&&mouseDown.enemy&&!mouseDown.dragging) stopFiring();
    if(mouseDown&&mouseDown.firingGround) stopFiring();
    mouseDown=null;
  });
  addEventListener('pointercancel',()=>{ adsHeld=false; mouseDown=null; });
  document.addEventListener('mouseleave',()=>{ desktopMouse.inside=false; });
  function interact(){
    if(!state.started) return;
    let bestF=null,bd=5;
    for(const f of state.fighters){
      if(!f.alive||f.riding||!f.active) continue;
      const d=Math.hypot(f.x-player.position.x,f.z-player.position.z);
      if(d<bd){ bd=d; bestF=f; }
    }
    if(!bestF){ showToast('👋 Nobody close — walk up to somebody and press E',1800); return; }
    if(bestF.kind!=='civ'&&FRIENDLY.has(bestF.faction.id)){
      bestF.followerUntil=performance.now()+90000; bestF.provoked=0;
      bark(bestF,'recruit',3);
      showToast('🤝 '+bestF.faction.name+' rides with you for 90s — they shoot your enemies',3000);
    } else if(bestF.kind==='civ'){
      bark(bestF,bestF.district==='Market Row'?'market':inSafe()?'safe':'idle',3);
    } else {
      bark(bestF,'combat',3);
      showToast('⚠️ '+bestF.faction.name+' — '+bestF.cause+' in '+bestF.district+
        '. Friendly crews (Pink/Facets) can be recruited with E.',3000);
    }
  }
  addEventListener('keydown',e=>{
    keysDown[e.code]=true;
    if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))
      moveTarget=null; // WASD/arrows cancel click-to-move (index moves you)
    if(e.repeat) return;
    if(e.code==='KeyR'){ if(startReload()) showToast('🔄 Reloading…',900);
      else if(ammoOf(currentGun()).reserve<=0) showToast('🔫 No reserve ammo — buy in phone Gun Store',2000); }
    else if(e.code==='KeyE') interact();
    else if(e.code==='Escape'){
      const phone=document.getElementById('pce-phone');
      if(phone) phone.classList.remove('pce-open');
      moveTarget=null; attackTarget=null; adsHeld=false; stopFiring();
    }
    else if(/^Digit[1-9]$/.test(e.code)){
      const owned=GUNS.filter(g=>state.owned.includes(g.id));
      const g=owned[+e.code.slice(5)-1];
      if(g) equipGun(g.id);
      else showToast('🔫 No gun in slot '+e.code.slice(5)+' — owned: '+
        owned.map(x=>x.name).join(', '),2200);
    }
  });
  addEventListener('keyup',e=>{ keysDown[e.code]=false; });
  // periodic faction feud: a cause-labeled fight starts somewhere near-ish
  setInterval(()=>{
    if(!state.started||document.hidden) return;
    const cands=state.fighters.filter(f=>f.alive&&f.active&&f.kind!=='civ'&&
      !FRIENDLY.has(f.faction.id)&&f.faction.id!=='police'&&!inSafePos(f.x,f.z));
    if(cands.length<2) return;
    const a=cands[Math.floor(Math.random()*cands.length)];
    let rival=null,bd=70;
    for(const o of cands){ if(o===a||o.faction.id===a.faction.id) continue;
      const d=Math.hypot(o.x-a.x,o.z-a.z); if(d<bd){ bd=d; rival=o; } }
    if(!rival) return;
    a.cause=CAUSES[Math.floor(Math.random()*CAUSES.length)];
    a.feud=rival; rival.feud=a; rival.cause=a.cause;
    const dP=Math.hypot(player.position.x-a.x,player.position.z-a.z);
    if(dP<110) showToast('⚔️ '+a.faction.name+' vs '+rival.faction.name+' — '+
      a.cause+' fight in '+a.district,3600);
  },26000);
  // phone gun-store ammo purchases feed the reserve (buy flow end-to-end)
  let lastStoreReserve=null;
  setInterval(()=>{
    try{ const G=window.__gunStore&&window.__gunStore.G;
      if(!G||typeof G.state.reserve!=='number') return;
      if(lastStoreReserve===null){ lastStoreReserve=G.state.reserve; return; }
      const delta=G.state.reserve-lastStoreReserve;
      lastStoreReserve=G.state.reserve;
      if(delta>0){ addAmmo(delta); showToast('🧰 +'+delta+' ammo in reserve',1600); }
    }catch(e){ logErr('storeAmmoFeed',e); }
  },600);

  // ---------- phone DEBUG + GUNS apps -------------------------------------
  function installDebugApp(){
    const phone=document.getElementById('pce-phone');
    if(!phone||phone.querySelector('[data-app="debug"]')) return;
    const apps=phone.querySelector('#pce-ph-apps');
    const btn=document.createElement('button'); btn.className='pce-app'; btn.dataset.app='debug';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ffd700,#ff2e88)">🛠</i>Debug';
    apps.insertBefore(btn,apps.firstChild);
    const page=document.createElement('div'); page.className='pce-ph-page'; page.dataset.page='debug';
    page.innerHTML='<div class="pce-ph-sec">🛠 DEBUG — LIVE CONSTANTS</div><div id="pg-debug"></div>'+
      '<div class="pce-ph-sec">🔫 YOUR MADE GUNS — TAP = IN YOUR HAND</div><div id="pg-guns"></div>'+
      '<div class="pce-ph-sec">👑 SWITCH CHARACTER</div><div id="pg-switch"></div>'+
      '<div id="pg-status" style="color:#ffd7ea;font:700 14px system-ui;padding:8px"></div>';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    btn.addEventListener('click',()=>{
      phone.querySelector('#pce-ph-home').style.display='none';
      phone.querySelector('#pce-ph-appview').style.display='block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg=>
        pg.classList.toggle('pce-on',pg.dataset.page==='debug'));
      phone.querySelector('#pce-ph-pagetitle').textContent='🛠 Debug — constants + guns';
      drawStatus(); drawGuns();
    });
    const host=page.querySelector('#pg-debug');
    const sliders=[
      ['bloom','Neon glow (bloom)',0,.8,.01,v=>{ if(window.__cplComposer)window.__cplComposer.bloomPass.strength=v; }],
      ['exposure','Brightness (exposure)',.3,1.2,.01,v=>{ renderer.toneMappingExposure=v; }],
      ['damage','Your gun damage',5,120,1],
      ['enemyDmg','Enemy damage to you',0,30,1],
      ['aggression','Enemy aggression',.2,3,.1],
      ['autoAim','Auto-aim cone (deg)',2,30,1],
      ['fireMs','Fire rate (ms/shot, Glock base)',60,500,10],
      ['enemyHp','Enemy HP',30,300,10],
      ['volume','Gun sound volume (LOUD)',0,1.6,.05],
      ['speed','Move speed ×',.4,2.4,.05,v=>{ window.__popeSpeed=v; }],
      ['streamR','Streaming radius (load distance)',40,220,5],
      ['activeCap','Max active NPCs near you',4,48,1],
    ];
    sliders.forEach(([key,label,min,max,step,apply])=>{
      const row=document.createElement('div');
      row.style.cssText='padding:10px 4px;color:#fff;font:800 15px system-ui';
      row.innerHTML=label+' <span style="color:#ffd700"></span><br>';
      const input=document.createElement('input');
      input.type='range'; input.min=min; input.max=max; input.step=step; input.value=K[key];
      input.style.cssText='width:100%;height:36px';
      const val=row.querySelector('span'); val.textContent=K[key];
      input.oninput=()=>{ K[key]=+input.value; val.textContent=input.value;
        if(apply)apply(K[key]); saveK(); };
      row.appendChild(input); host.appendChild(row);
      if(apply)apply(K[key]);
    });
    function drawGuns(){
      const gh=page.querySelector('#pg-guns'); gh.innerHTML='';
      GUNS.forEach(g=>{
        const b=document.createElement('button');
        const loaded=!!gunTemplates[g.id], owned=state.owned.includes(g.id);
        const a=ammoOf(g);
        b.textContent=(state.gun===g.id?'✓ IN HAND · ':owned?'owned · ':'🛒 $'+g.price+' · ')+
          g.name+' · dmg '+g.dmg+' · mag '+g.mag+(owned?' · ammo '+a.mag+'/'+a.reserve:'')+
          (loaded?'':' · loading…');
        b.style.cssText='display:block;width:100%;margin:6px 0;padding:13px;border-radius:12px;border:2px solid '+(state.gun===g.id?'#ffd700':owned?'#2ee6c8':'#ff2e88')+';background:rgba(8,40,36,.9);color:#fff;font:900 15px system-ui;text-align:left';
        b.onclick=()=>{ const r=owned?equipGun(g.id):buyGun(g.id);
          drawGuns(); drawStatus();
          if(r&&r.ok) phone.classList.remove('pce-open'); };
        gh.appendChild(b);
      });
      const ammoBtn=document.createElement('button');
      ammoBtn.textContent='🧰 Buy ammo +60 for '+currentGun().name+' — $90 (you have $'+state.money+')';
      ammoBtn.style.cssText='display:block;width:100%;margin:10px 0;padding:13px;border-radius:12px;border:2px solid #ffd700;background:rgba(60,44,8,.9);color:#fff;font:900 15px system-ui;text-align:left';
      ammoBtn.onclick=()=>{
        let paid=false;
        if(wallet) paid=wallet.spend(90,'playable.buyAmmo');
        else if(state.money>=90){ state.money-=90; paid=true; }
        if(paid){ addAmmo(60); sfx('cash_register',.9); }
        else showToast('💸 Ammo is $90 — you have $'+state.money,2400);
        drawGuns(); drawStatus();
      };
      gh.appendChild(ammoBtn);
    }
    const sw=page.querySelector('#pg-switch');
    NAMES.forEach((n,i)=>{
      const b=document.createElement('button'); b.textContent=n;
      b.style.cssText='display:block;width:100%;margin:6px 0;padding:13px;border-radius:12px;border:2px solid #ff77cc;background:rgba(60,8,44,.9);color:#fff;font:900 16px system-ui';
      b.onclick=()=>{ pick(i,true); phone.classList.remove('pce-open'); };
      sw.appendChild(b);
    });
    const gfxBtn=document.createElement('button');
    const syncGfxBtn=()=>{ const on=!(window.__aaaGfx&&!window.__aaaGfx.enabled); gfxBtn.textContent='✨ AAA Graphics: '+(on?'ON (tap for Classic)':'CLASSIC (tap for AAA)'); };
    gfxBtn.style.cssText='display:block;width:100%;margin:8px 0;padding:12px;border-radius:12px;border:2px solid #2ee6c8;background:rgba(12,38,48,.92);color:#fff;font:900 14px system-ui';
    gfxBtn.onclick=()=>{ if(window.__aaaGfx){ const on=window.__aaaGfx.toggle(); syncGfxBtn(); showToast(on?'✨ AAA Graphics ON — PBR textures, shadows & neon reflections!':'Classic Graphics ON',2000); } };
    syncGfxBtn();
    page.appendChild(gfxBtn);
    const resetBtn=document.createElement('button');
    resetBtn.textContent='♻ Reset Wallet & Progress';
    resetBtn.style.cssText='display:block;width:100%;margin:8px 0;padding:12px;border-radius:12px;border:2px solid #ff5566;background:rgba(70,10,20,.9);color:#fff;font:900 14px system-ui';
    resetBtn.onclick=()=>{
      if(wallet) wallet.reset(); else state.money=222;
      state.kills=0; supply=0; saveProg(); if(window.__cplDirector&&window.__cplDirector.reset)window.__cplDirector.reset(); drawStatus();
      showToast('♻ Wallet reset to $2000 & progress cleared',2000);
    };
    page.appendChild(resetBtn);
    function drawStatus(){
      const eng=window.__cplEngine?window.__cplEngine.health():null;
      const errLine=eng?(' · 🛠 ticks '+eng.tickCount+' · colliders '+eng.colliders+' · errors '+eng.errorCount):'';
      page.querySelector('#pg-status').textContent=
        '❤️ '+Math.round(state.health)+' · 💲 $'+state.money+(wallet?' (unified)':'')+' · ☠ kills '+state.kills+
        ' · 🧸 supply '+supply+' · drops '+drops.length+
        ' · gun '+currentGun().name+(playerGun&&playerGun.userData.real?' (real GLB in hand)':' (loading)')+
        ' · guns loaded '+state.gunsLoaded.length+'/23 · rigs loaded '+state.rigsLoaded.length+
        ' · active NPCs '+state.fighters.filter(f=>f.active).length+'/'+state.fighters.length+' (cap '+K.activeCap+', stream '+K.streamR+')'+
        ' · ships '+state.ships.length+' · raids landed '+state.raids+errLine;
    }
    setInterval(()=>{ if(page.classList.contains('pce-on')){ drawStatus(); } },1200);
  }
  const dbgPoll=setInterval(()=>{
    if(document.getElementById('pce-phone')){ clearInterval(dbgPoll); installDebugApp(); }
  },700);

  function consumeSupply(n){
    const amt=Math.floor(Number(n)||0);
    if(amt<=0||supply<amt) return false;
    supply-=amt; saveProg(); return true;
  }
  function addSupply(n){
    const amt=Math.floor(Number(n)||0);
    if(amt<=0) return supply;
    supply+=amt; saveProg(); return supply;
  }
  function spawnAlly(label='Crew Ally'){
    const fac=CITY_FACTIONS.find(f=>f.id==='pink')||{id:'pink',name:'Pink Cloud',color:0xff2e88,css:'#ff2e88'};
    const ang=Math.random()*Math.PI*2;
    const ax=player.position.x+Math.cos(ang)*3.8, az=player.position.z+Math.sin(ang)*3.8;
    const f=makeFighter(fac,ax,0,az,Math.floor(Math.random()*8),'ally','Pink Cloud');
    f.hp=140; f.gunId='m4'; f.active=true; queueBuild(f);
    showToast('🪖 '+label+' joined your squad!',2200);
    return f;
  }

    window.__playable={state,K,pick,shoot:playerShoot,equipGun,buyGun,addAmmo,spawnAlly,consumeSupply,addSupply,
    reload:startReload,getState,spawnRig,assembleSoul,
    spawnAll:()=>spawnAll(),distribution,activeCount:()=>state.fighters.filter(f=>f.active).length,
    GUNS,RIGS:{elite:RIGS_ELITE,hero:RIGS_HERO,minion:RIGS_MINION,civ:RIGS_CIV},
    gunTemplates,rigTemplates,get supply(){return supply;},drops,
    npcLines:NPC_LINES,bark,inSafe};
  // phone / world-life API (Pope buy-weapons flow + state getter)
  window.__playableApp={
    version:'v3-combat',equipGun,buyGun,addAmmo,reload:startReload,
    get state(){ return getState(); },getState,
    owned:()=>[...state.owned],guns:GUNS.map(g=>({id:g.id,name:g.name,price:g.price,
      dmg:g.dmg,mag:g.mag,cls:g.cls,owned:state.owned.includes(g.id)})),
    distribution,npcLineCount:NPC_LINES.total,npcLinesPerSit:NPC_LINES.perSit,
    setMoveTarget:(x,z)=>setMoveTarget({x,z}),
    clearTargets:()=>{ moveTarget=null; attackTarget=null; },
    interact,inSafe,
  };
  updateFireLabel();
  return window.__playable;
}
