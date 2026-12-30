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
const K=Object.assign({bloom:.22,exposure:.62,damage:34,enemyDmg:6,aggression:1,autoAim:14,fireMs:170,enemyHp:100,volume:.8,speed:1},
  JSON.parse(localStorage.getItem('pope-constants')||'{}'));
const saveK=()=>localStorage.setItem('pope-constants',JSON.stringify(K));

export function installPlayableGame(ctx){
  const {THREE,scene,camera,renderer,player}=ctx;
  if(window.__playable) return window.__playable;
  const root=new THREE.Group(); scene.add(root);
  const state={picked:-1,kills:0,health:100,money:222,started:false,fighters:[],ships:[],cars:[],raids:0};
  window.__playable={state,K,pick,shoot:playerShoot,spawnAll:()=>spawnAll()};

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
    '<div style="color:#ffd7ea;font:700 16px system-ui;text-align:center">Safe in Pink Cloud. Walk north, turn RIGHT into War Row to fight. Debug + constants live in your cell phone 📱</div>'+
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
  function pick(i){
    state.picked=i; state.started=true;
    pickUI.style.display='none';
    unlockAudio();
    player.visible=false; // no more pill
    showToast('👑 You are '+NAMES[i]+' — Pink Cloud is safe. North, then RIGHT = War Row. Factions are already fighting there.');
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
  function makeFighter(faction,x,y,z,walkerIdx){
    const src=walkerByIdx(walkerIdx%8);
    const g=new THREE.Group(); g.position.set(x,y,z);
    let mixer=null;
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
    // outfit: faction chest panel + ring + gun — own color, own outfit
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
    root.add(g);
    const f={faction,group:g,mixer,hpBar,x,y,z,home:[x,y,z],hp:K.enemyHp,alive:true,
      fireT:Math.random()*1.4,provoked:0,respawnT:0,phase:Math.random()*9,riding:null};
    state.fighters.push(f);
    return f;
  }

  // War Row: 3 blueprint factions x4, fighting each other right now
  let spawned=false;
  function spawnAll(){
    if(spawned) return; spawned=true;
    FACTIONS.forEach((fac,fi)=>{
      for(let i=0;i<4;i++)
        makeFighter(fac,fac.home[0]+(i%2)*3-1.5,0,fac.home[1]+Math.floor(i/2)*3,fi*3+i);
    });
    // EVERY void city: its own faction, own color (city pad color), own
    // outfit (vest+ring), 3 blueprint characters present + a faction ship.
    (window.__voidCities||[]).forEach((c,ci)=>{
      const known={ 'Soul Home':{id:'pink',name:'Pink Cloud',color:0xff5fa2,css:'#ff5fa2'},
        'Arena Core':FACTIONS[0],'New City':FACTIONS[1],'Neon Citadel':FACTIONS[2],
        'Soul Arena':{id:'facets',name:'THE 222 FACETS',color:0xff2e88,css:'#ff2e88'} }[c[0]];
      const fac=known||{id:'void'+ci,name:c[0]+' Crew',color:c[4],css:'#'+c[4].toString(16).padStart(6,'0')};
      const crew=[];
      for(let i=0;i<3;i++)
        crew.push(makeFighter(fac,c[1]+(i-1)*4,c[2],c[3]+(i%2)*4,ci+i));
      makeShip(fac,c,crew);
    });
    makeCars();
    showToast('⚔️ Factions are fighting in War Row (right) and every void city has its own crew + ship.');
  }
  // spawn once walkers arrive (GLB bodies); fallback timer spawns anyway
  const spawnPoll=setInterval(()=>{
    if((window.__walkers||[]).length>=4){ clearInterval(spawnPoll); spawnAll(); }
  },600);
  setTimeout(()=>{ clearInterval(spawnPoll); spawnAll(); },20000);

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
      g.position.set(16+fi*14,0,-30-fi*2);
      root.add(g);
      state.cars.push({faction:fac,group:g,wheels,t:fi*2.2,dir:1});
    });
  }

  // ---------- faction ships: raid other void worlds -----------------------
  function makeShip(fac,city,crew){
    const g=new THREE.Group();
    const hull=new THREE.Mesh(new THREE.ConeGeometry(2.6,11,8),
      new THREE.MeshStandardMaterial({color:fac.color,emissive:fac.color,emissiveIntensity:.22,metalness:.75,roughness:.3}));
    hull.rotation.x=Math.PI/2; hull.position.y=2.2; g.add(hull);
    const wing=new THREE.Mesh(new THREE.BoxGeometry(11,.28,3.2),
      new THREE.MeshStandardMaterial({color:0x14142a,emissive:fac.color,emissiveIntensity:.3,metalness:.7}));
    wing.position.set(0,2.2,-2.4); g.add(wing);
    const glow=new THREE.PointLight(fac.color,60,42); glow.position.y=1.4; g.add(glow);
    g.position.set(city[1]+13,city[2],city[3]+10);
    root.add(g);
    state.ships.push({faction:fac,city,crew,group:g,mode:'docked',t:20+Math.random()*50,
      from:g.position.clone(),to:null,prog:0});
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
          s.from=s.group.position.clone();
          s.to=new THREE.Vector3(target[1]+13,target[2],target[3]+10);
          s.crew.forEach(f=>{ if(f.alive){ f.riding=s; f.group.visible=false; } });
          const dP=player.position.distanceTo(s.from);
          if(dP<260){ showToast('🚀 '+s.faction.name+' ship launching — raiding '+target[0]+'!'); sfx('explosion',.5,.7); }
        }
      } else if(s.mode==='fly'){
        s.prog+=dt/26; // ~26s flight between worlds
        const p=Math.min(1,s.prog);
        s.group.position.lerpVectors(s.from,s.to,p);
        s.group.position.y+=Math.sin(p*Math.PI)*130;
        s.group.lookAt(s.to.x,s.group.position.y,s.to.z);
        if(p>=1){
          s.mode='attack'; s.t=26; state.raids++;
          s.crew.forEach((f,i)=>{ f.riding=null; f.group.visible=f.alive;
            f.x=s.to.x+(i-1)*4; f.z=s.to.z-6; f.y=s.target[2];
            f.group.position.set(f.x,f.y,f.z); f.provoked=8; });
          if(player.position.distanceTo(s.to)<300){
            showToast('⚔️ '+s.faction.name+' landed at '+s.target[0]+' — attacking the local crew!');
            sfx('soldier_bark',.9);
          }
        }
      } else if(s.mode==='attack'){
        s.t-=dt;
        if(s.t<=0){ s.mode='return'; s.prog=0;
          s.from=s.group.position.clone();
          s.to=new THREE.Vector3(s.city[1]+13,s.city[2],s.city[3]+10);
          s.crew.forEach(f=>{ if(f.alive){ f.riding=s; f.group.visible=false; } });
        }
      } else if(s.mode==='return'){
        s.prog+=dt/26;
        const p=Math.min(1,s.prog);
        s.group.position.lerpVectors(s.from,s.to,p);
        s.group.position.y+=Math.sin(p*Math.PI)*130;
        if(p>=1){ s.mode='docked'; s.t=45+Math.random()*60;
          s.crew.forEach((f,i)=>{ f.riding=null; f.group.visible=f.alive;
            f.x=s.city[1]+(i-1)*4; f.z=s.city[3]+(i%2)*4; f.y=s.city[2];
            f.group.position.set(f.x,f.y,f.z); });
        }
      }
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
    f.alive=false; f.group.visible=false; f.respawnT=14;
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
    f.hpBar.scale.x=Math.max(0,f.hp/K.enemyHp);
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
      if(!f.alive||f.riding) continue;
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
      player.position.set(0,.9,6);
      state.fighters.forEach(f=>f.provoked=0);
      showBanner('🏠 YOU WENT DOWN — woke up home (-$60)','#ff77cc');
      sfx('explosion',.8,.8);
    }
  }

  // ---------- AI tick --------------------------------------------------------
  const inWar=()=>player.position.x>8&&player.position.z<-26;
  let last=performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min((now-last)/1000,.05); last=now;
    if(window.__bp&&window.__bp.active) return;
    for(let i=tracers.length-1;i>=0;i--)
      if(now>tracers[i].until){ root.remove(tracers[i].line); tracers.splice(i,1); }
    // cars drive War Row back and forth
    for(const c of state.cars){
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
          f.group.position.set(f.x,f.y,f.z); f.group.visible=true; f.hpBar.scale.x=1; }
        continue;
      }
      if(f.riding) continue;
      const dP=Math.hypot(p.x-f.x,p.z-f.z);
      const near=dP<240;
      if(f.mixer&&near) f.mixer.update(dt);
      if(!near&&Math.abs(f.y-p.y)>60) continue; // far void crews sleep
      f.hpBar.parent.children.forEach(()=>{});
      f.group.children.forEach(ch=>{ if(ch.geometry&&ch.geometry.type==='PlaneGeometry')
        ch.rotation.y=Math.atan2(camera.position.x-f.x,camera.position.z-f.z)-f.group.rotation.y; });
      // target: player if in war/provoked/close; else nearest other faction
      let tx=null,tz=null,targetF=null,wantPlayer=false;
      if(state.started&&dP<42&&(f.provoked>0||inWar()||dP<7)){ wantPlayer=true; tx=p.x; tz=p.z; }
      else{
        let bd=1e9;
        for(const o of state.fighters){
          if(o===f||!o.alive||o.riding||o.faction.id===f.faction.id) continue;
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
      if(f.fireT<=0&&d<range&&(wantPlayer||targetF)){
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
      b.onclick=()=>{ pick(i); phone.classList.remove('pce-open'); };
      sw.appendChild(b);
    });
    function drawStatus(){
      page.querySelector('#pg-status').textContent=
        '❤️ '+Math.round(state.health)+' · 💲 $'+state.money+' · ☠ kills '+state.kills+
        ' · fighters '+state.fighters.filter(f=>f.alive).length+'/'+state.fighters.length+
        ' · ships '+state.ships.length+' · raids landed '+state.raids;
    }
    setInterval(()=>{ if(page.classList.contains('pce-on')) drawStatus(); },1200);
  }
  const dbgPoll=setInterval(()=>{
    if(document.getElementById('pce-phone')){ clearInterval(dbgPoll); installDebugApp(); }
  },700);

  return window.__playable;
}
