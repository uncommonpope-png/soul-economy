// pbr-surfaces-dec31.js — LANE3 Pope Dec31 10:48PM CST: "pull characters
// and textures for the entire game from Polydex — whatever can be pulled,
// whole game not just hero block." Polydex has no Linux build, so this pulls
// its CC0 source libraries direct: ambientCG (PBR sets) + Poly Haven (props).
// Poliigon paid/Pro/unverified-license assets NOT used. Licenses:
// assets/pbr-surfaces/MANIFEST.json (all CC0). Reuses hero assets/pbr-dec31
// (canvas/wood) instead of re-downloading. LOCAL ONLY until coordinator wires.
//
// What it does: shared PBR materials (albedo 1K sRGB, normal/rough 512
// linear, repeat by proportion) swept onto existing market / interior / car
// meshes by ancestor group name + mesh name + geometry proportions (most
// market/interior meshes are unnamed — read market-row/market-stores-redo/
// pink-enterable/real-cars-dec31 first; names that exist: 'market-row',
// 'market:<id>', 'shelf:<id>', 'shelf-items', 'PinkEnterable',
// 'interior-kit', car 'body'/'wheel-*'). Plain-color fallback renders
// instantly; maps swap in on load; a failed map keeps the fallback.
// Car paint = MeshPhysicalMaterial clearcoat (no texture fakes paint);
// Kenney GLB bodies keep their atlas, tuned metal/rough/env in place.
// Props: real Poly Haven CC0 glTF (barrel/crate/street-lamp/chair/table/
// plant, textures downscaled 512), lazy-loaded, scaled to proportion
// contract (barrel .9m, crate .5m, lamp 4.6m, chair .9m, table .75m).
// Re-sweeps every 4s via engine tick so late GLB car swaps / market builds
// get surfaced too. Zoom/wallet untouched. window.__pbrSurfaces.audit()
export function installPbrSurfaces({ THREE, scene, player, renderer } = {}) {
  if (!THREE || !scene) return null;
  const root = new THREE.Group(); root.name = 'pbr-surfaces-dec31'; scene.add(root);
  const TL = new THREE.TextureLoader();
  const loaded = [], failed = [], counts = {}, propsPlaced = [];
  const bump = k => counts[k] = (counts[k] || 0) + 1;

  // ---- shared PBR material factory (one material per set+repeat+tint) ----
  const matCache = new Map();
  function pbr(set, rx, ry, opts = {}) {
    const key = [set, rx, ry, opts.tint || 0, opts.rough ?? '', opts.metal ?? ''].join('|');
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color: opts.tint ?? 0xffffff, roughness: opts.rough ?? .9,
      metalness: opts.metal ?? 0, envMapIntensity: opts.env ?? .55,
      side: opts.side ?? THREE.FrontSide });
    const dir = set.startsWith('hero:') ? 'assets/pbr-dec31/' : 'assets/pbr-surfaces/';
    const name = set.replace('hero:', '');
    const load = (kind, srgb, apply) => TL.load(dir + name + '-' + kind + '.jpg', t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
      t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      apply(t); m.needsUpdate = true; loaded.push(name + '-' + kind);
    }, undefined, () => failed.push(name + '-' + kind)); // fallback color stays
    load('color', true, t => m.map = t);
    load('normal', false, t => m.normalMap = t);
    load('rough', false, t => m.roughnessMap = t);
    matCache.set(key, m); return m;
  }
  // awning canvas variants: one Fabric026 set, tinted per stall (shared maps)
  const awningTints = [0xff8fc7, 0x7fe8dc, 0xffd98a, 0xb79aff, 0xff9a7a, 0x9fe8a8];
  const awning = i => pbr('awning-canvas', 3, 1,
    { tint: awningTints[Math.abs(i) % awningTints.length], rough: .92, side: THREE.DoubleSide });
  const stallWood = () => pbr('stall-wood', 2, 1, { rough: .82 });
  const crateWood = () => pbr('crate-wood', 1, 1, { rough: .88 });
  const floorWood = () => pbr('floor-wood', 4, 4, { rough: .55, env: .8 });
  const marble = () => pbr('marble', 3, 3, { rough: .28, env: 1.1 });
  const tile = () => pbr('tile', 4, 4, { rough: .35, env: .9 });
  const carpet = tint => pbr('carpet', 3, 3, { tint: tint ?? 0xffffff, rough: .98, env: .25 });
  const tire = () => pbr('tire-rubber', 3, 1, { rough: .96, env: .3 });
  const chrome = () => pbr('chrome-metal', 1, 1, { rough: .3, metal: 1, env: 1.6 });

  // car paint: clearcoat over color — flake/depth comes from clearcoat+env,
  // not a texture. Cached per color so the fleet shares materials.
  const paintCache = new Map();
  function carPaint(colorHex) {
    if (!paintCache.has(colorHex)) paintCache.set(colorHex, new THREE.MeshPhysicalMaterial({
      color: colorHex, metalness: .25, roughness: .34,
      clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.5 }));
    return paintCache.get(colorHex);
  }
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9fd8e8, metalness: 0, roughness: .06, transparent: true,
    opacity: .34, envMapIntensity: 1.7, side: THREE.DoubleSide });

  // environment light so clearcoat/chrome/glass don't go black-plastic;
  // only if the game hasn't set one (never overrides sky/HDRI lanes)
  if (!scene.environment && renderer) import('three/addons/environments/RoomEnvironment.js')
    .then(({ RoomEnvironment }) => {
      if (scene.environment) return;
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
      bump('env-room');
    }).catch(() => {});

  // ---- classification sweep over existing meshes ----
  const SKIP_ANCESTOR = /hero-block-dec31|pbr-surfaces-dec31|sign|neon|billboard/i;
  function ancestors(o) { const a = []; for (let p = o; p; p = p.parent) if (p.name) a.push(p.name); return a.join('/'); }
  const _bb = new THREE.Box3(), _sz = new THREE.Vector3(), _wp = new THREE.Vector3();
  function classify(mesh) {
    const anc = ancestors(mesh), name = mesh.name || '';
    if (SKIP_ANCESTOR.test(anc)) return null;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!mat || mat.isMeshBasicMaterial || mat.isLineBasicMaterial) return null;
    if (mat.emissiveIntensity > .6 && mat.emissive && mat.emissive.getHex() !== 0) return null; // neon/signs
    _bb.setFromObject(mesh); _bb.getSize(_sz); mesh.getWorldPosition(_wp);
    const flat = _sz.y < .22 && _sz.x > 1.4 && _sz.z > 1.4;         // floor slab
    const thinTop = _sz.y < .25 && _sz.x > 1.2 && _wp.y > 2.2 && _wp.y < 3.8; // awning/canopy height
    const cubeish = _sz.x < .95 && _sz.y < .95 && _sz.z < .95 && _sz.y > .3;
    const inMarket = /market-row|market:|market-stores|stall/i.test(anc);
    const inInterior = /PinkEnterable|interior-kit|city-interior|interior/i.test(anc);
    const inCar = /wheel-|^body$|car/i.test(name) || /interior-kit/.test(anc);

    if (/wheel-/i.test(name)) return { kind: 'tire', apply: () => { if (!mat.map) mesh.material = tire(); else { mat.roughness = .92; mat.metalness = 0; } } };
    if (/glass|window|windshield/i.test(name)) return { kind: 'glass', apply: () => mesh.material = glassMat };
    if (name === 'body' || (inCar && _sz.x > 1.2 && _sz.z > 2.4 && _wp.y < 1.6))
      return { kind: 'car-paint', apply: () => {
        if (mat.map) { // Kenney atlas body: keep texture, clearcoat-ish tune in place
          mat.metalness = .55; mat.roughness = .3; mat.envMapIntensity = 1.45; mat.needsUpdate = true;
        } else mesh.material = carPaint(mat.color ? mat.color.getHex() : 0x888888);
      } };
    if (/chrome|bumper|rim|hub/i.test(name)) return { kind: 'chrome', apply: () => mesh.material = chrome() };
    if (inMarket || inInterior) {
      const h = Math.abs(Math.round(_wp.x * 3 + _wp.z * 7));
      if (thinTop && inMarket) return { kind: 'awning', apply: () => mesh.material = awning(h) };
      if (flat) {
        const pick = inInterior ? [floorWood, marble, tile, () => carpet()][h % 4]
                                : [floorWood, tile, marble][h % 3];
        return { kind: 'floor', apply: () => mesh.material = pick() };
      }
      if (/rug|carpet/i.test(name) || (inInterior && _sz.y < .12 && _sz.x > 1.6))
        return { kind: 'carpet', apply: () => mesh.material = carpet(mat.color ? mat.color.getHex() : 0xffffff) };
      if (cubeish) return { kind: 'crate', apply: () => { if (!mat.map) mesh.material = crateWood(); } };
      if (!mat.map && _sz.y > .35 && _sz.y < 1.6) // counters/shelves/stall frames
        return { kind: 'stall-wood', apply: () => mesh.material = stallWood() };
      if (inInterior && !mat.map && _sz.y >= 1.6) // interior wall panels: hero canvas weave, tinted
        return { kind: 'interior-wall', apply: () => mesh.material =
          pbr('hero:canvas', 3, 2, { tint: mat.color ? mat.color.getHex() : 0xffffff, rough: .94 }) };
    }
    return null;
  }
  let sweeps = 0;
  function sweep() {
    sweeps++;
    scene.traverse(o => {
      if (!o.isMesh || o.userData.pbrSurfaces || o.isSkinnedMesh) return;
      const c = classify(o);
      if (c) { try { c.apply(); o.userData.pbrSurfaces = c.kind; bump(c.kind); } catch (e) { /* keep original */ } }
      else o.userData.pbrSurfaces = 'skip'; // late swaps add fresh meshes; don't rescan static ones
    });
  }
  sweep();
  let acc = 0;
  if (window.__registerTick) window.__registerTick('pbr-surfaces', dt => {
    acc += dt; if (acc > 4) { acc = 0; sweep(); }
  });

  // ---- Poly Haven CC0 props, lazy + proportioned ----
  // [prop, gltf, targetHeightM, placements [x,z,rotY]...] Market Row front
  // (hero block z=49, street z~40-44) + cafe corner; colliders for big pieces.
  const PROPS = [
    ['barrel', 'barrel_03_1k.gltf', .9, [[4.6, 43.2, 0], [5.4, 43.4, 1], [19.8, 43.1, 2], [25.9, 43.3, 0]]],
    ['crate', 'wooden_crate_02_1k.gltf', .5, [[6.4, 43.3, .3], [6.4, 43.3, -.2, .5], [7.1, 43.5, .8], [18.9, 43.4, .1], [18.9, 43.4, .5, .5]]],
    ['street-lamp', 'street_lamp_02_1k.gltf', 4.6, [[8.5, 42.6, 0], [20.5, 42.6, 0], [-2, 42.6, 0], [29, 42.6, 0]]],
    ['table', 'painted_wooden_table_1k.gltf', .75, [[23.6, 41.8, .2], [11.2, 41.9, -.3]]],
    ['chair', 'painted_wooden_chair_01_1k.gltf', .9, [[22.7, 41.8, 1.6], [24.5, 41.8, -1.6], [10.4, 41.9, 1.4], [12.1, 41.9, -1.7]]],
    ['plant', 'potted_plant_04_1k.gltf', .85, [[2.2, 43.6, 0], [13.2, 43.6, 1], [16.1, 43.6, 2], [27.4, 43.6, 0]]],
  ];
  setTimeout(async () => {
    let GLTFLoader;
    try { ({ GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')); }
    catch (e) { failed.push('GLTFLoader'); return; }
    const loader = new GLTFLoader();
    for (const [prop, file, targetH, places] of PROPS) {
      try {
        const url = new URL('../assets/pbr-surfaces/props/' + prop + '/' + file, import.meta.url).href;
        const gltf = window.__cplLoadGLB ? await window.__cplLoadGLB(url) : await loader.loadAsync(url);
        const tpl = gltf.scene;
        const bb = new THREE.Box3().setFromObject(tpl), sz = bb.getSize(new THREE.Vector3());
        const s = targetH / Math.max(sz.y, .001);
        for (const [x, z, ry, lift = 0] of places) {
          const m = tpl.clone(true);
          m.scale.setScalar(s); m.rotation.y = ry;
          m.position.set(x, -bb.min.y * s + lift, z);
          m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.pbrSurfaces = 'prop'; } });
          m.name = 'pbr-prop-' + prop; root.add(m); propsPlaced.push(prop); bump('prop-' + prop);
          if (Array.isArray(window.__colliders) && lift === 0 && prop !== 'plant')
            window.__colliders.push({ x, z, w: Math.max(sz.x * s, .4), d: Math.max(sz.z * s, .4), kind: 'pbr-prop-' + prop });
        }
        loaded.push('prop:' + prop);
      } catch (e) { failed.push('prop:' + prop + ' ' + e.message); }
    }
  }, 3000);

  const api = { root, sweep, audit: () => ({
    sweeps, counts: { ...counts }, materials: matCache.size + paintCache.size + 1,
    texturesLoaded: loaded.length, failed: failed.slice(),
    propsPlaced: propsPlaced.length,
    sets: 'ambientCG CC0 stall-wood/awning-canvas/crate-wood/floor-wood/marble/tile/carpet/tire-rubber/chrome-metal + hero canvas reuse; car paint clearcoat; Poly Haven CC0 barrel/crate/street-lamp/chair/table/plant',
    manifest: 'assets/pbr-surfaces/MANIFEST.json' }) };
  window.__pbrSurfaces = api; return api;
}
