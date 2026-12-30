// movement-run-brain.js — Eye cycle 16 (2026-12-30 01:49 CST), original.
// Pope's graded gaps: "no run, aim/look bad". This brain is the feel
// layer between stick/keys and the character mesh. Laws:
// (1) velocity, not position-per-frame — accel != decel (stop faster
//     than start, never ice, never weightless), approach() never
//     overshoots so no jitter around zero;
// (2) camera-relative input, magnitude CLAMPED not normalized — light
//     tilt walks, full push runs (analog tiers);
// (3) sprint is earned: stamina drains, regen waits, exhaustion locks
//     sprint until a recovery threshold (no flicker-sprint);
// (4) aim mode trades speed for control: facing locks to camera yaw,
//     backpedal slower, shoulder offset + FOV targets damped with
//     1-exp(-lambda*dt) — identical feel at 30/60/144fps (the classic
//     lerp(0.05) bug is frame-rate dependent);
// (5) turn rate limited, shortest-angle — no instant snap, no long way.
// Pure data out (snapshot for anim/camera), no THREE/DOM. NOT wired
// live, no Pope grade. Sources in journal cycle 16.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const approach = (v, target, maxStep) =>
  v < target ? Math.min(v + maxStep, target) : Math.max(v - maxStep, target);
// shortest signed angle a->b
export const angleDelta = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));

export function createMovement(opts = {}) {
  const cfg = {
    walkSpeed: 2.2, runSpeed: 5.2, sprintSpeed: 8.0, aimSpeed: 2.6,
    accel: 22, decel: 34, airAccelFactor: 0.35,
    turnRate: 10,            // rad/s toward move dir (free roam)
    aimTurnRate: 18,         // snappier when aiming
    staminaMax: 100, sprintDrain: 22, regenRate: 16, regenDelay: 0.9,
    exhaustedUntil: 30,      // must recover to this before sprint again
    backpedalFactor: 0.62, strafeFactor: 0.82,
    baseFov: 68, sprintFovKick: 6, aimFov: 52,
    shoulderX: 0.85, camBack: 5.4, aimCamBack: 3.1, camLambda: 7,
    ...opts,
  };
  const s = {
    x: 0, z: 0, vx: 0, vz: 0, facing: 0, stamina: cfg.staminaMax,
    exhausted: false, sprinting: false, aiming: false, grounded: true,
    sinceSprint: 99, fov: cfg.baseFov, camOffX: 0, camBack: cfg.camBack,
    gait: 'idle', lean: 0, time: 0,
  };
  const events = [];

  // input: {moveX, moveZ} stick in camera space (moveZ>0 = forward on
  // screen), cameraYaw, sprint (bool), aim (bool), grounded (bool)
  function tick(dt, input = {}) {
    if (!(dt > 0)) return snapshot();
    s.time += dt;
    const yaw = input.cameraYaw ?? 0;
    s.grounded = input.grounded !== false;
    const wasAiming = s.aiming;
    s.aiming = !!input.aim;
    if (s.aiming !== wasAiming) events.push({ type: s.aiming ? 'aim-enter' : 'aim-exit' });

    // camera-relative wish direction; clamp magnitude, keep analog
    let mx = input.moveX ?? 0, mz = input.moveZ ?? 0;
    const mag = Math.hypot(mx, mz);
    if (mag > 1) { mx /= mag; mz /= mag; }
    const inputMag = Math.min(mag, 1);
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    // forward on screen = (sin, cos) in world xz at yaw; right = (cos, -sin)
    const wishX = sin * mz + cos * mx;
    const wishZ = cos * mz - sin * mx;

    // sprint gating: only forward-ish, not aiming, stamina rules
    const wantSprint = !!input.sprint && !s.aiming && mz > 0.35 && inputMag > 0.6;
    if (s.exhausted && s.stamina >= cfg.exhaustedUntil) {
      s.exhausted = false; events.push({ type: 'stamina-recovered' });
    }
    const canSprint = wantSprint && !s.exhausted && s.stamina > 0;
    if (canSprint && !s.sprinting) events.push({ type: 'sprint-start' });
    if (!canSprint && s.sprinting) events.push({ type: 'sprint-stop' });
    s.sprinting = canSprint;

    if (s.sprinting) {
      s.stamina = Math.max(0, s.stamina - cfg.sprintDrain * dt);
      s.sinceSprint = 0;
      if (s.stamina <= 0 && !s.exhausted) {
        s.exhausted = true; s.sprinting = false;
        events.push({ type: 'stamina-exhausted' }, { type: 'sprint-stop' });
      }
    } else {
      s.sinceSprint += dt;
      // holding sprint while exhausted slows recovery — release to recover
      const regenFactor = (wantSprint && s.exhausted) ? 0.25 : 1;
      if (s.sinceSprint >= cfg.regenDelay)
        s.stamina = Math.min(cfg.staminaMax, s.stamina + cfg.regenRate * regenFactor * dt);
    }

    // target speed CONTINUOUS in stick magnitude (no walk->run jump,
    // magnitude counted once — cycle-16 test caught double-count crawl)
    let topSpeed;
    if (s.aiming) topSpeed = cfg.aimSpeed * inputMag;
    else if (s.sprinting) topSpeed = cfg.sprintSpeed;
    else if (inputMag <= 0.55) topSpeed = cfg.walkSpeed * (inputMag / 0.55);
    else topSpeed = cfg.walkSpeed +
      (cfg.runSpeed - cfg.walkSpeed) * ((inputMag - 0.55) / 0.45);
    let dirFactor = 1;
    if (s.aiming && inputMag > 0.01) {
      if (mz < -0.1) dirFactor = cfg.backpedalFactor;
      else if (Math.abs(mx) > Math.abs(mz)) dirFactor = cfg.strafeFactor;
    }
    const wishMag = Math.hypot(wishX, wishZ);
    const ux = wishMag > 0.001 ? wishX / wishMag : 0;
    const uz = wishMag > 0.001 ? wishZ / wishMag : 0;
    const targetVx = ux * topSpeed * dirFactor;
    const targetVz = uz * topSpeed * dirFactor;

    // velocity approach: accel when input held, decel when released
    const rate = (inputMag > 0.01 ? cfg.accel : cfg.decel) *
                 (s.grounded ? 1 : cfg.airAccelFactor);
    const dvx = targetVx - s.vx, dvz = targetVz - s.vz;
    const dv = Math.hypot(dvx, dvz), maxDv = rate * dt;
    if (dv > 0) {
      const k = Math.min(1, maxDv / dv);
      s.vx += dvx * k; s.vz += dvz * k;
    }
    s.x += s.vx * dt; s.z += s.vz * dt;

    // facing: aim locks to camera yaw; free roam turns toward velocity
    const speed = Math.hypot(s.vx, s.vz);
    let targetFacing = null;
    if (s.aiming) targetFacing = yaw;
    else if (speed > 0.4) targetFacing = Math.atan2(s.vx, s.vz);
    if (targetFacing !== null) {
      const maxTurn = (s.aiming ? cfg.aimTurnRate : cfg.turnRate) * dt;
      s.facing += clamp(angleDelta(s.facing, targetFacing), -maxTurn, maxTurn);
    }

    // gait + lean for animation; lean into acceleration/turn
    s.gait = speed < 0.25 ? 'idle'
      : s.aiming ? 'aim-move'
      : speed < cfg.walkSpeed + 0.6 ? 'walk'
      : speed < cfg.runSpeed + 0.7 ? 'run' : 'sprint';
    const lateral = speed > 0.4
      ? (s.vx * Math.cos(s.facing) - s.vz * Math.sin(s.facing)) : 0;
    s.lean = damp(s.lean, clamp(lateral * 0.06, -0.35, 0.35), 8, dt);

    // camera feel targets, frame-rate-independent damping
    const fovTarget = s.aiming ? cfg.aimFov
      : cfg.baseFov + (s.sprinting && speed > cfg.runSpeed ? cfg.sprintFovKick : 0);
    s.fov = damp(s.fov, fovTarget, 6, dt);
    s.camOffX = damp(s.camOffX, s.aiming ? cfg.shoulderX : 0, cfg.camLambda, dt);
    s.camBack = damp(s.camBack, s.aiming ? cfg.aimCamBack : cfg.camBack, cfg.camLambda, dt);

    return snapshot();
  }

  function snapshot() {
    const speed = Math.hypot(s.vx, s.vz);
    return {
      x: s.x, z: s.z, vx: s.vx, vz: s.vz, speed,
      speedNormalized: clamp(speed / cfg.sprintSpeed, 0, 1),
      facing: s.facing, gait: s.gait, lean: s.lean,
      stamina: s.stamina, stamina01: s.stamina / cfg.staminaMax,
      exhausted: s.exhausted, sprinting: s.sprinting, aiming: s.aiming,
      grounded: s.grounded,
      camera: { fov: s.fov, shoulderX: s.camOffX, back: s.camBack },
      events: events.splice(0),
    };
  }
  return { tick, snapshot, cfg, state: s };
}
