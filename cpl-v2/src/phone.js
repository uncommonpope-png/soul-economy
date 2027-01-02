// Pink Cloud V2 — Working Lock/Unlock Cell Phone (Messages, Market Synced 1:1, Jobs, Save Export)
// Act IX (Phases 83-90) — clean zero-legacy module.

export function createPhone({ WEAPONS, ASSETS, state, addReceipt, saveState, equip, buyGun, toast, onUpdateHud, onClearHeat, onOutfit, onSpawnPlushie }) {
  const style = document.createElement('style');
  style.textContent = `
    #v2-phone{position:fixed;right:20px;bottom:76px;width:276px;height:470px;border-radius:26px;background:linear-gradient(180deg,#120c22,#0b0716);border:2px solid rgba(255,255,255,.22);box-shadow:0 18px 50px rgba(0,0,0,.72);color:#fff;font-family:system-ui,sans-serif;display:none;flex-direction:column;overflow:hidden;z-index:12}
    #v2-phone.open{display:flex}
    .ph-top{display:flex;justify-content:space-between;align-items:center;padding:10px 16px;font:700 11px system-ui;opacity:.85;border-bottom:1px solid rgba(255,255,255,.08)}
    .ph-body{flex:1;overflow-y:auto;padding:12px}
    .ph-lock{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;text-align:center;gap:12px}
    .ph-clock{font:800 44px system-ui;letter-spacing:-1px}
    .ph-notif{width:100%;background:rgba(255,46,154,.18);border:1px solid rgba(255,46,154,.45);border-radius:12px;padding:10px;text-align:left;font-size:12px;cursor:pointer}
    .ph-btn{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);color:#fff;padding:8px 14px;border-radius:10px;font:700 12px system-ui;cursor:pointer}
    .ph-btn.pink{background:#ff2e9a;border-color:#ff6ab6}
    .ph-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .ph-card{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px;font-size:12px;margin-bottom:8px}
    .ph-card button{margin-top:6px;width:100%}
    .ph-nav{display:flex;justify-content:space-around;padding:8px;border-top:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.35)}
    .ph-nav button{background:none;border:none;color:#cfc9e6;font:700 11px system-ui;cursor:pointer;padding:4px 8px}
    .ph-nav button.act{color:#ff5fa2}
  `;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'v2-phone';
  document.body.appendChild(el);

  let open = false;
  let locked = true;
  let tab = 'home';
  const messages = [
    { from: 'Betty', text: 'Hero street V2 is live. All 19 guns verified.' },
    { from: 'Soul & Steel', text: 'Walk-up ammo & weapon drops synced to your wallet.' },
    { from: 'War Row', text: 'Neon ring open north end (z=-44). Q lock · J slash.' },
  ];
  const jobs = [
    { id: 'bounty', name: 'Street Takedown', reward: 75, mat: 15, desc: 'Drop a rival on the strip & clear your block.' },
    { id: 'haul',   name: 'Market Supply Run', reward: 60, mat: 25, desc: 'Fund a Market Stall via RTS (Tab + B).' },
    { id: 'cool',   name: 'Pay Off Heat', reward: 0, cost: 50, desc: 'Clear all Wanted stars immediately.' },
  ];

  function clockStr() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function render() {
    if (!open) return;
    const head = `<div class="ph-top"><span>SOUL PHONE</span><span>$${state.cash} · ${clockStr()}</span></div>`;
    let body = '';
    if (locked) {
      body = `<div class="ph-body"><div class="ph-lock">
        <div class="ph-clock">${clockStr()}</div>
        <div class="ph-notif" data-act="open-msg"><b>Betty</b><br>${messages[0].text}</div>
        <button class="ph-btn pink" data-act="unlock">UNLOCK PHONE</button>
      </div></div>`;
    } else if (tab === 'home') {
      body = `<div class="ph-body"><div class="ph-grid">
        <button class="ph-btn" data-tab="msg">Messages (${messages.length})</button>
        <button class="ph-btn" data-tab="shop">Market / Guns</button>
        <button class="ph-btn" data-tab="jobs">Jobs / Heat</button>
        <button class="ph-btn" data-act="save">Save Now</button>
        <button class="ph-btn" data-act="outfit">Swap Suit</button>
        <button class="ph-btn" data-act="export">Export Save</button>
        <button class="ph-btn" data-act="lock">Lock</button>
      </div>
      <div class="ph-card" style="margin-top:12px"><b>Wallet Ledger</b><br>Balance: $${state.cash} · MAT: ${state.mat || 0}<br>Recent: ${state.receipts.slice(-3).map(r => `${r.delta >= 0 ? '+' : ''}${r.delta} (${r.reason})`).join('<br>') || 'none'}</div></div>`;
    } else if (tab === 'msg') {
      body = `<div class="ph-body">${messages.map(m => `<div class="ph-card"><b>${m.from}</b><br>${m.text}</div>`).join('')}</div>`;
    } else if (tab === 'shop') {
      const products = [
        { img: 'pink/group.jpg',     name: 'Pink Cloud Collector Box', price: 95 },
        { img: 'pink/cartoon.jpg',   name: 'Betty Plush — Hero Drop',  price: 55 },
        { img: 'pink/woman.jpg',     name: 'Pink Cloud Couture Tee',   price: 65 },
        { img: 'pink/msgcp.jpg',     name: 'Soul Economy Zine',        price: 35 },
        { img: 'pink/poe.jpg',       name: '222 Archive Edition',      price: 85 },
        { img: 'avatar/avatar-02.webp', name: 'Clan Plush #02',        price: 45 },
      ];
      body = `<div class="ph-body">
        <div class="ph-card"><b>Guns</b><br>Soul &amp; Steel prices. The Glock is already yours. Every other gun is bought once, then equipped.</div>
        ${WEAPONS.slice(0, 19).map((w, i) => { const owned = (state.owned || []).includes(w.id); return `<div class="ph-card"><b>${w.name}</b> · ${w.cat.toUpperCase()}<br>$${w.price} · ${w.dmg} dmg · ${w.mag} mag<button class="ph-btn" data-equip="${i}">${owned ? 'Equip' : `Buy $${w.price}`}</button></div>`; }).join('')}
        <div class="ph-card"><b>Supplies</b></div>
        <div class="ph-card"><b>Ammo Crate (+30 mag reserve)</b><br>$40<button class="ph-btn pink" data-buy-ammo="1">Buy Ammo</button></div>
        <div class="ph-card"><b>Medkit (Full HP)</b><br>$35<button class="ph-btn pink" data-buy-med="1">Heal Now</button></div>
        ${products.map(p => `<div class="ph-card" style="display:flex;gap:8px;align-items:center"><img src="${ASSETS}${p.img}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,46,154,.45)"><div style="flex:1"><b>${p.name}</b><br>$${p.price}<button class="ph-btn pink" data-buy-prod="${p.price}" data-prod-name="${p.name}" style="margin-top:4px;padding:4px 8px">Order Drop</button></div></div>`).join('')}
      </div>`;
    } else if (tab === 'jobs') {
      body = `<div class="ph-body">${jobs.map(j => {
        if (j.cost) return `<div class="ph-card"><b>${j.name}</b><br>${j.desc}<br><button class="ph-btn pink" data-job="${j.id}">Pay $${j.cost}</button></div>`;
        const st = (state.jobs || {})[j.id] || 0;
        const label = st === 2 ? 'Paid' : st === 1 ? 'Accepted — finish it in the street' : 'Accept job';
        return `<div class="ph-card"><b>${j.name}</b><br>${j.desc}<br>Pays $${j.reward} from the board purse ($${state.boardPurse ?? 0} left) after the work is done.<br><button class="ph-btn pink" data-job="${j.id}" ${st ? 'disabled' : ''}>${label}</button></div>`;
      }).join('')}</div>`;
    }
    const nav = locked ? '' : `<div class="ph-nav">
      <button class="${tab === 'home' ? 'act' : ''}" data-tab="home">HOME</button>
      <button class="${tab === 'msg' ? 'act' : ''}" data-tab="msg">MSG</button>
      <button class="${tab === 'shop' ? 'act' : ''}" data-tab="shop">SHOP</button>
      <button class="${tab === 'jobs' ? 'act' : ''}" data-tab="jobs">JOBS</button>
    </div>`;
    el.innerHTML = head + body + nav;
  }

  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act],[data-tab],[data-equip],[data-buy-ammo],[data-buy-med],[data-buy-prod],[data-job]');
    if (!t) return;
    if (t.dataset.act === 'unlock') { locked = false; tab = 'home'; }
    else if (t.dataset.act === 'lock') { locked = true; }
    else if (t.dataset.act === 'open-msg') { locked = false; tab = 'msg'; }
    else if (t.dataset.act === 'save') { saveState(state); toast('Saved to cpl_v2_save_v1'); }
    else if (t.dataset.act === 'outfit') { if (onOutfit) onOutfit(); }
    else if (t.dataset.act === 'export') {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cpl-v2-save.json'; a.click();
      toast('Save exported');
    } else if (t.dataset.tab) { tab = t.dataset.tab; }
    else if (t.dataset.equip !== undefined) {
      const i = +t.dataset.equip;
      const w = WEAPONS[i];
      if ((state.owned || []).includes(w.id)) { equip(i); toast(`Equipped ${w.name}`); }
      else if (buyGun) buyGun(i);
    }
    else if (t.dataset.buyAmmo) {
      if (state.cash < 40) toast('Need $40');
      else { addReceipt(state, -40, 'ammo'); for (const w of WEAPONS) state.ammo[w.id].res += 30; saveState(state); onUpdateHud(); toast('Ammo restocked!'); }
    } else if (t.dataset.buyMed) {
      if (state.cash < 35) toast('Need $35');
      else { addReceipt(state, -35, 'medkit'); state.hp = state.maxHp; saveState(state); onUpdateHud(); toast('HP restored'); }
    } else if (t.dataset.buyProd) {
      const price = +t.dataset.buyProd;
      if (state.cash < price) toast(`Need $${price}`);
      else {
        addReceipt(state, -price, `drop:${t.dataset.prodName}`);
        if (onSpawnPlushie) onSpawnPlushie();
        onUpdateHud(); toast(`Ordered ${t.dataset.prodName}!`);
      }
    } else if (t.dataset.job) {
      const j = jobs.find(x => x.id === t.dataset.job);
      if (j.id === 'cool') {
        if (state.cash < j.cost) toast(`Need $${j.cost}`);
        else { addReceipt(state, -j.cost, 'clear-heat'); onClearHeat(); toast('Heat cleared'); }
      } else {
        state.jobs = state.jobs || { bounty: 0, haul: 0 };
        if ((state.jobs[j.id] || 0) !== 0) { toast('That job is already on the board'); }
        else {
          state.jobs[j.id] = 1;
          saveState(state);
          toast(j.id === 'bounty' ? 'Job accepted: drop a rival, then the board pays.' : 'Job accepted: place a Market Stall, then the board pays.');
        }
      }
    }
    render();
  });

  return {
    get isOpen() { return open; },
    pushMessage(from, text) {
      messages.unshift({ from, text });
      if (messages.length > 18) messages.pop();
      if (open) render();
    },
    toggle() {
      open = !open;
      el.classList.toggle('open', open);
      if (open) { if (document.pointerLockElement) document.exitPointerLock?.(); render(); }
      return open;
    },
  };
}
