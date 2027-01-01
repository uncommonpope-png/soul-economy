// modules/core/civ-retarget-ik.js — Canonical Bone-Map Retargeter, Task Clip Synthesizer,
// Reload Magazine Hand Journey & Left-Hand Foregrip 2-Bone IK
// Implements Soul Notes Bible directives:
//   - retarget-addon-presets (#5): canonical bone-map across KayKit, Low-Poly PT, Orc, Minion
//   - quaternius-ual-cc0 (#7) & three-skeletonutils-retarget (#8): runtime track-level AnimationClip
//     retargeting from shipped CC0 KayKit clips onto 19j civilians + keyframed task clips (rob/chop/hammer/carry)
//   - handgrip-bone-attach (#9) + ccdik-aim (#10): analytical law-of-cosines 2-bone IK keeping left
//     palm locked to gun Foregrip socket every frame, plus reload magazine pull/seat hand journey.
// Zero external dependencies; additive; runs on single rAF tick via aaa-graphics.js.

export const CANONICAL_BONE_MAP = {
  kaykit: {
    hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head',
    upperArmL: 'upperarm.l', lowerArmL: 'lowerarm.l', handL: 'hand.l', gripL: 'handslot.l',
    upperArmR: 'upperarm.r', lowerArmR: 'lowerarm.r', handR: 'hand.r', gripR: 'handslot.r',
    thighL: 'upperleg.l', shinL: 'lowerleg.l', footL: 'foot.l',
    thighR: 'upperleg.r', shinR: 'lowerleg.r', footR: 'foot.r',
  },
  lowpoly: {
    hips: 'Quadril', spine: 'Coluna', chest: 'Peito', neck: 'Pescoco', head: 'Cabeca',
    upperArmL: 'Braco_E', lowerArmL: 'Antebraco_E', handL: 'Mao_E', gripL: 'Mao_E',
    upperArmR: 'Braco_D', lowerArmR: 'Antebraco_D', handR: 'Mao_D', gripR: 'Mao_D',
    thighL: 'Coxa_E', shinL: 'Canela_E', footL: 'Pe_E',
    thighR: 'Coxa_D', shinR: 'Canela_D', footR: 'Pe_D',
  },
  orc: {
    hips: 'Hip', spine: 'Waist', chest: 'Spine02', neck: 'Neck', head: 'Head',
    upperArmL: 'L_Upperarm', lowerArmL: 'L_Forearm', handL: 'L_Hand', gripL: 'L_Hand',
    upperArmR: 'R_Upperarm', lowerArmR: 'R_Forearm', handR: 'R_Hand', gripR: 'R_Hand',
    thighL: 'L_Thigh', shinL: 'L_Calf', footL: 'L_Foot',
    thighR: 'R_Thigh', shinR: 'R_Calf', footR: 'R_Foot',
  },
  minion: {
    hips: 'Hips', spine: 'Root', chest: 'Root', neck: 'Head', head: 'Head',
    upperArmL: 'LeftArm', lowerArmL: 'LeftArm', handL: 'LeftArm', gripL: 'LeftArm',
    upperArmR: 'RightArm', lowerArmR: 'RightArm', handR: 'RightArm', gripR: 'RightArm',
  },
};

export function detectSkeletonFamily(root) {
  if (!root || !root.traverse) return null;
  const has = new Set();
  root.traverse(o => { if (o && o.name) has.add(o.name); });
  if (has.has('Mao_D') || has.has('Quadril')) return 'lowpoly';
  if (has.has('handslot.r') || has.has('upperarm.r')) return 'kaykit';
  if (has.has('R_Hand') && has.has('Waist')) return 'orc';
  if (has.has('RightArm') && has.has('Hips') && !has.has('upperleg.r')) return 'minion';
  return null;
}

export function buildReverseMap(family) {
  const map = CANONICAL_BONE_MAP[family];
  if (!map) return {};
  const rev = {};
  for (const [canon, boneName] of Object.entries(map)) {
    rev[boneName.toLowerCase()] = canon;
  }
  return rev;
}

// Retargets a Three.js AnimationClip track-by-track from sourceFamily -> targetFamily
export function retargetClipByBoneMap(THREE, clip, srcFamily, dstFamily, opts = {}) {
  if (!clip || !clip.tracks) return null;
  const srcRev = buildReverseMap(srcFamily);
  const dstMap = CANONICAL_BONE_MAP[dstFamily];
  if (!dstMap) return null;

  const newTracks = [];
  const skipPositions = opts.skipPositions !== false;
  for (const track of clip.tracks) {
    const dotIdx = track.name.lastIndexOf('.');
    if (dotIdx <= 0) continue;
    const rawBone = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);
    const canon = srcRev[rawBone.toLowerCase()];
    if (!canon) continue;
    const targetBone = dstMap[canon];
    if (!targetBone) continue;
    if (skipPositions && prop === 'position' && canon !== 'hips') continue;
    const cloned = track.clone();
    cloned.name = `${targetBone}.${prop}`;
    newTracks.push(cloned);
  }
  if (!newTracks.length) return null;
  const out = new THREE.AnimationClip(opts.keepName ? clip.name : `${clip.name}__${dstFamily}`, clip.duration, newTracks);
  out.userData = { retargetedFrom: srcFamily, targetFamily: dstFamily, sourceClip: clip.name };
  return out;
}

// Euler -> Quaternion helper without requiring full Three Euler in unit tests
function eulerToQuat(rx, ry, rz) {
  const c1 = Math.cos(rx / 2), s1 = Math.sin(rx / 2);
  const c2 = Math.cos(ry / 2), s2 = Math.sin(ry / 2);
  const c3 = Math.cos(rz / 2), s3 = Math.sin(rz / 2);
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3,
  ];
}

// Synthesizes real bone-keyframed AnimationClips for task verbs absent from raw packs
// (Surrender_HandsUp for rob, Worker_Chop, Worker_Hammer, Worker_Carry, plus fallback combat set)
export function synthesizeTaskClips(THREE, family) {
  const map = CANONICAL_BONE_MAP[family];
  if (!map || !THREE.AnimationClip || !THREE.QuaternionKeyframeTrack) return {};
  const QTrack = THREE.QuaternionKeyframeTrack;
  const mkTrack = (bone, times, eulers) => {
    const vals = [];
    for (const [x, y, z] of eulers) vals.push(...eulerToQuat(x, y, z));
    return new QTrack(`${bone}.quaternion`, times, vals);
  };

  const clips = {};
  // 1. Hands-up robbery surrender clip (both arms raised, slight nervous sway)
  clips.Surrender_HandsUp = new THREE.AnimationClip('Surrender_HandsUp', 1.2, [
    mkTrack(map.upperArmL, [0, 0.35, 0.8, 1.2], [[0, 0, 0], [-2.55, 0.2, 0.35], [-2.62, 0.15, 0.30], [-2.55, 0.2, 0.35]]),
    mkTrack(map.upperArmR, [0, 0.35, 0.8, 1.2], [[0, 0, 0], [-2.55, -0.2, -0.35], [-2.62, -0.15, -0.30], [-2.55, -0.2, -0.35]]),
    mkTrack(map.lowerArmL, [0, 0.35, 1.2], [[0, 0, 0], [-0.35, 0, 0], [-0.35, 0, 0]]),
    mkTrack(map.lowerArmR, [0, 0.35, 1.2], [[0, 0, 0], [-0.35, 0, 0], [-0.35, 0, 0]]),
  ]);

  // 2. Worker Chop / Harvest clip
  clips.Worker_Chop = new THREE.AnimationClip('Worker_Chop', 0.85, [
    mkTrack(map.spine, [0, 0.35, 0.55, 0.85], [[0.08, 0, 0], [-0.18, 0.15, 0], [0.28, -0.12, 0], [0.08, 0, 0]]),
    mkTrack(map.upperArmR, [0, 0.35, 0.55, 0.85], [[-0.9, 0, 0], [-2.3, 0.2, 0], [-0.45, -0.1, 0], [-0.9, 0, 0]]),
    mkTrack(map.lowerArmR, [0, 0.35, 0.55, 0.85], [[-0.5, 0, 0], [-0.85, 0, 0], [-0.2, 0, 0], [-0.5, 0, 0]]),
  ]);

  // 3. Worker Hammer / Build clip
  clips.Worker_Hammer = new THREE.AnimationClip('Worker_Hammer', 0.6, [
    mkTrack(map.upperArmR, [0, 0.25, 0.4, 0.6], [[-1.1, 0, 0], [-1.95, 0, 0], [-0.75, 0, 0], [-1.1, 0, 0]]),
    mkTrack(map.lowerArmR, [0, 0.25, 0.4, 0.6], [[-0.6, 0, 0], [-1.1, 0, 0], [-0.25, 0, 0], [-0.6, 0, 0]]),
  ]);

  // 4. Worker Carry Crate / Bundle clip
  clips.Worker_Carry = new THREE.AnimationClip('Worker_Carry', 1.0, [
    mkTrack(map.upperArmL, [0, 0.5, 1.0], [[-1.35, 0.22, 0], [-1.42, 0.22, 0], [-1.35, 0.22, 0]]),
    mkTrack(map.upperArmR, [0, 0.5, 1.0], [[-1.35, -0.22, 0], [-1.42, -0.22, 0], [-1.35, -0.22, 0]]),
    mkTrack(map.lowerArmL, [0, 1.0], [[-0.75, 0, 0], [-0.75, 0, 0]]),
    mkTrack(map.lowerArmR, [0, 1.0], [[-0.75, 0, 0], [-0.75, 0, 0]]),
  ]);

  for (const c of Object.values(clips)) c.userData = { synthesizedFor: family };
  return clips;
}

// Computes the dynamic left-hand target during reload (Bible Deep Expansion #2:
// foregrip -> magazine pull -> drop/new mag -> seat mag -> return to foregrip)
export function getReloadHandLocalTarget(reloadProgress, foregripZ = 0.28) {
  const p = Math.max(0, Math.min(1, reloadProgress || 0));
  if (p <= 0.01 || p >= 0.99) return { x: 0, y: 0.02, z: foregripZ, phase: 'foregrip' };
  if (p < 0.25) {
    const t = p / 0.25;
    return { x: 0, y: 0.02 * (1 - t) - 0.08 * t, z: foregripZ * (1 - t) + 0.02 * t, phase: 'reach-mag' };
  }
  if (p < 0.55) {
    const t = (p - 0.25) / 0.30;
    return { x: -0.06 * Math.sin(t * Math.PI), y: -0.08 - 0.16 * Math.sin(t * Math.PI), z: 0.02, phase: 'pull-swap-mag' };
  }
  if (p < 0.78) {
    const t = (p - 0.55) / 0.23;
    return { x: 0, y: -0.09 + 0.03 * Math.sin(t * Math.PI), z: 0.02 + 0.06 * t, phase: 'seat-rack' };
  }
  const t = (p - 0.78) / 0.22;
  return { x: 0, y: -0.06 * (1 - t) + 0.02 * t, z: 0.08 * (1 - t) + foregripZ * t, phase: 'return-foregrip' };
}

// Analytical law-of-cosines 2-bone IK solver for left support arm -> gun Foregrip (or magwell during reload).
export function solveLeftHandForegripIK(THREE, charRoot, gunObj, opts = {}) {
  if (!THREE || !charRoot || !gunObj) return { ok: false, reason: 'missing-args' };
  const family = opts.family || detectSkeletonFamily(charRoot);
  if (!family || family === 'minion') return { ok: false, reason: 'unsupported-family' };
  const map = CANONICAL_BONE_MAP[family];
  const bones = {};
  charRoot.traverse(o => { if (o && o.name) bones[o.name] = o; });
  const upper = bones[map.upperArmL];
  const lower = bones[map.lowerArmL];
  const hand = bones[map.handL];
  if (!upper || !lower || !hand) return { ok: false, reason: 'missing-left-arm-bones' };

  let foregrip = null;
  gunObj.traverse(o => { if (o && /foregrip|handguard|support/i.test(o.name || '')) foregrip = o; });
  const targetW = new THREE.Vector3();
  const reloadP = opts.reloadProgress || 0;
  if (reloadP > 0.01 && reloadP < 0.99) {
    const loc = getReloadHandLocalTarget(reloadP, opts.foregripOffsetZ || 0.28);
    targetW.set(loc.x, loc.y, loc.z);
    gunObj.localToWorld(targetW);
  } else if (foregrip) {
    foregrip.getWorldPosition(targetW);
  } else {
    targetW.set(0, 0.02, opts.foregripOffsetZ || 0.28);
    gunObj.localToWorld(targetW);
  }

  const pS = new THREE.Vector3();
  const pE = new THREE.Vector3();
  const pH = new THREE.Vector3();
  upper.getWorldPosition(pS);
  lower.getWorldPosition(pE);
  hand.getWorldPosition(pH);

  const l1 = Math.max(0.05, pS.distanceTo(pE));
  const l2 = Math.max(0.05, pE.distanceTo(pH));
  const toT = targetW.clone().sub(pS);
  const maxReach = (l1 + l2) * 0.99;
  const dist = Math.min(maxReach, Math.max(Math.abs(l1 - l2) + 0.01, toT.length()));
  const dir = toT.normalize();

  const cosAlpha = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const alpha = Math.acos(cosAlpha);

  const pole = new THREE.Vector3(-0.35, -0.85, -0.2).normalize();
  const bendAxis = new THREE.Vector3().crossVectors(dir, pole).normalize();
  if (bendAxis.lengthSq() < 1e-4) bendAxis.set(0, 1, 0);

  const upperDir = dir.clone().applyAxisAngle(bendAxis, alpha).normalize();
  const curUpperDir = pE.clone().sub(pS).normalize();
  if (upper.parent) {
    const parentQ = new THREE.Quaternion();
    upper.parent.getWorldQuaternion(parentQ);
    const deltaQ = new THREE.Quaternion().setFromUnitVectors(curUpperDir, upperDir);
    const worldQ = new THREE.Quaternion();
    upper.getWorldQuaternion(worldQ);
    const nextWorldQ = deltaQ.multiply(worldQ);
    upper.quaternion.copy(parentQ.invert().multiply(nextWorldQ));
    upper.updateMatrixWorld(true);
  }

  const pENew = new THREE.Vector3();
  const pHNew = new THREE.Vector3();
  lower.getWorldPosition(pENew);
  hand.getWorldPosition(pHNew);
  const curLowerDir = pHNew.clone().sub(pENew).normalize();
  const desiredLowerDir = targetW.clone().sub(pENew).normalize();
  if (lower.parent && curLowerDir.lengthSq() > 1e-4 && desiredLowerDir.lengthSq() > 1e-4) {
    const parentQ = new THREE.Quaternion();
    lower.parent.getWorldQuaternion(parentQ);
    const deltaQ = new THREE.Quaternion().setFromUnitVectors(curLowerDir, desiredLowerDir);
    const worldQ = new THREE.Quaternion();
    lower.getWorldQuaternion(worldQ);
    lower.quaternion.copy(parentQ.invert().multiply(deltaQ.multiply(worldQ)));
    lower.updateMatrixWorld(true);
  }

  // Copy grip orientation onto left hand bone so fingers wrap under barrel
  if (hand.parent && gunObj.getWorldQuaternion) {
    const gunQ = new THREE.Quaternion();
    const handParentQ = new THREE.Quaternion();
    gunObj.getWorldQuaternion(gunQ);
    hand.parent.getWorldQuaternion(handParentQ);
    hand.quaternion.copy(handParentQ.invert().multiply(gunQ));
    hand.updateMatrixWorld(true);
  }

  const finalHandW = new THREE.Vector3();
  hand.getWorldPosition(finalHandW);
  const residual = finalHandW.distanceTo(targetW);
  return { ok: true, family, residual: +residual.toFixed(4), foregripUsed: !!foregrip };
}

export function createCivRetargetIK({ THREE }) {
  const clipCache = new Map();
  const sharedCivCombatSet = new Map(); // stateClipName -> AnimationClip retargeted for lowpoly
  let kaykitHydrated = false;
  let kaykitHydrating = false;
  let riggedScenesPatched = false;
  let lastIKStats = { solved: 0, playerSolved: false, maxResidual: 0, families: {} };

  function retargetCached(clip, srcFamily, dstFamily, opts) {
    if (!clip) return null;
    const key = `${clip.name}|${srcFamily}->${dstFamily}|${opts && opts.keepName ? 'keep' : 'ren'}`;
    if (clipCache.has(key)) return clipCache.get(key);
    const r = retargetClipByBoneMap(THREE, clip, srcFamily, dstFamily, opts);
    if (r) clipCache.set(key, r);
    return r;
  }

  // Lazily pull shipped CC0 KayKit rogue.glb once and retarget combat clips onto lowpoly 19j civilians!
  async function hydrateSharedCombatSet(loadGLB) {
    if (kaykitHydrated || kaykitHydrating || typeof loadGLB !== 'function') return;
    kaykitHydrating = true;
    try {
      const gltf = await loadGLB('assets/rigs/rogue.glb');
      const anims = (gltf && gltf.animations) || [];
      const wanted = ['2H_Ranged_Shooting', '2H_Ranged_Reload', '2H_Ranged_Aiming', 'Hit_A', 'Death_A', '1H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', 'Dodge_Left', 'Block'];
      for (const w of wanted) {
        const src = anims.find(a => a.name === w);
        if (src) {
          const ret = retargetCached(src, 'kaykit', 'lowpoly', { keepName: true });
          if (ret) sharedCivCombatSet.set(w, ret);
        }
      }
      const synthLow = synthesizeTaskClips(THREE, 'lowpoly');
      for (const [k, v] of Object.entries(synthLow)) sharedCivCombatSet.set(k, v);
      kaykitHydrated = sharedCivCombatSet.size > 0;
    } catch (e) {
      // non-fatal
    } finally {
      kaykitHydrating = false;
    }
  }

  function step() {
    if (!kaykitHydrated && !kaykitHydrating && typeof window !== 'undefined' && typeof window.__cplLoadGLB === 'function') {
      hydrateSharedCombatSet(window.__cplLoadGLB);
    }

    // Also enrich Y-key rigged-scenes civilian/hero/skeleton bodies once opened!
    if (kaykitHydrated && !riggedScenesPatched && typeof window !== 'undefined' && window.__riggedScenes) {
      const rs = window.__riggedScenes;
      if (rs.CLIPS && !rs.CLIPS.rob.includes('Surrender_HandsUp')) {
        rs.CLIPS.rob.push('Surrender_HandsUp');
        riggedScenesPatched = true;
      }
    }

    const pg = typeof window !== 'undefined' ? window.__playable : null;
    let solved = 0, maxR = 0, playerSolved = false;
    const fams = {};

    // Solve both-hands IK on player body if armed!
    if (pg && pg.state && pg.state.playerRoot && pg.state.playerGunObj) {
      const pfam = detectSkeletonFamily(pg.state.playerRoot);
      const reloadP = pg.state.reloading ? (pg.state.reloadProgress || 0.5) : 0;
      const pres = solveLeftHandForegripIK(THREE, pg.state.playerRoot, pg.state.playerGunObj, { family: pfam, reloadProgress: reloadP });
      if (pres.ok) { playerSolved = true; solved++; if (pres.residual > maxR) maxR = pres.residual; }
    }

    if (pg && pg.state && pg.state.fighters) {
      for (const f of pg.state.fighters) {
        if (!f || !f.group || !f.gunObj || f.dead) continue;
        const fam = detectSkeletonFamily(f.group);
        if (fam) fams[fam] = (fams[fam] || 0) + 1;
        // Inject retargeted combat actions onto armed lowpoly civilians if missing
        if (fam === 'lowpoly' && kaykitHydrated && f.mixer && !f.__retargetHydrated) {
          f.__retargetHydrated = true;
          f.actions = f.actions || {};
          for (const [cname, clip] of sharedCivCombatSet.entries()) {
            if (!f.actions[cname]) f.actions[cname] = f.mixer.clipAction(clip);
          }
        }
        const res = solveLeftHandForegripIK(THREE, f.group, f.gunObj, { family: fam });
        if (res.ok) {
          solved++;
          if (res.residual > maxR) maxR = res.residual;
        }
      }
    }
    lastIKStats = { solved, playerSolved, maxResidual: +maxR.toFixed(4), families: fams };
  }

  const api = {
    BONE_MAP: CANONICAL_BONE_MAP,
    detectSkeletonFamily,
    retargetClip: retargetCached,
    synthesizeTaskClips: fam => synthesizeTaskClips(THREE, fam),
    getReloadHandLocalTarget,
    solveLeftHandIK: (charRoot, gunObj, opts) => solveLeftHandForegripIK(THREE, charRoot, gunObj, opts),
    hydrateSharedCombatSet,
    step,
    audit: () => ({
      retargetedClipsCached: clipCache.size,
      sharedCivCombatClips: [...sharedCivCombatSet.keys()],
      kaykitHydrated,
      ...lastIKStats,
    }),
  };
  if (typeof window !== 'undefined') window.__civRetargetIK = api;
  return api;
}

export default createCivRetargetIK;
