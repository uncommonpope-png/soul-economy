// modules/alliance-foundation.js — Surgeon tick 2026-12-30 12:23 CST
// (foundation only, CPL untouched): Eye alliance-ledger into CPL
// foundation. Exact module byte-copied modules/eye/alliance-ledger.js
// (cmp-verified, own suite 17/17 PASS). Pope law: factions visibly
// fight each other, form faction/alliances, Warcraft layer explicit,
// shooting caused by interactions/economy. The five gangs in their
// own void cities (colors/outfits/cities/coords unchanged) now
// remember: per-pair trust/grievance, pacts (truce/trade/defense/
// alliance/tributary) quoted through each gang's archetype, war needs
// a reason and betrayal is witnessed by the whole map, allies can be
// called to arms (refusing costs trust), tribute cycles move real
// gun-store cash when Pink is payer or patron, war exhaustion forces
// the peace table, a hegemon triggers coalition threat, attitudeFor
// feeds market-ledger ATTITUDE keys. Diplomacy tick 60s, tribute
// cycle 600s. Signals feed window.__alliance.feed + bark-director.
// Pauses in blueprint void city.
// Honest limits: no pact/war seeded, envoy bodies + peace-table UI
// owed (sim + economy wired, bodies are their own piece), NPC-to-NPC
// gifts/tribute are ledger-only (no NPC treasury yet). Pope grade owed.
import { PACTS, ARCHETYPES, EVENTS, makeDiplomacy, relation,
  recordEvent, declareWar, quotePact, signPact, breakPact,
  callToArms, tributeDue, settleTribute, coalitionCheck,
  attitudeFor, tickDiplomacy, validate } from './eye/alliance-ledger.js';

// Exact five gangs, own void cities unchanged. Archetype = how each
// gang reads an offer; power/zones seed the quote math (zones sync
// from turf-ledger when it is up).
export const GANGS = [
  { id: 'pink',     archetype: 'hustler',  power: 14, zones: 1 },
  { id: 'receipts', archetype: 'warlord',  power: 18, zones: 1 },
  { id: 'teal',     archetype: 'merchant', power: 16, zones: 1 },
  { id: 'police',   archetype: 'law',      power: 24, zones: 1 },
  { id: 'facets222', archetype: 'proud',   power: 20, zones: 1 },
];
const IDS = GANGS.map(g => g.id);

export function createAllianceFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const getZones = opts.getZones || (() => null);
  const onSignal = opts.onSignal || null;
  const tickSeconds = opts.tickSeconds || 60;
  const tributeSeconds = opts.tributeSeconds || 600;
  const d = makeDiplomacy(GANGS);
  const feed = [];
  const note = (type, data = {}) => { feed.unshift({ type, ...data });
    if (onSignal && data.bark) onSignal({ speaker: 'pink-diplo',
      lineId: data.bark, priority: 2, dist: 0, signal: { type, ...data } }); };
  const charge = amount => {
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    if (amount > cash) return { ok: false, why: 'cannot afford', amount, cash };
    if (!addCash(-amount)) return { ok: false, why: 'charge-failed' };
    return { ok: true, cashAfter: getCash() };
  };
  const syncZones = () => { const z = getZones();
    if (z) for (const id of IDS)
      if (typeof z[id] === 'number') d.factions[id].zones = Math.max(1, z[id]); };

  function propose(proposer, target, kind, offer = {}) {
    syncZones();
    const q = quotePact(d, proposer, target, kind, offer);
    note('quote', { proposer, target, kind, verdict: q.verdict });
    return q;
  }
  function sign(proposer, target, kind, offer = {}) {
    syncZones();
    const q = quotePact(d, proposer, target, kind, offer);
    if (!q.ok || q.verdict !== 'accept') return { ok: false, ...q };
    // Pink's gift is real cash, paid before the pact binds; a refused
    // charge never leaves a signed pact behind.
    if (proposer === 'pink' && offer.gift) {
      const paid = charge(offer.gift);
      if (!paid.ok) return paid;
    }
    const r = signPact(d, proposer, target, kind, offer);
    if (r.ok) note('pact', { proposer, target, kind, bark: r.bark });
    return { ...r, cashAfter: getCash() };
  }
  function breakIt(a, b) {
    const r = breakPact(d, a, b);
    if (r.ok) note('broke-pact', { a, b, broke: r.broke, bark: r.bark });
    return r;
  }
  function war(a, b, reason = 'claim') {
    const r = declareWar(d, a, b, reason);
    if (r.ok) note('war', { a, b, reason, betrayal: r.betrayal, bark: r.bark });
    return r;
  }
  function call(caller, ally, enemy) {
    const r = callToArms(d, caller, ally, enemy);
    if (r.ok) note('call-to-arms', { caller, ally, enemy,
      answer: r.answer, bark: r.bark });
    return r;
  }
  function act(actor, target, type) {
    const r = recordEvent(d, actor, target, type,
      IDS.filter(id => id !== actor && id !== target));
    if (r.ok) note('event', { actor, target, type, bark: r.bark });
    return r;
  }
  // One tribute cycle for every tributary. Pink as patron collects
  // real cash; Pink as payer pays or misses (hold burns, revolt at 0).
  function tributeCycle() {
    const out = [];
    for (const id of IDS) {
      const due = tributeDue(d, id);
      if (!due.ok) continue;
      let paid = true;
      if (id === 'pink') paid = charge(due.amount).ok;
      else if (due.to === 'pink') addCash(due.amount);
      const r = settleTribute(d, id, paid);
      note('tribute', { from: id, to: due.to, amount: due.amount,
        paid, revolt: !!r.revolt, bark: r.bark || null });
      out.push({ from: id, to: due.to, amount: due.amount, paid, ...r });
    }
    return out;
  }

  let clock = 0, tributeClock = 0;
  function tick(dt) {
    const events = [];
    clock += dt; tributeClock += dt;
    if (clock >= tickSeconds) {
      clock = 0; syncZones();
      const r = tickDiplomacy(d);
      for (const e of r.events) {
        note(e.type, { a: e.a, b: e.b }); events.push(e);
      }
      const c = coalitionCheck(d);
      if (c.coalitionLikely) note('coalition', { hegemon: c.hegemon,
        threat: c.threat, bark: c.bark });
      events.push({ type: 'diplo-tick', tick: r.tick, coalition: c });
    }
    if (tributeClock >= tributeSeconds) {
      tributeClock = 0;
      events.push({ type: 'tribute-cycle', results: tributeCycle() });
    }
    return events;
  }

  const api = { d, feed, tick, propose, sign, breakPact: breakIt,
    declareWar: war, callToArms: call, act, tributeCycle,
    relation: (a, b) => relation(d, a, b),
    attitude: (a, b) => attitudeFor(d, a, b),
    coalition: () => { syncZones(); return coalitionCheck(d); },
    catalog: () => ({ pacts: PACTS, archetypes: ARCHETYPES,
      events: Object.keys(EVENTS), gangs: GANGS }),
    audit: () => ({ tick: d.tick, cash: getCash(),
      factions: Object.values(d.factions).map(f => ({ ...f })),
      pairs: Object.values(d.pairs).map(p => ({ ...p,
        attitude: attitudeFor(d, p.a, p.b) })),
      coalition: coalitionCheck(d), validate: validate(d),
      ledger: d.ledger.slice(-8), feed: feed.slice(0, 8) }) };
  return api;
}

export function installAllianceFoundation(opts = {}) {
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createAllianceFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    getZones: () => { const t = window.__turf;
      if (!t || !t.audit) return null;
      try { const z = {}; for (const s of t.audit().zones || [])
        if (s.owner) z[s.owner] = (z[s.owner] || 0) + 1;
        return z; } catch (e) { return null; } },
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('alliance', e); else console.warn('alliance', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('alliance-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__alliance = api;
  return api;
}
