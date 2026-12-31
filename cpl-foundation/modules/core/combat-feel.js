// modules/core/combat-feel.js — Real weapon feel, layered upper/lower-body clips,
// per-weapon poses, spine aim, analytical left-hand 2-bone IK reach, spring recoil,
// screen shake, hitstop, and death collapse helpers.
// Zero external dependencies; pure Three.js helpers + unit-testable math.

export const LOWER_BONE_RE = /(hip|pelvis|root|thigh|upperleg|upper_leg|leg|shin|calf|lowerleg|lower_leg|knee|foot|ankle|toe)/i;
export const UPPER_BONE_RE = /(spine|chest|torso|neck|head|clavicle|shoulder|upperarm|upper_arm|forearm|lowerarm|lower_arm|arm|hand|wrist|finger|thumb)/i;

// Distinct pose angles per weapon class (replaces the old single hard-coded 4-angle pose)
export const WEAPON_POSES = {
  pistol:  { spineX: 0.04, spineY: -0.06, uaR: [-1.42, 0.04, -0.08], faR: [-0.08, 0, 0], uaL: [-1.32, 0.16, 0.34], faL: [-0.42, 0, 0], gripLocal: [0.0, 0.0, 0.12] },
  smg:     { spineX: 0.06, spineY: -0.10, uaR: [-1.30, 0.08, -0.10], faR: [-0.28, 0, 0], uaL: [-1.18, 0.22, 0.44], faL: [-0.62, 0, 0], gripLocal: [0.0, 0.02, 0.24] },
  rifle:   { spineX: 0.08, spineY: -0.14, uaR: [-1.24, 0.10, -0.12], faR: [-0.36, 0, 0], uaL: [-1.08, 0.28, 0.48], faL: [-0.74, 0, 0], gripLocal: [0.0, 0.03, 0.36] },
  shotgun: { spineX: 0.10, spineY: -0.16, uaR: [-1.20, 0.12, -0.10], faR: [-0.40, 0, 0], uaL: [-1.02, 0.30, 0.52], faL: [-0.82, 0, 0], gripLocal: [0.0, 0.03, 0.40] },
  lmg:     { spineX: 0.12, spineY: -0.18, uaR: [-1.06, 0.10, -0.14], faR: [-0.55, 0, 0], uaL: [-0.94, 0.26, 0.56], faL: [-0.90, 0, 0], gripLocal: [0.0, 0.04, 0.42] },
  sniper:  { spineX: 0.09, spineY: -0.15, uaR: [-1.28, 0.08, -0.08], faR: [-0.32, 0, 0], uaL: [-1.06, 0.30, 0.48], faL: [-0.76, 0, 0], gripLocal: [0.0, 0.04, 0.44] },
  rpg:     { spineX: 0.05, spineY: -0.12, uaR: [-1.58, 0.06, -0.16], faR: [-0.24, 0, 0], uaL: [-1.36, 0.24, 0.40], faL: [-0.56, 0, 0], gripLocal: [0.0, 0.02, 0.30] },
};

// Spring-damped camera kick & weapon recoil profiles (real feel, NOT 0.015!)
export const RECOIL_PROFILES = {
  pistol:  { pitch: 0.032, yaw: 0.014, roll: 0.010, shake: 0.08, gunBack: 0.065, gunLift: 0.08 },
  smg:     { pitch: 0.022, yaw: 0.018, roll: 0.008, shake: 0.07, gunBack: 0.045, gunLift: 0.05 },
  rifle:   { pitch: 0.042, yaw: 0.020, roll: 0.012, shake: 0.12, gunBack: 0.075, gunLift: 0.09 },
  shotgun: { pitch: 0.095, yaw: 0.032, roll: 0.028, shake: 0.28, gunBack: 0.130, gunLift: 0.18 },
  lmg:     { pitch: 0.028, yaw: 0.026, roll: 0.014, shake: 0.14, gunBack: 0.055, gunLift: 0.06 },
  sniper:  { pitch: 0.115, yaw: 0.024, roll: 0.022, shake: 0.34, gunBack: 0.145, gunLift: 0.20 },
  rpg:     { pitch: 0.140, yaw: 0.035, roll: 0.032, shake: 0.48, gunBack: 0.180, gunLift: 0.24 },
};

const SPINE_NAMES = ['spine_02', 'spine.002', 'spine_01', 'spine.001', 'Spine2', 'Spine1', 'Spine', 'spine', 'chest', 'Chest', 'UpperChest', 'Torso'];

/**
 * Filter an AnimationClip's tracks into 'lower' (legs/hips) or 'upper' (torso/arms/head)
 * so characters can walk/run AND aim/shoot/reload at the same time!
 */
export function splitClipTracks(THREE, clip, layer) {
  if (!clip || !Array.isArray(clip.tracks)) return null;
  const wantUpper = layer === 'upper';
  const filtered = clip.tracks.filter(tr => {
    const boneName = String(tr.name || '').split('.')[0];
    const isLower = LOWER_BONE_RE.test(boneName);
    const isUpper = UPPER_BONE_RE.test(boneName);
    if (wantUpper) return isUpper && !isLower;
    return isLower || !isUpper;
  });
  if (!filtered.length) return null;
  const out = new THREE.AnimationClip(clip.name + '_' + layer, clip.duration, filtered);
  return out;
}

export function findSpineBone(body) {
  if (!body || !body.traverse) return null;
  let found = null;
  body.traverse(o => {
    if (found) return;
    if (SPINE_NAMES.includes(o.name)) found = o;
  });
  return found;
}

/**
 * Spring-damped recoil + micro screen shake controller.
 */
export function createRecoilSpring() {
  const s = {
    pitch: 0, yaw: 0, roll: 0,
    vp: 0, vy: 0, vr: 0,
    gunBack: 0, gunLift: 0,
    shake: 0,
    hitstop: 0,
  };
  function kick(cls, mult = 1) {
    const prof = RECOIL_PROFILES[cls] || RECOIL_PROFILES.rifle;
    s.vp += prof.pitch * mult * 8.5;
    s.vy += (Math.random() - 0.5) * 2 * prof.yaw * mult * 7.0;
    s.vr += (Math.random() - 0.5) * 2 * prof.roll * mult * 6.0;
    s.gunBack = Math.min(0.22, s.gunBack + prof.gunBack * mult);
    s.gunLift = Math.min(0.32, s.gunLift + prof.gunLift * mult);
    s.shake = Math.min(0.75, s.shake + prof.shake * mult);
  }
  function addShake(amount = 0.2, hitstopSec = 0) {
    s.shake = Math.min(0.9, s.shake + amount);
    if (hitstopSec > 0) s.hitstop = Math.max(s.hitstop, Math.min(0.06, hitstopSec));
  }
  function step(dt) {
    if (s.hitstop > 0) s.hitstop = Math.max(0, s.hitstop - dt);
    const stiffness = 140;
    const damping = 18;
    const ap = -stiffness * s.pitch - damping * s.vp;
    const ay = -stiffness * s.yaw - damping * s.vy;
    const ar = -stiffness * s.roll - damping * s.vr;
    s.vp += ap * dt; s.pitch += s.vp * dt;
    s.vy += ay * dt; s.yaw += s.vy * dt;
    s.vr += ar * dt; s.roll += s.vr * dt;
    if (Math.abs(s.pitch) < 1e-4 && Math.abs(s.vp) < 1e-4) { s.pitch = 0; s.vp = 0; }
    if (Math.abs(s.yaw) < 1e-4 && Math.abs(s.vy) < 1e-4) { s.yaw = 0; s.vy = 0; }
    if (Math.abs(s.roll) < 1e-4 && Math.abs(s.vr) < 1e-4) { s.roll = 0; s.vr = 0; }
    s.gunBack *= Math.pow(0.0005, dt * 3.0);
    s.gunLift *= Math.pow(0.0005, dt * 3.0);
    s.shake *= Math.pow(0.0002, dt * 2.5);
    return s;
  }
  return { state: s, kick, addShake, step };
}

/**
 * Restore-first, strict-order two-hand weapon pose pipeline (MengTo character-rig):
 *   1. Restore uncorrected spine rotation (prevents additive drift across frames)
 *   2. Solve Torso / Spine -> updateMatrixWorld
 *   3. Solve Weapon Hand (Right Arm) -> updateMatrixWorld
 *   4. Solve Supporting Hand (Left Arm) with analytical 2-bone reach onto Foregrip
 *   5. Apply physical weapon recoil kickback
 */
export function applyWeaponPoseAndIK(THREE, bones, cls, amount, aimPitch = 0, gunWrap = null, recoilBack = 0, recoilLift = 0, flinch = 0) {
  if (!bones || amount <= 0.001) return;
  const pose = WEAPON_POSES[cls] || WEAPON_POSES.rifle;
  const a = Math.max(0, Math.min(1, amount));

  // 1. Restore uncorrected animated spine pose (never accumulate += drift!)
  if (bones.spine) {
    if (bones._baseSpineX === undefined) {
      bones._baseSpineX = bones.spine.rotation.x || 0;
      bones._baseSpineY = bones.spine.rotation.y || 0;
    }
    const pitchClamped = Math.max(-0.45, Math.min(0.45, aimPitch));
    bones.spine.rotation.x = bones._baseSpineX + (pose.spineX + pitchClamped * 0.55 - flinch * 0.35) * a;
    bones.spine.rotation.y = bones._baseSpineY + (pose.spineY + flinch * 0.2) * a;
    if (bones.spine.updateMatrixWorld) bones.spine.updateMatrixWorld(true);
  }

  // 2. Solve Weapon Hand (Right Arm)
  if (bones.uaR) {
    bones.uaR.rotation.x = (pose.uaR[0] - recoilLift * 0.7) * a;
    bones.uaR.rotation.y = pose.uaR[1] * a;
    bones.uaR.rotation.z = pose.uaR[2] * a;
    if (bones.uaR.updateMatrixWorld) bones.uaR.updateMatrixWorld(true);
  }
  if (bones.faR) {
    bones.faR.rotation.x = (pose.faR[0] - recoilLift * 0.5) * a;
    if (bones.faR.updateMatrixWorld) bones.faR.updateMatrixWorld(true);
  }

  // 3. Solve Supporting Hand (Left Arm) with analytical 2-bone elbow bend onto Foregrip
  let ikBiasX = 0, ikBiasZ = 0, ikElbow = 0;
  if (gunWrap && bones.uaL && bones.uaL.getWorldPosition) {
    let grip = null;
    gunWrap.traverse(o => { if (!grip && /foregrip|grip_l|support/i.test(o.name)) grip = o; });
    if (grip && grip.getWorldPosition) {
      const sh = new THREE.Vector3();
      const gp = new THREE.Vector3();
      bones.uaL.getWorldPosition(sh);
      grip.getWorldPosition(gp);
      const dist = Math.max(0.05, Math.min(0.76, sh.distanceTo(gp)));
      const dy = gp.y - sh.y;
      // Law-of-cosines 2-bone IK bend for upper/forearm segments (~0.34m + 0.34m)
      const L1 = 0.34, L2 = 0.34;
      const cosElbow = Math.max(-1, Math.min(1, (dist * dist - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
      const elbowAngle = Math.acos(cosElbow);
      ikElbow = -(Math.PI - elbowAngle) * 0.45;
      ikBiasX = Math.max(-0.42, Math.min(0.42, -dy * 1.1));
      ikBiasZ = Math.max(-0.28, Math.min(0.28, (0.58 - dist) * 0.72));
    }
  }
  if (bones.uaL) {
    bones.uaL.rotation.x = (pose.uaL[0] + ikBiasX - recoilLift * 0.4) * a;
    bones.uaL.rotation.y = pose.uaL[1] * a;
    bones.uaL.rotation.z = (pose.uaL[2] + ikBiasZ) * a;
  }
  if (bones.faL) {
    bones.faL.rotation.x = (ikElbow !== 0 ? ikElbow : pose.faL[0]) * a;
  }

  // 4. Physical gun recoil kickback in hand
  if (gunWrap && gunWrap.userData && gunWrap.userData.gunObj) {
    const go = gunWrap.userData.gunObj;
    if (!go.userData.__baseZ) go.userData.__baseZ = go.position.z || 0;
    if (!go.userData.__baseRotZ) go.userData.__baseRotZ = go.rotation.z || 0;
    go.position.z = go.userData.__baseZ - recoilBack;
    go.rotation.z = go.userData.__baseRotZ + recoilLift * 0.5;
  }
}
