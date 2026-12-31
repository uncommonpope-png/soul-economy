// modules/rival-foundation.js — Surgeon tick 2026-12-30 12:33 CST
// (foundation only, CPL untouched): Eye rival-ledger into CPL
// foundation. Exact module byte-copied modules/eye/rival-ledger.js
// (cmp-verified, own suite 19/19 PASS). Pope law: factions visibly
// fight each other, kill confirms, chill dialogue — alliance made
// the five gangs remember; now one named rival per rival gang (own
// void city home, colors/outfits/cities unchanged) remembers YOU:
// greeting bark picks the memory that stings most, killing you
// promotes him and sheds a weakness, sparing him builds respect
// until he can flip to crew (crew-ledger hire seam, real fee),
// humiliation/robbery put him on the vendetta board worst-first,
// intel on his traits costs real gun-store cash one trait at a
// time, an exploit-tactic kill sticks while a plain kill may
// cheat death scarred and return, a dead rival pays his bounty in
// real cash and his faction promotes a successor, ambush pressure
// is suppressed in the safe zone / on mission / under an allied
// pact (alliance-ledger attitude seam). Signals feed
// window.__rival.feed + bark-director. Pauses in blueprint.
// Honest limits: rival names/traits are adapter seeds (Pope can
// rename/re-rank), rival bodies/voices/dossier UI owed (sim +
// economy wired, bodies are their own piece), kill-confirm and
// faction-spawn callers not yet feeding encounters automatically.
// Pope grade owed.
import { RANKS, STRENGTHS, WEAKNESSES, createRivalLedger }
  from './eye/rival-ledger.js';

// One named rival per rival gang, home = that gang's void city.
export const RIVAL_SEEDS = [
  { id: 'marlo-receipt', name: 'Marlo the Receipt', faction: 'receipts',
    homeBlock: 'Arena Core', rank: 2,
    strengths: ['relentless'], weaknesses: ['glass-jaw'] },
  { id: 'teal-vex', name: 'Teal Vex', faction: 'teal',
    homeBlock: 'New City', rank: 1,
    strengths: ['connected'], weaknesses: ['slow-reload'] },
  { id: 'sgt-hollow', name: 'Sgt. Hollow', faction: 'police',
    homeBlock: 'Neon Citadel', rank: 2,
    strengths: ['armored'], weaknesses: ['hates-heights'] },
  { id: 'facet-nine', name: 'Facet Nine', faction: 'facets222',
    homeBlock: 'Soul Arena', rank: 1,
    strengths: ['sharpshooter'], weaknesses: ['fears-fire'] },
];

export function createRivalFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const getAttitude = opts.getAttitude || (() => 'neutral');
  const hireCrew = opts.hireCrew || null;
  const onSignal = opts.onSignal || null;
  const ledger = createRivalLedger();
  const feed = [];
  const known = {}; // rival id -> traits the player has paid to learn
  let tickCount = 0;
  for (const s of RIVAL_SEEDS) { ledger.addRival(s); known[s.id] = []; }
  const note = (type, data = {}) => { feed.unshift({ type, ...data });
    if (onSignal && data.bark) onSignal({ speaker: 'rival-' + (data.id || 'all'),
      lineId: data.bark, priority: 2, dist: 0, signal: { type, ...data } }); };
  const charge = amount => {
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    if (amount > cash) return { ok: false, why: 'cannot afford', amount, cash };
    if (!addCash(-amount)) return { ok: false, why: 'charge-failed' };
    return { ok: true, cashAfter: getCash() };
  };

  function greet(id) {
    const g = ledger.greetingFor(id);
    if (g) note('greeting', { id, bark: g.bark });
    return g;
  }
  // Intel: real cash, one trait at a time, kingpins cost more.
  function buyIntel(id) {
    const q = ledger.intelQuote(id, known[id] || []);
    if (!q.ok) return q;
    const paid = charge(q.cost);
    if (!paid.ok) return paid;
    known[id] = [...(known[id] || []), q.reveals];
    note('intel', { id, reveals: q.reveals, cost: q.cost });
    return { ...q, cashAfter: paid.cashAfter, known: [...known[id]] };
  }
  function encounter(id, outcome, o = {}) {
    const r = ledger.recordEncounter(id, outcome,
      { tick: o.tick ?? tickCount, tactic: o.tactic ?? null,
        roll: o.roll ?? 1 });
    if (!r.ok) return r;
    const out = { ...r };
    if (outcome === 'killedByPlayer' && !r.cheatedDeath && r.bounty) {
      // Dead rival pays his bounty in real cash; faction promotes.
      if (addCash(r.bounty)) out.bountyPaid = r.bounty;
      out.cashAfter = getCash();
      if (r.vacancy) out.successor = ledger.fillVacancy(r.vacancy.faction);
    }
    note('encounter', { id, outcome, bark: r.bark,
      promoted: r.promoted, cheatedDeath: !!r.cheatedDeath });
    return out;
  }
  // Spared + respected rival flips to crew through the real hire
  // seam (fee + first payday must clear cash) before the ledger
  // marks him recruited — a refused hire never half-flips him.
  function recruitRival(id) {
    const r = ledger.get(id);
    if (!r) return { ok: false, reason: 'gone' };
    if (r.respect < 50) return { ok: false, reason: 'no-respect', respect: r.respect };
    if (r.rank > 2) return { ok: false, reason: 'too-big-to-flip' };
    let hire = null;
    if (hireCrew) {
      hire = hireCrew(id, { skill: 30 + r.rank * 10 });
      if (!hire || !hire.ok) return { ok: false, reason: 'crew-hire-refused', hire };
    }
    const rec = ledger.recruit(id, { tick: tickCount });
    if (rec.ok) note('recruited', { id, bark: rec.bark, wageQuote: rec.wageQuote });
    return { ...rec, hire };
  }
  function ambush(id, o = {}) {
    const r = ledger.get(id);
    const attitude = r ? getAttitude(r.faction) : 'neutral';
    const res = ledger.ambushCheck(id, { inSafeZone: !!o.inSafeZone,
      inMission: !!o.inMission, attitude, roll: o.roll ?? 1 });
    if (res.ambush) note('ambush', { id, bark: res.bark, crewSize: res.crewSize });
    return { ...res, attitude };
  }
  function tick(dt) { tickCount += dt; return []; }

  const api = { ledger, feed, tick, greet, buyIntel, encounter,
    recruitRival, ambush,
    board: () => ledger.vendettaBoard(),
    rival: id => ledger.get(id),
    knownTraits: id => [...(known[id] || [])],
    catalog: () => ({ ranks: RANKS, strengths: STRENGTHS,
      weaknesses: WEAKNESSES, seeds: RIVAL_SEEDS }),
    audit: () => ({ cash: getCash(), board: ledger.vendettaBoard(),
      rivals: RIVAL_SEEDS.map(s => ({ ...ledger.get(s.id),
        power: ledger.powerOf(s.id), bounty: ledger.bountyFor(s.id),
        known: [...(known[s.id] || [])] })),
      validate: ledger.validate(), feed: feed.slice(0, 8) }) };
  return api;
}

export function installRivalFoundation(opts = {}) {
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createRivalFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    getAttitude: faction => { const a = window.__alliance;
      if (!a || !a.attitude) return 'neutral';
      try { return a.attitude('pink', faction); } catch (e) { return 'neutral'; } },
    hireCrew: (id, cand) => { const c = window.__crew;
      return c && c.hire ? c.hire(id, cand)
        : { ok: false, reason: 'crew-not-up' }; },
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('rival', e); else console.warn('rival', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('rival-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__rival = api;
  return api;
}
