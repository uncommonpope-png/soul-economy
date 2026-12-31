// modules/core/pink-cloud-hero.js — Demo-grade Pink Cloud Hero Block.
// Hand-crafted organic trees (furrowed bark PBR, flared roots, multi-branch limbs,
// layered alpha-cutout leaf cards, dappled shade pools, organic wind sway,
// falling blossom petals), slatted wood/iron benches, terracotta/stone planters
// with lush foliage tufts, catenary 222 Soul Lanterns, and wet puddle sheen.
// Runs on single rAF tick via aaa-graphics.js (window.__cplRegisterTick).
// Zero external downloads; tiny procedural canvas textures.

import { seededRng } from './world-craft.js';

function makeBarkTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  const rng = seededRng(501);
  g.fillStyle = '#3b2e26';
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 420; i++) {
    const x = rng() * 128;
    const w = 1 + rng() * 4;
    const y = rng() * 256;
    const h = 16 + rng() * 56;
    const v = 30 + Math.floor(rng() * 38);
    g.fillStyle = rng() < 0.45 ? `rgb(${v + 18},${v + 8},${v})` : `rgb(${v - 8},${v - 10},${v - 12})`;
    g.fillRect(x, y, w, h);
  }
  // Subtle moss specks near base
  for (let i = 0; i < 60; i++) {
    g.fillStyle = 'rgba(64,88,52,0.28)';
    g.fillRect(rng() * 128, 175 + rng() * 81, 3 + rng() * 6, 3 + rng() * 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLeafCardTexture(THREE, palette) {
  if (typeof document === 'undefined') return null;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const rng = seededRng(palette.seed);
  // Soft inner shadow backing so canopy has real volumetric depth
  const backGrad = g.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, 54);
  backGrad.addColorStop(0, palette.shadow);
  backGrad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = backGrad;
  g.fillRect(0, 0, S, S);

  // 34 individual overlapping oval leaves/blossoms per card
  for (let i = 0; i < 34; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 44;
    const lx = S / 2 + Math.cos(ang) * rad;
    const ly = S / 2 + Math.sin(ang) * rad;
    const rw = 8 + rng() * 10;
    const rh = 4.5 + rng() * 6;
    g.save();
    g.translate(lx, ly);
    g.rotate(rng() * Math.PI);
    g.fillStyle = palette.colors[Math.floor(rng() * palette.colors.length)];
    g.beginPath();
    g.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
    g.fill();
    // Subtle sunlit highlight rim on top leaves
    if (rng() < 0.35) {
      g.fillStyle = palette.highlight;
      g.beginPath();
      g.ellipse(-rw * 0.2, -rh * 0.2, rw * 0.45, rh * 0.45, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDappledShadeTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const rng = seededRng(709);
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6,4,14,0.52)');
  grad.addColorStop(0.65, 'rgba(6,4,14,0.28)');
  grad.addColorStop(1, 'rgba(6,4,14,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // Punch organic sunlit dapples through the shadow
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 28; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = rng() * 42;
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath();
    g.ellipse(64 + Math.cos(ang) * rad, 64 + Math.sin(ang) * rad, 3 + rng() * 6, 2 + rng() * 5, rng() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return new THREE.CanvasTexture(c);
}

const LEAF_PALETTES = {
  blossom: {
    seed: 1001,
    shadow: 'rgba(110,42,74,0.42)',
    colors: ['#f4a7c8', '#e882b0', '#f9c8dd', '#d9699b', '#fce0ec'],
    highlight: 'rgba(255,245,250,0.52)',
  },
  emerald: {
    seed: 2002,
    shadow: 'rgba(20,46,24,0.45)',
    colors: ['#2e6635', '#3c7a3f', '#4e8f48', '#25522b', '#63a153'],
    highlight: 'rgba(182,226,140,0.34)',
  },
};

export function createPinkCloudHeroBlock(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'pink-cloud-hero-block';
  scene.add(root);

  const barkTex = makeBarkTexture(THREE);
  const blossomTex = makeLeafCardTexture(THREE, LEAF_PALETTES.blossom);
  const emeraldTex = makeLeafCardTexture(THREE, LEAF_PALETTES.emerald);
  const shadeTex = makeDappledShadeTexture(THREE);

  const barkMat = new THREE.MeshStandardMaterial({
    color: barkTex ? 0xffffff : 0x3b2e26,
    map: barkTex,
    roughness: 0.92,
    metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x22262f, roughness: 0.52, metalness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4a2e, roughness: 0.84, metalness: 0.06 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5864, roughness: 0.9, metalness: 0.04 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x291e16, roughness: 0.96, metalness: 0.02 });
  const blossomMat = new THREE.MeshStandardMaterial({
    map: blossomTex, color: blossomTex ? 0xffffff : 0xf4a7c8,
    alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.78, metalness: 0.02,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    map: emeraldTex, color: emeraldTex ? 0xffffff : 0x3c7a3f,
    alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.82, metalness: 0.02,
  });
  const shadeMat = new THREE.MeshBasicMaterial({
    map: shadeTex, color: 0x000000, transparent: true, opacity: shadeTex ? 0.82 : 0.28, depthWrite: false,
  });

  const swayCanopies = [];
  const lanterns = [];
  let benchCount = 0;
  let planterCount = 0;

  // Build one rich multi-branch organic tree with layered alpha-cutout canopy
  function buildHeroTree(x, z, kind, seed, scale = 1) {
    const rng = seededRng(seed);
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    tg.scale.setScalar(scale);

    // Raised stone curb + dark soil bed (grounds trunk cleanly into sidewalk)
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, 0.16, 10), stoneMat);
    bed.position.y = 0.08;
    bed.receiveShadow = true;
    tg.add(bed);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.95, 0.17, 10), soilMat);
    soil.position.y = 0.085;
    tg.add(soil);

    // Dappled organic shade pool directly on ground
    const shade = new THREE.Mesh(new THREE.CircleGeometry(3.5 + rng() * 0.8, 16), shadeMat);
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(0.35, 0.032, 0.25);
    tg.add(shade);

    // 4 flared root buttresses
    for (let r = 0; r < 4; r++) {
      const ang = (r / 4) * Math.PI * 2 + (rng() - 0.5) * 0.4;
      const rootMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.20, 0.85, 6), barkMat);
      rootMesh.position.set(Math.cos(ang) * 0.34, 0.26, Math.sin(ang) * 0.34);
      rootMesh.rotation.z = -Math.cos(ang) * 0.72;
      rootMesh.rotation.x = Math.sin(ang) * 0.72;
      tg.add(rootMesh);
    }

    // Tapered curved trunk (3 stacked segments)
    let curY = 0.12, curX = 0, curZ = 0;
    const segH = 1.15 + rng() * 0.2;
    const leanX = (rng() - 0.5) * 0.14;
    const leanZ = (rng() - 0.5) * 0.14;
    for (let s = 0; s < 3; s++) {
      const rBot = 0.28 - s * 0.055;
      const rTop = 0.225 - s * 0.05;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 8), barkMat);
      seg.position.set(curX + leanX * 0.5, curY + segH * 0.5, curZ + leanZ * 0.5);
      seg.rotation.z = -leanX * 0.65;
      seg.rotation.x = leanZ * 0.65;
      seg.castShadow = true;
      seg.receiveShadow = true;
      tg.add(seg);
      curX += leanX; curZ += leanZ; curY += segH * 0.94;
    }

    // Canopy group sways gently in wind as one organic crown
    const canopy = new THREE.Group();
    canopy.position.set(curX, curY, curZ);
    const leafMat = kind === 'blossom' ? blossomMat : emeraldMat;

    // 5 primary limbs + layered leaf-card clusters around each limb tip
    const nLimbs = 5;
    const cardGeo = new THREE.PlaneGeometry(1.75, 1.55);
    for (let b = 0; b < nLimbs; b++) {
      const ang = (b / nLimbs) * Math.PI * 2 + (rng() - 0.5) * 0.5;
      const limbLen = 1.65 + rng() * 0.65;
      const tilt = 0.62 + rng() * 0.35;
      const tipX = Math.cos(ang) * Math.sin(tilt) * limbLen;
      const tipY = Math.cos(tilt) * limbLen;
      const tipZ = Math.sin(ang) * Math.sin(tilt) * limbLen;

      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, limbLen, 6), barkMat);
      limb.position.set(tipX * 0.5, tipY * 0.5, tipZ * 0.5);
      limb.rotation.z = -Math.cos(ang) * tilt;
      limb.rotation.x = Math.sin(ang) * tilt;
      limb.castShadow = true;
      canopy.add(limb);

      // 6 crossed organic alpha-cutout leaf cards per limb tip
      for (let c = 0; c < 6; c++) {
        const card = new THREE.Mesh(cardGeo, leafMat);
        card.position.set(
          tipX + (rng() - 0.5) * 1.15,
          tipY + 0.25 + (rng() - 0.5) * 0.95,
          tipZ + (rng() - 0.5) * 1.15
        );
        card.rotation.set((rng() - 0.5) * 0.9, rng() * Math.PI, (rng() - 0.5) * 0.7);
        const cs = 0.85 + rng() * 0.55;
        card.scale.set(cs, cs, cs);
        card.castShadow = true;
        canopy.add(card);
      }
    }
    // Crown cap cards for lush silhouette from above/street
    for (let k = 0; k < 8; k++) {
      const card = new THREE.Mesh(cardGeo, leafMat);
      card.position.set((rng() - 0.5) * 1.6, 1.35 + rng() * 0.95, (rng() - 0.5) * 1.6);
      card.rotation.set((rng() - 0.5) * 0.8, rng() * Math.PI, (rng() - 0.5) * 0.6);
      const cs = 1.0 + rng() * 0.55;
      card.scale.set(cs, cs, cs);
      canopy.add(card);
    }

    tg.add(canopy);
    root.add(tg);
    swayCanopies.push({ group: canopy, phase: rng() * Math.PI * 2, amp: 0.025 + rng() * 0.022 });
  }

  // Handcrafted slatted wood & wrought-iron park bench
  function buildBench(x, z, rotY) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;
    // 2 iron leg frames
    for (const lx of [-0.72, 0.72]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
      legF.position.set(lx, 0.22, 0.22); bg.add(legF);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.06), ironMat);
      legB.position.set(lx, 0.43, -0.22); legB.rotation.x = -0.14; bg.add(legB);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.48), ironMat);
      arm.position.set(lx, 0.62, 0); bg.add(arm);
    }
    // Slatted seat
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.13), woodMat);
      slat.position.set(0, 0.44, -0.16 + s * 0.17);
      slat.castShadow = true; slat.receiveShadow = true;
      bg.add(slat);
    }
    // Slatted backrest
    for (let s = 0; s < 2; s++) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.045), woodMat);
      back.position.set(0, 0.64 + s * 0.18, -0.25 - s * 0.025);
      back.rotation.x = -0.14;
      back.castShadow = true;
      bg.add(back);
    }
    root.add(bg);
    benchCount++;
  }

  // Handcrafted stone planter with soil & layered leaf tufts
  function buildPlanter(x, z, kind = 'emerald', seed = 1) {
    const rng = seededRng(seed);
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, 0.85), stoneMat);
    base.position.y = 0.28; base.castShadow = true; base.receiveShadow = true; pg.add(base);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.96), stoneMat);
    rim.position.y = 0.56; pg.add(rim);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.72), soilMat);
    soil.position.y = 0.565; pg.add(soil);
    const mat = kind === 'blossom' ? blossomMat : emeraldMat;
    const tuftGeo = new THREE.PlaneGeometry(0.75, 0.65);
    for (let i = 0; i < 6; i++) {
      const tf = new THREE.Mesh(tuftGeo, mat);
      tf.position.set(-0.45 + (i % 3) * 0.45 + (rng() - 0.5) * 0.15, 0.82 + rng() * 0.15, (rng() - 0.5) * 0.25);
      tf.rotation.set((rng() - 0.5) * 0.3, rng() * Math.PI, (rng() - 0.5) * 0.2);
      pg.add(tf);
    }
    root.add(pg);
    planterCount++;
  }

  // 1. Place 8 Hero Trees framing Pink Cloud street (alternating pink blossom & emerald)
  const treeLayout = [
    [-12.5, -24, 'blossom', 11, 1.12],
    [12.5,  -24, 'emerald', 22, 1.05],
    [-13.0, -8,  'emerald', 33, 1.02],
    [13.0,  -8,  'blossom', 44, 1.15],
    [-12.5,  6,  'blossom', 55, 1.08],
    [12.5,   6,  'emerald', 66, 0.98],
    [-13.5,  17, 'emerald', 77, 1.04],
    [13.5,   17, 'blossom', 88, 1.10],
  ];
  for (const [x, z, kind, seed, sc] of treeLayout) buildHeroTree(x, z, kind, seed, sc);

  // 2. Place 6 handcrafted wood/iron benches tucked under tree shade
  buildBench(-10.5, -16, Math.PI / 2);
  buildBench(10.5,  -16, -Math.PI / 2);
  buildBench(-10.5, -1,  Math.PI / 2);
  buildBench(10.5,  -1,  -Math.PI / 2);
  buildBench(-10.5,  12, Math.PI / 2);
  buildBench(10.5,   12, -Math.PI / 2);

  // 3. Place 8 lush stone planters framing the block entrances & promenade
  [
    [-8.5, -32, 'blossom', 101], [8.5, -32, 'blossom', 102],
    [-8.5,  18, 'blossom', 103], [8.5,  18, 'blossom', 104],
    [-11.8, -20, 'emerald', 105], [11.8, -20, 'emerald', 106],
    [-11.8,  2,  'emerald', 107], [11.8,   2,  'emerald', 108],
  ].forEach(([x, z, k, s]) => buildPlanter(x, z, k, s));

  // 4. Catenary string of glowing 222 Soul Lanterns across Pink Cloud street
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffb8e2 });
  const cordMat = new THREE.MeshBasicMaterial({ color: 0x221a28 });
  const lanternZRows = [-22, -4, 14];
  for (const lz of lanternZRows) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const lx = -12 + t * 24;
      const sag = Math.sin(t * Math.PI) * 1.15;
      const ly = 5.4 - sag;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.38, 8), lanternMat);
      body.position.set(lx, ly, lz);
      root.add(body);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 8), ironMat);
      cap.position.set(lx, ly + 0.2, lz);
      root.add(cap);
      lanterns.push({ body, cap, baseY: ly, baseX: lx, phase: lz * 0.2 + i * 0.65 });
    }
    const cord = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.035, 0.035), cordMat);
    cord.position.set(0, 4.95, lz);
    root.add(cord);
  }

  // 5. Drifting cherry-blossom petals beneath Pink Cloud canopies
  let petals = null;
  if (THREE.BufferGeometry && THREE.Float32BufferAttribute && THREE.Points && THREE.PointsMaterial) {
    const pCount = 95;
    const arr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 28;
      arr[i * 3 + 1] = 0.5 + Math.random() * 6.5;
      arr[i * 3 + 2] = -28 + Math.random() * 48;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xffc2e2, size: 0.22, transparent: true, opacity: 0.78, depthWrite: false });
    petals = new THREE.Points(pGeo, pMat);
    petals.name = 'pink-cloud-petals';
    root.add(petals);
  }

  let tAccum = 0;
  function step(dt) {
    tAccum += dt;
    // Organic breeze sway on every tree crown
    for (const c of swayCanopies) {
      c.group.rotation.z = Math.sin(tAccum * 1.15 + c.phase) * c.amp;
      c.group.rotation.x = Math.cos(tAccum * 0.85 + c.phase * 1.3) * (c.amp * 0.7);
    }
    // Gentle lantern swing
    for (const ln of lanterns) {
      const sway = Math.sin(tAccum * 1.6 + ln.phase) * 0.08;
      ln.body.position.x = ln.baseX + sway;
      ln.cap.position.x = ln.baseX + sway;
    }
    // Drifting blossom petals
    if (petals && petals.geometry && petals.geometry.attributes && petals.geometry.attributes.position) {
      const pa = petals.geometry.attributes.position.array;
      for (let i = 0; i < pa.length; i += 3) {
        pa[i] += Math.sin(tAccum * 0.8 + i) * 0.35 * dt + 0.18 * dt;
        pa[i + 1] -= (0.48 + (i % 5) * 0.08) * dt;
        if (pa[i + 1] < 0.08) {
          pa[i + 1] = 6.2 + Math.random() * 1.5;
          pa[i] = (Math.random() - 0.5) * 28;
        }
      }
      petals.geometry.attributes.position.needsUpdate = true;
    }
  }

  return {
    treeCount: swayCanopies.length,
    benchCount,
    planterCount,
    lanternCount: lanterns.length,
    step,
  };
}
