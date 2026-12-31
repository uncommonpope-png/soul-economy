// modules/core/city-atmosphere.js — Hand-crafted urban atmosphere layer:
//   - Warm volumetric streetlights & wet-asphalt light pools
//   - Rooftop AC units, water towers & antennas breaking up boxy skylines
//   - Flickering neon storefront signs & drifting street-grate steam vents
//   - Gently swaying overhead cables between poles
//   - Light neon drizzle particle veil
//   - Distant avenue headlights/taillights gliding along outer perimeter
// Runs on single rAF tick (window.__cplRegisterTick). Zero external assets.

import { hashXZ, seededRng } from './world-craft.js';

export function createCityAtmosphere(ctx) {
  const { THREE, scene, player } = ctx;
  const root = new THREE.Group();
  root.name = 'city-atmosphere-root';
  scene.add(root);

  const neonSigns = [];
  const steamPuffs = [];
  const cables = [];
  const traffic = [];
  let drizzle = null;
  let rooftopCount = 0;
  let lampCount = 0;

  // Shared lightweight geometries
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.11, 5.6, 6);
  const armGeo = new THREE.BoxGeometry(1.1, 0.08, 0.12);
  const headGeo = new THREE.BoxGeometry(0.45, 0.10, 0.22);
  const poolGeo = new THREE.CircleGeometry(3.2, 16);
  const coneGeo = new THREE.ConeGeometry(2.6, 5.2, 12, 1, true);
  const acGeo = new THREE.BoxGeometry(1.4, 0.9, 1.1);
  const towerGeo = new THREE.CylinderGeometry(0.9, 0.9, 1.9, 10);
  const antennaGeo = new THREE.CylinderGeometry(0.04, 0.06, 4.2, 5);
  const steamGeo = new THREE.PlaneGeometry(1.6, 1.6);

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e222c, roughness: 0.58, metalness: 0.65 });
  const warmBulb = new THREE.MeshBasicMaterial({ color: 0xffd7a0 });
  const coneMatBase = new THREE.MeshBasicMaterial({
    color: 0xffcf88, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide,
  });

  // Soft radial light pool texture
  let poolTex = null;
  let steamTex = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
    grad.addColorStop(0, 'rgba(255,212,140,0.42)');
    grad.addColorStop(0.55, 'rgba(255,190,110,0.14)');
    grad.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    poolTex = new THREE.CanvasTexture(c);

    const sc = document.createElement('canvas');
    sc.width = sc.height = 64;
    const sg = sc.getContext('2d');
    const sgrad = sg.createRadialGradient(32, 32, 2, 32, 32, 30);
    sgrad.addColorStop(0, 'rgba(210,220,240,0.34)');
    sgrad.addColorStop(0.6, 'rgba(180,195,220,0.12)');
    sgrad.addColorStop(1, 'rgba(160,175,200,0)');
    sg.fillStyle = sgrad; sg.fillRect(0, 0, 64, 64);
    steamTex = new THREE.CanvasTexture(sc);
  }
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex, color: 0xffcf88, transparent: true, opacity: poolTex ? 0.65 : 0.16, depthWrite: false,
  });

  // 1. Hand-placed streetlights + volumetric cones + wet-asphalt pools
  const lampCoords = [
    // Pink Cloud warm edges
    [-14, -18, 0xff9ad8], [14, -18, 0xff9ad8], [-14, 10, 0xffb3df], [14, 10, 0xffb3df],
    // Market Row corridor
    [-34, 42, 0xffcf88], [-12, 42, 0xffcf88], [12, 42, 0xffcf88], [34, 42, 0xffcf88],
    [-22, 56, 0x7ce8ff], [22, 56, 0x7ce8ff],
    // War Row moody amber/rust
    [26, -38, 0xff9955], [46, -38, 0xff9955], [34, -22, 0xffaa66],
    // Police Block cool cyan
    [54, -36, 0x6ea8ff], [60, -20, 0x6ea8ff],
    // West Plaza
    [-34, -20, 0x7ce8ff], [-44, -4, 0xffcf88],
  ];
  for (const [x, z, col] of lampCoords) {
    const lg = new THREE.Group();
    lg.position.set(x, 0, z);
    const pole = new THREE.Mesh(poleGeo, darkMetal);
    pole.position.y = 2.8;
    lg.add(pole);
    const arm = new THREE.Mesh(armGeo, darkMetal);
    arm.position.set(0.5, 5.5, 0);
    lg.add(arm);
    const head = new THREE.Mesh(headGeo, darkMetal);
    head.position.set(0.95, 5.42, 0);
    lg.add(head);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.16), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(0.95, 5.36, 0);
    lg.add(bulb);
    const cm = coneMatBase.clone();
    cm.color.setHex(col);
    const cone = new THREE.Mesh(coneGeo, cm);
    cone.position.set(0.95, 2.7, 0);
    lg.add(cone);
    const pm = poolMat.clone();
    pm.color.setHex(col);
    const pool = new THREE.Mesh(poolGeo, pm);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0.95, 0.035, 0);
    lg.add(pool);
    root.add(lg);
    lampCount++;
  }

  // 2. Rooftop AC units, water towers & antennas on existing tall buildings
  function dressRooftops() {
    const acMat = new THREE.MeshStandardMaterial({ color: 0x2e3340, roughness: 0.78, metalness: 0.35 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3b30, roughness: 0.9, metalness: 0.08 });
    scene.traverse(obj => {
      if (!obj.isMesh || !obj.geometry || obj.geometry.type !== 'BoxGeometry') return;
      if (obj.userData && obj.userData.__roofDressed) return;
      const gp = obj.geometry.parameters || {};
      const w = gp.width || 0, h = gp.height || 0, d = gp.depth || 0;
      if (h < 9 || Math.max(w, d) < 5 || Math.max(w, d) > 36) return;
      obj.userData.__roofDressed = true;
      const r = seededRng(hashXZ(obj.position.x, obj.position.z, 73));
      const topY = obj.position.y + h / 2;
      const nAc = 1 + Math.floor(r() * 3);
      for (let i = 0; i < nAc; i++) {
        const ac = new THREE.Mesh(acGeo, acMat);
        ac.position.set(
          obj.position.x + (r() - 0.5) * (w * 0.55),
          topY + 0.45,
          obj.position.z + (r() - 0.5) * (d * 0.55)
        );
        ac.rotation.y = (r() < 0.5 ? 0 : Math.PI / 2);
        root.add(ac);
        rooftopCount++;
      }
      if (r() < 0.42) {
        const tw = new THREE.Mesh(towerGeo, woodMat);
        tw.position.set(obj.position.x + (r() - 0.5) * (w * 0.4), topY + 0.95, obj.position.z + (r() - 0.5) * (d * 0.4));
        root.add(tw);
        rooftopCount++;
      }
      if (r() < 0.65) {
        const ant = new THREE.Mesh(antennaGeo, darkMetal);
        ant.position.set(obj.position.x + (r() - 0.5) * (w * 0.35), topY + 2.1, obj.position.z + (r() - 0.5) * (d * 0.35));
        root.add(ant);
        rooftopCount++;
      }
    });
  }

  // 3. Flickering neon storefront accents (Pink Cloud / Market Row / War Row)
  const signSpecs = [
    [0, 4.2, 38, 4.2, 0.7, 0xff5ec4],
    [-18, 3.8, 38, 3.2, 0.6, 0x7ce8ff],
    [18, 4.0, 38, 3.6, 0.65, 0xffcf70],
    [28, 3.6, -24, 2.8, 0.6, 0xff5544],
    [-26, 3.6, -12, 3.0, 0.6, 0x62f2d8],
  ];
  signSpecs.forEach(([x, y, z, w, h, col], i) => {
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), mat);
    mesh.position.set(x, y, z);
    root.add(mesh);
    neonSigns.push({ mesh, mat, baseOp: 0.88, phase: i * 1.9, nextFlicker: 1.5 + i });
  });

  // 4. Rising steam vents from street grates
  const grateCoords = [[-8, 45], [16, 46], [28, -30], [-28, -16], [42, -34]];
  const steamBaseMat = new THREE.MeshBasicMaterial({
    map: steamTex, color: 0xc8d4ea, transparent: true, opacity: steamTex ? 0.28 : 0.12, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const [gx, gz] of grateCoords) {
    for (let i = 0; i < 3; i++) {
      const mat = steamBaseMat.clone();
      const mesh = new THREE.Mesh(steamGeo, mat);
      const startH = i * 1.4;
      mesh.position.set(gx, 0.3 + startH, gz);
      root.add(mesh);
      steamPuffs.push({ mesh, mat, gx, gz, age: i * 1.2, maxAge: 3.6 });
    }
  }

  // 5. Gently swaying overhead cables between Market Row & Pink Cloud poles
  const cablePairs = [
    [[-14, 5.2, 10], [14, 5.2, 10]],
    [[-34, 5.2, 42], [-12, 5.2, 42]],
    [[-12, 5.2, 42], [12, 5.2, 42]],
    [[12, 5.2, 42], [34, 5.2, 42]],
  ];
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x161820 });
  for (let i = 0; i < cablePairs.length; i++) {
    const [a, b] = cablePairs[i];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.045), cableMat);
    mesh.position.set((a[0] + b[0]) / 2, a[1] - 0.35, (a[2] + b[2]) / 2);
    mesh.rotation.y = Math.atan2(b[2] - a[2], b[0] - a[0]);
    root.add(mesh);
    cables.push({ mesh, baseY: a[1] - 0.35, phase: i * 1.3 });
  }

  // 6. Distant ambient avenue traffic lights (headlight/taillight streaks)
  const carHeadMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
  const carTailMat = new THREE.MeshBasicMaterial({ color: 0xff3344 });
  const carGeo = new THREE.BoxGeometry(0.42, 0.24, 0.9);
  for (let i = 0; i < 8; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const laneZ = i < 4 ? 78 + (i % 2) * 5 : -78 - (i % 2) * 5;
    const m = new THREE.Mesh(carGeo, dir > 0 ? carHeadMat : carTailMat);
    m.position.set(-90 + i * 28, 0.65, laneZ);
    root.add(m);
    traffic.push({ mesh: m, dir, speed: 12 + (i % 3) * 5, laneZ });
  }

  // 7. Light neon drizzle veil around player
  if (THREE.BufferGeometry && THREE.Float32BufferAttribute && THREE.Points && THREE.PointsMaterial) {
    const count = 260;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 48;
      arr[i * 3 + 1] = Math.random() * 20;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 48;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color: 0x9bd6ff, size: 0.14, transparent: true, opacity: 0.32, depthWrite: false });
    drizzle = new THREE.Points(geo, mat);
    drizzle.name = 'neon-drizzle';
    root.add(drizzle);
  }

  dressRooftops();

  let tAccum = 0;
  function step(dt) {
    tAccum += dt;
    // Flickering neon signs
    for (const s of neonSigns) {
      s.nextFlicker -= dt;
      if (s.nextFlicker <= 0) {
        s.nextFlicker = 0.08 + Math.random() * 3.8;
        s.mat.opacity = Math.random() < 0.28 ? 0.32 : s.baseOp;
      } else {
        s.mat.opacity += (s.baseOp - s.mat.opacity) * Math.min(1, dt * 8);
      }
    }
    // Steam vents rising & fading
    for (const st of steamPuffs) {
      st.age += dt;
      if (st.age >= st.maxAge) st.age -= st.maxAge;
      const p = st.age / st.maxAge;
      st.mesh.position.y = 0.35 + p * 4.4;
      st.mesh.position.x = st.gx + Math.sin(tAccum * 0.9 + st.gz) * p * 0.65;
      const sc = 0.65 + p * 1.4;
      st.mesh.scale.set(sc, sc, 1);
      st.mat.opacity = Math.sin(p * Math.PI) * 0.28;
    }
    // Gentle swaying cables
    for (const c of cables) {
      c.mesh.position.y = c.baseY + Math.sin(tAccum * 1.4 + c.phase) * 0.045;
    }
    // Distant traffic glide
    for (const tr of traffic) {
      tr.mesh.position.x += tr.dir * tr.speed * dt;
      if (tr.mesh.position.x > 110) tr.mesh.position.x = -110;
      if (tr.mesh.position.x < -110) tr.mesh.position.x = 110;
    }
    // Drizzle follows player
    if (drizzle && player && player.position) {
      drizzle.position.x = player.position.x;
      drizzle.position.z = player.position.z;
      const posAttr = drizzle.geometry.attributes && drizzle.geometry.attributes.position;
      if (posAttr && posAttr.array) {
        const a = posAttr.array;
        for (let i = 1; i < a.length; i += 3) {
          a[i] -= 13.5 * dt;
          if (a[i] < 0) a[i] = 20;
        }
        posAttr.needsUpdate = true;
      }
    }
  }

  return {
    lampCount,
    rooftopCount,
    neonSigns,
    steamPuffs,
    traffic,
    dressRooftops,
    step,
  };
}
