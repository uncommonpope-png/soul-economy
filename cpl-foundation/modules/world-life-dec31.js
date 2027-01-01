// modules/world-life-dec31.js — Pope Dec 31 2026 fix wave (helper 2 of 4).
// Additive world life for CPL foundation: walk-up gun counter, Market Row
// workers + shoppers + stall buy/sell, Pink safe-space sign/ring, real
// detailed cars (parked + driving loop, enterable), small objective HUD.
// NO ecosystem simulation (Gemini's lane). Edits nothing else; coordinator
// hooks installWorldLife({THREE,scene,camera,renderer,player}) in index.
//
// World facts inspected 2026-12-31 (grep, not guessed):
//  - Pink footprint x[-30,30] z[-37,19]; index safe rect |x|<16, z(-38,20)
//    re-asserted every 600ms -> SAFE below matches it exactly (no fight).
//  - Market Row: stores x[-56,-28,0,28,56] z=49, fronts face -z (Pink),
//    slab z[41,57]. Stalls sit on the slab edge z~40.8 in front of stores.
//  - Spawn (0,.9,165), walk north: Market z49 -> gun counter z33 -> Pink z19.
//  - Wallet: window.__cplWallet {get,spend(amount,reason)->bool,add,canAfford}.
//  - Equip: window.__equipGun(id) / __playableApp.equipGun / __playable.equipGun
//    (playable-game.js:274,1471). Kills: __playable.state.kills.
//  - Ammo: window.__ammo.loot(rounds) feeds reserve (ammo-foundation.js:100).
//  - Tick: window.__cplRegisterTick(name,fn(dt)) else own rAF.
//  - Rig GLBs: assets/rigs/*.glb via GLTFLoader+SkeletonUtils clone,
//    scaleBodyTo 1.78 (playable-game.js:682) — same pattern copied here.
//  - NO car GLBs exist in repo (find *.glb: guns/heroes/rigs only;
//    modules/cars/ is JS) -> detailed built cars (body/cabin/wheels/lights/
//    bumpers/spoiler), never a single box.

const GUN_X = 21, GUN_Z = 33;                 // counter, south of Pink exit
const SAFE = { minX: -16, maxX: 16, minZ: -38, maxZ: 20 };
const STORE_XS = [-56, -28, 0, 28, 56];       // market-row.js ROW_Z=49
const STALL_Z = 40.8;

// Fallback catalog = gun-store-exact.js CATALOG prices (read 2026-12-31).
const GUN_FALLBACK = [
  { id: 'glock', label: 'Glock', price: 0 }, { id: 'beretta', label: 'Beretta', price: 250 },
  { id: 'vector', label: 'Vector', price: 300 }, { id: 'tec9', label: 'Tec-9', price: 400 },
  { id: 'shotgun', label: 'Shotgun', price: 450 }, { id: 'revolver', label: '.357 Revolver', price: 550 },
  { id: 'mp5', label: 'MP5', price: 650 }, { id: 'scar', label: 'SCAR', price: 1100 },
  { id: 'fal', label: 'FAL', price: 1300 }, { id: 'gold-1911', label: 'Gold 1911', price: 1500 },
  { id: 'lmg', label: 'LMG', price: 1800 },
];
const AMMO_BOXES = [
  { id: '9mm', label: '9mm box', rounds: 60, price: 30 },
  { id: '12ga', label: '12ga shells', rounds: 24, price: 35 },
  { id: '556', label: '5.56 box', rounds: 60, price: 60 },
  { id: '762', label: '7.62 box', rounds: 50, price: 75 },
];
const STALLS = [
  { x: -56, name: 'BAPPLE', worker: 'Mina', rig: 'crowd_spectator_woman_pink_tshirt', color: 0x00e5ff,
    goods: [['Phone case', 25], ['Charger cable', 15], ['Earbuds', 60], ['222 Phone', 220]] },
  { x: -28, name: '222 THREADS', worker: 'Dre', rig: 'crowd_spectator_man_red_shirt_cap', color: 0xff2e9a,
    goods: [['Tee', 30], ['Hoodie', 75], ['Sneakers', 120], ['Soul jacket', 260]] },
  { x: -14, name: 'SOUL SNACKS', worker: 'Rosa', rig: 'crowd_spectator_old_woman_headscarf', color: 0xffd23f,
    goods: [['Soul soda', 5], ['Hot plate', 18], ['Plush cookie', 8], ['Family tray', 45]] },
  { x: 0, name: 'BETTY PLUSH', worker: 'Keema', rig: 'crowd_spectator_woman_purple_jacket', color: 0xff77cc,
    goods: [['Keychain', 100], ['Plushie', 400], ['Purse', 800], ['Book bag', 650]] },
  { x: 28, name: '222 JEWELRY', worker: 'Goldie', rig: 'crowd_spectator_man_navy_suit_tie', color: 0xffd700,
    goods: [['Chain', 350], ['Grillz', 500], ['God Crown piece', 999]] },
  { x: 56, name: 'SOUL SUPPLY', worker: 'Tank', rig: 'crowd_worker_man_light_blue_shirt', color: 0x2ee6c8,
    goods: [['Supply crate', 90], ['Med kit', 40], ['Armor plate', 150], ['Fuel can', 35]] },
];
const SHOPPERS = [
  { name: 'Shopper Jay', rig: 'crowd_spectator_man_blue_tshirt', lane: 37.6, x: -48, dir: 1, speed: 1.7 },
  { name: 'Shopper Liv', rig: 'crowd_spectator_woman_green_polo', lane: 38.6, x: 34, dir: -1, speed: 1.5 },
  { name: 'Shopper Old Ben', rig: 'crowd_spectator_old_man_straw_hat', lane: 37.6, x: 8, dir: -1, speed: 1.1 },
  { name: 'Shopper Ana', rig: 'crowd_mechanic_woman_orange_overalls', lane: 38.6, x: -20, dir: 1, speed: 1.9 },
];

export function installWorldLife(ctx) {
  const { THREE, scene, camera, player } = ctx || {};
  if (!THREE || !scene || !player) return null;
  if (window.__worldLifeInstalled) return window.__worldLifeInstalled;
  const root = new THREE.Group(); root.name = 'world-life-dec31'; scene.add(root);
  const logErr = (s, e) => { try { if (window.__cplLogError) window.__cplLogError('world-life:' + s, e); else console.warn('[world-life:' + s + ']', e); } catch (_) {} };
  const assetBase = new URL('../assets/', import.meta.url).href;

  // ---------- persistent owned / inventory ----------
  let saved = { guns: ['glock'], ammo: 0, goods: {}, drove: false };
  try { Object.assign(saved, JSON.parse(localStorage.getItem('cpl-worldlife-v1') || '{}')); } catch (e) { logErr('load', e); }
  if (!Array.isArray(saved.guns) || !saved.guns.includes('glock')) saved.guns = ['glock', ...(saved.guns || [])];
  const persist = () => { try { localStorage.setItem('cpl-worldlife-v1', JSON.stringify(saved)); } catch (e) { logErr('save', e); } };

  // ---------- wallet (unified; local fallback only if engine absent) ----------
  let localCash = 222;
  const wallet = () => window.__cplWallet || null;
  const cash = () => { const w = wallet(); return w ? w.get() : localCash; };
  const spend = (n, why) => { const w = wallet(); if (w) return w.spend(n, why); if (localCash < n) return false; localCash -= n; return true; };
  const earn = (n, why) => { const w = wallet(); if (w) w.add(n, why); else localCash += n; };

  // ---------- DOM: toast, prompt, panel, objective, drive pad ----------
  const html = document.documentElement;
  const mk = (css, parent) => { const d = document.createElement('div'); d.style.cssText = css; (parent || html).appendChild(d); return d; };
  const toastEl = mk('position:fixed;left:50%;top:118px;transform:translateX(-50%);z-index:10025;background:rgba(10,4,24,.92);border:2px solid #2ee6c8;border-radius:14px;padding:10px 16px;color:#fff;font:800 16px system-ui;pointer-events:none;opacity:0;transition:opacity .25s;max-width:92vw;text-align:center');
  let toastT = null;
  const toast = (t, ms = 3400) => { toastEl.textContent = t; toastEl.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => toastEl.style.opacity = 0, ms); };
  const promptBtn = document.createElement('button');
  promptBtn.style.cssText = 'position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:10026;display:none;min-height:56px;padding:12px 22px;border-radius:16px;border:3px solid #ffd23f;background:rgba(40,6,32,.94);color:#fff;font:900 17px system-ui;cursor:pointer;box-shadow:0 4px 22px rgba(0,0,0,.5)';
  html.appendChild(promptBtn);
  const panel = mk('position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10027;display:none;width:min(430px,94vw);max-height:82vh;overflow:auto;background:rgba(12,4,26,.97);border:3px solid #ff2e9a;border-radius:18px;padding:16px;box-sizing:border-box;color:#fff;font-family:system-ui');
  const objective = mk('position:fixed;left:10px;top:10px;z-index:10024;max-width:min(300px,62vw);background:rgba(10,4,24,.82);border:2px solid #ff77cc;border-radius:14px;padding:9px 12px;color:#fff;font:800 14px/1.35 system-ui');
  const drivePad = mk('position:fixed;right:12px;bottom:118px;z-index:10026;display:none;gap:8px;flex-direction:column;align-items:center');
  const padBtn = (label, code) => {
    const b = document.createElement('button'); b.textContent = label;
    b.style.cssText = 'width:62px;height:56px;border-radius:14px;border:3px solid #2ee6c8;background:rgba(6,30,34,.92);color:#fff;font:900 20px system-ui;cursor:pointer;touch-action:none';
    const on = e => { e.preventDefault(); keys[code] = true; }, off = e => { e.preventDefault(); keys[code] = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    return b;
  };
  const padRow = mk('display:flex;gap:8px', drivePad);
  // (buttons appended after keys defined below)

  // ---------- 3D helpers ----------
  const matCache = new Map();
  const mat = (color, o = {}) => {
    const k = color + '|' + (o.rough ?? .65) + '|' + (o.metal ?? 0) + '|' + (o.emissive ?? 0) + '|' + (o.opacity ?? 1);
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({
      color, roughness: o.rough ?? .65, metalness: o.metal ?? 0,
      emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? .5,
      transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1 }));
    return matCache.get(k);
  };
  const box = (parent, x, y, z, w, h, d, color, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || mat(color, o));
    m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = o.shadow !== false; m.receiveShadow = true; parent.add(m); return m;
  };
  const cyl = (parent, x, y, z, rt, rb, h, color, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 14), o.mat || mat(color, o));
    m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = true; parent.add(m); return m;
  };
  function signPlane(text, sub, w, h, fg = '#ffd23f', bg = '#12041f') {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w);
    const cx = cv.getContext('2d'); cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height);
    cx.strokeStyle = fg; cx.lineWidth = 10; cx.strokeRect(8, 8, cv.width - 16, cv.height - 16);
    cx.textAlign = 'center'; cx.fillStyle = fg;
    cx.font = '900 ' + (sub ? 92 : 110) + 'px system-ui';
    cx.fillText(text, cv.width / 2, sub ? cv.height / 2 - 6 : cv.height / 2 + 38);
    if (sub) { cx.font = '800 52px system-ui'; cx.fillStyle = '#fff'; cx.fillText(sub, cv.width / 2, cv.height / 2 + 66); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
    return m;
  }
  function nameTag(text, color = '#fff') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    const cx = cv.getContext('2d'); cx.fillStyle = 'rgba(8,2,18,.78)';
    cx.beginPath(); cx.roundRect(6, 14, 500, 68, 18); cx.fill();
    cx.font = '900 44px system-ui'; cx.textAlign = 'center'; cx.fillStyle = color;
    cx.fillText(text, 256, 62);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
    sp.scale.set(1.9, .36, 1); sp.position.y = 2.25; sp.renderOrder = 9; return sp;
  }
  const addCollider = (x, z, w, d, kind) => { try { if (Array.isArray(window.__colliders)) window.__colliders.push({ x, z, w, d, kind }); } catch (e) { logErr('collider', e); } };

  // ---------- NPC bodies: articulated fallback -> real rig GLB swap ----------
  const npcs = []; // {group, mixer, phase, kind, ...}
  function figureBody(shirt, pants, skin) {
    const g = new THREE.Group(); const parts = {};
    const torso = cyl(g, 0, 1.18, 0, .21, .26, .72, shirt); torso.scale.z = .72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.17, 16, 12), mat(skin, { rough: .55 }));
    head.position.y = 1.72; head.castShadow = true; g.add(head);
    const cap = cyl(g, 0, 1.86, 0, .18, .19, .09, shirt); cap.scale.z = .9;
    box(g, 0, 1.82, .2, .3, .035, .16, shirt); // cap brim
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * .3, 1.46, 0); g.add(arm);
      cyl(arm, 0, -.26, 0, .07, .06, .52, shirt);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), mat(skin)); hand.position.y = -.56; arm.add(hand);
      const leg = new THREE.Group(); leg.position.set(s * .13, .84, 0); g.add(leg);
      cyl(leg, 0, -.38, 0, .09, .075, .76, pants);
      box(leg, 0, -.8, .06, .14, .08, .3, 0x181820); // shoe
      parts[s < 0 ? 'armL' : 'armR'] = arm; parts[s < 0 ? 'legL' : 'legR'] = leg;
    }
    g.userData.parts = parts; return g;
  }
  let loaderP = null;
  const getLoader = () => loaderP || (loaderP = Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/utils/SkeletonUtils.js'),
  ]).then(([a, b]) => ({ loader: new a.GLTFLoader(), SkeletonUtils: b })));
  const rigCache = new Map();
  function loadRig(id) {
    if (!rigCache.has(id)) rigCache.set(id, getLoader().then(({ loader }) =>
      new Promise((res, rej) => loader.load(assetBase + 'rigs/' + id + '.glb', res, undefined, rej))));
    return rigCache.get(id);
  }
  function scaleBodyTo(body, targetH) { // copied pattern: playable-game.js:682
    const b = new THREE.Box3().setFromObject(body), h = b.max.y - b.min.y;
    if (h > 0) body.scale.multiplyScalar(targetH / h);
    const b2 = new THREE.Box3().setFromObject(body); body.position.y -= b2.min.y;
  }
  function makeNPC({ name, rig, x, z, ry = 0, shirt = 0xff2e9a, kind = 'worker', tagColor }) {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = ry;
    const fallback = figureBody(shirt, 0x23233a, 0x8a5a3b); group.add(fallback);
    group.add(nameTag(name, tagColor || '#ffd7ea'));
    root.add(group);
    const npc = { name, group, fallback, mixer: null, parts: fallback.userData.parts,
      phase: Math.random() * 6.28, kind, baseY: 0, real: false, x, z };
    npcs.push(npc);
    loadRig(rig).then(async gltf => {
      const { SkeletonUtils } = await getLoader();
      const body = SkeletonUtils.clone(gltf.scene);
      body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      group.add(body); scaleBodyTo(body, 1.76);
      group.remove(fallback); npc.fallback = null; npc.parts = null; npc.real = true;
      const clips = gltf.animations || [];
      if (clips.length) {
        npc.mixer = new THREE.AnimationMixer(body);
        const pick = re => clips.find(c => re.test(c.name)) || clips[0];
        npc.idleClip = pick(/idle|parado|movement/i); npc.walkClip = pick(/walk|andar|movement/i);
        npc.action = npc.mixer.clipAction(kind === 'shopper' ? npc.walkClip : npc.idleClip);
        npc.action.play();
      }
    }).catch(e => logErr('rig:' + rig, e)); // fallback figure stays, never crash
    return npc;
  }

  // ---------- 1. GUN STORE counter (21,33), front faces +z (spawn side) ----------
  try {
    const g = new THREE.Group(); g.position.set(GUN_X, 0, GUN_Z); root.add(g);
    box(g, 0, .06, 0, 9, .12, 6.4, 0x1c0b2e);                       // pad
    box(g, 0, .55, .9, 6.4, 1.1, 1.1, 0x2a123f);                    // counter body
    box(g, 0, 1.16, .9, 6.8, .12, 1.4, 0xff2e9a, { emissive: 0xff2e9a, ei: .35 }); // counter top
    const glass = box(g, 0, 1.62, .9, 6.2, .8, 1.05, 0x9fe8ff, { opacity: .28, rough: .1, metal: .2 });
    glass.castShadow = false;
    for (let i = 0; i < 5; i++) { // display guns in case: barrel+body+grip
      const dx = -2.4 + i * 1.2, dg = new THREE.Group(); dg.position.set(dx, 1.45, .9); dg.rotation.y = .5; g.add(dg);
      box(dg, 0, 0, 0, .09, .13, .62, 0x1c1e24, { metal: .8, rough: .35 });
      cyl(dg, 0, .03, .45, .025, .025, .3, 0x33363f, { rx: Math.PI / 2, metal: .85 });
      box(dg, 0, -.14, -.14, .07, .22, .1, 0x4a3421, { rx: .3 });
      box(dg, 0, -.15, .12, .07, .24, .09, 0x23262d, { rx: .15 });
    }
    for (const s of [-1, 1]) cyl(g, s * 3.4, 2.1, -1.6, .09, .09, 4.2, 0x3a3f4a, { metal: .7 }); // posts
    box(g, 0, 4.32, -.4, 8.4, .22, 4.6, 0x170826);                  // canopy
    box(g, 0, 4.18, 1.85, 8.4, .3, .14, 0xffd23f, { emissive: 0xffd23f, ei: .5 }); // trim
    const sign = signPlane('🔫 GUN STORE', 'walk up · tap E / BUY', 7.6, 1.5, '#ffd23f');
    sign.position.set(0, 3.35, 1.92); g.add(sign);
    const back = box(g, 0, 1.7, -2.2, 7.6, 3.4, .24, 0x241038);    // back wall + racks
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const dg = new THREE.Group(); dg.position.set(-2.9 + i * 1.16, 2.35 - r * 1.05, -2.02); dg.rotation.z = .12; g.add(dg);
      box(dg, 0, 0, 0, .08, .12, .7, [0x1c1e24, 0xd4af37, 0x2e3a3a][i % 3], { metal: .8, rough: .3 });
      cyl(dg, 0, .03, .5, .022, .022, .32, 0x33363f, { rx: Math.PI / 2, metal: .85 });
      box(dg, 0, -.13, -.16, .06, .2, .09, 0x4a3421, { rx: .3 });
    }
    for (let i = 0; i < 4; i++) box(g, -2.7 + i * 1.8, .32, -1.7, 1.1, .64, .8, 0x5a4326); // ammo crates
    const lamp = new THREE.PointLight(0xffc46b, 26, 15, 1.8); lamp.position.set(0, 3.6, .6); g.add(lamp);
    addCollider(GUN_X, GUN_Z + .9, 6.8, 1.4, 'gun-counter');
    addCollider(GUN_X, GUN_Z - 2.2, 7.6, .4, 'gun-backwall');
    makeNPC({ name: 'Rosa — Soul & Steel', rig: 'team_boss_rosa', x: GUN_X, z: GUN_Z - .7, ry: 0, shirt: 0x1c1e24, kind: 'clerk', tagColor: '#ffd23f' });
  } catch (e) { logErr('gun-store-build', e); }

  // ---------- 2. MARKET stalls + workers + shoppers ----------
  const stallObjs = [];
  try {
    for (const s of STALLS) {
      const g = new THREE.Group(); g.position.set(s.x, 0, STALL_Z); root.add(g);
      box(g, 0, .5, 0, 4.6, 1, 1.2, 0x3a2440);                       // table
      box(g, 0, 1.06, 0, 4.9, .12, 1.5, s.color, { emissive: s.color, ei: .3 });
      for (const px of [-2.2, 2.2]) for (const pz of [-.8, .8]) cyl(g, px, 1.6, pz, .06, .06, 3.2, 0x3a3f4a, { metal: .6 });
      const canopy = box(g, 0, 3.28, 0, 5.4, .14, 2.6, s.color, { emissive: s.color, ei: .18 });
      canopy.rotation.x = -.1;
      for (let i = 0; i < 6; i++) // goods on table
        box(g, -1.9 + i * .76, 1.3, (i % 2 ? .3 : -.28), .5, .36, .5,
          [s.color, 0xffffff, 0xffd23f, 0x2ee6c8][i % 4], { ry: i * .4 });
      const sign = signPlane(s.name, 'tap E / TRADE', 4.6, .95, '#ffffff', '#160826');
      sign.position.set(0, 2.62, -1.05); sign.rotation.y = Math.PI; g.add(sign); // faces -z (Pink)
      addCollider(s.x, STALL_Z, 4.9, 1.5, 'stall-' + s.name);
      const worker = makeNPC({ name: s.worker + ' · ' + s.name, rig: s.rig, x: s.x, z: STALL_Z + 1.35, ry: Math.PI, shirt: s.color, kind: 'worker' });
      stallObjs.push({ ...s, worker, promptX: s.x, promptZ: STALL_Z - 1.6 });
    }
    for (const sh of SHOPPERS) {
      const npc = makeNPC({ name: sh.name, rig: sh.rig, x: sh.x, z: sh.lane, ry: sh.dir > 0 ? Math.PI / 2 : -Math.PI / 2, shirt: 0x4455aa, kind: 'shopper' });
      Object.assign(npc, { lane: sh.lane, dir: sh.dir, speed: sh.speed });
    }
  } catch (e) { logErr('market-build', e); }

  // ---------- 3. SAFE SPACE: Pink sign + ground ring ----------
  let wasSafe = false;
  const inSafe = (p = player.position) => p.x >= SAFE.minX && p.x <= SAFE.maxX && p.z >= SAFE.minZ && p.z <= SAFE.maxZ;
  try {
    const w = SAFE.maxX - SAFE.minX, d = SAFE.maxZ - SAFE.minZ, cx = (SAFE.minX + SAFE.maxX) / 2, cz = (SAFE.minZ + SAFE.maxZ) / 2;
    const tint = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: 0xff77cc, transparent: true, opacity: .07, depthWrite: false }));
    tint.rotation.x = -Math.PI / 2; tint.position.set(cx, .05, cz); root.add(tint);
    const edge = (x, z, ew, ed) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ew, .09, ed),
        new THREE.MeshBasicMaterial({ color: 0x00ffcc }));
      m.position.set(x, .07, z); root.add(m);
    };
    edge(cx, SAFE.minZ, w, .35); edge(cx, SAFE.maxZ, w, .35);
    edge(SAFE.minX, cz, .35, d); edge(SAFE.maxX, cz, .35, d);
    for (const [px, pz] of [[SAFE.minX, SAFE.minZ], [SAFE.maxX, SAFE.minZ], [SAFE.minX, SAFE.maxZ], [SAFE.maxX, SAFE.maxZ]])
      cyl(root, px, 1.5, pz, .09, .09, 3, 0x00ffcc, { emissive: 0x00ffcc, ei: .8 });
    for (const s of [-1, 1]) cyl(root, s * 4.6, 2.2, SAFE.maxZ + .6, .1, .1, 4.4, 0x3a3f4a, { metal: .7 });
    const sign = signPlane('🏠 PINK CLOUD', 'SAFE SPACE — no fighting here', 9.4, 1.9, '#ff9fd2');
    sign.position.set(0, 4.1, SAFE.maxZ + .6); root.add(sign); // faces +z arrivals
  } catch (e) { logErr('safe-build', e); }
  window.__inSafeZone = () => { try { return inSafe(); } catch (e) { return false; } };

  // ---------- 4. CARS: detailed built (no car GLBs in repo) ----------
  const cars = [];
  function buildCar(color, label) {
    const g = new THREE.Group(); const wheels = [];
    const paint = { rough: .28, metal: .55 };
    box(g, 0, .52, 0, 1.86, .52, 4.5, color, paint);                          // body
    box(g, 0, .82, 1.55, 1.78, .3, 1.5, color, paint);                        // hood slope block
    box(g, 0, .8, -1.8, 1.8, .34, .95, color, paint);                         // trunk
    const cabin = box(g, 0, 1.12, -.25, 1.66, .58, 2.15, 0x10141c, { rough: .12, metal: .4 }); // glass cabin
    box(g, 0, 1.45, -.25, 1.72, .09, 2.0, color, paint);                      // roof
    for (const s of [-1, 1]) {
      box(g, s * .86, 1.12, .78, .07, .55, .1, color, paint);                 // A pillars
      box(g, s * .86, 1.12, -1.28, .07, .55, .12, color, paint);              // C pillars
      box(g, s * .99, 1.02, .72, .16, .12, .3, color, paint);                 // mirrors
      box(g, s * .62, .62, 2.26, .42, .17, .06, 0xfff3c4, { emissive: 0xffedb0, ei: 1.2 }); // headlights
      box(g, s * .62, .66, -2.26, .44, .15, .06, 0xff2244, { emissive: 0xff2244, ei: 1 }); // taillights
      for (const wz of [1.45, -1.45]) {
        const wheel = new THREE.Group(); wheel.position.set(s * .88, .36, wz); g.add(wheel);
        const tire = cyl(wheel, 0, 0, 0, .36, .36, .26, 0x0c0c10, { rz: Math.PI / 2, rough: .9 });
        cyl(wheel, s * .02, 0, 0, .19, .19, .28, 0xc9d2da, { rz: Math.PI / 2, metal: .85, rough: .25 });
        for (let k = 0; k < 3; k++) box(wheel, s * .15, 0, 0, .03, .34, .07, 0x8a939e, { rx: k * Math.PI / 3, metal: .8 });
        wheels.push(wheel);
      }
    }
    box(g, 0, .34, 2.3, 1.9, .26, .16, 0x16181e, { rough: .5 });              // front bumper
    box(g, 0, .36, -2.3, 1.9, .28, .16, 0x16181e, { rough: .5 });             // rear bumper
    box(g, 0, .58, 2.27, 1.1, .22, .05, 0x0a0a0e);                            // grille
    box(g, 0, 1.02, -2.18, 1.7, .07, .34, 0x16181e);                          // spoiler
    for (const s of [-1, 1]) box(g, s * .7, .9, -2.1, .08, .2, .1, 0x16181e);
    const tag = nameTag(label, '#aef3ff'); tag.position.y = 2.05; tag.scale.set(1.6, .3, 1); g.add(tag);
    g.userData.wheels = wheels; return g;
  }
  const LOOP = [[-78, 26], [78, 26], [78, 68], [-78, 68]]; // rect around Market, clear of stalls/slab
  try {
    const parked = [
      { x: -42, z: 32, yaw: Math.PI / 2, color: 0xff2e88, label: 'Pink Coupe' },
      { x: 42, z: 32, yaw: -Math.PI / 2, color: 0x2ee6c8, label: 'Teal Sedan' },
      { x: -64, z: 33, yaw: Math.PI / 2, color: 0xffd23f, label: 'Gold SUV' },
      { x: 64, z: 33, yaw: -Math.PI / 2, color: 0x7a5cff, label: 'Violet GT' },
    ];
    for (const p of parked) {
      const g = buildCar(p.color, '🚗 ' + p.label); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; root.add(g);
      cars.push({ group: g, label: p.label, x: p.x, z: p.z, yaw: p.yaw, speed: 0, loop: false, seg: 0, segT: 0 });
    }
    const loopSpecs = [
      { color: 0xff5533, label: 'Loop Taxi', seg: 0, t: .25 },
      { color: 0x2288ff, label: 'Loop Cruiser', seg: 2, t: .6 },
    ];
    for (const ls of loopSpecs) {
      const g = buildCar(ls.color, '🚕 ' + ls.label); root.add(g);
      const a = LOOP[ls.seg], b = LOOP[(ls.seg + 1) % 4];
      const car = { group: g, label: ls.label, loop: true, seg: ls.seg, segT: ls.t, speed: 0,
        x: a[0] + (b[0] - a[0]) * ls.t, z: a[1] + (b[1] - a[1]) * ls.t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
      g.position.set(car.x, 0, car.z); g.rotation.y = car.yaw; cars.push(car);
    }
  } catch (e) { logErr('cars-build', e); }

  // ---------- driving state + keys ----------
  const keys = {};
  let driving = null; // car object
  drivePad.appendChild(padBtn('▲', 'KeyW'));
  padRow.appendChild(padBtn('◀', 'KeyA')); padRow.appendChild(padBtn('▼', 'KeyS')); padRow.appendChild(padBtn('▶', 'KeyD'));
  const isTyping = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable); };
  addEventListener('keydown', e => {
    if (isTyping()) return;
    keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'Escape') closePanel();
    else if (e.code === 'KeyE') { try { interact(); } catch (err) { logErr('keyE', err); } }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });

  function enterCar(car) {
    driving = car; saved.drove = true; persist();
    try { player.visible = false; } catch (_) {}
    drivePad.style.display = 'flex';
    toast('🚗 Driving ' + car.label + ' — WASD / pad, E or EXIT to get out');
    closePanel();
  }
  function exitCar() {
    if (!driving) return;
    const car = driving; driving = null; car.speed = 0;
    player.position.set(car.x + Math.cos(car.yaw) * 2.2, .9, car.z - Math.sin(car.yaw) * 2.2);
    try { player.visible = true; } catch (_) {}
    drivePad.style.display = 'none';
    toast('🚶 Out of ' + car.label);
  }

  // ---------- panels: gun store + stall trade ----------
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rowBtn = (htmlTxt, border) => '<button data-row style="display:block;width:100%;min-height:54px;margin:6px 0;border-radius:12px;border:2px solid ' + border + ';background:rgba(255,255,255,.06);color:#fff;font:900 15px system-ui;cursor:pointer;text-align:left;padding:9px 12px">' + htmlTxt + '</button>';
  function closePanel() { panel.style.display = 'none'; panel.innerHTML = ''; }
  function openPanel(title, bodyHtml, onRow) {
    panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
      '<div style="font:900 21px system-ui;color:#ffd7ea">' + title + '</div>' +
      '<button data-close style="min-width:48px;min-height:48px;border-radius:12px;border:2px solid #ff77cc;background:transparent;color:#fff;font:900 18px system-ui;cursor:pointer">✕</button></div>' +
      '<div style="font:800 15px system-ui;color:#ffd23f;margin:6px 0">💵 Cash $' + cash() + '</div>' + bodyHtml +
      '<div style="font:700 12px system-ui;color:#cbb8dd;margin-top:8px">Esc closes · E interacts</div>';
    panel.style.display = 'block';
    panel.querySelector('[data-close]').onclick = closePanel;
    panel.querySelectorAll('[data-row]').forEach((b, i) => b.onclick = () => { try { onRow(i); } catch (e) { logErr('panel-row', e); } });
  }
  function gunCatalog() {
    try {
      const c = (window.__gunStore && window.__gunStore.catalog) || (window.__gunCatalog) || null;
      if (Array.isArray(c) && c.length) return c.map(g => ({ id: g.id, label: g.label || g.name || g.id, price: g.price ?? 0 }));
    } catch (e) { logErr('catalog', e); }
    return GUN_FALLBACK;
  }
  function equip(id) {
    let ok = false;
    try {
      const fn = window.__equipGun || (window.__playableApp && window.__playableApp.equipGun) ||
        (window.__playable && window.__playable.equipGun);
      if (fn) { const r = fn(id); ok = !(r && r.ok === false); }
    } catch (e) { logErr('equip', e); }
    try { dispatchEvent(new CustomEvent('cpl:equip-gun', { detail: { id, gunId: id } })); } catch (_) {}
    return ok;
  }
  function openGunStore() {
    const guns = gunCatalog();
    const rows = guns.map(g => {
      const owned = saved.guns.includes(g.id);
      return rowBtn('🔫 ' + esc(g.label) + ' — ' + (owned ? 'OWNED · tap to equip' : (g.price === 0 ? 'FREE' : '$' + g.price)),
        owned ? '#39ff6a' : '#ffd23f');
    }).join('') + '<div style="font:900 16px system-ui;color:#aef3ff;margin-top:12px">🧰 AMMO (reserve ' +
      (window.__ammo && window.__ammo.loadout ? window.__ammo.loadout.reserve : saved.ammo) + ')</div>' +
      AMMO_BOXES.map(a => rowBtn('🧰 ' + esc(a.label) + ' ×' + a.rounds + ' — $' + a.price, '#2ee6c8')).join('');
    openPanel('🔫 GUN STORE — Soul & Steel', rows, i => {
      if (i < guns.length) {
        const g = guns[i];
        if (saved.guns.includes(g.id)) { equip(g.id); toast('🔫 Equipped ' + g.label); }
        else if (spend(g.price, 'worldlife:gun:' + g.id)) {
          saved.guns.push(g.id); persist(); equip(g.id);
          toast('🔫 ' + g.label + ' is YOURS — equipped · cash $' + cash());
        } else toast('💵 ' + g.label + ' is $' + g.price + ' — you have $' + cash() + '. Earn at Market Row / missions.');
      } else {
        const a = AMMO_BOXES[i - guns.length];
        if (spend(a.price, 'worldlife:ammo:' + a.id)) {
          saved.ammo += a.rounds; persist();
          try { if (window.__ammo && window.__ammo.loot) window.__ammo.loot(a.rounds); } catch (e) { logErr('ammo-loot', e); }
          try { dispatchEvent(new CustomEvent('cpl:buy-ammo', { detail: { ...a } })); } catch (_) {}
          toast('🧰 +' + a.rounds + ' rounds · cash $' + cash());
        } else toast('💵 Ammo box is $' + a.price + ' — you have $' + cash());
      }
      openGunStore(); // refresh prices/owned/cash in place
    });
  }
  function openStall(s) {
    const rows = s.goods.map(([name, price]) => {
      const have = saved.goods[name] || 0, sell = Math.floor(price * .6);
      return rowBtn(esc(name) + ' — buy $' + price + (have ? ' · you have ' + have + ' (tap = buy, long list below sells)' : ''), s.color ? '#ff77cc' : '#fff');
    }).join('') + s.goods.filter(([name]) => (saved.goods[name] || 0) > 0)
      .map(([name, price]) => rowBtn('↩ Sell ' + esc(name) + ' ×1 — +$' + Math.floor(price * .6), '#39ff6a')).join('');
    const sellable = s.goods.filter(([name]) => (saved.goods[name] || 0) > 0);
    openPanel('🛒 ' + esc(s.name) + ' — ' + esc(s.worker), rows, i => {
      if (i < s.goods.length) {
        const [name, price] = s.goods[i];
        if (spend(price, 'worldlife:stall:' + s.name + ':' + name)) {
          saved.goods[name] = (saved.goods[name] || 0) + 1; persist();
          toast('🛒 Bought ' + name + ' · cash $' + cash());
        } else toast('💵 ' + name + ' is $' + price + ' — you have $' + cash());
      } else {
        const [name, price] = sellable[i - s.goods.length];
        if ((saved.goods[name] || 0) > 0) {
          saved.goods[name]--; earn(Math.floor(price * .6), 'worldlife:sell:' + name); persist();
          toast('↩ Sold ' + name + ' · cash $' + cash());
        }
      }
      openStall(s);
    });
  }

  // ---------- proximity interact (E key == tap prompt) ----------
  let nearest = null; // {label, act}
  function computeNearest() {
    if (driving) return { label: '🚪 EXIT ' + driving.label + '  (E)', act: exitCar };
    const p = player.position; let best = null, bd = 1e9;
    const consider = (x, z, r, label, act) => {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < r && d < bd) { bd = d; best = { label, act }; }
    };
    consider(GUN_X, GUN_Z + 2.2, 5, '🔫 BUY — Gun Store  (E)', openGunStore);
    for (const s of stallObjs) consider(s.promptX, s.promptZ, 4.2, '🛒 TRADE — ' + s.name + '  (E)', () => openStall(s));
    for (const car of cars) consider(car.x, car.z, 4.4, '🚗 ENTER ' + car.label + '  (E)', () => enterCar(car));
    return best;
  }
  function interact() { const n = computeNearest(); if (n) n.act(); }
  promptBtn.onclick = () => { try { interact(); } catch (e) { logErr('prompt', e); } };

  // ---------- 5. objective HUD ----------
  let objectiveDismissed = false;
  function objectiveText() {
    const p = player.position;
    const kills = (() => { try { return (window.__playableApp || window.__playable || {}).state?.kills || 0; } catch (_) { return 0; } })();
    const steps = [
      { done: p.z < 58, txt: 'Walk north into the city — Market Row, then Pink Cloud' },
      { done: saved.guns.length >= 2, txt: 'Buy a gun at the 🔫 Gun Store counter (21, 33) — E / BUY' },
      { done: cash() >= 1000, txt: 'Stack $1,000 cash — trade at Market Row stalls, win fights' },
      { done: kills >= 5, txt: 'Drop 5 fighters outside the safe space (' + kills + '/5)' },
      { done: !!saved.drove, txt: 'Get in a car (E) and drive the block' },
      { done: kills >= 15, txt: 'Make a name: 15 kills (' + kills + '/15), then take a void city' },
    ];
    const cur = steps.findIndex(s => !s.done);
    if (cur < 0) return '👑 Block is yours. Void cities are next — fly from the phone.';
    return '🎯 ' + (cur + 1) + '/' + steps.length + ' ' + steps[cur].txt +
      '<br><span style="color:#ffd23f">💵 $' + cash() + ' · 🔫 ' + saved.guns.length + ' guns · ☠ ' + kills + '</span>';
  }
  function drawObjective() {
    if (objectiveDismissed) { objective.style.display = 'none'; return; }
    objective.innerHTML = objectiveText() +
      ' <button id="wl-obj-x" style="float:right;min-width:34px;min-height:34px;border-radius:9px;border:2px solid #ff77cc;background:transparent;color:#fff;font:900 14px system-ui;cursor:pointer">✕</button>';
    const x = objective.querySelector('#wl-obj-x');
    if (x) x.onclick = () => { objectiveDismissed = true; drawObjective(); };
  }
  drawObjective();

  // ---------- tick ----------
  let t = 0, objTimer = 0;
  function step(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), .05); if (!dt) return;
    t += dt;
    try { // safe zone authority + toast edges
      const now = inSafe(); window.__safeZoneWorldLife = now; /* __safeZone owned by index */
      if (now !== wasSafe) {
        wasSafe = now;
        toast(now ? '🏠 SAFE SPACE — Pink Cloud. No fighting here.' : '⚠️ You left the safe space — watch yourself.', 2800);
      }
    } catch (e) { logErr('safe-tick', e); }
    try { // NPC life: mixer, fallback arm/bob, shoppers walk lanes
      for (const npc of npcs) {
        if (npc.mixer) npc.mixer.update(dt);
        if (npc.kind === 'shopper') {
          npc.group.position.x += npc.dir * npc.speed * dt;
          if (npc.group.position.x > 62) npc.dir = -1;
          if (npc.group.position.x < -62) npc.dir = 1;
          const targetRy = npc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          npc.group.rotation.y += (targetRy - npc.group.rotation.y) * Math.min(1, dt * 6);
          npc.group.position.y = Math.abs(Math.sin(t * 7 + npc.phase)) * .05;
        } else {
          npc.group.position.y = Math.sin(t * 2 + npc.phase) * .03; // idle/work bob
          npc.group.rotation.y += Math.sin(t * .7 + npc.phase) * .0015; // look around
        }
        if (npc.parts) { // articulated fallback animation
          const w = npc.kind === 'shopper' ? Math.sin(t * 7 + npc.phase) : Math.sin(t * 2.4 + npc.phase);
          npc.parts.armL.rotation.x = w * .7; npc.parts.armR.rotation.x = -w * .7;
          npc.parts.legL.rotation.x = npc.kind === 'shopper' ? -w * .6 : 0;
          npc.parts.legR.rotation.x = npc.kind === 'shopper' ? w * .6 : 0;
        }
      }
    } catch (e) { logErr('npc-tick', e); }
    try { // cars: loop traffic + driving
      for (const car of cars) {
        if (car === driving) {
          const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
          const steer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
          car.speed += (fwd * 17 - car.speed) * Math.min(1, dt * (fwd ? 1.6 : 2.6));
          if (Math.abs(car.speed) > .2) car.yaw += steer * dt * 1.5 * Math.sign(car.speed) * Math.min(1, Math.abs(car.speed) / 6);
          car.x += Math.sin(car.yaw) * car.speed * dt;
          car.z += Math.cos(car.yaw) * car.speed * dt;
          car.x = Math.max(-4400, Math.min(4400, car.x)); car.z = Math.max(-4400, Math.min(4400, car.z));
          player.position.set(car.x, .9, car.z); // camera follows player (index)
          player.rotation.y = car.yaw;
        } else if (car.loop) {
          const a = LOOP[car.seg], b = LOOP[(car.seg + 1) % 4];
          const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
          // slow/stop if player right in front (don't run Pope over silently)
          const pd = Math.hypot(player.position.x - car.x, player.position.z - car.z);
          const target = pd < 7 ? 0 : 9;
          car.speed += (target - car.speed) * Math.min(1, dt * 2);
          car.segT += (car.speed * dt) / segLen;
          if (car.segT >= 1) { car.segT -= 1; car.seg = (car.seg + 1) % 4; }
          const a2 = LOOP[car.seg], b2 = LOOP[(car.seg + 1) % 4];
          car.x = a2[0] + (b2[0] - a2[0]) * car.segT;
          car.z = a2[1] + (b2[1] - a2[1]) * car.segT;
          const targetYaw = Math.atan2(b2[0] - a2[0], b2[1] - a2[1]);
          let dy = targetYaw - car.yaw;
          while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          car.yaw += dy * Math.min(1, dt * 3.5);
        }
        car.group.position.set(car.x, 0, car.z);
        car.group.rotation.y = car.yaw;
        for (const w of car.group.userData.wheels) w.rotation.x += (car.speed * dt) / .36;
      }
    } catch (e) { logErr('car-tick', e); }
    try { // proximity prompt (same action as E)
      nearest = computeNearest();
      if (nearest) { promptBtn.textContent = nearest.label; promptBtn.style.display = 'block'; }
      else promptBtn.style.display = 'none';
    } catch (e) { logErr('prompt-tick', e); }
    objTimer += dt;
    if (objTimer > .6) { objTimer = 0; try { drawObjective(); } catch (e) { logErr('objective', e); } }
  }
  if (window.__cplRegisterTick) window.__cplRegisterTick('world-life-dec31', step);
  else {
    let last = performance.now();
    (function loop(now) { requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now; try { step(dt); } catch (e) { logErr('raf', e); } })(performance.now());
  }

  const api = {
    gunStore: { x: GUN_X, z: GUN_Z, open: openGunStore, catalog: gunCatalog },
    stalls: stallObjs, cars, npcs, safe: SAFE, inSafeZone: window.__inSafeZone,
    owned: () => ({ guns: [...saved.guns], ammo: saved.ammo, goods: { ...saved.goods } }),
    cash, interact, closePanel, exitCar,
    audit: () => ({ npcs: npcs.length, realRigs: npcs.filter(n => n.real).length,
      stalls: stallObjs.length, cars: cars.length, driving: driving ? driving.label : null,
      safe: inSafe(), cash: cash(), guns: saved.guns.length, prompt: nearest ? nearest.label : null }),
  };
  window.__worldLifeInstalled = api;
  return api;
}
export default installWorldLife;
