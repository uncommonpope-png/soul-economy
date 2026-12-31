// modules/core/physics-weight.js — Real physical weight, momentum & bounce.
// Replaces instant teleport-pushes and flat dead-stop drops with:
//   - Mass-scaled fighter knockback velocity, exponential drag & collider bounce
//   - Player hit-impulse & heavy landing camera dip spring
//   - Multi-bounce loot/debris physics with restitution, friction & tumble spin
// Zero external deps; deterministic and unit-testable in Node.

export function massOfFighter(f) {
  if (!f) return 1;
  const hpMult = (f.craft && f.craft.hpMult) || 1;
  const wMult = (f.craft && f.craft.widthMult) || 1;
  return Math.max(0.65, Math.min(2.2, hpMult * 0.65 + wMult * 0.35));
}

export function applyFighterImpulse(f, dirX, dirZ, force) {
  if (!f) return;
  const mag = Math.hypot(dirX, dirZ) || 1;
  const mass = massOfFighter(f);
  const dv = Math.min(12, Math.max(0.2, force) / mass);
  f.vx = (f.vx || 0) + (dirX / mag) * dv;
  f.vz = (f.vz || 0) + (dirZ / mag) * dv;
  // Stagger stronger hits more visibly
  f.staggerTimer = Math.max(f.staggerTimer || 0, Math.min(0.45, 0.08 + dv * 0.04));
  // Kick back leaning impulse
  f.leanBack = Math.min(0.42, (f.leanBack || 0) + dv * 0.045);
}

/**
 * Integrate fighter knockback/slide velocity with exponential ground drag,
 * safe-zone clamping, and elastic bounce on blocked walls.
 */
export function stepFighterPhysics(f, dt, inSafePosFn, isBlockedFn) {
  if (!f || dt <= 0) return { speed: 0, bounced: false };
  let vx = f.vx || 0;
  let vz = f.vz || 0;
  const speed = Math.hypot(vx, vz);
  if (f.staggerTimer > 0) f.staggerTimer = Math.max(0, f.staggerTimer - dt);
  if (f.leanBack > 0) f.leanBack = Math.max(0, f.leanBack - dt * 1.9);

  if (speed < 0.02) {
    f.vx = 0; f.vz = 0;
    return { speed: 0, bounced: false };
  }

  let bounced = false;
  const nx = f.x + vx * dt;
  const nz = f.z + vz * dt;
  const safeBlocked = inSafePosFn && f.kind !== 'civ' && f.district !== 'Rig showcase' && inSafePosFn(nx, nz) && !inSafePosFn(f.x, f.z);
  const wallBlocked = isBlockedFn && isBlockedFn(nx, nz);

  if (safeBlocked || wallBlocked) {
    bounced = true;
    // Try sliding along X or Z independently; bounce the blocked axis
    const canX = !(inSafePosFn && f.kind !== 'civ' && inSafePosFn(nx, f.z) && !inSafePosFn(f.x, f.z)) && !(isBlockedFn && isBlockedFn(nx, f.z));
    const canZ = !(inSafePosFn && f.kind !== 'civ' && inSafePosFn(f.x, nz) && !inSafePosFn(f.x, f.z)) && !(isBlockedFn && isBlockedFn(f.x, nz));
    if (canX) { f.x = nx; vz = -vz * 0.35; }
    else if (canZ) { f.z = nz; vx = -vx * 0.35; }
    else { vx = -vx * 0.32; vz = -vz * 0.32; }
  } else {
    f.x = nx;
    f.z = nz;
  }

  // Ground drag (heavier bodies skid slightly shorter)
  const drag = Math.pow(0.0018, dt * (1.2 + massOfFighter(f) * 0.35));
  f.vx = vx * drag;
  f.vz = vz * drag;
  return { speed, bounced };
}

/**
 * Multi-bounce loot/debris physics: gravity, restitution, horizontal friction,
 * and tumble spin until settling cleanly on the ground.
 */
export function stepDropPhysics(d, dt) {
  if (!d || d.landed) return false;
  const floorY = (d.y || 0) + 0.15;
  const gravity = 14.5;
  const restitution = d.kind === 'bag' ? 0.28 : d.kind === 'heart' ? 0.52 : 0.42;

  d.vy -= gravity * dt;
  d.mesh.position.x += d.vx * dt;
  d.mesh.position.z += d.vz * dt;
  d.mesh.position.y += d.vy * dt;

  // Tumble spin scaled by horizontal velocity
  const hs = Math.hypot(d.vx, d.vz);
  if (d.mesh.rotation) {
    d.mesh.rotation.x += (d.spinX ?? (d.spinX = (Math.random() - 0.5) * 9)) * dt * Math.min(1, 0.25 + hs * 0.25);
    d.mesh.rotation.z += (d.spinZ ?? (d.spinZ = (Math.random() - 0.5) * 9)) * dt * Math.min(1, 0.25 + hs * 0.25);
  }

  if (d.mesh.position.y <= floorY) {
    d.mesh.position.y = floorY;
    d.bounces = (d.bounces || 0) + 1;
    if (Math.abs(d.vy) > 1.05 && d.bounces < 4) {
      d.vy = -d.vy * restitution;
      d.vx *= 0.60;
      d.vz *= 0.60;
    } else {
      d.vy = 0;
      d.vx *= 0.35;
      d.vz *= 0.35;
      if (Math.hypot(d.vx, d.vz) < 0.18 || d.bounces >= 4) {
        d.vx = 0; d.vz = 0;
        d.landed = true;
        if (d.mesh.rotation) { d.mesh.rotation.x = 0; d.mesh.rotation.z = 0; }
      }
    }
    return true;
  }
  return false;
}

/**
 * Player hit-impulse + landing weight spring.
 */
export function createPlayerPhysics() {
  const s = {
    vx: 0, vz: 0,
    landDip: 0, landVel: 0,
    wasAirborne: false,
    lastY: 0.9,
    maxFallSpeed: 0,
  };
  function hitImpulse(fromX, fromZ, playerX, playerZ, force = 4.2) {
    const dx = playerX - fromX;
    const dz = playerZ - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    s.vx += (dx / d) * force;
    s.vz += (dz / d) * force;
    s.landVel -= 0.45; // quick flinch dip
  }
  function step(playerPos, dt) {
    if (!playerPos || dt <= 0) return s;
    // Detect airborne -> ground landing for heavy weight dip
    const airborne = playerPos.y > 1.02;
    const vyApprox = (playerPos.y - s.lastY) / Math.max(dt, 0.001);
    if (airborne) s.maxFallSpeed = Math.max(s.maxFallSpeed, -vyApprox);
    if (s.wasAirborne && !airborne && s.maxFallSpeed > 2.2) {
      s.landVel -= Math.min(2.6, s.maxFallSpeed * 0.22);
      s.maxFallSpeed = 0;
    }
    s.wasAirborne = airborne;
    s.lastY = playerPos.y;

    // Apply knockback velocity with tight friction so player feels pushed then catches footing
    const spd = Math.hypot(s.vx, s.vz);
    if (spd > 0.02) {
      playerPos.x += s.vx * dt;
      playerPos.z += s.vz * dt;
      const drag = Math.pow(0.0008, dt * 1.4);
      s.vx *= drag; s.vz *= drag;
    } else { s.vx = 0; s.vz = 0; }

    // Landing dip spring
    const acc = -110 * s.landDip - 16 * s.landVel;
    s.landVel += acc * dt;
    s.landDip += s.landVel * dt;
    if (Math.abs(s.landDip) < 1e-4 && Math.abs(s.landVel) < 1e-4) { s.landDip = 0; s.landVel = 0; }
    return s;
  }
  return { state: s, hitImpulse, step };
}
