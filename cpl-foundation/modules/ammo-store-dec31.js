// ammo-store-dec31.js — Pope Dec31 URGENT: "can't buy no ammo, don't know
// where/how, should be in my cell phone; when I shoot somebody pick up ammo."
// AUDIT: old buy was Debug-app $90/60 hidden; phone Soul&Steel ammo button
// showed NO price, fed exact-store reserve via 600ms delta poll (separate
// books); lootBurst dropped plushies/cash/hearts, ZERO ammo; saved dry
// progress (mag0/reserve0) persisted forever. FIX: phone Soul & Steel =
// ALL 23 guns + ammo box per gun, clear prices, one wallet, buy=equip in
// hand immediately; kill drops ammo crate walk-over/magnet pickup; Rosa
// walk-up counter prompt; HUD low-ammo tap opens phone store; generous
// starting/session ammo. Zoom untouched, no rAF (engine tick + 500ms poll).
import * as THREE from 'three';
const BOX={pistol:{n:60,p:40},smg:{n:90,p:60},shotgun:{n:24,p:50},
 rifle:{n:60,p:75},sniper:{n:10,p:60},lmg:{n:200,p:120},rpg:{n:3,p:150}};
const esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function installAmmoStore(){
 if(typeof document==='undefined'||window.__ammoStore) return window.__ammoStore;
 let msg='Tap a gun to buy + equip. Tap AMMO to load up.';
 const rawPlay=()=>window.__playableApp||window.__playable||null;
 const play=()=>{ const p=rawPlay(); if(!p) return null; if(Array.isArray(p.guns)) return p;
  const gl=Array.isArray(p.GUNS)?p.GUNS.map(g=>({...g,owned:Boolean(p.state?.owned?.includes?.(g.id))})):[];
  return Object.assign(Object.create(p),{guns:gl}); };
 const cash=()=>window.__cplWallet?window.__cplWallet.get():(play()?.state?.money??0);
 function spend(p,why){ if(window.__cplWallet) return window.__cplWallet.spend(p,why);
   const s=play()?.state; return false; }
 function notify(t){ if(window.__pinkNotify)window.__pinkNotify(t,'store','Soul & Steel'); }
 function buyAmmo(g){
   const box=BOX[g.cls]||BOX.pistol;
   if(!spend(box.p,'ammoStore.ammo.'+g.id)){ msg='💸 '+g.name+' ammo box is $'+box.p+' — you have $'+cash()+'. Kill/loot/Market to earn.'; notify(msg); render(true); return {ok:false}; }
   const r=play()?.addAmmo(box.n,g.id);
   msg='🧰 +'+box.n+' '+g.name+' ammo — reserve '+(r?r.reserve:'?')+' · wallet $'+cash();
   notify(msg); render(true); return {ok:true,...r};
 }
 function buyGun(g){
   const r=play()?.buyGun(g.id); // buys + equips in hand + loaded mag/2 reserve
   if(r&&r.ok){ msg='🔫 '+g.name+' IN YOUR HAND, loaded '+r.mag+'/'+r.reserve+' · wallet $'+cash();
     const ph=document.getElementById('pce-phone'); if(ph)ph.classList.remove('pce-open'); }
   else msg='💸 '+g.name+' is $'+g.price+' — you have $'+cash()+'.';
   notify(msg); render(true); return r;
 }
 // ---- generous starting ammo: dry saved progress never traps Pope ----
 let granted=false;
 function grantStarting(){
   const p=play(); if(!p||granted) return; granted=true;
   const s=p.state, g=p.guns.find(x=>x.id===s.gun)||p.guns[0];
   if(s.mag+s.reserve<120){ p.addAmmo(240-(s.mag+s.reserve),s.gun);
     notify('🧰 Rosa stocked you: '+g.name+' ammo topped to '+(p.state.mag+p.state.reserve)+' rounds. Buy more: phone → Soul & Steel.'); }
   // every owned gun at least 3 mags reserve, once per session
   for(const og of p.guns.filter(x=>x.owned&&x.id!==s.gun)) p.addAmmo(og.mag*3,og.id);
 }
 // ---- phone Soul & Steel page (reclaims gunstore page, all 23 guns) ----
 let lastSig='';
 function render(force){
   const phone=document.getElementById('pce-phone'); if(!phone) return;
   let page=phone.querySelector('[data-page="gunstore"]');
   if(!page){ page=document.createElement('div'); page.className='pce-ph-page';
     page.dataset.page='gunstore'; phone.querySelector('#pce-ph-appview')?.appendChild(page); }
   const p=play(); if(!p){ page.innerHTML='<div style="font:900 17px system-ui;color:#fff;padding:14px">🔫 SOUL &amp; STEEL loading guns…</div>'; return; }
   const s=p.state, sig=cash()+'|'+s.gun+'|'+s.mag+'/'+s.reserve+'|'+s.owned.join(',')+'|'+msg;
   if(!force&&sig===lastSig) return; lastSig=sig;
   page.innerHTML='<div style="font:900 20px system-ui;color:#fff">🔫 SOUL &amp; STEEL — GUNS + AMMO</div>'+
   '<div style="font:900 16px system-ui;color:#ffd23f;margin:8px 0">💵 Wallet $'+cash()+' · In hand: '+esc(s.gunName)+' '+s.mag+'/'+s.reserve+' rounds</div>'+
   '<div style="font:800 15px system-ui;color:#ffd7ea;margin-bottom:10px">Buy a gun = in your hand loaded, right now. AMMO button = box for that gun. Kills also drop ammo — walk over the gold crate.</div>'+
   p.guns.map(g=>{ const box=BOX[g.cls]||BOX.pistol, inHand=s.gun===g.id;
     return '<div style="border:2px solid '+(inHand?'#ffd23f':g.owned?'#2ee6c8':'#ff2e9a')+';border-radius:14px;padding:10px;margin:8px 0;background:rgba(20,8,26,.75)">'+
     '<div style="font:900 17px system-ui;color:#fff">'+esc(g.name)+' <small style="color:#ffd7ea">'+g.cls+' · mag '+g.mag+' · dmg '+g.dmg+'</small></div>'+
     '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'+
     '<button data-buy="'+g.id+'" style="min-height:56px;border-radius:12px;border:2px solid #fff;background:'+(inHand?'#555':'linear-gradient(145deg,#ff5fa2,#b5179e)')+';color:#fff;font:900 15px system-ui;cursor:pointer">'+
       (inHand?'✓ IN HAND':g.owned?'EQUIP '+esc(g.name):'BUY '+esc(g.name)+' $'+g.price)+'</button>'+
     '<button data-ammo="'+g.id+'" style="min-height:56px;border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,.22);color:#fff;font:900 15px system-ui;cursor:pointer">🧰 AMMO +'+box.n+' — $'+box.p+'</button>'+
     '</div></div>'; }).join('')+
   '<div style="font:900 16px system-ui;color:#ffd23f;margin:12px 0">'+esc(msg)+'</div>';
   page.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
     const g=p.guns.find(x=>x.id===b.dataset.buy);
     if(g.owned&&s.gun!==g.id){ p.equipGun(g.id); msg='🔫 '+g.name+' in hand.'; render(true);
       document.getElementById('pce-phone')?.classList.remove('pce-open'); }
     else if(!g.owned) buyGun(g); });
   page.querySelectorAll('[data-ammo]').forEach(b=>b.onclick=()=>
     buyAmmo(p.guns.find(x=>x.id===b.dataset.ammo)));
 }
 function openStore(){
   const btn=document.getElementById('pce-phone-btn'), ph=document.getElementById('pce-phone');
   if(ph&&!ph.classList.contains('pce-open')&&btn)btn.click();
   setTimeout(()=>{ window.__pinkPhone?.unlock?.(); window.__pinkPhone?.openApp?.('gunstore');
     if(window.__pceShowApp)window.__pceShowApp('gunstore'); render(true); },80);
 }
 // ---- HUD low-ammo prompt (tap = phone store) + Rosa walk-up ----
 const hud=document.createElement('button'); hud.id='ammo-low-hud';
 hud.style.cssText='position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:10030;display:none;min-height:56px;padding:12px 20px;border-radius:16px;border:3px solid #ffd23f;background:rgba(60,8,8,.94);color:#fff;font:900 17px system-ui;cursor:pointer;box-shadow:0 6px 24px #000a';
 hud.onclick=openStore; document.body.appendChild(hud);
 const rosaBtn=document.createElement('button'); rosaBtn.id='rosa-ammo-btn';
 rosaBtn.style.cssText='position:fixed;left:50%;bottom:190px;transform:translateX(-50%);z-index:10030;display:none;min-height:56px;padding:12px 20px;border-radius:16px;border:3px solid #2ee6c8;background:rgba(6,42,42,.95);color:#fff;font:900 16px system-ui;cursor:pointer';
 rosaBtn.onclick=()=>{ const p=play(); if(p)buyAmmo(p.guns.find(g=>g.id===p.state.gun)||p.guns[0]); };
 document.body.appendChild(rosaBtn);
 const ROSA={x:21,z:33}; // Soul & Steel counter
 // ---- kill ammo drops: gold crate, magnet + walk-over pickup ----
 const drops=[]; let scene=null,player=null,crateGeo=null,crateMat=null,bandMat=null;
 function ensureScene(){ const f=window.CPL_FOUNDATION; if(f){scene=f.scene;player=f.player;} return !!scene; }
 function spawnDrop(x,y,z,gunId){
   if(!ensureScene()){ // no scene yet: credit directly, never lose ammo
     play()?.addAmmo(30,gunId); return; }
   if(drops.length>=40){ const old=drops.shift(); scene.remove(old.mesh); }
   crateGeo=crateGeo||new THREE.BoxGeometry(.62,.42,.42);
   crateMat=crateMat||new THREE.MeshStandardMaterial({color:0x8a6d1f,emissive:0x664d00,roughness:.5,metalness:.35});
   bandMat=bandMat||new THREE.MeshBasicMaterial({color:0xffd23f});
   const mesh=new THREE.Group();
   mesh.add(new THREE.Mesh(crateGeo,crateMat));
   const band=new THREE.Mesh(new THREE.BoxGeometry(.66,.1,.46),bandMat); mesh.add(band);
   const glow=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),
     new THREE.MeshBasicMaterial({color:0xfff3c4})); glow.position.y=.34; mesh.add(glow);
   mesh.position.set(x,(y||0)+.35,z); scene.add(mesh);
   drops.push({mesh,x,z,gunId,rounds:30,life:60,phase:Math.random()*9});
 }
 let wrapped=false;
 function wrapKill(){
   const d=window.__cplDirector; if(!d||wrapped||typeof d.onKill!=='function')return;
   wrapped=true; const prev=d.onKill;
   d.onKill=(f,byPlayer)=>{ try{prev(f,byPlayer);}catch(e){}
     if(byPlayer!==false&&f) spawnDrop(f.x,f.y,f.z,f.gunId||play()?.state?.gun); };
 }
 addEventListener('cpl:kill',e=>{ const d=e.detail||{};
   if(typeof d.x==='number')spawnDrop(d.x,d.y||0,d.z,d.gunId); });
 function tick(dt){
   wrapKill(); grantStarting();
   if(!ensureScene()||!player) return;
   const px=player.position.x,pz=player.position.z,now=performance.now();
   for(let i=drops.length-1;i>=0;i--){ const d=drops[i]; d.life-=dt;
     const dx=px-d.mesh.position.x,dz=pz-d.mesh.position.z,dist=Math.hypot(dx,dz);
     if(dist<7&&dist>1.3){ const pull=dist<2.4?13:5;
       d.mesh.position.x+=dx/dist*pull*dt; d.mesh.position.z+=dz/dist*pull*dt; }
     d.mesh.position.y=.35+Math.abs(Math.sin(now/380+d.phase))*.16;
     d.mesh.rotation.y+=dt*2.2;
     if(dist<=1.35){ const p=play(), gid=d.gunId||p?.state?.gun;
       const r=p?.addAmmo(d.rounds,gid);
       const g=p?.guns.find(x=>x.id===gid);
       notify('🧰 Picked up +'+d.rounds+' '+(g?g.name:'')+' ammo — reserve '+(r?r.reserve:'?'));
       scene.remove(d.mesh); drops.splice(i,1); continue; }
     if(d.life<=0){ scene.remove(d.mesh); drops.splice(i,1); } }
 }
 if(window.__cplEngine?.loop)window.__cplEngine.loop.register('ammo-store',tick);
 setInterval(()=>{ tick(.5); render(false);
   const p=play(); if(!p)return; const s=p.state,g=p.guns.find(x=>x.id===s.gun);
   const low=g&&(s.mag+s.reserve)<=g.mag;
   hud.style.display=low?'block':'none';
   if(low)hud.textContent=(s.mag+s.reserve<=0?'🔥 OUT OF AMMO':'⚠️ LOW AMMO '+s.mag+'/'+s.reserve)+' — TAP: BUY AMMO 📱 Soul & Steel';
   const pos=s.pos, nearRosa=pos&&Math.hypot(pos.x-ROSA.x,pos.z-ROSA.z)<4.5;
   rosaBtn.style.display=nearRosa?'block':'none';
   if(nearRosa&&g){ const box=BOX[g.cls]||BOX.pistol;
     rosaBtn.textContent='🌹 Rosa: '+g.name+' ammo +'+box.n+' — $'+box.p+' (wallet $'+cash()+')'; }
 },500);
 render(true);
 const api={openStore,buyAmmo,buyGun,spawnDrop,render:()=>render(true),drops,
   boxFor:cls=>BOX[cls]||BOX.pistol,
   audit:()=>({cash:cash(),state:play()?.state||null,drops:drops.length,wrapped})};
 window.__ammoStore=api; return api;
}
export default installAmmoStore;
