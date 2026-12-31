// modules/core/world-craft.js — Hand-crafted variation & weight system.
// Kills the "copy machine" look across blocks, characters, and guns using
// deterministic spatial/identity hashing so every district, fighter, and
// weapon feels intentionally placed and distinct with zero external assets.

export function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hashXZ(x, z, salt = 0) {
  const ix = Math.round((Number(x) || 0) * 10);
  const iz = Math.round((Number(z) || 0) * 10);
  let h = (ix * 374761393 + iz * 668265263 + salt * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- 1. District Architectural Moods & Facade Selection ----
export const FACADE_STYLES = ['glass', 'deco', 'brutalist', 'boutique'];

export function pickBuildingCraft(x, z, w, h, d) {
  const seed = hashXZ(x, z, 17);
  const r = seededRng(seed);

  // District mood inferred smoothly from world coords
  let styleWeights = [0.35, 0.25, 0.22, 0.18];
  let districtTint = 0xcfd6ec;
  let emissiveBoost = 0.78;
  const dist = Math.hypot(x, z);
  if (Math.abs(x) < 28 && z > -48 && z < 32) {
    // Pink Cloud / Core
    styleWeights = [0.22, 0.18, 0.10, 0.50];
    districtTint = 0xe8cce0;
    emissiveBoost = 0.92;
  } else if (x > 18 && z < -10) {
    // War Row / gritty east-north
    styleWeights = [0.16, 0.34, 0.38, 0.12];
    districtTint = 0xd2c4b8;
    emissiveBoost = 0.62;
  } else if (z > 32) {
    // Market Row / south boulevard
    styleWeights = [0.20, 0.36, 0.12, 0.32];
    districtTint = 0xe2d5be;
    emissiveBoost = 0.85;
  } else if (dist > 140) {
    // Outer rings / industrial & void edge
    styleWeights = [0.20, 0.20, 0.45, 0.15];
    districtTint = 0xb8c0d4;
    emissiveBoost = 0.55;
  }

  let roll = r();
  let styleIdx = 0;
  for (let i = 0; i < styleWeights.length; i++) {
    roll -= styleWeights[i];
    if (roll <= 0) { styleIdx = i; break; }
  }
  const style = FACADE_STYLES[styleIdx];

  // Physical UV repeat scaled to building dimensions so windows never stretch
  const span = Math.max(w || 6, d || 6);
  const repeatX = Math.max(1, Math.round(span / 8));
  const repeatY = Math.max(1, Math.round((h || 12) / 10));

  // Subtle per-building weathering & reflection variance
  const shade = 0.82 + r() * 0.28; // darker/lighter neighboring structures
  const roughness = style === 'glass' ? 0.32 + r() * 0.18
    : style === 'deco' ? 0.72 + r() * 0.18
    : style === 'brutalist' ? 0.82 + r() * 0.14
    : 0.48 + r() * 0.22;
  const metalness = style === 'glass' ? 0.55 + r() * 0.22
    : style === 'boutique' ? 0.36 + r() * 0.18
    : 0.08 + r() * 0.14;
  const emissiveIntensity = Math.max(0.28, emissiveBoost * (0.65 + r() * 0.6));

  return { style, repeatX, repeatY, districtTint, shade, roughness, metalness, emissiveIntensity, seed };
}

// ---- 2. Character Archetypes (Weight, Silhouette, Stride, HP) ----
export const ARCHETYPES = [
  { id: 'scout',    hMult: 0.92, wMult: 0.92, hpMult: 0.78, speedMult: 1.14, animRate: 1.12, ringOpacity: 0.26 },
  { id: 'street',   hMult: 0.99, wMult: 0.99, hpMult: 1.00, speedMult: 1.00, animRate: 1.00, ringOpacity: 0.30 },
  { id: 'enforcer', hMult: 1.05, wMult: 1.07, hpMult: 1.25, speedMult: 0.92, animRate: 0.94, ringOpacity: 0.34 },
  { id: 'bruiser',  hMult: 1.12, wMult: 1.18, hpMult: 1.55, speedMult: 0.84, animRate: 0.86, ringOpacity: 0.40 },
  { id: 'captain',  hMult: 1.08, wMult: 1.08, hpMult: 1.90, speedMult: 0.96, animRate: 0.95, ringOpacity: 0.52 },
];

export function pickCharacterCraft(seq, factionId = 'receipts', district = 'city', kind = 'fighter') {
  const seed = hashStr(`${factionId}:${district}:${seq}`);
  const r = seededRng(seed);

  let arch = ARCHETYPES[1]; // street default
  if (kind === 'civ') {
    const civH = 0.89 + r() * 0.20;
    const civW = 0.91 + r() * 0.18;
    return {
      archetype: 'civilian',
      heightMult: civH,
      widthMult: civW,
      hpMult: 1.0,
      speedMult: 0.92 + r() * 0.22,
      animRate: 0.92 + r() * 0.20,
      ringOpacity: 0,
      tintHex: 0xeeeeee,
      tintBlend: 0.05 + r() * 0.08,
      gunFinish: 'blued-steel',
      seed,
    };
  }

  const roll = r();
  if (roll < 0.10) arch = ARCHETYPES[4]; // captain (rare!)
  else if (roll < 0.24) arch = ARCHETYPES[3]; // bruiser
  else if (roll < 0.46) arch = ARCHETYPES[2]; // enforcer
  else if (roll < 0.68) arch = ARCHETYPES[0]; // scout
  else arch = ARCHETYPES[1]; // street

  const heightMult = arch.hMult + (r() - 0.5) * 0.07;
  const widthMult = arch.wMult + (r() - 0.5) * 0.07;

  // Subtle fabric/gear tone variation so identical base rigs read as individuals
  const TINTS = [0xf2ece4, 0xd8dce8, 0xe4d4c8, 0xc8d2cc, 0xddd0dc, 0xcbd0dc];
  const tintHex = TINTS[Math.floor(r() * TINTS.length)];
  const tintBlend = 0.08 + r() * 0.14;

  const finishes = arch.id === 'captain'
    ? ['weathered-brass', 'brushed-nickel', 'blued-steel']
    : ['blued-steel', 'matte-polymer', 'desert-cerakote', 'brushed-nickel'];
  const gunFinish = finishes[Math.floor(r() * finishes.length)];

  return {
    archetype: arch.id,
    heightMult,
    widthMult,
    hpMult: arch.hpMult,
    speedMult: arch.speedMult,
    animRate: arch.animRate,
    ringOpacity: arch.ringOpacity,
    tintHex,
    tintBlend,
    gunFinish,
    seed,
  };
}

// ---- 3. Faction & District Weapon Loadouts (No more round-robin copy-paste!) ----
const FACTION_LOADOUTS = {
  police:   ['beretta', 'glock', 'mp5', 'shotgun', 'm4', 'hk416'],
  receipts: ['tec9', 'uzi', 'ak47', 'revolver', 'shotgun', 'fal'],
  teal:     ['vector', 'p90', 'scar', 'svd', 'gold-1911', 'hk416'],
  pink:     ['gold-1911', 'vector', 'm4', 'scar', 'p90'],
  void:     ['lmg', 'scar', 'fal', 'svd', 'shotgun', 'ak47'],
};

export function pickFactionGun(seq, factionId, district = 'city', archetype = 'street') {
  const seed = hashStr(`gun:${factionId}:${district}:${seq}:${archetype}`);
  const r = seededRng(seed);
  const key = FACTION_LOADOUTS[factionId] ? factionId
    : (['War Row', 'Rust Colony'].includes(district) ? 'void' : 'receipts');
  let pool = FACTION_LOADOUTS[key];
  // Captains & bruisers bias toward heavier / signature weapons
  if (archetype === 'captain' || archetype === 'bruiser') {
    const heavy = pool.filter(id => ['shotgun', 'ak47', 'fal', 'scar', 'lmg', 'svd', 'gold-1911'].includes(id));
    if (heavy.length) pool = heavy;
  } else if (archetype === 'scout') {
    const light = pool.filter(id => ['glock', 'beretta', 'tec9', 'uzi', 'mp5', 'vector', 'p90'].includes(id));
    if (light.length) pool = light;
  }
  return pool[Math.floor(r() * pool.length)];
}

// ---- 4. Hand-Crafted Gun Surface Finishes ----
export const GUN_FINISHES = {
  'blued-steel':     { tint: 0x3b4454, blend: 0.24, metalness: 0.78, roughness: 0.34 },
  'brushed-nickel':  { tint: 0xbac4d0, blend: 0.26, metalness: 0.88, roughness: 0.26 },
  'matte-polymer':   { tint: 0x26282e, blend: 0.30, metalness: 0.18, roughness: 0.72 },
  'weathered-brass': { tint: 0xa6834b, blend: 0.28, metalness: 0.72, roughness: 0.40 },
  'desert-cerakote': { tint: 0x8e7c5c, blend: 0.30, metalness: 0.24, roughness: 0.62 },
};

export function applyGunFinish(THREE, gunObj, finishId) {
  if (!gunObj || !finishId || !GUN_FINISHES[finishId]) return;
  const f = GUN_FINISHES[finishId];
  const tintCol = new THREE.Color(f.tint);
  gunObj.traverse(ch => {
    if (!ch.isMesh || !ch.material || !ch.material.isMeshStandardMaterial) return;
    const m = ch.material.clone();
    if (m.color) m.color.lerp(tintCol, f.blend);
    m.metalness = Math.max(0.05, Math.min(0.95, f.metalness));
    m.roughness = Math.max(0.18, Math.min(0.92, f.roughness));
    m.envMapIntensity = 1.25;
    ch.material = m;
  });
}

export function applyCharacterTone(THREE, bodyObj, craft) {
  if (!bodyObj || !craft) return;
  const tintCol = new THREE.Color(craft.tintHex || 0xffffff);
  bodyObj.traverse(ch => {
    if (!ch.isMesh || !ch.material || !ch.material.isMeshStandardMaterial) return;
    const m = ch.material;
    if (m.emissiveIntensity && m.emissiveIntensity > 0.5) return; // keep deliberate neon accents
    const cloned = m.clone();
    if (cloned.color) cloned.color.lerp(tintCol, craft.tintBlend || 0.1);
    // Slight wear/roughness variance so fabrics aren't uniformly shiny plastic
    if (cloned.metalness < 0.45) {
      cloned.roughness = Math.max(0.68, Math.min(0.95, (cloned.roughness || 0.7) + (craft.seed % 17) * 0.008));
    }
    ch.material = cloned;
  });
}
