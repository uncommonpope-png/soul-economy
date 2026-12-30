// Eye module: alliance-ledger — factions remember, pact, betray.
// Why: Pope Dec 29-30 — factions visibly fight each other, form
//   faction/alliances, Warcraft layer explicit, shooting caused by
//   interactions/economy. turf-ledger owns streets, crew pays,
//   market sells — but no faction could ally, truce, pay tribute,
//   call for help, or remember a betrayal. War was weather.
// Research 2026-12-30 patterns only (no code copied):
//  - Bannerlord diplomacy mods: every war needs a reason (claim /
//    raid / broken treaty), war exhaustion (time+casualties+lost
//    ground) forces the peace table, peace is a package (indemnity,
//    tribute, ground) not yes/no, six binding treaties (truce, non-
//    aggression, defensive, alliance, tributary, vassal), breaking
//    one is always possible and always expensive, allies called to
//    arms — refusing costs trust, trust is per-pair and the whole
//    map remembers betrayal, rapid expansion builds Threat and
//    triggers coalitions, vassal Hold rises/falls with protection
//    vs tribute demanded, neglected tributaries revolt.
//  - Cloned uncivilised-game/uncivilised-game-base (MIT, alliance-
//    study/ read-only, nothing run/copied): reputation is compressed
//    memory in dimensions (honour/generosity/menace/reliability/
//    cunning), each faction reads it through personality weights,
//    scores decay toward zero at different rates, betrayal is
//    broadcast to witnesses, contradictions (allying A while
//    attacking A's ally) raise cunning, disposition label from
//    weighted score, ledger capped.
// Compared vs us: field ahead envoy bodies/peace-table UI/LLM
//   leaders. Ours ahead: one seam fusing pact utility + exhaustion
//   + tribute/hold + coalition threat + market attitude + bark
//   seams into turf/crew/market economy, quotes REPORT only.
// Design: sim-only. Caller owns treasury/bodies/rendering; quotes
//   REPORT — never move money. Deterministic, no RNG inside.

export const PACTS = {
  truce:     { trustFloor: -80, rank: 1, termTicks: 6 },
  trade:     { trustFloor: -10, rank: 2, termTicks: 0 },
  defense:   { trustFloor: 25,  rank: 3, termTicks: 0 },
  alliance:  { trustFloor: 45,  rank: 4, termTicks: 0 },
  tributary: { trustFloor: -60, rank: 2, termTicks: 0 },
};
// how each archetype reads a proposer: weights on offer terms
export const ARCHETYPES = {
  merchant: { gift: 1.4, menace: -0.6, honor: 0.8, sharedEnemy: 0.6, pride: 0.4 },
  warlord:  { gift: 0.5, menace: 1.2,  honor: 0.4, sharedEnemy: 1.3, pride: 1.2 },
  law:      { gift: 0.3, menace: 0.6,  honor: 1.6, sharedEnemy: 0.8, pride: 0.8 },
  hustler:  { gift: 1.1, menace: 0.4,  honor: 0.3, sharedEnemy: 0.9, pride: 0.6 },
  proud:    { gift: 0.6, menace: -0.2, honor: 1.2, sharedEnemy: 0.7, pride: 1.6 },
};
// event -> [trust delta for target's view of actor, grievance, honor]
export const EVENTS = {
  gift:            [6, 0, 1],   aidInFight:     [14, -6, 3],
  honoredCall:     [12, 0, 4],  refusedCall:    [-16, 10, -4],
  tributePaid:     [4, -2, 1],  tributeMissed:  [-8, 8, -2],
  raid:            [-14, 18, -2], turfTaken:    [-20, 26, -3],
  brokePact:       [-34, 30, -10], surpriseAttack: [-42, 40, -12],
  protected:       [10, -4, 2], failedProtect:  [-18, 16, -5],
  tradeHonored:    [5, 0, 2],   insult:         [-6, 6, 0],
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;

export function makeDiplomacy(factions) {
  // factions: [{id, archetype, power, zones}] power ~ crew+guns, zones turf count
  const d = { tick: 0, factions: {}, pairs: {}, ledger: [] };
  for (const f of factions) d.factions[f.id] = {
    id: f.id, archetype: f.archetype || 'hustler',
    power: f.power ?? 10, zones: f.zones ?? 1,
    exhaustion: 0, honor: 0, patron: null, hold: 0,
  };
  return d;
}
function pair(d, a, b) {
  const k = key(a, b);
  if (!d.pairs[k]) d.pairs[k] = { a: k.split('|')[0], b: k.split('|')[1],
    trust: 0, grievance: 0, pact: null, pactTick: 0, war: false, warTick: 0 };
  return d.pairs[k];
}
export function relation(d, a, b) { return { ...pair(d, a, b) }; }

// Record an act; target feels it fully, witnesses feel the honor part.
export function recordEvent(d, actor, target, type, witnesses = []) {
  const ev = EVENTS[type]; if (!ev || !d.factions[actor] || !d.factions[target])
    return { ok: false, reason: 'unknown' };
  const p = pair(d, actor, target);
  p.trust = clamp(p.trust + ev[0], -100, 100);
  p.grievance = clamp(p.grievance + ev[1], 0, 100);
  d.factions[actor].honor = clamp(d.factions[actor].honor + ev[2], -50, 50);
  for (const w of witnesses) {
    if (w === actor || w === target || !d.factions[w]) continue;
    const wp = pair(d, actor, w);
    // map remembers: betrayals travel, kindness barely does
    const spill = ev[0] < 0 ? ev[0] * 0.35 : ev[0] * 0.1;
    wp.trust = clamp(wp.trust + spill, -100, 100);
  }
  d.ledger.push({ tick: d.tick, actor, target, type });
  if (d.ledger.length > 200) d.ledger.shift();
  return { ok: true, trust: p.trust, grievance: p.grievance,
    bark: 'bark:diplo-' + type };
}

export function declareWar(d, a, b, reason = 'claim') {
  const p = pair(d, a, b);
  if (p.war) return { ok: false, reason: 'already-war' };
  const betrayal = p.pact && p.pact !== 'truce';
  const type = betrayal ? 'surpriseAttack' : 'raid';
  p.war = true; p.warTick = d.tick; p.pact = null;
  if (d.factions[b].patron === a) { d.factions[b].patron = null; d.factions[b].hold = 0; }
  if (d.factions[a].patron === b) { d.factions[a].patron = null; d.factions[a].hold = 0; }
  recordEvent(d, a, b, type,
    Object.keys(d.factions).filter(f => f !== a && f !== b));
  return { ok: true, betrayal: !!betrayal, reason,
    heat: betrayal ? 3 : 1, bark: 'bark:war-' + reason };
}

// Utility of a pact offer, read through target's archetype.
// offer: {gift, tributePerCycle, sharedEnemy:boolean}
export function quotePact(d, proposer, target, kind, offer = {}) {
  const spec = PACTS[kind];
  if (!spec || !d.factions[proposer] || !d.factions[target] || proposer === target)
    return { ok: false, reason: 'unknown' };
  const p = pair(d, proposer, target);
  const T = d.factions[target], P = d.factions[proposer];
  const w = ARCHETYPES[T.archetype] || ARCHETYPES.hustler;
  if (p.war && kind !== 'truce' && kind !== 'tributary')
    return { ok: false, reason: 'at-war', verdict: 'refuse' };
  if (!p.war && kind === 'truce')
    return { ok: false, reason: 'not-at-war', verdict: 'refuse' };
  if (p.pact && PACTS[p.pact].rank >= spec.rank && kind !== 'tributary')
    return { ok: false, reason: 'already-bound', verdict: 'refuse' };
  if (kind === 'tributary' && P.power < T.power * 1.3)
    return { ok: false, reason: 'not-strong-enough', verdict: 'refuse',
      needPower: Math.ceil(T.power * 1.3) };
  const giftScore = Math.min(30, (offer.gift || 0) / 20) * w.gift;
  const menace = clamp((P.power - T.power) / 2, -15, 25) * w.menace;
  const honorScore = P.honor * 0.6 * w.honor;
  const enemyScore = offer.sharedEnemy ? 18 * w.sharedEnemy : 0;
  const exhaustionScore = T.exhaustion * (kind === 'truce' || kind === 'tributary' ? 0.9 : 0.25);
  const prideCost = (kind === 'tributary' ? 22 : kind === 'alliance' ? 4 : 0) * w.pride;
  const tributeScore = Math.min(20, (offer.tributePerCycle || 0) / 10) *
    (kind === 'tributary' ? -0.5 : 0.8); // paying tribute stings the payer
  const score = p.trust * 0.7 + giftScore + menace + honorScore + enemyScore +
    exhaustionScore - prideCost + tributeScore - p.grievance * 0.4;
  const threshold = { truce: -10, trade: 5, defense: 30, alliance: 45, tributary: 0 }[kind];
  const trustOk = p.trust >= spec.trustFloor || kind === 'truce' ||
    (kind === 'tributary' && T.exhaustion >= 50);
  const verdict = !trustOk ? 'refuse'
    : score >= threshold ? 'accept'
    : score >= threshold - 18 ? 'counter' : 'refuse';
  const counterGift = verdict === 'counter'
    ? Math.ceil(((threshold - score) * 20) / Math.max(0.3, w.gift) / 10) * 10 : 0;
  return { ok: true, verdict, score: Math.round(score * 10) / 10, threshold,
    trust: p.trust, counterGift,
    breakdown: { trust: Math.round(p.trust * 0.7), gift: Math.round(giftScore),
      menace: Math.round(menace), honor: Math.round(honorScore),
      sharedEnemy: Math.round(enemyScore), exhaustion: Math.round(exhaustionScore),
      pride: -Math.round(prideCost), grievance: -Math.round(p.grievance * 0.4) } };
}

export function signPact(d, proposer, target, kind, offer = {}) {
  const q = quotePact(d, proposer, target, kind, offer);
  if (!q.ok || q.verdict !== 'accept') return { ok: false, ...q };
  const p = pair(d, proposer, target);
  p.pact = kind; p.pactTick = d.tick; p.war = false;
  p.trust = clamp(p.trust + 5, -100, 100);
  if (kind === 'tributary') {
    d.factions[target].patron = proposer;
    d.factions[target].hold = 55; // starts held, protection keeps it
  }
  d.ledger.push({ tick: d.tick, actor: proposer, target, type: 'pact:' + kind });
  return { ok: true, pact: kind, giftDue: offer.gift || 0,
    tributePerCycle: offer.tributePerCycle || 0,
    termTicks: PACTS[kind].termTicks, bark: 'bark:pact-' + kind };
}

export function breakPact(d, a, b) {
  const p = pair(d, a, b);
  if (!p.pact) return { ok: false, reason: 'no-pact' };
  const was = p.pact; p.pact = null;
  recordEvent(d, a, b, 'brokePact',
    Object.keys(d.factions).filter(f => f !== a && f !== b));
  return { ok: true, broke: was, heat: 2, bark: 'bark:pact-broken' };
}

// Ally/tributary patron called: deterministic answer score.
export function callToArms(d, caller, ally, enemy) {
  const p = pair(d, caller, ally);
  const bound = p.pact === 'alliance' || p.pact === 'defense' ||
    d.factions[caller].patron === ally || d.factions[ally].patron === caller;
  if (!bound) return { ok: false, reason: 'not-bound', answer: false };
  const A = d.factions[ally];
  const enemyPair = pair(d, ally, enemy);
  const score = p.trust * 0.6 + A.honor * 0.5 - A.exhaustion * 0.7 +
    (enemyPair.war ? 25 : 0) + (d.factions[caller].patron === ally ? 20 : 0) -
    enemyPair.grievance * -0.2;
  const answer = score >= 10;
  recordEvent(d, ally, caller, answer ? 'honoredCall' : 'refusedCall');
  if (!answer && d.factions[caller].patron === ally) {
    d.factions[caller].hold = clamp(d.factions[caller].hold - 25, 0, 100);
  }
  return { ok: true, answer, score: Math.round(score),
    bark: answer ? 'bark:ally-coming' : 'bark:ally-refused' };
}

// Tribute cycle quote: payer -> patron. Caller moves the money.
export function tributeDue(d, payer, base = 100) {
  const F = d.factions[payer];
  if (!F || !F.patron) return { ok: false, reason: 'no-patron' };
  const amount = Math.round(base * (0.5 + F.zones * 0.25));
  return { ok: true, from: payer, to: F.patron, amount, hold: F.hold,
    revoltRisk: F.hold < 25 ? 'high' : F.hold < 45 ? 'rising' : 'low' };
}
export function settleTribute(d, payer, paid) {
  const F = d.factions[payer];
  if (!F || !F.patron) return { ok: false, reason: 'no-patron' };
  if (paid) { F.hold = clamp(F.hold + 4, 0, 100);
    recordEvent(d, payer, F.patron, 'tributePaid'); }
  else { F.hold = clamp(F.hold - 18, 0, 100);
    recordEvent(d, payer, F.patron, 'tributeMissed'); }
  const revolt = F.hold <= 0;
  if (revolt) { const patron = F.patron; F.patron = null;
    pair(d, payer, patron).pact = null;
    return { ok: true, revolt: true, against: patron, bark: 'bark:tribute-revolt' }; }
  return { ok: true, revolt: false, hold: F.hold };
}

// Hegemon threat: one faction holding too much map bands the rest.
export function coalitionCheck(d) {
  const totalZones = Object.values(d.factions).reduce((s, f) => s + f.zones, 0) || 1;
  const totalPower = Object.values(d.factions).reduce((s, f) => s + f.power, 0) || 1;
  let worst = null;
  for (const f of Object.values(d.factions)) {
    const share = (f.zones / totalZones) * 0.6 + (f.power / totalPower) * 0.4;
    if (!worst || share > worst.share) worst = { id: f.id, share };
  }
  const threat = clamp(Math.round((worst.share - 0.35) * 200), 0, 100);
  return { hegemon: worst.id, share: Math.round(worst.share * 100) / 100,
    threat, coalitionLikely: threat >= 30,
    bark: threat >= 30 ? 'bark:coalition-brewing' : null };
}

// Market seam: relation -> market-ledger ATTITUDE key.
export function attitudeFor(d, a, b) {
  const p = pair(d, a, b);
  if (p.war) return 'hostile';
  if (p.pact === 'alliance' || d.factions[a].patron === b) return 'allied';
  if (p.trust >= 30) return 'friendly';
  if (p.trust <= -35) return 'hostile';
  if (p.trust <= -12) return 'distrustful';
  return 'neutral';
}

export function tickDiplomacy(d, warCasualties = {}) {
  d.tick++;
  const events = [];
  for (const f of Object.values(d.factions)) {
    const atWar = Object.values(d.pairs).some(p => p.war && (p.a === f.id || p.b === f.id));
    f.exhaustion = clamp(f.exhaustion + (atWar ? 4 + (warCasualties[f.id] || 0) : -6), 0, 100);
    f.honor = clamp(f.honor + (f.honor > 0 ? -0.3 : f.honor < 0 ? 0.3 : 0), -50, 50);
    if (f.patron) f.hold = clamp(f.hold - 1, 0, 100); // neglect erodes
  }
  for (const p of Object.values(d.pairs)) {
    p.trust = clamp(p.trust + (p.trust > 0 ? -0.4 : p.trust < 0 ? 0.4 : 0), -100, 100);
    p.grievance = clamp(p.grievance - 0.8, 0, 100); // grudges outlive trust
    if (p.pact === 'truce' && d.tick - p.pactTick >= PACTS.truce.termTicks) {
      p.pact = null; events.push({ type: 'truce-expired', a: p.a, b: p.b });
    }
  }
  return { tick: d.tick, events };
}

export function validate(d) {
  const problems = [];
  for (const f of Object.values(d.factions)) {
    if (f.exhaustion < 0 || f.exhaustion > 100) problems.push('exhaustion:' + f.id);
    if (f.patron && !d.factions[f.patron]) problems.push('patron:' + f.id);
    if (f.patron === f.id) problems.push('self-patron:' + f.id);
  }
  for (const [k, p] of Object.entries(d.pairs)) {
    if (p.trust < -100 || p.trust > 100) problems.push('trust:' + k);
    if (p.war && p.pact) problems.push('war+pact:' + k);
    if (p.pact && !PACTS[p.pact]) problems.push('pact:' + k);
  }
  return { ok: problems.length === 0, problems };
}
