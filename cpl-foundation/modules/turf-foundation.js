// modules/turf-foundation.js — Surgeon tick 2026-12-30 11:58 CST
// (foundation only, CPL untouched): Eye turf-ledger into CPL foundation.
// Exact module byte-copied modules/eye/turf-ledger.js (cmp-verified,
// own suite 40/40 PASS). Pope law: make money FIRST, take/add streets,
// form a faction — streets were decoration, income came from nowhere.
// Now: each gang's own void-city home is its owned turf zone (colors/
// outfits/cities/coords unchanged, from FACTION_VOID_CITIES), neutral
// border streets sit between consecutive homes in a ring so claims/
// takeovers are adjacency-gated, contested turf pays nothing, land
// tax + cluster bonus + daily cap apply, respect feeds recruit cap.
// Player standing in a zone counts as Pink presence for contest tick;
// NPC gang presence bodies are the next seam (honest: none yet).
// Income reports hourly; Pink share credits gun-store cash when the
// store is up, rival shares accrue to adapter treasuries (report
// only in the ledger itself, caller moves money). Pauses in
// blueprint. Pope grade owed.
import { TurfLedger } from './eye/turf-ledger.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

const HOME_TIER = { pink: 1, receipts: 2, teal: 2, police: 3, facets222: 3 };
const HOME_INCOME = { pink: 150, receipts: 220, teal: 220, police: 320, facets222: 400 };

export function installTurfFoundation(opts = {}) {
  const player = opts.player || null;
  const ledger = new TurfLedger({ captureSeconds: 300,
    protectionSeconds: 600, dailyCapPerGang: 20000 });
  const centers = {};   // zoneId -> {x,z} for presence checks
  const feed = [];
  const treasuries = {};
  const F = FACTION_VOID_CITIES;
  F.forEach((f, i) => {
    const prev = F[(i + F.length - 1) % F.length], next = F[(i + 1) % F.length];
    ledger.addZone({ id: 'home-' + f.id, name: f.name + ' — ' + f.voidCity,
      tier: HOME_TIER[f.id] || 1, incomePerHour: HOME_INCOME[f.id] || 100,
      owner: f.id, color: f.css,
      neighbors: ['street-' + prev.id + '-' + f.id, 'street-' + f.id + '-' + next.id] });
    centers['home-' + f.id] = { x: f.x, z: f.z };
    treasuries[f.id] = 0;
  });
  F.forEach((f, i) => {
    const next = F[(i + 1) % F.length];
    const id = 'street-' + f.id + '-' + next.id;
    ledger.addZone({ id, name: f.voidCity + ' → ' + next.voidCity + ' street',
      tier: 1, incomePerHour: 100, owner: null, color: null,
      neighbors: ['home-' + f.id, 'home-' + next.id] });
    centers[id] = { x: (f.x + next.x) / 2, z: (f.z + next.z) / 2 };
  });

  function presence() {
    const out = {};
    const pos = player && player.position;
    if (!pos) return out;
    for (const [id, c] of Object.entries(centers))
      if (Math.hypot(pos.x - c.x, pos.z - c.z) <= 60) out[id] = { pink: 1 };
    return out;
  }

  let incomeClock = 0;
  function tick(dt) {
    const events = ledger.tick(dt, presence());
    for (const e of events) feed.unshift({ ...e, at: +ledger.now.toFixed(1) });
    incomeClock += dt;
    if (incomeClock >= 60) {           // one game-minute = 1/60 turf-hour
      const hours = incomeClock / 3600; incomeClock = 0;
      const paid = ledger.collectIncome(hours);
      for (const [gang, r] of Object.entries(paid)) {
        if (!r.paid) continue;
        treasuries[gang] = (treasuries[gang] || 0) + r.paid;
        if (gang === 'pink') {
          const G = window.__gunStore && window.__gunStore.G;
          if (G && G.addCash) G.addCash(r.paid);
        }
        feed.unshift({ type: 'turf-income', gang, paid: r.paid,
                       at: +ledger.now.toFixed(1) });
      }
    }
    return events;
  }

  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('turf', e); else console.warn('turf', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('turf-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }

  const api = {
    ledger, feed, centers, treasuries, tick,
    map: () => ledger.mapState(),
    income: gang => ledger.incomePerHour(gang),
    respect: gang => ledger.respectOf(gang),
    recruitCap: gang => ledger.recruitCapFor(gang),
    coversWages: (gang, wageDue, cycleHours) =>
      ledger.coversWages(gang, wageDue, cycleHours),
    claimQuote: (zoneId, gang = 'pink') => ledger.claimQuote(zoneId, gang),
    // Pink claim charges gun-store cash; rivals claim via treasuries.
    claim: (zoneId, gang = 'pink') => {
      const q = ledger.claimQuote(zoneId, gang);
      if (!q.ok) return q;
      const G = window.__gunStore && window.__gunStore.G;
      if (gang === 'pink' && G && G.state.cash < q.cost)
        return { ...q, ok: false, reasons: ['cash'], cash: G.state.cash };
      if (gang !== 'pink' && (treasuries[gang] || 0) < q.cost)
        return { ...q, ok: false, reasons: ['treasury'] };
      const r = ledger.claim(zoneId, gang, { paid: true });
      if (r.ok) {
        if (gang === 'pink' && G) G.addCash(-q.cost);
        else treasuries[gang] -= q.cost;
        feed.unshift({ type: 'zone-claimed', zoneId, gang, cost: q.cost,
                       at: +ledger.now.toFixed(1) });
      }
      return r;
    },
    startTakeover: (zoneId, gang = 'pink') => ledger.startTakeover(zoneId, gang),
    contest: zoneId => ledger.contestState(zoneId),
    audit: () => ({ now: +ledger.now.toFixed(1), zones: ledger.mapState(),
      treasuries: { ...treasuries },
      income: Object.fromEntries(F.map(f => [f.id, ledger.incomePerHour(f.id).net])),
      validate: ledger.validate(), feed: feed.slice(0, 8) }),
  };
  window.__turf = api;
  return api;
}
