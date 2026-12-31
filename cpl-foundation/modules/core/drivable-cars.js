// modules/core/drivable-cars.js — Drivable cars with real weight, grip & headlights.
// Four hand-crafted vehicles around Pink Cloud & Market Row:
//   - Pearl Pink coupe (player ride, soft neon undercarriage)
//   - Teal Kings cruiser (matte teal street spec)
//   - Receipts red sedan (warm crimson trim)
//   - Police interceptor (navy/white + pulsing red/blue lightbar)
// Press F near any car to enter/exit (or call window.__drivableCars.toggle()).
// Zero external downloads; runs on single rAF tick via aaa-graphics.js.

export const CAR_SPECS = [
  { id: 'pink-coupe',    name: 'Pink Cloud Coupe',  x: 0,   z: 24,  rotY: Math.PI / 2, color: 0xf4a0cc, accent: 0xffd2ea, mass: 1.0, maxSpd: 26, accel: 15, grip: 5.5 },
  { id: 'teal-cruiser',  name: 'Teal Kings GT',     x: 24,  z: 36,  rotY: 0,           color: 0x0f8f84, accent: 0x2ee6c8, mass: 1.15, maxSpd: 28, accel: 16, grip: 6.0 },
  { id: 'receipts-ride', name: 'Receipts Special',  x: 34,  z: -18, rotY: Math.PI / 2, color: 0xb81d2a, accent: 0xff5566, mass: 1.25, maxSpd: 25, accel: 14, grip: 4.8 },
  { id: 'police-car',    name: 'Citadel Cruiser',   x: 50,  z: -24, rotY: -Math.PI / 2, color: 0x1d2b44, accent: 0x4b8eff, mass: 1.35, maxSpd: 29, accel: 17, grip: 6.2, police: true },
];

export function createDrivableCars(ctx) {
  const { THREE, scene, player } = ctx;
  const root = new THREE.Group();
  root.name = 'drivable-cars-root';
  scene.add(root);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.85, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b2638, roughness: 0.14, metalness: 0.72 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3344 });

  const cars = [];
  let activeCar = null;
  const keys = { w: false, s: false, a: false, d: false };

  function buildCar(spec) {
    const g = new THREE.Group();
    g.position.set(spec.x, 0, spec.z);
    g.rotation.y = spec.rotY;

    const bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.32, metalness: 0.62 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.68, 4.35), bodyMat);
    chassis.position.y = 0.68;
    chassis.castShadow = true; chassis.receiveShadow = true;
    g.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 2.25), glassMat);
    cabin.position.set(0, 1.24, -0.2);
    cabin.castShadow = true;
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.95), bodyMat);
    roof.position.set(0, 1.54, -0.2);
    g.add(roof);

    // Headlights & taillights
    for (const hx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.10), headMat);
      hl.position.set(hx, 0.72, 2.18); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.10), tailMat);
      tl.position.set(hx, 0.72, -2.18); g.add(tl);
    }

    // 4 wheels
    const wheels = [];
    for (const [wx, wz] of [[-1.02, 1.32], [1.02, 1.32], [-1.02, -1.32], [1.02, -1.32]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      g.add(w);
      wheels.push(w);
    }

    // Police lightbar
    let barR = null, barB = null;
    if (spec.police) {
      barR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
      barR.position.set(-0.28, 1.66, -0.1); g.add(barR);
      barB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: 0x2277ff }));
      barB.position.set(0.28, 1.66, -0.1); g.add(barB);
    }

    // Soft undercarriage glow on Pink Cloud coupe
    if (spec.id === 'pink-coupe') {
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 3.8),
        new THREE.MeshBasicMaterial({ color: spec.accent, transparent: true, opacity: 0.24, depthWrite: false })
      );
      glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04;
      g.add(glow);
    }

    root.add(g);
    return {
      ...spec,
      group: g, chassis, wheels, barR, barB,
      vx: 0, vz: 0, speed: 0, steer: 0, pitch: 0, roll: 0,
      latVel: 0, // lateral tyre slip velocity (jolt-driving model)
      susp: [0, 0, 0, 0], suspVel: [0, 0, 0, 0], // 4-wheel independent suspension
      pitchVel: 0, rollVel: 0,
    };
  }

  for (const spec of CAR_SPECS) cars.push(buildCar(spec));

  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', e => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.w = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.s = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.a = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.d = true;
      if (e.code === 'KeyF' && !e.repeat) toggle();
    });
    addEventListener('keyup', e => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.w = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.s = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.a = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.d = false;
    });
  }

  function nearestCar(pos, maxDist = 5.5) {
    if (!pos) return null;
    let best = null, bd = maxDist;
    for (const c of cars) {
      const d = Math.hypot(pos.x - c.x, pos.z - c.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function enter(car) {
    if (!car) return false;
    activeCar = car;
    return true;
  }

  function exit() {
    if (!activeCar) return false;
    const c = activeCar;
    if (player && player.position) {
      player.position.x = c.x - Math.cos(c.rotY) * 2.2;
      player.position.z = c.z + Math.sin(c.rotY) * 2.2;
      player.position.y = 0.9;
    }
    activeCar = null;
    return true;
  }

  function toggle() {
    if (activeCar) return exit();
    const near = player && player.position ? nearestCar(player.position) : null;
    return near ? enter(near) : false;
  }

  let tAccum = 0;
  function step(dt) {
    if (dt <= 0) return;
    tAccum += dt;
    for (const c of cars) {
      // Police lightbar pulse
      if (c.police && c.barR && c.barB) {
        const flash = Math.sin(tAccum * 11) > 0;
        c.barR.material.color.setHex(flash ? 0xff2244 : 0x330811);
        c.barB.material.color.setHex(flash ? 0x081833 : 0x2288ff);
      }
      if (c === activeCar) {
        const throttle = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
        const steerIn = (keys.a ? 1 : 0) - (keys.d ? 1 : 0);
        c.speed += throttle * (c.accel / c.mass) * dt;
        const drag = Math.pow(0.18, dt * (throttle === 0 ? 1.4 : 0.35));
        c.speed = Math.max(-c.maxSpd * 0.45, Math.min(c.maxSpd, c.speed * drag));
        const turnRate = Math.min(1, Math.abs(c.speed) / 4.5) * 2.1 * (c.speed >= 0 ? 1 : -1);
        c.rotY += steerIn * turnRate * dt;

        // Lateral tyre slip & grip curve (Pacejka-lite weight transfer)
        const latForce = steerIn * Math.abs(c.speed) * 0.32;
        c.latVel += (latForce - c.latVel * (c.grip || 5.5)) * dt;
        const fwdX = Math.sin(c.rotY), fwdZ = Math.cos(c.rotY);
        const rightX = Math.cos(c.rotY), rightZ = -Math.sin(c.rotY);
        c.x += (fwdX * c.speed + rightX * c.latVel) * dt;
        c.z += (fwdZ * c.speed + rightZ * c.latVel) * dt;

        // Longitudinal squat/dive + lateral roll spring-damper (solved weight transfer!)
        const targetPitch = -throttle * 0.048;
        const targetRoll = steerIn * Math.min(0.085, Math.abs(c.speed) * 0.0042);
        c.pitchVel += (-95 * (c.pitch - targetPitch) - 14 * c.pitchVel) * dt;
        c.pitch += c.pitchVel * dt;
        c.rollVel += (-85 * (c.roll - targetRoll) - 13 * c.rollVel) * dt;
        c.roll += c.rollVel * dt;
        c.chassis.rotation.x = c.pitch;
        c.chassis.rotation.z = c.roll;

        // 4-wheel independent suspension compression from pitch/roll + road micro-bump
        const bump = Math.sin(c.x * 1.1 + c.z * 0.9) * 0.018 * Math.min(1, Math.abs(c.speed) / 8);
        c.wheels.forEach((w, idx) => {
          const front = idx < 2 ? 1 : -1;
          const left = idx % 2 === 0 ? -1 : 1;
          const targetY = 0.36 + front * c.pitch * 0.9 + left * c.roll * 0.8 + bump;
          c.suspVel[idx] += (-120 * (w.position.y - targetY) - 16 * c.suspVel[idx]) * dt;
          w.position.y += c.suspVel[idx] * dt;
          w.rotation.x += c.speed * dt * 2.4;
        });

        c.group.position.set(c.x, 0, c.z);
        c.group.rotation.y = c.rotY;
        if (player && player.position) {
          player.position.x = c.x;
          player.position.z = c.z;
        }
      } else if (Math.abs(c.speed) > 0.1) {
        c.speed *= Math.pow(0.08, dt);
        c.x += Math.sin(c.rotY) * c.speed * dt;
        c.z += Math.cos(c.rotY) * c.speed * dt;
        c.group.position.set(c.x, 0, c.z);
        c.wheels.forEach(w => { w.rotation.x += c.speed * dt * 2.4; });
      }
    }
  }

  return {
    cars,
    get activeCar() { return activeCar; },
    nearestCar, enter, exit, toggle, step,
  };
}
