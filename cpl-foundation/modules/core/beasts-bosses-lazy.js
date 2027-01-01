// modules/core/beasts-bosses-lazy.js — Lazy Beast & Boss Rig Pipeline (Bible §8.3–§8.5)
// Covers the 12 remaining unshipped rigs (10 gobkit animals + orc-cook + war-boar):
//   - Strict per-kind normalize contract (never raw 343–511cm giants, never floating boar!)
//   - kind='beast' forbids gun attachment; orc-cook uses lowercase CLIPMAP (walk/idle/run/attack/hurt)
//   - Zero upfront load & zero 404 spam: HEAD-checks asset URL lazily on spawn/entry before GLB fetch.
// Originals stay untouched; drop the 12 GLBs into cpl-foundation/assets/rigs/ and they hydrate live.

export const BEAST_BOSS_MANIFEST = [
  // 10 gobkit animals (16j, single 'clip', native bbox 343–511 units -> normalize by axis!)
  { id: 'Anglerfish', glb: 'assets/rigs/Anglerfish.glb', kind: 'beast', axis: 'depth',  target: 0.90, yOffset: -0.6, habitat: 'harbor',   hostile: true,  allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.6, walk: 1.0, run: 1.6 } },
  { id: 'Bat',        glb: 'assets/rigs/Bat.glb',        kind: 'beast', axis: 'width',  target: 0.60, yOffset:  4.2, habitat: 'void',     hostile: false, allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.8, walk: 1.2, run: 1.8 } },
  { id: 'Corgi',      glb: 'assets/rigs/Corgi.glb',      kind: 'beast', axis: 'height', target: 0.35, yOffset:  0.0, habitat: 'market',   hostile: false, allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.6, walk: 1.0, run: 1.6 } },
  { id: 'Duck',       glb: 'assets/rigs/Duck.glb',       kind: 'beast', axis: 'height', target: 0.40, yOffset:  0.0, habitat: 'park',     hostile: false, allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.6, walk: 1.0, run: 1.5 } },
  { id: 'Hippo',      glb: 'assets/rigs/Hippo.glb',      kind: 'beast', axis: 'height', target: 1.40, yOffset:  0.0, habitat: 'harbor',   hostile: true,  allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.5, walk: 0.9, run: 1.5 } },
  { id: 'Jellyfish',  glb: 'assets/rigs/Jellyfish.glb',  kind: 'beast', axis: 'height', target: 0.80, yOffset: -0.4, habitat: 'harbor',   hostile: true,  allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.5, walk: 0.8, run: 1.2 } },
  { id: 'Platypus',   glb: 'assets/rigs/Platypus.glb',   kind: 'beast', axis: 'height', target: 0.35, yOffset:  0.0, habitat: 'park',     hostile: false, allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.6, walk: 1.0, run: 1.5 } },
  { id: 'Red',        glb: 'assets/rigs/Red.glb',        kind: 'beast', axis: 'height', target: 0.60, yOffset:  0.0, habitat: 'staging',  hostile: false, allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.6, walk: 1.0, run: 1.5 }, note: 'Species TBD — grade in Everything Building before wild spawn' },
  { id: 'Rhino',      glb: 'assets/rigs/Rhino.glb',      kind: 'beast', axis: 'height', target: 1.70, yOffset:  0.0, habitat: 'void',     hostile: true,  allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.5, walk: 0.9, run: 1.6 } },
  { id: 'Shark',      glb: 'assets/rigs/Shark.glb',      kind: 'beast', axis: 'depth',  target: 2.50, yOffset: -0.5, habitat: 'harbor',   hostile: true,  allowGun: false, clips: { idle: 'clip', walk: 'clip', run: 'clip' }, scales: { idle: 0.6, walk: 1.0, run: 1.7 } },
  // 2 free-rigged (orc-cook 78j UE lowercase clips; war-boar 37j quadruped mount)
  { id: 'orc-cook',   glb: 'assets/rigs/orc-cook.glb',   kind: 'boss',  axis: 'height', target: 1.95, yOffset:  0.0, habitat: 'market',   hostile: false, allowGun: true,  clips: { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', hurt: 'hurt' }, scales: { idle: 1, walk: 1, run: 1 } },
  { id: 'war-boar',   glb: 'assets/rigs/war-boar.glb',   kind: 'beast', axis: 'height', target: 1.10, yOffset:  0.0, habitat: 'void',     hostile: true,  allowGun: false, clips: { idle: 'walk', walk: 'walk', run: 'walk' }, scales: { idle: 0.25, walk: 1.0, run: 2.2 }, mountable: true },
];

export function normalizeBeastOrBoss(THREE, root, spec) {
  if (!THREE || !root || !spec) return { ok: false, reason: 'missing-args' };
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const native = spec.axis === 'width' ? size.x : spec.axis === 'depth' ? size.z : size.y;
  if (!isFinite(native) || native <= 0) return { ok: false, reason: 'invalid-bbox' };
  const scaleFactor = spec.target / native;
  root.scale.multiplyScalar(scaleFactor);
  // Re-ground feet/belly cleanly after scaling (fixes floating war-boar ymin=+0.288 & shark waterline)
  const postBox = new THREE.Box3().setFromObject(root);
  root.position.y += (spec.yOffset || 0) - postBox.min.y;
  root.userData.__beastNormalized = { id: spec.id, axis: spec.axis, native: +native.toFixed(3), target: spec.target, scale: +scaleFactor.toFixed(4) };
  return { ok: true, scale: scaleFactor, yOffset: root.position.y };
}

export function createBeastsBossesLazy({ THREE, scene }) {
  const group = new THREE.Group();
  group.name = 'beasts-bosses-lazy';
  scene.add(group);

  const loaded = new Map();
  const missingOnServer = new Set();

  async function probeAvailable(url) {
    if (typeof fetch !== 'function') return false;
    try {
      const r = await fetch(url, { method: 'HEAD' });
      return r.ok;
    } catch (e) {
      return false;
    }
  }

  async function spawnById(id, x = 0, z = 0) {
    const spec = BEAST_BOSS_MANIFEST.find(m => m.id.toLowerCase() === String(id).toLowerCase());
    if (!spec) return { ok: false, reason: 'unknown-id' };
    if (missingOnServer.has(spec.id)) return { ok: false, reason: 'glb-not-copied-yet' };
    if (typeof window === 'undefined' || typeof window.__cplLoadGLB !== 'function') {
      return { ok: false, reason: 'no-loader' };
    }
    const ok = await probeAvailable(spec.glb);
    if (!ok) {
      missingOnServer.add(spec.id);
      return { ok: false, reason: 'glb-not-copied-yet', expected: spec.glb };
    }
    const gltf = await window.__cplLoadGLB(spec.glb);
    const model = gltf && gltf.scene ? gltf.scene : gltf;
    if (!model) return { ok: false, reason: 'empty-gltf' };
    model.position.set(x, 0, z);
    normalizeBeastOrBoss(THREE, model, spec);
    model.userData.allowGun = spec.allowGun;
    model.userData.kind = spec.kind;
    group.add(model);
    loaded.set(spec.id, { spec, model, x, z });
    return { ok: true, id: spec.id, kind: spec.kind, allowGun: spec.allowGun, normalized: model.userData.__beastNormalized };
  }

  const api = {
    manifest: BEAST_BOSS_MANIFEST,
    spawnById,
    normalize: (root, id) => {
      const spec = BEAST_BOSS_MANIFEST.find(m => m.id === id);
      return spec ? normalizeBeastOrBoss(THREE, root, spec) : { ok: false, reason: 'unknown-id' };
    },
    audit: () => ({
      totalManifest: BEAST_BOSS_MANIFEST.length,
      loadedCount: loaded.size,
      missingOnServer: [...missingOnServer],
      items: BEAST_BOSS_MANIFEST.map(m => ({ id: m.id, kind: m.kind, axis: m.axis, target: m.target, allowGun: m.allowGun, habitat: m.habitat, loaded: loaded.has(m.id) })),
    }),
  };
  window.__beastsBosses = api;
  return api;
}

export default createBeastsBossesLazy;
