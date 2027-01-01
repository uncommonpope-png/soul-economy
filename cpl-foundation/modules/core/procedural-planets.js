// modules/core/procedural-planets.js — Procedural spherical planets & sky moons
// (inspired by threejs-procedural-planets): ridges, craters, biomes, altitude
// filtering & glowing tilted rings drifting above the Soul Economy skyline.
// Runs on single rAF tick via aaa-graphics.js. Zero external downloads.

import { seededRng } from './world-craft.js';

function craterDepth(nx, ny, nz, cx, cy, cz, radius, depth) {
  const dx = nx - cx, dy = ny - cy, dz = nz - cz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist >= radius) return 0;
  const t = dist / radius;
  // Bowl interior + raised rim
  const bowl = Math.max(0, 1 - t * t) * -depth;
  const rim = t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) * depth * 0.35 : 0;
  return bowl + rim;
}

function buildPlanetMesh(THREE, spec) {
  const { radius, segments, seed, craters, palette, ringColor } = spec;
  const rng = seededRng(seed);
  const geo = new THREE.SphereGeometry(radius, segments, Math.floor(segments * 0.75));
  const posAttr = geo.attributes && geo.attributes.position;

  if (posAttr && posAttr.array) {
    const arr = posAttr.array;
    const colors = new Float32Array(arr.length);
    const craterList = [];
    for (let i = 0; i < craters; i++) {
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(2 * rng() - 1);
      craterList.push({
        cx: Math.sin(ph) * Math.cos(th),
        cy: Math.cos(ph),
        cz: Math.sin(ph) * Math.sin(th),
        r: 0.14 + rng() * 0.22,
        d: 0.04 + rng() * 0.06,
      });
    }

    const low = new THREE.Color(palette[0]);
    const mid = new THREE.Color(palette[1]);
    const high = new THREE.Color(palette[2]);
    const tmp = new THREE.Color();

    for (let i = 0; i < arr.length; i += 3) {
      const x = arr[i], y = arr[i + 1], z = arr[i + 2];
      const len = Math.hypot(x, y, z) || 1;
      const nx = x / len, ny = y / len, nz = z / len;

      // Multi-octave ridge displacement
      const ridge =
        (Math.abs(Math.sin(nx * 5.2 + ny * 3.1 + seed)) * 0.045) +
        (Math.cos(ny * 8.4 - nz * 6.2) * 0.022);
      let cOff = 0;
      for (const c of craterList) cOff += craterDepth(nx, ny, nz, c.cx, c.cy, c.cz, c.r, c.d);
      const disp = 1 + ridge + cOff;
      arr[i] = nx * radius * disp;
      arr[i + 1] = ny * radius * disp;
      arr[i + 2] = nz * radius * disp;

      // Altitude-filtered biome color
      const alt = Math.max(0, Math.min(1, (disp - 0.94) / 0.14));
      if (alt < 0.5) tmp.copy(low).lerp(mid, alt * 2);
      else tmp.copy(mid).lerp(high, (alt - 0.5) * 2);
      colors[i] = tmp.r;
      colors[i + 1] = tmp.g;
      colors[i + 2] = tmp.b;
    }
    posAttr.needsUpdate = true;
    if (THREE.Float32BufferAttribute) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (geo.computeVertexNormals) geo.computeVertexNormals();
  }

  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.08,
    emissive: new THREE.Color(palette[1]),
    emissiveIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(geo, mat);
  g.add(mesh);

  if (ringColor) {
    const ringGeo = new THREE.RingGeometry(radius * 1.38, radius * 2.05, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.4;
    ring.rotation.y = 0.3;
    g.add(ring);
  }
  return g;
}

export function createProceduralPlanets(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'procedural-planets-root';
  scene.add(root);

  const specs = [
    {
      name: 'ember-moon',
      x: -360, y: 660, z: -640,
      radius: 56, segments: 24, seed: 41, craters: 9,
      palette: [0x2c1b22, 0x8f4b3e, 0xf2b38a],
      ringColor: 0xffa8d2,
      spin: 0.045,
    },
    {
      name: 'frost-world',
      x: 410, y: 760, z: -690,
      radius: 46, segments: 22, seed: 88, craters: 7,
      palette: [0x12263a, 0x2f7d99, 0xb8f0ff],
      ringColor: 0x7ce8ff,
      spin: -0.032,
    },
  ];

  const planets = specs.map(s => {
    const group = buildPlanetMesh(THREE, s);
    group.position.set(s.x, s.y, s.z);
    group.name = s.name;
    root.add(group);
    return { ...s, group };
  });

  function step(dt) {
    for (const p of planets) {
      p.group.rotation.y += p.spin * dt;
    }
  }

  return { planets, step };
}
