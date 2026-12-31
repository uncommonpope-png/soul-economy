// modules/mechanisms-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building mechanisms into CPL foundation. All
// 6 mechanism modules ship byte-exact in modules/mechanisms/ (copied from
// prototype/mechanisms, cmp-verified). This adapter actually RUNS them:
// Shooting (weapon/ammo-buy/reload/test-fire vs a registered proxy),
// SaveMechanism (sealed local slot, serialize/deserialize round-trip),
// BappleStore (exact phone/goods catalog, market-block gate honest),
// PhoneHud (crosshair picker + screen-clean audit). Movement + perf
// governor are UMD: loaded as classic scripts exposing initMovement /
// initPerfGovernor, NOT driving — exact CPL movement already drives the
// player and two drivers fighting is the perf disease their own headers
// warn about. Phone "Mechanisms" app drives all of it. Pauses nothing:
// these are phone-side systems, screen stays clean.
import { Shooting, WEAPONS, AMMO_BOXES } from './mechanisms/shooting.js';
import { SaveMechanism, SAVE_VERSION } from './mechanisms/save-mechanism.js';
import { BappleStore, PHONES, GOODS } from './mechanisms/bapple-store.js';
import { PhoneHud, CROSSHAIRS } from './mechanisms/phone-hud-brain.js';

export function installMechanismsPhone(){
  // ONE wallet: cash.amount is bindProperty'd to window.__cplWallet
  // (start $222). The old private $500 pool is gone; 222 is only the
  // no-wallet fallback. buyAmmoBox deducts cash.amount -> wallet.
  const cash = { amount: window.__cplWallet ? window.__cplWallet.get() : 222 };
  if (window.__cplWallet) window.__cplWallet.bindProperty(cash, 'amount', 'mechanisms');
  const shooting = new Shooting({ weapon:'glock', reserve:0 });
  shooting.registerProxy({ id:'mech-target', kind:'actor', faction:'receipts',
    center:[0,1.6,-10], radius:0.6 });
  const bapple = new BappleStore({});
  const hud = new PhoneHud({});
  const save = new SaveMechanism({});
  save.register('mechanisms', {
    serialize: () => ({ cash:cash.amount, weapon:shooting.weaponName||'glock',
      mag:shooting.mag, reserve:shooting.reserve,
      ownedPhones:bapple.ownedPhones, equippedPhone:bapple.equippedPhone,
      crosshair:hud.crosshair }),
    deserialize: d => { if(!d) return;
      // wallet is the money truth: an old mechanisms save must not clobber it
      if(!window.__cplWallet) cash.amount=d.cash??cash.amount;
      shooting.setWeapon(d.weapon||'glock'); shooting.mag=d.mag??shooting.mag;
      shooting.reserve=d.reserve??0; bapple.ownedPhones=d.ownedPhones||['bapple'];
      bapple.equippedPhone=d.equippedPhone||'bapple';
      if(CROSSHAIRS.includes(d.crosshair)) hud.crosshair=d.crosshair; },
  });

  // UMD mechanisms: load exact files, expose constructors, do not drive.
  const umd = {};
  for (const [key,file,globalName] of [
    ['movement','movement.js','initMovement'],
    ['perf','perf-governor.js','initPerfGovernor']]){
    const s=document.createElement('script');
    s.src='modules/mechanisms/'+file;
    s.onload=()=>{ umd[key]=typeof window[globalName]==='function'; render(); };
    s.onerror=()=>{ umd[key]=false; render(); };
    document.head.appendChild(s);
  }

  // Shooting clock ticks so reloads finish while the app is open.
  let last=performance.now();
  (function raf(now){ requestAnimationFrame(raf);
    const dt=Math.min((now-last)/1000,0.1); last=now; shooting.tick(dt);
  })(performance.now());

  const api={ shooting, save, bapple, hud, cash, umd,
    audit:()=>({ cash:cash.amount, mag:shooting.mag, reserve:shooting.reserve,
      shots:shooting.audit.shots, hits:shooting.audit.hits,
      boxesBought:shooting.audit.boxesBought, crosshair:hud.crosshair,
      equippedPhone:bapple.equippedPhone, umd:{...umd} }) };
  window.__mechanisms=api;

  let page=null, msg='Pick a weapon, buy bullets (only way reserve grows), test-fire.';
  function render(){
    if(!page) return;
    const w=shooting.weapon;
    page.innerHTML=
    '<div class="pce-ph-sec">⚙ MECHANISMS — EXACT MODULES RUNNING</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">💵 game cash $'+cash.amount+
    ' · mag '+shooting.mag+'/'+w.magSize+' · reserve '+shooting.reserve+
    ' · shots '+shooting.audit.shots+' hits '+shooting.audit.hits+'</div>'+
    '<div style="font:900 14px system-ui;margin:10px 0 6px;color:#ffd7ea">🔫 SHOOTING</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
    Object.keys(WEAPONS).map(n=>'<button data-weapon="'+n+'" style="min-height:48px;border-radius:12px;border:2px solid #00e5ff;background:rgba(0,229,255,.16);color:#fff;font:900 14px system-ui;cursor:pointer">'+n+' · '+WEAPONS[n].ammo+'</button>').join('')+
    '</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px">'+
    '<button data-act="ammo" style="min-height:52px;border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,.18);color:#fff;font:900 13px system-ui;cursor:pointer">Buy ammo box $'+AMMO_BOXES[w.ammo].price+'</button>'+
    '<button data-act="reload" style="min-height:52px;border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,.18);color:#fff;font:900 13px system-ui;cursor:pointer">Reload</button>'+
    '<button data-act="fire" style="min-height:52px;border-radius:12px;border:2px solid #ff2e9a;background:rgba(255,46,154,.25);color:#fff;font:900 13px system-ui;cursor:pointer">Test fire</button>'+
    '</div>'+
    '<div style="font:900 14px system-ui;margin:12px 0 6px;color:#ffd7ea">✚ CROSSHAIR (phone-hud brain)</div>'+
    '<div style="display:flex;gap:6px;flex-wrap:wrap">'+
    CROSSHAIRS.map(c=>'<button data-cross="'+c+'" style="min-height:44px;padding:0 12px;border-radius:12px;border:2px solid '+(hud.crosshair===c?'#ffd23f':'#7b2eff')+';background:rgba(123,46,255,.25);color:#fff;font:900 13px system-ui;cursor:pointer">'+c+'</button>').join('')+
    '</div>'+
    '<div style="font:900 14px system-ui;margin:12px 0 6px;color:#ffd7ea">📱 BAPPLE STORE (buy at Market Row z=49, wallet $'+cash.amount+')</div>'+
    PHONES.map(p=>'<button data-phone="'+p.id+'" style="display:block;width:100%;min-height:48px;margin:6px 0;border-radius:12px;border:2px solid '+p.frame+';background:rgba(255,255,255,.08);color:#fff;font:900 14px system-ui;cursor:pointer">'+p.name+' — $'+p.price+(bapple.equippedPhone===p.id?' ✓ equipped':'')+'</button>').join('')+
    '<div style="font:700 13px system-ui;color:#ffd7ea">'+GOODS.length+' goods on market shelves · carried $'+bapple.carried+' · rob risk '+(bapple.robRisk?'YES':'no')+'</div>'+
    '<div style="font:900 14px system-ui;margin:12px 0 6px;color:#ffd7ea">💾 SAVE v'+SAVE_VERSION+' (sealed local slot)</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+
    '<button data-act="save" style="min-height:52px;border-radius:12px;border:2px solid #2ee6c8;background:rgba(46,230,200,.18);color:#fff;font:900 14px system-ui;cursor:pointer">Save</button>'+
    '<button data-act="load" style="min-height:52px;border-radius:12px;border:2px solid #2ee6c8;background:rgba(46,230,200,.18);color:#fff;font:900 14px system-ui;cursor:pointer">Load</button></div>'+
    '<div style="font:700 13px system-ui;color:#ffd7ea;margin-top:10px">movement.js '+(umd.movement?'loaded (exact CPL movement drives — no double-drive)':'loading…')+
    '<br>perf-governor.js '+(umd.perf?'loaded (census-only until Pope picks driver)':'loading…')+'</div>'+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+msg+'</div>';
    page.querySelectorAll('[data-weapon]').forEach(b=>b.onclick=()=>{
      shooting.setWeapon(b.dataset.weapon); shooting.weaponName=b.dataset.weapon;
      msg='Weapon: '+b.dataset.weapon; render(); });
    page.querySelectorAll('[data-cross]').forEach(b=>b.onclick=()=>{
      hud.crosshair=b.dataset.cross;
      // actually restyle the real centre crosshair element on screen
      if(window.__setCrosshair) window.__setCrosshair(b.dataset.cross);
      msg='Crosshair: '+hud.crosshair+' (changed on screen)'; render(); });
    page.querySelectorAll('[data-phone]').forEach(b=>b.onclick=()=>{
      // real market gate: Market Row is z=49 south of Pink (was hardcoded
      // atMarket:false, so Bapple phones could NEVER sell)
      let pos=null;
      try{ const g=window.__cleanScreenPhone&&window.__cleanScreenPhone.G;
        pos=g&&g.playerPos&&g.playerPos(); }catch(e){}
      const atMarket=!!(pos&&pos.z>38&&pos.z<62&&Math.abs(pos.x)<78);
      const r=bapple.buyOrSwapPhone(b.dataset.phone,{cash:cash.amount,atMarket});
      if(r.ok&&(r.effects||[]).length){
        for(const fx of r.effects)
          if(fx.type==='cash') cash.amount+=fx.delta; // bound -> unified wallet
      }
      msg=r.ok?('Equipped '+r.phone+' — wallet $'+cash.amount)
        :((r.msg||r.why)+(atMarket?'':' — walk to Market Row (south of Pink, z=49)'));
      render(); });
    page.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
      const act=b.dataset.act;
      if(act==='ammo'){ const r=shooting.buyAmmoBox(cash);
        msg=r.ok?('+'+r.rounds+' rounds, reserve '+r.reserve):'Not enough cash ($'+r.price+')'; }
      if(act==='reload'){ const r=shooting.reload();
        msg=r.ok?('Reloading ('+r.kind+', '+r.durMs+'ms)'):('Reload: '+r.reason); }
      if(act==='fire'){ const r=shooting.fire([0,1.6,0],[0,0,-1],{});
        msg=r.fired?('Fired — '+(r.hit?'HIT '+r.hit.id:'miss')):('No shot: '+r.reason); }
      if(act==='save'){ const r=save.saveLocal('main');
        msg=r.ok?'Saved sealed slot "main".':'Save failed: '+r.reason; }
      if(act==='load'){ const r=save.loadLocal('main');
        msg=r&&r.ok!==false?'Loaded slot "main".':'No valid save in slot "main".'; }
      render(); });
  }

  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="mechanisms"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='mechanisms';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ffd23f,#ff2e9a)">⚙</i>Mechanisms';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='mechanisms';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
