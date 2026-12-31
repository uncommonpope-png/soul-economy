// modules/core/harbor-water.js — Real-time water, boats (helm throttle+rudder),
// bow spray & V-wakes around the city / Void edges + Pink Cloud reflective fountain.
// Designed for future three-waterworks (WebGPU/r188) upgrade with a rock-solid
// WebGL real-time animated Gerstner-wave fallback when WebGPU is unavailable.
// Press G near a boat to board/exit (or call window.__harborWater.toggle()).

export const BOAT_SPECS = [
  { id: 'pink-skiff',   name: 'Pink Soul Skiff',   x: -18, z: 108,  rotY: Math.PI / 2, color: 0xf4a0cc, accent: 0xffd2ea },
  { id: 'teal-runner',  name: 'Teal Wave Runner',  x:  28, z: 112,  rotY: -Math.PI / 2, color: 0x0f9f92, accent: 0x45f5dc },
  { id: 'void-ferry',   name: 'Void Ferry',        x:   0, z: -116, rotY: 0,            color: 0x3b3556, accent: 0x9b82ff },
];

export function waveHeight(x, z, t) {
  return (
    Math.sin(x * 0.08 + t * 1.35) * 0.22 +
    Math.cos(z * 0.07 - t * 1.05) * 0.18 +
    Math.sin((x + z) * 0.05 + t * 1.8) * 0.11
  );
}

export function createHarborWater(ctx) {
  const { THREE, scene, player } = ctx;
  const hasWebGPU = typeof navigator !== 'undefined' && !!navigator.gpu;
  const root = new THREE.Group();
  root.name = 'harbor-water-root';
  scene.add(root);

  const waterZones = [];
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e344e,
    roughness: 0.14,
    metalness: 0.72,
    transparent: true,
    opacity: 0.86,
  });

  // Outer harbor basins framing north Void edge & south Market shoreline
  const basins = [
    { name: 'south-harbor', x: 0, z: 128, w: 260, d: 64 },
    { name: 'north-void-channel', x: 0, z: -136, w: 260, d: 64 },
  ];
  for (const b of basins) {
    const geo = new THREE.PlaneGeometry(b.w, b.d, 18, 8);
    const mesh = new THREE.Mesh(geo, waterMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(b.x, -0.35, b.z);
    mesh.receiveShadow = true;
    mesh.name = b.name;
    root.add(mesh);
    waterZones.push({ ...b, mesh, geo });
  }

  // Pink Cloud reflective courtyard fountain (centerpiece water!)
  const fRim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.52, 18),
    new THREE.MeshStandardMaterial({ color: 0x5c5468, roughness: 0.82, metalness: 0.12 })
  );
  fRim.position.set(0, 0.26, -12);
  root.add(fRim);
  const fWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.85, 18),
    new THREE.MeshStandardMaterial({ color: 0x4ec8e8, roughness: 0.10, metalness: 0.82, transparent: true, opacity: 0.88 })
  );
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.set(0, 0.48, -12);
  root.add(fWater);

  // Drivable boats with helm throttle + rudder steering
  const boats = [];
  const wakes = [];
  const MAX_WAKES = 48;
  const wakeGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const wakeMatBase = new THREE.MeshBasicMaterial({
    color: 0xdff6ff, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide,
  });

  for (const spec of BOAT_SPECS) {
    const g = new THREE.Group();
    g.position.set(spec.x, -0.05, spec.z);
    g.rotation.y = spec.rotY;

    const hullMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.42, metalness: 0.35 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 5.2), hullMat);
    hull.position.y = 0.28; hull.castShadow = true;
    g.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 4), hullMat);
    bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.28, 3.3);
    g.add(bow);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.42, 1.8),
      new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.48, metalness: 0.25 })
    );
    deck.position.set(0, 0.72, -0.4);
    g.add(deck);

    root.add(g);
    boats.push({ ...spec, group: g, speed: 0, throttle: 0, rudder: 0, wakeTimer: 0 });
  }

  let activeBoat = null;
  const keys = { w: false, s: false, a: false, d: false };
  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', e => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.w = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.s = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.a = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.d = true;
      if (e.code === 'KeyG' && !e.repeat) toggle();
    });
    addEventListener('keyup', e => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.w = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.s = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.a = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.d = false;
    });
  }

  function nearestBoat(pos, maxDist = 7.5) {
    if (!pos) return null;
    let best = null, bd = maxDist;
    for (const b of boats) {
      const d = Math.hypot(pos.x - b.x, pos.z - b.z);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  function board(b) { if (!b) return false; activeBoat = b; return true; }
  function disembark() {
    if (!activeBoat) return false;
    if (player && player.position) {
      player.position.x = activeBoat.x;
      player.position.z = activeBoat.z - 4.0;
      player.position.y = 0.9;
    }
    activeBoat = null;
    return true;
  }
  function toggle() {
    if (activeBoat) return disembark();
    const near = player && player.position ? nearestBoat(player.position) : null;
    return near ? board(near) : false;
  }

  function spawnWake(x, z, rotY, speed) {
    if (wakes.length >= MAX_WAKES) {
      const old = wakes.shift();
      root.remove(old.mesh);
      if (old.mesh.material) old.mesh.material.dispose();
    }
    const mat = wakeMatBase.clone();
    const mesh = new THREE.Mesh(wakeGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, -0.28, z);
    mesh.scale.set(0.8 + speed * 0.08, 0.8 + speed * 0.08, 1);
    root.add(mesh);
    wakes.push({ mesh, mat, age: 0, maxAge: 2.2 + Math.min(1.5, speed * 0.08) });
  }

  let tAccum = 0;
  function step(dt) {
    if (dt <= 0) return;
    tAccum += dt;

    // Gentle wave shimmer on fountain & basins
    fWater.position.y = 0.48 + Math.sin(tAccum * 2.4) * 0.025;
    for (const wz of waterZones) {
      const posAttr = wz.geo && wz.geo.attributes && wz.geo.attributes.position;
      if (posAttr && posAttr.array) {
        const a = posAttr.array;
        for (let i = 0; i < a.length; i += 3) {
          a[i + 2] = waveHeight(wz.x + a[i], wz.z + a[i + 1], tAccum);
        }
        posAttr.needsUpdate = true;
      }
    }

    // Boats helm physics + wave bobbing + bow spray wakes
    for (const b of boats) {
      if (b === activeBoat) {
        const throttle = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
        const rudder = (keys.a ? 1 : 0) - (keys.d ? 1 : 0);
        b.throttle += (throttle - b.throttle) * Math.min(1, dt * 4);
        b.rudder += (rudder - b.rudder) * Math.min(1, dt * 5);
        b.speed += b.throttle * 11 * dt;
        b.speed *= Math.pow(0.28, dt * (throttle === 0 ? 1.2 : 0.35));
        b.speed = Math.max(-7, Math.min(19, b.speed));
        b.rotY += b.rudder * (0.65 + Math.abs(b.speed) * 0.08) * dt;
        b.x += Math.sin(b.rotY) * b.speed * dt;
        b.z += Math.cos(b.rotY) * b.speed * dt;
        if (player && player.position) {
          player.position.x = b.x;
          player.position.z = b.z;
        }
      } else {
        b.speed *= Math.pow(0.15, dt);
      }

      const wy = waveHeight(b.x, b.z, tAccum);
      b.group.position.set(b.x, -0.05 + wy, b.z);
      b.group.rotation.y = b.rotY;
      b.group.rotation.z = Math.sin(tAccum * 1.4 + b.x * 0.1) * 0.045 - b.rudder * 0.06;
      b.group.rotation.x = Math.cos(tAccum * 1.1 + b.z * 0.1) * 0.03 - b.throttle * 0.04;

      if (Math.abs(b.speed) > 1.0) {
        b.wakeTimer += dt;
        if (b.wakeTimer >= 0.14) {
          b.wakeTimer = 0;
          spawnWake(b.x - Math.sin(b.rotY) * 2.4, b.z - Math.cos(b.rotY) * 2.4, b.rotY, Math.abs(b.speed));
        }
      }
    }

    // Expand & fade foam wakes
    for (let i = wakes.length - 1; i >= 0; i--) {
      const w = wakes[i];
      w.age += dt;
      if (w.age >= w.maxAge) {
        root.remove(w.mesh);
        if (w.mesh.material) w.mesh.material.dispose();
        wakes.splice(i, 1);
        continue;
      }
      const p = w.age / w.maxAge;
      const sc = 1 + p * 2.2;
      w.mesh.scale.set(sc, sc, 1);
      w.mat.opacity = (1 - p) * 0.45;
    }
  }

  return {
    backend: hasWebGPU ? 'webgpu-ready-fallback' : 'webgl-gerstner-fallback',
    boats,
    wakes,
    get activeBoat() { return activeBoat; },
    nearestBoat, board, disembark, toggle, step,
  };
}
