// Pink Cloud V2 — Districts, Cross-Streets, War Row Duel Ring, Plaza, Props, Contact Shadows & Weather
// Acts II & III (Phases 13-30) — clean zero-legacy module.

export function createDistricts(THREE, scene, world, M, SC, addCollider, boxM, plainBox) {
  const ROAD_HALF = SC.lane;
  const WALK_EDGE = ROAD_HALF + SC.sidewalk;

  // Phase 21: Cross-intersection asphalt strip at z = 9 (extends E/W)
  const crossRoad = boxM(120, 0.095, ROAD_HALF * 2.1, M.asphalt, 1.8);
  crossRoad.position.set(0, -0.048, 9);
  world.add(crossRoad);

  // Phase 27: Civic Plaza north-west stone pad (crisp 1.1m paver scale Pope likes)
  const plaza = boxM(22, 0.14, 18, M.paving, 1.1);
  plaza.position.set(-18, -0.02, 9);
  world.add(plaza);

  // Phase 23: Market Row outdoor stalls (east side near z=18..30)
  const stallMats = [M.canvasGold, M.canvasPink, M.canvasTeal];
  const crateCols = [0xff5fa2, 0x19e6d2, 0xffc94d, 0xb79aff];
  const stalls = [];
  for (let i = 0; i < 3; i++) {
    const sx = 20 + i * 5.2, sz = 9 - 5.2;
    const g = new THREE.Group();
    g.position.set(sx, 0, sz);
    const tbl = plainBox(3.4, 0.9, 1.2, M.wood, true); tbl.position.y = 0.45; g.add(tbl);
    for (const px of [-1.55, 1.55]) {
      for (const pz of [-0.45, 0.45]) {
        const post = plainBox(0.08, 2.5, 0.08, M.metal, true); post.position.set(px, 1.25, pz); g.add(post);
      }
    }
    const roof = boxM(3.8, 0.12, 1.7, stallMats[i], 1.4); roof.position.set(0, 2.55, 0); roof.rotation.x = 0.18; g.add(roof);
    for (let k = 0; k < 4; k++) {
      const plush = plainBox(0.38, 0.36, 0.36, new THREE.MeshStandardMaterial({ color: crateCols[(k + i) % 4], roughness: 0.92 }), false);
      plush.position.set(-1.05 + k * 0.7, 1.08, 0);
      g.add(plush);
    }
    world.add(g);
    addCollider(sx, sz, 3.4, 1.2);
    stalls.push({ x: sx, z: sz, name: ['PLUSHIES', 'SOUL GEAR', 'DROPS'][i], price: [35, 65, 95][i] });
  }

  // Phase 25 & 51: War Row Wet Neon Duel Ring (north end z = -44)
  const ringPos = new THREE.Vector3(0, 0.02, -44);
  const ringR = 5.4;
  const ringFloor = new THREE.Mesh(
    new THREE.RingGeometry(ringR - 0.18, ringR, 64),
    new THREE.MeshBasicMaterial({ color: 0xff2e9a, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  ringFloor.rotation.x = -Math.PI / 2;
  ringFloor.position.copy(ringPos);
  world.add(ringFloor);
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(ringR - 0.65, ringR - 0.54, 64),
    new THREE.MeshBasicMaterial({ color: 0x19e6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(0, 0.022, -44);
  world.add(innerRing);
  const ringLight = new THREE.PointLight(0xff2e9a, 1.6, 16, 2);
  ringLight.position.set(0, 4.2, -44);
  world.add(ringLight);

  // Corner hazard bollards around War Row duel ring
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * (ringR + 0.5), bz = -44 + Math.sin(a) * (ringR + 0.5);
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 8), M.metal);
    bol.position.set(bx, 0.425, bz); bol.castShadow = true; world.add(bol);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x19e6ff : 0xff2e9a }));
    cap.position.set(bx, 0.88, bz); world.add(cap);
  }

  // Phase 16: Overhead utility wires crisscrossing street between lamp poles
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1e202c, transparent: true, opacity: 0.72 });
  for (let z = -49; z <= 49; z += 14) {
    const pts = [];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const x = (WALK_EDGE - 0.45) * (1 - 2 * t);
      const sag = Math.sin(t * Math.PI) * 0.65;
      pts.push(new THREE.Vector3(x, 4.25 - sag, z + t * 7));
    }
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  // Phase 29: Destructible wooden street barricades (arcade collapse!)
  const barricades = [];
  const barCoords = [[-2.1, -20], [2.2, -31], [1.9, -2]];
  for (const [bx, bz] of barCoords) {
    const g = new THREE.Group(); g.position.set(bx, 0, bz);
    const plank = boxM(1.9, 0.9, 0.35, M.wood, 1.0); plank.position.y = 0.45; g.add(plank);
    const stripe = plainBox(1.92, 0.16, 0.37, new THREE.MeshStandardMaterial({ color: 0xffc94d, emissive: 0x332200, roughness: 0.6 }), false);
    stripe.position.y = 0.72; g.add(stripe);
    world.add(g);
    barricades.push({ mesh: g, x: bx, z: bz, hp: 55, broken: false });
  }

  // Phase 20: Shared soft contact-shadow texture helper
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  function addContactShadow(parent, w = 1.1, d = 1.1) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    s.rotation.x = -Math.PI / 2;
    s.position.y = 0.015;
    parent.add(s);
    return s;
  }

  // Phase 18: Weather & Time-of-Day controller (Night Neon / Golden Dusk / Rain)
  const rainCount = 900;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 44;
    rainPos[i * 3 + 1] = Math.random() * 20;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({ color: 0xbfd8ff, size: 0.09, transparent: true, opacity: 0, depthWrite: false });
  const rain = new THREE.Points(rainGeo, rainMat);
  scene.add(rain);

  const modes = [
    { name: 'NIGHT NEON', bg: 0x090614, fog: 0x0d091b, fogD: 0.0095, sunC: 0xc2ccff, sunI: 1.2, hemiI: 0.6, rain: 0 },
    { name: 'GOLDEN DUSK', bg: 0x2b182e, fog: 0x3b2038, fogD: 0.0075, sunC: 0xffb37a, sunI: 1.75, hemiI: 0.85, rain: 0 },
    { name: 'NEON RAIN', bg: 0x060812, fog: 0x090c18, fogD: 0.013, sunC: 0x8ea8e6, sunI: 0.95, hemiI: 0.55, rain: 0.58 },
  ];
  let modeIdx = 0;

  return {
    ringPos,
    ringR,
    stalls,
    barricades,
    addContactShadow,
    damageBarricade(b, dmg) {
      if (b.broken) return false;
      b.hp -= dmg;
      if (b.hp <= 0) {
        b.broken = true;
        b.mesh.rotation.x = Math.PI / 2.2;
        b.mesh.position.y = 0.16;
        return true;
      }
      return false;
    },
    cycleWeather(moon, hemi) {
      modeIdx = (modeIdx + 1) % modes.length;
      const m = modes[modeIdx];
      scene.background.setHex(m.bg);
      scene.fog.color.setHex(m.fog);
      scene.fog.density = m.fogD;
      if (moon) { moon.color.setHex(m.sunC); moon.intensity = m.sunI; }
      if (hemi) hemi.intensity = m.hemiI;
      rainMat.opacity = m.rain;
      return m.name;
    },
    update(dt, playerPos, t) {
      ringLight.intensity = 1.45 + Math.sin(t * 2.6) * 0.25;
      ringFloor.rotation.z = t * 0.15;
      if (rainMat.opacity > 0.01) {
        const arr = rainGeo.attributes.position.array;
        for (let i = 0; i < rainCount; i++) {
          arr[i * 3 + 1] -= dt * 20;
          if (arr[i * 3 + 1] < 0) {
            arr[i * 3] = playerPos.x + (Math.random() - 0.5) * 44;
            arr[i * 3 + 1] = 18 + Math.random() * 6;
            arr[i * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 56;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
