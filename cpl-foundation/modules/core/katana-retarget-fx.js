// modules/core/katana-retarget-fx.js — Real Katana Clip Retargeting + Both-Hands Grip IK + Video FX
// Built directly from Pope's melee PvP reference video (atlas-refs/pope-melee-pvp-dec31.mp4):
//   - Frame 00:06: Both-hands overhead katana grip + cyan Soul-Step afterimage ghost
//   - Frame 00:10: Glowing cyan parry/deflect flash ring on timed block
//   - Frame 00:12: Vertical gold-white spark fountain right at blade intersection
// Non-invasive additive layer on top of Betty's modules/melee-pvp-dec31.js (zero overwrites!).

import { retargetClipByBoneMap, solveLeftHandForegripIK, detectSkeletonFamily } from './civ-retarget-ik.js';

export const KATANA_CLIP_MAP = {
  slash1: '2H_Melee_Attack_Slice',
  slash2: '2H_Melee_Attack_Chop',
  finisher: '2H_Melee_Attack_Spin',
  parry: 'Block',
  riposte: 'Block_Attack',
  hit: 'Block_Hit',
  dodgeL: 'Dodge_Left',
  dodgeR: 'Dodge_Right',
  knockdown: 'Death_A',
};

export function createKatanaRetargetFX({ THREE, scene, player }) {
  const root = new THREE.Group();
  root.name = 'katana-retarget-fx';
  scene.add(root);

  const retargetedCache = new Map();
  const sparks = [];
  const afterimages = [];
  const sparkGeo = new THREE.BoxGeometry(0.06, 0.22, 0.06);
  const ghostGeo = new THREE.CylinderGeometry(0.28, 0.34, 1.65, 8);

  // Cyan parry/deflect flash ring (frame 00:10)
  const parryRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.88, 24),
    new THREE.MeshBasicMaterial({ color: 0x38f2ff, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  parryRing.rotation.x = -Math.PI / 2;
  parryRing.position.y = 1.0;
  root.add(parryRing);

  let parryFlash = 0;
  let lastStats = { slashes: 0, parries: 0, dodges: 0, hits: 0 };
  let totalClashes = 0, totalGhosts = 0, totalParryFlashes = 0;

  // Retarget a real KayKit melee clip onto any supported skeleton family
  function retargetKatanaClip(clip, dstFamily) {
    if (!clip) return null;
    const key = `${clip.name}|kaykit->${dstFamily}`;
    if (retargetedCache.has(key)) return retargetedCache.get(key);
    const out = retargetClipByBoneMap(THREE, clip, 'kaykit', dstFamily);
    if (out) retargetedCache.set(key, out);
    return out;
  }

  // Vertical spark clash fountain matching Pope video frame 00:12
  function spawnClashSparks(x, y, z, count = 14) {
    totalClashes++;
    for (let i = 0; i < count; i++) {
      if (sparks.length > 60) { const old = sparks.shift(); root.remove(old.mesh); }
      const mat = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : 0xffd24a, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.set(x, y, z);
      root.add(m);
      sparks.push({
        mesh: m, mat,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 3.4 + Math.random() * 4.8,
        vz: (Math.random() - 0.5) * 2.2,
        life: 0.36 + Math.random() * 0.22,
        maxLife: 0.58,
      });
    }
  }

  // Translucent cyan Soul-Step afterimage ghost matching Pope video frame 00:06
  function spawnCyanAfterimage(x, z) {
    totalGhosts++;
    if (afterimages.length > 8) { const old = afterimages.shift(); root.remove(old.mesh); }
    const mat = new THREE.MeshBasicMaterial({ color: 0x2eeeff, transparent: true, opacity: 0.62 });
    const m = new THREE.Mesh(ghostGeo, mat);
    m.position.set(x, 0.85, z);
    root.add(m);
    afterimages.push({ mesh: m, mat, life: 0.45, maxLife: 0.45 });
  }

  function triggerParryFlash(x, z) {
    totalParryFlashes++;
    parryFlash = 0.5;
    parryRing.position.set(x, 0.95, z);
    parryRing.scale.set(1, 1, 1);
  }

  function step(dt) {
    if (dt <= 0) return;
    const mp = typeof window !== 'undefined' ? window.__meleePvp : null;
    if (mp && typeof mp.stats === 'function' && player) {
      const s = mp.stats();
      const px = player.position.x, pz = player.position.z;
      if (s.hits > lastStats.hits) spawnClashSparks(px, 1.35, pz, 14);
      if (s.parries > lastStats.parries) { triggerParryFlash(px, pz); spawnClashSparks(px, 1.45, pz, 18); }
      if (s.dodges > lastStats.dodges) spawnCyanAfterimage(px, pz);
      if (s.slashes > lastStats.slashes && s.slashes > 0) {
        // Both-hands katana grip IK on player body during slash!
        const fam = detectSkeletonFamily(player);
        if (fam) solveLeftHandForegripIK(THREE, player, player, { family: fam, foregripOffsetZ: 0.14 });
      }
      lastStats = { slashes: s.slashes || 0, parries: s.parries || 0, dodges: s.dodges || 0, hits: s.hits || 0 };
    }

    // Animate clash sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) { root.remove(sp.mesh); sparks.splice(i, 1); continue; }
      sp.vy -= 12 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.mat.opacity = Math.max(0, sp.life / sp.maxLife);
    }

    // Fade cyan Soul-Step afterimages
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const g = afterimages[i];
      g.life -= dt;
      if (g.life <= 0) { root.remove(g.mesh); afterimages.splice(i, 1); continue; }
      g.mat.opacity = Math.max(0, (g.life / g.maxLife) * 0.62);
    }

    // Expand cyan parry deflect ring
    if (parryFlash > 0) {
      parryFlash = Math.max(0, parryFlash - dt);
      const t = 1 - parryFlash / 0.5;
      const sc = 1 + t * 2.4;
      parryRing.scale.set(sc, sc, 1);
      parryRing.material.opacity = (1 - t) * 0.85;
    } else {
      parryRing.material.opacity = 0;
    }
  }

  const api = {
    clipMap: KATANA_CLIP_MAP,
    retargetKatanaClip,
    spawnClashSparks,
    spawnCyanAfterimage,
    triggerParryFlash,
    step,
    audit: () => ({
      retargetedKatanaClips: retargetedCache.size,
      totalClashes,
      totalGhosts,
      totalParryFlashes,
      clipMapKeys: Object.keys(KATANA_CLIP_MAP),
    }),
  };
  if (typeof window !== 'undefined') window.__katanaRetargetFX = api;
  return api;
}

export default createKatanaRetargetFX;
