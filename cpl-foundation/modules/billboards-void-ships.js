// billboards-void-ships.js — Lane D: CPL billboards (real product pictures) +
// exact CPL procedural void buildings + old CPL flying ships. Standalone module,
// NOT wired into cpl-foundation/index.html (parent lane wires it; do not also keep
// the inline billboard/ship/void-box copies already in that file — they would
// double-build, and the inline ship tick there is NOT the CPL route, see below).
//
// EXACT CODE extracted verbatim from the CPL clone at ~/workspace/cpl/repo:
//   index.html (sha256 a703f329c86450ae656fe28838bab9b8480b44035cf017b45c1a3e234b634e70, 16260 lines)
//   src/genesis/void-population.js (sha256 23144d12621e02afc77994ea9e9862d253f285c09cfcacc89f7322825d365153, 4156 lines)
// Provenance (source line ranges, in order of appearance in this file):
//   void-population 22-61    WORLD_COORDINATES — all 30 void worlds, exact x/y/z
//                            (foundation index.html only carries 24; the 6 Expansion
//                            Pack 1 worlds Chrono Bastion..Deepforge Depths are here)
//   void-population 63-105   WORLD_CONFIG (names/types/PLT) + NAMES/TYPES
//   void-population 107-119  TYPE_COLORS
//   void-population 193-197  seededRandom
//   void-population 397-608  createCitySkeleton — THE exact CPL procedural void
//                            buildings: 400x400 ground, 300 grid, roads every 16,
//                            4 districts (work 25 / home 30 / social 20 / learn 18
//                            buildings, window strips, caps, antenna spires, district
//                            labels), outer rings r120/160/200, POI chevron, atmosphere
//                            dome, 200 ambient particles. This is CPL populate()'s
//                            else-branch builder (void-population 3347); the special
//                            builders it routes to instead — createCPLCloneCity (New
//                            City), createGrandTower, createCastle, createColosseum,
//                            VoidCityGenerator — are NOT in this lane, so those 4
//                            worlds get the exact skeleton here until their own lane.
//   index 6882-6904          billboardSpots — 21 exact CPL board spots/rotations
//   index 6935-7018          makeBillboardSoulMaterial — samsy soul shader, verbatim
//   index 7020-7126          makeBillboard — back/neon frame/brackets/posts/halo/
//                            sweep/rim/particles, verbatim except adaptations below
//   index 7132-7153          updateBillboards — sweep/halo/glitch breathing
//   index 7749-7773          Flying ships build — 12 ships, body/wings/engine,
//                            spawn box x[-120,120] y[36,91] z[-230,-80],
//                            speed 7-16, lane i%3, phase 0-100
//   index 15767-15779        Flying ships tick — THE exact old route:
//                            dx=cos(lane)*speed*dt, dz=sin(lane+0.4)*speed*dt,
//                            bob sin(phase*1.5)*0.015, heading atan2(cos(lane),
//                            sin(lane+0.4)), wrap x>150||z>40 -> x=-150,
//                            z=-160-rand*80, y=36+rand*55. (The setInterval ship
//                            tick inline in cpl-foundation/index.html flies a
//                            different route; this module supersedes it.)
//
// ONLY adaptations (each also marked "Lane D" inline; no other extracted line altered):
//   - Wrapper supplies THREE / T (=THREE, void-population's name) / scene / roots.
//   - Billboards: poster = real Betty Plush product picture (PRODUCT_POSTERS) instead
//     of DAYZ_POSTERS + BILLBOARD_VIDEOS video (applyBillboardVideo, Genesis
//     VideoManager/declareCost, perf tier, loadingManager not carried); textures
//     cached/shared; cityGroup -> billboardRoot; spot.yBase added so void boards sit
//     on their world's y; fog:false on board materials so void boards are visible
//     through FogExp2(0.0015) (surgeon CPL-MODULE-MAP section 0 fog trap).
//   - One extra product board per void world (opts.voidBillboards, default on):
//     44x44 at y+34, 105u toward origin from the world centre, facing origin,
//     accent = exact TYPE_COLORS[type]. Built with the same exact makeBillboard.
//   - Void buildings: _std/_mkLight re-supplied (void-population 213-256 originals
//     delegate to window.__genesisStd / Genesis.LightingManager — not carried).
//     _std sets fog:false (opts.fog to override). _mkLight returns a plain Object3D
//     unless opts.voidLights=true (30 POI point lights would blow the light budget;
//     CPL capped them via LightingManager). window.VoidBuildingTextures checks are
//     kept verbatim: if that classic script is ever loaded, facades light up.
//   - Void cities build lazily by camera distance (opts.lazyVoid default on) using
//     CPL's own constants WAKE_RADIUS=800 / SLEEP_RADIUS=1200 (void-population
//     14-15): skeleton built first time camera is within 800, hidden beyond 1200.
//     Exact skeleton is ~500 meshes/city with window strips; building all 30 at
//     spawn is what CPL did and it chokes — pass opts.lazyVoid=false for that.
//     Per-city rng = seededRandom('void-population-genesis-' + i): CPL used one
//     shared seededRandom('void-population-genesis') stream also consumed by PLT/
//     denizens/barracks between cities, so exact placement is not reproducible
//     without the whole populate(); per-city seed keeps each city deterministic
//     regardless of wake order.
//   - Ships: cityGroup -> shipRoot; skySectorActive guard dropped.
//
// PRODUCT PICTURES: real files verified on disk in
// ~/workspace/campaign/pink-cloud-people-2026-12-29/harness/assets/people-products/
// (28 files) and served from the same soul-economy repo base the foundation already
// uses for Papa AGM + billboards; mendie-set.jpg verified live (HTTP 200) at that
// base 2026-12-30. NOTE the inline index.html billboard list names 3 files that do
// not exist (blackbunny-set.jpg, spike-pink-poison-set.jpg, jester-set.jpg) — the
// real files are collection-blackbunny.jpg / collection-spike.jpg /
// collection-jester.jpg, used here. Override with opts.productBase / opts.products.
//
// INTEGRATION (parent lane):
//   import { createBillboardsVoidShips } from './modules/billboards-void-ships.js';
//   const laneD = createBillboardsVoidShips(THREE, scene, { renderer });
//   // in tick(), with dt seconds and time = clock.elapsedTime:
//   laneD.update(time, dt, camera.position);   // camera pos drives void wake/sleep
//   // laneD.stats() -> boards/loaded/failed/ships/voidBuilt; laneD.voidWorlds[i]
//   // {name,type,pos,built,city}; laneD.ships; laneD.billboardFx (fx.product/imgUrl)

export function createBillboardsVoidShips(THREE, scene, opts = {}) {
    const T = THREE; // void-population.js calls it T everywhere
    const productBase = opts.productBase ||
        'https://raw.githubusercontent.com/uncommonpope-png/soul-economy/main/assets/people-products/';
    // Real product pictures (filenames verified on disk, see header). Sets first,
    // then collections, then single pieces — cycled across the 21 CPL city spots
    // and the 30 void boards.
    const PRODUCT_POSTERS = opts.products || [
        { name: 'Mendie Full Soul Collection Set', file: 'mendie-set.jpg' },
        { name: 'Honey Blossom Full Soul Collection Set', file: 'honey-blossom-set.jpg' },
        { name: 'Drippy Full Soul Collection Set', file: 'drippy-set.jpg' },
        { name: 'Listen Full Soul Collection Set', file: 'listen-set.jpg' },
        { name: 'Tag Full Soul Collection Set', file: 'tag-set.jpg' },
        { name: 'Blackbunny Collection', file: 'collection-blackbunny.jpg' },
        { name: 'Spike Collection', file: 'collection-spike.jpg' },
        { name: 'Jester Collection', file: 'collection-jester.jpg' },
        { name: 'Mendie Plushie', file: 'mendie-plushie.jpg' },
        { name: 'Honey Blossom Purse', file: 'honey-blossom-purse.jpg' },
        { name: 'Drippy Book Bag', file: 'drippy-book-bag.jpg' },
        { name: 'Listen Keychain', file: 'listen-keychain.jpg' },
        { name: 'Tag Purse', file: 'tag-purse.jpg' },
        { name: 'Mendie Purse', file: 'mendie-purse.jpg' },
        { name: 'Honey Blossom Plushie', file: 'honey-blossom-plushie.jpg' },
        { name: 'Drippy Plushie', file: 'drippy-plushie.jpg' },
        { name: 'Listen Plushie', file: 'listen-plushie.jpg' },
        { name: 'Tag Plushie', file: 'tag-plushie.jpg' },
        { name: 'Mendie Keychain', file: 'mendie-keychain.jpg' },
        { name: 'Honey Blossom Book Bag', file: 'honey-blossom-book-bag.jpg' },
        { name: 'Drippy Keychain', file: 'drippy-keychain.jpg' },
    ];

    const group = new THREE.Group(); group.name = 'Lane D billboards+void+ships';
    (opts.parent || scene).add(group);
    const billboardRoot = new THREE.Group(); billboardRoot.name = 'CPL Billboards (product pictures)';
    const voidRoot = new THREE.Group(); voidRoot.name = 'CPL Void Cities (exact procedural buildings)';
    const shipRoot = new THREE.Group(); shipRoot.name = 'CPL Flying Ships (old routes)';
    group.add(billboardRoot, voidRoot, shipRoot);

    // Shared/cached product textures (51 boards, 21 pictures).
    const _texCache = new Map();
    function loadProductTexture(url, onLoad, onError) {
        let entry = _texCache.get(url);
        if (!entry) {
            entry = { tex: null, failed: false, waiters: [] };
            _texCache.set(url, entry);
            const loader = new THREE.TextureLoader();
            if (loader.setCrossOrigin) loader.setCrossOrigin('anonymous');
            loader.load(url, (tex) => {
                if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
                tex.anisotropy = opts.renderer
                    ? Math.min(8, opts.renderer.capabilities.getMaxAnisotropy()) : 8;
                entry.tex = tex;
                entry.waiters.splice(0).forEach(w => w.onLoad(tex));
            }, undefined, (err) => {
                entry.failed = true;
                entry.waiters.splice(0).forEach(w => w.onError(err));
            });
        }
        if (entry.tex) onLoad(entry.tex);
        else if (entry.failed) onError(new Error('cached failure: ' + url));
        else entry.waiters.push({ onLoad, onError });
    }

    // Lane D re-supply of void-population _std/_mkLight (see header).
    function _std(config) {
        config = Object.assign({}, config);
        if (config.fog === undefined) config.fog = (opts.fog !== undefined ? opts.fog : false);
        return new T.MeshStandardMaterial(config);
    }
    function _mkLight(color, intensity, distance) {
        if (!opts.voidLights) return new T.Object3D(); // light budget, see header
        return new T.PointLight(color, intensity, distance);
    }

    // ---- exact void-population.js:22-61 — WORLD_COORDINATES ----
const WORLD_COORDINATES = [
  // Lost Mechanics Ring (360-600u)
  { x: -490, y: 0, z: 59, zone: 'lost-mechanics' },    // Lost Mech I - Physics Gate
  { x: -360, y: 0, z: -21, zone: 'lost-mechanics' },  // Lost Mech II - Arena Core  
  { x: -218, y: 0, z: -288, zone: 'lost-mechanics' }, // Lost Mech III - Soul Home
  // Lost Worlds Ring (600-3000u)
  { x: 2090, y: 39.6, z: 221 },    // Neon Citadel — combat
  { x: 2301, y: 19.1, z: 632 },    // Shadow Forge — crafting
  { x: 400, y: 0, z: 400 },        // Crystal Nexus — trading/refactored
  { x: -23, y: -27.3, z: 1409 },   // Void Empire — exploration
  { x: -976, y: -22.6, z: 510 },   // Ember Sanctum — breeding
  { x: -589, y: 0, z: -118 },      // Frost Wilds — governance/PLT Engine
  { x: -2211, y: -14.1, z: -567 }, // Storm Hub — economy
  { x: -1048, y: -8.8, z: -2792 }, // Soul Arena — building
  { x: 1553, y: 17.3, z: -2135 },  // Cosmic Garden — conversation
  { x: 1152, y: 32.5, z: -561 },   // Phantom Spire — districts
  // New City — CPL clone at (313, 0, 179) in Lost Mechanics Ring
  { x: 313, y: 0, z: 179, zone: 'lost-mechanics', cplclone: true },   // New City — LM bible randomized
  // Grand Tower — the central tower at (-104, 0, 401)
  { x: -104, y: 0, z: 401, zone: 'lost-mechanics' },
  // Stormhold Castle — Outer Void at 3800u
  { x: 3800, y: 0, z: 0, zone: 'outer-void' },
  // Cosmic Colosseum — Outer Void at 4000u
  { x: 0, y: 0, z: -4000, zone: 'outer-void' },
  // Expansion cities — new districts beyond the original ring
  { x: 2200, y: 12.5, z: 1800, zone: 'lost-worlds' },   // Abyssal Market — trade
  { x: -1800, y: -6.2, z: 2100, zone: 'lost-worlds' },  // Sunken Archive — knowledge
  { x: 2600, y: 8.0, z: -1200, zone: 'lost-worlds' },  // Radiant Foundry — industry
  { x: -1500, y: 4.5, z: -2300, zone: 'lost-worlds' }, // Hollow Court — governance
  { x: 3100, y: 0, z: 900, zone: 'outer-void' },       // Obsidian Spire — military
  { x: -2600, y: 0, z: -900, zone: 'outer-void' },      // Verdant Coil — bio-lab
  { x: 0, y: 0, z: 4200, zone: 'outer-void' },         // Solar Spire — energy
  // === NEW CITIES (Expansion Pack 1) ===
  { x: 3500, y: 0, z: -2500, zone: 'outer-void' },      // Chrono Bastion — time manipulation
  { x: -3200, y: 0, z: 1800, zone: 'outer-void' },      // Quantum Foundry — reality bending
  { x: 1800, y: 0, z: 3200, zone: 'lost-worlds' },      // Stellar Archive — cosmic knowledge
  { x: -2800, y: 0, z: -2800, zone: 'outer-void' },     // Voidheart Citadel — soul mastery
  { x: 4200, y: 0, z: 1200, zone: 'outer-void' },       // Aurora Spire — light magic
  { x: -1200, y: 0, z: 3500, zone: 'lost-worlds' },     // Deepforge Depths — underground industry
];
    // ---- exact void-population.js:63-105 — WORLD_CONFIG + NAMES/TYPES ----
const WORLD_CONFIG = [
  // Lost Mechanics Ring (360-600u)
  { name: 'Lost Mech I - Physics Gate', type: 'physics', plt: { profit: 15, love: 10, tax: -2 } },
  { name: 'Lost Mech II - Arena Core', type: 'arena', plt: { profit: 13, love: 8, tax: -3 } },
  { name: 'Lost Mech III - Soul Home', type: 'soulhome', plt: { profit: 9, love: 14, tax: -3 } },
  // Lost Worlds Ring (600-3000u)
  { name: 'Neon Citadel', type: 'combat' },
  { name: 'Shadow Forge', type: 'crafting' },
  { name: 'Crystal Nexus', type: 'trading' },
  { name: 'Void Empire', type: 'exploration' },
  { name: 'Ember Sanctum', type: 'breeding' },
  { name: 'Frost Wilds', type: 'governance' },
  { name: 'Storm Hub', type: 'economy' },
  { name: 'Soul Arena', type: 'building' },
  { name: 'Cosmic Garden', type: 'conversation' },
  { name: 'Phantom Spire', type: 'districts' },
  // New City — CPL clone with LM bible randomization
  { name: 'New City', type: 'cplclone', plt: { profit: 25, love: 25, tax: 0 } },
  // Grand Tower — the central tower
  { name: 'Grand Tower', type: 'grandtower', plt: { profit: 50, love: 50, tax: 50 } },
  // Stormhold Castle — Outer Void fortress
  { name: 'Stormhold Castle', type: 'castle', plt: { profit: 30, love: 10, tax: 40 } },
  // Cosmic Colosseum — Outer Void arena
  { name: 'Cosmic Colosseum', type: 'colosseum', plt: { profit: 40, love: 20, tax: 30 } },
  // Expansion cities
  { name: 'Abyssal Market', type: 'trading', plt: { profit: 35, love: 8, tax: 12 } },
  { name: 'Sunken Archive', type: 'exploration', plt: { profit: 10, love: 20, tax: 5 } },
  { name: 'Radiant Foundry', type: 'crafting', plt: { profit: 28, love: 5, tax: 18 } },
  { name: 'Hollow Court', type: 'governance', plt: { profit: 15, love: 25, tax: 20 } },
  { name: 'Obsidian Spire', type: 'combat', plt: { profit: 22, love: 4, tax: 25 } },
  { name: 'Verdant Coil', type: 'breeding', plt: { profit: 18, love: 22, tax: 8 } },
  { name: 'Solar Spire', type: 'economy', plt: { profit: 40, love: 12, tax: 10 } },
  // === NEW CITIES (Expansion Pack 1) ===
  { name: 'Chrono Bastion', type: 'time', plt: { profit: 32, love: 6, tax: 28 } },
  { name: 'Quantum Foundry', type: 'reality', plt: { profit: 45, love: 3, tax: 35 } },
  { name: 'Stellar Archive', type: 'knowledge', plt: { profit: 12, love: 30, tax: 7 } },
  { name: 'Voidheart Citadel', type: 'soul', plt: { profit: 25, love: 18, tax: 22 } },
  { name: 'Aurora Spire', type: 'light', plt: { profit: 38, love: 9, tax: 19 } },
  { name: 'Deepforge Depths', type: 'industry', plt: { profit: 34, love: 7, tax: 26 } },
];
const NAMES = WORLD_CONFIG.map(w => w.name);
const TYPES = WORLD_CONFIG.map(w => w.type);
    // ---- exact void-population.js:107-119 — TYPE_COLORS ----
const TYPE_COLORS = {
  // Lost Mechanics Archetypes
  physics: 0xaa66ff, gacha: 0xff66cc, evolve: 0x66ff88,
  typeadv: 0xff8844, arena: 0xff3355, idle: 0x00ffaa,
  prestige: 0xffdd00, pantheon: 0x4488ff, soulhome: 0xffaa00,
  persona: 0x00ffcc, economy: 0x00ffaa, achievement: 0xff7722,
  // Original types
  combat: 0xff3355, crafting: 0x66ff88, trading: 0xffdd00, exploration: 0xaa66ff,
  breeding: 0xff66cc, governance: 0xff8844, building: 0x4488ff,
   conversation: 0xffaa00, districts: 0x00ffcc, cplclone: 0x66ffff, grandtower: 0xffcc44,   castle: 0xcc8844, colosseum: 0xff8844,
  // Expansion Pack 1 types
  time: 0xaa66ff, reality: 0xff66cc, knowledge: 0x4488ff, soul: 0xffaa00, light: 0xffdd00, industry: 0x66ff88
};
    // ---- exact void-population.js:193-197 — seededRandom ----
function seededRandom(seed) {
  let s = 0;
  for (let i = 0; i < seed.length; i++) s = ((s << 5) - s + seed.charCodeAt(i)) | 0;
  return () => { s = (s * 16807 + 0) % 2147483647; return (s & 0x7fffffff) / 2147483647; };
}
    // ---- exact void-population.js:397-608 — createCitySkeleton ----
  function createCitySkeleton(pos, type, rng) {
    // Detailed city silhouette — buildings, roads, grid — always visible
    const group = new T.Group();
    group.position.copy(pos);

    const color = TYPE_COLORS[type] || 0x66ffff;

    // Ground
    const ground = new T.Mesh(
      new T.PlaneGeometry(400, 400),
      _std({ color: 0x080818, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.5;
    ground.receiveShadow = true;
    group.add(ground);

    // Grid
    const grid = new T.GridHelper(300, 30, color, 0x110022);
    grid.position.y = 0.6;
    grid.material.opacity = 0.12;
    grid.material.transparent = true;
    grid.material.fog = false; // Lane D: void distance vs FogExp2 (surgeon map section 0)
    group.add(grid);

    // Roads — wider, more detailed
    const roadMat = _std({ color: 0x111122, roughness: 0.8 });
    for (let i = -100; i <= 100; i += 16) {
      const r1 = new T.Mesh(new T.BoxGeometry(200, 0.06, 3), roadMat);
      r1.position.set(0, 0.6, i);
      r1.receiveShadow = true;
      group.add(r1);
      const r2 = new T.Mesh(new T.BoxGeometry(3, 0.06, 200), roadMat);
      r2.position.set(i, 0.6, 0);
      r2.receiveShadow = true;
      group.add(r2);
    }

    // Buildings — 4 districts with varying styles
    const districts = [
      { name: 'work', zone: { x: [-90, -10], z: [-90, -10] }, count: 25, minH: 8, maxH: 35, color: 0x00ffff, eColor: 0x0088aa },
      { name: 'home', zone: { x: [10, 90], z: [-90, -10] }, count: 30, minH: 4, maxH: 18, color: 0xff66aa, eColor: 0xaa3366 },
      { name: 'social', zone: { x: [-90, -10], z: [10, 90] }, count: 20, minH: 3, maxH: 12, color: 0xffaa00, eColor: 0xaa7700 },
      { name: 'learn', zone: { x: [10, 90], z: [10, 90] }, count: 18, minH: 6, maxH: 25, color: 0x00ff88, eColor: 0x00aa55 }
    ];

    for (const d of districts) {
      for (let i = 0; i < d.count; i++) {
        const x = d.zone.x[0] + rng() * (d.zone.x[1] - d.zone.x[0]);
        const z = d.zone.z[0] + rng() * (d.zone.z[1] - d.zone.z[0]);
        const h = d.minH + rng() * (d.maxH - d.minH);
        const w = 2 + rng() * 5;
        const d2 = 2 + rng() * 5;
        const bColor = rng() > 0.6 ? d.color : 0x222244;
        const geo = new T.BoxGeometry(w, h, d2);
        const mat = (window.VoidBuildingTextures && window.VoidBuildingTextures.materialFor)
          ? window.VoidBuildingTextures.materialFor('district-' + d.name, bColor, {
              emissive: '#' + d.eColor.toString(16).padStart(6, '0'),
              emissiveIntensity: 0.2,
              roughness: 0.35,
              metalness: 0.35,
              windows: true,
              neonBand: '#' + d.color.toString(16).padStart(6, '0')
            })
          : _std({
              color: bColor, emissive: d.eColor, emissiveIntensity: 0.08,
              metalness: 0.7, roughness: 0.3
            });
        const mesh = new T.Mesh(geo, mat);
        mesh.position.set(x, h / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        // Windows on buildings
        if (h > 6) {
          for (let wy = 2; wy < h - 1; wy += 2.5) {
            const wGeo = new T.BoxGeometry(w * 0.7, 0.3, 0.05);
            const wMat = _std({ color: d.color, emissive: d.color, emissiveIntensity: 0.4 });
            const win = new T.Mesh(wGeo, wMat);
            win.position.set(x, wy, z + d2 / 2 + 0.03);
            group.add(win);
          }
        }

        // Cap on tall buildings
        if (h > 15 && rng() > 0.5) {
          const cGeo = new T.BoxGeometry(w + 0.3, 0.3, d2 + 0.3);
          const cMat = _std({ color: d.color, emissive: d.color, emissiveIntensity: 0.5 });
          const cap = new T.Mesh(cGeo, cMat);
          cap.position.set(x, h + 0.15, z);
          group.add(cap);
        }

        // Antenna spire on very tall buildings
        if (h > 25 && rng() > 0.4) {
          const spireH = 3 + rng() * 8;
          const spire = new T.Mesh(
            new T.CylinderGeometry(0.1, 0.3, spireH, 4),
            _std({ color: d.color, emissive: d.color, emissiveIntensity: 0.6 })
          );
          spire.position.set(x, h + spireH / 2, z);
          group.add(spire);
        }
      }

      // District label
      const cx = (d.zone.x[0] + d.zone.x[1]) / 2;
      const cz = (d.zone.z[0] + d.zone.z[1]) / 2;
      const lCanvas = document.createElement('canvas');
      lCanvas.width = 256; lCanvas.height = 64;
      const lctx = lCanvas.getContext('2d');
      lctx.fillStyle = 'rgba(0,0,0,0.7)';
      lctx.fillRect(0, 0, 256, 64);
      lctx.fillStyle = '#' + d.color.toString(16).padStart(6, '0');
      lctx.font = 'bold 28px sans-serif';
      lctx.textAlign = 'center';
      lctx.fillText(d.name.toUpperCase(), 128, 42);
      const lTex = new T.CanvasTexture(lCanvas);
      const lLabel = new T.Mesh(new T.PlaneGeometry(10, 2.5), new T.MeshBasicMaterial({ map: lTex, transparent: true, fog: false }));
      lLabel.position.set(cx, 30, cz);
      lLabel.rotation.x = -Math.PI / 4;
      group.add(lLabel);
    }

    // Outer ring buildings
    const ringMat = (window.VoidBuildingTextures && window.VoidBuildingTextures.materialFor)
      ? window.VoidBuildingTextures.materialFor('outer-ring', 0x222244, { emissive: '#221133', emissiveIntensity: 0.15, roughness: 0.6, metalness: 0.2, windows: true, neonBand: '#332244' })
      : _std({ color: 0x222244, emissive: 0x110022, emissiveIntensity: 0.1, metalness: 0.6, roughness: 0.4 });
    const ringCounts = [{ r: 120, count: 20, skip: 0.4 }, { r: 160, count: 28, skip: 0.5 }, { r: 200, count: 35, skip: 0.6 }];
    for (const rc of ringCounts) {
      for (let i = 0; i < rc.count; i++) {
        if (rng() < rc.skip) continue;
        const angle = (i / rc.count) * Math.PI * 2 + rng() * 0.3;
        const rr = rc.r + rng() * 15 - 7;
        const x = Math.cos(angle) * rr;
        const z = Math.sin(angle) * rr;
        const h = 4 + rng() * 18;
        const w = 2 + rng() * 5;
        const d2 = 2 + rng() * 5;
        const mesh = new T.Mesh(new T.BoxGeometry(w, h, d2), ringMat);
        mesh.position.set(x, h / 2, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }

    // POI marker — glowing chevron above the city
    const poiGroup = new T.Group();
    poiGroup.position.set(0, 60, 0);

    // Chevron
    const chevGeo = new T.BufferGeometry();
    const chevVerts = new Float32Array([
      -2, 0, 0,  0, 2, 0,  0, 0, 0,
      0, 0, 0,  0, 2, 0,  2, 0, 0
    ]);
    chevGeo.setAttribute('position', new T.BufferAttribute(chevVerts, 3));
    const chevMat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: T.DoubleSide });
    const chevron = new T.Mesh(chevGeo, chevMat);
    chevGeo.computeVertexNormals();
    poiGroup.add(chevron);

    // Glow ring
    const poiRingGeo = new T.TorusGeometry(3, 0.2, 8, 16);
    const poiRingMat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 });
    const poiRing = new T.Mesh(poiRingGeo, poiRingMat);
    poiRing.rotation.x = -Math.PI / 2;
    poiGroup.add(poiRing);

    // Point light
    const poiLight = _mkLight(color, 1.0, 30);
    poiGroup.add(poiLight);

    group.add(poiGroup);

    // Per-world atmosphere dome
    const domeGeo = new T.SphereGeometry(250, 16, 12);
    const domeMat = new T.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.03,
      side: T.BackSide,
      depthWrite: false
    });
    const dome = new T.Mesh(domeGeo, domeMat);
    dome.position.y = 50;
    group.add(dome);

    // Ambient particles
    const particleCount = 200;
    const particleGeo = new T.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePos[i] = (rng() - 0.5) * 300;
      particlePos[i + 1] = rng() * 80;
      particlePos[i + 2] = (rng() - 0.5) * 300;
    }
    particleGeo.setAttribute('position', new T.BufferAttribute(particlePos, 3));
    const particleMat = new T.PointsMaterial({
      color: color,
      size: 0.5,
      transparent: true,
      opacity: 0.6,
      depthWrite: false
    });
    const particles = new T.Points(particleGeo, particleMat);
    particles.userData.isAmbientParticles = true;
    group.add(particles);

    return group;
  }
    // ---- exact CPL index.html:6882-6904 — billboardSpots ----
        const billboardSpots = [
            { x: -28, z: -43, rot: 0, accent: 0xff0033 },
            { x: 28, z: -43, rot: 0, accent: 0xff0033 },
            { x: -43, z: -10, rot: Math.PI / 2, accent: 0xff0033 },
            { x: 43, z: 10, rot: -Math.PI / 2, accent: 0xff0033 },
            { x: -28, z: 43, rot: Math.PI, accent: 0xff0033 },
            { x: 28, z: 43, rot: Math.PI, accent: 0xff0033 },
            { x: -72, z: -52, rot: Math.PI * 0.2, accent: 0xff0033 },
            { x: 72, z: -52, rot: -Math.PI * 0.2, accent: 0xff0033 },
            { x: -72, z: 52, rot: Math.PI * 0.8, accent: 0xff0033 },
            { x: 72, z: 52, rot: -Math.PI * 0.8, accent: 0xff0033 },
            { x: 0, z: -58, rot: 0, accent: 0xff0033 },
            { x: -58, z: 0, rot: Math.PI / 2, accent: 0xff0033 },
            { x: 58, z: 0, rot: -Math.PI / 2, accent: 0xff0033 },
            { x: 0, z: 33, rot: Math.PI, accent: 0xff0033 },
            { x: -50, z: -30, rot: Math.PI * 0.5, accent: 0xff0033 },
            { x: 50, z: 30, rot: -Math.PI * 0.5, accent: 0xff0033 },
            { x: 33, z: 0, rot: -Math.PI / 2, accent: 0xff0033 },
            { x: -33, z: 0, rot: Math.PI / 2, accent: 0xff0033 },
            { x: 0, z: 60, rot: 0, accent: 0xff0033 },
            { x: 60, z: -33, rot: -Math.PI * 0.3, accent: 0xff0033 },
            { x: -60, z: 33, rot: Math.PI * 0.3, accent: 0xff0033 }
        ];
        const _billboardFx = [];
    // ---- exact CPL index.html:6935-7018 — makeBillboardSoulMaterial ----
        function makeBillboardSoulMaterial(accent) {
            const mat = new THREE.ShaderMaterial({
                transparent: true,
                side: THREE.DoubleSide,
                depthWrite: false,
                uniforms: {
                    uTex: { value: null },
                    uHasTex: { value: 0 },
                    uTime: { value: 0 },
                    uAccent: { value: new THREE.Color(accent) },
                    uGlitch: { value: 0.0 }
                },
                vertexShader: `
                    varying vec2 vUv;
                    void main() {
                        vUv = uv;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    precision highp float;
                    varying vec2 vUv;
                    uniform sampler2D uTex;
                    uniform bool uHasTex;
                    uniform float uTime;
                    uniform vec3 uAccent;
                    uniform float uGlitch;
                    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
                    float noise(vec2 p){
                        vec2 i=floor(p), f=fract(p);
                        float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+vec2(1.,1.));
                        vec2 u=f*f*(3.-2.*f);
                        return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
                    }
                    void main(){
                        vec2 uv = vUv;
                        vec3 col;
                        float a = 0.95;
                        if (!uHasTex) {
                            col = uAccent * (0.5 + 0.5 * sin(uTime * 2.0 + uv.y * 6.0));
                            a = 0.85;
                        } else {
                            // samsy noise-swirl UV distortion (extracted from bundle: ±π/4 rotation per channel)
                            float n1 = noise(uv * 5.0 + uTime * 0.2);
                            float n2 = noise(uv * 5.0 + uTime * 0.2 + 50.0);
                            vec2 noiseDisp = vec2(n1 - 0.5, n2 - 0.5) * 0.06;
                            float swirl = sin(uTime * 0.3) * 0.785;
                            float sc = cos(swirl), ss = sin(swirl);
                            vec2 dispR = vec2(noiseDisp.x*sc - noiseDisp.y*ss, noiseDisp.x*ss + noiseDisp.y*sc);
                            vec2 dispB = vec2(noiseDisp.x*sc + noiseDisp.y*ss, -noiseDisp.x*ss + noiseDisp.y*sc);
                            // samsy glitch: horizontal band slice with RGB split
                            float g = uGlitch * (0.5 + 0.5*sin(uTime*9.0 + uv.y*40.0));
                            float band = floor(uv.y*36.0) + floor(uTime*12.0)*41.0;
                            float slice = step(0.985, fract(sin(band)*43758.5453));
                            float shift = (slice*0.04 + g*0.02);
                            vec2 uvR = uv + dispR + vec2( shift, 0.0);
                            vec2 uvG = uv + noiseDisp * 0.5;
                            vec2 uvB = uv + dispB - vec2( shift, 0.0);
                            float r = texture2D(uTex, uvR).r;
                            float gr= texture2D(uTex, uvG).g;
                            float b = texture2D(uTex, uvB).b;
                            col = vec3(r, gr, b);
                            // noise grain
                            float n = noise(uv*18.0 + uTime*0.6);
                            col += (n-0.5) * 0.06;
                            // samsy scanline (1200Hz)
                            float scan = 0.82 + 0.18*sin(uv.y*1200.0 - uTime*8.0);
                            col *= scan;
                            // samsy brand red #f03 bleed into shadows
                            float lum = dot(col, vec3(0.299,0.587,0.114));
                            col = mix(col, col + uAccent*0.4, (1.0-lum)*0.35);
                            col = mix(col, uAccent*0.15, pow(1.0-lum, 2.0)*0.25);
                        }
                        // samsy strong vignette
                        vec2 c = abs(uv-0.5);
                        float vig = smoothstep(0.60, 0.35, max(c.x,c.y));
                        col *= mix(0.45, 1.0, vig);
                        a = mix(0.78, 1.0, vig);
                        gl_FragColor = vec4(col, a);
                    }
                `
            });
            return mat;
        }
    // ---- exact CPL index.html:7020-7126 — makeBillboard (adaptations marked) ----
        function makeBillboard(spot, idx) {
            const w = spot.w || 6.0; // SCALE CONTRACT billboard 6x3.375 centre 4.6 (was 5.8x5.8 square @5.4)
            const h = spot.h || 3.375;
            const y = spot.y || 4.6;
            const group = new THREE.Group();
            group.position.set(spot.x, spot.yBase || 0, spot.z); // Lane D: void boards sit on their world's y (city spots yBase unset = exact CPL 0)
            group.rotation.y = spot.rot || 0; group.name='billboard';
            const accent = spot.accent || 0xff0033;
            billboardRoot.add(group); // Lane D: module root instead of CPL cityGroup
            // Lane D: Genesis.declareCost dropped (no Genesis registry in foundation).

            const neonMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.9, fog: false }); // Lane D fog:false so void boards read at void distance
            const darkMat = new THREE.MeshStandardMaterial({ color: 0x03040a, emissive: 0x010205, roughness: 0.75, metalness: 0.3, fog: false }); // Lane D fog:false
            const imageMat = new THREE.MeshStandardMaterial({ color: 0x101018, emissive: 0x040408, roughness: 0.4, metalness: 0.05, side: THREE.DoubleSide });

            const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.18), darkMat);
            back.position.set(0, y, -0.08);
            group.add(back);
            const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.18,y,10),darkMat); pole.position.set(0,y/2,-0.18); group.add(pole);

            // Shang Tsung soul-steal: the visible plane wears samsy.ninja's shader form.
            const soulMat = makeBillboardSoulMaterial(accent);
            const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), soulMat);
            plane.position.set(0, y, 0.04);
            group.add(plane);

            // corner tech brackets (guf)
            const bracketGeo = new THREE.BoxGeometry(0.5, 0.5, 0.26);
            const corners = [[-w / 2, h / 2], [w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]];
            for (const [cx, cy] of corners) {
                const b = new THREE.Mesh(bracketGeo, neonMat);
                b.position.set(cx, y + cy, 0.12); group.add(b);
            }

            const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.12, 0.22), neonMat);
            const bot = top.clone();
            top.position.set(0, y + h / 2 + 0.16, 0.1);
            bot.position.set(0, y - h / 2 - 0.16, 0.1);
            const left = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.55, 0.22), neonMat);
            const right = left.clone();
            left.position.set(-w / 2 - 0.16, y, 0.1);
            right.position.set(w / 2 + 0.16, y, 0.1);
            group.add(top, bot, left, right);

            const postGeo = new THREE.CylinderGeometry(0.07, 0.09, y - h / 2 + 0.1, 8);
            const postL = new THREE.Mesh(postGeo, darkMat);
            const postR = postL.clone();
            const postY = (y - h / 2 + 0.1) / 2;
            postL.position.set(-w * 0.35, postY, -0.08);
            postR.position.set(w * 0.35, postY, -0.08);
            group.add(postL, postR);

            // soft halo behind the board (reads as glow / light)
            const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.7, h * 1.7),
                new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
            halo.position.set(0, y, -0.02); group.add(halo);

            // scanline sweep (guf)
            const sweep = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, 0.16),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
            sweep.position.set(0, y, 0.06); group.add(sweep);

            // ========== GENESIS TIER 1 / SHARD A: billboard emissive glow replaces per-board point lights ==========
            const rim = new THREE.Mesh(
                new THREE.PlaneGeometry(w * 1.08, h * 1.08),
                new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
            );
            rim.position.set(0, y, -0.01); group.add(rim);

            // floating ambient particles (guf)
            const pc = 26, ppos = new Float32Array(pc * 3);
            for (let i = 0; i < pc; i++) {
                const a = Math.random() * Math.PI * 2, r = w * 0.45 + Math.random() * w * 0.55;
                ppos[i * 3] = Math.cos(a) * r;
                ppos[i * 3 + 1] = y + (Math.random() - 0.5) * h;
                ppos[i * 3 + 2] = (Math.random() - 0.5) * 0.7;
            }
            const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
            const pmat = new THREE.PointsMaterial({ color: accent, size: 0.12, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
            const pts = new THREE.Points(pg, pmat); group.add(pts);

            const fx = { group, sweep, halo, neon: neonMat, rim, pts, mat: soulMat, soul: soulMat, base: y, h, w, phase: Math.random() * Math.PI * 2 };
            _billboardFx.push(fx);

            // Lane D: poster = REAL Betty Plush product picture (PRODUCT_POSTERS below),
            // replacing CPL's DAYZ_POSTERS still + BILLBOARD_VIDEOS video swap + perf-tier
            // gate (applyBillboardVideo / Genesis.VideoManager not carried). Texture is
            // cached/shared across boards; failure leaves the exact neon frame + soul
            // shader accent pulse visible and is counted in stats().
            const product = PRODUCT_POSTERS[idx % PRODUCT_POSTERS.length];
            const imgUrl = productBase + product.file;
            group.userData.billboard = imgUrl;
            group.userData.product = product.name;
            fx.product = product.name; fx.imgUrl = imgUrl; fx.loaded = false; fx.failed = false;
            loadProductTexture(imgUrl, (tex) => {
                fx.posterTex = tex; fx.loaded = true;
                if (soulMat.uniforms) { soulMat.uniforms.uTex.value = tex; soulMat.uniforms.uHasTex.value = 1; soulMat.needsUpdate = true; }
            }, (err) => { fx.failed = true; console.warn('[Billboard] product image failed:', imgUrl, err); });
            return group;
        }
    // ---- exact CPL index.html:7132-7153 — updateBillboards ----
        function updateBillboards(time) {
            for (const fx of _billboardFx) {
                // Lane D: Genesis.isSimulationActive sleep guard dropped; caller decides when update() runs.
                const p = 0.7 + Math.sin(time * 1.5 + fx.phase) * 0.3;
                fx.neon.emissiveIntensity = 0.9 * p;
                const sy = fx.base + (fx.h / 2 - 0.1) * Math.sin(time * 0.6 + fx.phase);
                fx.sweep.position.y = sy;
                fx.sweep.material.opacity = 0.3 + 0.25 * Math.sin(time * 0.6 + fx.phase);
                fx.halo.material.opacity = 0.10 + 0.05 * Math.sin(time * 1.2 + fx.phase);
                fx.mat.emissiveIntensity = 0.58 + 0.24 * p;
                if (fx.rim && fx.rim.material) fx.rim.material.opacity = 0.05 + 0.05 * p;
                fx.pts.rotation.y = time * 0.2;
                // Shang Tsung soul: drive the samsy shader (RGB glitch breathes with the sweep).
                if (fx.soul && fx.soul.uniforms) {
                    fx.soul.uniforms.uTime.value = time;
                    fx.soul.uniforms.uGlitch.value = 0.25 + 0.35 * Math.max(0, Math.sin(time * 1.2 + fx.phase));
                }
            }
            return _billboardFx.length > 0;
        }
    // ---- exact CPL index.html:7749-7773 — Flying ships build ----
        // Flying ships
        const ships = [];
        if (opts.ships !== false) { // Lane D: opt-out gate around exact build
        const shipMat = new THREE.MeshStandardMaterial({ color: 0x050612, emissive: 0x030818, emissiveIntensity: 0.2 });
        const shipGlowMat = new THREE.MeshStandardMaterial({ color: 0x20ccff, emissive: 0x20ccff, emissiveIntensity: 0.6 });
        for (let i = 0; i < 12; i++) {
            const shipGroup = new THREE.Group();
            const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.55), shipMat);
            shipGroup.add(body);
            const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.18), shipMat);
            wingL.position.set(-0.55, -0.04, 0.34);
            wingL.rotation.z = -0.25;
            shipGroup.add(wingL);
            const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.18), shipMat);
            wingR.position.set(0.55, -0.04, 0.34);
            wingR.rotation.z = 0.25;
            shipGroup.add(wingR);
            const engine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.08), shipGlowMat);
            engine.position.set(0, 0, 0.35);
            shipGroup.add(engine);
            
            shipGroup.position.set(-120 + Math.random() * 240, 36 + Math.random() * 55, -80 - Math.random() * 150);
            shipGroup.rotation.y = Math.random() * Math.PI * 2;
            shipRoot.add(shipGroup); // Lane D: module root instead of CPL cityGroup
            ships.push({ group: shipGroup, speed: 7 + Math.random() * 9, lane: i % 3, phase: Math.random() * 100 });
        }
        } // Lane D opt-out gate
    function updateShips(dt) {
    // ---- exact CPL index.html:15767-15779 — Flying ships tick ----
            // --- flying ships ---
            for (const ship of ships) { // Lane D: skySectorActive guard dropped; exact CPL lane route kept
                ship.phase += dt;
                ship.group.position.x += Math.cos(ship.lane) * ship.speed * dt;
                ship.group.position.z += Math.sin(ship.lane + 0.4) * ship.speed * dt;
                ship.group.position.y += Math.sin(ship.phase * 1.5) * 0.015;
                ship.group.rotation.y = Math.atan2(Math.cos(ship.lane), Math.sin(ship.lane + 0.4));
                if (ship.group.position.x > 150 || ship.group.position.z > 40) {
                    ship.group.position.x = -150;
                    ship.group.position.z = -160 - Math.random() * 80;
                    ship.group.position.y = 36 + Math.random() * 55;
                }
            }
    }

    // ===== build =====
    if (opts.billboards !== false) {
        // CPL built these via setTimeout(buildBillboards, 450); immediate here so
        // the caller controls timing (boards are cheap, textures stream in).
        billboardSpots.forEach((spot, i) => makeBillboard(spot, i));
    }

    const WAKE_RADIUS = opts.wakeRadius || 800;   // exact CPL void-population:14
    const SLEEP_RADIUS = opts.sleepRadius || 1200; // exact CPL void-population:15
    const voidWorlds = WORLD_COORDINATES.map((c, i) => ({
        index: i, name: NAMES[i], type: TYPES[i],
        pos: new T.Vector3(c.x, c.y, c.z), city: null, built: false,
    }));
    function buildVoidCity(w) {
        if (w.built) return w.city;
        const rng = seededRandom('void-population-genesis-' + w.index);
        w.city = createCitySkeleton(w.pos, w.type, rng);
        w.city.name = w.name + ' (exact CPL skeleton)';
        voidRoot.add(w.city);
        w.built = true;
        return w.city;
    }
    if (opts.voidBuildings !== false && opts.lazyVoid === false) voidWorlds.forEach(buildVoidCity);

    if (opts.billboards !== false && opts.voidBillboards !== false) {
        voidWorlds.forEach((w, i) => {
            const r = Math.hypot(w.pos.x, w.pos.z) || 1;
            const bx = w.pos.x - (w.pos.x / r) * 105, bz = w.pos.z - (w.pos.z / r) * 105;
            makeBillboard({
                x: bx, z: bz, yBase: w.pos.y, y: 34, w: 44, h: 44,
                rot: Math.atan2(-bx, -bz), accent: TYPE_COLORS[w.type] || 0xff77cc,
            }, billboardSpots.length + i);
        });
    }

    function update(time, dt, cameraPos) {
        if (opts.billboards !== false) updateBillboards(time);
        if (opts.ships !== false && dt) updateShips(dt);
        if (opts.voidBuildings !== false && cameraPos) {
            for (const w of voidWorlds) {
                const d = cameraPos.distanceTo
                    ? cameraPos.distanceTo(w.pos)
                    : Math.hypot(cameraPos.x - w.pos.x, cameraPos.y - w.pos.y, cameraPos.z - w.pos.z);
                if (!w.built && d < WAKE_RADIUS) buildVoidCity(w);
                if (w.city) w.city.visible = d < SLEEP_RADIUS;
            }
        }
    }

    function stats() {
        let meshes = 0;
        group.traverse(o => { if (o.isMesh) meshes++; });
        return {
            boards: _billboardFx.length,
            boardsLoaded: _billboardFx.filter(f => f.loaded).length,
            boardsFailed: _billboardFx.filter(f => f.failed).length,
            ships: ships.length,
            voidWorlds: voidWorlds.length,
            voidBuilt: voidWorlds.filter(w => w.built).length,
            meshes,
        };
    }

    return { group, billboardRoot, voidRoot, shipRoot, billboardFx: _billboardFx,
             ships, voidWorlds, buildVoidCity, update, stats, PRODUCT_POSTERS };
}
export default createBillboardsVoidShips;
