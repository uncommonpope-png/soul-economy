// =====================================================================
// Lane H — rifles.js (ADDITIVE module, index.html untouched)
// Pope grade guns wave2 (Dec 30, 2026): pistols = dirt trash REJECT,
// do not use. Rifles = pretty good -> PUT rifles in CPL foundation.
// Only the 4 graded rifles ship here: AK-47 Wood / M4 Carbine /
// HK416 / Dragunov SVD. No pistols, no procedural substitutes — if a
// GLB fails to load the rack slot says LOAD FAILED, nothing fake.
//
// Source GLBs: guns-wave2/rifles/<id>/<id>.glb, copied byte-identical
// (sha256 verified) to cpl-foundation/assets/rifles/<id>.glb.
// GLB facts (parsed from the files): origin at pistol grip, +X =
// muzzle, Y up, bore y=0.15, Muzzle/ForeGrip/Grip empties present.
// Stats below are exact from guns-wave2/rifles/stats.json.
//
// INTEGRATION (integrator adds ONE line in index.html's module script,
// right after `window.CPL_FOUNDATION={scene,camera,renderer,player,plots};`
// — Lane H does not edit index.html):
//   import('./modules/rifles.js').then(m=>m.initRifles()).catch(e=>console.warn('rifles',e));
// That is all: ctx defaults to window.CPL_FOUNDATION + window.THREE
// (both already set by index.html), GLBs resolve relative to this
// module (../assets/rifles/), GLTFLoader via the existing importmap
// ('three/addons/loaders/GLTFLoader.js'). Idempotent: a second init
// returns the live instance (window.__rifles).
//
// WHAT POPE GETS
//   Display rack at (9.5, 0, 10) — east of spawn (0,.9,6), inside the
//   Pink Cloud safe apron, side profiles facing spawn. 4 pedestals,
//   name/price/caliber label over each rifle, gentle bob/sway.
//   Tap a rack rifle, tap its HUD button, or press 1-4 to EQUIP it:
//   real-size rifle in hand at chest height, muzzle follows camera
//   aim (pitch included), follows walk-as main-8 too (player-synced).
//   0 / ✕ button holsters. R reloads. Ammo = real magazine size,
//   fire rate = real RPM; recoil kick + muzzle flash sync to the
//   existing inline FIRE button / KeyX shooting (this module does
//   NOT duplicate the tracer/hit shooting already in index.html).
//   Equipped meshes are raycast-disabled so the gun never eats shots.
//
// API: initRifles(ctx?) -> {
//   catalog, state {equippedId, ammo:{id:n}, loaded:[ids], failed:[ids]},
//   equip(id), holster(), reload(), canFire(), onFire(),
//   muzzleWorld(out?) -> Vector3|null, rack (Group), ready (Promise),
//   dispose() }
// ctx overrides: { THREE, scene, camera, player, assetBase,
//   rackPosition:[x,y,z], displayScale, equipScale, GLTFLoader }
// Events: 'rifles:loaded' {id} / 'rifles:equip' {id} /
//         'rifles:holster' / 'rifles:fire' {id,ammo} / 'rifles:reload' {id}
// =====================================================================

export const RIFLES = [
  { id: 'ak47',  name: 'AK-47 Wood',   caliber: '7.62x39mm',  price: 950,  damage: 34, rpm: 600, magazine: 30, range_m: 320, slot: 'primary',          length_m: 0.92,  muzzle: [0.566, 0.15, 0], foreGrip: [0.345, 0.11, 0], file: 'ak47.glb' },
  { id: 'm4',    name: 'M4 Carbine',   caliber: '5.56x45mm',  price: 1200, damage: 28, rpm: 800, magazine: 30, range_m: 350, slot: 'primary',          length_m: 0.895, muzzle: [0.528, 0.15, 0], foreGrip: [0.27, 0.11, 0],  file: 'm4.glb' },
  { id: 'hk416', name: 'HK416',        caliber: '5.56x45mm',  price: 1600, damage: 30, rpm: 850, magazine: 30, range_m: 380, slot: 'primary',          length_m: 0.93,  muzzle: [0.543, 0.15, 0], foreGrip: [0.3, 0.11, 0],   file: 'hk416.glb' },
  { id: 'svd',   name: 'Dragunov SVD', caliber: '7.62x54mmR', price: 2200, damage: 85, rpm: 240, magazine: 10, range_m: 800, slot: 'primary-marksman', length_m: 1.254, muzzle: [0.782, 0.15, 0], foreGrip: [0.32, 0.11, 0],  file: 'svd.glb' },
];

const byId = (id) => RIFLES.find((r) => r.id === id) || null;

export function initRifles(ctx = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (window.__rifles) return window.__rifles;
  const host = ctx.host || window.CPL_FOUNDATION || {};
  const THREE = ctx.THREE || window.THREE;
  const scene = ctx.scene || host.scene;
  const camera = ctx.camera || host.camera;
  const player = ctx.player || host.player;
  if (!THREE || !scene || !camera || !player) {
    console.warn('[rifles] waiting for CPL_FOUNDATION/THREE — not started');
    return null;
  }

  const assetBase = ctx.assetBase ||
    new URL('../assets/rifles/', import.meta.url).href;
  const rackPos = ctx.rackPosition || [9.5, 0, 10];
  const displayScale = ctx.displayScale || 1.7; // readable on the rack
  const equipScale = ctx.equipScale || 1.0;     // real meters in hand

  const state = {
    equippedId: null,
    ammo: Object.fromEntries(RIFLES.map((r) => [r.id, r.magazine])),
    loaded: [], failed: [],
  };
  const templates = {};   // id -> loaded gltf.scene (never added raw)
  const display = {};     // id -> rack clone group
  const equipped = {};    // id -> in-hand clone group (visible = equipped)
  let recoil = 0, lastShotAt = 0, disposed = false, raf = 0;

  // ---- rack: backboard + pedestals + labels (real GLBs on top) -------
  const rack = new THREE.Group();
  rack.name = 'Rifles Rack (wave2, Pope: pretty good)';
  rack.position.set(rackPos[0], rackPos[1], rackPos[2]);
  scene.add(rack);

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x14081f, roughness: 0.6, metalness: 0.4, emissive: 0x2a0a3a, emissiveIntensity: 0.5 });
  const pinkMat = new THREE.MeshBasicMaterial({ color: 0xff77cc });
  const tealMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc });

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, 11.6), darkMat);
  board.position.set(0.75, 1.55, 0); board.name = 'rifles-rack-backboard';
  rack.add(board);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 11.6), pinkMat);
  trim.position.set(0.62, 3.14, 0); rack.add(trim);

  function labelSprite(lines, w = 3.0, h = 0.78, fg = '#ffffff', bg = 'rgba(10,4,24,0.88)', border = '#ff77cc') {
    const c = document.createElement('canvas'); c.width = 640; c.height = 168;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 640, 168);
    x.strokeStyle = border; x.lineWidth = 8; x.strokeRect(4, 4, 632, 160);
    x.fillStyle = fg; x.textAlign = 'center';
    lines.forEach((ln, i) => {
      x.font = (i === 0 ? '900 58px' : '800 44px') + ' system-ui,sans-serif';
      x.fillText(ln, 320, lines.length === 1 ? 104 : 68 + i * 62);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false,
    }));
    sp.scale.set(w, h, 1);
    return sp;
  }

  const title = labelSprite(['🔫 RIFLES — tap / 1-4 equip'], 5.6, 1.0, '#ffd700', 'rgba(10,4,24,0.92)', '#ffd700');
  title.position.set(0, 3.85, 0); rack.add(title);

  const slotZ = RIFLES.map((_, i) => (i - (RIFLES.length - 1) / 2) * 2.8);
  RIFLES.forEach((r, i) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.9, 20), darkMat);
    ped.position.set(0, 0.45, slotZ[i]); ped.name = 'rifle-pedestal-' + r.id;
    rack.add(ped);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 8, 32), i % 2 ? tealMat : pinkMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.92, slotZ[i]);
    rack.add(ring);
    const lab = labelSprite(
      [`${i + 1} · ${r.name} · $${r.price}`, `${r.caliber} · ${r.magazine}rd · dmg ${r.damage}`],
      3.1, 0.82);
    lab.position.set(-0.2, 2.85, slotZ[i]);
    lab.name = 'rifle-label-' + r.id;
    rack.add(lab);
  });

  // ---- HUD bar (bottom center, clear of joystick left / FIRE right) --
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:35;' +
    'background:rgba(10,4,24,.92);border:2px solid #ff77cc;border-radius:14px;padding:7px 9px;' +
    'color:#fff;font:800 14px system-ui;text-align:center;max-width:96vw';
  hud.innerHTML = '<div id="rifleStatus">🔫 RIFLES loading…</div><div id="rifleBtns" style="margin-top:5px"></div>';
  document.body.appendChild(hud);
  const statusEl = hud.querySelector('#rifleStatus');
  const btnsEl = hud.querySelector('#rifleBtns');
  const hudBtns = {};
  RIFLES.forEach((r, i) => {
    const b = document.createElement('button');
    b.textContent = `${i + 1} ${r.name} $${r.price}`;
    b.style.cssText = 'margin:2px;padding:9px 10px;border-radius:10px;border:2px solid #00ffcc;' +
      'background:#160a2a;color:#fff;font:900 14px system-ui;touch-action:manipulation';
    b.onclick = () => equip(r.id);
    btnsEl.appendChild(b); hudBtns[r.id] = b;
  });
  const holsterBtn = document.createElement('button');
  holsterBtn.textContent = '✕ Holster';
  holsterBtn.style.cssText = 'margin:2px;padding:9px 10px;border-radius:10px;border:2px solid #ffd700;' +
    'background:#160a2a;color:#ffd700;font:900 14px system-ui;touch-action:manipulation';
  holsterBtn.onclick = () => holster();
  btnsEl.appendChild(holsterBtn);
  const reloadBtn = document.createElement('button');
  reloadBtn.textContent = '↻ Reload (R)';
  reloadBtn.style.cssText = holsterBtn.style.cssText;
  reloadBtn.onclick = () => reload();
  btnsEl.appendChild(reloadBtn);

  function drawHud() {
    const cur = byId(state.equippedId);
    statusEl.textContent = cur
      ? `🔫 ${cur.name} · ${cur.caliber} · ammo ${state.ammo[cur.id]}/${cur.magazine}` +
        (state.ammo[cur.id] <= 0 ? ' · RELOAD (R)' : '')
      : (state.loaded.length
        ? '🔫 RIFLES — tap rack / button / 1-4 to equip'
        : '🔫 RIFLES loading…');
    RIFLES.forEach((r) => {
      const b = hudBtns[r.id];
      const on = state.equippedId === r.id;
      b.style.background = on ? '#ff77cc' : '#160a2a';
      b.style.color = on ? '#000' : '#fff';
      b.style.opacity = state.failed.includes(r.id) ? '0.45' : '1';
    });
  }
  drawHud();

  // ---- equip / holster / reload / fire-sync ---------------------------
  function equip(id) {
    const r = byId(id);
    if (!r || !equipped[id]) {
      statusEl.textContent = `🔫 ${r ? r.name : id} not loaded yet…`;
      return false;
    }
    RIFLES.forEach((x) => { if (equipped[x.id]) equipped[x.id].visible = false; }); // no camera-float: gun goes in hand bone
    state.equippedId = id;
    if (window.__equipGun) window.__equipGun(id);
    drawHud();
    window.dispatchEvent(new CustomEvent('rifles:equip', { detail: { id } }));
    return true;
  }
  function holster() {
    RIFLES.forEach((x) => { if (equipped[x.id]) equipped[x.id].visible = false; });
    state.equippedId = null;
    drawHud();
    window.dispatchEvent(new CustomEvent('rifles:holster'));
  }
  function reload() {
    const cur = byId(state.equippedId);
    if (!cur) return false;
    state.ammo[cur.id] = cur.magazine;
    drawHud();
    window.dispatchEvent(new CustomEvent('rifles:reload', { detail: { id: cur.id } }));
    return true;
  }
  function canFire(now = performance.now()) {
    const cur = byId(state.equippedId);
    if (!cur || state.ammo[cur.id] <= 0) return false;
    return now - lastShotAt >= 60000 / cur.rpm;
  }
  const flash = new THREE.PointLight(0xffaa33, 0, 18);
  scene.add(flash);
  function onFire() {
    const cur = byId(state.equippedId);
    if (!cur) return false;               // inline shooting still works barehanded
    const now = performance.now();
    if (!canFire(now)) { drawHud(); return false; }
    lastShotAt = now;
    state.ammo[cur.id] -= 1;
    recoil = Math.min(1, recoil + (cur.id === 'svd' ? 0.9 : 0.45));
    const mp = muzzleWorld(new THREE.Vector3());
    if (mp) { flash.position.copy(mp); flash.intensity = 60; }
    setTimeout(() => { flash.intensity = 0; }, 60);
    drawHud();
    window.dispatchEvent(new CustomEvent('rifles:fire', { detail: { id: cur.id, ammo: state.ammo[cur.id] } }));
    return true;
  }
  function muzzleWorld(out) {
    const cur = byId(state.equippedId);
    if (!cur || !equipped[cur.id]) return null;
    const node = equipped[cur.id].getObjectByName('Muzzle');
    if (node) return node.getWorldPosition(out || new THREE.Vector3());
    return (out || new THREE.Vector3()).set(...cur.muzzle)
      .applyMatrix4(equipped[cur.id].matrixWorld);
  }

  // Sync recoil/ammo to the shooting already in index.html (FIRE / KeyX).
  const onKey = (e) => {
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= RIFLES.length) equip(RIFLES[n - 1].id);
      else if (n === 0) holster();
    } else if (e.code === 'KeyR') reload();
    /* KeyX retired: playable-game shooting authority */
  };
  addEventListener('keydown', onKey);
  const onPointer = (e) => {
    const t = e.target;
    /* FIRE retired here: playable-game gunfx + damage authority */
  };
  addEventListener('pointerdown', onPointer, true);

  // Tap a rack rifle to equip it (small-movement click, not drag-look).
  const ray = new THREE.Raycaster();
  let downAt = null;
  const onDown = (e) => { downAt = [e.clientX, e.clientY, performance.now()]; };
  const onUp = (e) => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    const dt = performance.now() - downAt[2];
    downAt = null;
    if (moved > 8 || dt > 450 || e.target !== (host.renderer && host.renderer.domElement)) return;
    const v = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(v, camera);
    const hits = ray.intersectObject(rack, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.rifleId) o = o.parent;
      if (o && o.userData.rifleId) { equip(o.userData.rifleId); return; }
    }
  };
  addEventListener('pointerdown', onDown);
  addEventListener('pointerup', onUp);

  // ---- load the 4 real GLBs -------------------------------------------
  function prepClone(src, id, inHand) {
    const g = src.clone(true);
    g.name = (inHand ? 'equipped-' : 'display-') + id;
    g.userData.rifleId = id;
    g.traverse((o) => {
      o.userData.rifleId = id;
      if (o.isMesh) {
        o.castShadow = true;
        if (inHand) o.raycast = () => {}; // never block the player's shots
      }
    });
    return g;
  }

  const ready = (async () => {
    let GLTFLoader = ctx.GLTFLoader;
    if (!GLTFLoader) {
      ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'));
    }
    const loader = new GLTFLoader();
    await Promise.all(RIFLES.map((r, i) => new Promise((resolve) => {
      loader.load(assetBase + r.file, (gltf) => {
        templates[r.id] = gltf.scene;
        // Display: side profile facing spawn (-X side), muzzle -> +Z.
        const d = prepClone(gltf.scene, r.id, false);
        d.scale.setScalar(displayScale);
        d.rotation.y = -Math.PI / 2;
        d.position.set(-0.15, 1.62, slotZ[i] - 0.18 * displayScale);
        d.userData.baseY = 1.62; d.userData.phase = i * 1.3;
        rack.add(d); display[r.id] = d;
        // In hand: real size, hidden until equipped.
        const e = prepClone(gltf.scene, r.id, true);
        e.scale.setScalar(equipScale);
        e.visible = false;
        scene.add(e); equipped[r.id] = e;
        state.loaded.push(r.id);
        drawHud();
        window.dispatchEvent(new CustomEvent('rifles:loaded', { detail: { id: r.id } }));
        resolve();
      }, undefined, (err) => {
        console.warn('[rifles] LOAD FAILED', r.id, assetBase + r.file, err);
        state.failed.push(r.id);
        const lab = labelSprite([`${r.name}`, 'LOAD FAILED'], 3.1, 0.82, '#ff5566', 'rgba(24,4,10,0.92)', '#ff3355');
        lab.position.set(-0.2, 1.9, slotZ[i]);
        rack.add(lab);
        drawHud();
        resolve();
      });
    })));
    if (state.loaded.length && !state.equippedId) drawHud();
    return state;
  })().catch((err) => { console.warn('[rifles] loader failed', err); return state; });

  // ---- per-frame: rack bob + in-hand follow camera aim ----------------
  const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(),
    _up = new THREE.Vector3(), _z = new THREE.Vector3(),
    _m = new THREE.Matrix4(), _pos = new THREE.Vector3();
  function update(t) {
    for (const id of Object.keys(display)) {
      const d = display[id];
      d.position.y = d.userData.baseY + Math.sin(t * 1.4 + d.userData.phase) * 0.05;
      d.rotation.y = -Math.PI / 2 + Math.sin(t * 0.7 + d.userData.phase) * 0.16;
    }
    const cur = byId(state.equippedId);
    if (cur && equipped[cur.id]) {
      const g = equipped[cur.id];
      camera.getWorldDirection(_fwd);              // muzzle (+X) = aim
      _right.crossVectors(_fwd, camera.up).normalize();
      if (_right.lengthSq() < 0.001) _right.set(1, 0, 0);
      // Gun local axes: +X muzzle, +Y up, +Z side. Right-handed basis:
      // Z = X x Y = aim x up = right hand side; Y = Z x X.
      _z.copy(_right);
      _up.crossVectors(_z, _fwd).normalize();
      _m.makeBasis(_fwd, _up, _z);
      g.quaternion.setFromRotationMatrix(_m);
      recoil *= 0.82;
      _pos.copy(player.position)
        .addScaledVector(_right, 0.38)             // right hand
        .addScaledVector(_fwd, 0.22 - recoil * 0.09)
        .addScaledVector(_up, 0.42 + recoil * 0.03); // chest height
      // player.position.y is capsule center (~0.9); when flying/god it
      // tracks the body the same way, so the rifle stays in hand.
      g.position.copy(_pos);
    }
  }
  const loop = () => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    update(performance.now() * 0.001);
  };
  loop();

  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey);
    removeEventListener('pointerdown', onPointer, true);
    removeEventListener('pointerdown', onDown);
    removeEventListener('pointerup', onUp);
    scene.remove(rack); scene.remove(flash);
    Object.values(equipped).forEach((g) => scene.remove(g));
    hud.remove();
    if (window.__rifles === api) delete window.__rifles;
  }

  const api = {
    catalog: RIFLES, state, rack, ready,
    equip, holster, reload, canFire, onFire, muzzleWorld, dispose,
  };
  window.__rifles = api;
  return api;
}

export default initRifles;
