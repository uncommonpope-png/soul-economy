// SHOOTING FEEL (Pope Dec 31: rigging/shooting/effects/sound way better)
// Additive layer over playable-game (ONE authority stays). No zoom/camera
// distance/FOV writes. Upper-body aim pitch split spine/chest/head, left-hand
// two-bone IK to fore-grip (magwell on reload), shoulder recoil spring,
// extra muzzle light/smoke/sparks/shells, louder layered shot transient.
export function installShootingFeel({THREE,scene,camera,player}){
  if(window.__shootingFeel) return window.__shootingFeel;
  const root=new THREE.Group(); root.name='shooting-feel'; scene.add(root);
  const V=()=>new THREE.Vector3(), Q=()=>new THREE.Quaternion();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
  // ---- bone resolve (broad spellings: main-eight, KayKit, low-poly PT) ----
  const RX={spine:/spine|hips|pelvis|quadril/i,chest:/chest|torso|upper_?body|peito/i,
    neck:/neck|pescoco/i,head:/head|cabeca/i,
    uaL:/upper_?arm[._]?l|upperarm[._]?l|arm[._]?l$|braco[._]?e|leftarm/i,
    faL:/fore_?arm[._]?l|forearm[._]?l|lower_?arm[._]?l|antebraco[._]?e|leftforearm/i,
    handL:/hand[._]?l|mao[._]?e|handslot[._]?l/i,
    handR:/hand[._]?r|mao[._]?d|handslot[._]?r/i,uaR:/upper_?arm[._]?r|upperarm[._]?r|braco[._]?d|rightarm/i};
  const cache=new WeakMap();
  function bones(body){ let b=cache.get(body); if(b) return b; b={};
    body.traverse(o=>{ if(!o.isBone&&o.type!=='Bone') return;
      for(const k in RX) if(!b[k]&&RX[k].test(o.name)) b[k]=o; });
    cache.set(body,b); return b; }
  // ---- two-bone IK: rotate upper+fore so wrist reaches target ----
  const _s=V(),_e=V(),_w=V(),_t=V(),_d1=V(),_d2=V(),_q=Q(),_pq=Q();
  function aimBoneAt(bone,fromPos,target,blend){
    if(!bone) return;
    bone.getWorldPosition(_s); _d1.copy(fromPos).sub(_s); _d2.copy(target).sub(_s);
    if(_d1.lengthSq()<1e-6||_d2.lengthSq()<1e-6) return;
    _d1.normalize(); _d2.normalize(); _q.setFromUnitVectors(_d1,_d2);
    bone.parent.getWorldQuaternion(_pq); _pq.invert();
    const local=_pq.clone().multiply(_q).multiply(bone.parent.getWorldQuaternion(Q()));
    bone.quaternion.slerp(local.multiply(bone.quaternion),blend);
    bone.updateWorldMatrix(true,true);
  }
  function leftIK(body,target,blend){
    const b=bones(body); if(!b.uaL||!b.faL||!b.handL) return false;
    for(let i=0;i<2;i++){ b.faL.getWorldPosition(_e); aimBoneAt(b.uaL,_e,target,blend);
      b.handL.getWorldPosition(_w); aimBoneAt(b.faL,_w,target,blend); }
    return true;
  }
  // ---- FX pools: flash lights, smoke, sparks, shells ----
  const lights=[0,1].map(()=>{const l=new THREE.PointLight(0xffb347,0,16,1.8);root.add(l);return{l,until:0};});
  let li=0;
  const smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,32);
    gr.addColorStop(0,'rgba(220,220,225,.85)');gr.addColorStop(1,'rgba(220,220,225,0)');
    g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
  const smokes=[]; for(let i=0;i<48;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial(
    {map:smokeTex,transparent:true,opacity:0,depthWrite:false}));
    s.visible=false;root.add(s);smokes.push({s,vel:V(),life:0,max:1});}
  let si=0;
  function puff(pos,dir,n,spread,up){ for(let k=0;k<n;k++){const p=smokes[si++%smokes.length];
    p.s.position.copy(pos); p.vel.copy(dir).multiplyScalar(.6+Math.random()*1.4);
    p.vel.x+=(Math.random()-.5)*spread; p.vel.z+=(Math.random()-.5)*spread;
    p.vel.y+=up+Math.random()*.5; p.life=p.max=.7+Math.random()*.9;
    p.s.scale.setScalar(.18+Math.random()*.25); p.s.visible=true; } }
  const sparks=[]; const sparkGeo=new THREE.BoxGeometry(.02,.02,.09);
  for(let i=0;i<90;i++){const m=new THREE.Mesh(sparkGeo,new THREE.MeshBasicMaterial(
    {color:0xffcc55,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.visible=false;root.add(m);sparks.push({m,vel:V(),life:0});}
  let spi=0;
  function sparkBurst(pos,dir,n,color,speed){ for(let k=0;k<n;k++){const p=sparks[spi++%sparks.length];
    p.m.position.copy(pos); p.m.material.color.set(color);
    p.vel.copy(dir).multiplyScalar(speed*(.4+Math.random()));
    p.vel.x+=(Math.random()-.5)*3;p.vel.y+=Math.random()*2.4;p.vel.z+=(Math.random()-.5)*3;
    p.life=.25+Math.random()*.35; p.m.visible=true; p.m.material.opacity=1; } }
  const shells=[]; const shellGeo=new THREE.BoxGeometry(.016,.016,.045);
  for(let i=0;i<36;i++){const m=new THREE.Mesh(shellGeo,new THREE.MeshStandardMaterial(
    {color:0xd8a928,metalness:.8,roughness:.35}));m.visible=false;root.add(m);
    shells.push({m,vel:V(),spin:V(),life:0,floor:0});}
  let shi=0;
  function eject(pos,right,cls){ if(cls==='rpg'||cls==='pistol'&&Math.random()<.0) return;
    const p=shells[shi++%shells.length];
    p.m.material.color.set(cls==='shotgun'?0xc22a1e:0xd8a928);
    p.m.scale.setScalar(cls==='shotgun'?1.7:1);
    p.m.position.copy(pos); p.floor=pos.y-1.3;
    p.vel.copy(right).multiplyScalar(1.3+Math.random()*.9);
    p.vel.y=2.1+Math.random()*.9; p.spin.set(Math.random()*16-8,Math.random()*16-8,Math.random()*16-8);
    p.life=1.5; p.m.visible=true; }
  // ---- louder layered transient (own ctx, voice-capped, per class) ----
  let actx=null,master=null,noiseBuf=null,voices=0;
  const CLASS={pistol:{f:1900,b:150,g:.9},smg:{f:2200,b:170,g:.8},rifle:{f:1500,b:110,g:1.15},
    shotgun:{f:900,b:75,g:1.5},lmg:{f:1300,b:95,g:1.1},sniper:{f:800,b:55,g:1.7},rpg:{f:500,b:40,g:1.9}};
  function audio(){ if(actx) return true;
    try{ actx=new (window.AudioContext||window.webkitAudioContext)();
      const comp=actx.createDynamicsCompressor(); comp.threshold.value=-12; comp.ratio.value=10;
      master=actx.createGain(); master.gain.value=1.6; master.connect(comp); comp.connect(actx.destination);
      noiseBuf=actx.createBuffer(1,actx.sampleRate,actx.sampleRate);
      const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
      return true; }catch(e){ return false; } }
  function shotSound(cls,suppressed){ if(!audio()||voices>=8) return;
    if(actx.state==='suspended') actx.resume();
    const s=CLASS[cls]||CLASS.rifle, t=actx.currentTime, g=(suppressed?.35:1)*s.g; voices++;
    const done=()=>voices--;
    // crack
    const n=actx.createBufferSource(); n.buffer=noiseBuf;
    const hp=actx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=s.f;
    const ng=actx.createGain(); ng.gain.setValueAtTime(.9*g,t);
    ng.gain.exponentialRampToValueAtTime(.001,t+.09);
    n.connect(hp);hp.connect(ng);ng.connect(master); n.start(t); n.stop(t+.12); n.onended=done;
    // body thump
    const o=actx.createOscillator(); o.type='sine';
    o.frequency.setValueAtTime(s.b*2.4,t); o.frequency.exponentialRampToValueAtTime(s.b*.5,t+.16);
    const og=actx.createGain(); og.gain.setValueAtTime(.85*g,t);
    og.gain.exponentialRampToValueAtTime(.001,t+.22);
    o.connect(og);og.connect(master); o.start(t); o.stop(t+.25);
    // tail / room slap
    const n2=actx.createBufferSource(); n2.buffer=noiseBuf;
    const lp=actx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900;
    const tg=actx.createGain(); tg.gain.setValueAtTime(.32*g,t+.02);
    tg.gain.exponentialRampToValueAtTime(.001,t+.45);
    n2.connect(lp);lp.connect(tg);tg.connect(master); n2.start(t+.02); n2.stop(t+.5);
    // mech click
    const m=actx.createBufferSource(); m.buffer=noiseBuf;
    const bp=actx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=3400;
    const mg=actx.createGain(); mg.gain.setValueAtTime(.18*g,t+.03);
    mg.gain.exponentialRampToValueAtTime(.001,t+.07);
    m.connect(bp);bp.connect(mg);mg.connect(master); m.start(t+.03); m.stop(t+.09);
  }
  function click(delay,freq,vol){ if(!audio()) return; const t=actx.currentTime+delay;
    const n=actx.createBufferSource(); n.buffer=noiseBuf;
    const bp=actx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=freq;
    const g=actx.createGain(); g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.001,t+.06);
    n.connect(bp);bp.connect(g);g.connect(master); n.start(t); n.stop(t+.08); }
  // ---- state / recoil spring ----
  const api={enabled:true,shotsSeen:0,ikBodies:0,version:'feel-dec31'};
  window.__shootingFeel=api; window.__feelRecoil={pitch:0,yaw:0,roll:0,shoulder:0};
  let lastShots=0,lastReload=false,blend=0,recoil=0,recoilVel=0,last=performance.now();
  const dir=V(),right=V(),muzzle=V(),target=V();
  function frame(now){ requestAnimationFrame(frame);
    const dt=Math.min((now-last)/1000,.05); last=now;
    if(!api.enabled||(window.__bp&&window.__bp.active)) return;
    const P=window.__playable; if(!P||!P.state||!P.state.started) return;
    const st=P.state, gun=(P.GUNS||[]).find(g=>g.id===st.gun)||{cls:'rifle',kick:.6,reloadMs:1200};
    const reloading=performance.now()<st.reloadingUntil;
    const aiming=!!window.__aiming||window.__shoulder===1||reloading;
    blend=lerp(blend,aiming?(reloading?.4:1):0,Math.min(1,dt*10));
    // recoil spring (shoulder + camera seam)
    const stiff=gun.cls==='shotgun'||gun.cls==='sniper'?60:110, damp=gun.cls==='smg'?16:11;
    recoilVel+=(-stiff*recoil-damp*recoilVel)*dt; recoil+=recoilVel*dt;
    window.__feelRecoil.pitch=recoil*.05; window.__feelRecoil.yaw=recoil*.012;
    window.__feelRecoil.roll=recoil*.02; window.__feelRecoil.shoulder=blend;
    camera.getWorldDirection(dir); right.set(dir.z,0,-dir.x).normalize();
    // shot delta -> impulse + FX + sound
    if(st.shots!==lastShots){ const n=Math.min(4,st.shots-lastShots); lastShots=st.shots;
      api.shotsSeen+=n; recoilVel+= (gun.kick||.6)*2.6*n;
      const w=(window.__walkers||[])[st.picked];
      muzzle.copy(player.position); muzzle.y+=.35;
      if(w&&w.m){ const b=bones(w.m); if(b.handR) b.handR.getWorldPosition(muzzle); }
      muzzle.addScaledVector(dir,.55);
      const suppressed=['vector','p90','mp7'].includes(gun.id);
      const L=lights[li++%lights.length]; L.l.position.copy(muzzle);
      L.l.intensity=(suppressed?14:60)*(gun.cls==='shotgun'||gun.cls==='sniper'?1.8:1);
      L.until=now+70;
      puff(muzzle,dir,suppressed?1:(gun.cls==='shotgun'||gun.cls==='rpg'?6:3),.7,.45);
      sparkBurst(muzzle,dir,gun.cls==='shotgun'?16:8,0xffcc55,5);
      eject(muzzle.clone().addScaledVector(dir,-.4),right,gun.cls);
      shotSound(gun.cls,suppressed);
      if(gun.cls==='shotgun'||gun.cls==='sniper') click(.22,1400,.25); // pump/bolt
    }
    if(reloading&&!lastReload){ const d=(gun.reloadMs||1200)/1000;
      click(0,2400,.3); click(d*.38,1800,.35); click(d*.82,3000,.4); }
    lastReload=reloading;
    // FX tick
    for(const L of lights) if(now>L.until) L.l.intensity=0;
    for(const p of smokes){ if(!p.s.visible) continue; p.life-=dt;
      if(p.life<=0){p.s.visible=false;continue;}
      p.s.position.addScaledVector(p.vel,dt); p.vel.multiplyScalar(1-dt*1.6); p.vel.y+=dt*.35;
      p.s.scale.addScalar(dt*.55); p.s.material.opacity=.34*(p.life/p.max); }
    for(const p of sparks){ if(!p.m.visible) continue; p.life-=dt;
      if(p.life<=0){p.m.visible=false;continue;}
      p.vel.y-=9*dt; p.m.position.addScaledVector(p.vel,dt);
      p.m.lookAt(p.m.position.clone().add(p.vel)); p.m.material.opacity=Math.min(1,p.life*3); }
    for(const p of shells){ if(!p.m.visible) continue; p.life-=dt;
      if(p.life<=0){p.m.visible=false;continue;}
      p.vel.y-=12*dt; p.m.position.addScaledVector(p.vel,dt);
      if(p.m.position.y<p.floor){p.m.position.y=p.floor;p.vel.y*=-.35;p.vel.x*=.6;p.vel.z*=.6;
        if(Math.abs(p.vel.y)>.7) click(0,4200,.06);}
      p.m.rotation.x+=p.spin.x*dt;p.m.rotation.y+=p.spin.y*dt;p.m.rotation.z+=p.spin.z*dt; }
    if(blend<.02) return;
    const pitch=clamp(Math.asin(clamp(dir.y,-1,1)),-.85,.85);
    // player upper body + left IK
    const w=(window.__walkers||[])[st.picked];
    if(w&&w.m){ const b=bones(w.m);
      if(b.spine) b.spine.rotation.x+=pitch*.3*blend;
      if(b.chest) b.chest.rotation.x+=(pitch*.45-recoil*.06)*blend;
      if(b.neck) b.neck.rotation.x+=pitch*.15*blend;
      if(b.head) b.head.rotation.x+=(pitch*.1+(reloading?.28:0))*blend;
      if(b.handR){ b.handR.getWorldPosition(target);
        if(reloading) target.addScaledVector(dir,-.08).y-=.18;
        else target.addScaledVector(dir,gun.cls==='pistol'?.12:.48).y-=.04;
        if(leftIK(w.m,target,blend*.9)) api.ikBodies=1; }
    }
    // fighters: chest pitch toward player + recoil flinch, capped
    let posed=0;
    for(const f of st.fighters||[]){ if(posed>=10) break;
      if(!f.active||!f.alive||!f.bodyObj||f.kind==='civ') continue;
      const d=Math.hypot(player.position.x-f.x,player.position.z-f.z); if(d>55) continue;
      const b=bones(f.bodyObj); if(!b.chest&&!b.spine) continue; posed++;
      const fp=clamp(Math.atan2((player.position.y)-(f.y||0),Math.max(4,d)),-.5,.5);
      const amt=f.aimAmt||0; if(amt<.05) continue;
      if(b.spine) b.spine.rotation.x+=fp*.35*amt;
      if(b.chest) b.chest.rotation.x+=(fp*.5-(f.gunKick||0)*.12)*amt;
      if(b.head) b.head.rotation.x+=fp*.15*amt;
      if(b.handR&&amt>.4){ b.handR.getWorldPosition(target);
        target.x+=Math.sin(f.group?f.group.rotation.y:0)*.45;
        target.z+=Math.cos(f.group?f.group.rotation.y:0)*.45; target.y-=.04;
        leftIK(f.bodyObj,target,amt*.8); }
    }
    api.posedFighters=posed;
  }
  requestAnimationFrame(frame);
  return api;
}
