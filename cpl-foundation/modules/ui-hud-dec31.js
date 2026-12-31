// ui-hud-dec31.js — Betty, Pope Dec 31 2026. UI first slice, additive.
// Clean screen law: crosshair + contextual fading cluster only. No child
// cards, no stat walls, zoom/guns untouched. Large bold high-contrast.
// Hooks: cpl:kill/loot/gun-equipped/ammo-added events + optional getState()
// poll (window.__playableApp). API: window.__uiHud {hit,damageFrom,
// setObjective,interact,setSpread,stats,dispose}.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Edge-clamp an NDC point to screen margin; returns px + offscreen flag.
export function clampMarker(ndc,w,h,margin=56){
  const behind=ndc.z>1; let x=(ndc.x*.5+.5)*w, y=(-ndc.y*.5+.5)*h;
  if(behind){x=w-x;y=h-margin;}
  const cx=clamp(x,margin,w-margin), cy=clamp(y,margin,h-margin);
  return {x:cx,y:cy,offscreen:behind||cx!==x||cy!==y};
}
export function crosshairState({spread=0,enemy=false,hitAt=-1e9,killAt=-1e9,interact=null,now=0}={}){
  if(now-killAt<450)return{mode:'kill',gap:6+spread,color:'#ffd700',label:'✕'};
  if(now-hitAt<220)return{mode:'hit',gap:6+spread,color:'#ffd700',label:'✕'};
  if(interact)return{mode:'interact',gap:8,color:'#7dffd4',label:'✋'};
  return{mode:enemy?'enemy':'idle',gap:6+clamp(spread,0,26),color:enemy?'#ff4455':'#ffffff',label:''};
}
export const fadeAlpha=(now,shownAt,holdMs=3000,fadeMs=600)=>
  now-shownAt<holdMs?1:clamp(1-(now-shownAt-holdMs)/fadeMs,0,1);

export function installUiHud({THREE,camera,player,getState}={}){
  const S={spread:0,enemy:false,hitAt:-1e9,killAt:-1e9,interact:null,
    dmgAt:-1e9,dmgAngle:0,clusterAt:-1e9,walletAt:-1e9,walletDelta:0,
    objective:null,state:null,lastMoney:null};
  const root=document.createElement('div');root.id='ui-hud-dec31';
  root.style.cssText='position:fixed;inset:0;z-index:60;pointer-events:none;font-family:system-ui,sans-serif';
  const mk=(css,html='')=>{const d=document.createElement('div');d.style.cssText=css;d.innerHTML=html;root.appendChild(d);return d};
  const vig=mk('position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(255,0,40,.55) 100%)');
  const cross=mk('position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:900 22px/1 system-ui;color:#fff;text-shadow:0 0 4px #000,0 2px 2px #000;text-align:center');
  const arc=mk('position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px;opacity:0');
  arc.innerHTML='<svg viewBox="0 0 120 120" width="120" height="120"><path d="M35 18 A48 48 0 0 1 85 18" fill="none" stroke="#ff2233" stroke-width="9" stroke-linecap="round"/></svg>';
  const cluster=mk('position:absolute;right:18px;bottom:118px;text-align:right;opacity:0;color:#fff;text-shadow:0 2px 3px #000');
  const health=mk('position:absolute;left:18px;bottom:118px;opacity:0;color:#fff;font:900 20px/1.2 system-ui;text-shadow:0 2px 3px #000');
  const heat=mk('position:absolute;left:50%;top:14px;transform:translateX(-50%);opacity:0;font:900 24px/1 system-ui;color:#ffd700;text-shadow:0 2px 3px #000');
  const wallet=mk('position:absolute;right:18px;top:54px;opacity:0;font:900 22px/1 system-ui;color:#7dffd4;text-shadow:0 2px 3px #000');
  const marker=mk('position:absolute;transform:translate(-50%,-50%);opacity:0;text-align:center;color:#fff;font:900 17px/1.15 system-ui;text-shadow:0 2px 3px #000');
  const pill=mk('position:absolute;left:50%;bottom:96px;transform:translateX(-50%);opacity:0;background:rgba(5,6,12,.78);color:#fff;font:800 19px/1 system-ui;padding:10px 18px;border-radius:999px;border:2px solid #ff7ad955');
  document.body.appendChild(root);
  const show=()=>{S.clusterAt=performance.now()};
  const onKill=()=>{S.killAt=performance.now();show()};
  const onLoot=()=>show();
  const onGun=e=>{if(e.detail)S.state=e.detail;show()};
  addEventListener('cpl:kill',onKill);addEventListener('cpl:loot',onLoot);
  addEventListener('cpl:gun-equipped',onGun);addEventListener('cpl:ammo-added',onGun);
  let raf=0,dead=false,poll=0;
  const V=THREE?new THREE.Vector3():null;
  function frame(){
    if(dead)return;raf=requestAnimationFrame(frame);
    const now=performance.now();
    if(now-poll>250){poll=now;try{const g=getState||window.__playableApp?.getState;
      if(g){const s=g();if(s){if(S.lastMoney!=null&&s.money!==S.lastMoney){
        S.walletDelta=s.money-S.lastMoney;S.walletAt=now;show();}
        S.lastMoney=s.money;S.state=s;}}}catch(e){}}
    const cs=crosshairState({...S,now});
    cross.style.color=cs.color;
    cross.innerHTML=cs.label||`<span style="letter-spacing:${cs.gap}px">·</span>`;
    cross.style.fontSize=cs.mode==='kill'?'30px':'22px';
    const dAge=now-S.dmgAt;
    vig.style.opacity=dAge<700?String(.9*(1-dAge/700)):0;
    arc.style.opacity=dAge<900?String(1-dAge/900):0;
    arc.style.transform=`rotate(${S.dmgAngle}rad)`;
    const a=fadeAlpha(now,S.clusterAt),s=S.state||{};
    cluster.style.opacity=a;health.style.opacity=a;
    if(a>0){cluster.innerHTML=`<div style="font:900 34px/1 system-ui">${s.mag??'—'}<span style="font-size:20px;opacity:.85">/${s.reserve??'—'}</span></div><div style="font:800 16px/1.3 system-ui">${s.name||s.gun||''}${(s.mag??9)<=3?' · LOW — R RELOAD':''}</div>`;
      const hp=clamp(s.health??100,0,100);
      health.innerHTML=`${'▰'.repeat(Math.round(hp/20))}${'▱'.repeat(5-Math.round(hp/20))} ${Math.round(hp)}`;
      health.style.color=hp<=30?'#ff5566':'#fff';}
    const h=clamp(Math.round(s.heat||0),0,5);
    heat.style.opacity=h>0?fadeAlpha(now,S.clusterAt,6000):0;
    heat.textContent='★'.repeat(h)+'☆'.repeat(5-h);
    wallet.style.opacity=fadeAlpha(now,S.walletAt,1800);
    wallet.textContent=(S.walletDelta>=0?'+$':'−$')+Math.abs(S.walletDelta);
    pill.style.opacity=S.interact?1:0;pill.textContent=S.interact||'';
    if(S.objective&&camera&&V){const o=S.objective;
      V.set(o.x,o.y??2,o.z).project(camera);
      const m=clampMarker(V,innerWidth,innerHeight);
      const dist=player?Math.round(Math.hypot(o.x-player.position.x,o.z-player.position.z)):null;
      marker.style.left=m.x+'px';marker.style.top=m.y+'px';marker.style.opacity=1;
      marker.innerHTML=`<div style="color:${o.color||'#ffd700'};font-size:26px">◆</div>${o.label||''}${dist!=null?' · '+dist+'m':''}`;
    }else marker.style.opacity=0;
  }
  frame();
  const api={
    hit(kill){if(kill)S.killAt=performance.now();else S.hitAt=performance.now();show()},
    damageFrom(angleOrPos){S.dmgAt=performance.now();show();
      if(typeof angleOrPos==='number')S.dmgAngle=angleOrPos;
      else if(angleOrPos&&player){const dx=angleOrPos.x-player.position.x,dz=angleOrPos.z-player.position.z;
        const fwd=camera?Math.atan2(-camera.matrixWorld.elements[8],-camera.matrixWorld.elements[10]):0;
        S.dmgAngle=Math.atan2(dx,dz)-fwd;}},
    setObjective(o){S.objective=o},interact(t){S.interact=t},
    setSpread(v,enemy){S.spread=v||0;if(enemy!=null)S.enemy=!!enemy},
    stats:()=>({crosshair:crosshairState({...S,now:performance.now()}).mode,
      clusterAlpha:+fadeAlpha(performance.now(),S.clusterAt).toFixed(2),
      objective:!!S.objective,state:S.state}),
    dispose(){dead=true;cancelAnimationFrame(raf);root.remove();
      removeEventListener('cpl:kill',onKill);removeEventListener('cpl:loot',onLoot);
      removeEventListener('cpl:gun-equipped',onGun);removeEventListener('cpl:ammo-added',onGun)},
  };
  return api;
}
