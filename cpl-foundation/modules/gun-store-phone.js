// modules/gun-store-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building gun store SOUL & STEEL into CPL
// foundation. Exact gun-store.js ships byte-for-byte as
// modules/gun-store-exact.js (cmp-verified, its own test suite passes:
// 11 guns, sockets, buy/ammo/attachments/finishes, loadout, walk-in).
// This adapter RUNS it headless-logic style (no THREE scene store yet —
// Market Row interior is its own piece; 65 GLBs / 141MB stay lazy, never
// bulk-pushed) and puts the real catalog in the exact blueprint phone:
// buy with game cash, equip primary/secondary, swap slot, buy ammo by
// caliber. Screen stays clean; the exact module's hidden panel is never
// opened, the phone app is the counter.
export function installGunStorePhone(){
  const G = { // cash fallback 222; bindProperty below -> unified wallet
    state:{ cash:222, respect:0, ammo:15, mag:15, reserve:0 },
    player:{ group:{ position:{x:0,y:0,z:26} }, yaw:0 },
    tickers:[], colliders:[], toasts:[],
  };
  G.playerPos=()=>G.player.group.position;
  G.toast=m=>G.toasts.push(m);
  if(window.__cplWallet) window.__cplWallet.bindProperty(G.state,'cash','gunStore');
  G.addCash=n=>{ if(window.__cplWallet) window.__cplWallet.add(n,'gunStore'); else G.state.cash=Math.max(0,Math.round(G.state.cash+n)); };
  G.setWeapon=w=>{ G.weapon=w; };
  G.character2={ setWeaponVisual:k=>{ G._visual=k; } };
  G.resolveCollisions=pos=>pos;

  let store=null, page=null, msg='Loading exact gun-store.js…';
  const api={ G, get store(){return store;},
    audit:()=> store?{ cash:G.state.cash, guns:store.catalog.length,
      loadout:store.loadout(), sockets:store.validateSockets(),
      owned:store.catalog.filter(d=>store.owned(d.id)).map(d=>d.id) }
      :{ loaded:false } };
  window.__gunStore=api;

  function render(){
    if(!page) return;
    if(!store){ page.innerHTML='<div class="pce-ph-sec">🔫 SOUL &amp; STEEL</div>'+
      '<div style="font:700 14px system-ui;color:#ffd7ea">'+msg+'</div>'; return; }
    const lo=store.loadout();
    page.innerHTML=
    '<div class="pce-ph-sec">🔫 SOUL &amp; STEEL — EXACT GUN STORE</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">💵 wallet $'+G.state.cash+' (one money: kills/loot/Market) · '+
    ' · primary '+(lo.primary||'—')+' · secondary '+(lo.secondary||'—')+
    ' · in hand <b>'+lo.activeId+'</b> · mag '+G.state.ammo+'</div>'+
    store.catalog.map(d=>{
      const owned=store.owned(d.id), active=lo.activeId===d.id;
      return '<button data-gun="'+d.id+'" style="display:block;width:100%;min-height:52px;margin:6px 0;'+
      'border-radius:12px;border:2px solid '+(active?'#ffd23f':owned?'#2ee6c8':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;padding:8px 12px">'+
      d.label+' · '+d.slot+' · '+(owned?(active?'✓ in hand':'owned — tap to equip'):'$'+d.price)+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">'+d.blurb+' Mag '+d.magSize+' · '+d.caliber+'</span></button>';
    }).join('')+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'+
    '<button data-act="swap" style="min-height:52px;border-radius:12px;border:2px solid #00e5ff;background:rgba(0,229,255,.16);color:#fff;font:900 14px system-ui;cursor:pointer">Swap primary/secondary</button>'+
    '<button data-act="ammo" style="min-height:52px;border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,.18);color:#fff;font:900 14px system-ui;cursor:pointer">Buy ammo for '+lo.activeId+'</button></div>'+
    '<div style="font:700 13px system-ui;color:#ffd7ea;margin-top:10px">11 hero guns exact · HandGrip sockets '+
    store.validateSockets().count+'/11 valid · gun GLBs load on demand (lazy, not bulk-pushed)</div>'+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+msg+'</div>';
    page.querySelectorAll('[data-gun]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.gun;
      if(store.owned(id)){ store.equip(id); if(window.__equipGun)window.__equipGun(id); msg='In hand: '+id; }
      else { const ok=store.buy(id);
        // buy = in hand NOW (exact store equips internally; also drive the
        // playable hand so Pope sees it without a second tap)
        if(ok){ store.equip(id); if(window.__equipGun)window.__equipGun(id); }
        msg=ok?('Bought + equipped '+id+' — wallet $'+G.state.cash):('Cannot buy '+id+' (wallet $'+G.state.cash+')'); }
      render(); });
    page.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
      if(b.dataset.act==='swap'){ store.swapSlot(); if(window.__equipGun)window.__equipGun(store.loadout().activeId); msg='In hand: '+store.loadout().activeId; }
      if(b.dataset.act==='ammo'){ const id=store.loadout().activeId;
        const ok=store.buyAmmo(id);
        msg=ok?('Ammo bought for '+id+' — reserve '+G.state.reserve+', cash $'+G.state.cash)
              :'Not enough cash for ammo.'; }
      render(); });
  }

  const s=document.createElement('script');
  s.src=new URL('./gun-store-exact.js', import.meta.url).href;
  s.onload=()=>{ try{ store=window.initGunStore(G);
      msg='Pick a gun. Glock is yours free, forever.';
    }catch(e){ msg='Gun store failed: '+e.message; } render(); };
  s.onerror=()=>{ msg='gun-store-exact.js failed to load.'; render(); };
  document.head.appendChild(s);

  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="gunstore"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='gunstore';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#7b2eff)">🔫</i>Gun Store';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='gunstore';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
