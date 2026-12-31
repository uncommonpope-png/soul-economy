// modules/market-row.js — Surgeon tick 2026-12-30 (foundation only, CPL
// untouched): Everything Building MARKET into CPL foundation as Market Row.
// Exact pieces, byte-copied: market/stores-redo/stores.js (5 reference-built
// stores, 5 refs/store = 25, Pope: stores worst ever -> redo) ->
// modules/market-stores-redo.js; market/buildings-shelves/*.js (catalogs,
// shelves, robbery, 150-check suite) -> modules/market/. This adapter only
// places the 5 interiors in-world south of Pink (open front facing Pink,
// walk in, no transfer), pushes wall colliders, and adds a phone Market app
// that buys off exact shelves with game cash; supply cargo rolls exact exit
// robbery. Game cash only, never real money.
import { STORES, buildStoreRedo } from './market-stores-redo.js';
import { createMarket, getItem, deliverCargo } from './market/index.js';

const ROW_Z = 49;                       // south of Pink footprint z[-37,19]
const XS = [-56, -28, 0, 28, 56];       // 14-wide stores, 14 gap between
const DEF_BY_KIND = { phone:'phone-store', clothes:'clothes-store',
  merch:'merch-store', jewelry:'jewelry-store', supply:'supply-store' };

export function installMarketRow(THREE, scene){
  const market = createMarket();
  const buyer = { cash: 222, cargo: { value:0, units:0, loads: [] }, currentPhoneId: null };
  try{ const s = JSON.parse(localStorage.getItem('market-row-buyer')||'null');
    if(s){ if(typeof s.cash === 'number' && !window.__cplWallet) buyer.cash = s.cash;
      buyer.cargo = s.cargo && Array.isArray(s.cargo.loads) ? {value:s.cargo.value||0,units:s.cargo.units||0,loads:s.cargo.loads} : {value:0,units:0,loads:[]};
      buyer.currentPhoneId = s.currentPhoneId || null; } }catch(e){ if(window.__cplLogError) window.__cplLogError('market-row.load',e); }
  if(window.__cplWallet) window.__cplWallet.bindProperty(buyer,'cash','marketRow');
  const save = ()=>{ try{ localStorage.setItem('market-row-buyer',
    JSON.stringify(buyer)); }catch(e){} };

  // ---- persistent inventory (Dec 31 audit fix): clothes/merch/jewelry
  // buys used to take money + stock and deliver nothing (hooks undefined).
  // Every such buy now lands here, survives reload, shows in the Market
  // page, can be worn (clothes/jewelry) and sold back at 50% of paid.
  const INV_KEY = 'cpl-market-inventory-v1';
  let inventory = [];
  try{ const s = JSON.parse(localStorage.getItem(INV_KEY)||'[]');
    if(Array.isArray(s)) inventory = s.filter(x=>x && x.itemId && x.qty>0); }catch(e){}
  const saveInv = ()=>{ try{ localStorage.setItem(INV_KEY,
    JSON.stringify(inventory)); }catch(e){} };
  const toast = m=>{ try{ if(window.__toast) window.__toast(m); }catch(e){} };
  function deliverToInventory(hook, receipt){
    const it = receipt.item;
    let row = inventory.find(x=>x.itemId===it.id);
    if(!row){ row = { itemId:it.id, name:it.name, kind:it.kind, qty:0,
      paid:receipt.unitPrice, worn:false, firstAt:Date.now() }; inventory.push(row); }
    row.qty += receipt.qty || 1; row.paid = receipt.unitPrice; row.name = it.name;
    saveInv();
    toast('🎒 Delivered to your inventory: '+it.name+' ×'+row.qty);
    try{ dispatchEvent(new CustomEvent('cpl:market-buy',
      { detail:{ itemId:it.id, name:it.name, kind:it.kind, qty:row.qty,
                 paid:receipt.totalPaid } })); }catch(e){}
    return { ok:true, delivered:'inventory', itemId:it.id, qty:row.qty };
  }
  // hooks for every catalog team: nothing is charged without delivery
  // (shelves.js refuses/refunds if a hook is missing or fails).
  buyer.hooks = {
    clothes: deliverToInventory,
    merch: deliverToInventory,
    jewelry: deliverToInventory,
    phone: (hook, receipt)=> hook.phoneId
      ? { ok:true, delivered:'phone-swap', phoneId:hook.phoneId }
      : deliverToInventory(hook, receipt),   // case/accessory -> inventory
    supply: (hook, receipt)=>{ toast('📦 Cargo loaded: '+receipt.item.name+
      ' — deliver it or risk the rob roll leaving Soul Supply');
      return { ok:true, delivered:'cargo' }; },
  };
  function sellBack(itemId){
    const row = inventory.find(x=>x.itemId===itemId);
    if(!row || row.qty<=0) return { ok:false, reason:'not in inventory' };
    const credit = Math.max(1, Math.round((row.paid||0) * 0.5));
    row.qty -= 1; if(row.qty<=0) inventory = inventory.filter(x=>x!==row);
    buyer.cash += credit; saveInv(); save();
    toast('💵 Sold back '+row.name+' for $'+credit+' — wallet $'+buyer.cash);
    try{ dispatchEvent(new CustomEvent('cpl:market-sellback',
      { detail:{ itemId, credit } })); }catch(e){}
    return { ok:true, credit, cash:buyer.cash };
  }
  function toggleWear(itemId){
    const row = inventory.find(x=>x.itemId===itemId);
    if(!row) return { ok:false, reason:'not in inventory' };
    row.worn = !row.worn; saveInv();
    toast((row.worn?'👕 Wearing ':'👕 Took off ')+row.name);
    return { ok:true, worn:row.worn };
  }

  const root = new THREE.Group(); root.name = 'market-row';
  const slab = new THREE.Mesh(new THREE.BoxGeometry(146,.18,16),
    new THREE.MeshStandardMaterial({color:0x29103d,roughness:.8}));
  slab.position.set(0,-.09,ROW_Z); slab.receiveShadow = true; root.add(slab);
  const placed = [];
  STORES.forEach((s,i)=>{
    const g = buildStoreRedo(THREE, s);
    g.position.set(XS[i], 0, ROW_Z); g.rotation.y = Math.PI; // open front -> Pink
    root.add(g);
    // sign text on the redo sign board (now facing -z after rotation)
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128;
    const cx = cv.getContext('2d'); cx.fillStyle = '#0d0d12'; cx.fillRect(0,0,1024,128);
    cx.font = '900 72px system-ui'; cx.textAlign = 'center';
    cx.fillStyle = '#ff2e9a'; cx.fillText(s.name, 512, 62);
    cx.font = '700 40px system-ui'; cx.fillStyle = '#00e5ff';
    cx.fillText(s.sub, 512, 112);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10,1.25),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)}));
    sign.position.set(XS[i], 4.35, ROW_Z - 5.08); sign.rotation.y = Math.PI;
    root.add(sign);
    // wall colliders (back + sides; front open to walk in)
    if(Array.isArray(window.__colliders)){
      window.__colliders.push({x:XS[i], z:ROW_Z+5, w:14, d:.3, kind:'market-back-'+s.id});
      window.__colliders.push({x:XS[i]-7, z:ROW_Z, w:.3, d:10, kind:'market-side-'+s.id});
      window.__colliders.push({x:XS[i]+7, z:ROW_Z, w:.3, d:10, kind:'market-side-'+s.id});
    }
    placed.push({ id:s.id, name:s.name, kind:s.kind, def:DEF_BY_KIND[s.kind],
      x:XS[i], z:ROW_Z });
  });
  scene.add(root);

  const cargoValue = ()=>buyer.cargo.loads.reduce((a,l)=>a+(l.value||0),0);
  const api = {
    market, buyer, placed,
    inventory: ()=>inventory.map(x=>({ ...x })),
    sellBack, toggleWear,
    audit: ()=>({ stores: placed.length,
      slots: placed.reduce((a,p)=>a+market.store(p.def).slots.length,0),
      cash: buyer.cash, cargoLoads: buyer.cargo.loads.length,
      cargoValue: cargoValue(), rowZ: ROW_Z,
      inventoryItems: inventory.reduce((a,x)=>a+x.qty,0),
      inventory: inventory.map(x=>({ ...x })) }),
    buy(defId, slotId){
      const store = market.store(defId); if(!store) return {ok:false,reason:'no store'};
      const slot = store.slots.find(x=>x.id===slotId);
      if(!slot) return {ok:false,reason:'no slot'};
      const r = market.interact(defId, {x:slot.x, z:slot.z}, buyer);
      if(r && r.ok) save();
      return r;
    },
    exitSupply(rng){ const evt = market.exitStore('supply-store', buyer,
      {heat:1, night:false}, rng); save(); return evt; },
    deliver(){ const r = deliverCargo(buyer); save(); return r; },
  };
  window.__marketRow = api;

  // ---- phone Market app (exact shelves/catalogs/robbery) ----
  let page = null, openDef = 'merch-store', msg = 'Market Row is south of Pink — walk in, or buy here.';
  const esc = s=>String(s??'').replace(/[&<>"]/g,
    c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function render(){
    if(!page) return;
    const store = market.store(openDef);
    const seen = new Map();
    for(const sl of store.slots) if(sl.stock>0 && !seen.has(sl.itemId)) seen.set(sl.itemId, sl);
    page.innerHTML =
    '<div class="pce-ph-sec">🏬 MARKET ROW — 5 stores, 5 refs each</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">Wallet $'+buyer.cash+' (one money) · '+
    ' · cargo '+buyer.cargo.loads.length+' loads ($'+cargoValue()+') · south of Pink z='+ROW_Z+
    ' · Pope grade owed</div>'+
    placed.map(p=>'<button data-store="'+p.def+'" style="display:inline-block;min-height:48px;'+
      'margin:3px;border-radius:12px;border:2px solid '+(openDef===p.def?'#ffd23f':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 13px system-ui;cursor:pointer;padding:6px 10px">'+
      esc(p.name)+'</button>').join('')+
    [...seen.values()].map(sl=>{ const it = getItem(sl.itemId);
      return '<button data-slot="'+esc(sl.id)+'" style="display:block;width:100%;min-height:52px;'+
      'margin:6px 0;border-radius:12px;border:2px solid #00e5ff;background:rgba(0,229,255,.10);'+
      'color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;padding:8px 12px">'+
      esc(it?it.name:sl.itemId)+' — $'+sl.price+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">stock '+sl.stock+' · tap to buy off shelf</span></button>';
    }).join('')+
    '<div class="pce-ph-sec" style="margin-top:12px">🎒 YOUR INVENTORY ('+
    inventory.reduce((a,x)=>a+x.qty,0)+' items — delivered, saved)</div>'+
    (inventory.length ? inventory.map(x=>
      '<div style="margin:6px 0;border-radius:12px;border:2px solid #2ee6c8;'+
      'background:rgba(46,230,200,.08);color:#fff;font:900 14px system-ui;padding:8px 12px">'+
      esc(x.name)+' ×'+x.qty+' <span style="font:700 12px system-ui;color:#ffd7ea">'+
      esc(x.kind)+(x.worn?' · 👕 WEARING':'')+' · paid $'+x.paid+'</span>'+
      '<div style="display:flex;gap:8px;margin-top:6px">'+
      ((x.kind==='clothes'||x.kind==='jewelry')
        ? '<button data-wear="'+esc(x.itemId)+'" style="flex:1;min-height:48px;border-radius:10px;'+
          'border:2px solid #ffd23f;background:rgba(255,210,63,.14);color:#fff;font:900 13px system-ui;cursor:pointer">'+
          (x.worn?'Take off':'Wear it')+'</button>' : '')+
      '<button data-sellback="'+esc(x.itemId)+'" style="flex:1;min-height:48px;border-radius:10px;'+
      'border:2px solid #ff2e9a;background:rgba(255,46,154,.14);color:#fff;font:900 13px system-ui;cursor:pointer">'+
      'Sell back 1 · +$'+Math.max(1,Math.round((x.paid||0)*0.5))+'</button></div></div>').join('')
      : '<div style="font:700 13px system-ui;color:#ffd7ea;margin:6px 0">Empty — buy clothes, merch or jewelry above and it lands here.</div>')+
    '<button data-act="exit" style="display:block;width:100%;min-height:52px;margin:6px 0;'+
    'border-radius:12px;border:2px solid #ffd23f;background:rgba(255,210,63,.12);color:#fff;'+
    'font:900 14px system-ui;cursor:pointer">Leave Soul Supply (rob risk on cargo)</button>'+
    '<button data-act="deliver" style="display:block;width:100%;min-height:52px;margin:6px 0;'+
    'border-radius:12px;border:2px solid #00ffcc;background:rgba(0,255,204,.10);color:#fff;'+
    'font:900 14px system-ui;cursor:pointer">Deliver cargo to warehouse</button>'+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+esc(msg)+'</div>';
    page.querySelectorAll('[data-store]').forEach(b=>b.onclick=()=>{
      openDef = b.dataset.store; render(); });
    page.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
      const r = api.buy(openDef, b.dataset.slot);
      msg = r && r.ok ? '✅ '+(r.item?r.item.name:b.dataset.slot)+' delivered'+
              (r.hookResult&&r.hookResult.delivered==='inventory'?' to your inventory 🎒':
               r.hookResult&&r.hookResult.delivered==='cargo'?' as cargo 📦':
               r.hookResult&&r.hookResult.delivered==='phone-swap'?' — phone swapped 📱':'')+
              ' — cash $'+buyer.cash
                      : 'No buy (not charged): '+((r&&r.reason)||'unknown');
      render(); });
    page.querySelectorAll('[data-sellback]').forEach(b=>b.onclick=()=>{
      const r = sellBack(b.dataset.sellback);
      msg = r.ok ? '💵 Sold back for $'+r.credit+' — cash $'+buyer.cash
                 : 'No sell-back: '+r.reason;
      render(); });
    page.querySelectorAll('[data-wear]').forEach(b=>b.onclick=()=>{
      const r = toggleWear(b.dataset.wear);
      msg = r.ok ? (r.worn?'👕 Wearing it — saved in inventory':'👕 Took it off')
                 : 'No wear: '+r.reason;
      render(); });
    page.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
      if(b.dataset.act==='exit'){ const e = api.exitSupply();
        msg = e && e.robbed ? 'ROBBED leaving supply! Lost $'+(e.stolenValue||0)
                            : 'Left Soul Supply safe. Cargo $'+cargoValue(); }
      else { api.deliver(); msg = 'Cargo delivered. Risk cleared.'; }
      render(); });
  }
  let tries = 0;
  const attach = ()=>{
    const phone = document.getElementById && document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="market"]')) return;
    const btn = document.createElement('button'); btn.className='pce-app';
    btn.dataset.app='market';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#ffd23f)">🏬</i>Market';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page = document.createElement('div'); page.className='pce-ph-page';
    page.dataset.page='market';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
