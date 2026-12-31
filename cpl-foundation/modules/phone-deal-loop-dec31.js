// modules/phone-deal-loop-dec31.js — Betty builds herself (Pope Dec 31):
// Phone Deal Loop v1 (Schedule I graft, mechanics only). 3 named customers
// text offers inside the Pink Phone (Deals app) -> Accept / Counter / Decline
// -> meet pin in world -> walk there -> hand off in phone -> paid into the
// ONE wallet (window.__cplWallet) -> relationship memory + follow-up text.
// Clean screen law: everything inside phone except the meet pin marker.
// No guns/combat/zoom touched. Additive only.
export const CUSTOMERS = [
  { id:'mira',  name:'Mira',  avatar:'🌸', variant:'Pink Poison soul variant', qty:2, offer:90,  meet:{x:0,  z:49, label:'Market Row'},       line:'Heard Market Row got that Pink Poison variant. I need 2, quiet money.' },
  { id:'dev',   name:'Dev',   avatar:'🧢', variant:'Spike soul variant',       qty:1, offer:140, meet:{x:21, z:33, label:'Soul & Steel corner'}, line:'One Spike variant, cash in hand. Name your meet.' },
  { id:'saya',  name:'Saya',  avatar:'🦋', variant:'Drippy soul variant',      qty:3, offer:180, meet:{x:42, z:28, label:'CPL Library steps'},   line:'My crew wants 3 Drippy variants before tonight. You good?' },
];
const KEY = 'cpl-deals-v1';
export const DEAL_COOLDOWN_MS = 120000; // audit S: no repeat faucet
export function coolingUntil(state,id,now){ return Math.max(0,(state.cooldownUntil&&state.cooldownUntil[id]||0)-(now||Date.now())); }
export function counterPrice(offer){ return Math.round(offer * 1.25 / 5) * 5; }
export function settlePrice(offer, countered){
  // Deterministic haggle: counter -> customer meets halfway-ish (accepts
  // counter minus a token), so countering always beats accepting flat.
  if(!countered) return offer;
  return Math.round((offer + counterPrice(offer)) / 2 / 5) * 5;
}
export function createDealState(saved){
  const s = saved && typeof saved === 'object' ? saved : {};
  return {
    rel: s.rel || {},            // customerId -> relationship points
    done: s.done || {},          // customerId -> completed deals
    declined: s.declined || {},  // customerId -> declines (they remember)
    log: Array.isArray(s.log) ? s.log.slice(-30) : [],
    cooldownUntil: s.cooldownUntil || {},
  };
}
export function applyOutcome(state, customerId, outcome, price){
  if(outcome === 'decline'){ state.declined[customerId] = (state.declined[customerId]||0) + 1; state.rel[customerId] = (state.rel[customerId]||0) - 1; }
  if(outcome === 'paid'){ state.done[customerId] = (state.done[customerId]||0) + 1; state.rel[customerId] = (state.rel[customerId]||0) + 2; state.cooldownUntil = state.cooldownUntil||{}; state.cooldownUntil[customerId] = Date.now() + DEAL_COOLDOWN_MS; }
  state.log.push({ id:customerId, outcome, price:price||0, at:Date.now() });
  state.log = state.log.slice(-30);
  return state;
}
export function followUpText(c, state){
  const n = state.done[c.id] || 0;
  if(n >= 2) return c.name + ': Second time smooth. You my regular now — I\'ll text bigger orders.';
  if(n === 1) return c.name + ': Good looking out. That variant moved fast. I\'ll be back.';
  return c.name + ': Bet. See you at the meet.';
}

export function installPhoneDealLoop(opts){
  const { THREE, scene, player } = opts || {};
  if(typeof document === 'undefined') return null;
  let saved = null;
  try{ saved = JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(e){}
  const state = createDealState(saved);
  const persist = () => { try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} };
  // ---- one-wallet sync helper ----
  const wallet = {
    ready: () => !!window.__cplWallet,
    get(){ if(window.__cplWallet) return window.__cplWallet.get();
      const p = window.__playable; return p && p.state ? p.state.money : 222; },
    add(n, reason){ if(window.__cplWallet) return window.__cplWallet.add(n, reason);
      const p = window.__playable; if(p && p.state){ p.state.money += n; return p.state.money; }
      return null; },
    subscribe(fn){ if(window.__cplWallet && window.__cplWallet.subscribe) return window.__cplWallet.subscribe(fn); return () => {}; },
  };
  let active = null; // {customer, price, countered, pin}
  let page = null, badgeEl = null;

  function makePin(c){
    if(!THREE || !scene) return null;
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,14,12,1,true),
      new THREE.MeshBasicMaterial({ color:0xffd23f, transparent:true, opacity:.35, side:THREE.DoubleSide, depthWrite:false }));
    beam.position.y = 7;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6,.09,8,32),
      new THREE.MeshBasicMaterial({ color:0xffd23f }));
    ring.rotation.x = Math.PI/2; ring.position.y = .12;
    g.add(beam, ring); g.position.set(c.meet.x, 0, c.meet.z);
    g.userData.dealPin = c.id; scene.add(g);
    return g;
  }
  function clearPin(){ if(active && active.pin && scene) scene.remove(active.pin); }
  function distToMeet(){
    if(!active || !player) return Infinity;
    const dx = player.position.x - active.customer.meet.x;
    const dz = player.position.z - active.customer.meet.z;
    return Math.hypot(dx, dz);
  }
  function esc(s){ return String(s).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }

  function render(){
    if(!page) return;
    const bal = wallet.get();
    let html = '<div class="pce-ph-sec">💬 DEALS — customers text, you decide</div>' +
      '<p style="font:800 14px system-ui;color:#ffd7ea;margin:8px 0">Wallet (one pool, same everywhere): <b style="color:#2ee6c8">$' + bal + '</b>' +
      (wallet.ready() ? '' : ' <span style="color:#ffd23f">(wallet syncing…)</span>') + '</p>';
    if(active){
      const d = distToMeet();
      html += '<div style="border:2px solid #ffd23f;border-radius:16px;padding:12px;margin:10px 0;background:rgba(255,210,63,.12)">' +
        '<b style="font:900 16px system-ui">' + active.customer.avatar + ' Meet ' + esc(active.customer.name) + '</b>' +
        '<p style="font:700 13px system-ui;color:#ffe9b8;margin:6px 0">' + active.customer.qty + '× ' + esc(active.customer.variant) +
        ' for <b>$' + active.price + '</b> at ' + esc(active.customer.meet.label) +
        ' (' + active.customer.meet.x + ',' + active.customer.meet.z + ') — follow the gold pin. Distance: ' +
        (isFinite(d) ? Math.round(d) + 'm' : '—') + '</p>' +
        '<button data-deal-handoff ' + (d <= 4 ? '' : 'disabled') + ' style="width:100%;min-height:52px;border-radius:14px;border:0;font:900 15px system-ui;' +
        (d <= 4 ? 'background:#2ee6c8;color:#06281f;cursor:pointer' : 'background:#334;color:#99a') + '">' +
        (d <= 4 ? '🤝 Hand off — collect $' + active.price : 'Walk to the gold pin to hand off') + '</button>' +
        '<button data-deal-cancel style="width:100%;min-height:44px;margin-top:8px;border-radius:14px;border:2px solid #ff5fa2;background:none;color:#ff8fbf;font:900 13px system-ui;cursor:pointer">Cancel meet</button></div>';
    }
    html += CUSTOMERS.map(c => {
      const rel = state.rel[c.id] || 0, done = state.done[c.id] || 0, dec = state.declined[c.id] || 0;
      const busy = active && active.customer.id === c.id;
      return '<div style="border:2px solid rgba(255,143,191,.5);border-radius:16px;padding:12px;margin:10px 0;background:rgba(255,95,162,.10)">' +
        '<b style="font:900 16px system-ui">' + c.avatar + ' ' + esc(c.name) + '</b>' +
        ' <span style="font:700 11px system-ui;color:#ffd7ea">trust ' + rel + ' · deals done ' + done + (dec ? ' · declined ' + dec + '× (remembers)' : '') + '</span>' +
        '<p style="font:700 13px system-ui;color:#fff;margin:6px 0">“' + esc(c.line) + '”</p>' +
        '<p style="font:800 13px system-ui;color:#9fe8bb;margin:4px 0">Offer: ' + c.qty + '× ' + esc(c.variant) + ' — $' + c.offer + ' · meet ' + esc(c.meet.label) + '</p>' +
        (busy ? '<p style="font:900 13px system-ui;color:#ffd23f">Meet active — gold pin up.</p>' : coolingUntil(state,c.id) > 0 ? '<p style="font:900 13px system-ui;color:#ffd23f">⏳ ' + esc(c.name) + ' is moving product — back in ' + Math.ceil(coolingUntil(state,c.id)/1000) + 's.</p>' :
        '<div style="display:flex;gap:8px">' +
        '<button data-deal-accept="' + c.id + '" style="flex:1;min-height:48px;border-radius:12px;border:0;background:#2ee6c8;color:#06281f;font:900 13px system-ui;cursor:pointer">Accept $' + c.offer + '</button>' +
        '<button data-deal-counter="' + c.id + '" style="flex:1;min-height:48px;border-radius:12px;border:0;background:#ffd23f;color:#3a2a00;font:900 13px system-ui;cursor:pointer">Counter $' + counterPrice(c.offer) + '</button>' +
        '<button data-deal-decline="' + c.id + '" style="flex:1;min-height:48px;border-radius:12px;border:2px solid #ff5fa2;background:none;color:#ff8fbf;font:900 13px system-ui;cursor:pointer">Decline</button></div>') +
        '</div>';
    }).join('');
    if(state.log.length){
      html += '<div class="pce-ph-sec" style="margin-top:12px">🧾 Deal memory</div>' +
        state.log.slice(-6).reverse().map(l => {
          const c = CUSTOMERS.find(x => x.id === l.id);
          return '<p style="font:700 12px system-ui;color:#ffd7ea;margin:4px 0">' + (c ? esc(c.name) : l.id) + ' — ' + l.outcome + (l.price ? ' $' + l.price : '') + '</p>';
        }).join('');
    }
    page.innerHTML = html;
    page.querySelectorAll('[data-deal-accept]').forEach(b => b.addEventListener('click', () => startMeet(b.dataset.dealAccept, false)));
    page.querySelectorAll('[data-deal-counter]').forEach(b => b.addEventListener('click', () => startMeet(b.dataset.dealCounter, true)));
    page.querySelectorAll('[data-deal-decline]').forEach(b => b.addEventListener('click', () => {
      applyOutcome(state, b.dataset.dealDecline, 'decline', 0); persist(); render();
    }));
    const h = page.querySelector('[data-deal-handoff]');
    if(h) h.addEventListener('click', handoff);
    const x = page.querySelector('[data-deal-cancel]');
    if(x) x.addEventListener('click', () => { clearPin(); active = null; render(); });
  }
  function startMeet(id, countered){
    const c = CUSTOMERS.find(x => x.id === id); if(!c || coolingUntil(state,id) > 0) return;
    clearPin();
    active = { customer:c, price:settlePrice(c.offer, countered), countered:!!countered, pin:makePin(c) };
    if(badgeEl){ badgeEl.textContent = '1'; badgeEl.style.display = 'flex'; }
    render();
  }
  function handoff(){
    if(!active || distToMeet() > 4) return;
    const c = active.customer, price = active.price;
    const bal = wallet.add(price, 'deal:' + c.id);
    applyOutcome(state, c.id, 'paid', price); persist();
    clearPin(); active = null;
    if(badgeEl) badgeEl.style.display = 'none';
    render();
    if(page){
      const note = document.createElement('p');
      note.style.cssText = 'font:900 14px system-ui;color:#2ee6c8;margin:10px 0';
      note.textContent = '💰 Paid $' + price + ' — wallet $' + (bal === null ? wallet.get() : bal) + '. ' + followUpText(c, state);
      page.prepend(note);
    }
  }

  let tries = 0;
  const attach = () => {
    const phone = document.getElementById('pce-phone');
    if(!phone){ if(++tries < 60) setTimeout(attach, 500); return; }
    if(phone.querySelector('[data-app="deals"]')) return;
    const apps = phone.querySelector('#pce-ph-apps');
    const btn = document.createElement('button');
    btn.className = 'pce-app'; btn.dataset.app = 'deals';
    btn.innerHTML = '<i style="background:linear-gradient(145deg,#ffd23f,#ff5fa2)">🤝<span class="pce-app-badge" data-deal-badge style="display:none">3</span></i>Deals';
    apps.appendChild(btn);
    badgeEl = btn.querySelector('[data-deal-badge]');
    badgeEl.style.display = 'flex'; // 3 offers waiting
    page = document.createElement('div');
    page.className = 'pce-ph-page'; page.dataset.page = 'deals';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    btn.addEventListener('click', () => {
      phone.querySelector('#pce-ph-home').style.display = 'none';
      phone.querySelector('#pce-ph-appview').style.display = 'block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg => pg.classList.toggle('pce-on', pg.dataset.page === 'deals'));
      phone.querySelector('#pce-ph-pagetitle').textContent = '🤝 Deals';
      if(badgeEl && !active) badgeEl.style.display = 'none';
      render();
    });
    wallet.subscribe(() => render());
    setInterval(() => { if(active && page && page.classList.contains('pce-on')) render(); }, 1000);
    render();
  };
  attach();
  const api = { state, wallet, customers:CUSTOMERS, startMeet, handoff,
    get active(){ return active; }, distToMeet, render };
  window.__phoneDeals = api;
  return api;
}
