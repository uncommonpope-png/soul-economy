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

const NAMES=['Mendie','Honey Blossom','Blackbunny','Drippy','Spike Pink Poison','Jester','Listen','Tag'];
let savedK={};
try{ savedK=JSON.parse(localStorage.getItem('pope-constants')||'{}')||{}; }catch(e){ savedK={}; }
const K=Object.assign({bloom:.22,exposure:.62,damage:34,enemyDmg:6,aggression:1,autoAim:14,fireMs:170,enemyHp:100,volume:.8,speed:1,streamR:95,activeCap:18},savedK);
const saveK=()=>{ try{localStorage.setItem('pope-constants',JSON.stringify(K));}catch(e){} };
window.__popeSpeed=K.speed;

// ---- 23 made guns: real GLBs, barrel +X in file, Muzzle node in file ----
const GUNS=[
 {id:'glock',name:'Glock',file:'guns/glock.glb',dmg:34,rate:170,pellets:1,snd:'glock_shot'},
 {id:'beretta',name:'Beretta',file:'guns/beretta.glb',dmg:30,rate:160,pellets:1,snd:'glock_shot'},
 {id:'revolver',name:'Revolver',file:'guns/revolver.glb',dmg:55,rate:340,pellets:1,snd:'ar_shot'},
 {id:'gold-1911',name:'Gold 1911',file:'guns/gold-1911.glb',dmg:55,rate:300,pellets:1,snd:'ar_shot'},
 {id:'tec9',name:'Tec-9',file:'guns/tec9.glb',dmg:16,rate:80,pellets:1,snd:'glock_shot'},
 {id:'vector',name:'Vector',file:'guns/vector.glb',dmg:18,rate:72,pellets:1,snd:'glock_shot'},
 {id:'mp5',name:'MP5',file:'guns/mp5.glb',dmg:20,rate:90,pellets:1,snd:'ar_shot'},
 {id:'shotgun',name:'Shotgun',file:'guns/shotgun.glb',dmg:11,rate:850,pellets:6,snd:'explosion'},
 {id:'scar',name:'SCAR',file:'guns/scar.glb',dmg:38,rate:130,pellets:1,snd:'ar_shot'},
 {id:'fal',name:'FAL',file:'guns/fal.glb',dmg:42,rate:150,pellets:1,snd:'ar_shot'},
 {id:'lmg',name:'LMG',file:'guns/lmg.glb',dmg:22,rate:85,pellets:1,snd:'ar_shot'},
 {id:'ak47',name:'AK-47',file:'rifles/ak47.glb',dmg:36,rate:110,pellets:1,snd:'ar_shot'},
 {id:'m4',name:'M4',file:'rifles/m4.glb',dmg:32,rate:95,pellets:1,snd:'ar_shot'},
 {id:'hk416',name:'HK416',file:'rifles/hk416.glb',dmg:34,rate:95,pellets:1,snd:'ar_shot'},
 {id:'svd',name:'Dragunov SVD',file:'rifles/svd.glb',dmg:80,rate:700,pellets:1,snd:'ar_shot'},
 {id:'uzi',name:'Uzi',file:'guns/uzi.glb',dmg:17,rate:70,pellets:1,snd:'glock_shot'},
 {id:'p90',name:'P90',file:'guns/p90.glb',dmg:19,rate:80,pellets:1,snd:'glock_shot'},
 {id:'mp7',name:'MP7',file:'guns/mp7.glb',dmg:18,rate:75,pellets:1,snd:'glock_shot'},
 {id:'thompson',name:'Thompson',file:'guns/thompson.glb',dmg:24,rate:100,pellets:1,snd:'ar_shot'},
 {id:'barrett-50',name:'Barrett .50',file:'guns/barrett-50.glb',dmg:120,rate:1100,pellets:1,snd:'explosion'},
 {id:'aa12',name:'AA-12',file:'guns/aa12.glb',dmg:14,rate:350,pellets:5,snd:'explosion'},
 {id:'rpg7',name:'RPG-7',file:'guns/rpg7.glb',dmg:150,rate:1400,pellets:1,snd:'explosion',boom:6},
 {id:'minigun',name:'Minigun',file:'guns/minigun.glb',dmg:14,rate:45,pellets:1,snd:'ar_shot'},
];
// ---- cloned CC0 rigs USED as population (curated shipped set) ----
const RIGS_ELITE=['barbarian','knight','rogue','skeleton_minion','skeleton_warrior'];
const RIGS_HERO=['heroes/mage','heroes/archer-rogue-hooded','heroes/skeleton-mage','heroes/skeleton-archer'];
const RIGS_MINION=['minion-a01','minion-a02','minion-b01','minion-b02','minion-c01','minion-c02','minion-d01','minion-d02'];
const RIGS_CIV=['crowd_spectator_man_blue_tshirt','crowd_spectator_woman_pink_tshirt','crowd_spectator_man_red_shirt_cap','crowd_spectator_woman_purple_jacket','crowd_spectator_old_man_straw_hat','crowd_spectator_old_woman_headscarf','crowd_worker_man_light_blue_shirt','crowd_marshal_man_orange_vest','crowd_mechanic_woman_orange_overalls','crowd_spectator_man_navy_suit_tie','crowd_spectator_woman_green_polo','crowd_spectator_man_white_tshirt_beard','farmer_bento','mentor_zelia','radio_host_lu','team_boss_rosa'];
const HAND_NAMES=['handslot.r','hand.R','HandR','hand_R','hand.r','RightArm','Mao_D','R_Hand','hand_r'];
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

export function installPlayableGame(ctx){
  const {THREE,scene,camera,renderer,player}=ctx;
  if(window.__playable) return window.__playable;
  const root=new THREE.Group(); scene.add(root);
  const SPAWN=[0,.9,165];
  const logErr=(scope,e)=>{ if(window.__cplLogError) window.__cplLogError('playable:'+scope,e); else console.warn('[playable:'+scope+']',e); };
  const wallet=window.__cplWallet||null;
  let savedProg={};
  try{ savedProg=JSON.parse(localStorage.getItem('cpl-progress-v1')||'{}')||{}; }catch(e){ logErr('progress.load',e); }
  const saveProg=()=>{ try{ localStorage.setItem('cpl-progress-v1',JSON.stringify({kills:state.kills,gun:state.gun,supply,updatedAt:Date.now()})); }catch(e){ logErr('progress.save',e); } };
  const state={picked:-1,kills:savedProg.kills||0,health:100,money:wallet?wallet.get():222,started:false,fighters:[],ships:[],cars:[],raids:0,spawn:SPAWN,built:0,
    gun:(GUNS.some(g=>g.id===savedProg.gun)?savedProg.gun:'glock'),gunsLoaded:[],rigsLoaded:[],customBody:null,shots:0};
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
  function unlockAudio(){ sfx('cash_register',.5);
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
    showToast('👑 You are '+NAMES[i]+' — outside the city, looking north at it. Walk in: Market Row, then Pink Cloud (only safe block). Factions hold turf all over the city.');
    sfx('character_bark',.8);
    attachPlayerGun();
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

  function findHand(obj){
    let found=null;
    obj.traverse(o=>{ if(!found&&HAND_NAMES.includes(o.name)) found=o; });
    return found;
  }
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
  function attachGunToHand(hand,gunId,factionColor){
    if(!hand) return null;
    const old=hand.children.find(c=>c.userData&&c.userData.heldGun);
    if(old){ hand.remove(old); disposeObj(old); }
    const wrap=new THREE.Group(); wrap.userData.heldGun=true;
    hand.updateWorldMatrix(true,false);
    const ws=new THREE.Vector3(); hand.getWorldScale(ws);
    const inv=1/Math.max(.0001,(Math.abs(ws.x)+Math.abs(ws.y)+Math.abs(ws.z))/3);
    wrap.scale.setScalar(inv);
    let gunObj,real=false;
    if(gunTemplates[gunId]){ gunObj=gunTemplates[gunId].clone(true); real=true;
      gunObj.rotation.y=-Math.PI/2; // +X barrel -> +Z forward
      // grip socket at origin-ish in file; nudge so grip sits in palm
      gunObj.position.set(0,-.02,-.02);
    } else { gunObj=proceduralGun(factionColor||0xff2e88); }
    wrap.add(gunObj);
    hand.add(wrap);
    wrap.userData.gunObj=gunObj; wrap.userData.real=real; wrap.userData.gunId=gunId;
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
  function equipGun(idOrName){
    const g=GUNS.find(x=>x.id===idOrName||x.name.toLowerCase()===String(idOrName).toLowerCase());
    if(!g) return null;
    state.gun=g.id;
    saveProg();
    attachPlayerGun();
    showToast('🔫 In hand: '+g.name+(gunTemplates[g.id]?'':' (loading real GLB…)'),2200);
    return g;
  }
  window.__equipGun=equipGun;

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
  function muzzleFlash(pos,dir){
    const f=fx.flashes[flashIdx++%fx.flashes.length];
    f.g.position.copy(pos);
    f.g.lookAt(pos.clone().add(dir));
    f.g.rotation.z=Math.random()*Math.PI;
    const s=.8+Math.random()*.7; f.g.scale.set(s,s,s);
    f.g.visible=true; f.until=performance.now()+55;
    flashLight.position.copy(pos); flashLight.intensity=60;
    spawnSmoke(pos,dir); ejectBrass(pos,dir);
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
  function tracer(from,to,color){
    const geo=new THREE.BufferGeometry().setFromPoints([from.clone(),to.clone()]);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity:.95}));
    root.add(line); fx.tracers.push({line,until:performance.now()+90});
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
    for(let i=fx.tracers.length-1;i>=0;i--)
      if(now>fx.tracers[i].until){ root.remove(fx.tracers[i].line); disposeObj(fx.tracers[i].line); fx.tracers.splice(i,1); }
  }

  // ---------- way better gun sounds: layered crack/body/tail per class ---
  // Pope: "way better gun sounds. They need to be louder." WebAudio synth
  // layers (no file dependency): transient crack (filtered noise burst),
  // body thump (sine drop), tail (decaying noise echo), per gun class.
  // Master gain boosted; phone volume slider still controls it.
  let audioCtx=null, masterGain=null;
  function ensureAudio(){
    if(audioCtx) { if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{}); return true; }
    try{ audioCtx=new (window.AudioContext||window.webkitAudioContext)();
      const comp=audioCtx.createDynamicsCompressor();
      comp.threshold.value=-14; comp.ratio.value=5;
      masterGain=audioCtx.createGain(); masterGain.gain.value=1.7; // LOUDER
      masterGain.connect(comp); comp.connect(audioCtx.destination);
      return true;
    }catch(e){ return false; }
  }
  const GUN_SOUND={ // crack Hz, body Hz, tail sec, gain
    pistol:{crack:3200,body:150,tail:.16,gain:1.0},
    smg:{crack:3800,body:170,tail:.11,gain:.92},
    rifle:{crack:2600,body:110,tail:.3,gain:1.25},
    shotgun:{crack:1500,body:75,tail:.5,gain:1.6},
    heavy:{crack:1100,body:55,tail:.85,gain:1.9},
  };
  function gunClass(g){
    if(['glock','beretta','revolver','gold-1911'].includes(g.id)) return 'pistol';
    if(['tec9','vector','mp5','uzi','p90','mp7','thompson'].includes(g.id)) return 'smg';
    if(['shotgun','aa12'].includes(g.id)) return 'shotgun';
    if(['barrett-50','rpg7','minigun','lmg'].includes(g.id)) return 'heavy';
    return 'rifle';
  }
  function gunSound(g,vol=1,dist=0){
    if(!ensureAudio()){ sfx(g.snd,vol); return; }
    const t=audioCtx.currentTime, spec=GUN_SOUND[gunClass(g)];
    const distGain=1/(1+dist*.045);
    const out=audioCtx.createGain();
    out.gain.value=spec.gain*vol*distGain*Math.max(.05,K.volume);
    out.connect(masterGain);
    // crack: short highpassed noise transient
    const dur=.09, buf=audioCtx.createBuffer(1,audioCtx.sampleRate*dur,audioCtx.sampleRate);
    const ch=buf.getChannelData(0);
    for(let i=0;i<ch.length;i++) ch[i]=(Math.random()*2-1)*Math.pow(1-i/ch.length,1.6);
    const crack=audioCtx.createBufferSource(); crack.buffer=buf;
    const hp=audioCtx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=spec.crack*.45;
    const cg=audioCtx.createGain(); cg.gain.setValueAtTime(1.5,t); cg.gain.exponentialRampToValueAtTime(.001,t+dur);
    crack.connect(hp); hp.connect(cg); cg.connect(out); crack.start(t);
    // body: low sine thump dropping fast
    const osc=audioCtx.createOscillator(); osc.type='sine';
    osc.frequency.setValueAtTime(spec.body*2.1,t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(34,spec.body*.55),t+.14);
    const og=audioCtx.createGain(); og.gain.setValueAtTime(1.35,t);
    og.gain.exponentialRampToValueAtTime(.001,t+.22);
    osc.connect(og); og.connect(out); osc.start(t); osc.stop(t+.26);
    // tail: lowpassed noise decay (room/world echo)
    const tdur=spec.tail, tbuf=audioCtx.createBuffer(1,audioCtx.sampleRate*tdur,audioCtx.sampleRate);
    const tch=tbuf.getChannelData(0);
    for(let i=0;i<tch.length;i++) tch[i]=(Math.random()*2-1)*Math.pow(1-i/tch.length,2.2);
    const tail=audioCtx.createBufferSource(); tail.buffer=tbuf;
    const lp=audioCtx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=spec.crack*.8;
    const tg=audioCtx.createGain(); tg.gain.setValueAtTime(.55,t+.012);
    tg.gain.exponentialRampToValueAtTime(.001,t+tdur);
    tail.connect(lp); lp.connect(tg); tg.connect(out); tail.start(t+.012);
    // mechanical click
    const clk=audioCtx.createOscillator(); clk.type='square'; clk.frequency.value=2400;
    const kg=audioCtx.createGain(); kg.gain.setValueAtTime(.12,t+.03);
    kg.gain.exponentialRampToValueAtTime(.001,t+.06);
    clk.connect(kg); kg.connect(out); clk.start(t+.03); clk.stop(t+.07);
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
        d.vy-=11*dt;
        d.mesh.position.x+=d.vx*dt; d.mesh.position.z+=d.vz*dt;
        d.mesh.position.y+=d.vy*dt;
        if(d.mesh.position.y<=d.y+.15){ d.mesh.position.y=d.y+.15; d.landed=true; }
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

  // ---------- animation state machine ----------
  function makeActions(mixer,clips){
    const actions={};
    (clips||[]).forEach(c=>{ actions[c.name]=mixer.clipAction(c); });
    return actions;
  }
  function setAnim(holder,stateName,opts={}){
    if(!holder||!holder.actions) return;
    if(holder.animState===stateName&&!opts.force) return;
    const names=CLIPMAP[stateName]||[stateName];
    let action=null,clipName=null;
    for(const n of names){ if(holder.actions[n]){ action=holder.actions[n]; clipName=n; break; } }
    if(!action) return;
    const prev=holder.currentAction;
    action.reset();
    action.setLoop(opts.once?THREE.LoopOnce:THREE.LoopRepeat,opts.once?1:Infinity);
    action.clampWhenFinished=!!opts.once;
    action.timeScale=opts.timeScale||1;
    action.fadeIn(.16); action.play();
    if(prev&&prev!==action) prev.fadeOut(.16);
    holder.currentAction=action; holder.animState=stateName; holder.clipName=clipName;
  }
  // procedural aim pose for main-eight (Idle/Walk/Wave only — labeled):
  // rotate right upper arm + forearm forward so the held gun points at aim.
  function aimPose(body,amount){
    if(!body) return;
    body.traverse(o=>{
      if(o.name==='upper_arm.R'||o.name==='UpperArmR'||o.name==='upper_arm_R'){ o.rotation.x=-1.25*amount; }
      if(o.name==='forearm.R'||o.name==='ForearmR'||o.name==='forearm_R'){ o.rotation.x=-.25*amount; }
      if(o.name==='upper_arm.L'||o.name==='UpperArmL'||o.name==='upper_arm_L'){ o.rotation.x=-.95*amount; o.rotation.z=.35*amount; }
    });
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
      rigId=(seq%2?RIGS_HERO[seq%RIGS_HERO.length]:RIGS_ELITE[seq%RIGS_ELITE.length]);
    else if(seq%3===0) rigId=RIGS_ELITE[seq%RIGS_ELITE.length];
    else if(seq%5===0) rigId=RIGS_MINION[seq%RIGS_MINION.length];
    const gunPool=GUNS.filter(g=>!['rpg7','barrett-50'].includes(g.id));
    const f={faction,group:null,mixer:null,actions:null,animState:'',currentAction:null,hpBar:null,
      x,y,z,home:[x,y,z],hp:K.enemyHp,alive:true,fireT:Math.random()*1.4,provoked:0,respawnT:0,
      phase:Math.random()*9,riding:null,walkerIdx,kind,district,active:false,queued:false,animTimer:0,hideTimer:0,
      fallback:false,rigId,rigReal:false,gunId:gunPool[seq%gunPool.length].id,gunWrap:null,gunReal:false,seq};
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
    const hand=findHand(f.group);
    if(hand){ f.gunWrap=attachGunToHand(hand,f.gunId,f.faction.color);
      f.gunReal=!!(f.gunWrap&&f.gunWrap.userData.real); return; }
    // no hand bone found: shoulder-height mount on body group (still a real
    // made gun, never a black box)
    const mount=new THREE.Group(); mount.position.set(.34,1.32,.18); f.group.add(mount);
    f.gunWrap=attachGunToHand(mount,f.gunId,f.faction.color);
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
      scaleBodyTo(body,f.rigId.startsWith('minion-')?1.25:1.78);
      mixer=new THREE.AnimationMixer(body);
      actions=makeActions(mixer,rig.animations);
      f.rigReal=true; f.bodyObj=body;
    } else {
      const src=walkerByIdx(f.walkerIdx%8);
      if(src){
        const body=SkeletonUtils.clone(src.m);
        body.position.set(0,0,0); body.rotation.set(0,0,0);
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
      const vest=new THREE.Mesh(new THREE.BoxGeometry(.62,.72,.4),
        new THREE.MeshStandardMaterial({color:faction.color,emissive:faction.color,emissiveIntensity:.3,roughness:.5,transparent:true,opacity:.82}));
      vest.position.set(0,1.15,0); g.add(vest);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.85,.07,8,28),
        new THREE.MeshBasicMaterial({color:faction.color}));
      ring.rotation.x=Math.PI/2; ring.position.y=.06; g.add(ring);
      const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.13),new THREE.MeshBasicMaterial({color:0x220011,side:THREE.DoubleSide}));
      hpBg.position.y=2.15; hpBg.userData.hpPlane=true; g.add(hpBg);
      const hpBar=new THREE.Mesh(new THREE.PlaneGeometry(1.04,.09),new THREE.MeshBasicMaterial({color:faction.color,side:THREE.DoubleSide}));
      hpBar.position.set(0,2.15,.01); hpBar.userData.hpPlane=true; g.add(hpBar);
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
    return {total:state.fighters.length,active:state.fighters.filter(f=>f.active).length,
      built:state.built,ships:state.ships.length,cars:state.cars.length,by,
      gunsLoaded:state.gunsLoaded.length,rigsLoaded:state.rigsLoaded.length,
      gunInHand:state.gun,gunReal:!!(playerGun&&playerGun.userData.real),supply,drops:drops.length};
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
  function killFighter(f,byPlayer){
    f.alive=false; f.respawnT=14; f.animTimer=0;
    if(f.group){ setAnim(f,'death',{once:true,force:true});
      if(!f.actions||!f.actions['Death_A']){ f.group.visible=false; f.hideTimer=0; }
      else f.hideTimer=1.4; }
    lootBurst(f); // money bags, cash, hearts, REAL plushies burst out
    explosionFX(new THREE.Vector3(f.x,f.y+1,f.z),2.6);
    try{ if(window.__plushieDrop) window.__plushieDrop.killAt({x:f.x,y:f.y,z:f.z},f.faction.css); }catch(e){ logErr('plushieDrop.killAt',e); }
    try{ if(window.__cplDirector&&window.__cplDirector.onKill) window.__cplDirector.onKill(f,byPlayer); }catch(e){ logErr('director.onKill',e); }
    if(byPlayer){
      state.kills++; state.money+=35; saveProg();
      showBanner('☠ KILL CONFIRMED  +$35');
      sfx('cash_register',1); sfx('hit_marker',1,1.3);
      setTimeout(()=>sfx('soldier_bark',.7),180);
    }
  }
  let hitmarkTimer=null;
  function damageFighter(f,dmg,byPlayer){
    if(!f.alive) return;
    f.hp-=dmg;
    if(f.hpBar) f.hpBar.scale.x=Math.max(0,f.hp/K.enemyHp);
    if(byPlayer){ f.provoked=10;
      hitmark.style.opacity=1; clearTimeout(hitmarkTimer); hitmarkTimer=setTimeout(()=>hitmark.style.opacity=0,120);
      sfx('hit_marker',.8);
    }
    if(f.hp<=0) killFighter(f,byPlayer);
    else if(f.group&&f.actions&&(f.actions['Hit_A']||f.actions['Hit_B'])){
      setAnim(f,'hit',{once:true,force:true});
      f.animTimer=0.35;
    }
  }
  function currentGun(){ return GUNS.find(g=>g.id===state.gun)||GUNS[0]; }
  function playerShoot(){
    if(!state.started||window.__bp&&window.__bp.active) return;
    // ammo honored: the one gate every pull goes through
    if(window.__ammoGate){
      const gate=window.__ammoGate();
      const btn=document.getElementById('fireBtn');
      if(btn&&gate.label) btn.textContent=gate.label;
      if(!gate.ok){ if(gate.dry) showToast('🔫 Dry — buy ammo in your phone gun store',1800);
        else if(gate.reloaded) showToast('🔄 Reloaded',1100); return; }
    }
    const gun=currentGun();
    state.shots++; lastShotAt=performance.now();
    window.__aiming=1;
    gunSound(gun,1,0); // layered crack/body/tail, LOUD
    const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
    const from=camera.position.clone();
    const muzzlePos=muzzleWorldOf(playerGun,from.clone().addScaledVector(dir,1.2).add(new THREE.Vector3(0,-.3,0)));
    muzzleFlash(muzzlePos,dir);
    // auto-aim assist: closest visible enemy inside cone AND not blocked by a wall
    let best=null,bestAng=K.autoAim*Math.PI/180,bestDist=90;
    for(const f of state.fighters){
      if(!f.alive||f.riding||!f.active||!f.group||f.kind==='civ'||f.kind==='ally') continue;
      const targetPt=new THREE.Vector3(f.x,f.y+1.25,f.z);
      const to=targetPt.clone().sub(from);
      const d=to.length(); if(d>90) continue;
      const ang=dir.angleTo(to.normalize());
      if(ang<bestAng&&!lineBlockedByCollider(muzzlePos,targetPt)){
        bestAng=ang; best=f; bestDist=d;
      }
    }
    const dmg=gun.dmg*(K.damage/34);
    if(gun.boom){
      const rawEnd=best?new THREE.Vector3(best.x,best.y+1,best.z):from.clone().addScaledVector(dir,60);
      const wallHit=lineBlockedByCollider(muzzlePos,rawEnd);
      const end=wallHit||rawEnd;
      tracer(muzzlePos,end,0xffaa33);
      explosionFX(end,gun.boom);
      sfx('explosion',1,.9);
      for(const f of state.fighters){
        if(!f.alive||f.kind==='civ'||f.kind==='ally') continue;
        const d=Math.hypot(f.x-end.x,f.z-end.z);
        if(d<gun.boom) damageFighter(f,dmg*(1-d/(gun.boom*1.6)),true);
      }
      return;
    }
    let hits=0;
    for(let p=0;p<gun.pellets;p++){
      const spread=gun.pellets>1?.055:.004;
      const aimDir=best?new THREE.Vector3(best.x,best.y+1.25,best.z).sub(muzzlePos).normalize():dir.clone();
      aimDir.x+=(Math.random()-.5)*spread*2; aimDir.y+=(Math.random()-.5)*spread*2; aimDir.z+=(Math.random()-.5)*spread*2;
      aimDir.normalize();
      const rawEnd=muzzlePos.clone().addScaledVector(aimDir,90);
      const wallHit=lineBlockedByCollider(muzzlePos,rawEnd);
      const maxD=wallHit?muzzlePos.distanceTo(wallHit):90;
      let hitF=null, hitDist=maxD, hitPt=wallHit||rawEnd;
      for(const f of state.fighters){
        if(!f.alive||f.riding||!f.active||!f.group||f.kind==='civ'||f.kind==='ally') continue;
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
      tracer(muzzlePos,hitPt,0xffdd55);
      if(hitF){
        hits++;
        spawnSparks(hitPt,0xffcc55,6,2.6);
        damageFighter(hitF,dmg,true);
      } else {
        spawnSparks(hitPt,0xffe9a8,3,1.8);
      }
    }
    if(hits>0&&best&&best.alive) showToast('💥 Hit '+best.faction.name+' ×'+hits+' · HP '+Math.max(0,Math.round(best.hp)),1200);
  }
  let firing=null;
  const stopFiring=()=>{ clearInterval(firing); firing=null; window.__aiming=0; };
  function bindFireButton(){
    const btn=document.getElementById('fireBtn');
    if(!btn||btn.dataset.pgBound) return false;
    btn.dataset.pgBound='1';
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault(); e.stopPropagation();
      playerShoot();
      clearInterval(firing);
      firing=setInterval(playerShoot,Math.max(40,currentGun().rate*(K.fireMs/170)));
    });
    return true;
  }
  if(!bindFireButton()){
    const fbPoll=setInterval(()=>{ if(bindFireButton()) clearInterval(fbPoll); },250);
  }
  ['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,stopFiring,true));
  addEventListener('blur',stopFiring);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stopFiring(); });
  addEventListener('keydown',e=>{ if(e.code==='KeyX'&&!e.repeat) playerShoot(); });

  function hurtPlayer(dmg){
    state.health-=dmg;
    hurt.style.opacity=1; setTimeout(()=>hurt.style.opacity=0,260);
    if(state.health<=0){
      state.health=100; state.money=Math.max(0,state.money-60);
      player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]);
      state.fighters.forEach(f=>f.provoked=0);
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
    const all=RIGS_ELITE.concat(RIGS_MINION,RIGS_CIV);
    const id=all.find(x=>x===key||x.includes(key))||
      RIGS_HERO.find(x=>x.endsWith(key));
    const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
    const px=player.position.x+dir.x*5, pz=player.position.z+dir.z*5;
    const fac={id:'rig',name:name||'Rig',color:0xffd700,css:'#ffd700'};
    const f=makeFighter(fac,px,0,pz,0,'fighter','Rig showcase');
    f.rigId=id||f.rigId; f.active=true; queueBuild(f);
    showToast('🦴 '+(name||'Rig')+' body loading in front of you — real rig, real clips, gun in hand.',4000);
    return f;
  }
  window.__spawnRig=spawnRig;

  // ---------- per-frame: body, AI, fx, drops ------------------------------
  const inSafe=()=>Math.abs(player.position.x)<16&&player.position.z>-38&&player.position.z<20;
  let last=performance.now(), facingSmooth=0;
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
    const aiming=performance.now()-lastShotAt<900||window.__aiming;
    window.__shoulder=aiming?1:0;
    let targetFacing=facingSmooth;
    if(aiming){
      const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
      targetFacing=Math.atan2(dir.x,dir.z);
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
      playerAnim={state:'',actions:{},mixer:w.mixer,walkerIdx:state.picked,currentAction:null};
      const clips=w.clips||(w.mixer&&w.mixer._actions?w.mixer._actions.map(a=>a.getClip()):[]);
      clips.forEach(c=>{ playerAnim.actions[c.name]=w.mixer.clipAction(c); });
      // stop the old all-clips-at-once blend on the player body
      Object.values(playerAnim.actions).forEach(a=>a.stop());
    }
    const airborne=player.position.y>1.15;
    if(airborne) setAnim(playerAnim,'jump');
    else if(speed>10) setAnim(playerAnim,'run',{timeScale:1.9});
    else if(speed>.5) setAnim(playerAnim,'walk',{timeScale:Math.max(.7,speed/7)});
    else setAnim(playerAnim,'idle');
    if(playerAnim.currentAction&&speed>.5&&!airborne)
      playerAnim.currentAction.timeScale=speed>10?1.9:Math.max(.7,speed/7);
    aimPose(w.m,aiming?1:0);
    if(!playerGun||!playerGun.userData.real) attachPlayerGun();
  }
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min((now-last)/1000,.05); last=now;
    if(window.__bp&&window.__bp.active) return;
    fxTick(dt,now);
    dropsTick(dt,now);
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
        if(f.hideTimer>0){ f.hideTimer-=dt; if(f.hideTimer<=0&&f.group&&!f.alive) f.group.visible=false; }
        if(f.mixer) f.mixer.update(dt);
        if(f.respawnT<=0&&!f.riding){
          // Phase 1: captured blocks stop respawning enemy guards forever!
          if(f.kind!=='civ'&&f.kind!=='ally'&&window.__cplDirector&&window.__cplDirector.isBlockCaptured(f.district)){
            f.respawnT=10; continue;
          }
          f.alive=true; f.hp=f.kind==='ally'?140:K.enemyHp; f.hideTimer=0; f.animTimer=0;
          if(f.kind==='ally'){ f.x=p.x+(Math.random()-.5)*4; f.y=0; f.z=p.z+(Math.random()-.5)*4; }
          else { f.x=f.home[0]; f.y=f.home[1]; f.z=f.home[2]; }
          if(f.group){ f.group.position.set(f.x,f.y,f.z); f.group.visible=true; }
          if(f.hpBar) f.hpBar.scale.x=1;
          f.animState=''; }
        continue;
      }
      if(f.animTimer>0){ f.animTimer-=dt; if(f.animTimer<=0) f.animState=''; }
      if(f.riding||!f.active||!f.group) continue;
      const dP=Math.hypot(p.x-f.x,p.z-f.z);
      if(f.mixer) f.mixer.update(dt);
      if(f.hpBar){ // hpBar null for civilians — the old spawn crash, guarded
        f.group.children.forEach(ch=>{ if(ch.userData.hpPlane)
          ch.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z)-f.group.rotation.y; });
      }
      let tx=null,tz=null,targetF=null,wantPlayer=false;
      if(f.kind==='ally'){
        // Allied crew: follow player and engage nearest hostile within 32m
        let bd=32;
        for(const o of state.fighters){
          if(o===f||!o.alive||o.riding||!o.active||!o.group||o.kind==='civ'||o.kind==='ally'||o.faction.id==='pink') continue;
          const d=Math.hypot(o.x-f.x,o.z-f.z);
          if(d<bd){ bd=d; targetF=o; }
        }
        if(targetF){ tx=targetF.x; tz=targetF.z; }
        else if(dP>6){ tx=p.x+Math.cos(f.phase)*3.5; tz=p.z+Math.sin(f.phase)*3.5; }
        else { tx=f.x; tz=f.z; }
      }
      else if(state.started&&f.kind!=='civ'&&!inSafe()&&dP<44&&(f.provoked>0||dP<38)){ wantPlayer=true; tx=p.x; tz=p.z; }
      else if(f.kind!=='civ'){
        let bd=1e9;
        for(const o of state.fighters){
          if(o===f||!o.alive||o.riding||!o.active||!o.group||o.kind==='civ'||o.faction.id===f.faction.id) continue;
          const d=Math.hypot(o.x-f.x,o.z-f.z);
          if(d<bd){ bd=d; targetF=o; }
        }
        if(targetF&&bd<60){ tx=targetF.x; tz=targetF.z; }
      }
      f.provoked=Math.max(0,f.provoked-dt);
      if(tx===null){
        tx=f.home[0]+Math.sin(now/2400+f.phase)*3; tz=f.home[2]+Math.cos(now/2900+f.phase)*3;
      }
      const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);
      const targetRot=Math.atan2(dx,dz);
      f.group.rotation.y=angleLerp(f.group.rotation.y,targetRot,dt*7);
      let moving=false;
      if(d>11){ const sp=3.4*dt; f.x+=dx/d*sp; f.z+=dz/d*sp; moving=true; }
      f.group.position.set(f.x,f.y,f.z);
      // animation states: walk / aim / shoot / idle from real clips
      const inCombat=f.kind!=='civ'&&d<34&&(wantPlayer||targetF);
      if(f.animState!=='hit'){
        if(inCombat&&!moving) setAnim(f,'aim');
        else if(moving) setAnim(f,d>26?'run':'walk');
        else setAnim(f,'idle');
      }
      if(f.kind!=='civ'&&!f.rigReal&&f.bodyObj) aimPose(f.bodyObj,inCombat?1:0);
      f.fireT-=dt*K.aggression;
      const range=wantPlayer?34:30;
      if(f.kind!=='civ'&&f.fireT<=0&&d<range&&(wantPlayer||targetF)){
        const ty=wantPlayer?p.y+.4:(targetF?targetF.y+1.25:1.25);
        const mz=muzzleWorldOf(f.gunWrap,new THREE.Vector3(f.x,f.y+1.3,f.z));
        const aimEnd=new THREE.Vector3(tx+(Math.random()-.5),ty,tz+(Math.random()-.5));
        const wallBlock=lineBlockedByCollider(mz,aimEnd);
        f.fireT=.9+Math.random()*.9;
        setAnim(f,'shoot',{once:true,force:true});
        f.animTimer=0.42;
        const fwd=new THREE.Vector3(Math.sin(f.group.rotation.y),0,Math.cos(f.group.rotation.y));
        muzzleFlash(mz,fwd);
        const finalEnd=wallBlock||aimEnd;
        tracer(mz,finalEnd,f.faction.color);
        spawnSparks(finalEnd,f.faction.color,4,2.2);
        const fgun=GUNS.find(g=>g.id===f.gunId)||GUNS[0];
        if(dP<85) gunSound(fgun,.75,dP);
        if(!wallBlock){
          const hitProb=Math.max(0.12,Math.min(0.6,0.62-d*0.012));
          if(wantPlayer){ if(Math.random()<hitProb) hurtPlayer(K.enemyDmg); }
          else if(targetF&&Math.random()<hitProb) damageFighter(targetF,11,false);
        }
      }
    }
  }
  requestAnimationFrame(frame);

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
        const loaded=!!gunTemplates[g.id];
        b.textContent=(state.gun===g.id?'✓ IN HAND · ':'')+g.name+' · dmg '+g.dmg+(loaded?'':' · loading…');
        b.style.cssText='display:block;width:100%;margin:6px 0;padding:13px;border-radius:12px;border:2px solid '+(state.gun===g.id?'#ffd700':'#2ee6c8')+';background:rgba(8,40,36,.9);color:#fff;font:900 15px system-ui;text-align:left';
        b.onclick=()=>{ equipGun(g.id); drawGuns(); phone.classList.remove('pce-open'); };
        gh.appendChild(b);
      });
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
      if(wallet) wallet.reset(); else state.money=2000;
      state.kills=0; supply=0; saveProg();
      if(window.__cplDirector&&window.__cplDirector.reset) window.__cplDirector.reset();
      drawStatus();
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

  window.__playable={state,K,pick,shoot:playerShoot,equipGun,spawnRig,assembleSoul,spawnAlly,
    consumeSupply,addSupply,
    spawnAll:()=>spawnAll(),distribution,activeCount:()=>state.fighters.filter(f=>f.active).length,
    GUNS,RIGS:{elite:RIGS_ELITE,hero:RIGS_HERO,minion:RIGS_MINION,civ:RIGS_CIV},
    gunTemplates,rigTemplates,get supply(){return supply;},drops};
  return window.__playable;
}
