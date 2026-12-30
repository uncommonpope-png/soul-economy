// Eye module: stickup-ledger — robbery as a priced, witnessed risk.
// Why: Pope Dec 29-30 — make money FIRST, market block stores, carrying
//   supplies/merch risks robbery, factions fight each other. Crew is
//   priced, turf pays, market sells, rivals remember — but nothing let
//   anyone TAKE money, and nothing robbed the player back.
// Research 2026-12-30 patterns only (no code copied):
//  - FiveM store-robbery field: clerk hands-up -> silent alarm after a
//    few seconds -> bags fill one at a time, full bags stay yours if
//    you break off, leaving radius/death ends it, per-store + per-
//    robber cooldowns, one robbery per store at a time.
//  - Server-state-machine studies: start/lock/action/finish, outcome
//    decided by the ledger not the client, cooldowns keyed by target,
//    busy lock cleared on every exit path, delayed/chance alarm.
//  - Clerk-reaction studies: comply / stall / resist / flee / fight
//    back read from readable conditions; loud vs silent approach
//    (silent safe pays full, loud safe pays partial); dirty cash must
//    be fenced/laundered, confiscated if caught; mask hides identity.
//  - Cloned WindiestHook381/wh-robberies-v2 (stickup-study/ read-only,
//    nothing run/copied): register/safe/vault tiers with own rewards,
//    cooldowns and complexity per tier, alert-or-camera choice.
// Compared vs us: field ahead clerk bodies/animations/minigames. Ours
//   ahead: robbery fused to crew roles, faction-heat witnesses, turf
//   owner, market fence discount, rival memory — quotes REPORT only,
//   caller owns treasury/bodies. Sim-only, deterministic: rolls in.

export const TIERS = {
  register: { bags: 3, bagSeconds: 4, alarmDelay: 5, nerve: 20, cooldown: 1800 },
  safe:     { bags: 4, bagSeconds: 7, alarmDelay: 8, nerve: 45, cooldown: 3600 },
  vault:    { bags: 6, bagSeconds: 10, alarmDelay: 12, nerve: 70, cooldown: 7200 },
  courier:  { bags: 2, bagSeconds: 3, alarmDelay: 3, nerve: 35, cooldown: 900 },
};
export const ROLES = { muscle: { intimidation: 12, heat: 15 },
  lookout: { alarmDelay: 6, heat: 0 }, driver: { escape: 0.5, heat: 5 },
  talker: { intimidation: 8, nerveCut: 10, heat: 0 } };

export function createStickupLedger() {
  const targets = new Map();   // id -> target
  const active = new Map();    // targetId -> job (busy lock)
  const robberReady = new Map(); // robberId -> tick ready again
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const r2 = v => Math.round(v * 100) / 100;

  function addTarget({ id, kind = 'register', owner = null, pool = 1000,
                       poolMax = null, refillPerTick = 2, hardening = 0 }) {
    if (targets.has(id)) return { ok: false, reason: 'exists' };
    if (!TIERS[kind]) return { ok: false, reason: 'bad-kind' };
    const t = { id, kind, owner, pool, poolMax: poolMax ?? pool,
      refillPerTick, hardening: clamp(hardening, 0, 5),
      lastRobbedTick: -Infinity, timesRobbed: 0, clerkMemory: 0 };
    targets.set(id, t);
    return { ok: true, target: view(t) };
  }
  const view = t => ({ ...t });
  const get = id => targets.get(id) || null;

  // pools refill from real trade, hardening fades — a robbed store is
  // a poor, nervous store, not an infinite payout button
  function tick(now, dtTicks = 1) {
    for (const t of targets.values()) {
      t.pool = Math.min(t.poolMax, t.pool + t.refillPerTick * dtTicks);
      if (now - t.lastRobbedTick > TIERS[t.kind].cooldown && t.hardening > 0)
        t.hardening = Math.max(0, t.hardening - 0.01 * dtTicks);
    }
    return { ok: true };
  }

  function crewMath(crew = []) {
    const m = { intimidation: 0, alarmDelay: 0, escape: 1, heat: 0, nerveCut: 0 };
    for (const role of crew) { const r = ROLES[role]; if (!r) continue;
      m.intimidation += r.intimidation || 0; m.alarmDelay += r.alarmDelay || 0;
      m.escape *= r.escape ?? 1; m.heat += r.heat || 0; m.nerveCut += r.nerveCut || 0; }
    return m;
  }

  // scout before you commit: expected take vs readable risk breakdown
  function scout(id, { weaponTier = 1, crew = [], masked = false,
                       witnesses = 0, approach = 'loud' } = {}) {
    const t = get(id); if (!t) return { ok: false, reason: 'no-target' };
    const tier = TIERS[t.kind], m = crewMath(crew);
    const nerve = tier.nerve + t.hardening * 10 + t.clerkMemory * 5 - m.nerveCut;
    const intimidation = weaponTier * 18 + m.intimidation + (approach === 'silent' ? 25 : 0);
    const complyChance = clamp(0.5 + (intimidation - nerve) / 120, 0.05, 0.95);
    const take = approach === 'silent' || t.kind !== 'safe' ? t.pool : Math.round(t.pool * 0.6);
    return { ok: true, target: id, kind: t.kind, owner: t.owner,
      expectedTake: Math.round(take), pool: Math.round(t.pool),
      bags: tier.bags, secondsInside: tier.bags * tier.bagSeconds,
      alarmAtSecond: tier.alarmDelay + m.alarmDelay,
      complyChance: r2(complyChance), nerve, intimidation,
      heatIfWitnessed: Math.round((40 + witnesses * 12 + m.heat) * (masked ? 0.45 : 1)),
      risk: { hardening: r2(t.hardening), clerkMemory: t.clerkMemory, witnesses,
              busy: active.has(id) },
      bark: complyChance > 0.7 ? 'stickup:soft-target'
          : complyChance > 0.4 ? 'stickup:coin-flip' : 'stickup:hard-target' };
  }

  // start = the lock. Ledger decides, caller animates. Roll 0..1 in.
  function start(id, { robber = 'player', tick: now = 0, weaponTier = 1,
                        crew = [], masked = false, witnesses = 0,
                        approach = 'loud', roll = 0.5 } = {}) {
    const t = get(id); if (!t) return { ok: false, reason: 'no-target' };
    if (active.has(id)) return { ok: false, reason: 'busy' };
    if (now - t.lastRobbedTick < TIERS[t.kind].cooldown)
      return { ok: false, reason: 'target-cooldown',
               readyAt: t.lastRobbedTick + TIERS[t.kind].cooldown };
    if (now < (robberReady.get(robber) ?? -Infinity))
      return { ok: false, reason: 'robber-cooldown', readyAt: robberReady.get(robber) };
    if (t.pool < 50) return { ok: false, reason: 'pool-empty', pool: Math.round(t.pool) };
    const s = scout(id, { weaponTier, crew, masked, witnesses, approach });
    // clerk reaction read off the same numbers scout showed the player
    let reaction;
    if (roll < s.complyChance * 0.75) reaction = 'comply';
    else if (roll < s.complyChance) reaction = 'stall';       // hands up, silent alarm early
    else if (roll < s.complyChance + 0.18) reaction = 'flee';  // no loot, witnesses scatter
    else reaction = 'resist';                                  // fights / pulls own piece
    const tier = TIERS[t.kind], m = crewMath(crew);
    const job = { target: id, robber, startedTick: now, reaction, approach,
      masked, witnesses, crew: [...crew], bagsTotal: tier.bags, bagsFilled: 0,
      bagValue: Math.round(s.expectedTake / tier.bags),
      alarmAtSecond: Math.max(1, tier.alarmDelay + m.alarmDelay - (reaction === 'stall' ? 4 : 0)),
      escapeMult: m.escape, settled: false, secondsIn: 0 };
    if (reaction === 'flee' || reaction === 'resist') {
      // failed demand still costs: cooldowns, memory, heat quote
      t.lastRobbedTick = now; t.clerkMemory = Math.min(5, t.clerkMemory + 1);
      t.hardening = clamp(t.hardening + 0.5, 0, 5);
      robberReady.set(robber, now + 600);
      return { ok: true, reaction, loot: 0, job: null,
        heat: Math.round(s.heatIfWitnessed * (reaction === 'resist' ? 1.4 : 0.7)),
        owner: t.owner, bark: 'stickup:' + reaction,
        signals: [{ to: 'faction-heat', crime: 'rob', faction: t.owner },
                  { to: 'bark-director', bark: 'stickup:' + reaction }] };
    }
    active.set(id, job);
    return { ok: true, reaction, job: { ...job }, bark: 'stickup:' + reaction,
      signals: [{ to: 'bark-director', bark: 'stickup:' + reaction }] };
  }

  // one bag at a time; alarm clock runs; leaving radius ends it with
  // only full bags. Alarm firing does not end it — responders coming
  // is faction-heat's job, this reports the moment.
  function advance(id, { seconds = 0, inRadius = true } = {}) {
    const job = active.get(id);
    if (!job) return { ok: false, reason: 'no-job' };
    const t = get(id), tier = TIERS[t.kind];
    if (!inRadius) return finish(id, 'broke-off');
    job.secondsIn += seconds;
    const alarmFired = job.secondsIn >= job.alarmAtSecond && !job.alarmReported;
    if (alarmFired) job.alarmReported = true;
    job.bagsFilled = Math.min(job.bagsTotal,
      Math.floor(job.secondsIn / tier.bagSeconds));
    if (job.bagsFilled >= job.bagsTotal) return finish(id, 'clean-out');
    return { ok: true, bagsFilled: job.bagsFilled, bagsTotal: job.bagsTotal,
      lootSoFar: job.bagsFilled * job.bagValue, alarmFired,
      alarmIn: Math.max(0, job.alarmAtSecond - job.secondsIn),
      signals: alarmFired ? [{ to: 'faction-heat', crime: 'rob', faction: t.owner,
                                witnesses: job.witnesses }] : [] };
  }

  // settle exactly once — interrupted/dead/caught never double-pays,
  // caught loses the dirty cash, every exit clears the busy lock
  function finish(id, outcome = 'broke-off', { tick: now = 0 } = {}) {
    const job = active.get(id);
    if (!job) return { ok: false, reason: 'no-job' };
    if (job.settled) return { ok: false, reason: 'already-settled' };
    job.settled = true; active.delete(id);
    const t = get(id);
    const gross = outcome === 'caught' ? 0 : job.bagsFilled * job.bagValue;
    t.pool = Math.max(0, t.pool - job.bagsFilled * job.bagValue);
    t.lastRobbedTick = now; t.timesRobbed++;
    t.hardening = clamp(t.hardening + 1, 0, 5);
    if (!job.masked) t.clerkMemory = Math.min(5, t.clerkMemory + 1);
    robberReady.set(job.robber, now + 900);
    const heat = Math.round((40 + job.witnesses * 12) *
      (job.masked ? 0.45 : 1) * job.escapeMult *
      (outcome === 'caught' ? 1.5 : 1));
    return { ok: true, outcome, loot: gross, dirty: gross > 0,
      bagsFilled: job.bagsFilled, heat, owner: t.owner,
      confiscated: outcome === 'caught' ? job.bagsFilled * job.bagValue : 0,
      bark: 'stickup:' + outcome,
      signals: [{ to: 'faction-heat', crime: 'rob', faction: t.owner, heat },
                { to: 'rival-ledger', event: 'robbedPlayer', faction: t.owner },
                { to: 'bark-director', bark: 'stickup:' + outcome }] };
  }

  // dirty cash is not money until fenced; heat + a hostile fence cost
  function fenceQuote(amount, { heat = 0, attitude = 0 } = {}) {
    const cut = clamp(0.15 + heat / 400 - attitude / 500, 0.05, 0.6);
    return { ok: true, amount, cut: r2(cut), clean: Math.round(amount * (1 - cut)),
      bark: cut > 0.4 ? 'stickup:hot-money' : 'stickup:fence' };
  }

  // the other direction (Pope): carrying merch/supplies invites it.
  // Escort + own turf cut exposure; choices priced, caller stages it.
  function exposureQuote({ carriedValue = 0, turfDanger = 0.5, escort = 0,
                           onOwnTurf = false } = {}) {
    const chance = clamp(carriedValue / 5000 * turfDanger *
      (onOwnTurf ? 0.4 : 1) / (1 + escort * 0.8), 0, 0.85);
    return { ok: true, chance: r2(chance),
      demand: Math.round(carriedValue * 0.6),
      choices: { comply: { lose: Math.round(carriedValue * 0.6), heat: 0 },
                 fight: { lose: 0, heat: 30, risk: r2(0.3 + turfDanger * 0.4 - escort * 0.1) },
                 flee: { lose: Math.round(carriedValue * 0.2), risk: r2(0.2 + turfDanger * 0.3) } },
      bark: chance > 0.4 ? 'stickup:you-look-rich' : 'stickup:quiet-street' };
  }

  function validate() {
    const issues = [];
    for (const t of targets.values()) {
      if (t.pool < 0 || t.pool > t.poolMax) issues.push(t.id + ':pool');
      if (t.hardening < 0 || t.hardening > 5) issues.push(t.id + ':hardening');
    }
    for (const [id, job] of active)
      if (!targets.has(id) || job.settled) issues.push(id + ':stale-lock');
    return { ok: issues.length === 0, issues };
  }

  return { addTarget, tick, scout, start, advance, finish, fenceQuote,
           exposureQuote, validate,
           target: id => { const t = get(id); return t ? view(t) : null; },
           activeJobs: () => [...active.values()].map(j => ({ ...j })) };
}
