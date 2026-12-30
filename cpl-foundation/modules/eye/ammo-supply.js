// Eye module: ammo-supply — bullets are bought, carried, and lost.
// Why: Pope Dec 29-30 — gun store on market block, bullets must be
//   BOUGHT, carrying supplies/merch risks robbery, make money first.
//   cover-brain fights, crew-ledger pays crew, turf-ledger earns —
//   but firing was free and infinite. No magazine, no reload cost,
//   no reason to visit the gun store or fear a long war block.
// Research 2026-12-30 patterns only (no code copied):
//  - Ammo economy: mag vs reserve are separate pools; scarcity makes
//    each fight an exchange rate (spend vs loot); emergency reserve
//    = one fight + one reload; match caliber to carried guns, wrong
//    caliber is dead weight; full-auto waste vs burst discipline.
//  - Reload discipline: reload behind cover / after fight / before
//    rotating; empty+no reserve = swap or disengage, the killer state.
//  - GTA gun stores: ammo sold by box per caliber (pistol 50/$24,
//    shotgun 10/$15, rifle 30/$22, sniper 20/$45), buy-max tops up,
//    store tiers gate heavy calibers, shop closes after nearby
//    robbery/disturbance, discount stores vary price slightly.
// Compared vs us: field ahead store UI/locker/trunk. Ours ahead:
//   one seam fusing box pricing + carry cap + robbery exposure of
//   carried value + faction resupply cost into crew/turf economy,
//   with dry-gun verdicts bark-director can shout ("I'm dry!").
// Design: sim-only. Caller owns treasury/bodies/rendering; quotes
//   REPORT only — never move money. Deterministic, no RNG inside
//   (caller passes roll for robbery/loot).

export const CALIBERS = {
  pistol:  { box: 50, price: 24, mag: 12, reserveCap: 240, tier: 1 },
  smg:     { box: 50, price: 28, mag: 35, reserveCap: 350, tier: 1 },
  shotgun: { box: 10, price: 15, mag: 8,  reserveCap: 80,  tier: 1 },
  rifle:   { box: 30, price: 22, mag: 30, reserveCap: 300, tier: 2 },
  sniper:  { box: 20, price: 45, mag: 5,  reserveCap: 60,  tier: 3 },
  heavy:   { box: 100, price: 260, mag: 80, reserveCap: 400, tier: 3 },
};

export function makeLoadout(caliber) {
  const c = CALIBERS[caliber];
  if (!c) return null;
  return { caliber, mag: c.mag, reserve: 0, shotsFired: 0, reloads: 0 };
}

// Fire n rounds (burst). Returns fired + state verdict.
export function fire(loadout, n = 1) {
  const want = Math.max(0, Math.floor(n));
  const fired = Math.min(want, loadout.mag);
  loadout.mag -= fired;
  loadout.shotsFired += fired;
  return { fired, short: want - fired, state: stateOf(loadout) };
}

export function stateOf(l) {
  const c = CALIBERS[l.caliber];
  if (l.mag === 0 && l.reserve === 0) return 'dry';          // swap/disengage
  if (l.mag === 0) return 'empty-reload-now';
  if (l.mag <= Math.ceil(c.mag * 0.25)) return 'low-mag';    // reload at cover
  if (l.reserve === 0) return 'last-mag';
  return 'ready';
}

// Reload: tactical (mag>0, keep chamber round: +1 capacity) vs empty.
export function reload(l) {
  const c = CALIBERS[l.caliber];
  if (l.reserve === 0) return { ok: false, reason: 'no-reserve', state: stateOf(l) };
  const cap = c.mag + (l.mag > 0 ? 1 : 0);
  const need = cap - l.mag;
  if (need <= 0) return { ok: false, reason: 'mag-full', state: stateOf(l) };
  const taken = Math.min(need, l.reserve);
  l.mag += taken; l.reserve -= taken; l.reloads++;
  return { ok: true, taken, tactical: cap > c.mag, state: stateOf(l) };
}

// Quote boxes to reach target reserve (default: fill cap). Report only.
export function quoteAmmo(caliber, haveReserve = 0, storeTier = 1, discount = 0) {
  const c = CALIBERS[caliber];
  if (!c) return { ok: false, reason: 'unknown-caliber' };
  if (storeTier < c.tier) return { ok: false, reason: 'store-tier', needsTier: c.tier };
  const room = Math.max(0, c.reserveCap - haveReserve);
  const boxes = Math.ceil(room / c.box);
  const unit = Math.round(c.price * (1 - Math.min(0.5, Math.max(0, discount))));
  return { ok: true, caliber, boxes, rounds: boxes * c.box, unitPrice: unit,
           total: boxes * unit, room };
}

export function buyAmmo(l, boxes, storeTier = 1, discount = 0) {
  const c = CALIBERS[l.caliber];
  if (storeTier < c.tier) return { ok: false, reason: 'store-tier', needsTier: c.tier };
  const room = Math.max(0, c.reserveCap - l.reserve);
  const maxBoxes = Math.ceil(room / c.box);
  const got = Math.max(0, Math.min(Math.floor(boxes), maxBoxes));
  const unit = Math.round(c.price * (1 - Math.min(0.5, Math.max(0, discount))));
  const rounds = Math.min(got * c.box, room);
  l.reserve += rounds;
  return { ok: got > 0, boxes: got, rounds, total: got * unit, capped: got < boxes };
}

// Loot from a downed fighter: only matching caliber counts, rest is
// dead weight caller may leave. roll 0..1 passed in (deterministic).
export function lootAmmo(l, dropped) {
  if (!dropped || dropped.caliber !== l.caliber)
    return { ok: false, reason: 'wrong-caliber', taken: 0 };
  const c = CALIBERS[l.caliber];
  const room = Math.max(0, c.reserveCap - l.reserve);
  const taken = Math.min(room, Math.max(0, Math.floor(dropped.rounds || 0)));
  l.reserve += taken;
  return { ok: taken > 0, taken, leftBehind: (dropped.rounds || 0) - taken };
}

// Carrying value -> robbery exposure (Pope: supplies risk robbery).
// value = reserve+mag priced per round + carried cash/merch value.
export function carryRisk(l, carriedValue = 0, turfHeat = 0) {
  const c = CALIBERS[l.caliber];
  const perRound = c.price / c.box;
  const ammoValue = Math.round((l.mag + l.reserve) * perRound);
  const total = ammoValue + Math.max(0, carriedValue);
  // 0..1: $0 -> 0, $500 -> ~0.5, $2000+ -> near 1; heat adds.
  const base = total / (total + 500);
  const risk = Math.min(1, base + Math.min(0.3, Math.max(0, turfHeat) * 0.03));
  return { ammoValue, totalValue: total, risk: +risk.toFixed(3),
           verdict: risk >= 0.7 ? 'walking-target' : risk >= 0.4 ? 'noticed' : 'low-profile' };
}

// Can this fighter sustain `fights` engagements? Exchange-rate check.
export function sustain(l, roundsPerFight = 30) {
  const total = l.mag + l.reserve;
  const fights = Math.floor(total / Math.max(1, roundsPerFight));
  const emergency = CALIBERS[l.caliber].mag; // one reload held back
  return { total, fights, emergencyReserve: emergency,
           verdict: total === 0 ? 'dry' : total <= emergency ? 'one-fight-then-run'
             : fights >= 3 ? 'war-ready' : 'resupply-soon' };
}

// Faction resupply bill: fill every member to cap. Seam into
// crew-ledger payday / turf-ledger coversWages. Report only.
export function factionResupply(members, storeTier = 3) {
  let total = 0; const lines = [];
  for (const m of members) {
    const q = quoteAmmo(m.caliber, m.reserve, storeTier);
    if (q.ok) { total += q.total; lines.push({ caliber: m.caliber, boxes: q.boxes, total: q.total }); }
    else lines.push({ caliber: m.caliber, boxes: 0, total: 0, blocked: q.reason });
  }
  return { total, lines, members: members.length };
}

export function barkFor(l) {
  switch (stateOf(l)) {
    case 'dry': return 'dry';
    case 'empty-reload-now': return 'reloading';
    case 'low-mag': return 'low';
    case 'last-mag': return 'last-mag';
    default: return null;
  }
}
