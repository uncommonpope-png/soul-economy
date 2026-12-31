// =====================================================================
// PINK CLOUD EMPIRE — garage.js  (standalone cars hand 4: garage /
// customize / perf). Isolated module: does NOT touch prototype/.
// Additive only (Pope Dec 30 law): core/assembler includes this file,
// then  try { initGarage(G) } catch (e) { console.error('garage', e) }
// after economy/state exists. Plain browser JS, no imports (same
// contract as guns/gun-store.js).
//
// WHAT IT DOES
//  - Buy / own / store / retrieve / sell cars with game cash
//    (G.state.cash, spent via G.addCash(-n) when present).
//  - Customize per owned car: paint colour + finish (gloss/matte/
//    metallic/pearl/chrome), wheels, neon underglow, window tint.
//    First application charges; re-applying an owned option is free.
//  - Damage / repair (cost scales with car price, partial repair ok).
//  - Persistence: localStorage 'pinkcloud.garage.v1' + serialize /
//    restore / reset. Storage injectable via opts.storage (tests).
//  - Perf: LOD state machine with HYSTERESIS bands + minimum dwell +
//    rate-limited alpha fade, so far cars fade in/out and never
//    flash/pop or flip-flop on a boundary. Instanced parked cars
//    (one InstancedMesh per part: body/cabin/wheels/neon = 4 draws
//    for the whole street). Draw-budget allocator demotes detail
//    farthest-first instead of hiding near cars.
//
// HEADLESS: with no THREE/document the economy + LOD + budget logic
// still runs — that is what garage.test.js exercises in Node.
// EXPOSES: G.garage { catalog, paints, finishes, wheels, neons, tints,
//   buy, sell, store, retrieve, activeCar, ownedCars, customize,
//   customizeQuote, damage, repair, repairQuote, upgradeSlots,
//   buildCarMesh, createParkedField, lodStep, fadeTarget,
//   allocateDraws, serialize, restore, reset, tick, openPanel,
//   closePanel }
// =====================================================================

function initGarage(G, opts) {
  'use strict';
  if (!G) throw new Error('initGarage(G): G required');
  if (G.garage && G.garage._installed) return G.garage;
  opts = opts || {};
  var THREE = G.THREE || null;
  var scene = G.scene || null;
  G.state = G.state || {};
  if (typeof G.state.cash !== 'number') G.state.cash = 250;
  if (!Array.isArray(G.tickers)) G.tickers = [];

  var SAVE_KEY = opts.saveKey || 'pinkcloud.garage.v1';
  var storage = opts.storage || null;
  function store_() {
    if (storage) return storage;
    try { if (typeof localStorage !== 'undefined') return localStorage; } catch (e) {}
    return null;
  }
  function toast(m) { if (G.toast) G.toast(m); }
  function cash() { return Math.round(G.state.cash || 0); }
  function spend(n) { // n>0. Returns false (no charge) if unaffordable.
    n = Math.round(n);
    if (n <= 0) return true;
    if (cash() < n) return false;
    if (G.addCash) G.addCash(-n); else G.state.cash = cash() - n;
    return true;
  }
  function earn(n) {
    n = Math.round(n);
    if (G.addCash) G.addCash(n); else G.state.cash = Math.max(0, cash() + n);
  }

  // ------------------------------------------------------------------
  // CATALOG — original Pink Cloud cars. dims metres (l x w x h).
  // speed/handling/armor 1..10 for driving/AI hands to read.
  // Prices Dec 31 audit fix: entry $500, max $6,000 — every car buyable
  // from kill/loot/Market income (was $800-$18,000, 6 of 8 unreachable).
  // ------------------------------------------------------------------
  var CATALOG = [
    { id: 'pebble',   label: 'Pebble Hatch',   kind: 'hatch',    price: 500,
      speed: 4, handling: 6, armor: 2, seats: 4, dims: [3.6, 1.7, 1.45], paint: 'cloud-white' },
    { id: 'sedan',    label: 'Cloud Sedan',    kind: 'sedan',    price: 900,
      speed: 5, handling: 6, armor: 3, seats: 5, dims: [4.6, 1.8, 1.45], paint: 'soul-pink' },
    { id: 'pickup',   label: 'Block Pickup',   kind: 'truck',    price: 1400,
      speed: 5, handling: 4, armor: 6, seats: 5, dims: [5.2, 2.0, 1.9],  paint: 'teal-222' },
    { id: 'lowrider', label: 'Velvet Lowrider',kind: 'lowrider', price: 2200,
      speed: 5, handling: 5, armor: 3, seats: 4, dims: [5.0, 1.9, 1.3],  paint: 'velvet-plum' },
    { id: 'muscle',   label: 'Soul Muscle',    kind: 'muscle',   price: 3000,
      speed: 8, handling: 5, armor: 4, seats: 4, dims: [4.8, 1.9, 1.35], paint: 'blood-red' },
    { id: 'crown',    label: 'Crown SUV',      kind: 'suv',      price: 3800,
      speed: 6, handling: 5, armor: 8, seats: 7, dims: [4.9, 2.0, 1.85], paint: 'midnight' },
    { id: 'neon',     label: 'Neon Coupe',     kind: 'sport',    price: 4800,
      speed: 9, handling: 9, armor: 3, seats: 2, dims: [4.4, 1.9, 1.25], paint: 'soul-pink' },
    { id: 'godhand',  label: 'Godhand GT',     kind: 'super',    price: 6000,
      speed: 10, handling: 8, armor: 5, seats: 2, dims: [4.6, 2.0, 1.15], paint: 'crown-gold' }
  ];
  var PAINTS = [
    { id: 'cloud-white', label: 'Cloud White', hex: 0xf2f0ea, price: 150 },
    { id: 'soul-pink',   label: 'Soul Pink',   hex: 0xff5fa2, price: 150 },
    { id: 'teal-222',    label: '222 Teal',    hex: 0x14c8c0, price: 150 },
    { id: 'velvet-plum', label: 'Velvet Plum', hex: 0x5b2a6e, price: 200 },
    { id: 'blood-red',   label: 'Blood Red',   hex: 0xb01020, price: 200 },
    { id: 'midnight',    label: 'Midnight',    hex: 0x14161f, price: 200 },
    { id: 'crown-gold',  label: 'Crown Gold',  hex: 0xd8a820, price: 450 },
    { id: 'mint',        label: 'Mint Money',  hex: 0x7fe0a8, price: 250 },
    { id: 'sunset',      label: 'Sunset',      hex: 0xff7a30, price: 250 },
    { id: 'sky',         label: 'Sky',         hex: 0x4a90e2, price: 150 }
  ];
  // finish: roughness/metalness feed buildCarMesh materials directly.
  var FINISHES = [
    { id: 'gloss',    label: 'Gloss',    price: 0,    roughness: 0.35, metalness: 0.1 },
    { id: 'matte',    label: 'Matte',    price: 250,  roughness: 0.9,  metalness: 0.0 },
    { id: 'metallic', label: 'Metallic', price: 400,  roughness: 0.3,  metalness: 0.7 },
    { id: 'pearl',    label: 'Pearl',    price: 650,  roughness: 0.18, metalness: 0.35 },
    { id: 'chrome',   label: 'Chrome',   price: 1200, roughness: 0.05, metalness: 1.0 }
  ];
  var WHEELS = [
    { id: 'stock',        label: 'Stock',        price: 0,    hex: 0x22242a, rim: 0x8a8f99 },
    { id: 'black-steel',  label: 'Black Steel',  price: 350,  hex: 0x101114, rim: 0x2a2c31 },
    { id: 'chrome-spoke', label: 'Chrome Spoke', price: 600,  hex: 0x1a1b1f, rim: 0xe8ecf2 },
    { id: 'gold-wire',    label: 'Gold Wire',    price: 900,  hex: 0x1a1b1f, rim: 0xd8a820 },
    { id: 'neon-rim',     label: 'Neon Rim',     price: 1100, hex: 0x14151a, rim: 0xff5fa2 }
  ];
  var NEONS = [
    { id: 'none',       label: 'No Neon',    price: 0,   hex: 0x000000 },
    { id: 'soul-222',   label: 'Soul 222 Pink', price: 400, hex: 0xff2e88 },
    { id: 'teal-glow',  label: 'Teal Glow',  price: 400, hex: 0x14ffe0 },
    { id: 'plum-glow',  label: 'Plum Glow',  price: 450, hex: 0xa040ff },
    { id: 'gold-glow',  label: 'Gold Glow',  price: 500, hex: 0xffc020 }
  ];
  var TINTS = [
    { id: 'clear',  label: 'Clear',  price: 0,   opacity: 0.25 },
    { id: 'light',  label: 'Light',  price: 100, opacity: 0.45 },
    { id: 'medium', label: 'Medium', price: 200, opacity: 0.62 },
    { id: 'dark',   label: 'Dark',   price: 350, opacity: 0.78 },
    { id: 'limo',   label: 'Limo',   price: 500, opacity: 0.92 }
  ];
  var OPTIONS = { paint: PAINTS, finish: FINISHES, wheels: WHEELS, neon: NEONS, tint: TINTS };
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function model(id) { return byId(CATALOG, id); }

  // ------------------------------------------------------------------
  // STATE + PERSISTENCE
  // ------------------------------------------------------------------
  function freshState() {
    return { v: 1, cars: {}, order: [], activeUid: null, nextUid: 1,
             slots: opts.slots || 6, slotLevel: 0 };
  }
  var S = freshState();
  function persist() {
    var st = store_(); if (!st) return;
    try { st.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
  }
  function validInstance(c) {
    return c && typeof c === 'object' && model(c.modelId) &&
      byId(PAINTS, c.paint) && byId(FINISHES, c.finish) &&
      byId(WHEELS, c.wheels) && byId(NEONS, c.neon) && byId(TINTS, c.tint);
  }
  function restore(data) {
    if (data == null) {
      var st = store_(); if (!st) return false;
      try { data = JSON.parse(st.getItem(SAVE_KEY) || 'null'); } catch (e) { return false; }
    }
    if (!data || typeof data !== 'object' || !data.cars) return false;
    var next = freshState();
    next.slots = Math.max(1, Math.min(20, data.slots | 0 || next.slots));
    next.slotLevel = Math.max(0, data.slotLevel | 0);
    next.nextUid = Math.max(1, data.nextUid | 0);
    var order = Array.isArray(data.order) ? data.order : Object.keys(data.cars);
    order.forEach(function (uid) {
      var c = data.cars[uid];
      if (!validInstance(c)) return; // drop corrupt/unknown, keep the rest
      c.uid = uid;
      c.health = Math.max(0, Math.min(100, +c.health || 0));
      c.stored = c.stored !== false;
      c.ownedOpts = c.ownedOpts || {};
      Object.keys(OPTIONS).forEach(function (k) {
        if (!Array.isArray(c.ownedOpts[k])) c.ownedOpts[k] = [];
        var cur = c[k === 'wheels' ? 'wheels' : k];
        if (c.ownedOpts[k].indexOf(cur) < 0) c.ownedOpts[k].push(cur);
      });
      next.cars[uid] = c; next.order.push(uid);
    });
    next.activeUid = (data.activeUid && next.cars[data.activeUid]) ? data.activeUid : null;
    if (next.activeUid) next.cars[next.activeUid].stored = false;
    S = next;
    return true;
  }
  restore(null);

  // ------------------------------------------------------------------
  // BUY / OWN / STORE / SELL
  // ------------------------------------------------------------------
  function ownedCars() { return S.order.map(function (u) { return S.cars[u]; }); }
  function getCar(uid) { return S.cars[uid] || null; }
  function activeCar() { return S.activeUid ? S.cars[S.activeUid] : null; }

  function buy(modelId) {
    var m = model(modelId);
    if (!m) { toast('No such car'); return null; }
    if (S.order.length >= S.slots) { toast('Garage full — upgrade slots or sell a car'); return null; }
    if (!spend(m.price)) { toast('Need $' + m.price + ' for ' + m.label); return null; }
    var uid = 'car' + (S.nextUid++);
    var c = { uid: uid, modelId: m.id, paint: m.paint, finish: 'gloss',
              wheels: 'stock', neon: 'none', tint: 'clear',
              health: 100, stored: true,
              ownedOpts: { paint: [m.paint], finish: ['gloss'], wheels: ['stock'],
                           neon: ['none'], tint: ['clear'] } };
    S.cars[uid] = c; S.order.push(uid);
    if (!S.activeUid) retrieve(uid); else persist();
    toast(m.label + ' is yours — delivered to the Market Row lot, walk up and DRIVE');
    refreshPanel();
    return c;
  }

  function store(uid) {
    var c = getCar(uid); if (!c) return false;
    c.stored = true;
    if (S.activeUid === uid) S.activeUid = null;
    persist(); refreshPanel();
    return true;
  }
  function retrieve(uid) { // one car out at a time; previous goes back in
    var c = getCar(uid); if (!c) return false;
    if (S.activeUid && S.activeUid !== uid && S.cars[S.activeUid])
      S.cars[S.activeUid].stored = true;
    c.stored = false; S.activeUid = uid;
    persist(); refreshPanel();
    return true;
  }
  function optionsValue(c) {
    var v = 0;
    Object.keys(OPTIONS).forEach(function (k) {
      (c.ownedOpts[k] || []).forEach(function (id) {
        var o = byId(OPTIONS[k], id); if (o) v += o.price;
      });
    });
    return v;
  }
  function sellQuote(uid) {
    var c = getCar(uid); if (!c) return 0;
    // 50% of base + 25% of options, scaled by condition (health).
    var base = model(c.modelId).price * 0.5 + optionsValue(c) * 0.25;
    return Math.round(base * (0.4 + 0.6 * c.health / 100));
  }
  function sell(uid) {
    var c = getCar(uid); if (!c) return false;
    earn(sellQuote(uid));
    if (S.activeUid === uid) S.activeUid = null;
    delete S.cars[uid];
    S.order = S.order.filter(function (u) { return u !== uid; });
    persist(); refreshPanel();
    return true;
  }
  function upgradeSlotsQuote() { return 1000 * (S.slotLevel + 1); }
  function upgradeSlots() {
    if (S.slots >= 20) { toast('Garage at max size'); return false; }
    if (!spend(upgradeSlotsQuote())) { toast('Need $' + upgradeSlotsQuote() + ' to expand'); return false; }
    S.slotLevel++; S.slots = Math.min(20, S.slots + 2);
    persist(); refreshPanel();
    return true;
  }

  // ------------------------------------------------------------------
  // CUSTOMIZE + REPAIR
  // ------------------------------------------------------------------
  function customizeQuote(uid, kind, optionId) {
    var c = getCar(uid), list = OPTIONS[kind];
    if (!c || !list) return null;
    var o = byId(list, optionId); if (!o) return null;
    var owned = (c.ownedOpts[kind] || []).indexOf(optionId) >= 0;
    return { price: owned ? 0 : o.price, owned: owned, current: c[kind] === optionId };
  }
  function customize(uid, kind, optionId) {
    var q = customizeQuote(uid, kind, optionId);
    if (!q) return false;
    if (q.current) return true;
    if (!spend(q.price)) { toast('Need $' + q.price + ' for that ' + kind); return false; }
    var c = getCar(uid);
    if (!q.owned) c.ownedOpts[kind].push(optionId);
    c[kind] = optionId;
    persist(); refreshPanel();
    return true;
  }
  function damage(uid, amount) {
    var c = getCar(uid); if (!c) return false;
    c.health = Math.max(0, Math.min(100, c.health - Math.abs(+amount || 0)));
    persist();
    return c.health;
  }
  function repairPerPoint(c) { return Math.max(2, Math.round(model(c.modelId).price * 0.002)); }
  function repairQuote(uid, points) {
    var c = getCar(uid); if (!c) return null;
    var missing = 100 - c.health;
    var pts = (points == null) ? missing : Math.min(missing, Math.max(0, +points || 0));
    return { points: pts, price: Math.round(pts * repairPerPoint(c)), health: c.health };
  }
  function repair(uid, points) {
    var q = repairQuote(uid, points);
    if (!q) return false;
    if (q.points <= 0) return true; // already clean, no charge
    if (!spend(q.price)) { toast('Need $' + q.price + ' for repairs'); return false; }
    getCar(uid).health = Math.min(100, getCar(uid).health + q.points);
    persist(); refreshPanel();
    return true;
  }

  // ------------------------------------------------------------------
  // PERF — LOD with hysteresis + dwell + rate-limited fade.
  // Bands: near (full detail) / mid (no trim) / far (silhouette,
  // fading) / hidden. Downgrade thresholds are FARTHER than upgrade
  // thresholds, so a car sitting on a boundary cannot flip-flop:
  // it must cross the whole hysteresis gap to change back. A minimum
  // dwell also blocks rapid re-changes. Alpha moves at fadeRate/s
  // toward its target, so even a camera teleport fades instead of
  // popping. Detail draw cost per band feeds the budget allocator.
  // ------------------------------------------------------------------
  var LOD = {
    down: [38, 75, 125],   // near->mid, mid->far, far->hidden (metres)
    up:   [32, 66, 112],   // hidden->far, far->mid, mid->near
    fadeStart: 100, fadeEnd: 125,
    fadeRate: 2.0,         // alpha per second, max
    dwell: 0.35,           // seconds between LOD changes
    cost: { near: 5, mid: 2, far: 1, hidden: 0 }
  };
  var BANDS = ['near', 'mid', 'far', 'hidden'];
  function fadeTarget(dist) {
    if (dist <= LOD.fadeStart) return 1;
    if (dist >= LOD.fadeEnd) return 0;
    var t = (dist - LOD.fadeStart) / (LOD.fadeEnd - LOD.fadeStart);
    return 1 - t * t * (3 - 2 * t); // smoothstep, no hard edge
  }
  // Pure step: state {band, alpha, dwellT} + dist + dt -> mutated state.
  function lodStep(st, dist, dt) {
    dt = Math.max(0, dt || 0);
    st.dwellT = (st.dwellT || 0) + dt;
    var i = BANDS.indexOf(st.band);
    if (i < 0) { i = 3; st.band = 'hidden'; }
    var want = i;
    while (want < 3 && dist > LOD.down[want]) want++;       // move farther
    while (want > 0 && dist < LOD.up[want - 1]) want--;     // move nearer
    if (want !== i && st.dwellT >= LOD.dwell) {
      // One band per dwell window: near->hidden walks through mid/far,
      // fading as it goes, instead of vanishing in one frame.
      i += (want > i ? 1 : -1);
      st.band = BANDS[i];
      st.dwellT = 0;
    }
    var target = (st.band === 'hidden') ? 0 : fadeTarget(dist);
    var maxStep = LOD.fadeRate * dt;
    var d = target - st.alpha;
    st.alpha += Math.max(-maxStep, Math.min(maxStep, d));
    st.alpha = Math.max(0, Math.min(1, st.alpha));
    st.visible = st.alpha > 0.02;
    return st;
  }
  // Draw-budget allocator: items [{dist, band}] + budget (draw calls).
  // Nearest keep full detail; farthest demote band by band until the
  // total fits. Never demotes below 'far' for a visible item (hiding
  // is the fade's job, not the budget's) — if even all-far exceeds
  // budget it reports over:true rather than popping cars out.
  function allocateDraws(items, budget) {
    var sorted = items.slice().sort(function (a, b) { return a.dist - b.dist; });
    sorted.forEach(function (it) { it.granted = it.band; });
    function total() {
      return sorted.reduce(function (s, it) { return s + LOD.cost[it.granted]; }, 0);
    }
    for (var pass = 0; pass < 2 && total() > budget; pass++) {
      for (var j = sorted.length - 1; j >= 0 && total() > budget; j--) {
        var g = sorted[j].granted;
        if (g === 'near') sorted[j].granted = 'mid';
        else if (g === 'mid') sorted[j].granted = 'far';
      }
    }
    return { total: total(), budget: budget, over: total() > budget, items: sorted };
  }

  // ------------------------------------------------------------------
  // INSTANCED PARKED CARS — one InstancedMesh per part, so a street
  // of parked cars costs 4 draw calls total (body/cabin/wheels/neon)
  // no matter how many cars. Per-instance colour carries paint/tint/
  // rim; fade is a per-instance alpha attribute patched into the
  // material (guarded; falls back to colour-lerp toward fog colour).
  // Matrices/colours are rewritten only for cars whose LOD, alpha or
  // transform changed — a settled street costs zero uploads/frame.
  // Headless (no THREE): same LOD/budget bookkeeping, no meshes.
  // ------------------------------------------------------------------
  function createParkedField(fieldOpts) {
    fieldOpts = fieldOpts || {};
    var budget = fieldOpts.budget || 120; // detail-draw budget (see LOD.cost)
    var cars = []; // {x,z,yaw,color,rim,neon,dims, st:{band,alpha,dwellT}, dirty}
    var meshes = null, fadeAttrs = null;

    function add(car) {
      var m = car.modelId ? model(car.modelId) : null;
      var c = {
        x: +car.x || 0, z: +car.z || 0, yaw: +car.yaw || 0,
        dims: car.dims || (m ? m.dims : [4.6, 1.8, 1.45]),
        color: car.color != null ? car.color :
          (car.paint && byId(PAINTS, car.paint) ? byId(PAINTS, car.paint).hex : 0x888888),
        rim: car.rim != null ? car.rim :
          (car.wheels && byId(WHEELS, car.wheels) ? byId(WHEELS, car.wheels).rim : 0x8a8f99),
        neon: car.neonHex != null ? car.neonHex :
          (car.neon && byId(NEONS, car.neon) ? byId(NEONS, car.neon).hex : 0),
        tintOpacity: car.tintOpacity != null ? car.tintOpacity : 0.7,
        st: { band: 'hidden', alpha: 0, dwellT: 99, visible: false },
        dist: Infinity, granted: 'hidden', dirty: true, lastAlpha: -1
      };
      cars.push(c);
      if (meshes) rebuildMeshes();
      return cars.length - 1;
    }
    function patchFade(mat) {
      mat.transparent = true;
      mat.onBeforeCompile = function (sh) {
        sh.vertexShader = 'attribute float aFade; varying float vFade;\n' +
          sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n vFade = aFade;');
        sh.fragmentShader = 'varying float vFade;\n' +
          sh.fragmentShader.replace('#include <dithering_fragment>',
            'gl_FragColor.a *= vFade;\n#include <dithering_fragment>');
      };
      return mat;
    }
    function rebuildMeshes() {
      if (!THREE || !scene) return;
      if (meshes) Object.keys(meshes).forEach(function (k) {
        scene.remove(meshes[k]);
        if (meshes[k].geometry) meshes[k].geometry.dispose();
      });
      var n = Math.max(1, cars.length);
      function part(geo, mat, count) {
        var im = new THREE.InstancedMesh(geo, patchFade(mat), count);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.frustumCulled = false; // instances span the street; LOD culls
        scene.add(im);
        return im;
      }
      meshes = {
        body:   part(new THREE.BoxGeometry(1, 1, 1),
                     new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 }), n),
        cabin:  part(new THREE.BoxGeometry(1, 1, 1),
                     new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.4 }), n),
        wheels: part(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12),
                     new THREE.MeshStandardMaterial({ roughness: 0.8 }), n * 4),
        neon:   part(new THREE.PlaneGeometry(1, 1),
                     new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending,
                       depthWrite: false, side: THREE.DoubleSide }), n)
      };
      fadeAttrs = {};
      Object.keys(meshes).forEach(function (k) {
        var count = meshes[k].count;
        var arr = new Float32Array(count);
        var attr = new THREE.InstancedBufferAttribute(arr, 1);
        attr.setUsage(THREE.DynamicDrawUsage);
        meshes[k].geometry.setAttribute('aFade', attr);
        fadeAttrs[k] = attr;
      });
      cars.forEach(function (c) { c.dirty = true; });
    }
    if (THREE && scene && fieldOpts.build !== false) rebuildMeshes();

    var _m = null, _q = null, _e = null, _p = null, _s = null, _col = null;
    function writeInstance(i, c) {
      if (!meshes) return;
      if (!_m) { _m = new THREE.Matrix4(); _q = new THREE.Quaternion();
                 _e = new THREE.Euler(); _p = new THREE.Vector3();
                 _s = new THREE.Vector3(); _col = new THREE.Color(); }
      var L = c.dims[0], W = c.dims[1], H = c.dims[2];
      var vis = c.st.visible ? 1 : 0;
      var detail = c.granted; // near: all parts; mid: no neon; far: body only
      function set(mesh, idx, x, y, z, sx, sy, sz, rx, rz, hex, alpha) {
        _e.set(rx || 0, c.yaw, rz || 0); _q.setFromEuler(_e);
        _p.set(x, y, z); _s.set(sx * vis, sy * vis, sz * vis);
        _m.compose(_p, _q, _s);
        mesh.setMatrixAt(idx, _m);
        if (hex != null && mesh.setColorAt) mesh.setColorAt(idx, _col.setHex(hex));
        var key = mesh === meshes.body ? 'body' : mesh === meshes.cabin ? 'cabin' :
                  mesh === meshes.wheels ? 'wheels' : 'neon';
        fadeAttrs[key].array[idx] = alpha;
      }
      var cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
      function at(dx, dz) { return [c.x + dx * cos - dz * sin, c.z + dx * sin + dz * cos]; }
      var a = c.st.alpha;
      set(meshes.body, i, c.x, H * 0.32, c.z, W, H * 0.55, L, 0, 0, c.color, a);
      var cab = at(0, -L * 0.05);
      set(meshes.cabin, i, cab[0], H * 0.78, cab[1], W * 0.86, H * 0.42, L * 0.48,
          0, 0, 0x10131c, detail === 'far' ? 0 : a);
      var wz = L * 0.32, wx = W * 0.46;
      [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(function (w, k) {
        var p = at(w[0], w[1]);
        set(meshes.wheels, i * 4 + k, p[0], 0.34, p[1], 1, 1, 1,
            0, Math.PI / 2, c.rim, detail === 'far' ? 0 : a);
      });
      set(meshes.neon, i, c.x, 0.06, c.z, W * 1.25, L * 1.1, 1,
          -Math.PI / 2, 0, c.neon, (detail === 'near' && c.neon) ? a * 0.55 : 0);
    }

    function update(camX, camZ, dt) {
      var items = cars.map(function (c) {
        c.dist = Math.hypot(c.x - camX, c.z - camZ);
        lodStep(c.st, c.dist, dt);
        return { dist: c.dist, band: c.st.band, car: c };
      });
      var alloc = allocateDraws(items, budget);
      alloc.items.forEach(function (it) { it.car.granted = it.granted; });
      var writes = 0, counts = { near: 0, mid: 0, far: 0, hidden: 0 };
      cars.forEach(function (c, i) {
        counts[c.st.band]++;
        var alphaMoved = Math.abs(c.st.alpha - c.lastAlpha) > 0.004;
        if (c.dirty || alphaMoved || c.granted !== c.lastGranted) {
          writeInstance(i, c); writes++;
          c.dirty = false; c.lastAlpha = c.st.alpha; c.lastGranted = c.granted;
        }
      });
      if (meshes && writes) {
        Object.keys(meshes).forEach(function (k) {
          meshes[k].instanceMatrix.needsUpdate = true;
          if (meshes[k].instanceColor) meshes[k].instanceColor.needsUpdate = true;
          fadeAttrs[k].needsUpdate = true;
        });
      }
      var anyVisible = counts.near + counts.mid + counts.far > 0;
      return { counts: counts, writes: writes,
               detailDraws: alloc.total, budget: budget, over: alloc.over,
               // Instanced reality: 4 draws for the whole field.
               drawCalls: (meshes && anyVisible) ? 4 : 0,
               cars: cars.length };
    }
    return { add: add, update: update, cars: cars,
             meshes: function () { return meshes; },
             setBudget: function (b) { budget = Math.max(0, b | 0); } };
  }

  // ------------------------------------------------------------------
  // BUILD ONE CAR (active/hero car) — procedural, customization applied:
  // paint+finish material, tint opacity, wheel rim colour, neon glow
  // plane. Driving hands position/rotate the returned group.
  // ------------------------------------------------------------------
  function buildCarMesh(car) {
    if (!THREE) return null;
    var m = model(car.modelId) || CATALOG[1];
    var paint = byId(PAINTS, car.paint) || PAINTS[0];
    var finish = byId(FINISHES, car.finish) || FINISHES[0];
    var wheel = byId(WHEELS, car.wheels) || WHEELS[0];
    var neon = byId(NEONS, car.neon) || NEONS[0];
    var tint = byId(TINTS, car.tint) || TINTS[0];
    var L = m.dims[0], W = m.dims[1], H = m.dims[2];
    var g = new THREE.Group();
    g.name = 'garage-car-' + (car.uid || car.modelId);
    var bodyMat = new THREE.MeshStandardMaterial({ color: paint.hex,
      roughness: finish.roughness, metalness: finish.metalness });
    var body = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.55, L), bodyMat);
    body.position.set(0, H * 0.32, 0); body.name = 'body'; g.add(body);
    var cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, H * 0.42, L * 0.48),
      new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.15,
        metalness: 0.4, transparent: true, opacity: tint.opacity }));
    cabin.position.set(0, H * 0.78, -L * 0.05); cabin.name = 'cabin'; g.add(cabin);
    var tyreMat = new THREE.MeshStandardMaterial({ color: wheel.hex, roughness: 0.9 });
    var rimMat = new THREE.MeshStandardMaterial({ color: wheel.rim,
      roughness: 0.3, metalness: 0.8 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s, k) {
      var w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), tyreMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(s[0] * W * 0.46, 0.34, s[1] * L * 0.32);
      w.name = 'wheel' + k; g.add(w);
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.copy(w.position); rim.name = 'rim' + k; g.add(rim);
    });
    if (neon.id !== 'none') {
      var glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.3, L * 1.12),
        new THREE.MeshBasicMaterial({ color: neon.hex, transparent: true,
          opacity: 0.5, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide }));
      glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.06, 0);
      glow.name = 'neon'; g.add(glow);
    }
    g.userData = g.userData || {}; g.userData.car = car;
    return g;
  }

  // ------------------------------------------------------------------
  // PANEL (DOM, guarded) — phone-first, big tap targets. Buy list +
  // owned cars with store/retrieve/repair/sell + customize cycles.
  // ------------------------------------------------------------------
  var panel = null;
  function refreshPanel() { if (panel) renderPanel(); }
  function btn(label, fn) {
    var b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'display:block;width:100%;min-height:48px;margin:4px 0;' +
      'font-size:17px;font-weight:700;border-radius:10px;border:2px solid #14c8c0;' +
      'background:#1b1030;color:#fff;text-align:left;padding:8px 12px';
    b.onclick = fn;
    return b;
  }
  function renderPanel() {
    if (!panel) return;
    panel.innerHTML = '';
    var h = document.createElement('div');
    h.textContent = 'PINK CLOUD GARAGE — $' + cash() +
      ' · ' + S.order.length + '/' + S.slots + ' slots';
    h.style.cssText = 'font-size:20px;font-weight:800;color:#ff5fa2;margin-bottom:8px';
    panel.appendChild(h);
    CATALOG.forEach(function (m) {
      panel.appendChild(btn('Buy ' + m.label + ' — $' + m.price +
        ' (spd ' + m.speed + ' hnd ' + m.handling + ' arm ' + m.armor + ')',
        function () { buy(m.id); }));
    });
    ownedCars().forEach(function (c) {
      var m = model(c.modelId);
      var head = document.createElement('div');
      head.textContent = m.label + ' · health ' + Math.round(c.health) + '%' +
        (S.activeUid === c.uid ? ' · OUT' : ' · stored') +
        ' · ' + c.paint + '/' + c.finish + '/' + c.wheels + '/' + c.neon + '/' + c.tint;
      head.style.cssText = 'font-size:17px;font-weight:800;color:#14c8c0;margin:12px 0 4px';
      panel.appendChild(head);
      panel.appendChild(btn(S.activeUid === c.uid ? 'Store it' : 'Take it out',
        function () { S.activeUid === c.uid ? store(c.uid) : retrieve(c.uid); }));
      ['paint', 'finish', 'wheels', 'neon', 'tint'].forEach(function (kind) {
        var list = OPTIONS[kind];
        var idx = list.findIndex(function (o) { return o.id === c[kind]; });
        var next = list[(idx + 1) % list.length];
        var q = customizeQuote(c.uid, kind, next.id);
        panel.appendChild(btn(kind + ': ' + c[kind] + ' → ' + next.label +
          (q.price ? ' ($' + q.price + ')' : ' (owned)'),
          function () { customize(c.uid, kind, next.id); }));
      });
      var rq = repairQuote(c.uid);
      if (rq.points > 0) panel.appendChild(btn('Repair to 100% — $' + rq.price,
        function () { repair(c.uid); }));
      panel.appendChild(btn('Sell — $' + sellQuote(c.uid), function () { sell(c.uid); }));
    });
    if (S.slots < 20) panel.appendChild(btn('Expand garage +2 slots — $' +
      upgradeSlotsQuote(), function () { upgradeSlots(); }));
    panel.appendChild(btn('Close', closePanel));
  }
  function openPanel() {
    if (typeof document === 'undefined') return false;
    if (!panel) {
      panel = document.createElement('div');
      panel.style.cssText = 'position:fixed;inset:auto 0 0 0;max-height:82vh;' +
        'overflow:auto;background:rgba(12,6,24,.96);padding:16px;z-index:9999;' +
        'border-top:3px solid #ff5fa2;font-family:system-ui,sans-serif';
      document.body.appendChild(panel);
    }
    panel.style.display = 'block';
    renderPanel();
    return true;
  }
  function closePanel() { if (panel) panel.style.display = 'none'; }

  // Proximity prompt at the garage door (opts.door {x,z,r}); E / tap
  // handling stays with core input — we only surface the prompt.
  var door = opts.door || null;
  function tick(dt) {
    if (!door || !G.playerPos || !G.setPrompt) return;
    var p = G.playerPos();
    var d = Math.hypot(p.x - door.x, p.z - door.z);
    if (d < (door.r || 4)) G.setPrompt('Garage — open to buy / customize / repair');
  }
  G.tickers.push(tick);

  var api = {
    _installed: true,
    catalog: CATALOG, paints: PAINTS, finishes: FINISHES, wheels: WHEELS,
    neons: NEONS, tints: TINTS, options: OPTIONS, lod: LOD,
    buy: buy, sell: sell, sellQuote: sellQuote, store: store,
    retrieve: retrieve, activeCar: activeCar, ownedCars: ownedCars,
    getCar: getCar, customize: customize, customizeQuote: customizeQuote,
    damage: damage, repair: repair, repairQuote: repairQuote,
    upgradeSlots: upgradeSlots, upgradeSlotsQuote: upgradeSlotsQuote,
    slots: function () { return S.slots; },
    buildCarMesh: buildCarMesh, createParkedField: createParkedField,
    lodStep: lodStep, fadeTarget: fadeTarget, allocateDraws: allocateDraws,
    openPanel: openPanel, closePanel: closePanel, tick: tick,
    serialize: function () { return JSON.parse(JSON.stringify(S)); },
    restore: function (data) { var ok = restore(data); if (ok) { persist(); refreshPanel(); } return ok; },
    reset: function () {
      S = freshState();
      var st = store_(); if (st) try { st.removeItem(SAVE_KEY); } catch (e) {}
      refreshPanel();
    }
  };
  G.garage = api;
  return api;
}

if (typeof window !== 'undefined') window.initGarage = initGarage;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { initGarage: initGarage };
}
