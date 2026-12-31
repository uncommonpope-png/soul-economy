// modules/movement-god-dec31.js — Helper 4, Pope fix Dec 31, 2026.
// Pope: "can't walk whole map, no real god mode fly everywhere."
// Phone-accessible god controls + movement helpers. Does NOT fight index:
//  - Walk clamp in index is already ±4500 (coordinator, Dec 31); fly here
//    uses the same ±4500 xz bounds and caps y at 2000 (skybox).
//  - Fly moves player.position directly in own rAF loop and sets
//    window.__godFly=true, index's own flag that zeroes gravity in the
//    walk tick — WASD/joystick/camera-lerp in index keep working, no
//    second camera driver. Collider push-out in index only applies
//    y<5.9, so flying over blocks stays free.
//  - If god-mode.js (window.__godMode) is enabled separately, this loop
//    stands down completely (its tick gate owns movement + camera).
//    Turning god ON here disables __godMode so there is ONE fly
//    authority (this one, y cap 2000 vs god-mode.js 1500); turning OFF
//    here also switches __godMode and the index godHud toggle off.
//  - Shift-run already exists in index (walk 8 / run 16); phone run
//    boost uses index's own window.__popeSpeed multiplier hook.
// Keys (desktop, ignored while typing in inputs):
//  G = god fly on/off (capture-phase, owns G over godHud/god-mode.js)
//  P = in-game phone open/close   Esc = hide god pad + close phone
//  E/Q = fly up/down while god on. No wheel/scroll handling (zoom safe).
// API: installMovementGod({THREE,scene,camera,renderer?,player})
//  -> { setGod, toggleGod, teleport, placeBlock, removeLastBlock,
//       unstick, walkTest, get on(), dispose }
//  window.__movementGod = api; window.__walkTest = walkTest.

const BOUNDS = 4500;          // xz, matches index walk clamp; void cities ±4200
const MAX_Y = 2000;           // skybox cap
const GROUND_Y = 0.9;         // player rest height in index walk code
const SPAWN = { x: 0, z: 6 }; // index player.position.set(0,.9,6)
const PAD_POS_KEY = 'god-pad-pos-dec31';
const BLOCKS_KEY = 'god-blocks-dec31';
const SPEED_KEY = 'god-fly-speed-dec31';
const BLOCK_COLORS = [0xff77cc, 0x00ffcc, 0xffd700, 0x88aaff]; // index godHud palette

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};

export function installMovementGod(opts = {}) {
  const { THREE, scene, camera, player } = opts;
  if (!THREE || !scene || !camera || !player || !player.position) {
    console.warn('[movement-god] missing THREE/scene/camera/player — not installed');
    return null;
  }
  if (typeof window !== 'undefined' && window.__movementGod) return window.__movementGod;

  let on = false;            // my god fly
  let padHidden = false;     // Esc hid the pad (god can stay on)
  let padCollapsed = false;
  let disposed = false;
  let speed = clamp(+store.get(SPEED_KEY, 60) || 60, 4, 400);
  const held = new Set();    // n,ne,e,se,s,sw,w,nw,up,down
  const blocks = [];         // {mesh, collider}
  let statusMsg = 'God fly ready. G or phone 👑 God app.';

  const colliders = () => (typeof window !== 'undefined' && Array.isArray(window.__colliders))
    ? window.__colliders : [];

  // ---------- god on/off (single authority, syncs the other two) ----------
  function setGod(b, why) {
    on = !!b;
    if (typeof window !== 'undefined') window.__godFly = on;
    if (on) {
      padHidden = false;
      // Take over from god-mode.js so its camera driver + y1500 cap
      // don't fight this pad; index walk tick resumes (gravity off).
      try { if (window.__godMode && window.__godMode.enabled) window.__godMode.setEnabled(false); } catch (e) { /* noop */ }
      statusMsg = '👑 GOD FLY ON — pad moves you, E/Q up/down, Esc hides pad.';
    } else {
      held.clear();
      try { if (window.__godMode && window.__godMode.enabled) window.__godMode.setEnabled(false); } catch (e) { /* noop */ }
      try {
        const t = document.querySelector('#gToggle');
        if (t && t.textContent.trim() === 'ON') t.click(); // sync index godHud off
      } catch (e) { /* noop */ }
      statusMsg = why || 'God fly OFF — walking.';
    }
    syncUI();
    return on;
  }
  const toggleGod = () => setGod(!on);
  function returnToWalk() {
    setGod(false, '🚶 Back to walk on the ground.');
    player.position.y = GROUND_Y;
    unstick(true);
    syncUI();
  }

  // ---------- fly movement: direct position, camera-relative pad ----------
  function camBasis() {
    const d = new THREE.Vector3();
    try { camera.getWorldDirection(d); } catch (e) { d.set(0, 0, -1); }
    d.y = 0;
    if (d.lengthSq() < 1e-6) { // looking straight down/up: use player facing
      const ry = (player.rotation && player.rotation.y) || 0;
      d.set(Math.sin(ry), 0, Math.cos(ry));
    }
    d.normalize();
    return { fwd: d, right: new THREE.Vector3(-d.z, 0, d.x) };
  }
  function step(dt) {
    if (!on || disposed || !held.size) return;
    if (typeof window !== 'undefined' && window.__godMode && window.__godMode.enabled) return; // stand down
    let f = 0, r = 0;
    if (held.has('n') || held.has('ne') || held.has('nw')) f += 1;
    if (held.has('s') || held.has('se') || held.has('sw')) f -= 1;
    if (held.has('e') || held.has('ne') || held.has('se')) r += 1;
    if (held.has('w') || held.has('nw') || held.has('sw')) r -= 1;
    const vy = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0);
    const len = Math.hypot(f, r);
    if (len > 0) { f /= len; r /= len; } // diagonals normalized, same speed
    const { fwd, right } = camBasis();
    const p = player.position;
    p.x = clamp(p.x + (fwd.x * f + right.x * r) * speed * dt, -BOUNDS, BOUNDS);
    p.z = clamp(p.z + (fwd.z * f + right.z * r) * speed * dt, -BOUNDS, BOUNDS);
    p.y = clamp(p.y + vy * speed * 0.8 * dt, GROUND_Y, MAX_Y);
    if (len > 0 && player.rotation) {
      player.rotation.y = Math.atan2(fwd.x * f + right.x * r, fwd.z * f + right.z * r);
    }
  }
  let lastT = 0, lastReadout = 0;
  function loop(t) {
    if (disposed) return;
    requestAnimationFrame(loop);
    const dt = clamp(lastT ? (t - lastT) / 1000 : 0.016, 0, 0.05);
    lastT = t;
    try { step(dt); } catch (e) { /* never kill the frame loop */ }
    if (t - lastReadout > 250) { lastReadout = t; updateReadout(); }
  }
  if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(loop);

  // ---------- teleport ----------
  function teleport(x, y, z, label) {
    setGod(true); // gravity off first so he doesn't fall out of the sky
    player.position.set(
      clamp(+x || 0, -BOUNDS, BOUNDS),
      clamp(+y || 2, GROUND_Y, MAX_Y),
      clamp(+z || 0, -BOUNDS, BOUNDS));
    statusMsg = '🪽 ' + (label || 'Teleported') + ' (' +
      Math.round(player.position.x) + ',' + Math.round(player.position.y) + ',' +
      Math.round(player.position.z) + ') — god fly ON, pad ready.';
    closePhone(); // pad usable immediately; P / 📱 reopens phone
    syncUI();
    return { x: player.position.x, y: player.position.y, z: player.position.z };
  }
  function teleportList() {
    const list = [
      { name: '🏠 Pink Cloud', x: 0, y: 2, z: 6 },
      { name: '🛍️ Market Row', x: 0, y: 2, z: 38 },       // stores z=49, front faces Pink
      { name: '🔺 CPL Library', x: 42, y: 18, z: 28 },    // index goLib spot
      { name: '⌂ Middle (high)', x: 0, y: 60, z: 70 },
    ];
    const cities = (typeof window !== 'undefined' && Array.isArray(window.__voidCities))
      ? window.__voidCities : [];
    for (const c of cities) { // [name,x,y,z,color]; index flyTo pattern y+24,z+70
      if (Array.isArray(c) && typeof c[1] === 'number') {
        list.push({ name: '🌆 ' + c[0], x: c[1], y: (c[2] || 0) + 24, z: (c[3] || 0) + 70 });
      }
    }
    return list;
  }

  // ---------- place / remove block (own storage, real collider) ----------
  function persistBlocks() {
    store.set(BLOCKS_KEY, blocks.map(b => ({
      x: +b.mesh.position.x.toFixed(1),
      y: +b.mesh.position.y.toFixed(1),
      z: +b.mesh.position.z.toFixed(1),
    })));
  }
  function makeBlock(x, y, z) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(6, 5, 6),
      new THREE.MeshStandardMaterial({
        color: BLOCK_COLORS[blocks.length % BLOCK_COLORS.length], emissive: 0x221133,
      }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = 'god-block-dec31';
    mesh.position.set(x, y, z);
    scene.add(mesh);
    const collider = { x, z, w: 6, d: 6, kind: 'god-block-dec31' };
    colliders().push(collider);
    const rec = { mesh, collider };
    blocks.push(rec);
    return rec;
  }
  function placeBlock() {
    const { fwd } = camBasis();
    const x = clamp(player.position.x + fwd.x * 9, -BOUNDS, BOUNDS);
    const z = clamp(player.position.z + fwd.z * 9, -BOUNDS, BOUNDS);
    const baseY = Math.max(0, player.position.y - GROUND_Y); // floats where you fly
    makeBlock(x, baseY + 2.5, z);
    persistBlocks();
    statusMsg = '🏠 Block placed (' + Math.round(x) + ',' + Math.round(baseY) + ',' +
      Math.round(z) + ') · ' + blocks.length + ' placed. It has a real collider.';
    syncUI();
    return blocks.length;
  }
  function removeLastBlock() {
    const rec = blocks.pop();
    if (!rec) { statusMsg = 'No god blocks to remove.'; syncUI(); return 0; }
    try { scene.remove(rec.mesh); rec.mesh.geometry.dispose(); rec.mesh.material.dispose(); } catch (e) { /* noop */ }
    const cs = colliders(), i = cs.indexOf(rec.collider);
    if (i >= 0) cs.splice(i, 1);
    persistBlocks();
    statusMsg = '✕ Removed last block · ' + blocks.length + ' left.';
    syncUI();
    return blocks.length;
  }
  try { // restore last session's blocks
    for (const b of store.get(BLOCKS_KEY, [])) {
      if (b && typeof b.x === 'number' && typeof b.z === 'number') {
        makeBlock(b.x, typeof b.y === 'number' ? b.y : 2.5, b.z);
      }
    }
  } catch (e) { /* corrupted storage never blocks god mode */ }

  // ---------- unstick ----------
  function insideCollider(x, z, shrink) {
    for (const b of colliders()) {
      const hw = (b.w || 4) / 2 + 0.7 - (shrink || 0);
      const hd = (b.d || 4) / 2 + 0.7 - (shrink || 0);
      if (Math.abs(x - b.x) < hw && Math.abs(z - b.z) < hd) return b;
    }
    return null;
  }
  function unstick(quiet) {
    const p = player.position;
    if (p.y >= 5.9 || !insideCollider(p.x, p.z, 0)) {
      if (!quiet) { statusMsg = '✅ Not stuck — you are clear.'; syncUI(); }
      return false;
    }
    for (let n = 0; n < 8; n++) { // index push-out math, iterated for sandwiches
      const b = insideCollider(p.x, p.z, 0);
      if (!b) break;
      const hw = (b.w || 4) / 2 + 0.7, hd = (b.d || 4) / 2 + 0.7;
      const dx = p.x - b.x, dz = p.z - b.z;
      const px = hw - Math.abs(dx), pz = hd - Math.abs(dz);
      if (px < pz) p.x += dx >= 0 ? px + 0.05 : -px - 0.05;
      else p.z += dz >= 0 ? pz + 0.05 : -pz - 0.05;
    }
    if (insideCollider(p.x, p.z, 0)) { // still trapped: lift + god fly out
      p.y = 7;
      setGod(true);
      statusMsg = '🆘 Was trapped inside a block — lifted you out, god fly ON.';
    } else if (!quiet) {
      statusMsg = '🆘 Pushed you out of the block — clear now.';
    }
    syncUI();
    return true;
  }
  // Auto-unstick only when DEEP inside (index push-out already failed,
  // e.g. sandwiched) so this never fights index's per-frame push-out.
  const unstickTimer = setInterval(() => {
    try {
      if (!disposed && !on && player.position.y < 5.9 &&
          insideCollider(player.position.x, player.position.z, 0.45)) unstick(false);
    } catch (e) { /* noop */ }
  }, 1000);

  // ---------- walk test: can Pope actually walk there? ----------
  function walkTest() {
    const cs = colliders();
    const dests = [
      { name: 'Pink Cloud street', x: 0, z: -24 },
      { name: 'Market Row', x: 0, z: 38 },
      { name: 'CPL Library (ground)', x: 42, z: -9 },
    ];
    const cities = (typeof window !== 'undefined' && Array.isArray(window.__voidCities))
      ? window.__voidCities : [];
    for (const c of cities) {
      if (Array.isArray(c) && typeof c[1] === 'number') dests.push({ name: c[0], x: c[1], z: c[3] });
    }
    // BFS flood-fill from spawn on a 10u grid over ±4500: true walk
    // reachability around colliders (expanded by player radius 0.7,
    // same footprint index push-out uses).
    const STEP = 10, N = Math.floor((BOUNDS * 2) / STEP) + 1; // 901
    const blocked = new Uint8Array(N * N);
    const cell = v => clamp(Math.round((v + BOUNDS) / STEP), 0, N - 1);
    for (const b of cs) {
      const hw = (b.w || 4) / 2 + 0.7, hd = (b.d || 4) / 2 + 0.7;
      const x0 = cell(b.x - hw), x1 = cell(b.x + hw);
      const z0 = cell(b.z - hd), z1 = cell(b.z + hd);
      for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) blocked[gz * N + gx] = 1;
    }
    const seen = new Uint8Array(N * N);
    const queue = new Int32Array(N * N);
    let qh = 0, qt = 0;
    const start = cell(SPAWN.z) * N + cell(SPAWN.x);
    blocked[start] = 0; seen[start] = 1; queue[qt++] = start;
    while (qh < qt) {
      const cur = queue[qh++], cx = cur % N, cz = (cur / N) | 0;
      const nb = [cx > 0 ? cur - 1 : -1, cx < N - 1 ? cur + 1 : -1,
                  cz > 0 ? cur - N : -1, cz < N - 1 ? cur + N : -1];
      for (const n of nb) if (n >= 0 && !seen[n] && !blocked[n]) { seen[n] = 1; queue[qt++] = n; }
    }
    const reachableAt = (x, z) => {
      const gx = cell(x), gz = cell(z);
      for (let r = 0; r <= 2; r++) // dest cell itself may sit in a collider
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          const nx = gx + dx, nz = gz + dz;
          if (nx >= 0 && nz >= 0 && nx < N && nz < N && seen[nz * N + nx]) return true;
        }
      return false;
    };
    const straightBlocker = (x, z) => {
      const dist = Math.hypot(x - SPAWN.x, z - SPAWN.z);
      const steps = Math.max(1, Math.ceil(dist / 4));
      for (let i = 1; i < steps; i++) {
        const px = SPAWN.x + (x - SPAWN.x) * i / steps;
        const pz = SPAWN.z + (z - SPAWN.z) * i / steps;
        if (Math.hypot(px - SPAWN.x, pz - SPAWN.z) < 3) continue;
        if (Math.hypot(px - x, pz - z) < 8) continue; // arriving at the place itself
        const b = insideCollider(px, pz, 0);
        if (b) return { kind: b.kind || 'collider', x: Math.round(px), z: Math.round(pz) };
      }
      return null;
    };
    const results = dests.map(d => {
      const inBounds = Math.abs(d.x) <= BOUNDS && Math.abs(d.z) <= BOUNDS;
      const blocker = inBounds ? straightBlocker(d.x, d.z) : null;
      const reachable = inBounds && reachableAt(d.x, d.z);
      return {
        name: d.name, x: d.x, z: d.z,
        dist: Math.round(Math.hypot(d.x - SPAWN.x, d.z - SPAWN.z)),
        inBounds,
        straightLine: blocker ? 'blocked by ' + blocker.kind + ' @(' + blocker.x + ',' + blocker.z + ')' : 'clear',
        reachable,
        verdict: !inBounds ? 'OUT OF BOUNDS' : reachable
          ? (blocker ? 'REACHABLE (walk around ' + blocker.kind + ')' : 'REACHABLE straight')
          : 'BLOCKED — no walk path',
      };
    });
    const ok = results.filter(r => r.reachable).length;
    const report = {
      from: { ...SPAWN }, bounds: BOUNDS, gridStep: STEP, colliders: cs.length,
      summary: ok + '/' + results.length + ' destinations walk-reachable from spawn',
      results,
    };
    try {
      console.log('[walkTest] ' + report.summary + ' · bounds ±' + BOUNDS + ' · ' + cs.length + ' colliders');
      if (console.table) console.table(results);
    } catch (e) { /* noop */ }
    return report;
  }
  if (typeof window !== 'undefined') window.__walkTest = walkTest;

  // ---------- phone helpers ----------
  function phoneEl() { return document.getElementById('pce-phone'); }
  function closePhone() {
    try {
      const ph = phoneEl(), btn = document.getElementById('pce-phone-btn');
      if (ph && btn && ph.classList.contains('pce-open')) btn.click();
    } catch (e) { /* noop */ }
  }
  function togglePhone() {
    try {
      const btn = document.getElementById('pce-phone-btn');
      if (btn) { btn.click(); return true; }
    } catch (e) { /* noop */ }
    return false;
  }

  // ---------- floating pad (god mode only, small, draggable, collapsible) ----------
  let pad = null, padBody = null, readoutEl = null;
  function buildPad() {
    if (pad || !document.body) return;
    pad = document.createElement('div');
    pad.id = 'god-pad-dec31';
    pad.style.cssText = 'position:fixed;z-index:10001;width:168px;display:none;' +
      'background:rgba(20,4,32,.92);border:2px solid #ffd700;border-radius:16px;' +
      'color:#fff;font:800 13px system-ui;padding:6px;touch-action:none;user-select:none;-webkit-user-select:none';
    const saved = store.get(PAD_POS_KEY, null);
    if (saved && typeof saved.left === 'number' && typeof saved.top === 'number' &&
        saved.left >= 0 && saved.top >= 0 &&
        saved.left < window.innerWidth - 60 && saved.top < window.innerHeight - 60) {
      pad.style.left = saved.left + 'px'; pad.style.top = saved.top + 'px';
    } else {
      pad.style.right = '12px'; pad.style.bottom = '216px';
    }
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;' +
      'cursor:grab;padding:2px 4px;color:#ffd700';
    head.innerHTML = '<span>👑 GOD FLY</span><span data-collapse style="padding:2px 8px">▾</span>';
    pad.appendChild(head);
    padBody = document.createElement('div');
    pad.appendChild(padBody);
    readoutEl = document.createElement('div');
    readoutEl.style.cssText = 'text-align:center;color:#00ffcc;font-size:12px;margin:2px 0 4px';
    padBody.appendChild(readoutEl);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:4px';
    const cells = [['nw', '↖'], ['n', '↑'], ['ne', '↗'],
                   ['w', '←'], ['up', '⬆'], ['e', '→'],
                   ['sw', '↙'], ['s', '↓'], ['se', '↘'],
                   ['down', '⬇'], ['walk', '🚶'], ['off', 'OFF']];
    for (const [dir, label] of cells) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.setAttribute('aria-label', 'God ' + dir);
      b.style.cssText = 'height:46px;border-radius:12px;border:2px solid #ff77cc;' +
        'background:rgba(6,10,20,.85);color:#fff;font:900 17px system-ui;touch-action:none;padding:0';
      if (dir === 'up' || dir === 'down') { b.style.borderColor = '#ffd700'; b.style.color = '#ffd700'; }
      if (dir === 'walk' || dir === 'off') b.style.fontSize = '13px';
      if (dir === 'walk') b.addEventListener('pointerdown', e => { e.preventDefault(); returnToWalk(); });
      else if (dir === 'off') b.addEventListener('pointerdown', e => { e.preventDefault(); setGod(false); });
      else holdButton(b, dir);
      grid.appendChild(b);
    }
    padBody.appendChild(grid);
    document.body.appendChild(pad);

    // Drag by header (tap header chevron = collapse). Position persisted.
    let drag = null;
    head.addEventListener('pointerdown', e => {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-collapse')) {
        padCollapsed = !padCollapsed;
        padBody.style.display = padCollapsed ? 'none' : 'block';
        e.target.textContent = padCollapsed ? '▸' : '▾';
        return;
      }
      const r = pad.getBoundingClientRect();
      drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
      try { head.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    });
    head.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.moved = true;
      const left = clamp(e.clientX - drag.dx, 0, window.innerWidth - 60);
      const top = clamp(e.clientY - drag.dy, 0, window.innerHeight - 60);
      pad.style.left = left + 'px'; pad.style.top = top + 'px';
      pad.style.right = 'auto'; pad.style.bottom = 'auto';
    });
    const endDrag = e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        const r = pad.getBoundingClientRect();
        store.set(PAD_POS_KEY, { left: Math.round(r.left), top: Math.round(r.top) });
      }
      drag = null;
    };
    head.addEventListener('pointerup', endDrag);
    head.addEventListener('pointercancel', endDrag);
  }
  function holdButton(el, dir) {
    const start = e => {
      e.preventDefault(); e.stopPropagation();
      held.add(dir);
      el.style.background = '#ff3df0'; el.style.color = '#000';
      try { if (el.setPointerCapture && e.pointerId !== undefined) el.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    };
    const end = () => {
      held.delete(dir);
      el.style.background = 'rgba(6,10,20,.85)';
      el.style.color = (dir === 'up' || dir === 'down') ? '#ffd700' : '#fff';
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  function updateReadout() {
    if (!readoutEl || !pad || pad.style.display === 'none') return;
    const p = player.position;
    readoutEl.textContent = Math.round(p.x) + ',' + Math.round(p.z) +
      ' · y ' + Math.round(p.y) + ' · ' + speed + ' u/s';
  }

  // ---------- phone app page ----------
  let pageEl = null, toggleBtnEl = null, statusEl = null, speedEl = null, runBtnEl = null;
  function btnStyle(extra) {
    return 'display:block;width:100%;min-height:50px;margin:6px 0;border-radius:12px;' +
      'border:2px solid #ffd700;background:rgba(255,215,0,.14);color:#fff;' +
      'font:900 15px system-ui;cursor:pointer;' + (extra || '');
  }
  function renderPage() {
    if (!pageEl) return;
    const cities = teleportList();
    pageEl.innerHTML =
      '<div style="font:900 16px system-ui;color:#ffd700;margin:4px 0">👑 GOD MODE — fly everywhere</div>' +
      '<div style="font:700 13px system-ui;color:#ffd7ea">Whole map ±4500, sky to y2000. ' +
      'Pad appears on screen while god is ON — drag it anywhere, Esc hides it. Keys: G god · P phone · E/Q up/down.</div>' +
      '<button data-god-toggle style="' + btnStyle('font-size:18px') + '"></button>' +
      '<div style="font:900 14px system-ui;color:#00ffcc;margin-top:8px">Fly speed: <span data-god-speedval></span> u/s</div>' +
      '<input data-god-speed type="range" min="4" max="400" step="2" style="width:100%;height:36px">' +
      '<button data-god-walk style="' + btnStyle('border-color:#00ffcc;background:rgba(0,255,204,.12)') + '">🚶 Return to walk (ground, god off)</button>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
      '<button data-god-place style="' + btnStyle('margin:0') + '">🏠 Place block</button>' +
      '<button data-god-remove style="' + btnStyle('margin:0;border-color:#ff3355;background:rgba(255,51,85,.12)') + '">✕ Remove last</button>' +
      '<button data-god-unstick style="' + btnStyle('margin:0;border-color:#00ffcc;background:rgba(0,255,204,.12)') + '">🆘 Unstick me</button>' +
      '<button data-god-run style="' + btnStyle('margin:0;border-color:#ff77cc;background:rgba(255,119,204,.12)') + '"></button>' +
      '</div>' +
      '<button data-god-walktest style="' + btnStyle('border-color:#88aaff;background:rgba(136,170,255,.12)') + '">🧪 Walk test — can I walk everywhere?</button>' +
      '<div data-god-status style="font:800 13px system-ui;color:#ffd23f;margin:6px 0;white-space:pre-wrap"></div>' +
      '<div style="font:900 15px system-ui;color:#00ffcc;margin:10px 0 2px">🪽 Teleport (god fly turns on)</div>' +
      cities.map((c, i) =>
        '<button data-god-tp="' + i + '" style="' + btnStyle('min-height:46px;text-align:left;padding:0 12px') + '">' +
        c.name + ' <span style="color:#9fd8ff;font-size:12px">(' + Math.round(c.x) + ',' + Math.round(c.z) + ')</span></button>'
      ).join('');
    toggleBtnEl = pageEl.querySelector('[data-god-toggle]');
    statusEl = pageEl.querySelector('[data-god-status]');
    speedEl = pageEl.querySelector('[data-god-speed]');
    runBtnEl = pageEl.querySelector('[data-god-run]');
    toggleBtnEl.onclick = () => setGod(!on);
    speedEl.value = String(speed);
    speedEl.oninput = () => {
      speed = clamp(+speedEl.value || 60, 4, 400);
      store.set(SPEED_KEY, speed);
      syncUI();
    };
    pageEl.querySelector('[data-god-walk]').onclick = () => returnToWalk();
    pageEl.querySelector('[data-god-place]').onclick = () => placeBlock();
    pageEl.querySelector('[data-god-remove]').onclick = () => removeLastBlock();
    pageEl.querySelector('[data-god-unstick]').onclick = () => unstick(false);
    runBtnEl.onclick = () => {
      const cur = (typeof window !== 'undefined' && window.__popeSpeed) || 1;
      window.__popeSpeed = cur > 1 ? 1 : 2.2; // index walk/run multiplier hook
      statusMsg = window.__popeSpeed > 1
        ? '🏃 Run boost ON (walk ' + Math.round(8 * 2.2) + ' / Shift-run ' + Math.round(16 * 2.2) + ' u/s).'
        : '🚶 Run boost OFF (walk 8 / Shift-run 16 u/s).';
      syncUI();
    };
    pageEl.querySelector('[data-god-walktest]').onclick = () => {
      try {
        const r = walkTest();
        const bad = r.results.filter(x => !x.reachable);
        statusMsg = '🧪 ' + r.summary + (bad.length
          ? '\nBlocked: ' + bad.map(x => x.name).join(', ')
          : '\nEvery destination walk-reachable. Full table in console / window.__walkTest().');
      } catch (e) { statusMsg = '🧪 Walk test error: ' + e.message; }
      syncUI();
    };
    pageEl.querySelectorAll('[data-god-tp]').forEach(b => {
      b.onclick = () => {
        const c = teleportList()[+b.getAttribute('data-god-tp')];
        if (c) teleport(c.x, c.y, c.z, c.name);
      };
    });
    syncUI();
  }
  function syncUI() {
    try {
      buildPad();
      const gmOn = typeof window !== 'undefined' && window.__godMode && window.__godMode.enabled;
      if (pad) pad.style.display = ((on || gmOn) && !padHidden) ? 'block' : 'none';
      if (toggleBtnEl) {
        toggleBtnEl.textContent = on ? '👑 GOD FLY: ON — tap to turn OFF' : '👑 GOD FLY: OFF — tap to fly';
        toggleBtnEl.style.background = on ? '#ffd700' : 'rgba(255,215,0,.14)';
        toggleBtnEl.style.color = on ? '#000' : '#fff';
      }
      if (statusEl) statusEl.textContent = statusMsg;
      if (pageEl) {
        const sv = pageEl.querySelector('[data-god-speedval]');
        if (sv) sv.textContent = String(speed);
      }
      if (runBtnEl) {
        const boost = typeof window !== 'undefined' && (window.__popeSpeed || 1) > 1;
        runBtnEl.textContent = boost ? '🏃 Run boost ON' : '🏃 Run boost';
      }
      updateReadout();
    } catch (e) { /* UI sync never breaks movement */ }
  }

  // Inject app icon + page into #pce-phone (own click handler: the
  // phone's showApp binding only covers apps present at build time).
  let attachTries = 0;
  function attachPhone() {
    try {
      const phone = phoneEl();
      if (!phone) { if (++attachTries < 60) setTimeout(attachPhone, 500); return; }
      if (phone.querySelector('[data-app="god"]')) return;
      const apps = phone.querySelector('#pce-ph-apps');
      const appview = phone.querySelector('#pce-ph-appview');
      if (!apps || !appview) { if (++attachTries < 60) setTimeout(attachPhone, 500); return; }
      const btn = document.createElement('button');
      btn.className = 'pce-app'; btn.dataset.app = 'god'; btn.type = 'button';
      btn.innerHTML = '<i style="background:linear-gradient(145deg,#ffd700,#ff8c42)">👑</i>God Fly';
      apps.appendChild(btn);
      pageEl = document.createElement('div');
      pageEl.className = 'pce-ph-page'; pageEl.dataset.page = 'god';
      appview.appendChild(pageEl);
      btn.addEventListener('click', () => {
        const home = phone.querySelector('#pce-ph-home');
        if (home) home.style.display = 'none';
        appview.style.display = 'block';
        phone.querySelectorAll('.pce-ph-page').forEach(pg =>
          pg.classList.toggle('pce-on', pg === pageEl));
        const title = phone.querySelector('#pce-ph-pagetitle');
        if (title) title.textContent = '👑 God Fly';
        renderPage(); // fresh teleport list (void cities may load late)
      });
      renderPage();
    } catch (e) { console.warn('[movement-god] phone attach', e); }
  }
  attachPhone();

  // ---------- desktop keys: G god · P phone · Esc pad/panels · E/Q fly ----------
  function typing(e) {
    const t = e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' ||
      t.tagName === 'SELECT' || t.isContentEditable));
  }
  function onKeyDown(e) {
    if (disposed || e.ctrlKey || e.metaKey || e.altKey) return;
    if (typing(e)) {
      if (e.code === 'Escape' && e.target.blur) e.target.blur();
      return;
    }
    if (e.code === 'KeyG') {
      // Capture-phase + stopPropagation: own G over index godHud toggle
      // and god-mode.js G binding — one fly authority, no triple-toggle.
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) toggleGod();
    } else if (e.code === 'KeyP') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) togglePhone();
    } else if (e.code === 'Escape') {
      padHidden = true; held.clear();
      closePhone();
      syncUI();
    } else if (on && (e.code === 'KeyE' || e.code === 'KeyQ')) {
      held.add(e.code === 'KeyE' ? 'up' : 'down');
    }
  }
  function onKeyUp(e) {
    if (e.code === 'KeyE') held.delete('up');
    if (e.code === 'KeyQ') held.delete('down');
  }
  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', onKeyDown, true); // capture: see KeyG note
    addEventListener('keyup', onKeyUp, true);
  }

  const api = {
    get on() { return on; },
    get speed() { return speed; },
    setGod, toggleGod, returnToWalk, teleport, teleportList,
    placeBlock, removeLastBlock, unstick, walkTest,
    setSpeed(v) { speed = clamp(+v || 60, 4, 400); store.set(SPEED_KEY, speed); syncUI(); return speed; },
    state: () => ({
      on, speed, blocks: blocks.length,
      x: player.position.x, y: player.position.y, z: player.position.z,
      bounds: BOUNDS, maxY: MAX_Y,
    }),
    dispose() {
      disposed = true;
      setGod(false);
      clearInterval(unstickTimer);
      if (typeof removeEventListener !== 'undefined') {
        removeEventListener('keydown', onKeyDown, true);
        removeEventListener('keyup', onKeyUp, true);
      }
      if (pad && pad.parentNode) pad.parentNode.removeChild(pad);
      if (typeof window !== 'undefined' && window.__movementGod === api) delete window.__movementGod;
    },
  };
  if (typeof window !== 'undefined') window.__movementGod = api;
  syncUI();
  return api;
}

export default installMovementGod;
