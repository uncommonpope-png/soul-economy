// MELEE PvP — SOUL BLADE DUELS (Pope Dec31 melee video: wet neon street,
// katana lock-on, dodge, parry, slash trails, hitstop, knockdown).
// Original Soul Economy names only. Additive over playable ONE combat
// authority (damageFighter/hurtPlayer). Multiplayer ghost sync rides
// __multiplayer socket {t:'melee'}. Zoom/camera untouched. Engine tick.
export function installMeleePvp({THREE,scene,camera,player}){
  if(window.__meleePvp) return window.__meleePvp;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const stats={locks:0,slashes:0,hits:0,parries:0,dodges:0,knockdowns:0,ripostes:0,mpSent:0,mpSeen:0};
  const SAFE=(x,z)=>Math.abs(x)<16&&z>-38&&z<20;
  // ---- wet neon duel ring on War Row (0,-60): reflective disc, puddle
  // streaks, Soul gate posts, rain sheen — the video's street, original.
  const arena=new THREE.Group(); arena.name='soul-blade-arena'; arena.position.set(0,0,-60); scene.add(arena);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(9,48),
    new THREE.MeshStandardMaterial({color:0x0b1020,roughness:.12,metalness:.85}));
  disc.rotation.x=-Math.PI/2; disc.position.y=.03; arena.add(disc);
  const ring=new THREE.Mesh(new THREE.RingGeometry(8.6,9,64),
    new THREE.MeshBasicMaterial({color:0xff2e88,transparent:true,opacity:.9,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2; ring.position.y=.05; arena.add(ring);
  const ring2=ring.clone(); ring2.material=new THREE.MeshBasicMaterial({color:0x2ee6c8,transparent:true,opacity:.55,side:THREE.DoubleSide});
  ring2.scale.setScalar(.72); arena.add(ring2);
  for(let i=0;i<26;i++){ // neon puddle streaks on wet asphalt
    const a=Math.random()*Math.PI*2,r=2+Math.random()*7;
    const s=new THREE.Mesh(new THREE.PlaneGeometry(.14+Math.random()*.3,1+Math.random()*2.4),
      new THREE.MeshBasicMaterial({color:[0xff2e88,0x2ee6c8,0xffd700,0x7a5cff][i%4],transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false}));
    s.rotation.x=-Math.PI/2; s.rotation.z=a; s.position.set(Math.cos(a)*r,.045,Math.sin(a)*r); arena.add(s);
  }
  for(const sx of[-1,1]){ // Soul gate posts + crossbeam, pink neon edge
    const post=new THREE.Mesh(new THREE.BoxGeometry(.32,4.4,.32),
      new THREE.MeshStandardMaterial({color:0x1a0f1e,roughness:.5,metalness:.3}));
    post.position.set(sx*3.4,2.2,-8.6); arena.add(post);
    const edge=new THREE.Mesh(new THREE.BoxGeometry(.07,4.4,.07),
      new THREE.MeshBasicMaterial({color:0xff2e88}));
    edge.position.set(sx*3.4-.18,2.2,-8.6); arena.add(edge);
  }
  const beam=new THREE.Mesh(new THREE.BoxGeometry(8.4,.3,.36),
    new THREE.MeshStandardMaterial({color:0x1a0f1e,roughness:.5,metalness:.3}));
  beam.position.set(0,4.45,-8.6); arena.add(beam);
  const beamGlow=new THREE.Mesh(new THREE.BoxGeometry(8.4,.07,.07),
    new THREE.MeshBasicMaterial({color:0xffd700}));
  beamGlow.position.set(0,4.28,-8.6); arena.add(beamGlow);
  // ---- katana in hand (blade/t guard/grip), swings on slash ----
  const blade=new THREE.Group(); blade.name='soul-blade';
  const steel=new THREE.Mesh(new THREE.BoxGeometry(.035,1.05,.09),
    new THREE.MeshStandardMaterial({color:0xdfe8ff,roughness:.15,metalness:.95,emissive:0x223355}));
  steel.position.y=.72; blade.add(steel);
  const edgeGlow=new THREE.Mesh(new THREE.BoxGeometry(.012,1.05,.012),
    new THREE.MeshBasicMaterial({color:0x2ee6c8}));
  edgeGlow.position.set(0,.72,.05); blade.add(edgeGlow);
  const guard=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.025,20),
    new THREE.MeshStandardMaterial({color:0xffd700,roughness:.3,metalness:.9}));
  guard.position.y=.18; blade.add(guard);
  const grip=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,.3,10),
    new THREE.MeshStandardMaterial({color:0x14081c,roughness:.8}));
  grip.position.y=.02; blade.add(grip);
  blade.position.set(.42,1.05,.18); blade.rotation.set(.5,0,-.4); blade.visible=false;
  player.add(blade);
  // ---- slash trail ribbon pool ----
  const trails=[];
  function trail(from,to,color){
    const g=new THREE.BufferGeometry().setFromPoints([from,to,
      from.clone().add(new THREE.Vector3(0,-.55,0)),to.clone().add(new THREE.Vector3(0,-.55,0))]);
    g.setIndex([0,1,2,1,3,2]);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,
      side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));
    scene.add(m); trails.push({m,life:.28});
  }
  // ---- HUD: lock reticle + duel banner, large bold ----
  const hud=document.createElement('div'); hud.id='melee-pvp-hud';
  hud.style.cssText='position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:10022;pointer-events:none;'+
    'font:900 clamp(17px,2.6vw,26px) system-ui;color:#fff;text-align:center;opacity:0;transition:opacity .15s;'+
    'text-shadow:0 2px 10px #000,0 0 24px rgba(255,46,136,.8)';
  document.body.appendChild(hud);
  let hudT=0;
  function say(t,ms){ hud.textContent=t; hud.style.opacity=1;
    clearTimeout(hudT); hudT=setTimeout(()=>hud.style.opacity=0,ms||1600); }
  const ret=document.createElement('div'); ret.id='melee-lock-reticle'; ret.textContent='◎';
  ret.style.cssText='position:fixed;z-index:10022;pointer-events:none;font:900 34px system-ui;color:#ff2e88;'+
    'text-shadow:0 0 14px #ff2e88,0 2px 6px #000;transform:translate(-50%,-50%);display:none';
  document.body.appendChild(ret);
  // ---- audio: steel whoosh/clang via WebAudio, one ctx ----
  let AC=null;
  function sfx(kind){
    try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)();
      const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
      o.connect(g); g.connect(AC.destination);
      if(kind==='slash'){ o.type='sawtooth'; o.frequency.setValueAtTime(1400,t);
        o.frequency.exponentialRampToValueAtTime(300,t+.14); g.gain.setValueAtTime(.06,t); }
      else if(kind==='parry'){ o.type='square'; o.frequency.setValueAtTime(2400,t);
        o.frequency.exponentialRampToValueAtTime(1800,t+.2); g.gain.setValueAtTime(.09,t); }
      else { o.type='triangle'; o.frequency.setValueAtTime(160,t);
        o.frequency.exponentialRampToValueAtTime(60,t+.18); g.gain.setValueAtTime(.16,t); }
      g.gain.exponentialRampToValueAtTime(.0001,t+.25); o.start(t); o.stop(t+.26);
    }catch(e){}
  }
  // ---- duel state ----
  let locked=null,combo=0,comboUntil=0,slashCd=0,parryUntil=0,riposteUntil=0,
      dodgeUntil=0,hitstopUntil=0,swingT=0,enemyNext=0,enemyWindup=0;
  const COMBO=[{name:'SOUL CUT',dmg:16},{name:'PINK ARC',dmg:20},{name:'222 FINISHER',dmg:34,kd:true}];
  function fighters(){ const s=window.__playable&&window.__playable.state;
    return s&&Array.isArray(s.fighters)?s.fighters:[]; }
  function mpSend(act,extra){
    const mp=window.__multiplayer;
    if(mp&&mp.send&&mp.send(Object.assign({t:'melee',act,
      x:+player.position.x.toFixed(2),z:+player.position.z.toFixed(2),
      ry:+player.rotation.y.toFixed(3)},extra||{}))) stats.mpSent++;
  }
  function lockOn(){
    const p=player.position; let best=null,bd=26;
    for(const f of fighters()){
      if(!f.alive||!f.active||f.kind==='civ'||f.kind==='ally'||f.riding) continue;
      if(SAFE(f.x,f.z)) continue;
      const d=Math.hypot(f.x-p.x,f.z-p.z); if(d<bd){bd=d;best=f;}
    }
    locked=(locked===best)?null:best;
    blade.visible=!!locked;
    if(locked){ stats.locks++; say('◎ LOCKED — '+(locked.faction||'RIVAL')+'  ·  V slash · Z dodge · X parry'); mpSend('lock'); }
    else say('◎ lock released');
    return !!locked;
  }
  function slash(){
    const now=performance.now();
    if(now<slashCd||now<hitstopUntil) return false;
    if(!locked) lockOn();
    if(now>comboUntil) combo=0;
    const riposte=now<riposteUntil;
    const hit=riposte?{name:'RIPOSTE',dmg:42,kd:true}:COMBO[combo];
    slashCd=now+340; swingT=1; blade.visible=true; stats.slashes++;
    sfx('slash');
    const p=player.position, dir=new THREE.Vector3();
    if(locked) dir.set(locked.x-p.x,0,locked.z-p.z).normalize();
    else camera.getWorldDirection(dir).setY(0).normalize();
    // lunge toward lock like the video's closing steps
    if(locked){ const d=Math.hypot(locked.x-p.x,locked.z-p.z);
      if(d>2.1){ const step=Math.min(2.6,d-1.7); p.x+=dir.x*step; p.z+=dir.z*step; }
      player.rotation.y=Math.atan2(dir.x,dir.z); }
    const from=p.clone().add(new THREE.Vector3(0,1.55,0)).addScaledVector(dir,.4);
    const side=new THREE.Vector3(-dir.z,0,dir.x);
    trail(from.clone().addScaledVector(side,combo%2?-.9:.9),
          from.clone().addScaledVector(dir,2.1).addScaledVector(side,combo%2?.9:-.9),
          riposte?0xffd700:0x2ee6c8);
    mpSend('slash',{combo});
    const f=locked;
    if(f&&f.alive&&Math.hypot(f.x-p.x,f.z-p.z)<3.1){
      stats.hits++; if(riposte){stats.ripostes++;riposteUntil=0;}
      hitstopUntil=now+(hit.kd?150:80); // hitstop freeze-frame bite
      sfx('hit');
      const pt=new THREE.Vector3(f.x,(f.y||0)+1.3,f.z);
      const P=window.__playable;
      if(P&&P.damageFighter) P.damageFighter(f,hit.dmg,true,pt,!!hit.kd);
      else { f.hp=Math.max(1,(f.hp||100)-hit.dmg); f.provoked=10; }
      const d=Math.max(.5,Math.hypot(f.x-p.x,f.z-p.z));
      const kb=hit.kd?3.2:1.1, nx=f.x+(f.x-p.x)/d*kb, nz=f.z+(f.z-p.z)/d*kb;
      if(!SAFE(nx,nz)){ f.x=nx; f.z=nz; if(f.group) f.group.position.set(f.x,f.y||0,f.z); }
      if(hit.kd&&f.group){ stats.knockdowns++; f._kdUntil=now+1600;
        f.group.rotation.x=-Math.PI/2*.92; say('⚔️ '+hit.name+' — KNOCKDOWN'); }
      else say('⚔️ '+hit.name+(combo>0?'  x'+(combo+1):''));
      combo=riposte?0:(combo+1)%3; comboUntil=now+1400;
    } else { combo=0; }
    return true;
  }
  function dodge(){
    const now=performance.now();
    if(now<dodgeUntil) return false;
    dodgeUntil=now+650; stats.dodges++; // i-frames window
    const p=player.position, dir=new THREE.Vector3();
    camera.getWorldDirection(dir).setY(0).normalize();
    const side=new THREE.Vector3(-dir.z,0,dir.x);
    const s=(locked&&Math.random()<.5)?-1:1;
    p.x+=side.x*2.6*s-dir.x*.8; p.z+=side.z*2.6*s-dir.z*.8;
    trail(p.clone().add(new THREE.Vector3(0,1.4,0)),
          p.clone().addScaledVector(side,-2.4*s).add(new THREE.Vector3(0,1.4,0)),0xff2e88);
    say('🌀 SOUL STEP'); mpSend('dodge'); return true;
  }
  function parry(){
    const now=performance.now();
    parryUntil=now+380; blade.visible=true; swingT=Math.max(swingT,.6);
    say('🛡️ PARRY STANCE'); mpSend('parry'); return true;
  }
  addEventListener('keydown',e=>{
    if(e.repeat||/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'')) return;
    if(e.code==='KeyQ') lockOn();
    else if(e.code==='KeyV') slash();
    else if(e.code==='KeyZ') dodge();
    else if(e.code==='KeyX'&&locked) parry();
  });
  const bar=document.createElement('div'); bar.id='melee-pvp-bar';
  bar.style.cssText='position:fixed;right:16px;bottom:36%;z-index:10021;display:flex;flex-direction:column;gap:8px';
  for(const[label,fn,title]of[['◎',lockOn,'Lock-on (Q)'],['⚔️',slash,'Soul Blade slash (V)'],
      ['🌀',dodge,'Soul Step dodge (Z)'],['🛡️',parry,'Parry (X)']]){
    const b=document.createElement('button'); b.textContent=label; b.title=title;
    b.style.cssText='width:58px;height:58px;border-radius:50%;border:3px solid #2ee6c8;'+
      'background:rgba(10,6,24,.78);font-size:26px;cursor:pointer;color:#fff';
    b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();fn();});
    bar.appendChild(b);
  }
  document.body.appendChild(bar);
  // ---- multiplayer ghost sync: remote slash/parry/dodge trails ----
  let mpWired=false;
  function wireMp(){
    const mp=window.__multiplayer;
    if(mpWired||!mp||!mp.on) return;
    mpWired=true;
    mp.on(m=>{
      if(!m||m.t!=='melee'||typeof m.x!=='number') return;
      stats.mpSeen++;
      const base=new THREE.Vector3(m.x,1.5,m.z);
      const dir=new THREE.Vector3(Math.sin(m.ry||0),0,Math.cos(m.ry||0));
      trail(base,base.clone().addScaledVector(dir,2.2),
        m.act==='parry'?0xffd700:m.act==='dodge'?0xff2e88:0x2ee6c8);
      if(m.act==='slash') sfx('slash');
      say('⚔️ '+(m.name||'A soul')+' '+String(m.act||'').toUpperCase()+' — duel live',1200);
    });
  }
  // ---- tick: reticle track, blade swing, enemy duel AI, knockdown rise ----
  const V=new THREE.Vector3();
  function tick(dt){
    const now=performance.now(); wireMp();
    ring.material.opacity=.65+.3*Math.sin(now*.004);
    for(let i=trails.length-1;i>=0;i--){ const t=trails[i]; t.life-=dt||.016;
      t.m.material.opacity=Math.max(0,t.life/.28)*.85;
      if(t.life<=0){ scene.remove(t.m); t.m.geometry.dispose(); trails.splice(i,1);} }
    if(swingT>0){ swingT=Math.max(0,swingT-(dt||.016)*4.2);
      const s=Math.sin((1-swingT)*Math.PI);
      blade.rotation.set(.5-s*1.9,0,-.4+s*1.5); }
    if(locked&&(!locked.alive||!locked.active)){ locked=null; ret.style.display='none'; }
    if(locked){
      V.set(locked.x,(locked.y||0)+1.9,locked.z).project(camera);
      if(V.z<1){ ret.style.display='block';
        ret.style.left=((V.x*.5+.5)*innerWidth)+'px';
        ret.style.top=((-V.y*.5+.5)*innerHeight)+'px'; }
      else ret.style.display='none';
      // enemy duel: close in, telegraph (red flash via reticle), strike
      const p=player.position, f=locked;
      const d=Math.hypot(f.x-p.x,f.z-p.z);
      const down=f._kdUntil&&now<f._kdUntil;
      if(f.group&&f._kdUntil&&now>=f._kdUntil){ f.group.rotation.x=0; f._kdUntil=0; }
      if(!down&&now>=hitstopUntil){
        if(d>2.4&&d<14){ const sp=3.4*(dt||.016);
          f.x+=(p.x-f.x)/d*sp; f.z+=(p.z-f.z)/d*sp;
          if(f.group) f.group.position.set(f.x,f.y||0,f.z); }
        else if(d<=2.4&&now>enemyNext&&!enemyWindup){ enemyWindup=now+520;
          ret.style.color='#ffd700'; say('⚠️ '+(f.faction||'RIVAL')+' winds up — X PARRY or Z DODGE',900); }
        if(enemyWindup&&now>=enemyWindup){ enemyWindup=0; enemyNext=now+1700;
          ret.style.color='#ff2e88';
          if(d<3.2){
            if(now<parryUntil){ stats.parries++; riposteUntil=now+1600; sfx('parry');
              hitstopUntil=now+120; say('🛡️ PARRIED — V RIPOSTE NOW'); mpSend('parried'); }
            else if(now<dodgeUntil){ say('🌀 dodged clean'); }
            else { const P=window.__playable;
              if(P&&P.hurtPlayer) P.hurtPlayer(9+Math.random()*6);
              sfx('hit'); say('💥 blade caught you — parry the wind-up'); }
          }
        }
      }
    } else ret.style.display='none';
  }
  if(window.__cplRegisterTick) window.__cplRegisterTick('melee-pvp-dec31',tick);
  else setInterval(()=>tick(.05),50);
  const api={lockOn,slash,dodge,parry,stats:()=>Object.assign({},stats),
    audit:()=>({locked:locked?(locked.faction||'rival'):null,arena:'War Row (0,-60)',
      keys:'Q lock · V slash · Z dodge · X parry',mpWired,stats:Object.assign({},stats)})};
  window.__meleePvp=api;
  return api;
}
export default installMeleePvp;
