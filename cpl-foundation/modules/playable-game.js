// playable-game.js — Pope Dec 30 2026: ALL blueprint stuff in the foundation
// world, playable NOW. Character pick (main eight GLBs, no pill), blueprint
// faction fighters present in-world (War Row + EVERY void city its own
// faction/color/outfit), they see/shoot the player + fight each other,
// player shoots with auto-aim, kill confirm banner+sound+plushie burst,
// real sound (sounds/*.mp3, unlocked on pick tap), screen clear, debug
// constants inside the cell phone. Faction cars drive War Row; faction
// ships lift off, fly to another void world, land and attack it.
// Additive: CPL world/sky/layout untouched, glow stays toned.
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const NAMES=['Mendie','Honey Blossom','Blackbunny','Drippy','Spike Pink Poison','Jester','Listen','Tag'];
const K=Object.assign({bloom:.22,exposure:.62,damage:34,enemyDmg:6,aggression:1,autoAim:14,fireMs:170,enemyHp:100,volume:.8,speed:1,streamR:95,activeCap:18},
  JSON.parse(localStorage.getItem('pope-constants')||'{}'));
const saveK=()=>localStorage.setItem('pope-constants',JSON.stringify(K));

export function installPlayableGame(ctx){
  const {THREE,scene,camera,renderer,player}=ctx;
  if(window.__playable) return window.__playable;
  const root=new THREE.Group(); scene.add(root);
  const SPAWN=[0,.9,165]; // OUTSIDE city (roads end +-90, districts +-78/72): light, city in view north, walk in
  const state={picked:-1,kills:0,health:100,money:222,started:false,fighters:[],ships:[],cars:[],raids:0,spawn:SPAWN,built:0};
  player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]); // before pick: first frame is outside, not middle of everything
  window.__playable={state,K,pick,shoot:playerShoot,spawnAll:()=>spawnAll(),distribution,activeCount:()=>state.fighters.filter(f=>f.active).length};

  // ---------- sound: real files beside foundation, unlock on first tap ----
  const sndBase=new URL('../sounds/',import.meta.url).href;
  const pool={};
  function sfx(name,vol=1,rate=1){
    try{
      const a=(pool[name]=pool[name]||new Audio(sndBase+name+'.mp3'));
      const c=a.cloneNode(); c.volume=Math.min(1,K.volume*vol); c.playbackRate=rate;
      c.play().catch(()=>{});
    }catch(e){}
  }
  let ambient=null;
  function unlockAudio(){
    sfx('cash_register',.5);
    if(!ambient){ ambient=new Audio(sndBase+'papa_plt.mp3'); ambient.loop=true; ambient.volume=K.volume*.18;
      ambient.play().catch(()=>{}); }
  }

  // ---------- DOM on <html> so clean-screen sweep (body>*) never eats it ---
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

  // ---------- character pick: main eight, tap = start + audio unlock ------
  const pickUI=document.createElement('div');
  pickUI.style.cssText='position:fixed;inset:0;z-index:10030;background:linear-gradient(180deg,rgba(8,2,20,.72),rgba(30,2,34,.86));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;box-sizing:border-box';
  pickUI.innerHTML='<div style="color:#fff;font:900 30px system-ui;text-align:center;text-shadow:0 0 22px #ff2e88">👑 PICK YOUR CHARACTER</div>'+
    '<div style="color:#ffd7ea;font:700 16px system-ui;text-align:center">You start OUTSIDE the city. Walk north into it — it loads as you approach. Only the Pink Cloud block is safe. Debug + constants live in your cell phone 📱</div>'+
    '<div id="pg-pick-grid" style="display:grid;grid-template-columns:repeat(2,minmax(140px,220px));gap:10px;width:100%;max-width:480px"></div>';
  html.appendChild(pickUI);
  const grid=pickUI.querySelector('#pg-pick-grid');
  NAMES.forEach((n,i)=>{
    const b=document.createElement('button');
    b.textContent=n;
    b.style.cssText='padding:16px 8px;border-radius:16px;border:3px solid #ff77cc;background:rgba(60,8,44,.92);color:#fff;font:900 18px system-ui;cursor:pointer';
    b.onclick=()=>pick(i);
    grid.appendChild(b);
  });

  function walkerByIdx(i){ return (window.__walkers||[]).find(w=>w.idx===i); }
  function pick(i,keepPos){
    const first=!state.started;
    state.picked=i; state.started=true;
    pickUI.style.display='none';
    unlockAudio();
    player.visible=false; // no more pill
    if(first&&!keepPos) player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]);
    showToast('👑 You are '+NAMES[i]+' — outside the city, looking north at it. Walk in: Market Row, then Pink Cloud (only safe block). Factions hold turf all over the city.');
    sfx('character_bark',.8);
  }
  // player body = chosen GLB walker, follows player transform
  let lastPos=player.position.clone(), facing=0;
  setInterval(()=>{
    if(state.picked<0) return;
    const w=walkerByIdx(state.picked);
    player.visible=false;
    if(!w) return;
    w.asPlayer=true;
    const dx=player.position.x-lastPos.x, dz=player.position.z-lastPos.z;
    if(Math.hypot(dx,dz)>.01) facing=Math.atan2(dx,dz);
    lastPos.copy(player.position);
    w.m.position.set(player.position.x,Math.max(0,player.position.y-.9),player.position.z);
    w.m.rotation.y=facing;
  },50);

  // ---------- fighters: GLB clones of the main eight ----------------------
  const FACTIONS=[
    {id:'receipts',name:'Receipts',color:0xe01f2e,css:'#ff3344',home:[24,-32]},
    {id:'teal',name:'Teal Kings',color:0x0fbfae,css:'#2ee6c8',home:[40,-34]},
    {id:'police',name:'Police',color:0x2f7bff,css:'#5aa2ff',home:[54,-31]},
  ];
  // Roster descriptors are CHEAP (no meshes). Bodies are built lazily by
  // the streaming manager, staggered, only near the player (GTA/RPG pattern).
  function makeFighter(faction,x,y,z,walkerIdx,kind='fighter',district='city'){
    const f={faction,group:null,mixer:null,hpBar:null,x,y,z,home:[x,y,z],hp:K.enemyHp,alive:true,
      fireT:Math.random()*1.4,provoked:0,respawnT:0,phase:Math.random()*9,riding:null,
      walkerIdx,kind,district,active:false,queued:false,fallback:false};
    state.fighters.push(f);
    return f;
  }
  function buildBody(f){
    if(f.group) return;
    const faction=f.faction, src=walkerByIdx(f.walkerIdx%8);
    const g=new THREE.Group(); g.position.set(f.x,f.y,f.z);
    let mixer=null; f.fallback=!src;
    if(src){
      const body=SkeletonUtils.clone(src.m);
      body.position.set(0,0,0); body.rotation.set(0,0,0);
      g.add(body);
      const clip=src.mixer&&src.mixer._actions&&src.mixer._actions[0]&&src.mixer._actions[0].getClip();
      if(clip){ mixer=new THREE.AnimationMixer(body); mixer.clipAction(clip).play(); }
    } else {
      const body=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.85,4,10),
        new THREE.MeshStandardMaterial({color:faction.color,emissive:faction.color,emissiveIntensity:.25}));
      body.position.y=.95; g.add(body);
    }
    if(f.kind!=='civ'){
      const vest=new THREE.Mesh(new THREE.BoxGeometry(.62,.72,.4),
        new THREE.MeshStandardMaterial({color:faction.color,emissive:faction.color,emissiveIntensity:.35,roughness:.5}));
      vest.position.set(0,1.15,0); g.add(vest);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.85,.07,8,28),
        new THREE.MeshBasicMaterial({color:faction.color}));
      ring.rotation.x=Math.PI/2; ring.position.y=.06; g.add(ring);
      const gun=new THREE.Mesh(new THREE.BoxGeometry(.09,.14,.62),
        new THREE.MeshStandardMaterial({color:0x111111,roughness:.4,metalness:.7}));
      gun.position.set(.34,1.28,.42); g.add(gun);
      const hpBg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.13),new THREE.MeshBasicMaterial({color:0x220011,side:THREE.DoubleSide}));
      hpBg.position.y=2.15; g.add(hpBg);
      const hpBar=new THREE.Mesh(new THREE.PlaneGeometry(1.04,.09),new THREE.MeshBasicMaterial({color:faction.color,side:THREE.DoubleSide}));
      hpBar.position.set(0,2.15,.01); g.add(hpBar);
      f.hpBar=hpBar;
    }
    g.visible=f.alive&&!f.riding;
    root.add(g);
    f.group=g; f.mixer=mixer; state.built++;
  }
  function dropBody(f){
    if(!f.group) return;
    root.remove(f.group); f.group=null; f.mixer=null; f.hpBar=null; f.active=false;
  }
  // Streaming manager: nearest-first, hard cap, staggered builds (max 2 per
  // 120ms), hysteresis despawn. Far population = descriptor state only.
  const buildQueue=[];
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
    cand.sort((a,b)=>(a.kind==='civ')-(b.kind==='civ')||a._d-b._d);
    const want=new Set(cand.slice(0,Math.max(4,K.activeCap)));
    for(const f of state.fighters)
      if(f.active&&!want.has(f)) dropBody(f); // hard cap: nearest win
    for(const f of want){
      if(f.active){
        if(f.fallback&&(window.__walkers||[]).length>=4&&!f.queued){ f.queued=true; buildQueue.push(f); }
        continue;
      }
      f.active=true;
      if(!f.group&&!f.queued){ f.queued=true; buildQueue.push(f); }
      else if(f.group) f.group.visible=f.alive&&!f.riding;
    }
    buildQueue.sort((a,b)=>(a._d||0)-(b._d||0));
  }
  setInterval(streamTick,450);
  setInterval(()=>{ // stagger: at most 2 GLB clones per 120ms, never a burst
    let n=0;
    while(buildQueue.length&&n<2){
      const f=buildQueue.shift(); f.queued=false;
      if(!f.active) continue;
      if(f.group&&f.fallback) dropBody(f),f.active=true;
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
      built:state.built,ships:state.ships.length,cars:state.cars.length,by};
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

  // ---------- tracers ------------------------------------------------------
  const tracers=[];
  function tracer(x1,y1,z1,x2,y2,z2,color){
    const geo=new THREE.BufferGeometry().setFromPoints(
      [new THREE.Vector3(x1,y1,z1),new THREE.Vector3(x2,y2,z2)]);
    const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color}));
    root.add(line); tracers.push({line,until:performance.now()+90});
  }

  // ---------- combat --------------------------------------------------------
  function killFighter(f,byPlayer){
    f.alive=false; if(f.group)f.group.visible=false; f.respawnT=14;
    try{ if(window.__plushieDrop) window.__plushieDrop.killAt(
      {x:f.x,y:f.y,z:f.z},f.faction.css); }catch(e){}
    if(byPlayer){
      state.kills++; state.money+=35;
      showBanner('☠ KILL CONFIRMED  +$35');
      sfx('cash_register',1); sfx('hit_marker',1,1.3);
      setTimeout(()=>sfx('soldier_bark',.7),180);
    }
  }
  function damageFighter(f,dmg,byPlayer){
    if(!f.alive) return;
    f.hp-=dmg;
    if(f.hpBar)f.hpBar.scale.x=Math.max(0,f.hp/K.enemyHp);
    if(byPlayer){ f.provoked=10;
      hitmark.style.opacity=1; setTimeout(()=>hitmark.style.opacity=0,120);
      sfx('hit_marker',.8);
    }
    if(f.hp<=0) killFighter(f,byPlayer);
  }
  function playerShoot(){
    if(!state.started||window.__bp&&window.__bp.active) return;
    sfx('glock_shot',.95,0.96+Math.random()*.08);
    const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
    const from=camera.position.clone();
    // auto-aim: best enemy inside cone
    let best=null,bestAng=K.autoAim*Math.PI/180;
    for(const f of state.fighters){
      if(!f.alive||f.riding||!f.active||f.kind==='civ') continue;
      const to=new THREE.Vector3(f.x,f.y+1.25,f.z).sub(from);
      const d=to.length(); if(d>70) continue;
      const ang=dir.angleTo(to.normalize());
      if(ang<bestAng){ bestAng=ang; best=f; }
    }
    if(best){
      tracer(from.x,from.y-.25,from.z,best.x,best.y+1.25,best.z,0xffdd55);
      damageFighter(best,K.damage,true);
      if(best.alive) showToast('💥 Hit '+best.faction.name+' · HP '+Math.max(0,Math.round(best.hp)),1400);
    } else {
      const end=from.clone().addScaledVector(dir,80);
      tracer(from.x,from.y-.25,from.z,end.x,end.y,end.z,0xffdd55);
    }
  }
  let firing=null;
  document.addEventListener('pointerdown',e=>{
    const t=e.target;
    if(t&&t.tagName==='BUTTON'&&/FIRE/.test(t.textContent||'')){
      playerShoot();
      clearInterval(firing);
      firing=setInterval(playerShoot,Math.max(60,K.fireMs));
    }
  },true);
  ['pointerup','pointercancel'].forEach(ev=>
    document.addEventListener(ev,()=>clearInterval(firing),true));
  addEventListener('keydown',e=>{ if(e.code==='KeyX') playerShoot(); });

  function hurtPlayer(dmg){
    state.health-=dmg;
    hurt.style.opacity=1; setTimeout(()=>hurt.style.opacity=0,260);
    if(state.health<=0){
      state.health=100; state.money=Math.max(0,state.money-60);
      player.position.set(SPAWN[0],SPAWN[1],SPAWN[2]);
      state.fighters.forEach(f=>f.provoked=0);
      showBanner('🏠 YOU WENT DOWN — woke up outside the city (-$60)','#ff77cc');
      sfx('explosion',.8,.8);
    }
  }

  // ---------- AI tick --------------------------------------------------------
  const inSafe=()=>Math.abs(player.position.x)<16&&player.position.z>-38&&player.position.z<20; // ONLY safe block
  let last=performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min((now-last)/1000,.05); last=now;
    if(window.__bp&&window.__bp.active) return;
    for(let i=tracers.length-1;i>=0;i--)
      if(now>tracers[i].until){ root.remove(tracers[i].line); tracers.splice(i,1); }
    // cars drive War Row back and forth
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
        if(f.respawnT<=0&&!f.riding){ f.alive=true; f.hp=K.enemyHp;
          f.x=f.home[0]; f.y=f.home[1]; f.z=f.home[2];
          if(f.group){ f.group.position.set(f.x,f.y,f.z); f.group.visible=true; }
          if(f.hpBar)f.hpBar.scale.x=1; }
        continue;
      }
      if(f.riding||!f.active||!f.group) continue; // far = cheap state only
      const dP=Math.hypot(p.x-f.x,p.z-f.z);
      if(f.mixer) f.mixer.update(dt);
      f.hpBar.parent.children.forEach(()=>{});
      f.group.children.forEach(ch=>{ if(ch.geometry&&ch.geometry.type==='PlaneGeometry')
        ch.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z)-f.group.rotation.y; });
      // target: player if in war/provoked/close; else nearest other faction
      let tx=null,tz=null,targetF=null,wantPlayer=false;
      if(state.started&&f.kind!=='civ'&&!inSafe()&&dP<44&&(f.provoked>0||dP<38)){ wantPlayer=true; tx=p.x; tz=p.z; } // only safe block is safe
      else{
        let bd=1e9;
        for(const o of state.fighters){
          if(o===f||!o.alive||o.riding||!o.active||o.kind==='civ'||o.faction.id===f.faction.id) continue;
          const d=Math.hypot(o.x-f.x,o.z-f.z);
          if(d<bd){ bd=d; targetF=o; }
        }
        if(targetF&&bd<60){ tx=targetF.x; tz=targetF.z; }
      }
      f.provoked=Math.max(0,f.provoked-dt);
      if(tx===null){ // patrol home
        tx=f.home[0]+Math.sin(now/2400+f.phase)*3; tz=f.home[2]+Math.cos(now/2900+f.phase)*3;
      }
      const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);
      f.group.rotation.y=Math.atan2(dx,dz); // they SEE their target
      if(d>11){ const sp=3.4*dt; f.x+=dx/d*sp; f.z+=dz/d*sp; }
      f.group.position.set(f.x,f.y+Math.abs(Math.sin(now/180+f.phase))*.05,f.z);
      f.fireT-=dt*K.aggression;
      const range=wantPlayer?34:30;
      if(f.kind!=='civ'&&f.fireT<=0&&d<range&&(wantPlayer||targetF)){
        f.fireT=.9+Math.random()*.9;
        const ty=wantPlayer?p.y+.4:(targetF?targetF.y+1.25:1.25);
        tracer(f.x,f.y+1.3,f.z,tx+(Math.random()-.5),ty,tz+(Math.random()-.5),f.faction.color);
        if(dP<70) sfx('ar_shot',Math.max(.12,1-dP/80),.9+Math.random()*.2);
        if(wantPlayer){ if(Math.random()<.42) hurtPlayer(K.enemyDmg); }
        else if(targetF&&Math.random()<.5) damageFighter(targetF,11,false);
      }
    }
  }
  requestAnimationFrame(frame);

  // ---------- phone DEBUG app: iterate constants while playing -------------
  function installDebugApp(){
    const phone=document.getElementById('pce-phone');
    if(!phone||phone.querySelector('[data-app="debug"]')) return;
    const apps=phone.querySelector('#pce-ph-apps');
    const btn=document.createElement('button'); btn.className='pce-app'; btn.dataset.app='debug';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ffd700,#ff2e88)">🛠</i>Debug';
    apps.insertBefore(btn,apps.firstChild);
    const page=document.createElement('div'); page.className='pce-ph-page'; page.dataset.page='debug';
    page.innerHTML='<div class="pce-ph-sec">🛠 DEBUG — LIVE CONSTANTS</div><div id="pg-debug"></div>'+
      '<div class="pce-ph-sec">👑 SWITCH CHARACTER</div><div id="pg-switch"></div>'+
      '<div id="pg-status" style="color:#ffd7ea;font:700 14px system-ui;padding:8px"></div>';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    btn.addEventListener('click',()=>{
      phone.querySelector('#pce-ph-home').style.display='none';
      phone.querySelector('#pce-ph-appview').style.display='block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg=>
        pg.classList.toggle('pce-on',pg.dataset.page==='debug'));
      phone.querySelector('#pce-ph-pagetitle').textContent='🛠 Debug — constants';
      drawStatus();
    });
    const host=page.querySelector('#pg-debug');
    const sliders=[
      ['bloom','Neon glow (bloom)',0,.8,.01,v=>{ if(window.__cplComposer)window.__cplComposer.bloomPass.strength=v; }],
      ['exposure','Brightness (exposure)',.3,1.2,.01,v=>{ renderer.toneMappingExposure=v; }],
      ['damage','Your gun damage',5,120,1],
      ['enemyDmg','Enemy damage to you',0,30,1],
      ['aggression','Enemy aggression',.2,3,.1],
      ['autoAim','Auto-aim cone (deg)',2,30,1],
      ['fireMs','Fire rate (ms/shot)',60,500,10],
      ['enemyHp','Enemy HP',30,300,10],
      ['volume','Sound volume',0,1,.05],
      ['streamR','Streaming radius (load distance)',40,220,5],
      ['activeCap','Max active NPCs near you',4,40,1],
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
    const sw=page.querySelector('#pg-switch');
    NAMES.forEach((n,i)=>{
      const b=document.createElement('button'); b.textContent=n;
      b.style.cssText='display:block;width:100%;margin:6px 0;padding:13px;border-radius:12px;border:2px solid #ff77cc;background:rgba(60,8,44,.9);color:#fff;font:900 16px system-ui';
      b.onclick=()=>{ pick(i,true); phone.classList.remove('pce-open'); };
      sw.appendChild(b);
    });
    function drawStatus(){
      page.querySelector('#pg-status').textContent=
        '❤️ '+Math.round(state.health)+' · 💲 $'+state.money+' · ☠ kills '+state.kills+
        ' · active NPCs '+state.fighters.filter(f=>f.active).length+'/'+state.fighters.length+' (cap '+K.activeCap+', stream '+K.streamR+')'+
        ' · ships '+state.ships.length+' · raids landed '+state.raids;
    }
    setInterval(()=>{ if(page.classList.contains('pce-on')) drawStatus(); },1200);
  }
  const dbgPoll=setInterval(()=>{
    if(document.getElementById('pce-phone')){ clearInterval(dbgPoll); installDebugApp(); }
  },700);

  return window.__playable;
}
