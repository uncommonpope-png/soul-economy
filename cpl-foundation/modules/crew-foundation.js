// modules/crew-foundation.js — Surgeon tick 2026-12-30 12:03 CST
// (foundation only, CPL untouched): Eye crew-ledger into CPL foundation.
// Exact module byte-copied modules/eye/crew-ledger.js (cmp-verified,
// own suite 33/33 PASS). Pope law: make money FIRST, recruit/train
// minions, form a faction — recruiting was a flat $500 toast with no
// wages, loyalty, training, promotion or desertion behind it. Now:
// hire fee + first payday must both clear gun-store cash before anyone
// joins (no free/infinite crew), roster cap comes from turf respect
// (window.__turf.recruitCap('pink')), payday every 600s of foundation
// time charges cash seniority-first, short pay burns loyalty with an
// unpaid-warning bark first, desertion only after grace cycles below
// the loyalty floor (never instant), jobs earn loyalty, training is
// rank-capped and reprices the wage, promotion gates on loyalty+skill,
// low-loyalty collectors skim what they carry home. Turf coversWages
// seam reports whether Pink turf income pays the crew. Signals feed
// window.__crew.feed + bark-director lines. Pauses in blueprint.
// Honest limits: crew bodies/follow/jobs assignment are ally-squad's
// seam (not yet wired to this ledger); no crew seeded free. Pope
// grade owed.
import { CrewLedger, RANKS } from './eye/crew-ledger.js';

const BARK = { hired: ['crew-joined', 1], promoted: ['crew-promoted', 2],
  demoted: ['crew-demoted', 2], 'unpaid-warning': ['crew-unpaid', 3],
  'short-payday': ['crew-short-pay', 3], deserted: ['crew-deserted', 3],
  skim: ['crew-skim', 1] };

export function createCrewFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const getTurf = opts.getTurf || (() => null);
  const onSignal = opts.onSignal || null;
  const cycleSeconds = opts.cycleSeconds || 600;
  const feed = [];
  const ledger = new CrewLedger({ baseWage: 50, hireFeeMult: 2,
    rosterCap: 10, desertLoyalty: 8, graceCycles: 1,
    onSignal: s => { feed.unshift({ ...s });
      if (onSignal) { const b = BARK[s.type];
        if (b) onSignal({ speaker: 'pink-crew-' + (s.id || 'all'),
          lineId: b[0], priority: b[1], dist: 0, signal: s }); } } });

  function syncCap() {
    const turf = getTurf();
    if (turf && turf.recruitCap) ledger.rosterCap = turf.recruitCap('pink');
    return ledger.rosterCap;
  }

  function hire(id, cand = {}) {
    syncCap();
    const cash = getCash();
    if (typeof cash !== 'number')
      return { ok: false, reason: 'treasury-not-up' };
    const q = ledger.canAffordHire(cash, cand);
    if (!q.ok) return q;
    if (!addCash(-q.fee)) return { ok: false, reason: 'charge-failed' };
    const r = ledger.hire(id, { skill: cand.skill ?? 20, faction: 'pink' });
    if (!r.ok) { addCash(q.fee); return r; }   // refund, never half-hire
    return { ...r, fee: q.fee, wagePerCycle: q.wagePerCycle,
             runwayAfter: q.runwayAfter, cashAfter: getCash() };
  }

  function payday() {
    const cash = getCash();
    if (typeof cash !== 'number')
      return { ok: false, reason: 'treasury-not-up' };
    const r = ledger.payday(cash);
    if (r.spent > 0 && !addCash(-r.spent))
      feed.unshift({ type: 'payday-charge-failed', spent: r.spent });
    feed.unshift({ type: 'payday', cycle: r.cycle, spent: r.spent,
      paid: r.paid, short: r.short, deserted: r.deserted });
    return { ok: true, ...r, cashAfter: getCash() };
  }

  let clock = 0, warned = false;
  function tick(dt) {
    clock += dt;
    const due = ledger.totalWageDue();
    if (!warned && due > 0 && clock >= cycleSeconds - 60) {
      warned = true;
      const cash = getCash();
      feed.unshift({ type: 'payday-soon', inSeconds: cycleSeconds - clock,
        due, cash, shortBy: typeof cash === 'number'
          ? Math.max(0, due - cash) : null });
    }
    if (clock >= cycleSeconds) { clock = 0; warned = false;
      if (due > 0) return payday(); }
    return null;
  }

  const api = {
    ledger, feed, tick, hire, payday, syncCap,
    quote: (cand = {}) => { syncCap();
      const cash = getCash();
      return typeof cash === 'number'
        ? ledger.canAffordHire(cash, cand)
        : { ok: false, reason: 'treasury-not-up', ...ledger.hireQuote(cand) }; },
    roster: () => ledger.roster(),
    wageDue: () => ledger.totalWageDue(),
    runway: () => { const c = getCash();
      return typeof c === 'number' ? ledger.runway(c) : null; },
    recordJob: (id, o) => ledger.recordJob(id, o),
    train: (id, o) => ledger.train(id, o),
    promotionCheck: id => ledger.promotionCheck(id),
    promote: id => ledger.promote(id),
    demote: id => ledger.demote(id),
    // Collector carries money home: skim stays with them, rest credits cash.
    collect: (id, amount) => { const r = ledger.collect(id, amount);
      if (r.delivered > 0) addCash(r.delivered);
      feed.unshift({ type: 'collect', id, amount, ...r });
      return { ...r, cashAfter: getCash() }; },
    coversWages: () => { const turf = getTurf();
      return turf && turf.coversWages
        ? turf.coversWages('pink', ledger.totalWageDue(),
            cycleSeconds / 3600)
        : null; },
    audit: () => ({ cycle: ledger.cycle, cap: syncCap(),
      roster: ledger.roster(), wageDue: ledger.totalWageDue(),
      cash: getCash(), runway: api.runway(),
      coversWages: api.coversWages(), ranks: RANKS.map(r => r.name),
      stats: { ...ledger.stats }, validate: ledger.validate(),
      feed: feed.slice(0, 8) }),
  };
  return api;
}

export function installCrewFoundation(opts = {}) {
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createCrewFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    getTurf: () => window.__turf || null,
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('crew', e); else console.warn('crew', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('crew-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__crew = api;
  return api;
}
