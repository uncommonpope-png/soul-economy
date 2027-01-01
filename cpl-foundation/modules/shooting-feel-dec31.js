// SHOOTING FEEL (Pope Dec 31; Lane A Jan 1 single-onShot dedupe)
// playable-game is the ONE FX authority (gunSound/muzzleFlash/tracer/
// recoil). This layer keeps only what playable does NOT do: upper-body aim
// pitch split spine/chest/head, left-hand two-bone IK to fore-grip
// (magwell on reload), body recoil spring, FPS viewmodel wiring. It is the
// ONLY poller of state.shots and emits once via on-shot-dec31; duplicate
// muzzle light/smoke/sparks/shells + second shot-sound stack DELETED.
// No zoom/camera distance/FOV writes.
import { emitShot } from './on-shot-dec31.js';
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
  // ---- state / recoil spring ----
  const api={enabled:true,shotsSeen:0,ikBodies:0,version:'feel-jan1-onshot'};
  window.__shootingFeel=api; window.__feelRecoil={pitch:0,yaw:0,roll:0,shoulder:0};
  let lastShots=null, // null=unsynced, first sight emits nothing
    lastReload=false,blend=0,recoil=0,recoilVel=0,last=performance.now();
  let prevX=player.position.x,prevZ=player.position.z;
  const dir=V(),target=V();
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
    // camera kick is playable's __recoil alone; feel recoil is body-only
    window.__feelRecoil.pitch=0; window.__feelRecoil.yaw=0;
    window.__feelRecoil.roll=0; window.__feelRecoil.shoulder=blend;
    camera.getWorldDirection(dir);
    // SINGLE onShot: sole shots poller -> body impulse + one emit.
    // playable already fired sound/flash/smoke/brass/tracer/camera recoil.
    if(lastShots===null) lastShots=st.shots;
    else if(st.shots!==lastShots){ const n=Math.min(4,Math.max(0,st.shots-lastShots)); lastShots=st.shots;
      if(n>0){ api.shotsSeen+=n; recoilVel+=(gun.kick||.6)*2.6*n;
        emitShot({n,shots:st.shots,gunId:gun.id,cls:gun.cls,kick:gun.kick||.6,
          suppressed:['vector','p90','mp7'].includes(gun.id)}); }
    }
    // FPS viewmodel reload dip (playable also calls triggerReload; idempotent)
    if(reloading&&!lastReload&&window.__fpsView&&window.__fpsView.active)
      window.__fpsView.triggerReload();
    lastReload=reloading;
    // drive FPS viewmodel (no-op unless toggled on with T / eye button)
    if(window.__fpsView&&window.__fpsView.active){
      const sp=dt>0?Math.hypot(player.position.x-prevX,player.position.z-prevZ)/dt:0;
      window.__fpsView.step(dt,{gunId:st.gun,aiming:!!window.__aiming,speed:sp});
    }
    prevX=player.position.x; prevZ=player.position.z;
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
  // Wire core/fps-viewmodel (was never imported: __fpsView never existed, so
  // playable's kickRecoil/triggerReload calls were dead). Default inactive =
  // zero visual change until T/eye button. Import failure (e.g. missing
  // core/real-guns-mesh.js locally) is non-fatal.
  if(!window.__fpsView){
    import('./core/fps-viewmodel.js').then(m=>{
      if(!window.__fpsView) window.__fpsView=m.createFPSViewmodel({THREE,scene,camera,player});
      api.fpsViewWired=true;
    }).catch(e=>{ api.fpsViewWired=false; console.warn('fps-viewmodel wire',e); });
  } else api.fpsViewWired=true;
  requestAnimationFrame(frame);
  return api;
}
