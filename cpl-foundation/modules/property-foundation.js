// modules/property-foundation.js — Surgeon tick 2026-12-30 12:18 CST
// (foundation only, CPL untouched): Eye property-factory into CPL
// foundation. Exact module byte-copied modules/eye/property-factory.js
// (cmp-verified, own suite 36/36 PASS). Pope law: walk into / purchase /
// customize buildings, real plushie factories, make money first.
// Buy apartment/storefront/workshop/factory with gun-store cash
// (reserve law: never buy broke, turf-owned street = 10% off),
// furnish on the floor grid (door cell stays clear), customize once
// each, buy cloth/stuffing, queue recipes (materials reserved at
// queue time, tier-gated), crew roster = workers (no workers, no
// output), finished pieces collect into market-ledger stock to sell,
// upkeep charged every 600s, raid exposure on stockpiles. Signals
// feed window.__property.feed + bark-director. Pauses in blueprint.
// Honest limits: no property seeded free, in-world building bodies /
// placement UI owed (sim + economy wired, bodies are their own
// piece), worker assignment is a count capped by crew roster, not
// bodies walking to stations. Pope grade owed.
import { BUILDINGS, RECIPES, MATERIAL_PRICE, FURNITURE, quotePurchase,
  makeProperty, placeFurniture, quoteCustomize, applyCustomize,
  footfallMult, queueProduction, quoteMaterials, addStock,
  tickProduction, bottleneckOf, upgradeQuote, raidExposure,
  cycleReport, storageCapOf, validate } from './eye/property-factory.js';

export function createPropertyFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const getCrewCount = opts.getCrewCount || (() => null);
  const getMarket = opts.getMarket || (() => null);
  const onSignal = opts.onSignal || null;
  const cycleSeconds = opts.cycleSeconds || 600;
  const properties = new Map();
  const feed = [];
  const note = (type, data = {}) => { feed.unshift({ type, ...data });
    if (onSignal && data.bark) onSignal({ speaker: 'pink-property',
      lineId: data.bark, priority: 2, dist: 0, signal: { type, ...data } }); };
  const charge = amount => {
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    if (amount > cash) return { ok: false, why: 'cannot afford', amount, cash };
    if (!addCash(-amount)) return { ok: false, why: 'charge-failed' };
    return { ok: true, cashAfter: getCash() };
  };
  const get = id => properties.get(id) || null;

  function buy(kind, id, o = {}) {
    if (properties.has(id)) return { ok: false, why: 'id-taken', id };
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    const q = quotePurchase(kind, cash, o);
    if (!q.ok) return { ok: false, ...q };
    const paid = charge(q.price);
    if (!paid.ok) return paid;
    const p = makeProperty(kind, id);
    properties.set(id, p);
    note('buy', { id, kind, price: q.price, bark: 'property-bought' });
    return { ok: true, ...q, cashAfter: paid.cashAfter, property: p };
  }
  function furnish(id, kind, x, y) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    // Quote first by trial on a clone so a refused charge never leaves
    // furniture placed for free (exact module mutates on success).
    const trial = JSON.parse(JSON.stringify(p));
    const t = placeFurniture(trial, kind, x, y);
    if (!t.ok) return t;
    const paid = charge(t.price);
    if (!paid.ok) return paid;
    const r = placeFurniture(p, kind, x, y);
    note('furnish', { id, kind, price: t.price, appeal: p.appeal });
    return { ...r, cashAfter: paid.cashAfter };
  }
  function customize(id, what) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    const q = quoteCustomize(p, what);
    if (!q.ok) return q;
    const paid = charge(q.price);
    if (!paid.ok) return paid;
    const r = applyCustomize(p, what);
    note('customize', { id, what, price: q.price, appeal: p.appeal });
    return { ...r, cashAfter: paid.cashAfter };
  }
  function buyMaterials(id, material, qty) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    if (!(material in MATERIAL_PRICE)) return { ok: false, why: 'unknown-material' };
    const n = Math.max(0, Math.floor(qty));
    const cost = n * MATERIAL_PRICE[material];
    const paid = charge(cost);
    if (!paid.ok) return paid;
    const r = addStock(p, material, n);
    if (r.refused > 0) addCash(r.refused * MATERIAL_PRICE[material]); // refund overflow
    note('materials', { id, material, added: r.added, refused: r.refused, cost });
    return { ...r, cost, cashAfter: getCash(), stock: { ...p.stock } };
  }
  function assignWorkers(id, n) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    const crew = getCrewCount();
    const assignedElsewhere = [...properties.values()]
      .filter(q => q !== p).reduce((s, q) => s + q.workers, 0);
    let want = Math.max(0, Math.floor(n));
    if (typeof crew === 'number')
      want = Math.min(want, Math.max(0, crew - assignedElsewhere));
    p.workers = want;
    note('workers', { id, workers: p.workers, crew });
    return { ok: true, workers: p.workers, crew,
             bottleneck: bottleneckOf(p) };
  }
  function queue(id, recipe, qty = 1) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    const r = queueProduction(p, recipe, qty);
    if (r.ok) note('queue', { id, recipe, queued: r.queued });
    return r;
  }
  // Finished pieces -> market-ledger stock: the factory stock seam
  // market-foundation left owed. Recipe ids = market GOODS ids.
  function collectToMarket(id) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    const market = getMarket();
    if (!market || !market.stock) return { ok: false, why: 'market-not-up' };
    const moved = {};
    for (const [recipe, n] of Object.entries(p.finished)) {
      if (n > 0 && recipe in market.stock) {
        market.stock[recipe] += n; moved[recipe] = n; p.finished[recipe] = 0;
      }
    }
    note('collect', { id, moved, bark: 'factory-collected' });
    return { ok: true, moved, marketStock: { ...market.stock } };
  }
  function upgrade(id, what) {
    const p = get(id); if (!p) return { ok: false, why: 'no-property', id };
    const q = upgradeQuote(p, what);
    if (!q.ok) return q;
    const paid = charge(q.price);
    if (!paid.ok) return paid;
    if (what === 'station') p.slots += 1;
    if (what === 'storage') p.storageCap += 50;
    note('upgrade', { id, what, price: q.price, slots: p.slots });
    return { ok: true, ...q, slots: p.slots, storageCap: storageCapOf(p),
             cashAfter: paid.cashAfter };
  }

  let clock = 0;
  function tick(dt, o = {}) {
    const events = [];
    for (const p of properties.values()) {
      const r = tickProduction(p, dt,
        { skill: o.skill ?? 0.5, roll: o.roll || Math.random });
      for (const c of r.completed) {
        events.push({ id: p.id, ...c });
        note(c.defect ? 'defect' : 'produced', { id: p.id, recipe: c.recipe,
          bark: c.defect ? 'factory-defect' : null });
      }
    }
    clock += dt;
    if (clock >= cycleSeconds) {
      clock = 0;
      for (const p of properties.values()) {
        const paid = charge(p.upkeep);
        note(paid.ok ? 'upkeep' : 'upkeep-unpaid',
          { id: p.id, upkeep: p.upkeep,
            bark: paid.ok ? null : 'property-upkeep-unpaid' });
        events.push({ id: p.id, upkeep: p.upkeep, paid: paid.ok });
      }
    }
    return events;
  }

  const api = { properties, feed, tick, buy, furnish, customize,
    buyMaterials, assignWorkers, queue, collectToMarket, upgrade,
    catalog: () => ({ buildings: BUILDINGS, recipes: RECIPES,
      materials: MATERIAL_PRICE, furniture: FURNITURE,
      margins: Object.keys(RECIPES).map(r => quoteMaterials(r, 1)) }),
    audit: () => ({ count: properties.size, cash: getCash(),
      properties: [...properties.values()].map(p => ({
        id: p.id, kind: p.kind, slots: p.slots, workers: p.workers,
        appeal: p.appeal, footfallMult: footfallMult(p),
        stock: { ...p.stock }, finished: { ...p.finished },
        queueLength: p.queue.length, produced: p.produced,
        defects: p.defects, bottleneck: bottleneckOf(p),
        raid: raidExposure(p), report: cycleReport(p),
        validate: validate(p) })),
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installPropertyFoundation(opts = {}) {
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createPropertyFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    getCrewCount: () => { const c = window.__crew;
      return c && c.roster ? c.roster().length : null; },
    getMarket: () => window.__market || null,
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('property', e); else console.warn('property', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('property-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__property = api;
  return api;
}
