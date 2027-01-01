// BRAWL CROSSROADS — SOUL CROSSROADS BRAWL (Pope Dec31 10:46PM videos:
// one fighter vs many, restaurant tables/chairs break, throws, knockdowns,
// night yard). Original Soul Economy names only, no Sega IP/assets.
// Consent arena on War Row yard (8,-52): waves 1v3 -> 1v4 -> 1v5 real GLB
// fighters surround/flank, attack in turns (token system, never all at
// once), strike-throw-guard triangle: J strike combo, K throw (hurl into
// destructible table/chair/crate = break + bonus), L guard (blocks strikes,
// throws punish guard — theirs and yours). KO not kill: no heat, Pink safe
// untouched, payout one wallet + Soul Collection plushie. Zoom/camera
// untouched, engine tick, no rAF. Keys N start, J strike, K throw, L guard.
export function installBrawlCrossroads({THREE,scene,camera,player}){
  if(window.__brawlCrossroads) return window.__brawlCrossroads;
  const AX=8,AZ=-52,R=10; // arena center/radius, War Row yard east of duel ring
  const stats={brawls:0,wavesCleared:0,kos:0,throws:0,breaks:0,hits:0,guarded:0,thrownBy:0,payout:0};
  const LINES=['One soul against the whole block?!','He really stepped in alone!',
    'Throw him through a table!','Pink Cloud don\'t fold!','Watch the flank, watch the flank!',
    'That uppercut had rent due!','Somebody call Rosa, this is a show!',
    'Guard all day, get thrown all day!','222! 222!','He\'s still standing?!'];
  // ---------- arena: yard slab, neon ring, sign, destructibles ----------
  const arena=new THREE.Group(); arena.name='soul-crossroads-brawl';
  arena.position.set(AX,0,AZ); scene.add(arena);
  const slab=new THREE.Mesh(new THREE.CircleGeometry(R,40),
    new THREE.MeshStandardMaterial({color:0x14101c,roughness:.35,metalness:.4}));
  slab.rotation.x=-Math.PI/2; slab.position.y=.04; arena.add(slab);
  const ring=new THREE.Mesh(new THREE.RingGeometry(R-.35,R,56),
    new THREE.MeshBasicMaterial({color:0xffd700,transparent:true,opacity:.85,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2; ring.position.y=.06; arena.add(ring);
  function signTex(txt,fg){ const c=document.createElement('canvas'); c.width=1024;c.height=128;
    const g=c.getContext('2d'); g.fillStyle='#0a0614'; g.fillRect(0,0,1024,128);
    g.font='900 72px system-ui'; g.textAlign='center'; g.fillStyle=fg;
    g.shadowColor=fg; g.shadowBlur=26; g.fillText(txt,512,88);
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(11,1.4),
    new THREE.MeshBasicMaterial({map:signTex('🥊 SOUL CROSSROADS BRAWL','#ff2e88')}));
  sign.position.set(0,4.6,-R-.5); arena.add(sign);
  for(const sx of[-1,1]){ const post=new THREE.Mesh(new THREE.BoxGeometry(.3,4.6,.3),
    new THREE.MeshStandardMaterial({color:0x1a0f1e,roughness:.5,metalness:.3}));
    post.position.set(sx*5.4,2.3,-R-.5); arena.add(post); }
  // destructible tables/chairs/crates (restaurant+yard), physics-lite debris
  const props=[],debris=[];
  const wood=new THREE.MeshStandardMaterial({color:0x8a5a33,roughness:.8});
  const woodD=new THREE.MeshStandardMaterial({color:0x5d3c20,roughness:.85});
  function makeProp(kind,x,z){
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=Math.random()*3;
    if(kind==='table'){ const top=new THREE.Mesh(new THREE.BoxGeometry(1.7,.09,1.1),wood);
      top.position.y=.78; g.add(top);
      for(const[lx,lz]of[[-.75,-.45],[.75,-.45],[-.75,.45],[.75,.45]]){
        const leg=new THREE.Mesh(new THREE.BoxGeometry(.08,.78,.08),woodD);
        leg.position.set(lx,.39,lz); g.add(leg); } }
    else if(kind==='chair'){ const seat=new THREE.Mesh(new THREE.BoxGeometry(.48,.07,.48),wood);
      seat.position.y=.47; g.add(seat);
      const back=new THREE.Mesh(new THREE.BoxGeometry(.48,.6,.07),woodD);
      back.position.set(0,.82,-.21); g.add(back);
      for(const[lx,lz]of[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]]){
        const leg=new THREE.Mesh(new THREE.BoxGeometry(.06,.47,.06),woodD);
        leg.position.set(lx,.23,lz); g.add(leg); } }
    else { const box=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),woodD);
      box.position.y=.45; g.add(box);
      const lid=new THREE.Mesh(new THREE.BoxGeometry(.96,.1,.96),wood);
      lid.position.y=.93; g.add(lid); }
    arena.add(g);
    const p={kind,g,x:AX+x,z:AZ+z,home:[x,z],broken:false,hp:kind==='crate'?2:1};
    props.push(p); return p;
  }
  const PROP_SPOTS=[['table',-4.5,-3],['chair',-3.4,-3.2],['chair',-5.6,-2.6],
    ['table',4.6,-2.8],['chair',3.6,-3.4],['crate',-5.5,3.5],['crate',-4.5,4.4],
    ['table',4.8,3.6],['chair',5.8,2.8],['crate',0,-6.5],['chair',1.2,-6.2],['crate',-1.4,6.3]];
  PROP_SPOTS.forEach(([k,x,z])=>makeProp(k,x,z));
  function breakProp(p,bonus){
    if(p.broken) return 0; p.broken=true; stats.breaks++;
    // splinter debris burst, pieces tumble and settle, prop collapses flat
    p.g.children.forEach((m,i)=>{ const d=m.clone();
      d.position.set(p.x,.6+Math.random()*.5,p.z); scene.add(d);
      debris.push({m:d,vx:(Math.random()-.5)*5,vy:2.5+Math.random()*2.5,
        vz:(Math.random()-.5)*5,rx:(Math.random()-.5)*9,rz:(Math.random()-.5)*9,life:2.6}); });
    p.g.visible=false; sfx('break');
    say('💥 '+p.kind.toUpperCase()+' SMASHED'+(bonus?' +$'+bonus+' CROWD BONUS':''));
    return bonus||0;
  }
  function resetProps(){ for(const p of props){ p.broken=false; p.hp=p.kind==='crate'?2:1;
    p.g.visible=true; p.g.rotation.set(0,Math.random()*3,0); } }
  // ---------- HUD banner + crowd subtitle + buttons ----------
  const hud=document.createElement('div'); hud.id='brawl-crossroads-hud';
  hud.style.cssText='position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:10023;'+
    'pointer-events:none;font:900 clamp(17px,2.6vw,27px) system-ui;color:#fff;text-align:center;'+
    'opacity:0;transition:opacity .15s;text-shadow:0 2px 10px #000,0 0 24px rgba(255,215,0,.85)';
  document.body.appendChild(hud); let hudT=0;
  function say(t,ms){ hud.textContent=t; hud.style.opacity=1;
    clearTimeout(hudT); hudT=setTimeout(()=>hud.style.opacity=0,ms||1700); }
  const sub=document.createElement('div'); sub.id='brawl-crowd-sub';
  sub.style.cssText='position:fixed;left:50%;bottom:19%;transform:translateX(-50%);z-index:10023;'+
    'pointer-events:none;font:800 clamp(15px,2.2vw,21px) system-ui;color:#ffd700;text-align:center;'+
    'opacity:0;transition:opacity .2s;text-shadow:0 2px 8px #000;background:rgba(8,4,16,.55);'+
    'padding:5px 16px;border-radius:12px;max-width:92vw';
  document.body.appendChild(sub); let subT=0,lastLine='';
  function crowd(){ let l=LINES[Math.floor(Math.random()*LINES.length)];
    if(l===lastLine) l=LINES[(LINES.indexOf(l)+1)%LINES.length]; lastLine=l;
    sub.textContent='🗣️ “'+l+'”'; sub.style.opacity=1;
    clearTimeout(subT); subT=setTimeout(()=>sub.style.opacity=0,2600); }
  // ---------- audio ----------
  let AC=null;
  function sfx(kind){ try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
    o.connect(g); g.connect(AC.destination);
    if(kind==='break'){ o.type='square'; o.frequency.setValueAtTime(320,t);
      o.frequency.exponentialRampToValueAtTime(70,t+.22); g.gain.setValueAtTime(.14,t); }
    else if(kind==='throw'){ o.type='sawtooth'; o.frequency.setValueAtTime(500,t);
      o.frequency.exponentialRampToValueAtTime(1400,t+.16); g.gain.setValueAtTime(.05,t); }
    else if(kind==='ko'){ o.type='triangle'; o.frequency.setValueAtTime(220,t);
      o.frequency.exponentialRampToValueAtTime(40,t+.4); g.gain.setValueAtTime(.2,t); }
    else { o.type='triangle'; o.frequency.setValueAtTime(170,t);
      o.frequency.exponentialRampToValueAtTime(65,t+.15); g.gain.setValueAtTime(.15,t); }
    g.gain.exponentialRampToValueAtTime(.0001,t+.45); o.start(t); o.stop(t+.46);
  }catch(e){} }
  // ---------- brawl state ----------
  const COMBO=[{name:'JAB',dmg:11},{name:'CROSS',dmg:15},{name:'HOOK',dmg:20},
    {name:'SOUL UPPERCUT',dmg:30,kd:true}];
  let active=false,wave=0,crew=[],combo=0,comboUntil=0,strikeCd=0,throwCd=0,
      guardUntil=0,hitstopUntil=0,tokenT=0,bonusCash=0,betweenT=0;
  const WAVES=[3,4,5];
  function fighters(){ const s=window.__playable&&window.__playable.state;
    return s&&Array.isArray(s.fighters)?s.fighters:[]; }
  function notify(t){ if(window.__pinkNotify) window.__pinkNotify(t,'brawl','Soul Crossroads'); }
  function mpSend(act){ const mp=window.__multiplayer;
    if(mp&&mp.send) mp.send({t:'melee',act:'brawl-'+act,
      x:+player.position.x.toFixed(2),z:+player.position.z.toFixed(2),
      ry:+player.rotation.y.toFixed(3)}); }
  function recruit(n){
    const p=player.position;
    const pool=fighters().filter(f=>f.alive&&f.active&&f.group&&f.kind!=='civ'&&
      f.kind!=='ally'&&!f.riding&&!f._brawl)
      .sort((a,b)=>Math.hypot(a.x-AX,a.z-AZ)-Math.hypot(b.x-AX,b.z-AZ));
    crew=[];
    for(let i=0;i<Math.min(n,pool.length);i++){
      const f=pool[i],a=(i/n)*Math.PI*2+.6;
      f._brawl={home:[f.x,f.z],hp:f.hp,ko:false,slot:a,state:'circle',
        windup:0,nextAt:0,downUntil:0,fly:null,guard:Math.random()<.4};
      f.x=AX+Math.cos(a)*(R-2.2); f.z=AZ+Math.sin(a)*(R-2.2); f.y=0;
      f.hp=75+wave*15; f.provoked=0; f.fireT=999;
      if(f.gunWrap) f.gunWrap.visible=false;
      if(f.group){ f.group.position.set(f.x,0,f.z); f.group.rotation.x=0; }
      crew.push(f);
    }
    return crew.length;
  }
  function releaseCrew(restore){
    for(const f of crew){ if(f._brawl){ if(restore){ f.x=f._brawl.home[0]; f.z=f._brawl.home[1];
        f.hp=Math.max(f.hp,f._brawl.hp); }
      if(f.group){ f.group.position.set(f.x,f.y||0,f.z); f.group.rotation.x=0; }
      if(f.gunWrap) f.gunWrap.visible=true; f.provoked=0; f.fireT=1.5; delete f._brawl; } }
    crew=[];
  }
  function start(){
    if(active){ say('🥊 brawl already live — J strike · K throw · L guard'); return false; }
    const d=Math.hypot(player.position.x-AX,player.position.z-AZ);
    if(d>R+16){ say('🥊 SOUL CROSSROADS BRAWL — War Row yard (8,-52), walk in and press N');
      notify('🥊 Brawl pit is on War Row yard (8,-52) — walk in, press N'); return false; }
    resetProps(); wave=0; bonusCash=0; active=true; stats.brawls++;
    player.position.x=AX; player.position.z=AZ+2;
    nextWave(); mpSend('start'); return true;
  }
  function nextWave(){
    const n=WAVES[wave],got=recruit(n);
    if(!got){ end(false,'no fighters nearby to step in'); return; }
    say('🥊 WAVE '+(wave+1)+' — 1 vs '+got+' · J strike · K throw · L guard',2600);
    crowd(); tokenT=performance.now()+900;
  }
  function end(won,why){
    active=false; releaseCrew(true);
    if(won){ const pay=180+bonusCash; stats.payout+=pay;
      if(window.__cplWallet) window.__cplWallet.add(pay);
      if(window.__soulCollection) window.__soulCollection.drop('receipts',true);
      say('🏆 CROSSROADS CHAMPION — +$'+pay+' + Receipt plushie',3400);
      notify('🏆 Soul Crossroads Brawl cleared 1v3→1v5: +$'+pay+' one wallet + Receipt plushie in Soul Collection');
      crowd(); mpSend('champion');
    } else { say('🥊 brawl over'+(why?' — '+why:''),2400); }
  }
  function nearest(maxD){
    const p=player.position; let best=null,bd=maxD;
    for(const f of crew){ if(!f._brawl||f._brawl.ko) continue;
      const d=Math.hypot(f.x-p.x,f.z-p.z); if(d<bd){bd=d;best=f;} }
    return best;
  }
  function damage(f,dmg,kd,label){
    const now=performance.now(); stats.hits++;
    f.hp-=dmg; f.staggerUntil=now+(kd?520:300); f.provoked=0;
    if(f.hpBar) f.hpBar.scale.x=Math.max(0,f.hp/100);
    hitstopUntil=now+(kd?150:75); sfx(kd?'ko':'hit');
    const p=player.position,d=Math.max(.5,Math.hypot(f.x-p.x,f.z-p.z));
    const kb=kd?2.6:1.0;
    f.x+=(f.x-p.x)/d*kb; f.z+=(f.z-p.z)/d*kb;
    clampArena(f);
    if(f.group) f.group.position.set(f.x,f.y||0,f.z);
    if(f.hp<=0&&!f._brawl.ko){ f._brawl.ko=true; stats.kos++;
      f.hp=1; f._brawl.downUntil=now+999999;
      if(f.group) f.group.rotation.x=-Math.PI/2*.92;
      say('💥 KO — '+(label||'down')+' · '+crew.filter(c=>!c._brawl.ko).length+' left');
      crowd(); checkWave();
    } else if(kd){ f._brawl.downUntil=now+1500;
      if(f.group) f.group.rotation.x=-Math.PI/2*.92;
      say('🥊 '+label+' — KNOCKDOWN'); }
    else say('🥊 '+label+(combo>0?'  x'+(combo+1):''));
  }
  function clampArena(f){ const dx=f.x-AX,dz=f.z-AZ,d=Math.hypot(dx,dz);
    if(d>R-1){ f.x=AX+dx/d*(R-1); f.z=AZ+dz/d*(R-1); } }
  function checkWave(){
    if(!active||crew.some(c=>!c._brawl.ko)) return;
    stats.wavesCleared++; wave++;
    releaseCrew(true);
    if(wave>=WAVES.length){ end(true); return; }
    say('🥊 WAVE CLEARED — next crew stepping in…',2200); crowd();
    betweenT=performance.now()+2200;
  }
  function strike(){
    const now=performance.now();
    if(!active){ return start(); }
    if(now<strikeCd||now<hitstopUntil) return false;
    if(now>comboUntil) combo=0;
    strikeCd=now+330;
    const f=nearest(3.4),hit=COMBO[combo];
    const p=player.position;
    if(f){ const d=Math.hypot(f.x-p.x,f.z-p.z);
      if(d>2.0){ const step=Math.min(1.8,d-1.6);
        p.x+=(f.x-p.x)/d*step; p.z+=(f.z-p.z)/d*step; }
      player.rotation.y=Math.atan2(f.x-p.x,f.z-p.z);
      // guarding fighters block strikes — throw punishes guard (triangle)
      if(f._brawl.guard&&Math.random()<.55&&!hit.kd){ stats.guarded++;
        say('🛡️ BLOCKED — K THROW breaks guard'); sfx('hit');
        combo=0; return true; }
      damage(f,hit.dmg,!!hit.kd,hit.name);
      combo=(combo+1)%COMBO.length; comboUntil=now+1500;
    } else { combo=0; say('🥊 '+hit.name+' — whiff, close the distance'); }
    return true;
  }
  function throwFighter(){
    const now=performance.now();
    if(!active||now<throwCd||now<hitstopUntil) return false;
    const f=nearest(2.8);
    if(!f){ say('🤼 K throw — get close and grab one'); return false; }
    throwCd=now+900; stats.throws++; sfx('throw');
    const p=player.position;
    player.rotation.y=Math.atan2(f.x-p.x,f.z-p.z);
    // hurl toward nearest unbroken prop if one is in range, else open floor
    let target=null,bd=9;
    for(const pr of props){ if(pr.broken) continue;
      const d=Math.hypot(pr.x-f.x,pr.z-f.z); if(d<bd){bd=d;target=pr;} }
    const tx=target?target.x:f.x+(f.x-p.x)*2.2, tz=target?target.z:f.z+(f.z-p.z)*2.2;
    f._brawl.fly={t:0,from:[f.x,f.z],to:[tx,tz],prop:target};
    say('🤼 THROW'+(target?' — INTO THE '+target.kind.toUpperCase()+'!':'!'));
    crowd(); return true;
  }
  function guard(){ guardUntil=performance.now()+650;
    if(active) say('🛡️ GUARD — strikes blocked, throws still land'); return true; }
  function hurt(dmg,byThrow){
    const now=performance.now(),S=window.__playable&&window.__playable.state;
    if(!byThrow&&now<guardUntil){ stats.guarded++; say('🛡️ GUARDED — now J counter'); return; }
    if(S) S.health=Math.max(15,(S.health||100)-dmg); // consent arena: floor 15, no death/heat
    sfx('hit'); say(byThrow?'🤼 THROWN — guard doesn\'t stop throws':'💥 caught one — L guard, J counter');
  }
  addEventListener('keydown',e=>{
    if(e.repeat||/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'')) return;
    if(e.code==='KeyN') start();
    else if(e.code==='KeyJ') strike();
    else if(e.code==='KeyK') throwFighter();
    else if(e.code==='KeyL') guard();
  });
  const bar=document.createElement('div'); bar.id='brawl-crossroads-bar';
  bar.style.cssText='position:fixed;right:16px;bottom:52%;z-index:10021;display:flex;flex-direction:column;gap:8px';
  for(const[label,fn,title]of[['🥊',start,'Soul Crossroads Brawl (N) — War Row yard 8,-52'],
      ['👊',strike,'Strike combo (J)'],['🤼',throwFighter,'Throw into furniture (K)'],
      ['🛡️',guard,'Guard (L)']]){
    const b=document.createElement('button'); b.textContent=label; b.title=title;
    b.style.cssText='width:58px;height:58px;border-radius:50%;border:3px solid #ffd700;'+
      'background:rgba(16,8,4,.8);font-size:26px;cursor:pointer;color:#fff';
    b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();fn();});
    bar.appendChild(b);
  }
  document.body.appendChild(bar);
  // ---------- tick: surround/flank, token attacks, throws, debris ----------
  function tick(dt){
    dt=dt||.016; const now=performance.now();
    ring.material.opacity=.6+.35*Math.sin(now*.004);
    for(let i=debris.length-1;i>=0;i--){ const d=debris[i]; d.life-=dt;
      d.vy-=12*dt; d.m.position.x+=d.vx*dt; d.m.position.y+=d.vy*dt; d.m.position.z+=d.vz*dt;
      if(d.m.position.y<.15){ d.m.position.y=.15; d.vy*=-.3; d.vx*=.6; d.vz*=.6; }
      d.m.rotation.x+=d.rx*dt; d.m.rotation.z+=d.rz*dt;
      if(d.life<=0){ scene.remove(d.m); debris.splice(i,1); } }
    if(!active) return;
    if(betweenT&&now>=betweenT){ betweenT=0; nextWave(); }
    if(now<hitstopUntil) return; // hitstop freeze
    const p=player.position;
    // keep player in the pit while brawling (consent ring), camera untouched
    const pd=Math.hypot(p.x-AX,p.z-AZ);
    if(pd>R+.5){ p.x=AX+(p.x-AX)/pd*(R+.5); p.z=AZ+(p.z-AZ)/pd*(R+.5); }
    // token: ONE attacker at a time, others circle/flank — readable 1vMany
    let attacker=crew.find(f=>f._brawl&&!f._brawl.ko&&f._brawl.state==='attack');
    if(!attacker&&now>=tokenT){
      const cands=crew.filter(f=>f._brawl&&!f._brawl.ko&&!f._brawl.fly&&now>=f._brawl.downUntil);
      if(cands.length){ attacker=cands[Math.floor(Math.random()*cands.length)];
        attacker._brawl.state='attack'; attacker._brawl.windup=0; }
    }
    for(const f of crew){ const B=f._brawl; if(!B||B.ko) continue;
      f.provoked=0; f.fireT=999; // brawl AI owns them, no gunfire in the pit
      if(B.fly){ const fl=B.fly; fl.t+=dt*2.4;
        const t=Math.min(1,fl.t);
        f.x=fl.from[0]+(fl.to[0]-fl.from[0])*t;
        f.z=fl.from[1]+(fl.to[1]-fl.from[1])*t;
        f.y=Math.sin(t*Math.PI)*1.6;
        if(f.group){ f.group.position.set(f.x,f.y,f.z); f.group.rotation.x=-t*2.4; }
        if(t>=1){ B.fly=null; f.y=0; clampArena(f);
          let bonus=0;
          if(fl.prop&&!fl.prop.broken){ bonus=breakProp(fl.prop,25); bonusCash+=bonus; }
          damage(f,fl.prop?30:20,true,fl.prop?'TABLE THROW':'THROW');
          if(f.group&&!B.ko) f.group.rotation.x=-Math.PI/2*.92;
        }
        continue;
      }
      if(now<B.downUntil) continue; // knocked down, getting up
      if(f.group&&f.group.rotation.x!==0) f.group.rotation.x=0;
      const d=Math.hypot(p.x-f.x,p.z-f.z);
      if(B.state==='attack'){
        if(d>1.9){ const sp=3.6*dt; f.x+=(p.x-f.x)/d*sp; f.z+=(p.z-f.z)/d*sp; }
        else if(!B.windup){ B.windup=now+560;
          say('⚠️ incoming — L GUARD or K THROW him',850); }
        if(B.windup&&now>=B.windup){ B.windup=0; B.state='circle';
          tokenT=now+650+Math.random()*700;
          if(d<2.7){ if(Math.random()<.28){ stats.thrownBy++; hurt(13,true); }
            else hurt(8+Math.random()*6,false); }
        }
      } else { // circle/flank: hold ring slot around player, drift to flank
        B.slot+=dt*.35*(crew.indexOf(f)%2?1:-1);
        const tx=p.x+Math.cos(B.slot)*4.6, tz=p.z+Math.sin(B.slot)*4.6;
        const dd=Math.hypot(tx-f.x,tz-f.z);
        if(dd>.4){ const sp=Math.min(dd,2.7*dt); f.x+=(tx-f.x)/dd*sp; f.z+=(tz-f.z)/dd*sp; }
      }
      clampArena(f);
      if(f.group){ f.group.position.set(f.x,f.y||0,f.z);
        f.group.rotation.y=Math.atan2(p.x-f.x,p.z-f.z); }
    }
  }
  if(window.__cplRegisterTick) window.__cplRegisterTick('brawl-crossroads-dec31',tick);
  else setInterval(()=>tick(.05),50);
  const api={start,strike,throw:throwFighter,guard,
    stats:()=>Object.assign({},stats,{active,wave:wave+1,
      standing:crew.filter(c=>c._brawl&&!c._brawl.ko).length,
      propsBroken:props.filter(p=>p.broken).length,bonusCash}),
    audit:()=>({arena:[AX,AZ],keys:'N start J strike K throw L guard',
      waves:WAVES,active,wave:wave+1,crew:crew.length,
      standing:crew.filter(c=>c._brawl&&!c._brawl.ko).length,
      props:props.map(p=>p.kind+(p.broken?':broken':''))})};
  window.__brawlCrossroads=api;
  return api;
}
export default installBrawlCrossroads;
