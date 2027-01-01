// market-walkup-jan1.js — Lane C (Jan 1 2027): REAL walk-up buying inside
// Market Row stores + real GLB gun display on the Soul & Steel counter.
// Fixes flaw #33 (market buying phone-only, counter guns primitive boxes).
//
// Truth used, nothing invented:
//  - Stores: market-row.js placed[] x[-56,-28,0,28,56] z=49, fronts face
//    -z (Pink), visual shell 14x10 so front line z=44, interior z[44,54].
//  - Buying: window.__marketRow.buy(defId, slotId) — same shelves/catalog/
//    inventory/wallet as the phone Market app (one money, one inventory).
//    Item names/prices from modules/market/catalogs.js getItem().
//  - E conflict guard: world-life stall prompt sits z=39.2 r=4.2 (to z43.4);
//    this module only acts when player z>43.8 (inside the store front),
//    so one E press can never buy twice / open two panels.
//  - GLB display: assets/guns/{beretta,mp5,tec9}.glb (773K/478K/939K),
//    lazy-loaded ONE at a time only when player is within 38m of the gun
//    counter (21,33) — never at spawn. Prices = playable-game.js GUNS
//    (Beretta 250, MP5 1000, Tec-9 700), not world-life fallback prices.
// Zoom/camera untouched. No new wallet, no new inventory.
import { getItem } from './market/catalogs.js';

const GUN_COUNTER = { x: 21, z: 33 };
const DISPLAY_GUNS = [
  { id: 'beretta', label: 'Beretta', price: 250, dx: -2.2 },
  { id: 'mp5', label: 'MP5', price: 1000, dx: 0 },
  { id: 'tec9', label: 'Tec-9', price: 700, dx: 2.2 },
];

export function installMarketWalkup(ctx) {
  if (window.__marketWalkup) return window.__marketWalkup;
  const THREE = ctx && ctx.THREE;
  const scene = ctx && ctx.scene;
  const player = (ctx && ctx.player) ||
    (window.CPL_FOUNDATION && window.CPL_FOUNDATION.player);
  if (!THREE || !scene || !player) return null;
  const notify = t => { try { if (window.__pinkNotify) window.__pinkNotify(t); } catch (e) {} };
  const root = new THREE.Group(); root.name = 'market-walkup-jan1'; scene.add(root);

  // ---------- featured counter inside each store ----------
  // 3 featured = 3 CHEAPEST stocked unique slots of that store's real
  // shelves, so a $222 start can actually buy walk-up (catalog head items
  // are $320-$1400; phone app still sells the full range).
  const counters = []; // {placed, def, featured:[slot], idx, board, boardCtx, boardTex}
  function featuredFor(def) {
    const mr = window.__marketRow; if (!mr) return [];
    const store = mr.market.store(def); if (!store) return [];
    const seen = new Set(), out = [];
    for (const sl of store.slots) {
      if (sl.stock > 0 && !seen.has(sl.itemId)) { seen.add(sl.itemId); out.push(sl); }
    }
    return out.sort((a, b) => a.price - b.price).slice(0, 3);
  }
  function drawBoard(c) {
    const x = c.boardCtx, sl = c.featured[c.idx];
    x.fillStyle = '#12061f'; x.fillRect(0, 0, 1024, 256);
    x.strokeStyle = '#ffd23f'; x.lineWidth = 10; x.strokeRect(8, 8, 1008, 240);
    x.textAlign = 'center'; x.fillStyle = '#ff9ad5';
    x.font = '900 54px system-ui'; x.fillText(c.placed.name.toUpperCase(), 512, 72);
    if (sl) {
      const it = getItem(sl.itemId);
      x.fillStyle = '#fff'; x.font = '900 64px system-ui';
      x.fillText((it ? it.name : sl.itemId) + '  $' + sl.price, 512, 152);
      x.fillStyle = '#ffd23f'; x.font = '800 44px system-ui';
      x.fillText('walk up · E to buy · stock ' + sl.stock + ' · Tab = next', 512, 218);
    } else {
      x.fillStyle = '#fff'; x.font = '900 56px system-ui';
      x.fillText('SOLD OUT — restock coming', 512, 160);
    }
    c.boardTex.needsUpdate = true;
  }
  function buildCounters() {
    const mr = window.__marketRow;
    if (!mr || counters.length) return counters.length > 0;
    const counterMat = new THREE.MeshStandardMaterial({ color: 0x2a123f, roughness: .6 });
    const topMat = new THREE.MeshStandardMaterial({
      color: 0xff2e9a, roughness: .35, emissive: 0xff2e9a, emissiveIntensity: .3 });
    for (const p of mr.placed) {
      const g = new THREE.Group(); g.position.set(p.x, 0, 46.2); root.add(g);
      const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.05, 1.1), counterMat);
      body.position.y = .53; body.castShadow = true; g.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(5.9, .12, 1.35), topMat);
      top.position.y = 1.12; g.add(top);
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
      const tex = new THREE.CanvasTexture(cv);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3),
        new THREE.MeshBasicMaterial({ map: tex }));
      board.position.set(0, 2.35, -.2); board.rotation.y = Math.PI; // face -z arrivals
      g.add(board);
      const c = { placed: p, def: p.def, featured: featuredFor(p.def), idx: 0,
        promptX: p.x, promptZ: 44.9, boardCtx: cv.getContext('2d'), boardTex: tex };
      counters.push(c); drawBoard(c);
    }
    return true;
  }

  // ---------- prompt pill (only inside a store, near its counter) ----------
  const pill = document.createElement('div');
  pill.style.cssText = 'position:fixed;left:50%;bottom:182px;transform:translateX(-50%);' +
    'z-index:10028;display:none;background:rgba(10,4,24,.95);border:3px solid #ffd23f;' +
    'border-radius:999px;padding:10px 14px;color:#fff;font:900 16px system-ui;' +
    'align-items:center;gap:10px;max-width:94vw';
  pill.innerHTML = '<span id="mw-label"></span>' +
    '<button id="mw-buy" style="min-height:48px;padding:8px 18px;border-radius:999px;' +
    'border:2px solid #39ff6a;background:#0d2a16;color:#fff;font:900 16px system-ui;cursor:pointer">BUY (E)</button>' +
    '<button id="mw-next" style="min-height:48px;padding:8px 14px;border-radius:999px;' +
    'border:2px solid #ff77cc;background:#2a0f22;color:#fff;font:900 15px system-ui;cursor:pointer">next ▸</button>';
  document.body.appendChild(pill);
  const label = pill.querySelector('#mw-label');

  let near = null; // counter
  function refreshFeatured(c) {
    c.featured = featuredFor(c.def);
    if (c.idx >= c.featured.length) c.idx = 0;
    drawBoard(c);
  }
  function currentSlot(c) { return c && c.featured[c.idx] ? c.featured[c.idx] : null; }
  function buy() {
    const c = near, sl = currentSlot(c);
    if (!c || !sl) return false;
    const r = window.__marketRow.buy(c.def, sl.id);
    const it = getItem(sl.itemId);
    if (r && r.ok) {
      notify('🛒 Bought ' + (it ? it.name : sl.itemId) + ' at ' + c.placed.name +
        ' — $' + r.totalPaid + ' · delivered to inventory · cash $' +
        window.__marketRow.buyer.cash);
      try { dispatchEvent(new CustomEvent('cpl:walkup-buy',
        { detail: { store: c.def, itemId: sl.itemId, paid: r.totalPaid } })); } catch (e) {}
    } else {
      notify('💵 No buy (not charged): ' + ((r && r.reason) || 'unknown') +
        (r && r.need ? ' — need $' + r.need + ', have $' + r.have : ''));
    }
    refreshFeatured(c); tickPrompt();
    return !!(r && r.ok);
  }
  function cycle() {
    if (!near || !near.featured.length) return;
    near.idx = (near.idx + 1) % near.featured.length;
    drawBoard(near); tickPrompt();
  }
  pill.querySelector('#mw-buy').onclick = buy;
  pill.querySelector('#mw-next').onclick = cycle;

  function tickPrompt() {
    const p = player.position;
    near = null;
    if (p.z > 43.8) { // inside store front: no world-life stall E overlap
      let bd = 3.4;
      for (const c of counters) {
        const d = Math.hypot(p.x - c.promptX, p.z - c.promptZ);
        if (d < bd) { bd = d; near = c; }
      }
    }
    const sl = currentSlot(near);
    if (near && sl) {
      const it = getItem(sl.itemId);
      label.textContent = '🛒 ' + near.placed.name + ': ' +
        (it ? it.name : sl.itemId) + ' $' + sl.price + ' (stock ' + sl.stock + ')';
      pill.style.display = 'flex';
    } else pill.style.display = 'none';
  }
  addEventListener('keydown', e => {
    if (e.repeat) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyE' && near) buy();
    else if (e.code === 'Tab' && near) { e.preventDefault(); cycle(); }
  });

  // ---------- real GLB display guns on Soul & Steel counter ----------
  // Lazy + sequential + proximity-gated: spawn load pays nothing.
  let glbStarted = false;
  const glbState = { loaded: [], failed: [] };
  function priceTag(text) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const x = cv.getContext('2d');
    x.fillStyle = 'rgba(8,4,18,.92)'; x.fillRect(0, 0, 512, 128);
    x.strokeStyle = '#ffd23f'; x.lineWidth = 6; x.strokeRect(4, 4, 504, 120);
    x.fillStyle = '#fff'; x.font = '900 52px system-ui'; x.textAlign = 'center';
    x.fillText(text, 256, 82);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(cv), depthTest: false }));
    sp.scale.set(1.5, .375, 1); return sp;
  }
  async function loadDisplayGuns() {
    if (glbStarted) return; glbStarted = true;
    let GLTFLoader;
    try {
      GLTFLoader = (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader;
    } catch (e) { glbState.failed.push('loader:' + e.message); return; }
    const loader = new GLTFLoader();
    const base = new URL('../assets/guns/', import.meta.url).href;
    for (const spec of DISPLAY_GUNS) { // one at a time, never parallel slam
      try {
        const gltf = await loader.loadAsync(base + spec.id + '.glb');
        const obj = gltf.scene;
        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3(); box.getSize(size);
        const longest = Math.max(size.x, size.y, size.z) || 1;
        const s = .62 / longest; // display length 0.62m on the counter
        obj.scale.setScalar(s);
        const wrap = new THREE.Group();
        const center = new THREE.Vector3(); box.getCenter(center);
        obj.position.copy(center.multiplyScalar(-s));
        wrap.add(obj);
        if (size.z > size.x) wrap.rotation.y = Math.PI / 2; // long axis -> x
        wrap.rotation.y += .35;
        wrap.position.set(GUN_COUNTER.x + spec.dx, 1.62, GUN_COUNTER.z + .9);
        obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
        root.add(wrap);
        const tag = priceTag(spec.label + ' $' + spec.price);
        tag.position.set(GUN_COUNTER.x + spec.dx, 2.15, GUN_COUNTER.z + .9);
        root.add(tag);
        glbState.loaded.push(spec.id);
      } catch (e) { glbState.failed.push(spec.id + ':' + e.message); }
      await new Promise(r => setTimeout(r, 350)); // stagger, load-fix law
    }
  }

  // ---------- slow tick: build counters when market-row lands, prompt, GLB gate ----------
  const iv = setInterval(() => {
    try {
      if (!counters.length) buildCounters();
      tickPrompt();
      const p = player.position;
      if (!glbStarted &&
          Math.hypot(p.x - GUN_COUNTER.x, p.z - GUN_COUNTER.z) < 38) loadDisplayGuns();
    } catch (e) { if (window.__cplLogError) window.__cplLogError('market-walkup', e); }
  }, 250);

  const api = {
    buy, cycle,
    get near() { return near ? near.def : null; },
    audit: () => ({
      counters: counters.map(c => ({ store: c.def, x: c.placed.x,
        featured: c.featured.map(s => s.itemId + '@$' + s.price + 'x' + s.stock) })),
      near: near ? near.def : null,
      glb: { started: glbStarted, loaded: glbState.loaded.slice(),
        failed: glbState.failed.slice() },
    }),
    _stop: () => clearInterval(iv),
  };
  window.__marketWalkup = api;
  return api;
}
