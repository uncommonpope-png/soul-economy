// Pink Cloud V2 — Districts, Cross-Streets, War Row Duel Ring, Plaza, Props, Contact Shadows & Weather
// Acts II & III (Phases 13-30) — clean zero-legacy module.

export function createDistricts(THREE, scene, world, M, SC, addCollider, boxM, plainBox) {
  const ROAD_HALF = SC.lane;
  const WALK_EDGE = ROAD_HALF + SC.sidewalk;

  // Phase 21: Real 3x3 Multi-Block City Grid (parallel avenues + cross-streets)
  const crossRoad = boxM(180, 0.095, ROAD_HALF * 2.1, M.asphalt, 1.8);
  crossRoad.position.set(0, -0.048, 9);
  world.add(crossRoad);
  for (const cz of [-32, 42]) {
    const cr = boxM(180, 0.092, ROAD_HALF * 2.0, M.asphalt, 1.8);
    cr.position.set(0, -0.052, cz);
    world.add(cr);
  }
  for (const ax of [-38, 38]) {
    const av = boxM(ROAD_HALF * 2.0, 0.094, 180, M.asphalt, 1.8);
    av.position.set(ax, -0.05, 4);
    world.add(av);
    // Dashed center line + paved sidewalks + warm street lamps along parallel avenues
    const pm = new THREE.MeshStandardMaterial({ color: 0xf2e6a0, roughness: 0.5, emissive: 0x3a3210, emissiveIntensity: 0.35 });
    for (let z = -70; z <= 70; z += 7) {
      const dash = plainBox(0.14, 0.012, 2.6, pm, false);
      dash.position.set(ax, 0.004, z);
      world.add(dash);
    }
    for (const s of [-1, 1]) {
      const sw = boxM(2.0, 0.14, 176, M.paving, 1.1);
      sw.position.set(ax + s * (ROAD_HALF + 1.0), 0.0, 4);
      world.add(sw);
      const curb = boxM(0.18, 0.18, 176, M.concrete, 1.0);
      curb.position.set(ax + s * (ROAD_HALF + 0.04), 0.02, 4);
      world.add(curb);
    }
    const avBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
    for (let z = -54; z <= 58; z += 22) {
      const side = (z / 22) % 2 === 0 ? 1 : -1;
      const lx = ax + side * (ROAD_HALF + 1.45);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.8, 8), M.metal);
      pole.position.set(lx, 1.9, z); world.add(pole);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), avBulbMat);
      globe.position.set(lx - side * 0.3, 3.9, z); world.add(globe);
    }
  }

  // Outer city blocks: 24+ varied lit night-city buildings (brick/stucco/slate, cornices, rooftop glow)
  const winGridTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#181524'; g.fillRect(0, 0, 128, 128);
    const cols = ['#ffd28a', '#7de8ff', '#ff7cc8', '#232033'];
    let rs = 9021; const r = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    for (let y = 8; y < 120; y += 16) {
      for (let x = 8; x < 120; x += 16) {
        g.fillStyle = r() < 0.45 ? cols[Math.floor(r() * 3)] : cols[3];
        g.fillRect(x, y, 8, 10);
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
    return t;
  })();
  const outerMatA = new THREE.MeshStandardMaterial({ map: winGridTex, color: 0x9b8ea8, emissiveMap: winGridTex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.78 });
  const outerMatB = new THREE.MeshStandardMaterial({ map: winGridTex, color: 0x7e8ea0, emissiveMap: winGridTex, emissive: 0xffffff, emissiveIntensity: 0.36, roughness: 0.78 });
  const neonTrimCols = [0xff2e9a, 0x19e6ff, 0xffc94d, 0xb79aff];
  const blockSpots = [
    [-54,-52],[-54,-12],[-54,26],[-54,60],
    [54,-52],[54,-12],[54,26],[54,60],
    [-25,-52],[-25,26],[-25,58],
    [25,-52],[25,26],[25,58],
    [-72,-32],[-72,9],[-72,42],
    [72,-32],[72,9],[72,42],
  ];
  blockSpots.forEach(([bx, bz], i) => {
    const bw = 12 + (i % 3) * 3.5;
    const bd = 12 + ((i + 1) % 3) * 3.0;
    const bh = 10 + (i % 5) * 4.5;
    const mat = i % 2 ? outerMatA : outerMatB;
    const bMesh = plainBox(bw, bh, bd, mat, true);
    bMesh.position.set(bx, bh / 2, bz);
    world.add(bMesh);
    const cor = plainBox(bw + 0.5, 0.38, bd + 0.5, M.concrete, false);
    cor.position.set(bx, bh + 0.19, bz);
    world.add(cor);
    // Ground-floor glowing storefront band + awning facing the avenues
    const storeCol = neonTrimCols[i % 4];
    const shopBand = plainBox(bw + 0.12, 2.6, 0.22, new THREE.MeshStandardMaterial({ color: 0x3a2a24, emissive: storeCol, emissiveIntensity: 0.22, roughness: 0.5 }), false);
    shopBand.position.set(bx, 1.4, bz + bd / 2); world.add(shopBand);
    const aw = plainBox(bw * 0.88, 0.18, 1.25, new THREE.MeshStandardMaterial({ color: storeCol, roughness: 0.85 }), false);
    aw.position.set(bx, 3.05, bz + bd / 2 + 0.55); aw.rotation.x = 0.25; world.add(aw);
    // Subtle rooftop neon accent strip on every 2nd outer tower
    if (i % 2 === 0) {
      const strip = plainBox(bw * 0.75, 0.16, 0.18, new THREE.MeshBasicMaterial({ color: storeCol }), false);
      strip.position.set(bx, bh + 0.45, bz + bd / 2);
      world.add(strip);
    }
    addCollider(bx, bz, bw, bd);
  });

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

  // Phase 16: Real traffic lights at main cross-intersection (z = 9)
  const tlPostMat = M.metal;
  const tlRed = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const tlYel = new THREE.MeshBasicMaterial({ color: 0xffcc22 });
  const tlGrn = new THREE.MeshBasicMaterial({ color: 0x22ff77 });
  for (const [tx, tz] of [[-4.8, 13.8], [4.8, 4.2]]) {
    const p = plainBox(0.14, 4.8, 0.14, tlPostMat, true); p.position.set(tx, 2.4, tz); world.add(p);
    const arm = plainBox(2.2, 0.12, 0.12, tlPostMat, false); arm.position.set(tx + (tx < 0 ? 1.1 : -1.1), 4.7, tz); world.add(arm);
    const box = plainBox(0.32, 0.92, 0.28, new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.5 }), false);
    box.position.set(tx + (tx < 0 ? 2.0 : -2.0), 4.5, tz); world.add(box);
    [tlRed, tlYel, tlGrn].forEach((m, li) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), m);
      b.position.set(tx + (tx < 0 ? 2.0 : -2.0), 4.78 - li * 0.28, tz + (tz > 9 ? -0.15 : 0.15));
      world.add(b);
    });
  }

  // Alley dumpsters + street benches + fire-escape ladders on hero blocks
  const dumpMat = new THREE.MeshStandardMaterial({ color: 0x214a34, roughness: 0.72, metalness: 0.35 });
  for (const [dx, dz] of [[-6.8, -22], [6.8, 28], [-6.8, 36], [6.8, -36]]) {
    const dm = plainBox(1.5, 1.15, 2.2, dumpMat, true); dm.position.set(dx, 0.58, dz); world.add(dm);
    const lid = plainBox(1.56, 0.12, 2.26, M.metal, false); lid.position.set(dx, 1.2, dz); world.add(lid);
  }
  for (const [bx, bz, ry] of [[-4.9, 19, 0], [4.9, -12, 0], [-14, 14, Math.PI / 2]]) {
    const bn = new THREE.Group(); bn.position.set(bx, 0, bz); bn.rotation.y = ry;
    const seat = plainBox(0.55, 0.08, 1.7, M.wood, true); seat.position.y = 0.45; bn.add(seat);
    const back = plainBox(0.08, 0.48, 1.7, M.wood, true); back.position.set(-0.24, 0.72, 0); bn.add(back);
    for (const lz of [-0.65, 0.65]) { const leg = plainBox(0.45, 0.45, 0.08, M.metal, false); leg.position.set(0, 0.22, lz); bn.add(leg); }
    world.add(bn);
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
  // Street-readable War Row markers: tall neon posts and a sign facing the hero street
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const px = Math.cos(a) * (ringR + 0.2), pz = -44 + Math.sin(a) * (ringR + 0.2);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), M.metal);
    post.position.set(px, 1.8, pz); post.castShadow = true; world.add(post);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x19e6ff : 0xff2e9a })
    );
    lamp.position.set(px, 3.7, pz); world.add(lamp);
  }
  const warCanvas = document.createElement('canvas');
  warCanvas.width = 1024; warCanvas.height = 256;
  const warG = warCanvas.getContext('2d');
  warG.fillStyle = '#0a0814'; warG.fillRect(0, 0, 1024, 256);
  warG.strokeStyle = '#ff2e9a'; warG.lineWidth = 10; warG.strokeRect(12, 12, 1000, 232);
  warG.textAlign = 'center'; warG.fillStyle = '#ff4fb0'; warG.font = '900 92px system-ui';
  warG.fillText('WAR ROW', 512, 118);
  warG.fillStyle = '#9af6ff'; warG.font = '700 36px system-ui';
  warG.fillText('DUEL RING  ·  E TO STAKE', 512, 188);
  const warTex = new THREE.CanvasTexture(warCanvas);
  warTex.colorSpace = THREE.SRGBColorSpace;
  const warSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: warTex }));
  warSign.position.set(0, 4.6, -38.2);
  world.add(warSign);
  const warSignBack = warSign.clone();
  warSignBack.rotation.y = Math.PI;
  warSignBack.position.z = -38.28;
  world.add(warSignBack);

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
  // Camera-facing streak sprites. One-pixel GL lines disappear in the street shot.
  const rainCanvas = document.createElement('canvas');
  rainCanvas.width = 32; rainCanvas.height = 96;
  const rainDraw = rainCanvas.getContext('2d');
  const rainGrad = rainDraw.createLinearGradient(16, 0, 16, 96);
  rainGrad.addColorStop(0, 'rgba(210,232,255,0)');
  rainGrad.addColorStop(0.28, 'rgba(226,242,255,0.95)');
  rainGrad.addColorStop(1, 'rgba(170,210,255,0)');
  rainDraw.fillStyle = rainGrad;
  rainDraw.fillRect(12, 0, 8, 96);
  const rainTex = new THREE.CanvasTexture(rainCanvas);
  const rainCount = 1600;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 42;
    rainPos[i * 3 + 1] = Math.random() * 18;
    rainPos[i * 3 + 2] = 30 + (Math.random() - 0.5) * 52;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    map: rainTex, color: 0xffffff, size: 1.35, transparent: true, opacity: 0,
    depthWrite: false, sizeAttenuation: true, alphaTest: 0.04,
  });
  const rain = new THREE.Points(rainGeo, rainMat);
  scene.add(rain);

  const modes = [
    { name: 'NIGHT NEON', bg: 0x090614, fog: 0x0d091b, fogD: 0.0095, sunC: 0xc2ccff, sunI: 1.2, hemiI: 0.6, rain: 0 },
    { name: 'GOLDEN DUSK', bg: 0x6a3424, fog: 0x8a4a32, fogD: 0.0062, sunC: 0xffb06a, sunI: 2.15, hemiI: 1.05, rain: 0 },
    { name: 'NEON RAIN', bg: 0x050814, fog: 0x0a1220, fogD: 0.016, sunC: 0x8ea8e6, sunI: 0.72, hemiI: 0.42, rain: 0.9 },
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
