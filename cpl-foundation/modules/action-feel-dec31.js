// ACTION FEEL (Pope Dec31: "action still not good") — additive over
// playable-game ONE combat authority. Enemy flank/cover body movement
// (cover brain was decisions-only), hit-react stagger/knockback/tilt,
// brawl combos (F / 👊, damage via __playable.damageFighter so kills
// pay loot/XP), enemy melee windup, gun sub-crack/echo/shell-ping +
// tracer glow + impact bursts + recoil spring, shit-talk barks.
// No zoom/FOV/camera-distance writes. Engine tick, no rAF.
export function installActionFeel({THREE,scene,camera,player}){
  if(window.__actionFeel) return window.__actionFeel;
  const root=new THREE.Group(); root.name='action-feel'; scene.add(root);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const SAFE={x:16,zMin:-38,zMax:20};
  const inSafe=(x,z)=>Math.abs(x)<SAFE.x&&z>SAFE.zMin&&z<SAFE.zMax;
  const stats={flanks:0,coverTakes:0,staggers:0,brawls:0,combos:0,enemyMelee:0,shots:0,impacts:0,barks:0};

  // ---------- shit-talk subtitle (one line, earshot, no-repeat) ----------
  const sub=document.createElement('div'); sub.id='action-feel-bark';
  sub.style.cssText='position:fixed;left:50%;bottom:19%;transform:translateX(-50%);z-index:10020;'+
    'max-width:min(92vw,720px);text-align:center;pointer-events:none;opacity:0;transition:opacity .18s;'+
    'font:800 clamp(16px,2.4vw,24px) system-ui;color:#fff;text-shadow:0 2px 10px #000,0 0 22px rgba(255,46,136,.55)';
  document.body.appendChild(sub);
  const LINES={
    flank:['{F} coming around your side — watch your blind spot!','{F} got the angle, you boxed in now!','Flank him! {F} does not fight fair!','You looking the wrong way, soul!'],
    cover:['{F} behind cover — peek and collect!','Reloading! {F} cover me!','You cannot hit what you cannot see!','{F} posted up, come get some!'],
    stagger:['Ahh — {F} still standing!','That all you got? {F} eats that!','You just bought a war, soul!','Cover me, {F} I am rocked!'],
    brawl:['Hands? {F} got hands too!','Put the gun down then, soul!','{F} brawls for the block!','Swing again, I dare you!'],
    combo:['Okay okay — {F} felt that one!','Somebody get this soul off me!','{F} crew, jump in!','That combo was personal!'],
    lowhp:['{F} bleeding but not folding!','Finish it then, soul!','I die on {F} colors!'],
    kill:['{F} will remember that name!','You collected one of ours — debt noted!','Revenge is coming, soul!'],
    melee:['{F} up close and personal!','Too close, soul — eat this!','No bullets needed!'],
  };
  let lastBarkAt=0,lastLine='';
  function bark(f,sit,force){
    if(!f||!f.faction) return false;
    const now=performance.now();
    if(!force&&now-lastBarkAt<2800) return false;
    const d=Math.hypot(player.position.x-f.x,player.position.z-f.z);
    if(d>48) return false;
    const pool=LINES[sit]||LINES.stagger;
    let line=pool[Math.floor(Math.random()*pool.length)];
    for(let i=0;i<5&&line===lastLine;i++) line=pool[Math.floor(Math.random()*pool.length)];
    lastLine=line; lastBarkAt=now; stats.barks++;
    sub.innerHTML='<span style="color:'+(f.faction.css||'#ff77cc')+'">'+f.faction.name+':</span> '+
      line.replaceAll('{F}',f.faction.name);
    sub.style.opacity=1;
    clearTimeout(bark._t); bark._t=setTimeout(()=>sub.style.opacity=0,2600);
    return true;
  }

  // ---------- FX pools: tracers, impacts, telegraph rings ----------
  const tracers=[];
  for(let i=0;i<24;i++){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1,5,1,true),
      new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    m.visible=false; root.add(m); tracers.push({m,until:0});
  }
  let ti=0; const _d=new THREE.Vector3(),_mid=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
  function tracer(from,to,color){
    const t=tracers[ti++%tracers.length];
    _d.copy(to).sub(from); const len=Math.max(.1,_d.length());
    _mid.copy(from).addScaledVector(_d,.5);
    t.m.position.copy(_mid); t.m.scale.set(1,len,1);
    t.m.quaternion.setFromUnitVectors(_up,_d.normalize());
    t.m.material.color.setHex(color||0xffe27a); t.m.material.opacity=.9;
    t.m.visible=true; t.until=performance.now()+90;
  }
  const sparks=[];
  const sparkGeo=new THREE.BoxGeometry(.035,.035,.12);
  for(let i=0;i<120;i++){
    const m=new THREE.Mesh(sparkGeo,new THREE.MeshBasicMaterial({color:0xffcc55,
      transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.visible=false; root.add(m); sparks.push({m,vel:new THREE.Vector3(),life:0});
  }
  let si=0;
  function impact(pos,color,n,speed){
    stats.impacts++;
    for(let k=0;k<(n||10);k++){
      const p=sparks[si++%sparks.length];
      p.m.position.copy(pos); p.m.material.color.setHex(color||0xffcc55);
      p.vel.set((Math.random()-.5)*2,Math.random()*1.6,(Math.random()-.5)*2)
        .normalize().multiplyScalar((speed||3.2)*(.4+Math.random()));
      p.life=.28+Math.random()*.35; p.m.visible=true; p.m.material.opacity=1;
    }
  }
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.9,.07,8,28),
    new THREE.MeshBasicMaterial({color:0xff3344,transparent:true,opacity:0,depthWrite:false}));
  ring.rotation.x=Math.PI/2; ring.visible=false; root.add(ring);

  // ---------- audio: sub-crack + echo tail + shell ping + impact thud ----------
  let actx=null,master=null,noise=null,voices=0;
  function audio(){
    if(actx){ if(actx.state==='suspended') actx.resume().catch(()=>{}); return true; }
    try{
      actx=new (window.AudioContext||window.webkitAudioContext)();
      const comp=actx.createDynamicsCompressor();
      comp.threshold.value=-12; comp.ratio.value=10; comp.connect(actx.destination);
      master=actx.createGain(); master.gain.value=.9; master.connect(comp);
      noise=actx.createBuffer(1,actx.sampleRate,actx.sampleRate);
      const ch=noise.getChannelData(0);
      for(let i=0;i<ch.length;i++) ch[i]=Math.random()*2-1;
      return true;
    }catch(e){ return false; }
  }
  function burst(freq,type,gain,dur,delay,rate){
    if(!audio()||voices>10) return;
    voices++; const t=actx.currentTime+(delay||0);
    const src=actx.createBufferSource(); src.buffer=noise; src.playbackRate.value=rate||1;
    const f=actx.createBiquadFilter(); f.type=type; f.frequency.value=freq;
    const g=actx.createGain();
    g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t,Math.random()*.5); src.stop(t+dur+.02);
    src.onended=()=>voices--;
  }
  function thump(hz,gain,dur,delay){
    if(!audio()||voices>10) return;
    voices++; const t=actx.currentTime+(delay||0);
    const o=actx.createOscillator(); o.type='sine';
    o.frequency.setValueAtTime(hz*2.4,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(28,hz*.5),t+dur*.7);
    const g=actx.createGain();
    g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+.02);
    o.onended=()=>voices--;
  }
  function shotLayer(){
    burst(3200,'highpass',.5,.05,0,1.15);        // snap crack over playable shot
    thump(64,.85,.22,0);                          // chest sub
    burst(900,'lowpass',.16,.5,.09,.7);           // building echo tail
    burst(5200,'bandpass',.05,.06,.32,1.6);       // shell casing ping
  }
  function hitThud(kill){ thump(kill?42:88,kill?1:.55,kill?.4:.16,0);
    if(kill) burst(600,'lowpass',.3,.5,.03,.6); }
  function punchSound(step){
    burst(500,'lowpass',.5,.09,0,.8); thump(70+step*14,.6,.14,0);
    if(step>=3) burst(1400,'bandpass',.22,.12,.01,1.2);
  }

  // ---------- per-fighter action state ----------
  const mem=new WeakMap();
  function M(f){
    let m=mem.get(f);
    if(!m){ m={hp:f.hp,role:['flankL','flankR','cover','rush'][f.seq%4],
      stagger:0,tilt:0,tiltAxis:1,coverPt:null,coverUntil:0,meleeCd:0,windup:0,
      barkedRole:false,lowBarked:false}; mem.set(f,m); }
    return m;
  }
  function coverPointFor(f){
    // nearest collider edge on far side from player, else home-ring point
    const p=player.position; let best=null,bd=1e9;
    const cols=Array.isArray(window.__colliders)?window.__colliders:[];
    for(const b of cols){
      const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz);
      if(d<4||d>60) continue;
      const away=1.6/Math.max(1,d);
      const cx=b.x+dx*away, cz=b.z+dz*away; // behind the block from player
      const fd=Math.hypot(cx-f.x,cz-f.z);
      if(fd<bd&&fd<34&&!inSafe(cx,cz)){ bd=fd; best={x:cx,z:cz}; }
    }
    if(best) return best;
    const a=Math.atan2(f.z-p.z,f.x-p.x)+ (f.seq%2? .9:-.9);
    const cx=p.x+Math.cos(a)*17, cz=p.z+Math.sin(a)*17;
    return inSafe(cx,cz)?null:{x:cx,z:cz};
  }
  function moveToward(f,tx,tz,speed,dt){
    const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);
    if(d<.4) return true;
    const step=Math.min(d,speed*dt);
    const nx=f.x+dx/d*step, nz=f.z+dz/d*step;
    if(inSafe(nx,nz)&&!inSafe(f.x,f.z)) return false; // never enter Pink safe
    f.x=nx; f.z=nz;
    if(f.group) f.group.position.set(f.x,f.y,f.z);
    return d-step<.6;
  }

  // ---------- brawl combos ----------
  const COMBO=[{name:'JAB',dmg:9,reach:3.4,kb:1.2},{name:'CROSS',dmg:13,reach:3.4,kb:1.8},
    {name:'HOOK',dmg:18,reach:3.2,kb:2.6},{name:'UPPERCUT',dmg:28,reach:3.2,kb:5.5}];
  let comboStep=0,comboUntil=0,brawlCd=0;
  const comboEl=document.createElement('div'); comboEl.id='action-feel-combo';
  comboEl.style.cssText='position:fixed;right:18px;bottom:31%;z-index:10020;pointer-events:none;'+
    'font:900 clamp(18px,3vw,30px) system-ui;color:#ffd700;text-shadow:0 2px 12px #000;opacity:0;transition:opacity .15s;text-align:right';
  document.body.appendChild(comboEl);
  function fighters(){ const s=window.__playable&&window.__playable.state;
    return s&&Array.isArray(s.fighters)?s.fighters:[]; }
  function nearestEnemy(maxD){
    const p=player.position; let best=null,bd=maxD;
    for(const f of fighters()){
      if(!f.alive||!f.active||!f.group||f.kind==='civ'||f.kind==='ally'||f.riding) continue;
      if(inSafe(f.x,f.z)) continue;
      const d=Math.hypot(f.x-p.x,f.z-p.z);
      if(d<bd){ bd=d; best=f; }
    }
    return best;
  }
  function brawl(){
    const now=performance.now();
    if(now<brawlCd) return false;
    const s=window.__playable&&window.__playable.state;
    if(!s||!s.started) return false;
    if(now>comboUntil) comboStep=0;
    const hit=COMBO[comboStep];
    const f=nearestEnemy(hit.reach+1.6);
    brawlCd=now+260;
    punchSound(comboStep);
    // swing arc tracer in front of player
    const dir=new THREE.Vector3(); camera.getWorldDirection(dir); dir.y=0; dir.normalize();
    const from=player.position.clone().add(new THREE.Vector3(0,1.25,0));
    tracer(from,from.clone().addScaledVector(dir,hit.reach),0xffd700);
    if(!f){ comboStep=0; return false; }
    // face the target, lunge a step in
    moveToward({get x(){return player.position.x},set x(v){player.position.x=v},
      get z(){return player.position.z},set z(v){player.position.z=v},y:player.position.y,group:null},
      f.x,f.z,7,.09);
    const m=M(f), crit=comboStep===3;
    const pt=new THREE.Vector3(f.x,f.y+1.35,f.z);
    impact(pt,crit?0xff8c1a:0xffd700,crit?18:10,crit?5:3.4);
    hitThud(false);
    const P=window.__playable;
    if(P&&P.damageFighter) P.damageFighter(f,hit.dmg,true,pt,crit);
    else { f.hp=Math.max(1,f.hp-hit.dmg); f.provoked=10; }
    // knockback + stagger (uppercut launches)
    const dx=f.x-player.position.x,dz=f.z-player.position.z,d=Math.max(.5,Math.hypot(dx,dz));
    const nx=f.x+dx/d*hit.kb*.45, nz=f.z+dz/d*hit.kb*.45;
    if(!inSafe(nx,nz)){ f.x=nx; f.z=nz; if(f.group) f.group.position.set(f.x,f.y,f.z); }
    m.stagger=Math.max(m.stagger,crit?.9:.45); m.tilt=crit?1:.55;
    f.fireT=Math.max(f.fireT||0,crit?1:.55); f.provoked=10; f.cause='revenge';
    stats.brawls++; if(comboStep===3) stats.combos++;
    comboEl.textContent='👊 '+hit.name+(comboStep>0?'  x'+(comboStep+1):'');
    comboEl.style.opacity=1;
    clearTimeout(brawl._t); brawl._t=setTimeout(()=>comboEl.style.opacity=0,900);
    if(comboStep>=2) bark(f,'combo');
    else if(Math.random()<.4) bark(f,'brawl');
    comboStep=(comboStep+1)%4; comboUntil=now+1150;
    return true;
  }
  addEventListener('keydown',e=>{
    if(e.code==='KeyF'&&!e.repeat&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'')) brawl();
  });
  const btn=document.createElement('button'); btn.id='action-feel-brawl'; btn.textContent='👊';
  btn.title='Brawl combo (F)';
  btn.style.cssText='position:fixed;right:22px;bottom:22%;z-index:10021;width:64px;height:64px;'+
    'border-radius:50%;border:3px solid #ffd700;background:rgba(20,8,24,.72);font-size:30px;cursor:pointer';
  btn.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); brawl(); });
  document.body.appendChild(btn);

  // ---------- main tick ----------
  let lastShots=0,recoilSpring=0;
  function tick(dt){
    dt=Math.min(dt||.016,.1);
    const now=performance.now(), p=player.position;
    const P=window.__playable, s=P&&P.state;
    // gun layer: new shot -> sub/echo/tracer/recoil spring
    if(s&&s.shots!==lastShots){
      const fresh=s.shots>lastShots; lastShots=s.shots;
      if(fresh&&s.started){
        stats.shots++; shotLayer();
        recoilSpring=Math.min(1,recoilSpring+.55);
        const dir=new THREE.Vector3(); camera.getWorldDirection(dir);
        const from=p.clone().add(new THREE.Vector3(0,1.35,0)).addScaledVector(dir,.8);
        const tgt=nearestEnemy(70);
        const end=tgt?new THREE.Vector3(tgt.x,tgt.y+1.25,tgt.z)
                     :from.clone().addScaledVector(dir,60);
        tracer(from,end,0xffe27a);
        impact(end,0xffe9a8,5,2.2);
      }
    }
    if(recoilSpring>.001){
      recoilSpring*=Math.pow(.0001,dt*2.6);
      if(window.__recoil) window.__recoil.pitch=
        Math.min(.12,(window.__recoil.pitch||0)+recoilSpring*dt*.55);
    }
    // FX decay
    for(const t of tracers) if(t.m.visible){
      t.m.material.opacity*=Math.pow(.000001,dt*5);
      if(now>t.until||t.m.material.opacity<.03) t.m.visible=false;
    }
    for(const sp of sparks) if(sp.life>0){
      sp.life-=dt; sp.vel.y-=7*dt;
      sp.m.position.addScaledVector(sp.vel,dt);
      sp.m.material.opacity=Math.max(0,sp.life/.4);
      if(sp.life<=0) sp.m.visible=false;
    }
    if(!s||!s.started){ ring.visible=false; return; }
    let ringShown=false;
    for(const f of fighters()){
      if(f.kind==='civ'||f.kind==='ally') continue;
      const m=M(f);
      // hit react: hp dropped since last tick
      if(f.alive&&f.hp<m.hp-.5){
        const dmg=m.hp-f.hp, kill=f.hp<=0;
        m.stagger=Math.max(m.stagger,clamp(.3+dmg/90,.3,.95));
        m.tilt=Math.min(1,.4+dmg/70); m.tiltAxis=Math.random()<.5?-1:1;
        f.fireT=Math.max(f.fireT||0,.45); // stagger interrupts their shot
        const dx=f.x-p.x,dz=f.z-p.z,d=Math.max(.6,Math.hypot(dx,dz));
        const kb=clamp(dmg/38,.25,1.5);
        const nx=f.x+dx/d*kb,nz=f.z+dz/d*kb;
        if(!inSafe(nx,nz)&&d<60){ f.x=nx; f.z=nz;
          if(f.group) f.group.position.set(f.x,f.y,f.z); }
        impact(new THREE.Vector3(f.x,f.y+1.3,f.z),kill?0xff3344:0xff8c1a,kill?22:11,kill?5.5:3.6);
        hitThud(kill); stats.staggers++;
        if(kill) bark(f,'kill',true);
        else if(f.hp<30&&!m.lowBarked){ m.lowBarked=true; bark(f,'lowhp'); }
        else if(Math.random()<.35) bark(f,'stagger');
      }
      if(!f.alive){ m.hp=f.hp; continue; }
      m.hp=f.hp;
      if(!f.active||!f.group||f.riding) continue;
      const dP=Math.hypot(p.x-f.x,p.z-f.z);
      // stagger tilt decay (body language, no camera writes)
      if(m.stagger>0){
        m.stagger-=dt;
        f.group.rotation.x=m.tilt*.38*m.tiltAxis*Math.max(0,m.stagger);
        if(m.stagger<=0) f.group.rotation.x=0;
        continue; // staggered: no flank/melee this tick
      }
      const hostile=(f.provoked>0&&dP<52)||(dP<24&&!['pink','facets','rig'].includes(f.faction.id));
      if(!hostile||inSafe(p.x,p.z)) continue;
      // enemy melee: close + windup telegraph + strike (interruptible)
      m.meleeCd-=dt;
      if(dP<2.9&&m.meleeCd<=0){
        if(m.windup<=0){ m.windup=.55; bark(f,'melee'); }
        m.windup-=dt;
        ring.position.set(f.x,.15,f.z);
        const sc=1.4-m.windup; ring.scale.set(sc,sc,sc);
        ring.material.opacity=.85; ring.visible=true; ringShown=true;
        if(m.windup<=0){
          m.meleeCd=1.7; stats.enemyMelee++;
          punchSound(2);
          if(dP<3.6&&P.hurtPlayer) P.hurtPlayer(7+Math.random()*5);
          impact(new THREE.Vector3(p.x,p.y+.6,p.z),0xff3344,12,3.6);
        }
        continue;
      }
      if(dP>40) continue;
      // flank / cover / rush steering (post-move nudge, playable owns base AI)
      const toPx=(p.x-f.x)/Math.max(1,dP), toPz=(p.z-f.z)/Math.max(1,dP);
      const perpX=-toPz, perpZ=toPx;
      if(m.role==='cover'||f.hp<45){
        if(!m.coverPt||now>m.coverUntil){
          m.coverPt=coverPointFor(f); m.coverUntil=now+4200;
          if(m.coverPt){ stats.coverTakes++; if(!m.barkedRole){m.barkedRole=true;bark(f,'cover');} }
        }
        if(m.coverPt){
          const arrived=moveToward(f,m.coverPt.x,m.coverPt.z,4.6,dt);
          if(arrived){ // crouch-peek behind cover
            f.group.scale.y=.84+Math.sin(now/420+f.phase)*.06;
            f.fireT=Math.max(f.fireT||0,.25);
          } else f.group.scale.y=1;
          continue;
        }
      }
      if(f.group.scale.y!==1) f.group.scale.y=1;
      if(m.role==='flankL'||m.role==='flankR'){
        if(dP>11&&dP<38){
          const side=m.role==='flankL'?1:-1;
          const tx=f.x+perpX*side*10+toPx*2, tz=f.z+perpZ*side*10+toPz*2;
          if(moveToward(f,tx,tz,3.1,dt)||Math.random()<dt*.2){
            stats.flanks++;
            if(!m.barkedRole){ m.barkedRole=true; bark(f,'flank'); }
          }
        }
      } else if(m.role==='rush'&&dP>3.4&&dP<26){
        moveToward(f,p.x,p.z,2.2,dt); // closes for brawl range
      }
    }
    if(!ringShown) ring.visible=false;
  }
  if(window.__cplRegisterTick) window.__cplRegisterTick('action-feel-dec31',tick);
  else setInterval(()=>tick(.05),50);

  const api={brawl,bark,stats:()=>({...stats,comboStep}),
    audit:()=>({roles:'flankL/flankR/cover/rush by seq',brawlKey:'F',button:'👊',
      combo:COMBO.map(c=>c.name+' '+c.dmg),...stats})};
  window.__actionFeel=api;
  return api;
}
