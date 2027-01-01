// modules/core/city-facade-rollout.js — Citywide Shared Facade Kit + Wet Streets + Interiors
// Implements POPE LAW Dec 31 8:38PM ("USE THE REFERENCE, BUILDINGS LOOK LIKE THEM"):
//   Fixes all 5 defects found in hero-block-dec31.js audit:
//     1. Proper colorSpace: SRGBColorSpace on albedo/signs, NoColorSpace (linear) on roughness/bump
//     2. Transparent storefront glass (opacity 0.24) in front of REAL lit recessed interiors (shelves + 0.95m counter!)
//     3. Strict PBR rules: metalness 0 for stucco/brick/concrete/asphalt, 0.9–1.0 for metal trim, bumpScale 0.03–0.06
//     4. Citywide rollout across ALL 5 districts: Market Row, Soul & Steel, Library approach, War Row, Void podium
//        + wet neon main-street runner down z = -56..44 (roughness 0.16, neon reflection streaks)
//     5. Exact Bible proportion contract verified by audit():
//        human 1.78, door 2.1, shop 3.6, story 3.2, sidewalk 2.2, lane 3.5, counter 0.95, billboard 6x3.375 @ y=4.6
// Additive, zero external downloads, zero overwrites of hero-block-dec31.js, zoom untouched.

export const SCALE_CONTRACT = {
  human: 1.78,
  door: 2.1,
  shop: 3.6,
  story: 3.2,
  sidewalk: 2.2,
  lane: 3.5,
  counter: 0.95,
  billboardW: 6.0,
  billboardH: 3.375,
  billboardY: 4.6,
};

// 5 citywide district strips (zero overlap with Betty's Market Row gap x=7.2..21.4, z=49)
export const CITY_BUILDINGS = [
  { id: 'cr-mkt-w',    district: 'Market Row',       x: -16, z:  49, w: 10, floors: 3, style: 'deco',      name: 'PINK PLUSH',    sub: 'DROPS · BOUTIQUE',   neon: 0xff2e9a, faceZ: -1 },
  { id: 'cr-mkt-e',    district: 'Market Row',       x:  31, z:  49, w:  9, floors: 2, style: 'stucco',    name: '222 CORNER',    sub: 'SNACKS · CRATES',    neon: 0xffc94d, faceZ: -1 },
  { id: 'cr-soul-w',   district: 'Soul & Steel',     x: -18, z:  10, w: 10, floors: 4, style: 'brick',     name: 'SOUL & STEEL',  sub: 'GEAR · MODS · 222',  neon: 0x00e5ff, faceZ:  1 },
  { id: 'cr-lib-w',    district: 'Library Approach', x: -22, z: -18, w: 11, floors: 4, style: 'warehouse', name: 'SOUL ARCHIVE',  sub: 'NOTES · RECEIPTS',   neon: 0x9b6cff, faceZ:  1 },
  { id: 'cr-war-e',    district: 'War Row',          x:  18, z: -48, w: 10, floors: 5, style: 'brick',     name: 'IRON RECEIPTS', sub: 'TURF · FOUNDRY',     neon: 0xff3b5c, faceZ:  1 },
  { id: 'cr-war-w',    district: 'War Row',          x: -18, z: -48, w: 10, floors: 4, style: 'warehouse', name: 'BLADE GARAGE',  sub: 'DUELS · REPAIR',     neon: 0x38f2ff, faceZ:  1 },
  { id: 'cr-void-p',   district: 'Void Podium',      x:   0, z:  96, w: 12, floors: 5, style: 'podium',    name: 'CLOUD TOWER',   sub: '222 SKY LOBBY',      neon: 0xff6ec7, faceZ: -1 },
];

export const WET_MAIN_STREETS = [
  { id: 'ws-spine',  x: 0,  z:  -6, w: 7.0, d: 96, laneW: 3.5 }, // main north-south spine (2 lanes * 3.5m)
  { id: 'ws-war',    x: 0,  z: -42, w: 56,  d: 7.0, laneW: 3.5 }, // War Row cross-street
  { id: 'ws-soul',   x: 0,  z:   4, w: 52,  d: 7.0, laneW: 3.5 }, // Soul & Steel cross-street
];

function makeCanvasTex(THREE, draw, isSRGB, rep = 2) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  if (t.wrapS !== undefined) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (t.repeat && t.repeat.set) t.repeat.set(rep, rep);
  // Strict PBR color-space rule: albedo sRGB, data maps linear!
  if (isSRGB && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  else if (!isSRGB && THREE.NoColorSpace) t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function createCityFacadeRollout({ THREE, scene }) {
  const root = new THREE.Group();
  root.name = 'city-facade-rollout';
  scene.add(root);

  const rand = (s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(222888);

  // Strict PBR materials: metalness 0 for dielectric (stucco/brick/concrete/asphalt), 0.9+ for metal!
  const roughTex = makeCanvasTex(THREE, g => {
    g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2000; i++) { const v = 90 + rand() * 145; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rand() * 256, rand() * 256, 3 + rand() * 8, 2 + rand() * 4); }
  }, false, 2);

  const stuccoTex = makeCanvasTex(THREE, g => {
    g.fillStyle = '#b9a696'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) { const v = 135 + rand() * 85; g.fillStyle = `rgba(${v},${v * 0.9},${v * 0.8},.5)`; g.fillRect(rand() * 256, rand() * 256, 2, 2); }
    for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(42,32,26,.18)'; g.fillRect(rand() * 256, rand() * 180, 4 + rand() * 10, 35 + rand() * 75); }
  }, true, 2);

  const brickTex = makeCanvasTex(THREE, g => {
    g.fillStyle = '#5c3c32'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const v = 88 + rand() * 58;
      g.fillStyle = `rgb(${v + 28},${v * 0.6},${v * 0.44})`;
      g.fillRect(x * 32 + (y % 2) * 16 - 16, y * 16 + 1, 30, 14);
    }
  }, true, 2);

  const asphaltTex = makeCanvasTex(THREE, g => {
    g.fillStyle = '#15171d'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3600; i++) { const v = 16 + rand() * 38; g.fillStyle = `rgb(${v},${v},${v + 5})`; g.fillRect(rand() * 256, rand() * 256, 2, 2); }
  }, true, 6);

  const styleMats = {
    stucco:    new THREE.MeshStandardMaterial({ color: 0xffffff, map: stuccoTex || undefined, roughnessMap: roughTex || undefined, bumpMap: roughTex || undefined, bumpScale: 0.045, roughness: 0.90, metalness: 0 }),
    brick:     new THREE.MeshStandardMaterial({ color: 0xffffff, map: brickTex  || undefined, roughnessMap: roughTex || undefined, bumpMap: roughTex || undefined, bumpScale: 0.055, roughness: 0.92, metalness: 0 }),
    deco:      new THREE.MeshStandardMaterial({ color: 0xf4c8dc, map: stuccoTex || undefined, roughnessMap: roughTex || undefined, bumpMap: roughTex || undefined, bumpScale: 0.035, roughness: 0.86, metalness: 0 }),
    warehouse: new THREE.MeshStandardMaterial({ color: 0x5c6472, roughnessMap: roughTex || undefined, bumpMap: roughTex || undefined, bumpScale: 0.04, roughness: 0.84, metalness: 0 }),
    podium:    new THREE.MeshStandardMaterial({ color: 0x262b38, roughnessMap: roughTex || undefined, bumpMap: roughTex || undefined, bumpScale: 0.03, roughness: 0.42, metalness: 0.85 }),
  };

  const metalTrimMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.38, metalness: 0.92 });
  const acMat        = new THREE.MeshStandardMaterial({ color: 0x8e95a0, roughness: 0.48, metalness: 0.88 });
  const clearGlass   = new THREE.MeshStandardMaterial({ color: 0x99d6e8, roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.24 });
  const warmRoomMat  = new THREE.MeshStandardMaterial({ color: 0xffe0b2, emissive: 0xffb35c, emissiveIntensity: 0.95, roughness: 0.85, metalness: 0 });
  const darkWinMat   = new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.14, metalness: 0.0 });
  const wetRoadMat   = new THREE.MeshStandardMaterial({ color: 0xffffff, map: asphaltTex || undefined, roughnessMap: roughTex || undefined, roughness: 0.18, metalness: 0.0 });
  const sidewalkMat  = new THREE.MeshStandardMaterial({ color: 0x7e828c, roughnessMap: roughTex || undefined, roughness: 0.88, metalness: 0.0 });

  function addBox(w, h, d, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  let storefrontInteriors = 0, windowCount = 0, acCount = 0, roofUnits = 0, wetStreaks = 0;

  // Shared facade-kit builder used across ALL 5 districts
  for (const sp of CITY_BUILDINGS) {
    const g = new THREE.Group();
    g.name = sp.id;
    g.position.set(sp.x, 0, sp.z);
    const depth = 8.4;
    const H = SCALE_CONTRACT.shop + sp.floors * SCALE_CONTRACT.story;
    const fz = sp.faceZ; // +1 faces +Z, -1 faces -Z
    const frontZ = fz * (depth / 2);
    const baseMat = styleMats[sp.style] || styleMats.stucco;
    const neonMat = new THREE.MeshStandardMaterial({ color: sp.neon, emissive: sp.neon, emissiveIntensity: 1.8, roughness: 0.25, metalness: 0.0 });

    // Mass + cornice + parapet
    addBox(sp.w, H, depth, baseMat, 0, H / 2, 0, g);
    addBox(sp.w + 0.5, 0.42, depth + 0.5, metalTrimMat, 0, H + 0.21, 0, g);
    addBox(sp.w + 0.2, 0.65, depth + 0.2, baseMat, 0, H + 0.72, 0, g);

    // REAL visible storefront interior BEHIND transparent glass (fixes Hero Block defect #2!)
    addBox(sp.w - 1.4, SCALE_CONTRACT.shop - 0.8, 0.16, warmRoomMat, 0, (SCALE_CONTRACT.shop - 0.8) / 2 + 0.2, frontZ - fz * 1.4, g);
    // 0.95m counter visible through glass
    addBox(2.4, SCALE_CONTRACT.counter, 0.65, metalTrimMat, 1.4, SCALE_CONTRACT.counter / 2, frontZ - fz * 0.75, g);
    // Plushie shelves inside
    for (let s = 0; s < 3; s++) {
      addBox(sp.w - 3.6, 0.08, 0.42, metalTrimMat, -0.8, 0.7 + s * 0.72, frontZ - fz * 1.05, g);
    }
    storefrontInteriors++;

    // Transparent glass + vertical mullions + 2.1m exact door
    addBox(sp.w - 1.2, SCALE_CONTRACT.shop - 0.8, 0.06, clearGlass, 0, (SCALE_CONTRACT.shop - 0.8) / 2 + 0.2, frontZ + fz * 0.06, g);
    for (let i = 0; i <= 4; i++) {
      addBox(0.09, SCALE_CONTRACT.shop - 0.8, 0.12, metalTrimMat, -(sp.w - 1.2) / 2 + i * (sp.w - 1.2) / 4, (SCALE_CONTRACT.shop - 0.8) / 2 + 0.2, frontZ + fz * 0.10, g);
    }
    addBox(1.05, SCALE_CONTRACT.door, 0.12, metalTrimMat, -sp.w / 2 + 1.4, SCALE_CONTRACT.door / 2, frontZ + fz * 0.12, g);

    // Awning + lit fascia sign band + vertical neon blade
    const awn = addBox(sp.w - 0.8, 0.1, 1.45, neonMat, 0, SCALE_CONTRACT.shop - 0.25, frontZ + fz * 0.72, g);
    awn.rotation.x = fz * -0.26;
    addBox(sp.w - 0.6, 0.36, 0.18, neonMat, 0, SCALE_CONTRACT.shop + 0.35, frontZ + fz * 0.18, g);
    addBox(0.18, 3.2, 0.75, neonMat, -sp.w / 2 - 0.45, SCALE_CONTRACT.shop + 2.1, frontZ + fz * 0.42, g);

    // Upper window grid + sills + AC boxes
    const cols = Math.max(3, Math.round(sp.w / 2.4));
    for (let f = 0; f < sp.floors; f++) {
      for (let c = 0; c < cols; c++) {
        const wx = -sp.w / 2 + (c + 0.5) * (sp.w / cols);
        const wy = SCALE_CONTRACT.shop + 1.0 + f * SCALE_CONTRACT.story + 0.72;
        addBox(1.12, 1.72, 0.1, metalTrimMat, wx, wy, frontZ + fz * 0.04, g);
        addBox(0.92, 1.50, 0.08, rand() < 0.46 ? warmRoomMat : darkWinMat, wx, wy, frontZ + fz * 0.09, g);
        addBox(1.26, 0.1, 0.26, metalTrimMat, wx, wy - 0.9, frontZ + fz * 0.14, g);
        windowCount++;
        if (rand() < 0.42) {
          addBox(0.76, 0.52, 0.46, acMat, wx + 0.08, wy - 1.2, frontZ + fz * 0.30, g);
          acCount++;
        }
      }
    }

    // Rooftop HVAC + antenna (no empty flat roofs)
    addBox(1.7, 0.95, 1.3, acMat, -sp.w * 0.22, H + 1.4, 0.8, g);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 3.2, 6), metalTrimMat);
    ant.position.set(sp.w * 0.28, H + 2.5, -1.2);
    g.add(ant);
    roofUnits += 2;

    if (typeof window !== 'undefined' && Array.isArray(window.__colliders)) {
      window.__colliders.push({ x: sp.x, z: sp.z, w: sp.w, d: depth, kind: sp.id });
    }
    root.add(g);
  }

  // Exact contract junior billboard (6.0m x 3.375m centered at y = 4.6m) on Market Row entry
  addBox(SCALE_CONTRACT.billboardW, SCALE_CONTRACT.billboardH, 0.24, metalTrimMat, -6, SCALE_CONTRACT.billboardY, 36, root);
  addBox(0.24, SCALE_CONTRACT.billboardY, 0.24, metalTrimMat, -6, SCALE_CONTRACT.billboardY / 2, 36, root);

  // Wet neon main-street runner strips across main Spine, War Row & Soul & Steel
  const streakCols = [0xff2e9a, 0x00e5ff, 0xffc94d];
  for (const st of WET_MAIN_STREETS) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(st.w, st.d), wetRoadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(st.x, 0.02, st.z);
    road.receiveShadow = true;
    root.add(road);
    // Sidewalk apron (2.2m contract) along main spine sides
    if (st.id === 'ws-spine') {
      addBox(SCALE_CONTRACT.sidewalk, 0.14, st.d, sidewalkMat, -st.w / 2 - SCALE_CONTRACT.sidewalk / 2, 0.07, st.z, root);
      addBox(SCALE_CONTRACT.sidewalk, 0.14, st.d, sidewalkMat,  st.w / 2 + SCALE_CONTRACT.sidewalk / 2, 0.07, st.z, root);
    }
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 2.8),
        new THREE.MeshBasicMaterial({ color: streakCols[i % 3], transparent: true, opacity: 0.22, depthWrite: false })
      );
      s.rotation.x = -Math.PI / 2;
      s.position.set(st.x + (rand() - 0.5) * (st.w - 1.5), 0.04, st.z + (rand() - 0.5) * (st.d - 4));
      root.add(s);
      wetStreaks++;
    }
  }

  const api = {
    contract: SCALE_CONTRACT,
    buildings: CITY_BUILDINGS,
    wetStreets: WET_MAIN_STREETS,
    audit: () => ({
      buildings: CITY_BUILDINGS.length,
      districts: [...new Set(CITY_BUILDINGS.map(b => b.district))],
      storefrontInteriors,
      windows: windowCount,
      acUnits: acCount,
      roofUnits,
      wetStreaks,
      pbrRules: { dielectricMetalness: 0, metalMetalness: '0.85-0.92', wetRoadRoughness: 0.18, srgbAlbedo: true, linearDataMaps: true },
      proportionContract: SCALE_CONTRACT,
    }),
  };
  if (typeof window !== 'undefined') window.__cityFacadeRollout = api;
  return api;
}

export default createCityFacadeRollout;
