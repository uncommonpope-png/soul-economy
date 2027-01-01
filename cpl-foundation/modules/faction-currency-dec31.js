// faction-currency-dec31.js — Betty Dec 31: Soul Collection app (Pope name).
// Each faction has its OWN currency = its own plushie. Soldiers drop their
// faction's plushies; sometimes they carry an ENEMY faction's plushies —
// because they're at war with that gang and looted them. Carrying enemy
// plushies is war evidence: factions notice, call/text trade offers when
// you hold theirs, boss-relevant plushies show distinct (gold crown row)
// in the bank. Soul Collection = CashApp-style PLT bank on the phone:
// amount of EACH plushie you have, balances per faction currency,
// send/request, exchange rates to cash/PLT. Cash stays ONE wallet
// (__cplWallet); ledger-aware log + pink-ledger sync display, no minting.
// Additive; notify/contacts hooks; large bold; no rAF; zoom untouched.

export const FACTION_CURRENCIES = [
 {id:'pink',    faction:'Pink Cloud',     plushie:'Pink Poison',   code:'POISON', face:'🐰', color:'#ff5fa2', boss:'Papa AGM',        contact:'papa', rate:18, warWith:['facets222']},
 {id:'receipts',faction:'Receipts',       plushie:'Receipt',       code:'RCPT',   face:'🧾', color:'#ff3344', boss:'Vex the Bookkeeper',contact:'dev',  rate:14, warWith:['teal']},
 {id:'teal',    faction:'Teal Kings',     plushie:'Teal Crown',    code:'CROWN',  face:'👑', color:'#2ee6c8', boss:'Sable, Harbor Queen',contact:'mira',rate:16, warWith:['receipts']},
 {id:'facets222',faction:'THE 222 FACETS',plushie:'Facet Gem',     code:'FACET',  face:'💎', color:'#ff2e88', boss:'The Six Facets',  contact:'saya', rate:22, warWith:['pink']},
 {id:'police',  faction:'Police',         plushie:'Badge',         code:'BADGE',  face:'🛡️', color:'#5aa2ff', boss:'Captain Nori',    contact:'rosa', rate:12, warWith:[]},
 {id:'lantern', faction:'Lantern Court',  plushie:'Lantern',       code:'LANT',   face:'🏮', color:'#ffb84d', boss:'Mother Lantern',  contact:'saya', rate:15, warWith:['abyssal']},
 {id:'ember',   faction:'Ember Works',    plushie:'Ember',         code:'EMBER',  face:'🔥', color:'#ff7a3c', boss:'Forge-Mother Ada',contact:'rosa', rate:15, warWith:[]},
 {id:'abyssal', faction:'Abyssal Exchange',plushie:'Abyss Pearl',  code:'PEARL',  face:'🦪', color:'#7a5cff', boss:'The Exchange',    contact:'dev',  rate:20, warWith:['lantern']},
];
const byId = id => FACTION_CURRENCIES.find(f => f.id === id) ||
  FACTION_CURRENCIES.find(f => f.id === String(id||'').replace('facets','facets222'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---- pure engine (node-testable; wallet/storage/rng/now injected) ----
export function createSoulCollectionEngine({ wallet, storage, now = () => Date.now(), rand = Math.random } = {}){
  let S = { v:1, bal:{}, boss:{}, plt:0, offers:[], log:[], lastOffer:{}, evidenceWarned:{} };
  try { const raw = storage && storage.getItem('cpl-soul-collection-v1');
    if (raw) S = { ...S, ...JSON.parse(raw) }; } catch(e){}
  for (const f of FACTION_CURRENCIES){ S.bal[f.id] = S.bal[f.id] || 0; S.boss[f.id] = S.boss[f.id] || 0; }
  const save = () => { try { storage && storage.setItem('cpl-soul-collection-v1', JSON.stringify(S)); } catch(e){} };
  const log = text => { S.log.unshift({ text, t: now() }); S.log = S.log.slice(0, 40); };

  // exchange rate drifts with how much of it is moving / held (scarcity)
  function rate(id){ const f = byId(id); if (!f) return 0;
    const held = S.bal[f.id] || 0;
    return Math.max(2, Math.round(f.rate * (1 + Math.min(.6, held / 120)) * 100) / 100); }
  function bossRate(id){ return rate(id) * 10; }

  // Soldier drop: own faction plushies always; enemy plushies sometimes
  // (looted in war); rare boss-relevant plushie (gold, distinct in bank).
  function soldierDrop(factionId, byPlayer = true){
    const f = byId(factionId); if (!f || !byPlayer) return null;
    const got = [];
    const own = 1 + Math.floor(rand() * 3);               // 1-3 own
    S.bal[f.id] += own; got.push({ id:f.id, qty:own, boss:false });
    if (f.warWith.length && rand() < 0.35){               // carrying enemy loot
      const e = byId(f.warWith[Math.floor(rand() * f.warWith.length)]);
      if (e){ const q = 1 + Math.floor(rand() * 2); S.bal[e.id] += q;
        got.push({ id:e.id, qty:q, boss:false, enemyLoot:true, from:f.id }); } }
    if (rand() < 0.08){ S.boss[f.id] += 1;                // boss-relevant
      got.push({ id:f.id, qty:1, boss:true }); }
    log('🧸 Drop: ' + got.map(g => (g.boss ? '👑 BOSS ' : '') + g.qty + '× ' +
      byId(g.id).plushie + (g.enemyLoot ? ' (enemy loot off ' + f.faction + ')' : '')).join(', '));
    save(); return got;
  }
  function add(id, qty, boss){ const f = byId(id); if (!f) return false;
    if (boss) S.boss[f.id] += qty; else S.bal[f.id] += qty; save(); return true; }

  // War evidence: carrying enemy (non-Pink) plushies in quantity.
  function evidence(){
    return FACTION_CURRENCIES.filter(f => f.id !== 'pink' && (S.bal[f.id] >= 3 || S.boss[f.id] > 0))
      .map(f => ({ id:f.id, faction:f.faction, qty:S.bal[f.id], boss:S.boss[f.id],
        level: S.boss[f.id] > 0 ? 'boss' : S.bal[f.id] >= 10 ? 'hot' : 'noticed' }));
  }

  // Trade offers: faction wants ITS plushies back when you hold enough.
  function maybeOffer(id){
    const f = byId(id); if (!f || f.id === 'pink') return null;
    const held = S.bal[f.id], bossHeld = S.boss[f.id];
    if (held < 5 && bossHeld < 1) return null;
    if (now() - (S.lastOffer[f.id] || 0) < 180000) return null;   // 3-min cooldown
    if (S.offers.some(o => o.id === f.id && !o.done)) return null;
    const qty = bossHeld > 0 ? 1 : Math.min(held, 5 + Math.floor(rand() * 6));
    const price = Math.round((bossHeld > 0 ? bossRate(f.id) : rate(f.id) * 1.4) * qty);
    const offer = { oid:'o' + now().toString(36) + f.id, id:f.id, qty, boss:bossHeld > 0,
      price, from:f.boss, contact:f.contact, t:now(), done:false,
      text: f.boss + ' (' + f.faction + '): You holding ' + (bossHeld > 0 ? 'my BOSS ' : '') +
        qty + '× ' + f.plushie + '. I pay $' + price + ' cash, clean. Trade in Soul Collection.' };
    S.offers.unshift(offer); S.lastOffer[f.id] = now(); save(); return offer;
  }
  function acceptOffer(oid){
    const o = S.offers.find(x => x.oid === oid && !x.done);
    if (!o) return { ok:false, why:'offer gone' };
    const have = o.boss ? S.boss[o.id] : S.bal[o.id];
    if (have < o.qty) return { ok:false, why:'not enough ' + byId(o.id).plushie };
    if (!wallet) return { ok:false, why:'wallet not ready' };
    if (o.boss) S.boss[o.id] -= o.qty; else S.bal[o.id] -= o.qty;
    wallet.add(o.price); o.done = true;
    log('🤝 Trade: ' + o.qty + '× ' + byId(o.id).plushie + ' → $' + o.price + ' (' + o.from + ')');
    save(); return { ok:true, price:o.price, offer:o };
  }
  function declineOffer(oid){ const o = S.offers.find(x => x.oid === oid);
    if (o){ o.done = true; log('🚫 Declined ' + o.from + ' offer'); save(); } return { ok:!!o }; }

  // Exchange plushies -> cash (one wallet) or -> PLT coin balance.
  function exchange(id, qty, to = 'cash', boss = false){
    const f = byId(id); qty = Math.floor(Math.abs(qty || 0));
    if (!f || !qty) return { ok:false, why:'bad exchange' };
    const have = boss ? S.boss[f.id] : S.bal[f.id];
    if (have < qty) return { ok:false, why:'not enough ' + f.plushie };
    const value = Math.round((boss ? bossRate(f.id) : rate(f.id)) * qty);
    if (to === 'cash'){ if (!wallet) return { ok:false, why:'wallet not ready' }; wallet.add(value); }
    else S.plt = Math.round((S.plt + value / 2.22) * 100) / 100;   // PLT coin ~$2.22
    if (boss) S.boss[f.id] -= qty; else S.bal[f.id] -= qty;
    log('🔁 Exchange ' + qty + '× ' + f.plushie + ' → ' + (to === 'cash' ? '$' + value : (value/2.22).toFixed(2) + ' PLT'));
    save(); return { ok:true, value, to };
  }
  // CashApp-style send / request (contacts / crew names, plushie currency)
  function send(id, qty, toName, boss = false){
    const f = byId(id); qty = Math.floor(Math.abs(qty || 0));
    if (!f || !qty || !toName) return { ok:false, why:'pick plushie, amount, person' };
    const have = boss ? S.boss[f.id] : S.bal[f.id];
    if (have < qty) return { ok:false, why:'not enough ' + f.plushie };
    if (boss) S.boss[f.id] -= qty; else S.bal[f.id] -= qty;
    log('📤 Sent ' + qty + '× ' + f.plushie + ' to ' + toName);
    save(); return { ok:true };
  }
  function request(id, qty, fromName){
    const f = byId(id); qty = Math.floor(Math.abs(qty || 0));
    if (!f || !qty || !fromName) return { ok:false, why:'pick plushie, amount, person' };
    log('📥 Requested ' + qty + '× ' + f.plushie + ' from ' + fromName);
    save(); return { ok:true, text:'Request sent: ' + qty + '× ' + f.plushie + ' from ' + fromName };
  }
  function totals(){
    let plushies = 0, boss = 0, value = 0;
    for (const f of FACTION_CURRENCIES){ plushies += S.bal[f.id]; boss += S.boss[f.id];
      value += S.bal[f.id] * rate(f.id) + S.boss[f.id] * bossRate(f.id); }
    return { plushies, boss, value: Math.round(value), plt: S.plt };
  }
  return { state: () => S, rate, bossRate, soldierDrop, add, evidence,
    maybeOffer, acceptOffer, declineOffer, exchange, send, request, totals,
    balances: () => FACTION_CURRENCIES.map(f => ({ ...f, qty:S.bal[f.id], bossQty:S.boss[f.id],
      rate:rate(f.id), bossRate:bossRate(f.id), value:Math.round(S.bal[f.id]*rate(f.id)+S.boss[f.id]*bossRate(f.id)) })) };
}

export function installFactionCurrency(){
  if (typeof document === 'undefined' || window.__soulCollection) return window.__soulCollection;
  const phone = document.getElementById('pce-phone'); if (!phone) return null;
  // wallet may land late — bind lazily through a proxy
  const liveWallet = { get: () => window.__cplWallet ? window.__cplWallet.get() : null,
    add: n => window.__cplWallet && window.__cplWallet.add(n) };
  const engine = createSoulCollectionEngine({ wallet: liveWallet, storage: localStorage });
  const css = document.createElement('style'); css.id = 'soul-collection-css';
  css.textContent = `
   .sc-head{background:linear-gradient(150deg,#00d64f,#00a651);border-radius:24px;padding:18px;color:#fff;margin:8px 0}
   .sc-head b{font:900 34px system-ui}.sc-row{display:flex;gap:12px;align-items:center;background:rgba(255,255,255,.12);
    border:1.5px solid rgba(255,255,255,.3);border-radius:20px;padding:12px;margin:9px 0;color:#fff;font:700 16px/1.4 system-ui}
   .sc-face{width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;
    font-size:29px;border:2.5px solid #fff;flex:none}
   .sc-qty{margin-left:auto;text-align:right;font:900 24px system-ui}.sc-qty small{display:block;font:800 12px system-ui;opacity:.85}
   .sc-boss{border:2.5px solid #ffd23f;background:linear-gradient(145deg,rgba(255,210,63,.28),rgba(255,95,162,.18))}
   .sc-btn{background:linear-gradient(145deg,#00d64f,#008f3d);color:#fff;border:2px solid #fff;border-radius:14px;
    padding:12px 14px;font:900 15px system-ui;cursor:pointer;min-height:52px}
   .sc-btn.alt{background:linear-gradient(145deg,#ff5fa2,#b5179e)} .sc-btn.ghost{background:rgba(20,8,26,.85)}
   .sc-btns{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
   .sc-warn{background:rgba(220,38,38,.85);border:2px solid #fff;border-radius:16px;padding:12px;color:#fff;font:900 16px/1.4 system-ui;margin:9px 0}
   .sc-in{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:2px solid #fff;
    font:800 17px system-ui;margin:6px 0;min-height:54px}`;
  document.head.appendChild(css);
  // page + home icon (Soul Collection, next to Wallet)
  const appview = phone.querySelector('#pce-ph-appview');
  let page = phone.querySelector('.pce-ph-page[data-page="soulcollection"]');
  if (!page && appview){ page = document.createElement('div'); page.className = 'pce-ph-page';
    page.dataset.page = 'soulcollection'; appview.appendChild(page); }
  const grid = phone.querySelector('#pps-grid');
  if (grid && !grid.querySelector('[data-app="soulcollection"]')){
    const b = document.createElement('button'); b.className = 'pps-app'; b.dataset.app = 'soulcollection';
    b.innerHTML = '<i style="background:linear-gradient(145deg,#00d64f,#008f3d)">🧸' +
      '<span class="pps-badge" data-badge="soulcollection"></span></i>Soul Collection';
    const walletBtn = grid.querySelector('[data-app="wallet"]');
    if (walletBtn && walletBtn.nextSibling) grid.insertBefore(b, walletBtn.nextSibling);
    else grid.appendChild(b);
  }
  let tab = 'collection';
  function notify(text, kind, from){ if (window.__pinkNotify) window.__pinkNotify(text, kind || 'msg', from || 'Soul Collection'); }
  function contactText(contactId, text, call){
    if (window.__pinkContacts && window.__pinkContacts.incoming)
      window.__pinkContacts.incoming(contactId, text, !!call);
    else notify(text, call ? 'call' : 'msg', 'Faction');
  }
  function render(){
    if (!page) return;
    const t = engine.totals(), cash = liveWallet.get();
    const ev = engine.evidence();
    let h = '<div class="pps-pagebox"><div class="sc-head">🧸 <b>Soul Collection</b><br>' +
      '<b>$' + t.value.toLocaleString() + '</b> in plushies · ' + t.plushies + ' plushies' +
      (t.boss ? ' · 👑 ' + t.boss + ' BOSS' : '') + '<br>💵 Cash $' + (cash ?? '—') +
      ' &nbsp;🪙 ' + t.plt.toFixed(2) + ' PLT</div>';
    h += '<div class="sc-btns">' + [['collection','🧸 Collection'],['offers','🤝 Offers'],['send','📤 Send / Request'],['log','🧾 Activity']]
      .map(([id,l]) => '<button class="sc-btn ' + (tab===id?'':'ghost') + '" data-tab="'+id+'">'+l+'</button>').join('') + '</div>';
    if (ev.length) h += '<div class="sc-warn">⚠️ WAR EVIDENCE — you carrying enemy plushies: ' +
      ev.map(e => e.faction + ' ×' + e.qty + (e.boss ? ' +👑BOSS' : '')).join(', ') +
      '. Their people know. Trade them, exchange them, or expect a call.</div>';
    if (tab === 'collection'){
      for (const b of engine.balances()){
        h += '<div class="sc-row"><div class="sc-face" style="background:'+b.color+'">'+b.face+'</div>' +
          '<div><b>'+esc(b.plushie)+'</b> <small>'+b.code+'</small><br><small>'+esc(b.faction)+' · boss '+esc(b.boss)+
          '<br>1 = $'+b.rate.toFixed(2)+' · worth $'+b.value.toLocaleString()+'</small></div>' +
          '<div class="sc-qty">'+b.qty+'<small>plushies</small></div></div>';
        if (b.bossQty > 0)
          h += '<div class="sc-row sc-boss"><div class="sc-face" style="background:linear-gradient(145deg,#ffd23f,#ff5fa2)">👑</div>' +
            '<div><b>BOSS '+esc(b.plushie)+'</b><br><small>'+esc(b.boss)+' wants this back · 1 = $'+b.bossRate.toFixed(0)+'</small></div>' +
            '<div class="sc-qty">'+b.bossQty+'<small>BOSS</small></div></div>';
        if (b.qty > 0) h += '<div class="sc-btns"><button class="sc-btn" data-ex="'+b.id+'">Exchange 5 → cash</button>' +
          '<button class="sc-btn alt" data-explt="'+b.id+'">Exchange 5 → PLT</button></div>';
        if (b.bossQty > 0) h += '<div class="sc-btns"><button class="sc-btn" data-exboss="'+b.id+'">Exchange 1 BOSS → cash</button></div>';
      }
    } else if (tab === 'offers'){
      const open = engine.state().offers.filter(o => !o.done);
      h += open.length ? open.map(o => { const f = byId(o.id);
        return '<div class="sc-row'+(o.boss?' sc-boss':'')+'"><div class="sc-face" style="background:'+f.color+'">'+f.face+'</div>' +
          '<div><b>'+esc(o.from)+'</b><br><small>'+esc(o.text)+'</small></div></div>' +
          '<div class="sc-btns"><button class="sc-btn" data-accept="'+o.oid+'">🤝 Trade for $'+o.price+'</button>' +
          '<button class="sc-btn ghost" data-decline="'+o.oid+'">Not today</button></div>'; }).join('')
        : '<div class="sc-row">No offers. Hold 5+ of a faction\'s plushies — or 1 BOSS — and they call/text you.</div>';
    } else if (tab === 'send'){
      h += '<select class="sc-in" id="sc-cur">' + FACTION_CURRENCIES.map(f =>
        '<option value="'+f.id+'">'+f.face+' '+esc(f.plushie)+' ('+engine.state().bal[f.id]+')</option>').join('') + '</select>' +
        '<input class="sc-in" id="sc-amt" type="number" min="1" value="1" aria-label="Amount">' +
        '<input class="sc-in" id="sc-who" placeholder="Person (Rosa, Mira, Dev, Saya, crew…)" aria-label="Person">' +
        '<div class="sc-btns"><button class="sc-btn" id="sc-send">📤 Send</button>' +
        '<button class="sc-btn alt" id="sc-req">📥 Request</button></div>' +
        '<p style="color:#fff;font:700 15px system-ui">Send/request moves plushie currency person to person, CashApp-style. Exchange rates on Collection tab.</p>';
    } else {
      h += engine.state().log.slice(0, 20).map(l =>
        '<div class="sc-row"><small>'+esc(l.text)+'</small></div>').join('') ||
        '<div class="sc-row">No activity yet. Drops from soldiers land here.</div>';
      if (window.__pinkLedger) h += '<div class="sc-row"><small>🔗 pink-ledger connected — server wallet syncs cash; plushie trades log here, no minting.</small></div>';
    }
    h += '</div>'; page.innerHTML = h;
    page.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    const act = r => { notify(r.ok ? 'Done — Soul Collection updated' : r.why, 'bank', 'Soul Collection'); render(); };
    page.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => act(engine.exchange(b.dataset.ex, Math.min(5, engine.state().bal[b.dataset.ex]), 'cash')));
    page.querySelectorAll('[data-explt]').forEach(b => b.onclick = () => act(engine.exchange(b.dataset.explt, Math.min(5, engine.state().bal[b.dataset.explt]), 'plt')));
    page.querySelectorAll('[data-exboss]').forEach(b => b.onclick = () => act(engine.exchange(b.dataset.exboss, 1, 'cash', true)));
    page.querySelectorAll('[data-accept]').forEach(b => b.onclick = () => { const r = engine.acceptOffer(b.dataset.accept);
      if (r.ok) contactText(r.offer.contact, 'Trade clean. $' + r.price + ' sent. You got more of mine, you call me first.'); act(r); });
    page.querySelectorAll('[data-decline]').forEach(b => b.onclick = () => act(engine.declineOffer(b.dataset.decline)));
    const sendBtn = page.querySelector('#sc-send'), reqBtn = page.querySelector('#sc-req');
    if (sendBtn) sendBtn.onclick = () => { const id = page.querySelector('#sc-cur').value,
      amt = +page.querySelector('#sc-amt').value, who = page.querySelector('#sc-who').value.trim();
      const r = engine.send(id, amt, who);
      if (r.ok) notify('📤 Sent ' + amt + '× ' + byId(id).plushie + ' to ' + who, 'bank', 'Soul Collection'); act(r); };
    if (reqBtn) reqBtn.onclick = () => { const id = page.querySelector('#sc-cur').value,
      amt = +page.querySelector('#sc-amt').value, who = page.querySelector('#sc-who').value.trim();
      const r = engine.request(id, amt, who); if (r.ok) notify(r.text, 'bank', 'Soul Collection'); act(r); };
  }
  function open(){ if (window.__pceShowApp) window.__pceShowApp('soulcollection');
    const t = phone.querySelector('#pce-ph-pagetitle'); if (t) t.textContent = '🧸 Soul Collection'; render(); }
  phone.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.pps-app');
    if (b && b.dataset.app === 'soulcollection') setTimeout(open, 30); });

  // ---- drops + offers + evidence hooks ----
  function onDrop(got){
    if (!got || !got.length) return;
    notify('🧸 Soul Collection: ' + got.map(g => (g.boss ? '👑 BOSS ' : '') + '+' + g.qty + ' ' +
      byId(g.id).plushie).join(', '), 'bank', 'Soul Collection');
    for (const g of got){
      const offer = engine.maybeOffer(g.id);
      if (offer) setTimeout(() => contactText(offer.contact, offer.text, offer.boss), 2500);
    }
    const ev = engine.evidence();
    for (const e of ev){ const S = engine.state();
      if (!S.evidenceWarned[e.id] || Date.now() - S.evidenceWarned[e.id] > 300000){
        S.evidenceWarned[e.id] = Date.now();
        const f = byId(e.id);
        setTimeout(() => contactText(f.contact,
          'Word is you carrying ' + e.qty + '× ' + f.plushie + (e.boss ? ' and a BOSS one' : '') +
          '. That is war evidence, soul. Trade it back or own what it means.', e.level === 'boss'), 5000);
      } }
    if (page && page.classList.contains('pce-on')) render();
  }
  window.addEventListener('cpl:kill', e => { const d = e.detail || {};
    onDrop(engine.soldierDrop(d.factionId || (d.faction && d.faction.id), d.byPlayer !== false)); });
  // wrap director onKill (playable-game authority) without editing it
  const wrap = () => { const dir = window.__cplDirector;
    if (dir && dir.onKill && !dir.__soulCollectionWrapped){ dir.__soulCollectionWrapped = true;
      const prev = dir.onKill.bind(dir);
      dir.onKill = (f, byPlayer) => { try { prev(f, byPlayer); } catch(e){}
        if (f && f.faction) onDrop(engine.soldierDrop(f.faction.id, !!byPlayer)); };
      return true; } return false; };
  if (!wrap()){ const iv = setInterval(() => { if (wrap()) clearInterval(iv); }, 2000);
    setTimeout(() => clearInterval(iv), 60000); }
  if (window.__pinkPhone && window.__pinkPhone.registerApp)
    window.__pinkPhone.registerApp({ id:'soulcollection', name:'Soul Collection', icon:'🧸', render });
  const api = { engine, render, open, balances: engine.balances, totals: engine.totals,
    drop: (id, byPlayer) => { const g = engine.soldierDrop(id, byPlayer !== false); onDrop(g); return g; } };
  window.__soulCollection = api; window.__factionCurrency = api; render();
  return api;
}
export default installFactionCurrency;
