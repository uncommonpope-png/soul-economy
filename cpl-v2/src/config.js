// Pink Cloud V2 — Single Source of Truth (Scale, All 19 Verified Weapons, Wallet, Save)
// Zero legacy imports from cpl-foundation/modules/.

export const ASSETS = '../cpl-foundation/assets/';

// Phase 3: Single metre-true scale law (1 unit = 1 m)
export const SC = Object.freeze({
  human: 1.78,
  door: 2.1,
  shop: 3.6,
  story: 3.2,
  sidewalk: 2.2,
  lane: 3.5,
  counter: 0.95,
});

// Phase 6 & 41: Single Weapon Truth Table — all 19 real GLBs verified axis='x', sign=+1
export const WEAPONS = Object.freeze([
  { id: 'glock',      file: 'guns/glock.glb',      name: 'GLOCK 19',   cat: 'pistol',  price: 350,  mag: 17, res: 85,  rpm: 460, dmg: 28, kick: 0.011, auto: false, axis: 'x', sign: 1, foreFrac: 0.16, pellets: 1 },
  { id: 'beretta',    file: 'guns/beretta.glb',    name: 'BERETTA 92', cat: 'pistol',  price: 380,  mag: 15, res: 75,  rpm: 430, dmg: 30, kick: 0.012, auto: false, axis: 'x', sign: 1, foreFrac: 0.16, pellets: 1 },
  { id: 'mp5',        file: 'guns/mp5.glb',        name: 'MP5',        cat: 'smg',     price: 900,  mag: 30, res: 150, rpm: 800, dmg: 22, kick: 0.009, auto: true,  axis: 'x', sign: 1, foreFrac: 0.24, pellets: 1 },
  { id: 'shotgun',    file: 'guns/shotgun.glb',    name: 'SHOTGUN',    cat: 'shotgun', price: 1100, mag: 8,  res: 40,  rpm: 85,  dmg: 14, kick: 0.048, auto: false, axis: 'x', sign: 1, foreFrac: 0.22, pellets: 8 },
  { id: 'gold-1911',  file: 'guns/gold-1911.glb',  name: 'GOLD 1911',  cat: 'pistol',  price: 750,  mag: 8,  res: 56,  rpm: 360, dmg: 42, kick: 0.016, auto: false, axis: 'x', sign: 1, foreFrac: 0.15, pellets: 1 },
  { id: 'revolver',   file: 'guns/revolver.glb',   name: 'REVOLVER',   cat: 'pistol',  price: 600,  mag: 6,  res: 42,  rpm: 200, dmg: 65, kick: 0.028, auto: false, axis: 'x', sign: 1, foreFrac: 0.14, pellets: 1 },
  { id: 'tec9',       file: 'guns/tec9.glb',       name: 'TEC-9',      cat: 'smg',     price: 650,  mag: 32, res: 160, rpm: 920, dmg: 18, kick: 0.012, auto: true,  axis: 'x', sign: 1, foreFrac: 0.20, pellets: 1 },
  { id: 'uzi',        file: 'guns/uzi.glb',        name: 'UZI',        cat: 'smg',     price: 720,  mag: 32, res: 160, rpm: 950, dmg: 17, kick: 0.011, auto: true,  axis: 'x', sign: 1, foreFrac: 0.18, pellets: 1 },
  { id: 'vector',     file: 'guns/vector.glb',     name: 'VECTOR',     cat: 'smg',     price: 1250, mag: 25, res: 150, rpm: 1100,dmg: 19, kick: 0.006, auto: true,  axis: 'x', sign: 1, foreFrac: 0.22, pellets: 1 },
  { id: 'mp7',        file: 'guns/mp7.glb',        name: 'MP7',        cat: 'smg',     price: 1050, mag: 40, res: 160, rpm: 900, dmg: 19, kick: 0.008, auto: true,  axis: 'x', sign: 1, foreFrac: 0.22, pellets: 1 },
  { id: 'p90',        file: 'guns/p90.glb',        name: 'P90',        cat: 'smg',     price: 1350, mag: 50, res: 200, rpm: 880, dmg: 20, kick: 0.008, auto: true,  axis: 'x', sign: 1, foreFrac: 0.24, pellets: 1 },
  { id: 'thompson',   file: 'guns/thompson.glb',   name: 'THOMPSON',   cat: 'smg',     price: 1150, mag: 50, res: 150, rpm: 700, dmg: 24, kick: 0.013, auto: true,  axis: 'x', sign: 1, foreFrac: 0.26, pellets: 1 },
  { id: 'scar',       file: 'guns/scar.glb',       name: 'SCAR-H',     cat: 'rifle',   price: 1900, mag: 20, res: 120, rpm: 600, dmg: 38, kick: 0.018, auto: true,  axis: 'x', sign: 1, foreFrac: 0.25, pellets: 1 },
  { id: 'fal',        file: 'guns/fal.glb',        name: 'FAL',        cat: 'rifle',   price: 1750, mag: 20, res: 100, rpm: 500, dmg: 44, kick: 0.020, auto: false, axis: 'x', sign: 1, foreFrac: 0.25, pellets: 1 },
  { id: 'aa12',       file: 'guns/aa12.glb',       name: 'AA-12',      cat: 'shotgun', price: 2200, mag: 20, res: 80,  rpm: 300, dmg: 12, kick: 0.032, auto: true,  axis: 'x', sign: 1, foreFrac: 0.24, pellets: 6 },
  { id: 'lmg',        file: 'guns/lmg.glb',        name: 'LMG',        cat: 'heavy',   price: 2600, mag: 100,res: 300, rpm: 650, dmg: 28, kick: 0.015, auto: true,  axis: 'x', sign: 1, foreFrac: 0.25, pellets: 1 },
  { id: 'barrett-50', file: 'guns/barrett-50.glb', name: 'BARRETT .50',cat: 'sniper',  price: 3400, mag: 10, res: 40,  rpm: 90,  dmg: 140,kick: 0.055, auto: false, axis: 'x', sign: 1, foreFrac: 0.28, pellets: 1 },
  { id: 'minigun',    file: 'guns/minigun.glb',    name: 'MINIGUN',    cat: 'heavy',   price: 4500, mag: 200,res: 400, rpm: 1400,dmg: 18, kick: 0.008, auto: true,  axis: 'x', sign: 1, foreFrac: 0.24, pellets: 1 },
  { id: 'rpg7',       file: 'guns/rpg7.glb',       name: 'RPG-7',      cat: 'heavy',   price: 5000, mag: 1,  res: 5,   rpm: 30,  dmg: 250,kick: 0.075, auto: false, axis: 'x', sign: 1, foreFrac: 0.22, pellets: 1 },
]);

// Phase 5 & 7: Single Save Truth + Wallet Ledger
const SAVE_KEY = 'cpl_v2_save_v1';

function defaultState() {
  const ammo = {};
  for (const w of WEAPONS) ammo[w.id] = { mag: w.mag, res: w.res };
  return {
    version: 1,
    cash: 222,
    mat: 120,
    turfPct: 15,
    hp: 100,
    maxHp: 100,
    xp: 0,
    level: 1,
    equipped: 0,
    owned: ['glock'],
    turfBonus: false,
    jobs: { bounty: 0, haul: 0 },
    boardPurse: 135,
    routePurse: 360,
    ammo,
    receipts: [],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return defaultState();
    const def = defaultState();
    const merged = { ...def, ...parsed, ammo: { ...def.ammo, ...(parsed.ammo || {}) } };
    if (!Array.isArray(merged.owned) || merged.owned.length === 0) merged.owned = ['glock'];
    const held = WEAPONS[merged.equipped || 0];
    if (held && !merged.owned.includes(held.id)) merged.owned.push(held.id);
    merged.jobs = { bounty: 0, haul: 0, ...(parsed.jobs || {}) };
    merged.turfBonus = !!merged.turfBonus;
    if (merged.routePurse === undefined) merged.routePurse = 360;
    if (merged.boardPurse === undefined) merged.boardPurse = 135;
    return merged;
  } catch (err) {
    console.warn('cpl-v2 save load failed', err);
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 1,
      cash: state.cash,
      mat: state.mat ?? 120,
      turfPct: state.turfPct ?? 15,
      hp: state.hp,
      maxHp: state.maxHp,
      xp: state.xp,
      level: state.level,
      equipped: state.equipped,
      owned: state.owned || ['glock'],
      turfBonus: !!state.turfBonus,
      jobs: state.jobs || { bounty: 0, haul: 0 },
      boardPurse: state.boardPurse ?? 135,
      routePurse: state.routePurse ?? 360,
      ammo: state.ammo,
      receipts: state.receipts.slice(-40),
    }));
  } catch (err) {
    console.warn('cpl-v2 save write failed', err);
  }
}

export function addReceipt(state, delta, reason) {
  state.cash = Math.max(0, state.cash + delta);
  state.receipts.push({ t: Date.now(), delta, reason, bal: state.cash });
  if (state.receipts.length > 40) state.receipts.shift();
  saveState(state);
}
