// modules/core/civ-retarget-ik.js — Canonical Bone-Map Retargeter + Left-Hand Foregrip 2-Bone IK
// Implements Soul Notes Bible directives:
//   - retarget-addon-presets (#5): single canonical bone-map JSON across KayKit, Low-Poly PT, Orc, Minion
//   - three-skeletonutils-retarget (#8): runtime track-level AnimationClip retargeting by bone name
//   - handgrip-bone-attach (#9) + ccdik-aim (#10): analytical law-of-cosines 2-bone IK keeping left
//     palm locked to gun Foregrip socket every frame with pole vector (never backward elbow).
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
  let has = new Set();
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
// using canonical bone names (never mutates the original clip).
export function retargetClipByBoneMap(THREE, clip, srcFamily, dstFamily, opts = {}) {
  if (!clip || !clip.tracks) return null;
  const srcRev = buildReverseMap(srcFamily);
  const dstMap = CANONICAL_BONE_MAP[dstFamily];
  if (!dstMap) return null;

  const newTracks = [];
  const skipPositions = opts.skipPositions !== false; // preserve target proportions!
  for (const track of clip.tracks) {
    const dotIdx = track.name.lastIndexOf('.');
    if (dotIdx <= 0) continue;
    const rawBone = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);
    const canon = srcRev[rawBone.toLowerCase()];
    if (!canon) continue;
    const targetBone = dstMap[canon];
    if (!targetBone) continue;
    // Skip root translation tracks on retarget so 1.78m civs don't stretch to KayKit height
    if (skipPositions && prop === 'position' && canon !== 'hips') continue;
    const cloned = track.clone();
    cloned.name = `${targetBone}.${prop}`;
    newTracks.push(cloned);
  }
  if (!newTracks.length) return null;
  return new THREE.AnimationClip(`${clip.name}__${dstFamily}`, clip.duration, newTracks);
}

// Analytical law-of-cosines 2-bone IK solver for left support arm -> gun Foregrip socket.
// Must run AFTER mixer.update() and AFTER gun attachment transform updates.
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

  // Find Foregrip socket on gun, or default forward offset along +Z
  let foregrip = null;
  gunObj.traverse(o => { if (o && /foregrip|handguard|support/i.test(o.name || '')) foregrip = o; });
  const targetW = new THREE.Vector3();
  if (foregrip) {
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

  // Law of cosines for shoulder angle alpha
  const cosAlpha = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const alpha = Math.acos(cosAlpha);

  // Pole target: down and slightly left/outward from shoulder so elbow bends naturally
  const pole = new THREE.Vector3(-0.35, -0.85, -0.2).normalize();
  const bendAxis = new THREE.Vector3().crossVectors(dir, pole).normalize();
  if (bendAxis.lengthSq() < 1e-4) bendAxis.set(0, 1, 0);

  // Desired elbow direction & position in world space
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

  // Aim lower arm from new elbow position straight at target foregrip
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

  const finalHandW = new THREE.Vector3();
  hand.getWorldPosition(finalHandW);
  const residual = finalHandW.distanceTo(targetW);
  return { ok: true, family, residual: +residual.toFixed(4), foregripUsed: !!foregrip };
}

export function createCivRetargetIK({ THREE }) {
  const clipCache = new Map();
  let lastIKStats = { solved: 0, maxResidual: 0, families: {} };

  function retargetCached(clip, srcFamily, dstFamily) {
    if (!clip) return null;
    const key = `${clip.name}|${srcFamily}->${dstFamily}`;
    if (clipCache.has(key)) return clipCache.get(key);
    const r = retargetClipByBoneMap(THREE, clip, srcFamily, dstFamily);
    if (r) clipCache.set(key, r);
    return r;
  }

  function step() {
    const pg = window.__playable;
    if (!pg || !pg.state || !pg.state.fighters) return;
    let solved = 0, maxR = 0;
    const fams = {};
    for (const f of pg.state.fighters) {
      if (!f || !f.group || !f.gunObj || f.dead) continue;
      const fam = detectSkeletonFamily(f.group);
      if (fam) fams[fam] = (fams[fam] || 0) + 1;
      const res = solveLeftHandForegripIK(THREE, f.group, f.gunObj, { family: fam });
      if (res.ok) {
        solved++;
        if (res.residual > maxR) maxR = res.residual;
      }
    }
    lastIKStats = { solved, maxResidual: +maxR.toFixed(4), families: fams };
  }

  const api = {
    BONE_MAP: CANONICAL_BONE_MAP,
    detectSkeletonFamily,
    retargetClip: retargetCached,
    solveLeftHandIK: (charRoot, gunObj, opts) => solveLeftHandForegripIK(THREE, charRoot, gunObj, opts),
    step,
    audit: () => ({
      retargetedClipsCached: clipCache.size,
      ...lastIKStats,
    }),
  };
  window.__civRetargetIK = api;
  return api;
}

export default createCivRetargetIK;
