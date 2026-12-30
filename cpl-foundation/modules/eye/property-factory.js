// Eye module: property-factory — buy the building, make the plushies.
// Why: Pope Dec 29-30 — walk into/purchase/customize buildings, buy
//   furniture/plushies/padding, real plushie factories, customize
//   apartment, make money first, build/place buildings. turf-ledger
//   owns streets, crew-ledger pays people, ammo-supply prices war —
//   but no building could be bought, furnished, or produce anything.
//   Money had nowhere to become a place, and plushies appeared free.
// Research 2026-12-30 patterns only (no code copied):
//  - Tycoon chain: stations produce on a cycle into a buffer, a
//    carrier/sale point drains it, the BOTTLENECK is the decision —
//    upgrade the slowest link and the bottleneck moves. Managers
//    automate a station; offline earnings capped (8h in one study).
//  - SimCity BuildIt: factories make raw materials on timers with
//    limited slots, stores craft goods from them one queue at a
//    time, homes ask for a shopping list — queue planning is play.
//  - Tycoon kits: place stations on build spots, upgrade/sell/
//    replace them, decor+comfort raise appeal/reputation, rent +
//    wages + daily report; higher price = fewer buyers.
//  - Cloned KirbyPaint/refactory (GPL, sparse src, factory-study/
//    read-only, nothing run/copied): miner placed ON a node runs a
//    timed cycle then stops (light off), smelter converts inventory
//    items into valuables, vendor sells, smelter placement permanent,
//    refuel as separate consumable. Lesson: conversion needs input
//    stock + fuel + time, never instant value from nothing.
// Compared vs us: field ahead 3D placement UI/conveyors/offline sim.
//   Ours ahead: one seam fusing purchase quote + furnishing grid
//   (door clearance) + appeal + factory bottleneck + stockpile raid
//   exposure into crew/turf/ammo economy, quotes REPORT only.
// Design: sim-only. Caller owns treasury/bodies/rendering; quotes
//   REPORT only — never move money. Deterministic, no RNG inside
//   (caller passes roll for defects/raid). Grid is caller units.

export const BUILDINGS = {
  apartment: { price: 4000, upkeep: 40, w: 6, d: 5, slots: 0, storage: 20, tier: 1 },
  storefront:{ price: 9000, upkeep: 90, w: 8, d: 6, slots: 1, storage: 60, tier: 1 },
  workshop:  { price: 15000, upkeep: 140, w: 10, d: 8, slots: 3, storage: 150, tier: 2 },
  factory:   { price: 40000, upkeep: 380, w: 16, d: 12, slots: 6, storage: 500, tier: 3 },
};
// Plushie recipes: materials in -> one finished piece out.
// Prices echo Betty Plush tiers (entry keychain..flagship set piece).
export const RECIPES = {
  keychain: { cloth: 1, stuffing: 1, cycleSec: 60,  sell: 30,  tier: 1 },
  plushie:  { cloth: 3, stuffing: 4, cycleSec: 300, sell: 120, tier: 1 },
  purse:    { cloth: 4, stuffing: 2, cycleSec: 420, sell: 240, tier: 2 },
  bookbag:  { cloth: 5, stuffing: 3, cycleSec: 480, sell: 195, tier: 2 },
};
export const MATERIAL_PRICE = { cloth: 4, stuffing: 3 };
export const FURNITURE = {
  shelf:   { price: 120, w: 2, d: 1, appeal: 3, storage: 10 },
  counter: { price: 200, w: 3, d: 1, appeal: 2, storage: 0 },
  sofa:    { price: 350, w: 3, d: 1, appeal: 5, storage: 0 },
  padding: { price: 90,  w: 2, d: 2, appeal: 4, storage: 0 },
  sign:    { price: 500, w: 1, d: 1, appeal: 8, storage: 0 },
  vault:   { price: 1500,w: 2, d: 2, appeal: 0, storage: 40 },
};
const CUSTOMIZE = { paint: 150, floor: 300, wallpaper: 250, neon: 600 };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function quotePurchase(kind, treasury, { turfOwned = false } = {}) {
  const b = BUILDINGS[kind];
  if (!b) return { ok: false, reason: 'unknown-building' };
  const discount = turfOwned ? 0.1 : 0; // own the street, cheaper door
  const price = Math.round(b.price * (1 - discount));
  const reserve = b.upkeep * 4; // never buy broke: 4 cycles upkeep held
  return { ok: treasury >= price + reserve, kind, price, discount,
    upkeep: b.upkeep, reserveNeeded: reserve,
    shortBy: Math.max(0, price + reserve - treasury),
    reason: treasury >= price + reserve ? 'affordable' : 'would-buy-broke' };
}

export function makeProperty(kind, id) {
  const b = BUILDINGS[kind];
  if (!b) return null;
  return { id, kind, w: b.w, d: b.d, slots: b.slots, upkeep: b.upkeep,
    storageCap: b.storage, furniture: [], custom: [], appeal: 0,
    stock: { cloth: 0, stuffing: 0 }, finished: {}, queue: [],
    workers: 0, produced: 0, defects: 0, signals: [] };
}
const storageUsed = p => Object.values(p.stock).reduce((a, n) => a + n, 0)
  + Object.values(p.finished).reduce((a, n) => a + n, 0);
export function storageCapOf(p) {
  return p.storageCap + p.furniture.reduce((a, f) => a + (FURNITURE[f.kind]?.storage || 0), 0);
}

// Place furniture on the floor grid. Door cell (0, d-1) + its inner
// neighbour stay clear forever — a furnished room you cannot enter
// is the classic placement bug. Overlap/out-of-bounds refused.
export function placeFurniture(p, kind, x, y) {
  const f = FURNITURE[kind];
  if (!f) return { ok: false, reason: 'unknown-furniture' };
  if (x < 0 || y < 0 || x + f.w > p.w || y + f.d > p.d)
    return { ok: false, reason: 'out-of-bounds' };
  const door = [{ x: 0, y: p.d - 1 }, { x: 0, y: p.d - 2 }];
  const cells = [];
  for (let i = 0; i < f.w; i++) for (let j = 0; j < f.d; j++) cells.push({ x: x + i, y: y + j });
  if (cells.some(c => door.some(d0 => d0.x === c.x && d0.y === c.y)))
    return { ok: false, reason: 'blocks-door' };
  const taken = new Set();
  for (const g of p.furniture) {
    const gf = FURNITURE[g.kind];
    for (let i = 0; i < gf.w; i++) for (let j = 0; j < gf.d; j++) taken.add((g.x + i) + ',' + (g.y + j));
  }
  if (cells.some(c => taken.has(c.x + ',' + c.y))) return { ok: false, reason: 'overlap' };
  p.furniture.push({ kind, x, y });
  p.appeal += f.appeal;
  return { ok: true, price: f.price, appeal: p.appeal, storageCap: storageCapOf(p) };
}

export function quoteCustomize(p, what) {
  if (!(what in CUSTOMIZE)) return { ok: false, reason: 'unknown-customize' };
  if (p.custom.includes(what)) return { ok: false, reason: 'already-done' };
  return { ok: true, what, price: CUSTOMIZE[what], appealGain: what === 'neon' ? 10 : 4 };
}
export function applyCustomize(p, what) {
  const q = quoteCustomize(p, what);
  if (!q.ok) return q;
  p.custom.push(what); p.appeal += q.appealGain;
  return { ok: true, appeal: p.appeal };
}

// Appeal -> footfall multiplier for the shop/mall seam. Diminishing:
// first sign matters most, tenth sofa barely. Cap keeps decor from
// printing money (anti money-machine, same law as turf daily cap).
export function footfallMult(p) {
  return Math.round((1 + 0.6 * (1 - Math.exp(-p.appeal / 25))) * 1000) / 1000;
}

// Queue production. Materials reserved at queue time (not completion)
// so two stations cannot promise the same cloth. Queue capped by
// slots*4; recipe tier gated by building tier; storage must hold it.
export function queueProduction(p, recipe, qty = 1) {
  const r = RECIPES[recipe];
  if (!r) return { ok: false, reason: 'unknown-recipe' };
  if (p.slots === 0) return { ok: false, reason: 'no-production-slots' };
  if (r.tier > BUILDINGS[p.kind].tier) return { ok: false, reason: 'building-tier-too-low' };
  const n = Math.max(1, Math.floor(qty));
  if (p.queue.length + n > p.slots * 4) return { ok: false, reason: 'queue-full' };
  if (p.stock.cloth < r.cloth * n || p.stock.stuffing < r.stuffing * n)
    return { ok: false, reason: 'not-enough-materials',
      need: { cloth: r.cloth * n, stuffing: r.stuffing * n }, have: { ...p.stock } };
  if (storageUsed(p) + n > storageCapOf(p)) return { ok: false, reason: 'storage-full' };
  p.stock.cloth -= r.cloth * n; p.stock.stuffing -= r.stuffing * n;
  for (let i = 0; i < n; i++) p.queue.push({ recipe, progress: 0 });
  return { ok: true, queued: n, queueLength: p.queue.length };
}

export function quoteMaterials(recipe, qty = 1) {
  const r = RECIPES[recipe];
  if (!r) return { ok: false, reason: 'unknown-recipe' };
  const n = Math.max(1, Math.floor(qty));
  const cost = n * (r.cloth * MATERIAL_PRICE.cloth + r.stuffing * MATERIAL_PRICE.stuffing);
  return { ok: true, recipe, qty: n, cost, revenue: r.sell * n,
    margin: r.sell * n - cost, marginPct: Math.round((1 - cost / (r.sell * n)) * 100) };
}
export function addStock(p, material, qty) {
  if (!(material in MATERIAL_PRICE)) return { ok: false, reason: 'unknown-material' };
  const room = storageCapOf(p) - storageUsed(p);
  const added = clamp(Math.floor(qty), 0, Math.max(0, room));
  p.stock[material] += added;
  return { ok: added > 0, added, refused: Math.floor(qty) - added };
}

// Advance production dt seconds. Workers are the carrier link:
// effective stations = min(slots, workers); zero workers = queue
// waits (manager/automation is crew-ledger's hire, not magic).
// Skill 0..1 cuts defect rate; caller roll decides each defect.
export function tickProduction(p, dt, { skill = 0.5, roll = () => 1 } = {}) {
  const stations = Math.min(p.slots, p.workers);
  if (stations === 0 || p.queue.length === 0)
    return { completed: [], stations, bottleneck: stations === 0 ? 'no-workers' : 'queue-empty' };
  let budget = dt * stations; // station-seconds this tick
  const completed = [];
  while (budget > 0 && p.queue.length) {
    const job = p.queue[0], r = RECIPES[job.recipe];
    const need = r.cycleSec - job.progress;
    const spend = Math.min(budget, need);
    job.progress += spend; budget -= spend;
    if (job.progress >= r.cycleSec) {
      p.queue.shift();
      const defectRate = 0.15 * (1 - clamp(skill, 0, 1));
      if (roll() < defectRate) { p.defects++; completed.push({ recipe: job.recipe, defect: true }); }
      else {
        p.finished[job.recipe] = (p.finished[job.recipe] || 0) + 1;
        p.produced++; completed.push({ recipe: job.recipe, defect: false });
      }
    }
  }
  return { completed, stations, bottleneck: bottleneckOf(p) };
}

// Name the slowest link so the player knows what to upgrade next.
export function bottleneckOf(p) {
  if (p.slots === 0) return 'no-slots';
  if (p.workers === 0) return 'no-workers';
  if (p.workers < p.slots) return 'workers';
  if (p.queue.length === 0) return 'materials-or-orders';
  if (storageUsed(p) >= storageCapOf(p) * 0.9) return 'storage';
  return 'stations';
}
export function upgradeQuote(p, what) {
  // Exponential-ish station cost; worker cost is crew-ledger's wage.
  if (what === 'station') return { ok: true, what, price: 800 * (p.slots + 1) ** 2 / 2, effect: 'slots+1' };
  if (what === 'storage') return { ok: true, what, price: 400, effect: 'storage+50' };
  return { ok: false, reason: 'unknown-upgrade' };
}

// Stockpile = target. Finished goods + materials on site, discounted
// by vault presence, raised by turf heat (faction-heat seam). Same
// law as ammo carryRisk: value sitting still invites robbery.
export function raidExposure(p, { turfHeat = 0 } = {}) {
  const goods = Object.entries(p.finished)
    .reduce((a, [k, n]) => a + n * RECIPES[k].sell, 0);
  const mats = p.stock.cloth * MATERIAL_PRICE.cloth + p.stock.stuffing * MATERIAL_PRICE.stuffing;
  const vaults = p.furniture.filter(f => f.kind === 'vault').length;
  const value = goods + mats;
  const risk = clamp((value / 10000) * (1 + clamp(turfHeat, 0, 3) * 0.4) / (1 + vaults), 0, 1);
  return { value, risk: Math.round(risk * 1000) / 1000,
    verdict: risk >= 0.6 ? 'walking-target' : risk >= 0.3 ? 'worth-raiding' : 'not-worth-it' };
}

// One-cycle P&L report: upkeep + wages (caller passes crew wage bill)
// vs finished-goods value ready to sell. Report only, moves nothing.
export function cycleReport(p, { wageBill = 0 } = {}) {
  const goodsValue = Object.entries(p.finished)
    .reduce((a, [k, n]) => a + n * RECIPES[k].sell, 0);
  const costs = p.upkeep + wageBill;
  return { goodsValue, upkeep: p.upkeep, wageBill, costs,
    net: goodsValue - costs, coversCosts: goodsValue >= costs,
    appeal: p.appeal, footfallMult: footfallMult(p),
    bottleneck: bottleneckOf(p), queueLength: p.queue.length };
}

export function validate(p) {
  const errors = [];
  if (storageUsed(p) > storageCapOf(p)) errors.push('storage-over-cap');
  if (p.queue.length > p.slots * 4) errors.push('queue-over-cap');
  if (p.stock.cloth < 0 || p.stock.stuffing < 0) errors.push('negative-stock');
  const seen = new Set();
  for (const f of p.furniture) {
    const key = f.x + ',' + f.y;
    if (seen.has(key)) errors.push('furniture-overlap:' + key);
    seen.add(key);
  }
  return { ok: errors.length === 0, errors };
}
