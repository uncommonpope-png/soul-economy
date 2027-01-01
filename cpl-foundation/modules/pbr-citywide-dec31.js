// pbr-citywide-dec31.js — Pope Dec31 10:48PM: "Pull characters and texture
// for the entire game from polydex" / "pull whatever you can from Polydex".
// Polydex has no Linux build, so this pulls from its source libraries direct:
// ambientCG CC0 PBR + Poly Haven CC0 HDRI only. No Poliigon, nothing paid,
// no account. Licenses/sources per file: assets/pbr-citywide/MANIFEST.json.
// Hero-block sets (brick/stucco/asphalt/concrete/canvas/wood, commit 67f5ea1)
// are REUSED from assets/pbr-dec31/, never duplicated.
//
// What it does:
//  1) Shared PBR material kit (albedo+normal+roughness). Canvas-noise color
//     fallback is on every material from frame 1; real maps stream in
//     staggered (one set / 350ms, non-blocking) and swap in place.
//  2) World-space planar UVs injected into the shared materials, so texture
//     scale is in METRES on every mesh (proportion contract: story 3.2m)
//     no matter how the original box was scaled. One program, shared
//     materials/textures only — no per-building clones.
//  3) Runtime sweep classifies existing city meshes by ancestor name +
//     geometry size + original color/material (see classify()) and re-skins:
//     ALL main-city buildings/houses, streets/sidewalks, market stalls,
//     barricades/crates, roofs, shutters, columns, and every void city
//     (district/faction color kept as a multiply tint). Re-sweeps catch
//     lazy-built void cities. Signs/neon/windows/characters/cars/guns/
//     already-textured meshes are never touched.
//  4) Poly Haven "Shanghai Bund" 1K HDRI -> PMREM, assigned per-material at
//     low envMapIntensity for reflections only. scene.background and the
//     existing RoomEnvironment scene.environment are NOT replaced — Pope's
//     sky look is untouched.
// F8 toggles original materials back on/off for grading.
// window.__pbrCitywide.audit()

const SETS = {
  // name: [dir, tileMeters(x,y), roughness, metalness, envIntensity]
  // Floor & paver sets tuned to crisp ~1.1m-1.8m human-foot scale (matches the high-detail plaza stone scale Pope approved!)
  brick:      ['assets/pbr-dec31',    [1.8, 1.8], 0.94, 0.0, 0.22], // hero reuse Bricks075A
  brick2:     ['assets/pbr-citywide', [2.0, 2.0], 0.92, 0.0, 0.22], // Bricks051 modern red
  stucco:     ['assets/pbr-dec31',    [2.6, 2.6], 0.92, 0.0, 0.24], // hero reuse Plaster001
  stucco2:    ['assets/pbr-citywide', [2.6, 2.6], 0.90, 0.0, 0.24], // Plaster002 white, tinted
  concrete:   ['assets/pbr-dec31',    [1.4, 1.4], 0.86, 0.0, 0.30], // crisp 1.4m concrete slabs
  asphalt:    ['assets/pbr-dec31',    [1.8, 1.8], 0.42, 0.02, 0.55],// crisp 1.8m rain-damp micromilled asphalt
  canvas:     ['assets/pbr-dec31',    [1.8, 1.8], 0.90, 0.0, 0.18], // hero reuse Fabric060 awnings
  wood:       ['assets/pbr-dec31',    [1.4, 1.4], 0.72, 0.0, 0.28], // hero reuse WoodFloor043
  paving:     ['assets/pbr-citywide', [1.1, 1.1], 0.78, 0.0, 0.42], // crisp 1.1m PavingStones136 plaza/sidewalk pavers
  'roof-clay':['assets/pbr-citywide', [2.2, 2.2], 0.88, 0.0, 0.22], // RoofingTiles013A
  'roof-slate':['assets/pbr-citywide',[2.2, 2.2], 0.78, 0.04, 0.32],// RoofingTiles001 slate shingles
  corrugated: ['assets/pbr-citywide', [2.4, 1.2], 0.52, 0.78, 0.58],// CorrugatedSteel009 shutters
  planks:     ['assets/pbr-citywide', [1.3, 1.3], 0.82, 0.0, 0.25], // Planks037A
  marble:     ['assets/pbr-citywide', [1.25, 1.25], 0.28, 0.0, 0.62], // crisp 1.25m Marble012 promenade slabs
  tile:       ['assets/pbr-citywide', [0.95, 0.95], 0.34, 0.0, 0.52], // crisp 0.95m Tiles139 market/interior pavers
  darkmetal:  ['assets/pbr-citywide', [1.6, 1.6], 0.42, 0.88, 0.62],// Metal046A neon backing/trim
  grass:      ['assets/pbr-citywide', [2.2, 2.2], 0.94, 0.0, 0.16], // Grass005 lawns
};
// Load order: facades + streets first (what Pope sees), rest after.
const LOAD_ORDER = ['brick2','stucco2','paving','brick','stucco','asphalt','concrete',
  'corrugated','roof-slate','planks','darkmetal','marble','roof-clay','tile','grass','canvas','wood'];
const FACTION_TINT = { // void city name / tower id -> faction color multiply
  'soul home':0xff5fa2, 'pink':0xff5fa2, 'arena core':0xe01f2e, 'receipts':0xe01f2e,
  'new city':0x0fbfae, 'teal':0x0fbfae, 'neon citadel':0x2f7bff, 'police':0x2f7bff,
  'soul arena':0xff2e88, 'facets222':0xff2e88,
};
const PRUNE = /hero-block|sky|planet|moon|billboard|flying ships|everything-building|gun|weapon|npc|character|plush|avatar|crowd|vehicle|\bcar\b/i;

export function installPbrCitywide({ THREE, scene, renderer } = {}) {
  if (!THREE || !scene) return { audit: () => ({ error: 'no scene' }) };
  const stats = { sweeps: 0, skinned: 0, bySet: {}, materials: 0, texturesLoaded: [], hdri: 'pending', enabled: true };
  const processed = new WeakSet(), originals = new WeakMap(), kitMats = new WeakMap(), skinnedMeshes = [];
  const matCache = new Map(), texState = {}; // set -> {color,normal,rough} textures once loaded
  let envTex = null;

  // ---- shared canvas fallback (instant, before any JPG lands) ----
  function fallbackTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#b8b4b0'; g.fillRect(0, 0, 128, 128);
    let s = 222; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 2600; i++) { const v = 140 + rnd() * 80; g.fillStyle = `rgba(${v},${v},${v},.55)`; g.fillRect(rnd() * 128, rnd() * 128, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  const FALLBACK = fallbackTex();

  // ---- world-space planar UV injection (metre-true on any scaled box) ----
  function injectWorldUV(mat, tile) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPbrTile = { value: new THREE.Vector2(tile[0], tile[1]) };
      shader.vertexShader = 'uniform vec2 uPbrTile;\n' + shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        { vec4 wp4 = modelMatrix * vec4(position, 1.0);
          vec3 wn = normalize(mat3(modelMatrix) * normal);
          vec2 puv = abs(wn.y) > 0.6 ? wp4.xz
                   : (abs(wn.x) > abs(wn.z) ? vec2(wp4.z, wp4.y) : vec2(wp4.x, wp4.y));
          puv /= uPbrTile;
          #ifdef USE_MAP
            vMapUv = puv;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv = puv;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv = puv;
          #endif
        }`);
    };
    mat.customProgramCacheKey = () => 'pbr-citywide-world-uv';
  }

  const quant = (c) => [c.r, c.g, c.b].map(v => Math.round(v * 16) / 16);
  function materialFor(set, tint, opts = {}) {
    const def = SETS[set]; if (!def) return null;
    const q = quant(tint);
    const key = [set, q.join(','), opts.vertexColors ? 'vc' : '', opts.fog === false ? 'nofog' : '', opts.side || 0].join('|');
    let m = matCache.get(key);
    if (m) return m;
    m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(q[0], q[1], q[2]),
      map: FALLBACK, normalMap: FALLBACK, roughnessMap: FALLBACK,
      roughness: def[2], metalness: def[3], envMapIntensity: def[4],
      vertexColors: !!opts.vertexColors, fog: opts.fog !== false,
      side: opts.side || THREE.FrontSide,
    });
    m.name = 'pbr-citywide-' + set;
    injectWorldUV(m, def[1]);
    const st = texState[set];
    if (st) { if (st.color) m.map = st.color; if (st.normal) m.normalMap = st.normal; if (st.rough) m.roughnessMap = st.rough; }
    if (envTex) m.envMap = envTex;
    matCache.set(key, m); stats.materials = matCache.size;
    return m;
  }

  // ---- staggered texture streaming (never blocks first frame) ----
  const TL = new THREE.TextureLoader();
  function loadSet(set) {
    const dir = SETS[set][0]; texState[set] = texState[set] || {};
    for (const kind of ['color', 'normal', 'rough']) {
      TL.load(`${dir}/${set}-${kind}.jpg`, (t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
        if (kind === 'color') t.colorSpace = THREE.SRGBColorSpace;
        texState[set][kind] = t; stats.texturesLoaded.push(set + '-' + kind);
        for (const m of matCache.values()) {
          if (m.name !== 'pbr-citywide-' + set) continue;
          if (kind === 'color') m.map = t; else if (kind === 'normal') m.normalMap = t; else m.roughnessMap = t;
          m.needsUpdate = true;
        }
      }, undefined, () => { stats.texturesLoaded.push(set + '-' + kind + ':FAILED'); });
    }
  }
  LOAD_ORDER.forEach((set, i) => setTimeout(() => loadSet(set), 1200 + i * 350));

  // ---- HDRI: PMREM reflections only, sky/background untouched ----
  if (renderer) {
    setTimeout(() => {
      import('three/addons/loaders/RGBELoader.js').then(({ RGBELoader }) => {
        new RGBELoader().load('assets/pbr-citywide/city-night-1k.hdr', (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          const pmrem = new THREE.PMREMGenerator(renderer);
          envTex = pmrem.fromEquirectangular(tex).texture;
          for (const m of matCache.values()) { m.envMap = envTex; m.needsUpdate = true; }
          stats.hdri = 'live: Poly Haven shanghai_bund 1k, per-material envMapIntensity 0.15-0.60, scene.background/environment untouched';
          tex.dispose(); pmrem.dispose();
        }, undefined, () => { stats.hdri = 'FAILED to load city-night-1k.hdr'; });
      }).catch(e => { stats.hdri = 'RGBELoader import failed: ' + e.message; });
    }, 2600);
  } else stats.hdri = 'skipped: no renderer passed';

  // ---- classification ----
  const box = new THREE.Box3(), size = new THREE.Vector3(), ctr = new THREE.Vector3();
  const hash = (x, z) => { let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
  function classify(mesh, chain) {
    const mat = mesh.material;
    if (Array.isArray(mat) || !mat || mat.transparent) return null;
    const isStd = mat.isMeshStandardMaterial, isLam = mat.isMeshLambertMaterial;
    if (!isStd && !isLam) return null;                    // basic/shader/physical: signs, facades, glass
    if (mat.map) return null;                             // already textured (hero, posters, books)
    const towerBody = /void-city-towers-/.test(chain);    // merged city-interior bodies, vertex-colored
    if (mat.vertexColors && !towerBody) return null;
    const geo = mesh.geometry; if (!geo) return null;
    const gt = geo.type;
    if (!towerBody && !/^(Box|Plane|Cylinder|Cone|Circle)Geometry$/.test(gt)) return null;
    if (!geo.boundingBox) geo.computeBoundingBox();
    box.copy(geo.boundingBox).applyMatrix4(mesh.matrixWorld);
    box.getSize(size); box.getCenter(ctr);
    const { x: W, y: H, z: D } = size, baseY = box.min.y;
    const flatCircle = (gt === 'CircleGeometry' || gt === 'CylinderGeometry') && H <= 0.35 && W >= 3 && Math.abs(W - D) <= Math.max(W, D) * 0.15;
    if (isStd && mat.emissive && mat.emissiveIntensity > 0.22 && Math.max(mat.emissive.r, mat.emissive.g, mat.emissive.b) > 0.05 && !flatCircle) return null;
    const col = mat.color ? mat.color.clone() : new THREE.Color(0xffffff);
    const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
    const sat = Math.max(col.r, col.g, col.b) - Math.min(col.r, col.g, col.b);
    const isVoid = towerBody || /void cit|skeleton/.test(chain) || Math.hypot(ctr.x, ctr.z) > 180;
    let faction = null;
    for (const k in FACTION_TINT) if (chain.includes(k)) { faction = new THREE.Color(FACTION_TINT[k]); break; }
    const white = new THREE.Color(0xffffff);
    const fogOpt = { fog: mat.fog, side: mat.side, vertexColors: !!mat.vertexColors };
    const pick = (set, tint) => ({ set, tint, ...fogOpt });

    if (towerBody) // concrete PBR, faction vertex colors multiply through
      return pick('concrete', faction ? white.clone().lerp(faction, 0.30) : new THREE.Color(0xd8dce4));

    // flat ground: streets / sidewalks / lawns / city floor
    if (H <= 0.35 && Math.max(W, D) >= 2.4 && (isVoid || ctr.y <= 1.6)) {
      if (col.g > col.r * 1.12 && col.g > col.b * 1.08 && col.g > 0.22)
        return pick('grass', col.clone().lerp(white, 0.15).multiplyScalar(0.75));
      if (W >= 60 && D >= 60) // main ground + void city floors: dark textured city floor
        return pick('asphalt', faction ? new THREE.Color(0x3a3f4a).lerp(faction, 0.25) : new THREE.Color(0x353a46));
      if (flatCircle) {
        if (isStd && mat.metalness >= 0.6) return null;
        const em = (isStd && mat.emissive) ? mat.emissive : null;
        const base = (em && Math.max(em.r, em.g, em.b) > Math.max(col.r, col.g, col.b)) ? em.clone() : col.clone();
        const mx = Math.max(base.r, base.g, base.b); if (mx > 0.001) base.multiplyScalar(1 / mx);
        const tint = faction ? white.clone().lerp(faction, 0.45).multiplyScalar(0.55) : base.lerp(white, 0.45).multiplyScalar(lum < 0.02 ? 0.38 : lum < 0.2 ? 0.6 : 0.85);
        return pick('paving', tint);
      }
      // (lum is linear-space: road slabs ~0.006, purple sidewalk ~0.018, pink walk ~0.9)
      if (lum < 0.008 || (Math.min(W, D) >= 2.4 && lum < 0.05))
        return pick('asphalt', new THREE.Color(0x8a8f9c));                        // roads
      if (/library|pyramid|temple/.test(chain) && lum > 0.45) return pick('marble', col.clone().lerp(white, 0.4));
      if (/house|interior|enterable|bath|kitchen/.test(chain) && lum > 0.4 && Math.max(W, D) <= 30)
        return pick('tile', col.clone().lerp(white, 0.35));
      return pick('paving', col.clone().lerp(white, 0.55));                     // sidewalks/plazas
    }
    // roofs
    if (gt === 'ConeGeometry' && H >= 1.2 && Math.max(W, D) >= 3.4 && ctr.y >= 2.5)
      return pick('roof-slate', col.clone().lerp(white, 0.45));
    if (H <= 0.7 && W >= 3 && D >= 2.4 && ctr.y >= 2.6)
      return pick(hash(ctr.x, ctr.z) < 0.5 ? 'roof-slate' : 'roof-clay', col.clone().lerp(white, 0.5));
    // columns / poles
    if (W <= 0.75 && D <= 0.75 && H >= 2.0) {
      if (lum > 0.32) return pick('marble', col.clone().lerp(white, 0.35));
      return pick('darkmetal', white.clone().multiplyScalar(0.9));
    }
    // shutters / thin panels / sign backing
    if (Math.min(W, D) <= 0.35 && H >= 1.6 && Math.max(W, D) >= 1.0) {
      if ((isStd && mat.metalness >= 0.4) || lum < 0.45)
        return pick('corrugated', col.clone().lerp(white, 0.55));
      return pick('stucco2', col.clone().lerp(white, 0.3));
    }
    if (Math.min(W, D) <= 0.3 && H >= 0.5 && H < 1.6 && Math.max(W, D) >= 1.8 && lum < 0.3)
      return pick('darkmetal', white.clone().multiplyScalar(0.85)); // neon-sign backing
    // building masses — the citywide facade sweep
    if (H >= 2.9 && W >= 1.7 && D >= 1.7 && (isVoid || baseY <= 2.2 || H >= 6)) {
      const h = hash(ctr.x, ctr.z);
      if (isVoid) {
        const tint = white.clone().lerp(faction || col, faction ? 0.38 : 0.45);
        return pick(['concrete', 'stucco2', 'concrete', 'corrugated', 'darkmetal', 'stucco2'][Math.floor(h * 6)], tint);
      }
      if (sat > 0.30 && lum > 0.30) // pastel houses keep their color, gain stucco skin
        return pick('stucco2', col.clone().lerp(white, 0.22));
      if (lum < 0.10) return pick(h < 0.5 ? 'concrete' : 'darkmetal', new THREE.Color(0x9aa0ae));
      const palette = ['brick', 'brick2', 'stucco', 'concrete', 'brick2', 'stucco2', 'brick', 'corrugated'];
      const set = palette[Math.floor(h * palette.length)];
      const tint = set === 'brick2' ? new THREE.Color(0xa89a90)
        : set === 'stucco2' ? col.clone().lerp(white, 0.45)
        : set === 'corrugated' ? col.clone().lerp(white, 0.5)
        : white.clone().multiplyScalar(0.92);
      return pick(set, tint);
    }
    // walls / barricades / crates / stall counters (never shiny metal props)
    if (H >= 0.65 && H < 2.9 && Math.max(W, D) >= 1.0 && !(isStd && mat.metalness >= 0.6)) {
      if (col.r > col.b * 1.25 && col.r >= col.g) return pick('planks', col.clone().lerp(white, 0.45));
      if (sat < 0.12) return pick('concrete', col.clone().lerp(white, 0.5));
      return pick(hash(ctr.x, ctr.z) < 0.5 ? 'brick2' : 'stucco2', col.clone().lerp(white, 0.4));
    }
    return null;
  }

  function sweep() {
    stats.sweeps++;
    scene.updateMatrixWorld(true);
    const stack = [[scene, '']];
    while (stack.length) {
      const [obj, chain] = stack.pop();
      for (const child of obj.children || []) {
        const name = (child.name || '').toLowerCase();
        if (PRUNE.test(name)) continue;
        const childChain = chain + ' ' + name;
        if (child.isMesh && !child.isSkinnedMesh && !child.isInstancedMesh && !processed.has(child)) {
          processed.add(child);
          const hit = classify(child, childChain);
          if (hit) {
            const m = materialFor(hit.set, hit.tint, hit);
            if (m) {
              originals.set(child, child.material); kitMats.set(child, m);
              child.material = m; child.userData.__pbrCitywide = hit.set;
              skinnedMeshes.push(child); stats.skinned++;
              stats.bySet[hit.set] = (stats.bySet[hit.set] || 0) + 1;
            }
          }
        }
        if (child.children && child.children.length) stack.push([child, childChain]);
      }
    }
    return audit();
  }

  function setEnabled(on) {
    stats.enabled = on;
    for (const mesh of skinnedMeshes)
      mesh.material = on ? kitMats.get(mesh) : originals.get(mesh);
  }
  addEventListener('keydown', e => {
    if (e.code === 'F8') { setEnabled(!stats.enabled);
      if (window.__pinkNotify) window.__pinkNotify('🧱 Citywide PBR ' + (stats.enabled ? 'ON' : 'OFF'), 'pbr', 'Betty'); }
  });

  const audit = () => ({ ...stats, sets: Object.keys(SETS),
    note: 'ambientCG+PolyHaven CC0; hero sets reused from pbr-dec31; F8 toggle; world-UV metre scale (story 3.2m)' });
  const api = { sweep, audit, materialFor, setEnabled, SETS };
  if (typeof window !== 'undefined') {
    window.__pbrCitywide = api;
    setTimeout(sweep, 900); setTimeout(sweep, 3500); setTimeout(sweep, 9000);
    setInterval(sweep, 12000); // lazy void cities build on approach
  }
  return api;
}
export default installPbrCitywide;
