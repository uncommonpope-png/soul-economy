// characters-citywide-dec31.js — LANE2 CHARACTERS, Pope Dec 31 10:48 PM CST:
// "pull characters + textures entire game from Polydex, maximize free/CC0."
// TRUTH: Poly Haven / ambientCG / Poliigon supply PBR textures+props, NOT
// rigged people. Rigged CC0 people here = KayKit (Adventurers+Skeletons,
// Kay Lousberg, CC0) + kayquer low-poly (CC0) + gobkit beasts/minions (CC0)
// + free-rigged-game-characters orc-cook/war-boar (CC0). All 84 catalogued
// rigs now ship in assets/rigs/ (was 68; this lane added the last 16:
// mage, rogue_hooded, skeleton_mage, skeleton_rogue, orc-cook, war-boar,
// anglerfish, bat, corgi, duck, hippo, jellyfish, platypus, red, rhino,
// shark — copied byte-for-byte from rigs-way-more/repos, licenses in
// characters-citywide-manifest-dec31.json). Quaternius: official itch page
// confirms CC0 Universal Base Characters, but download is the itch
// name-your-price browser flow (no direct GLB link, no account) — NOT
// pulled this lane, honest none; a browser lane can fetch it free.
// This module is the CITYWIDE CAST assignment layer (additive; does not
// replace glb-crowd-lazy / living-workers / world-life bodies):
//  - faction crews at every void city in faction colors (ring + label;
//    outfit recolor is NOT faked — bodies keep their real textures)
//  - Lantern/Ember/Abyssal crews at main-city posts (no void city yet)
//  - market vendors/hands, workers, named crowd walkers
//  - orc-cook at the Market Row food stall, war-boar mount/pet on War Row
//  - beasts at harbor edge + void cities; "Red" labeled unidentified
//    (gobkit ships it as Red.glb, species unknown — not renamed a guess)
// SCALE CONTRACT (no giants): boss 1.95 / elite 1.82 / human 1.78 /
// civ 1.72 / minion 1.25 / beast per-animal height, feet grounded at post
// y (swim/fly beasts hover, labeled). Gobkit beasts are centimetre-scale
// raw (~350-690 units) — measured Box3 normalize handles it, width capped.
// CLIPS: idle/walk/talk/work mapped per pack where clips exist
// (KayKit Idle/Walking_A/Cheer/Interact/PickUp; low-poly parado/andar/
// acenar-apontar/empurrar; orc idle/walk/attack; beasts+minions single
// movement clip). No true talk clip exists in any pack — talk = gesture
// clip, labeled. Missing clip => procedural bob/sway, labeled in audit.
// PERF: lazy stagger 1 GLB / 900ms on idle after playable, nearest-first,
// cap 40 alive, spawn <320m from player, dispose >420m (label/ring freed;
// cached GLB geometry kept for respawn, cache capped + evicted far).
// Integrator line (coordinator, one push):
//   import('./modules/characters-citywide-dec31.js').then(m=>{window.__charactersCitywide=m.installCharactersCitywide({THREE,scene,camera,player});window.__integrator.wired.push('characters-citywide-dec31')}).catch(e=>{window.__integrator.failed.push('characters-citywide-dec31: '+e.message);console.warn('characters-citywide',e)});
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

export const SCALE = { boss: 1.95, elite: 1.82, human: 1.78, civ: 1.72, minion: 1.25 };
export const BEAST_HEIGHTS = { // metres, per animal — never human-scaled
  anglerfish: 0.9, bat: 0.55, corgi: 0.42, duck: 0.5, hippo: 1.5,
  jellyfish: 1.1, platypus: 0.38, red: 0.85, rhino: 1.7, shark: 1.0,
  'war-boar': 1.15,
};
const HARBOR = { x: 128, z: 96 }; // east water-edge post; no harbor geometry
// exists in foundation yet (grep Dec 31) — move this const when it lands.
const F = Object.fromEntries(FACTION_VOID_CITIES.map(f => [f.id, f]));
const crew = (fac, list) => list.map(([rig, name, tier, clip, dx, dz], i) => ({
  rig, name, role: `${F[fac].name} ${tier}`, faction: fac, color: F[fac].color,
  css: F[fac].css, x: F[fac].x + dx, z: F[fac].z + dz, y: F[fac].y || 0,
  h: SCALE[tier] || SCALE.civ, clip, patrol: clip === 'walk' ? 7 : 0,
  speed: 0.7 + (i % 3) * 0.15,
}));

export const CAST = [
  // ---- faction crews per void city (boss/elite/crew/minion) ----
  ...crew('pink', [
    ['barbarian', 'Papa AGM — Pink Cloud boss', 'boss', 'talk', 0, 0],
    ['mage', 'Pink Mage of Soul Home', 'elite', 'work', -6, 3],
    ['rogue_hooded', 'Soul Home crossbow scout', 'elite', 'walk', 7, -2],
    ['crowd_spectator_woman_pink_tshirt', 'Pink Poison runner', 'civ', 'talk', -3, -6],
    ['crowd_spectator_man_white_polo', 'Soul Home quartermaster', 'civ', 'work', 4, 6],
    ['minion-a01', 'Pink minion A1', 'minion', 'walk', -9, -4],
    ['minion-a02', 'Pink minion A2', 'minion', 'walk', 10, 5],
  ]),
  ...crew('receipts', [
    ['rogue', 'Vex the Bookkeeper — Receipts boss', 'boss', 'talk', 0, 0],
    ['skeleton_rogue', 'Receipts bone collector', 'elite', 'walk', -7, 2],
    ['skeleton_warrior', 'Arena Core enforcer', 'elite', 'idle', 6, -3],
    ['crowd_marshal_man_red_vest', 'Receipts tally man', 'civ', 'work', -4, -6],
    ['crowd_spectator_man_red_shirt_cap', 'Receipts runner', 'civ', 'walk', 5, 6],
    ['minion-b01', 'Receipts minion B1', 'minion', 'walk', -10, 4],
    ['minion-b02', 'Receipts minion B2', 'minion', 'walk', 11, -5],
  ]),
  ...crew('teal', [
    ['mage', 'Sable, Harbor Queen — Teal Kings boss', 'boss', 'talk', 0, 0],
    ['rogue_hooded', 'Teal Crown marksman', 'elite', 'idle', -6, -3],
    ['skeleton_mage', 'New City tide caster', 'elite', 'work', 7, 3],
    ['crowd_spectator_woman_green_polo', 'Teal dock broker', 'civ', 'talk', -4, 6],
    ['crowd_mechanic_woman_orange_overalls', 'Teal harbor mechanic', 'civ', 'work', 4, -6],
    ['minion-c01', 'Teal minion C1', 'minion', 'walk', -10, -5],
    ['minion-c02', 'Teal minion C2', 'minion', 'walk', 10, 6],
  ]),
  ...crew('police', [
    ['knight', 'Captain Nori — Police boss', 'boss', 'talk', 0, 0],
    ['knight', 'Neon Citadel shield officer', 'elite', 'idle', -6, 3],
    ['barbarian', 'Citadel breacher', 'elite', 'walk', 7, -2],
    ['crowd_marshal_man_orange_vest', 'Badge desk marshal', 'civ', 'work', -4, -6],
    ['crowd_spectator_man_navy_suit_tie', 'Citadel clerk', 'civ', 'talk', 4, 6],
    ['minion-d01', 'Badge minion D1', 'minion', 'walk', -10, 4],
    ['minion-d02', 'Badge minion D2', 'minion', 'walk', 11, -4],
  ]),
  ...crew('facets222', [
    ['skeleton_mage', 'The Six Facets — 222 boss', 'boss', 'talk', 0, 0],
    ['skeleton_warrior', 'Facet Gem warder', 'elite', 'idle', -7, -2],
    ['skeleton_rogue', 'Facet Gem cutpurse', 'elite', 'walk', 7, 3],
    ['skeleton_minion', 'Soul Arena bone hand', 'minion', 'work', -4, 6],
    ['skeleton_minion', 'Soul Arena bone runner', 'minion', 'walk', 5, -6],
    ['minion-a01', 'Facet minion', 'minion', 'walk', -11, 5],
  ]),
  // ---- extra factions, main-city posts (colors from faction-currency) ----
  { rig: 'mentor_zelia', name: 'Mother Lantern — Lantern Court', role: 'Lantern Court boss', faction: 'lantern', color: 0xffb84d, css: '#ffb84d', x: 42, z: 24, h: SCALE.boss, clip: 'talk' },
  { rig: 'crowd_spectator_old_woman_headscarf', name: 'Lantern Court keeper', role: 'Lantern Court crew', faction: 'lantern', color: 0xffb84d, css: '#ffb84d', x: 38, z: 27, h: SCALE.civ, clip: 'work' },
  { rig: 'minion-b01', name: 'Lantern minion', role: 'Lantern Court minion', faction: 'lantern', color: 0xffb84d, css: '#ffb84d', x: 46, z: 27, h: SCALE.minion, clip: 'walk', patrol: 5 },
  { rig: 'crowd_mechanic_man_navy_overalls', name: 'Forge-Mother Ada — Ember Works', role: 'Ember Works boss', faction: 'ember', color: 0xff7a3c, css: '#ff7a3c', x: -34, z: 12, h: SCALE.boss, clip: 'work' },
  { rig: 'head_mechanic_dito', name: 'Ember Works smith-hand', role: 'Ember Works crew', faction: 'ember', color: 0xff7a3c, css: '#ff7a3c', x: -30, z: 9, h: SCALE.civ, clip: 'work' },
  { rig: 'minion-c01', name: 'Ember minion', role: 'Ember Works minion', faction: 'ember', color: 0xff7a3c, css: '#ff7a3c', x: -38, z: 9, h: SCALE.minion, clip: 'walk', patrol: 5 },
  { rig: 'skeleton_mage', name: 'The Exchange — Abyssal Exchange', role: 'Abyssal Exchange boss', faction: 'abyssal', color: 0x7a5cff, css: '#7a5cff', x: HARBOR.x - 14, z: HARBOR.z - 10, h: SCALE.boss, clip: 'talk' },
  { rig: 'rogue', name: 'Abyss Pearl diver', role: 'Abyssal Exchange elite', faction: 'abyssal', color: 0x7a5cff, css: '#7a5cff', x: HARBOR.x - 10, z: HARBOR.z - 14, h: SCALE.elite, clip: 'idle' },
  { rig: 'minion-d01', name: 'Abyssal minion', role: 'Abyssal Exchange minion', faction: 'abyssal', color: 0x7a5cff, css: '#7a5cff', x: HARBOR.x - 18, z: HARBOR.z - 6, h: SCALE.minion, clip: 'walk', patrol: 6 },
  // ---- market vendors / hands (Market Row z~41-49) ----
  { rig: 'orc-cook', name: 'Orc Cook — Soul Snacks food stall', role: 'market food-stall cook (cleaver chop = attack clip)', faction: 'market', color: 0xffd23f, css: '#ffd23f', x: -14, z: 43.6, h: SCALE.elite, clip: 'work' },
  { rig: 'radio_host_lu', name: 'Lu — Market Row barker', role: 'market vendor', faction: 'market', color: 0xffd23f, css: '#ffd23f', x: 2, z: 42.5, h: SCALE.civ, clip: 'talk' },
  { rig: 'farmer_bento', name: 'Bento — produce hand', role: 'market hand', faction: 'market', color: 0xffd23f, css: '#ffd23f', x: -44, z: 42.5, h: SCALE.civ, clip: 'work' },
  { rig: 'crowd_spectator_woman_purple_jacket', name: 'Betty Plush stall keeper', role: 'market vendor', faction: 'market', color: 0xff77cc, css: '#ff77cc', x: 0, z: 45.5, h: SCALE.civ, clip: 'talk' },
  { rig: 'crowd_worker_man_light_blue_shirt', name: 'Soul Supply crate hand', role: 'market hand', faction: 'market', color: 0x2ee6c8, css: '#2ee6c8', x: 52, z: 38, h: SCALE.civ, clip: 'walk', patrol: 9, speed: 1.0 },
  { rig: 'crowd_mechanic_woman_orange_overalls', name: 'Market Row porter', role: 'market hand', faction: 'market', color: 0xffd23f, css: '#ffd23f', x: -52, z: 38, h: SCALE.civ, clip: 'walk', patrol: 9, speed: 1.0 },
  // ---- workers (visible jobs, work clip = empurrar/PickUp) ----
  { rig: 'farmer_bento', name: 'Harvest hand Bento crew', role: 'worker — harvest', faction: 'workers', color: 0x8aff5a, css: '#8aff5a', x: -18, z: 18, h: SCALE.human, clip: 'work' },
  { rig: 'crowd_marshal_man_orange_vest', name: 'Scaffold marshal', role: 'worker — build', faction: 'workers', color: 0x8aff5a, css: '#8aff5a', x: 14, z: 4, h: SCALE.human, clip: 'work' },
  { rig: 'crowd_mechanic_man_navy_overalls', name: 'Frame builder', role: 'worker — build', faction: 'workers', color: 0x8aff5a, css: '#8aff5a', x: 10, z: 9, h: SCALE.human, clip: 'work' },
  { rig: 'crowd_worker_man_light_blue_shirt', name: 'Plank runner', role: 'worker — carry', faction: 'workers', color: 0x8aff5a, css: '#8aff5a', x: 6, z: 16, h: SCALE.human, clip: 'walk', patrol: 8, speed: 1.1 },
  // ---- named crowd walkers (Market / Pink / gun street lanes) ----
  ...[
    ['co_driver_caetano', 'Walker Caetano', -30, 37], ['co_driver_fiona', 'Walker Fiona', 18, 37],
    ['co_driver_ines', 'Walker Ines', -8, 30], ['co_driver_lucia', 'Walker Lucia', 26, 30],
    ['crowd_spectator_old_man_straw_hat', 'Old Straw Hat', -20, 8],
    ['crowd_spectator_woman_green_polo', 'Walker Liv', 12, 12],
    ['rally_driver_woman_01', 'Driver Ana off-duty', -36, 33],
    ['rally_driver_man_01', 'Driver Marco off-duty', 34, 36],
  ].map(([rig, name, x, z], i) => ({
    rig, name, role: 'crowd walker', faction: 'crowd', color: 0xffffff, css: '#ffffff',
    x, z, h: SCALE.civ, clip: 'walk', patrol: 10 + (i % 3) * 3, speed: 0.9 + (i % 4) * 0.12,
  })),
  // ---- beasts: harbor edge / void / War Row / Pink pet ----
  { rig: 'war-boar', name: 'War Boar — War Row mount/pet', role: 'beast mount/pet (walk clip only)', faction: 'war-row', color: 0xff5566, css: '#ff5566', x: 14, z: -48, h: BEAST_HEIGHTS['war-boar'], clip: 'walk', patrol: 8, speed: 0.8, beast: true },
  { rig: 'red', name: 'Red — unidentified gobkit beast', role: 'beast (species unidentified in source pack)', faction: 'war-row', color: 0xff5566, css: '#ff5566', x: -6, z: -50, h: BEAST_HEIGHTS.red, clip: 'walk', patrol: 6, speed: 0.7, beast: true },
  { rig: 'corgi', name: 'Pink block corgi', role: 'beast pet', faction: 'pink', color: 0xff5fa2, css: '#ff5fa2', x: -6, z: 2, h: BEAST_HEIGHTS.corgi, clip: 'walk', patrol: 7, speed: 1.0, beast: true },
  { rig: 'duck', name: 'Market Row duck', role: 'beast', faction: 'market', color: 0xffd23f, css: '#ffd23f', x: 22, z: 39, h: BEAST_HEIGHTS.duck, clip: 'walk', patrol: 5, speed: 0.6, beast: true },
  { rig: 'platypus', name: 'Harbor platypus', role: 'beast', faction: 'harbor', color: 0x2ee6c8, css: '#2ee6c8', x: HARBOR.x - 6, z: HARBOR.z + 4, h: BEAST_HEIGHTS.platypus, clip: 'walk', patrol: 6, speed: 0.6, beast: true },
  { rig: 'shark', name: 'Harbor shark (swim hover)', role: 'beast — hover, no water body yet', faction: 'harbor', color: 0x2ee6c8, css: '#2ee6c8', x: HARBOR.x + 8, z: HARBOR.z, y: 0.5, h: BEAST_HEIGHTS.shark, clip: 'walk', patrol: 12, speed: 0.9, beast: true },
  { rig: 'anglerfish', name: 'Harbor anglerfish (swim hover)', role: 'beast — hover, no water body yet', faction: 'harbor', color: 0x7a5cff, css: '#7a5cff', x: HARBOR.x + 4, z: HARBOR.z + 12, y: 0.45, h: BEAST_HEIGHTS.anglerfish, clip: 'walk', patrol: 9, speed: 0.7, beast: true },
  { rig: 'jellyfish', name: 'Harbor jellyfish (drift hover)', role: 'beast — hover', faction: 'harbor', color: 0xff77cc, css: '#ff77cc', x: HARBOR.x - 2, z: HARBOR.z - 8, y: 0.8, h: BEAST_HEIGHTS.jellyfish, clip: 'idle', patrol: 5, speed: 0.4, beast: true },
  { rig: 'hippo', name: 'New City hippo', role: 'beast — Teal void', faction: 'teal', color: 0x2ee6c8, css: '#2ee6c8', x: F.teal.x + 16, z: F.teal.z - 8, y: F.teal.y || 0, h: BEAST_HEIGHTS.hippo, clip: 'walk', patrol: 8, speed: 0.6, beast: true },
  { rig: 'rhino', name: 'Soul Arena rhino', role: 'beast — Facets void', faction: 'facets222', color: 0xff2e88, css: '#ff2e88', x: F.facets222.x + 16, z: F.facets222.z + 8, y: F.facets222.y || 0, h: BEAST_HEIGHTS.rhino, clip: 'walk', patrol: 8, speed: 0.6, beast: true },
  { rig: 'bat', name: 'Soul Arena bat (fly hover)', role: 'beast — fly hover', faction: 'facets222', color: 0xff2e88, css: '#ff2e88', x: F.facets222.x - 14, z: F.facets222.z - 10, y: (F.facets222.y || 0) + 2.4, h: BEAST_HEIGHTS.bat, clip: 'walk', patrol: 11, speed: 1.4, beast: true },
];

const CLIP_MAP = { // per intent, first match wins; honest gesture-talk
  idle: [/^Idle(_B|_Combat)?$/i, /^parado$/i, /^idle$/i, /^clip$/i, /^movement$/i],
  walk: [/^Walking_A$/i, /^andar$/i, /^walk$/i, /^clip$/i, /^movement$/i],
  talk: [/^Cheer$/i, /^acenar$/i, /^apontar$/i, /^Taunt$/i, /^Interact$/i, /^comemorar$/i],
  work: [/^empurrar$/i, /^PickUp$/i, /^Use_Item$/i, /^attack$/i, /^Interact$/i, /^Spellcasting$/i],
};
const HIDE_VARIANTS = /Offhand|2H_|Mug|Spellbook_open|_open$/i; // dup weapons
const MEASURE_SKIP = /wand|staff|axe|sword|shield|book|mug|crossbow|knife|dagger|quiver|arrow/i;

export function installCharactersCitywide({ THREE, scene, camera, player } = {}) {
  if (!THREE || !scene) return { audit: () => ({ error: 'no scene' }), cast: CAST };
  if (typeof window !== 'undefined' && window.__charactersCitywide) return window.__charactersCitywide;
  const MAX_ALIVE = 40, SPAWN_R = 320, DISPOSE_R = 420, STAGGER_MS = 900;
  const assetBase = new URL('../assets/', import.meta.url).href;
  const group = new THREE.Group(); group.name = 'characters-citywide-dec31'; scene.add(group);
  const alive = new Map();       // cast index -> body
  const cache = new Map();       // rig -> Promise<gltf>
  const stats = { spawned: 0, disposed: 0, failed: 0, procedural: 0, loads: 0 };
  let loaderP = null, queueBusy = false, started = false;
  const box = new THREE.Box3(), tmpBox = new THREE.Box3(), size = new THREE.Vector3();

  const getLoader = () => loaderP ||= Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/utils/SkeletonUtils.js'),
  ]).then(([a, b]) => ({ loader: new a.GLTFLoader(), SkeletonUtils: b }));
  function loadRig(rig) {
    if (!cache.has(rig)) {
      stats.loads++;
      cache.set(rig, getLoader().then(({ loader }) => loader.loadAsync(assetBase + 'rigs/' + rig + '.glb')));
      if (cache.size > 28) { // evict a rig with no alive body (frees its GLB)
        for (const k of cache.keys()) {
          if (k !== rig && ![...alive.values()].some(b => b.entry.rig === k)) { cache.delete(k); break; }
        }
      }
    }
    return cache.get(rig);
  }
  function measure(root) { // body only — weapons/books don't inflate height
    box.makeEmpty();
    root.traverse(o => {
      if (o.isMesh && o.visible && !MEASURE_SKIP.test(o.name || '')) {
        tmpBox.setFromObject(o); box.union(tmpBox);
      }
    });
    if (box.isEmpty()) box.setFromObject(root);
    box.getSize(size); return { h: size.y, w: Math.max(size.x, size.z), minY: box.min.y };
  }
  function label(entry) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 96;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(8,4,16,.82)'; g.beginPath(); g.roundRect(4, 8, 632, 80, 24); g.fill();
    g.strokeStyle = entry.css || '#fff'; g.lineWidth = 5; g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '800 34px system-ui,sans-serif';
    g.fillText(entry.name.slice(0, 42), 320, 60, 600);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    sp.scale.set(3.4, 0.51, 1); sp.position.y = entry.h + 0.55; return sp;
  }
  function pickClip(anims, intent) {
    for (const re of CLIP_MAP[intent] || CLIP_MAP.idle) {
      const c = anims.find(a => re.test(a.name)); if (c) return c;
    }
    return null;
  }
  async function spawn(i) {
    const entry = CAST[i];
    try {
      const [gltf, { SkeletonUtils }] = await Promise.all([loadRig(entry.rig), getLoader()]);
      if (alive.has(i) || alive.size >= MAX_ALIVE) return;
      const root = SkeletonUtils.clone(gltf.scene);
      root.name = 'citywide-' + entry.rig + '-' + i;
      root.traverse(o => {
        if (HIDE_VARIANTS.test(o.name || '')) o.visible = false;
        if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; }
      });
      const m = measure(root);
      if (!isFinite(m.h) || m.h <= 0) throw new Error('bad bbox ' + entry.rig);
      let s = entry.h / m.h;
      if (m.w * s > 3.4) s = 3.4 / m.w;              // width cap: no giants
      root.scale.multiplyScalar(s);
      const m2 = measure(root);
      const holder = new THREE.Group();
      holder.position.set(entry.x, entry.y || 0, entry.z);
      root.position.y = -m2.minY;                     // feet grounded
      holder.add(root);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.72, 28),
        new THREE.MeshBasicMaterial({ color: entry.color, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; holder.add(ring);
      const spr = label(entry); holder.add(spr);
      holder.userData.__rigNormalized = { rigId: entry.rig, from: +m.h.toFixed(2), to: entry.h, name: entry.name };
      group.add(holder);
      const mixer = new THREE.AnimationMixer(root);
      const clip = pickClip(gltf.animations || [], entry.clip);
      let procedural = false;
      if (clip) mixer.clipAction(clip).play();
      else { procedural = true; stats.procedural++; } // labeled fallback
      alive.set(i, { entry, holder, root, mixer, clip: clip ? clip.name : null, procedural,
        phase: i * 1.37, home: [entry.x, entry.z], measuredH: +(m.h * s).toFixed(2) });
      stats.spawned++;
    } catch (e) { stats.failed++; console.warn('characters-citywide', entry.rig, e && e.message); }
  }
  function dispose(i) {
    const b = alive.get(i); if (!b) return;
    b.mixer.stopAllAction(); group.remove(b.holder);
    b.holder.traverse(o => { // free label/ring only; GLB geo stays cached
      if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); }
      if (o.geometry && o.geometry.type === 'RingGeometry') { o.geometry.dispose(); o.material.dispose(); }
    });
    alive.delete(i); stats.disposed++;
  }
  const playerPos = () => (player && player.position) || (camera && camera.position) || { x: 0, z: 165 };
  function pump() { // nearest-first, 1 GLB per 900ms on idle
    if (queueBusy) return;
    const p = playerPos();
    const want = CAST.map((e, i) => ({ i, d: Math.hypot(e.x - p.x, e.z - p.z) }))
      .filter(w => !alive.has(w.i) && w.d < SPAWN_R && alive.size < MAX_ALIVE)
      .sort((a, b) => a.d - b.d)[0];
    if (!want) return;
    queueBusy = true;
    const go = () => spawn(want.i).finally(() => setTimeout(() => { queueBusy = false; pump(); }, STAGGER_MS));
    if (typeof window !== 'undefined' && window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 50);
  }
  let t = 0, sweepT = 0;
  function step(dt) {
    t += dt; sweepT += dt;
    const p = playerPos();
    for (const b of alive.values()) {
      b.mixer.update(dt);
      const e = b.entry;
      if (b.procedural) { // labeled procedural fallback: bob + sway
        b.root.position.y += Math.sin(t * 2.2 + b.phase) * 0.0009;
        b.root.rotation.z = Math.sin(t * 1.6 + b.phase) * 0.04;
      }
      if (e.patrol) {
        const a = t * (e.speed || 0.8) / e.patrol + b.phase;
        const nx = b.home[0] + Math.cos(a) * e.patrol, nz = b.home[1] + Math.sin(a) * e.patrol;
        b.holder.rotation.y = Math.atan2(nx - b.holder.position.x, nz - b.holder.position.z);
        b.holder.position.x = nx; b.holder.position.z = nz;
      } else if (Math.hypot(p.x - e.x, p.z - e.z) < 7) {
        b.holder.rotation.y = Math.atan2(p.x - e.x, p.z - e.z); // face Pope
      }
    }
    if (sweepT > 2) {
      sweepT = 0;
      for (const [i, b] of [...alive]) {
        if (Math.hypot(b.entry.x - p.x, b.entry.z - p.z) > DISPOSE_R) dispose(i);
      }
      pump();
    }
  }
  function start() {
    if (started) return; started = true;
    const wait = setInterval(() => {
      if (typeof window === 'undefined' || window.__playableApp) { clearInterval(wait); pump(); }
    }, 700);
    setTimeout(() => { clearInterval(wait); pump(); }, 20000);
  }
  if (typeof window !== 'undefined' && window.__cplRegisterTick) window.__cplRegisterTick('characters-citywide', step);
  else if (typeof window !== 'undefined') {
    let last = performance.now();
    (function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; try { step(dt); } catch (e) {} })(performance.now());
  }
  start();
  const api = {
    cast: CAST, scale: SCALE, beastHeights: BEAST_HEIGHTS, group,
    audit: () => ({
      castAssigned: CAST.length, alive: alive.size, maxAlive: MAX_ALIVE,
      ...stats, cacheRigs: cache.size,
      byFaction: CAST.reduce((a, e) => (a[e.faction] = (a[e.faction] || 0) + 1, a), {}),
      bodies: [...alive.values()].map(b => ({ name: b.entry.name, rig: b.entry.rig,
        targetH: b.entry.h, measuredH: b.measuredH, clip: b.clip, procedural: b.procedural })),
    }),
  };
  if (typeof window !== 'undefined') window.__charactersCitywide = api;
  return api;
}
export default installCharactersCitywide;
