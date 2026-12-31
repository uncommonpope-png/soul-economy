// perf-graft-dec31.js — Betty, Pope Dec 31 2026. Performance graft only.
// No guns/combat, no zoom/camera change. Additive: HUD (hidden default,
// F9 or ?perf=1), dynamic resolution, shadow-frustum follow, light pool,
// dispose/pool helpers, InstancedMesh/BatchedMesh helpers + scene census.
// Study: webgpu-performance-dec31.md — draw calls first, WebGPU later A/B.
export function installPerfGraft({ THREE, scene, camera, renderer, player, sun, composer } = {}) {
  if (!THREE || !renderer) throw new Error('perf-graft needs THREE+renderer');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dprCap = Math.min((typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1) || 1, 2);
  const STEPS = [0.75, 1, 1.25, 1.5, 1.75, 2].filter(s => s <= dprCap + 1e-3);
  if (!STEPS.length) STEPS.push(dprCap);
  let stepIdx = Math.max(0, STEPS.findIndex(s => s >= 1.25)); if (stepIdx < 0) stepIdx = STEPS.length - 1; // audit S: start <=1.25, step up only after calm windows
  let frames = 0, accMs = 0, emaMs = 16.7, fps = 60, calm = 0, cooldown = 0, last = performance.now();
  let raf = 0, disposed = false, shadowTick = 0;

  function applyRatio(reason) {
    const pr = STEPS[stepIdx];
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight);
    if (composer) { if (composer.setPixelRatio) composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); }
    api.lastChange = reason + ' -> pixelRatio ' + pr;
    return pr;
  }

  // --- HUD: tiny, hidden unless asked, never covers the game ---
  const hud = document.createElement('div');
  hud.id = 'perf-graft-hud';
  hud.style.cssText = 'position:fixed;left:8px;top:8px;z-index:90;display:none;background:rgba(5,6,12,.82);color:#7dffd4;font:700 11px/1.5 ui-monospace,monospace;padding:6px 9px;border:1px solid #00ffcc55;border-radius:8px;pointer-events:none;white-space:pre';
  document.body.appendChild(hud);
  let hudOn = /[?&]perf=1/.test(location.search);
  const setHud = on => { hudOn = !!on; hud.style.display = hudOn ? 'block' : 'none'; };
  setHud(hudOn);
  const onKey = e => { if (e.key === 'F9') { e.preventDefault(); setHud(!hudOn); } };
  addEventListener('keydown', onKey);

  function stats() {
    const info = renderer.info || {}, r = info.render || {}, m = info.memory || {};
    return {
      fps: +fps.toFixed(1), frameMs: +emaMs.toFixed(2),
      drawCalls: r.calls ?? r.drawCalls ?? null, triangles: r.triangles ?? null,
      geometries: m.geometries ?? null, textures: m.textures ?? null,
      pixelRatio: STEPS[stepIdx], dprCap, hudOn,
      budget: { desktopCalls: '150-300', mobileCalls: '60-100' },
    };
  }

  // --- shadow budget: one sun, tight frustum following the player ---
  const origShadow = sun ? { l: sun.shadow.camera.left, r: sun.shadow.camera.right, t: sun.shadow.camera.top, b: sun.shadow.camera.bottom } : null;
  function followShadow() {
    if (!sun || !player) return;
    const half = emaMs > 22 ? 55 : 75; // tighter when struggling, still generous
    const c = sun.shadow.camera;
    if (c.left !== -half) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.updateProjectionMatrix(); }
    const snap = 4, px = Math.round(player.position.x / snap) * snap, pz = Math.round(player.position.z / snap) * snap;
    sun.position.set(px + 60, 90, pz + 40);
    if (sun.target) { sun.target.position.set(px, 0, pz); sun.target.updateMatrixWorld(); }
    // slow frames: refresh shadow map every 2nd frame instead of every frame
    if (emaMs > 22) { renderer.shadowMap.autoUpdate = false; if ((shadowTick++ & 1) === 0) renderer.shadowMap.needsUpdate = true; }
    else if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.autoUpdate = true;
  }

  function loop(now) {
    if (disposed) return;
    applyRatio('audit-start-low');
  raf = requestAnimationFrame(loop);
    const dt = now - last; last = now;
    if (!(dt > 0) || dt > 250) return; // tab-switch gap, ignore
    emaMs = emaMs * 0.92 + dt * 0.08; fps = 1000 / emaMs;
    frames++; accMs += dt;
    followShadow();
    if (frames >= 60) { // ~1s window: step down fast, up slow (hysteresis)
      const avg = accMs / frames; frames = 0; accMs = 0;
      if (cooldown > 0) cooldown--;
      else if (avg > 20 && stepIdx > 0) { stepIdx--; applyRatio('slow ' + avg.toFixed(1) + 'ms'); cooldown = 2; calm = 0; }
      else if (avg < 12.5 && stepIdx < STEPS.length - 1) { if (++calm >= 3) { stepIdx++; applyRatio('calm ' + avg.toFixed(1) + 'ms'); calm = 0; cooldown = 2; } }
      else calm = 0;
      if (hudOn) { const s = stats(); hud.textContent = `PERF ${s.fps}fps ${s.frameMs}ms\ncalls ${s.drawCalls} tris ${s.triangles}\ngeo ${s.geometries} tex ${s.textures} pr ${s.pixelRatio}`; }
    }
  }
  raf = requestAnimationFrame(loop);

  // --- helpers other modules can use (opt-in, nothing auto-mutated) ---
  function disposeObject(root, { materials = true } = {}) {
    let n = 0;
    root?.traverse?.(o => {
      if (o.geometry?.dispose) { o.geometry.dispose(); n++; }
      if (materials && o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => {
        for (const k in mt) if (mt[k]?.isTexture) mt[k].dispose();
        mt.dispose?.();
      });
    });
    root?.parent?.remove(root);
    return n;
  }
  function makePool(create, reset) {
    const free = [], live = new Set();
    return {
      acquire(...a) { const o = free.pop() || create(...a); live.add(o); return o; },
      release(o) { if (!live.delete(o)) return; reset?.(o); free.push(o); },
      get liveCount() { return live.size; }, get freeCount() { return free.length; },
    };
  }
  // Constant light count = no shader recompile hitches. Pool point lights.
  const lightPool = scene ? makePool(
    () => { const l = new THREE.PointLight(0xffffff, 0, 18, 2); l.visible = false; scene.add(l); return l; },
    l => { l.visible = false; l.intensity = 0; }) : null;
  function acquireLight({ color = 0xffffff, intensity = 1, distance = 18, position } = {}) {
    if (!lightPool) return null;
    const l = lightPool.acquire(); l.color.set(color); l.intensity = intensity; l.distance = distance;
    if (position) l.position.copy(position); l.visible = true; return l;
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  function makeInstanced(geometry, material, transforms, { colors, castShadow = false, receiveShadow = false } = {}) {
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((t, i) => {
      _e.set(t.rx || 0, t.ry || 0, t.rz || 0); _q.setFromEuler(_e);
      _v.set(t.x || 0, t.y || 0, t.z || 0);
      const sc = t.scale ?? 1; _s.set(t.sx ?? sc, t.sy ?? sc, t.sz ?? sc);
      mesh.setMatrixAt(i, _m.compose(_v, _q, _s));
      if (colors?.[i] != null) mesh.setColorAt(i, new THREE.Color(colors[i]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = castShadow; mesh.receiveShadow = receiveShadow;
    mesh.frustumCulled = true; // chunk by block when calling, so culling works
    return mesh;
  }
  function makeBatched(items, material) { // items: [{geometry, matrix}] one material/atlas
    if (!THREE.BatchedMesh) { const g = new THREE.Group(); items.forEach(it => { const ms = new THREE.Mesh(it.geometry, material); if (it.matrix) ms.applyMatrix4(it.matrix); g.add(ms); }); g.userData.batchedFallback = true; return g; }
    const maxV = items.reduce((a, i) => a + (i.geometry.attributes.position?.count || 0), 0);
    const maxI = items.reduce((a, i) => a + (i.geometry.index?.count || i.geometry.attributes.position?.count || 0), 0);
    const bm = new THREE.BatchedMesh(items.length, maxV, maxI, material);
    items.forEach(it => { const id = bm.addGeometry(it.geometry); if (it.matrix) bm.setMatrixAt(id, it.matrix); });
    return bm;
  }
  function census(root = scene) {
    const c = { meshes: 0, skinned: 0, transparent: 0, shadowCasters: 0, lights: 0, sprites: 0, estCalls: 0, repeatGroups: 0, repeatSaving: 0 };
    const groups = new Map();
    root?.traverse?.(o => {
      if (o.isLight) c.lights++;
      if (o.isSprite) { c.sprites++; c.estCalls++; }
      if (o.isMesh) {
        c.meshes++; c.estCalls++; if (o.castShadow) { c.shadowCasters++; c.estCalls++; }
        if (o.isSkinnedMesh) c.skinned++;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        if (mats.some(m => m?.transparent)) c.transparent++;
        if (!o.isSkinnedMesh && o.geometry && mats.length === 1 && !mats[0]?.transparent) {
          const k = o.geometry.uuid + '|' + mats[0].uuid;
          groups.set(k, (groups.get(k) || 0) + 1);
        }
      }
    });
    for (const n of groups.values()) if (n >= 4) { c.repeatGroups++; c.repeatSaving += n - 1; }
    return c;
  }

  const api = {
    stats, census, disposeObject, makePool, makeInstanced, makeBatched,
    acquireLight, releaseLight: l => lightPool?.release(l),
    toggleHud: () => setHud(!hudOn), setHud,
    setPixelRatioStep: i => { stepIdx = clamp(i, 0, STEPS.length - 1); return applyRatio('manual'); },
    lastChange: 'installed pr ' + STEPS[stepIdx],
    dispose() {
      disposed = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); hud.remove();
      renderer.shadowMap.autoUpdate = true;
      if (sun && origShadow) { Object.assign(sun.shadow.camera, { left: origShadow.l, right: origShadow.r, top: origShadow.t, bottom: origShadow.b }); sun.shadow.camera.updateProjectionMatrix(); }
    },
  };
  if (typeof window !== 'undefined') window.__perfGraft = api;
  return api;
}
export default installPerfGraft;
