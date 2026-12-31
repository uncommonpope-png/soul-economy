// modules/stickup-foundation.js — Surgeon tick 2026-12-30 12:38 CST
// (foundation only, CPL untouched): Eye stickup-ledger into CPL
// foundation. Exact module byte-copied modules/eye/stickup-ledger.js
// (cmp-verified, own suite 35/35 PASS). Pope law: make money FIRST,
// market block stores, carrying supplies/merch risks robbery,
// factions fight each other. Crew is priced, turf pays, market
// sells, rivals remember — now money can be TAKEN: robbery targets
// seeded at real foundation places (the five Market Row stores at
// z=49 and each gang's own void-city home, owners = the five gangs,
// colors/outfits/cities/coords unchanged), scout prices expected
// take vs readable risk before committing, clerk complies/stalls/
// flees/resists off the same numbers scout showed, bags fill one at
// a time while the silent-alarm clock runs, breaking off keeps only
// full bags, caught confiscates the dirty cash, per-target +
// per-robber cooldowns and a busy lock settle exactly once, pools
// refill from trade and hardening fades. Crew roles seam: real
// window.__crew roster members fill muscle/lookout/driver/talker
// (skill order) when the caller does not name roles. Loot lands as
// DIRTY cash, never clean: fenceDirty quotes the exact ledger cut
// (heat + alliance attitude toward the fence gang) and only the
// clean remainder credits gun-store cash. Exposure quote prices
// being robbed back while carrying value. Signals feed
// window.__stickup.feed + bark-director. Pauses in blueprint.
// Honest limits: no clerk bodies/hands-up animations/minigames yet
// (sim + economy wired, bodies are their own piece), faction-heat
// and rival-memory signals are recorded in feed — no heat app
// consumes them yet, market fence counter is goods-only so dirty
// cash fences through this adapter's quote, no stickup phone UI
// yet, target pools/owners are adapter seeds Pope can reprice.
// Pope grade owed.
import { TIERS, ROLES, createStickupLedger }
  from './eye/stickup-ledger.js';

// Market Row (modules/market-row.js: ROW_Z=49, XS -56..56) registers
// + each gang's void-city home safe (faction-void-cities.js coords).
export const TARGET_SEEDS = [
  { id: 'market-bapple', place: 'BAPPLE register, Market Row',
    kind: 'register', owner: 'teal', pool: 1100, refillPerTick: 2,
    x: -56, z: 49 },
  { id: 'market-clothes', place: '222 THREADS register, Market Row',
    kind: 'register', owner: 'receipts', pool: 950, refillPerTick: 2,
    x: -28, z: 49 },
  { id: 'market-merch', place: 'BETTY PLUSH register, Market Row',
    kind: 'register', owner: 'pink', pool: 900, refillPerTick: 2,
    x: 0, z: 49 },
  { id: 'market-jewelry', place: '222 JEWELRY safe, Market Row',
    kind: 'safe', owner: 'facets222', pool: 4800, refillPerTick: 4,
    hardening: 1, x: 28, z: 49 },
  { id: 'market-supply', place: 'SOUL SUPPLY register, Market Row',
    kind: 'register', owner: 'police', pool: 1300, refillPerTick: 2,
    x: 56, z: 49 },
  { id: 'home-pink', place: 'Pink Cloud safe, Soul Home',
    kind: 'safe', owner: 'pink', pool: 6500, refillPerTick: 4,
    x: -218, z: -288 },
  { id: 'home-receipts', place: 'Receipts safe, Arena Core',
    kind: 'safe', owner: 'receipts', pool: 7000, refillPerTick: 4,
    hardening: 1, x: -360, z: -21 },
  { id: 'home-teal', place: 'Teal Kings safe, New City',
    kind: 'safe', owner: 'teal', pool: 7500, refillPerTick: 5,
    hardening: 1, x: 313, z: 179 },
  { id: 'home-police', place: 'Police vault, Neon Citadel',
    kind: 'vault', owner: 'police', pool: 14000, refillPerTick: 6,
    hardening: 2, x: 2090, z: 221 },
  { id: 'home-facets222', place: '222 Facets safe, Soul Arena',
    kind: 'safe', owner: 'facets222', pool: 8000, refillPerTick: 5,
    hardening: 1, x: -1048, z: -2792 },
  { id: 'courier-teal', place: 'Teal courier run, Market Row to New City',
    kind: 'courier', owner: 'teal', pool: 1600, refillPerTick: 3,
    x: 28, z: 49 },
];

const ROLE_ORDER = ['muscle', 'lookout', 'driver', 'talker'];
const ATTITUDE_NUM = { allied: 60, friendly: 30, neutral: 0,
  distrustful: -25, hostile: -60 };

export function createStickupFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const getCrewRoster = opts.getCrewRoster || (() => []);
  const getAttitude = opts.getAttitude || (() => 'neutral');
  const hasMarket = opts.hasMarket || (() => false);
  const onSignal = opts.onSignal || null;
  const ledger = createStickupLedger();
  const feed = [];
  let clock = 0, dirty = 0, heat = 0;
  for (const s of TARGET_SEEDS) ledger.addTarget(s);
  const note = (type, data = {}) => { feed.unshift({ type, at: clock, ...data });
    if (onSignal && data.bark) onSignal({ speaker: 'stickup-' + (data.id || 'all'),
      lineId: data.bark, priority: 3, dist: 0, signal: { type, ...data } }); };
  const routeSignals = (id, signals = []) => {
    for (const s of signals) feed.unshift({ type: 'signal', at: clock, id, ...s }); };

  // Real crew seam: hired roster members (skill order) take roles.
  function crewRoles() {
    let roster = [];
    try { roster = getCrewRoster() || []; } catch (e) { roster = []; }
    return [...roster].sort((a, b) => (b.skill || 0) - (a.skill || 0))
      .slice(0, ROLE_ORDER.length)
      .map((m, i) => ({ id: m.id, role: ROLE_ORDER[i], skill: m.skill }));
  }
  const rolesOf = o => o.crew || crewRoles().map(c => c.role);

  function scout(id, o = {}) {
    const s = ledger.scout(id, { ...o, crew: rolesOf(o) });
    if (s.ok) note('scout', { id, bark: s.bark,
      expectedTake: s.expectedTake, complyChance: s.complyChance });
    return { ...s, crew: crewRoles() };
  }
  function start(id, o = {}) {
    const r = ledger.start(id, { ...o, crew: rolesOf(o),
      tick: o.tick ?? clock });
    if (r.ok) { routeSignals(id, r.signals);
      note('start', { id, reaction: r.reaction, bark: r.bark,
        owner: r.owner || (ledger.target(id) || {}).owner }); }
    return r;
  }
  function advance(id, o = {}) {
    const r = ledger.advance(id, o);
    if (r.ok && r.outcome) return settle(id, r); // clean-out/broke-off
    if (r.ok) { routeSignals(id, r.signals);
      if (r.alarmFired) note('alarm', { id, bark: 'stickup:alarm',
        bagsFilled: r.bagsFilled }); }
    return r;
  }
  function settle(id, r) {
    routeSignals(id, r.signals);
    if (r.loot > 0) dirty += r.loot;      // dirty, never clean cash
    if (r.heat) heat += r.heat;
    note('finish', { id, outcome: r.outcome, loot: r.loot, dirty,
      heat: r.heat, owner: r.owner, bark: r.bark });
    return { ...r, dirtyAfter: dirty, heatAfter: heat };
  }
  function finish(id, outcome = 'broke-off', o = {}) {
    const r = ledger.finish(id, outcome, { tick: o.tick ?? clock });
    return r.ok ? settle(id, r) : r;
  }
  // Dirty cash is not money until fenced: exact cut (heat + alliance
  // attitude to the fence gang), clean remainder credits real cash.
  function fenceDirty(amount, o = {}) {
    const amt = amount ?? dirty;
    if (!(amt > 0)) return { ok: false, reason: 'no-dirty-cash', dirty };
    if (amt > dirty) return { ok: false, reason: 'more-than-dirty', dirty };
    const attitude = getAttitude(o.fenceGang || 'teal');
    const q = ledger.fenceQuote(amt, { heat,
      attitude: ATTITUDE_NUM[attitude] ?? 0 });
    if (typeof getCash() !== 'number')
      return { ok: false, why: 'treasury-not-up', quote: q };
    if (!addCash(q.clean)) return { ok: false, why: 'charge-failed' };
    dirty -= amt;
    note('fence', { amount: amt, clean: q.clean, cut: q.cut,
      bark: q.bark, marketUp: hasMarket() });
    return { ...q, attitude, dirtyAfter: dirty, cashAfter: getCash(),
      marketSeam: hasMarket() ? 'market-app-up (goods fence only, ' +
        'dirty counter owed)' : 'market-not-up' };
  }
  function exposure(o = {}) {
    const r = ledger.exposureQuote(o);
    note('exposure', { chance: r.chance, demand: r.demand, bark: r.bark });
    return r;
  }
  function tick(dt) {
    clock += dt;
    ledger.tick(clock, dt);            // pools refill, hardening fades
    heat = Math.max(0, heat - dt * 0.05); // heat cools slowly
    return [];
  }

  const api = { ledger, feed, tick, scout, start, advance, finish,
    fenceDirty, exposure, crewRoles,
    target: id => ledger.target(id),
    targets: () => TARGET_SEEDS.map(s =>
      ({ ...s, ...ledger.target(s.id) })),
    activeJobs: () => ledger.activeJobs(),
    catalog: () => ({ tiers: TIERS, roles: ROLES, seeds: TARGET_SEEDS }),
    audit: () => ({ clock: Math.round(clock), dirty,
      heat: Math.round(heat), cash: getCash(), crew: crewRoles(),
      targets: api.targets().map(t => ({ id: t.id, kind: t.kind,
        owner: t.owner, pool: Math.round(t.pool),
        timesRobbed: t.timesRobbed })),
      activeJobs: ledger.activeJobs().length,
      validate: ledger.validate(), feed: feed.slice(0, 8) }) };
  return api;
}

export function installStickupFoundation(opts = {}) {
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createStickupFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    getCrewRoster: () => { const c = window.__crew;
      return c && c.roster ? c.roster() : []; },
    getAttitude: faction => { const a = window.__alliance;
      if (!a || !a.attitude) return 'neutral';
      try { return a.attitude('pink', faction); } catch (e) { return 'neutral'; } },
    hasMarket: () => !!window.__market,
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('stickup', e); else console.warn('stickup', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('stickup-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__stickup = api;
  return api;
}
