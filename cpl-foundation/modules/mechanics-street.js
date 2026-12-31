// =====================================================================
// Lane E — mechanics-street.js (ADDITIVE module, index.html untouched)
// Port of the blueprint game mechanics + the OTHER STREET into the CPL
// foundation. Shooting already lives inline in cpl-foundation/index.html
// (crosshair, FIRE button, ammo, tracer, muzzle, KeyX) — this module does
// NOT duplicate it. It only resolves what that shooting hits out here:
// faction bodies take damage / die / drop plushies, heat rises, allies
// answer fire. Everything else is the blueprint loop Pope ordered:
//   safe Soul Lane -> walk to the end -> turn LEFT Market Row (make money
//   first) or RIGHT War Row (factions fight EACH OTHER, territory corners,
//   recruit allies, take the street). No teleport, no fade, one walk.
//
// Geography = prototype/seamless/street-link.js canonical coords, matching
// the doors already in index.html (x=+-5.6, z=-2/-11/-20):
//   Soul Lane (safe, existing)  x[-5.6,5.6]  z[-28,9]
//   Junction                    x[-9,9]      z[-37,-28]
//   Market Row (left)           x[-64,-9]    z[-37,-28] + loop NW
//   War Row (right)             x[9,64]      z[-37,-28] + avenue NE
// Blueprint sources ported (mechanics, not their G-contract code):
//   prototype/modules/factions.js   4 factions fighting each other, safe
//                                   zone hard wall, aggro rules, respawns
//   prototype/modules/territory.js  corner capture = presence + cleared,
//                                   sticky control, income, counter-drain
//   prototype/modules/economy.js    plushie stock, buy low / sell, custys
//   prototype/modules/minions.js    recruit allies who follow + fight
//   prototype/modules/interactions.js peace default, make-money-first
//                                   objective order, provoke only by acts
//
// INTEGRATION (integrator adds ONE line in index.html's module script,
// right after `window.CPL_FOUNDATION={...}` — Lane E does not edit it):
//   import('./modules/mechanics-street.js').then(m=>m.initMechanicsStreet()).catch(e=>console.warn('mechanics-street',e));
// Optional explicit shot hook (module also self-hooks FIRE button + KeyX):
//   window.__mechanicsStreet && window.__mechanicsStreet.onPlayerShoot();
// API: initMechanicsStreet(ctx?) -> { state, zoneAt, onPlayerShoot,
//   recruit(), sell(), buySupply(), heal(), dispose() }
// ctx defaults to window.CPL_FOUNDATION + window.THREE (both already set
// by index.html). Idempotent: a second init returns the live instance.
// =====================================================================

export const RECTS = [
  { id: 'soul-lane',   zone: 'safe',     minX: -5.6, maxX: 5.6,  minZ: -28, maxZ: 9 },
  { id: 'junction',    zone: 'junction', minX: -9,   maxX: 9,    minZ: -37, maxZ: -28 },
  { id: 'market-row',  zone: 'market',   minX: -64,  maxX: -9,   minZ: -37, maxZ: -28 },
  { id: 'market-loop', zone: 'market',   minX: -64,  maxX: -46,  minZ: -64, maxZ: -37 },
  { id: 'war-row',     zone: 'war',      minX: 9,    maxX: 64,   minZ: -37, maxZ: -28 },
  { id: 'war-avenue',  zone: 'war',      minX: 46,   maxX: 64,   minZ: -96, maxZ: -37 },
];

export function zoneAt(x, z) {
  for (const r of RECTS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r.zone;
  }
  // CPL foundation is open grid beyond the street; the Pink houses/safe
  // apron in index.html is |x|<16, z[-38,20] — keep that reading safe.
  if (Math.abs(x) < 16 && z >= -38 && z <= 20) return 'safe';
  return 'grid';
}

export function freshState() {
  return {
    money: 222, supply: 4, health: 100, heat: 0, respect: 0,
    kills: 0, sold: 0, recruited: 0, zone: 'safe',
    objective: 'Make money first — turn LEFT into Market Row, sell plushies',
  };
}

const FACTIONS = {
  receipts: { name: 'Receipts',   color: 0xe01f2e, css: '#ff3344', home: [56, -32.5], count: 4 },
  teal:     { name: 'Teal Kings', color: 0x0fbfae, css: '#2ee6c8', home: [55, -78],   count: 4 },
  police:   { name: 'Police',     color: 0x2f7bff, css: '#5aa2ff', home: [14, -30.5], count: 3 },
  pink:     { name: 'Pink Cloud', color: 0xff5fa2, css: '#ff5fa2', home: [11, -35],   count: 0 },
};
const SKIN = [0x8d5524, 0xa9713f, 0xc68642, 0xe0ac69, 0xf1c27d, 0x6b4423];
const PLUSH = [0xff5fa2, 0x7fe7dc, 0xffe066, 0xb388ff, 0xff9f68, 0x8ce99a];
const SAVE_KEY = 'mechanics-street-v1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function initMechanicsStreet(ctx = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (window.__mechanicsStreet) return window.__mechanicsStreet;
  const host = ctx.host || window.CPL_FOUNDATION || {};
  const THREE = ctx.THREE || window.THREE;
  const scene = ctx.scene || host.scene;
  const camera = ctx.camera || host.camera;
  const player = ctx.player || host.player;
  if (!THREE || !scene || !player) {
    console.warn('[mechanics-street] waiting for CPL_FOUNDATION/THREE — not started');
    return null;
  }

  // ---- state (persisted; inline mech HUD in index.html keeps its own G) --
  const state = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved) for (const k of ['money', 'supply', 'health', 'respect', 'kills', 'sold', 'recruited'])
      if (typeof saved[k] === 'number') state[k] = saved[k];
  } catch (e) { /* fresh start */ }
  let saveT = 0;
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} };

  const root = new THREE.Group();
  root.name = 'Mechanics Street (Market Row + War Row)';
  scene.add(root);

  // ---- shared geo/mat (perf: one ticker, no per-frame builds) ------------
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const sphGeo = new THREE.SphereGeometry(1, 14, 10);
  const capGeo = new THREE.CapsuleGeometry(0.34, 0.85, 4, 10);
  const ringGeo = new THREE.TorusGeometry(0.62, 0.07, 8, 24);
  const matCache = new Map();
  const mat = (color, emissive = 0x000000, ei = 0) => {
    const k = color + '|' + emissive + '|' + ei;
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial(
      { color, emissive, emissiveIntensity: ei, roughness: 0.75, metalness: 0.15 }));
    return matCache.get(k);
  };
  function box(parent, w, h, d, color, x, y, z, emissive, ei) {
    const m = new THREE.Mesh(boxGeo, mat(color, emissive, ei));
    m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m;
  }
  function ball(parent, r, color, x, y, z, emissive, ei) {
    const m = new THREE.Mesh(sphGeo, mat(color, emissive, ei));
    m.scale.setScalar(r); m.position.set(x, y, z); parent.add(m); return m;
  }
  function sign(text, css, w = 9) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#12041f'; g.fillRect(0, 0, 1024, 160);
    g.strokeStyle = css; g.lineWidth = 10; g.strokeRect(8, 8, 1008, 144);
    g.font = '900 74px system-ui'; g.textAlign = 'center'; g.fillStyle = css;
    g.fillText(text, 512, 106);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 160 / 1024),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  }
  function nameSprite(text, css) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d');
    g.font = '900 52px system-ui'; g.textAlign = 'center';
    g.fillStyle = 'rgba(8,2,18,.72)'; g.fillRect(56, 8, 400, 76);
    g.fillStyle = css; g.fillText(text, 256, 64);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(2.6, 0.49, 1); return s;
  }

  // ---- THE OTHER STREET: junction + Market Row (left) + War Row (right) --
  const road = 0x14101e, walk = 0x2a2138;
  // cross road slabs (junction through both rows) + north legs
  box(root, 128, 0.12, 9, road, 0, 0.02, -32.5);            // x[-64,64] z[-37,-28]
  box(root, 18, 0.12, 27, road, -55, 0.02, -50.5);          // market loop leg
  box(root, 18, 0.12, 59, road, 55, 0.02, -66.5);           // war avenue leg
  box(root, 128, 0.16, 1.6, walk, 0, 0.04, -27.4);          // south sidewalk
  box(root, 128, 0.16, 1.6, walk, 0, 0.04, -37.6);          // north sidewalk
  // lane dashes
  for (let x = -60; x <= 60; x += 6) if (Math.abs(x) > 7)
    box(root, 2.4, 0.05, 0.32, 0xffd700, x, 0.1, -32.5, 0x554400, 0.6);
  for (let z = -44; z >= -92; z -= 6) box(root, 0.32, 0.05, 2.4, 0xffd700, 55, 0.1, z, 0x554400, 0.6);
  for (let z = -44; z >= -60; z -= 6) box(root, 0.32, 0.05, 2.4, 0x7fe7dc, -55, 0.1, z, 0x114444, 0.6);
  // junction arch + direction signs (readable from Soul Lane end)
  box(root, 0.5, 6.4, 0.5, 0xff77cc, -7.5, 3.2, -28.6, 0x661144, 0.7);
  box(root, 0.5, 6.4, 0.5, 0xff77cc, 7.5, 3.2, -28.6, 0x661144, 0.7);
  box(root, 16, 0.5, 0.5, 0xff77cc, 0, 6.5, -28.6, 0x661144, 0.7);
  const sMarket = sign('← MARKET ROW · MAKE MONEY', '#7fe7dc', 11);
  sMarket.position.set(-16, 4.6, -28.4); root.add(sMarket);
  const sWar = sign('WAR ROW · TAKE THE STREET →', '#ff5566', 11);
  sWar.position.set(16, 4.6, -28.4); root.add(sWar);
  const sSafe = sign('PINK CLOUD SAFE ZONE', '#ff77cc', 9);
  sSafe.position.set(0, 5.4, -28.4); root.add(sSafe);
  // street lamps (emissive only — no extra point lights)
  for (const [x, z, c] of [[-40, -28.6, 0x7fe7dc], [-20, -36.4, 0x7fe7dc], [-55, -50, 0x7fe7dc],
                           [20, -28.6, 0xffaa33], [40, -36.4, 0xff5566], [55, -58, 0xff5566], [55, -84, 0xffaa33]]) {
    box(root, 0.18, 4.6, 0.18, 0x33334d, x, 2.3, z);
    ball(root, 0.34, c, x, 4.8, z, c, 1.6);
  }

  // ---- Market Row: stalls (sell/buy), shoppers, plushie pickups ----------
  const stalls = [];
  const stallDefs = [
    { x: -18, z: -35.6, name: 'PLUSHIE STALL', sell: 30, buy: 12 },
    { x: -30, z: -29.4, name: 'SOUL SUPPLY', sell: 34, buy: 14 },
    { x: -42, z: -35.6, name: 'BETTY PLUSH CART', sell: 38, buy: 16 },
    { x: -55, z: -46, name: 'MARKET LOOP GOODS', sell: 42, buy: 18 },
    { x: -55, z: -58, name: 'NORTH MARKET', sell: 46, buy: 20 },
  ];
  for (const sd of stallDefs) {
    const g = new THREE.Group(); g.position.set(sd.x, 0, sd.z); root.add(g);
    const face = sd.z < -33 ? 1 : -1; // counter faces the road
    box(g, 4.6, 1.1, 1.6, 0x4a2b3a, 0, 0.55, 0);
    box(g, 5.2, 0.18, 2.6, 0xff77cc, 0, 2.9, 0, 0x551133, 0.5);
    for (const px of [-2.3, 2.3]) box(g, 0.16, 2.9, 0.16, 0x8888aa, px, 1.45, 0);
    for (let i = 0; i < 5; i++) { // plushie blobs on the counter
      const c = PLUSH[i % PLUSH.length];
      ball(g, 0.34, c, -1.7 + i * 0.85, 1.42, face * 0.2, c, 0.25);
      ball(g, 0.13, c, -1.7 + i * 0.85 - 0.2, 1.74, face * 0.2);
      ball(g, 0.13, c, -1.7 + i * 0.85 + 0.2, 1.74, face * 0.2);
    }
    const s = sign(sd.name + '  SELL $' + sd.sell, '#7fe7dc', 6.4);
    s.position.set(0, 3.8, face * 0.4); if (face < 0) s.rotation.y = Math.PI;
    g.add(s);
    stalls.push({ ...sd, group: g });
  }
  // recruit corner (Pink Cloud) at the war gate — allies wait here
  const recruitPost = { x: 11, z: -35 };
  const sRecruit = sign('👥 RECRUIT ALLY $50', '#ff5fa2', 6.4);
  sRecruit.position.set(recruitPost.x, 3.6, recruitPost.z + 1.6); root.add(sRecruit);
  box(root, 3.4, 0.14, 3.4, 0x3a1030, recruitPost.x, 0.08, recruitPost.z, 0xff5fa2, 0.35);

  // ---- War Row: barricades/crates (cover), territory corners -------------
  for (const [x, z] of [[24, -30], [24, -35], [36, -32.5], [46, -30], [46, -35],
                        [52, -52], [58, -66], [52, -84], [60, -44]]) {
    box(root, 2.6, 1.15, 0.7, 0x5a4632, x, 0.58, z);
    box(root, 1.1, 1.1, 1.1, 0x6b543a, x + 1.9, 0.55, z + 0.4);
    box(root, 0.9, 0.9, 0.9, 0x7a6244, x + 1.9, 1.55, z + 0.4);
  }
  const zones = [
    { id: 'gate',     name: 'WAR GATE',        x: 18, z: -32.5, r: 9, control: 0,   owner: 'neutral' },
    { id: 'midblock', name: 'MIDBLOCK',        x: 36, z: -32.5, r: 9, control: -40, owner: 'neutral' },
    { id: 'receipts', name: 'RECEIPTS CORNER', x: 54, z: -32.5, r: 9, control: -80, owner: 'receipts' },
    { id: 'teal',     name: 'TEAL AVENUE',     x: 55, z: -72,   r: 11, control: -80, owner: 'teal' },
  ];
  for (const zn of zones) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(zn.r, 0.14, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x8a8f98 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(zn.x, 0.16, zn.z); root.add(ring);
    box(root, 0.22, 5.6, 0.22, 0x44445e, zn.x, 2.8, zn.z);
    zn.flag = box(root, 2.2, 1.3, 0.08, 0x8a8f98, zn.x + 1.2, 4.9, zn.z, 0x222222, 0.4);
    zn.ring = ring;
    const s = sign(zn.name, '#ffd700', 7);
    s.position.set(zn.x, 6.6, zn.z); root.add(s);
  }
  const zoneColor = (owner) => owner === 'pink' ? 0xff5fa2
    : (FACTIONS[owner] ? FACTIONS[owner].color : 0x8a8f98);
  function paintZone(zn) {
    const c = zoneColor(zn.owner);
    zn.ring.material.color.setHex(c);
    zn.flag.material = mat(c, c, 0.35);
  }
  zones.forEach(paintZone);

  // ---- pickups: plushies (market + death drops), health (war) -----------
  const pickups = [];
  function addPickup(kind, x, z) {
    // Pope Dec31 perf: death-drop pickups reuse taken/oldest groups
    // (cap 24 live drops) instead of a new 5-mesh group per kill
    // growing pickups[] forever.
    if (kind === 'drop') {
      const live = pickups.filter(pk => pk.kind === 'drop' && !pk.taken);
      const reuse = pickups.find(pk => pk.kind === 'drop' && pk.taken)
        || (live.length >= 24 ? live[0] : null);
      if (reuse) {
        reuse.x = x; reuse.z = z; reuse.taken = false; reuse.age = 0;
        reuse.group.visible = true; reuse.group.position.set(x, 0.85, z);
        return reuse;
      }
    }
    const c = kind === 'health' ? 0xff3355 : pick(PLUSH);
    const g = new THREE.Group(); g.position.set(x, 0.85, z); root.add(g);
    ball(g, 0.42, c, 0, 0, 0, c, 0.4);
    ball(g, 0.16, c, -0.26, 0.4, 0); ball(g, 0.16, c, 0.26, 0.4, 0);
    ball(g, 0.07, 0x141414, -0.15, 0.1, 0.38); ball(g, 0.07, 0x141414, 0.15, 0.1, 0.38);
    pickups.push({ kind, group: g, x, z, taken: false, respawnT: 0, home: kind !== 'drop' });
    return pickups[pickups.length - 1];
  }
  for (let i = 0; i < 10; i++) addPickup('plushie', -14 - i * 5, i % 2 ? -30.6 : -34.4);
  addPickup('plushie', -52, -52); addPickup('plushie', -58, -60);
  addPickup('health', 30, -32.5); addPickup('health', 55, -62);

  // ---- bodies: faction fighters, shoppers, allies ------------------------
  const bots = [];
  const nameTex = {};
  function makeBody(factionId, x, z, opts = {}) {
    const f = FACTIONS[factionId] || { color: 0xcccccc, css: '#fff', name: factionId };
    const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g);
    const body = new THREE.Mesh(capGeo, mat(opts.shirt != null ? opts.shirt : f.color,
      opts.shirt != null ? 0 : f.color, opts.shirt != null ? 0 : 0.22));
    body.position.y = 1.02; g.add(body);
    ball(g, 0.3, pick(SKIN), 0, 1.86, 0);
    ball(g, 0.32, opts.shirt != null ? 0x222233 : f.color, 0, 1.98, -0.04); // cap/hair
    box(g, 0.34, 0.5, 0.12, f.color, 0, 1.15, -0.4, f.color, 0.5);          // back banner
    if (opts.armed !== false) box(g, 0.12, 0.16, 0.85, 0x1a1a22, 0.34, 1.18, 0.42); // gun
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: f.color }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.09; g.add(ring);
    if (!nameTex[factionId]) nameTex[factionId] = nameSprite(f.name, f.css);
    const tag = nameTex[factionId].clone(); tag.position.y = 2.55; g.add(tag);
    const hpBar = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x33ff77, depthWrite: false }));
    hpBar.scale.set(1.1, 0.13, 1); hpBar.position.y = 2.28; g.add(hpBar);
    const bot = {
      faction: factionId, group: g, hpBar, x, z, home: [x, z],
      hp: 100, maxHp: 100, alive: true, respawnT: 0, fireT: rand(0.4, 1.6),
      tx: x, tz: z, wanderT: rand(1, 4), speed: rand(2.6, 3.6),
      aggroPlayer: false, shopper: !!opts.shopper, ally: !!opts.ally,
      phase: rand(0, 6.28),
    };
    g.traverse((o) => { o.userData.bot = bot; });
    bots.push(bot);
    return bot;
  }
  for (const id of ['receipts', 'teal', 'police']) {
    const f = FACTIONS[id];
    for (let i = 0; i < f.count; i++)
      makeBody(id, f.home[0] + rand(-4, 4), f.home[1] + rand(-2.4, 2.4));
  }
  const shoppers = [];
  for (let i = 0; i < 5; i++)
    shoppers.push(makeBody('pink', -16 - i * 9, i % 2 ? -31 : -34, { armed: false, shopper: true, shirt: pick(PLUSH) }));
  shoppers.forEach((s) => { s.faction = 'shopper'; });

  // tracer pool (NPC fire only — player tracer is index.html's own)
  const tracers = [];
  for (let i = 0; i < 24; i++) {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0.9 }));
    line.visible = false; root.add(line);
    tracers.push({ line, until: 0 });
  }
  let tracerI = 0;
  function tracer(ax, ay, az, bx, by, bz, color) {
    const t = tracers[tracerI++ % tracers.length];
    const p = t.line.geometry.attributes.position;
    p.setXYZ(0, ax, ay, az); p.setXYZ(1, bx, by, bz); p.needsUpdate = true;
    t.line.material.color.setHex(color); t.line.visible = true;
    t.until = performance.now() + 90;
  }

  // ---- HUD (own pill; does not touch index.html HUDs) --------------------
  const hud = document.createElement('div');
  hud.id = 'mechanics-street-hud';
  hud.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:35;background:rgba(10,4,24,.94);' +
    'border:2px solid #ff77cc;border-radius:14px;padding:9px 12px;color:#fff;' +
    'font:800 14px system-ui;max-width:min(360px,92vw)';
  document.body.appendChild(hud);
  const toastEl = document.createElement('div');
  toastEl.style.cssText = 'position:fixed;left:50%;bottom:210px;transform:translateX(-50%);z-index:46;' +
    'background:rgba(20,4,32,.95);border:2px solid #ffd700;border-radius:14px;padding:10px 16px;' +
    'color:#fff;font:900 17px system-ui;text-align:center;display:none;max-width:92vw';
  document.body.appendChild(toastEl);
  let toastUntil = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.style.display = 'block';
    toastUntil = performance.now() + 3200;
  }
  let hudDirty = true;
  const ownedCount = () => zones.filter((z) => z.owner === 'pink').length;
  function drawHud() {
    const p = player.position, zn = zoneAt(p.x, p.z);
    const nearStall = stalls.find((s) => dist2(p.x, p.z, s.x, s.z) < 4.5);
    hud.innerHTML =
      '🧸 <b>OTHER STREET</b> · ' + zn.toUpperCase() + '<br>' +
      '💲 $' + state.money + ' · 🧸 Supply ' + state.supply + ' · ❤️ ' + Math.round(state.health) +
      ' · 🔥 Heat ' + state.heat + ' · 👥 Allies ' + bots.filter((b) => b.ally && b.alive).length +
      ' · 🏴 Corners ' + ownedCount() + '/4<br>' +
      '<span style="font-size:12.5px;color:#ffd6ec">' + state.objective + '</span><br>' +
      '<button data-a="sell">💲 Sell' + (nearStall ? ' @' + nearStall.name + ' $' + nearStall.sell : '') + '</button> ' +
      '<button data-a="buy">🧸 Buy supply</button> ' +
      '<button data-a="recruit">👥 Recruit $50</button> ' +
      '<button data-a="heal">❤️ Heal $40</button>' +
      '<div style="font-size:12px;margin-top:4px;color:#bfefff">E = interact · walk left Market / right War · FIRE/X already shoots</div>';
    hud.querySelectorAll('button').forEach((b) => {
      b.style.cssText = 'font:800 13px system-ui;padding:7px 9px;margin:2px 0;border-radius:10px';
      b.onclick = () => actions[b.dataset.a] && actions[b.dataset.a]();
    });
    hudDirty = false;
  }

  // ---- actions: economy / recruit / heal / interact ----------------------
  function nearestStall() {
    const p = player.position;
    let best = null, bd = 4.5;
    for (const s of stalls) { const d = dist2(p.x, p.z, s.x, s.z); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  const actions = {
    sell() {
      const s = nearestStall();
      if (!s) return toast('🧸 Walk to a Market Row stall to sell');
      if (state.supply <= 0) return toast('🧸 No supply — buy low or pick plushies up');
      state.supply--; state.money += s.sell; state.sold++; state.respect++;
      toast('💲 Sold a plushie at ' + s.name + ' +$' + s.sell + ' (money $' + state.money + ')');
      updateObjective(); hudDirty = true; save();
    },
    buy() {
      const s = nearestStall();
      if (!s) return toast('🧸 Walk to a Market Row stall to buy supply');
      if (state.money < s.buy) return toast('💲 Need $' + s.buy + ' to buy supply here');
      state.money -= s.buy; state.supply++;
      toast('🧸 Bought supply $' + s.buy + ' — sell it deeper in Market Row for more');
      hudDirty = true; save();
    },
    recruit() {
      const p = player.position;
      if (dist2(p.x, p.z, recruitPost.x, recruitPost.z) > 7 && zoneAt(p.x, p.z) === 'safe')
        return toast('👥 Recruit post is at the War Row gate (right at the junction)');
      if (state.money < 50) return toast('👥 Need $50 — make money in Market Row first');
      if (bots.filter((b) => b.ally && b.alive).length >= 6) return toast('👥 Squad full (6 allies)');
      state.money -= 50; state.recruited++;
      const a = makeBody('pink', p.x + rand(-2, 2), Math.min(p.z - 2, -29), { ally: true });
      a.home = [recruitPost.x, recruitPost.z];
      toast('👥 Ally recruited — following you, shoots hostiles');
      updateObjective(); hudDirty = true; save();
    },
    heal() {
      if (state.health >= 100) return toast('❤️ Already full health');
      if (zoneAt(player.position.x, player.position.z) === 'safe') {
        state.health = 100; toast('🏠 Healed at home (safe zone)');
      } else if (state.money >= 40) {
        state.money -= 40; state.health = 100; toast('❤️ Patched up -$40');
      } else return toast('❤️ Need $40, or heal free in the safe zone');
      hudDirty = true; save();
    },
  };
  function interact() {
    const p = player.position;
    if (nearestStall()) return state.supply > 0 ? actions.sell() : actions.buy();
    if (dist2(p.x, p.z, recruitPost.x, recruitPost.z) < 4.5) return actions.recruit();
    const shopper = shoppers.find((s) => s.alive && dist2(p.x, p.z, s.x, s.z) < 3.4);
    if (shopper) {
      if (state.supply > 0) {
        state.supply--; state.money += 26; state.sold++; state.respect += 2;
        toast('🛍️ Shopper bought a plushie +$26 · Respect ' + state.respect);
      } else toast('🛍️ "Got any plushies? I pay $26." — bring supply');
      updateObjective(); hudDirty = true; save(); return;
    }
    toast('📍 ' + zoneAt(p.x, p.z).toUpperCase() + ' — ' + state.objective);
  }
  function updateObjective() {
    if (ownedCount() >= 4) state.objective = '🏴 WAR ROW TAKEN — corners pay income, hold them';
    else if (state.recruited >= 1 && ownedCount() >= 1) state.objective = 'Take the next corner: stand in its ring with no rivals inside';
    else if (state.sold >= 3) state.objective = 'Recruit an ally at the War Row gate ($50), then take WAR GATE corner';
    else if (state.sold >= 1) state.objective = 'Keep selling — deeper Market Row stalls pay more';
    else state.objective = 'Make money first — turn LEFT into Market Row, sell plushies';
  }
  updateObjective();

  // ---- combat resolution for the EXISTING inline shooting ---------------
  const raycaster = new THREE.Raycaster();
  let lastShotAt = 0;
  function damageBot(bot, dmg, byPlayer) {
    if (!bot.alive) return;
    bot.hp -= dmg;
    bot.hpBar.material.color.setHex(bot.hp > 50 ? 0x33ff77 : bot.hp > 25 ? 0xffcc33 : 0xff3355);
    bot.hpBar.scale.x = Math.max(0.05, 1.1 * bot.hp / bot.maxHp);
    if (byPlayer && !bot.ally && !bot.shopper) bot.aggroPlayer = true;
    if (bot.hp > 0) return;
    bot.alive = false; bot.respawnT = bot.ally ? 9999 : rand(9, 15);
    bot.group.visible = false;
    // killed people burst/drop plushies to pick up (Pope, Dec 30)
    for (let i = 0; i < 2; i++) addPickup('drop', bot.x + rand(-1.4, 1.4), bot.z + rand(-1.4, 1.4));
    if (byPlayer && !bot.ally && !bot.shopper) {
      state.kills++; state.money += 35; state.respect += 2;
      state.heat = clamp(state.heat + (bot.faction === 'police' ? 2 : 1), 0, 5);
      toast('💥 ' + FACTIONS[bot.faction].name + ' down +$35 · plushies dropped · Heat ' + state.heat);
      hudDirty = true; save();
    } else if (bot.ally) toast('👥 Ally down — recruit another at the gate');
  }
  function onPlayerShoot() {
    const now = performance.now();
    if (now - lastShotAt < 80) return; // FIRE button + KeyX + explicit hook dedupe
    lastShotAt = now;
    if (!camera) return;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    raycaster.set(camera.position, dir);
    raycaster.far = 240;
    const targets = bots.filter((b) => b.alive).map((b) => b.group);
    const hits = raycaster.intersectObjects(targets, true);
    if (!hits.length) return;
    const bot = hits[0].object.userData.bot;
    if (!bot || bot.shopper) return; // safe/market people: no people-damage
    if (bot.ally) return toast('👥 That is your ally — hold fire');
    // head height = crit, like blueprint gunfx headHits
    const crit = hits[0].point.y > 1.62;
    damageBot(bot, crit ? 68 : 34, true);
    if (bot.alive) toast((crit ? '🎯 HEADSHOT ' : '💥 Hit ') + FACTIONS[bot.faction].name + ' · HP ' + Math.max(0, Math.round(bot.hp)));
  }
  const onKey = (e) => {
    if (window.__bp && window.__bp.active) return; // in void city: other street pauses
    /* KeyX retired: playable-game is ONE shooting authority */
    if (e.code === 'KeyE') interact();
  };
  addEventListener('keydown', onKey);
  // hook the existing FIRE button without owning it (capture, passive read)
  const fireHook = (e) => {
    if (window.__bp && window.__bp.active) return; // in void city: other street pauses
    const t = e.target;
    /* FIRE retired here: playable-game is ONE shooting authority */
  };
  document.addEventListener('pointerdown', fireHook, true);

  // ---- NPC brains: factions fight each other; peace until provoked -------
  function clampToWar(bot) {
    // hard safe-zone wall: war bodies never cross back into Soul Lane
    bot.z = clamp(bot.z, bot.z < -37 ? -94 : -36.2, -28.8);
    bot.x = clamp(bot.x, bot.z < -37 ? 47 : 9.6, 62.5);
  }
  function moveToward(bot, tx, tz, dt, stopAt = 0) {
    const dx = tx - bot.x, dz = tz - bot.z, d = Math.hypot(dx, dz);
    if (d <= stopAt || d < 0.01) return d;
    const step = Math.min(d - stopAt, bot.speed * dt);
    bot.x += (dx / d) * step; bot.z += (dz / d) * step;
    bot.group.rotation.y = Math.atan2(dx, dz);
    return d;
  }
  function shootAt(bot, tx, ty, tz, dmg, color) {
    tracer(bot.x + 0.3, 1.25, bot.z, tx + rand(-0.4, 0.4), ty, tz + rand(-0.4, 0.4), color);
    return dmg;
  }
  let incomeT = 20, heatT = 0;
  function tickBots(dt, t) {
    const p = player.position;
    const pZone = zoneAt(p.x, p.z);
    for (const bot of bots) {
      if (!bot.alive) {
        if (bot.respawnT < 9000) {
          bot.respawnT -= dt;
          if (bot.respawnT <= 0) {
            bot.alive = true; bot.hp = bot.maxHp; bot.aggroPlayer = false;
            bot.x = bot.home[0] + rand(-3, 3); bot.z = bot.home[1] + rand(-2, 2);
            bot.group.visible = true; bot.hpBar.scale.x = 1.1;
            bot.hpBar.material.color.setHex(0x33ff77);
          }
        }
        continue;
      }
      bot.group.position.set(bot.x, Math.abs(Math.sin(t * 6 + bot.phase)) * 0.05, bot.z);

      if (bot.shopper) { // market custys stroll stall to stall, never fight
        bot.wanderT -= dt;
        if (bot.wanderT <= 0) {
          const s = pick(stalls);
          bot.tx = s.x + rand(-3, 3); bot.tz = clamp(s.z + rand(-2.4, 2.4), -36, -29);
          bot.wanderT = rand(4, 9);
        }
        moveToward(bot, bot.tx, bot.tz, dt, 0.6);
        bot.x = clamp(bot.x, -62, -10); bot.z = clamp(bot.z, -62, -28.8);
        if (bot.z < -37) bot.x = clamp(bot.x, -62, -48);
        continue;
      }

      if (bot.ally) { // follow player, engage hostiles near the squad
        const foe = bots.filter((b) => b.alive && !b.ally && !b.shopper)
          .sort((a, b) => dist2(a.x, a.z, p.x, p.z) - dist2(b.x, b.z, p.x, p.z))[0];
        const foeD = foe ? dist2(foe.x, foe.z, p.x, p.z) : 999;
        if (foe && foeD < 26 && pZone === 'war') {
          moveToward(bot, foe.x, foe.z, dt, 11);
          bot.fireT -= dt;
          if (bot.fireT <= 0 && dist2(bot.x, bot.z, foe.x, foe.z) < 24) {
            bot.fireT = rand(0.7, 1.3);
            shootAt(bot, foe.x, 1.2, foe.z, 12, 0xff9fd0);
            if (Math.random() < 0.72) damageBot(foe, 12, false);
          }
        } else {
          const slot = bots.filter((b) => b.ally && b.alive).indexOf(bot);
          moveToward(bot, p.x + Math.sin(slot * 2.1) * 2.6, p.z + Math.cos(slot * 2.1) * 2.6 + 1.5, dt, 1.2);
        }
        bot.z = Math.min(bot.z, -28.8); // allies hold at the safe wall too
        continue;
      }

      // hostile factions: target nearest OTHER faction first (war rages
      // without the player); player only on aggro/heat/close war contact.
      const foes = bots.filter((b) => b.alive && !b.shopper && b.faction !== bot.faction);
      foes.sort((a, b) => dist2(a.x, a.z, bot.x, bot.z) - dist2(b.x, b.z, bot.x, bot.z));
      const foe = foes[0];
      const pDist = dist2(p.x, p.z, bot.x, bot.z);
      const wantsPlayer = pZone === 'war' && (bot.aggroPlayer ||
        (bot.faction === 'police' && state.heat >= 2) ||
        (state.heat >= 4) || pDist < 4.5);
      bot.fireT -= dt;
      if (wantsPlayer) {
        moveToward(bot, p.x, p.z, dt, 12);
        if (bot.fireT <= 0 && pDist < 26) {
          bot.fireT = rand(0.9, 1.7);
          shootAt(bot, p.x, 1.2, p.z, 6, FACTIONS[bot.faction].color);
          if (Math.random() < 0.5) {
            state.health -= 6; hudDirty = true;
            if (state.health <= 0) {
              state.health = 100; state.heat = 0;
              state.money = Math.max(0, state.money - 60);
              player.position.set(0, 0.9, 6);
              bots.forEach((b) => { b.aggroPlayer = false; });
              toast('🏠 You went down — woke up home in the safe zone (-$60)');
              save();
            }
          }
        }
      } else if (foe) {
        const d = dist2(foe.x, foe.z, bot.x, bot.z);
        // push toward the meat-grinder midblock when far from any foe
        if (d > 30) moveToward(bot, 36 + rand(-6, 6), -32.5, dt, 2);
        else moveToward(bot, foe.x, foe.z, dt, 12);
        if (bot.fireT <= 0 && d < 25) {
          bot.fireT = rand(0.8, 1.6);
          shootAt(bot, foe.x, 1.2, foe.z, 10, FACTIONS[bot.faction].color);
          if (Math.random() < 0.62) damageBot(foe, 10, false);
        }
      } else { // hold home corner
        moveToward(bot, bot.home[0], bot.home[1], dt, 1.5);
      }
      clampToWar(bot);
    }
  }

  // ---- territory capture / income / heat decay / pickups -----------------
  function tickMechanics(dt) {
    const p = player.position;
    state.zone = zoneAt(p.x, p.z);
    for (const zn of zones) {
      const hostilesIn = bots.filter((b) => b.alive && !b.ally && !b.shopper &&
        dist2(b.x, b.z, zn.x, zn.z) < zn.r).length;
      const playerIn = dist2(p.x, p.z, zn.x, zn.z) < zn.r;
      const alliesIn = bots.filter((b) => b.alive && b.ally &&
        dist2(b.x, b.z, zn.x, zn.z) < zn.r).length;
      const before = zn.owner;
      if ((playerIn || alliesIn) && hostilesIn === 0) {
        zn.control = clamp(zn.control + dt * (14 + alliesIn * 5), -100, 100);
      } else if (hostilesIn > 0 && !playerIn && zn.owner === 'pink') {
        zn.control = clamp(zn.control - dt * Math.min(12, 4 + hostilesIn * 2), -100, 100);
      }
      if (zn.control >= 60) zn.owner = 'pink';
      else if (zn.control <= -60 && zn.owner === 'pink') zn.owner = 'neutral';
      if (zn.owner !== before) {
        paintZone(zn); hudDirty = true;
        if (zn.owner === 'pink') {
          state.respect += 10;
          toast('🏴 ' + zn.name + ' TAKEN (' + ownedCount() + '/4 corners) — income ticking');
          updateObjective();
        } else toast('⚠️ ' + zn.name + ' lost — rivals drained it back');
      }
      zn.flag.rotation.y = Math.sin(performance.now() * 0.002 + zn.x) * 0.35;
    }
    incomeT -= dt;
    if (incomeT <= 0) {
      incomeT = 20;
      const pay = ownedCount() * 15;
      if (pay > 0) { state.money += pay; toast('🏴 Territory income +$' + pay); hudDirty = true; save(); }
    }
    heatT += dt;
    if (heatT > 12) {
      heatT = 0;
      if (state.heat > 0 && state.zone === 'safe') { state.heat--; hudDirty = true; }
      if (state.zone === 'safe' && state.health < 100) { state.health = Math.min(100, state.health + 8); hudDirty = true; }
    }
    for (const pk of pickups) {
      if (pk.taken) {
        if (pk.home) { pk.respawnT -= dt; if (pk.respawnT <= 0) { pk.taken = false; pk.group.visible = true; } }
        continue;
      }
      if (pk.kind === 'drop') { pk.age = (pk.age || 0) + dt;
        if (pk.age > 30) { pk.taken = true; pk.group.visible = false; continue; } }
      pk.group.rotation.y += dt * 2.2;
      pk.group.position.y = 0.85 + Math.sin(performance.now() * 0.003 + pk.x) * 0.14;
      if (dist2(p.x, p.z, pk.x, pk.z) < 2.1 && Math.abs(p.y - 0.9) < 3.2) {
        pk.taken = true; pk.group.visible = false; pk.respawnT = 45;
        if (pk.kind === 'health') {
          state.health = clamp(state.health + 45, 0, 100);
          toast('❤️ Health pickup +45 (now ' + Math.round(state.health) + ')');
        } else {
          state.supply += pk.kind === 'drop' ? 1 : 2;
          toast('🧸 Plushie supply +' + (pk.kind === 'drop' ? 1 : 2) + ' (supply ' + state.supply + ') — sell in Market Row');
        }
        hudDirty = true; save();
      }
    }
  }

  // ---- one ticker ---------------------------------------------------------
  let raf = 0, last = performance.now(), hudT = 0, disposed = false;
  function frame(now) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (window.__bp && window.__bp.active) { // in void city: other street pauses
      if (hud.style.display !== 'none') { hud.style.display = 'none'; toastEl.style.display = 'none'; }
      last = now; return;
    }
    if (hud.style.display === 'none') { hud.style.display = ''; hudDirty = true; }
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    tickBots(dt, now / 1000);
    tickMechanics(dt);
    for (const t of tracers) if (t.line.visible && now > t.until) t.line.visible = false;
    if (toastEl.style.display !== 'none' && now > toastUntil) toastEl.style.display = 'none';
    hudT += dt;
    if (hudDirty || hudT > 0.5) { hudT = 0; drawHud(); }
    saveT += dt;
    if (saveT > 10) { saveT = 0; save(); }
  }
  drawHud();
  raf = requestAnimationFrame(frame);
  toast('🧸 Other street open: LEFT Market Row (money) · RIGHT War Row (corners)');

  const api = {
    state, zones, bots, stalls, zoneAt, onPlayerShoot, interact,
    recruit: actions.recruit, sell: actions.sell,
    buySupply: actions.buy, heal: actions.heal,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', fireHook, true);
      scene.remove(root); hud.remove(); toastEl.remove();
      if (window.__mechanicsStreet === api) delete window.__mechanicsStreet;
    },
  };
  window.__mechanicsStreet = api;
  return api;
}

if (typeof window !== 'undefined') window.initMechanicsStreet = initMechanicsStreet;
export default initMechanicsStreet;
