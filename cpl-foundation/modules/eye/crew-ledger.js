// Eye module: crew-ledger — who you can afford, who stays, who grows.
// why: Pope Dec 29-30 — make money FIRST, recruit/train minions,
//   form a faction. ally-squad follows, morale-medic breaks/saves,
//   but nothing owned the ledger between: hire cost, wages due,
//   loyalty earned job by job, training, promotion, desertion when
//   unpaid. Without it recruiting is free and infinite = no economy.
// Research: recruits start near-zero loyalty, each job raises it
//   (more on success), thresholds gate soldier/crew-leader ranks,
//   demotion cuts loyalty hard, salary vs what they think they
//   deserve moves loyalty each payday, unpaid troops desert,
//   wage model must REPORT not withdraw (separation: calculation
//   never triggers desertion/transfer itself), roster caps come
//   from buildings/housing. Cloned daleeb/original-gangster-release
//   (MIT, sparse src/sim 2.4M, gangster-study/ read-only, no code
//   copied/run): wage quote from skill bands, payDemand, loyalty
//   +4 paid-in-full / -6 short, desertion below a low loyalty
//   floor, low-loyalty collectors skim a fraction of takings,
//   recruit quota per building with replenishment.
// Compared vs us: faction-heat grudges and bark shouts, but no
//   brain priced a crew or warned before they walk. Field ahead
//   shipped hierarchy UI/ceremonies; ours ahead one deterministic
//   seam: runway preview before hiring, grace cycle + warning
//   before desertion (never instant), skim risk priced in,
//   signals straight into bark-director / in-game phone.
// design: sim-only. Caller owns treasury, movement, jobs; this
//   owns roster, wages due, loyalty, training, rank, desertion.
export const RANKS = [
  { name: 'associate', loyaltyGate: 0,  skillGate: 0,  wageMult: 1.0, skillCap: 40 },
  { name: 'soldier',   loyaltyGate: 20, skillGate: 25, wageMult: 1.6, skillCap: 65 },
  { name: 'capo',      loyaltyGate: 50, skillGate: 55, wageMult: 2.6, skillCap: 85 },
  { name: 'underboss', loyaltyGate: 80, skillGate: 75, wageMult: 4.0, skillCap: 100 },
];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class CrewLedger {
  constructor({ baseWage = 50, hireFeeMult = 2, rosterCap = 10,
    desertLoyalty = 8, graceCycles = 1, onSignal = null } = {}) {
    Object.assign(this, { baseWage, hireFeeMult, rosterCap,
      desertLoyalty, graceCycles, onSignal });
    this.cycle = 0; this.crew = new Map(); this.signals = [];
    this.stats = { hired: 0, deserted: 0, promoted: 0, demoted: 0,
      paydays: 0, shortPaydays: 0, skimmed: 0 };
  }
  #signal(type, data) { const s = { cycle: this.cycle, type, ...data };
    this.signals.push(s); if (this.onSignal) this.onSignal(s); return s; }

  // --- pricing (reports only; never moves money or people) ---
  wageFor(skill, rankIdx) {
    return Math.round(this.baseWage * RANKS[rankIdx].wageMult
      * (0.6 + skill / 100)); }
  hireQuote({ skill = 20 } = {}) {
    const wage = this.wageFor(skill, 0);
    return { fee: wage * this.hireFeeMult, wagePerCycle: wage }; }
  totalWageDue() { let t = 0;
    for (const m of this.crew.values()) t += m.wage; return t; }
  // How many paydays the treasury survives at current roster.
  runway(treasury) { const due = this.totalWageDue();
    return due === 0 ? Infinity : Math.floor(treasury / due); }
  canAffordHire(treasury, cand = {}) {
    const q = this.hireQuote(cand);
    if (this.crew.size >= this.rosterCap)
      return { ok: false, reason: 'roster-full', cap: this.rosterCap };
    // Fee + first payday must both clear, or hire = instant desert.
    if (treasury < q.fee + q.wagePerCycle)
      return { ok: false, reason: 'cant-afford', ...q };
    return { ok: true, ...q,
      runwayAfter: Math.floor((treasury - q.fee)
        / (this.totalWageDue() + q.wagePerCycle)) }; }

  hire(id, { skill = 20, faction = 'player' } = {}) {
    if (this.crew.has(id)) return { ok: false, reason: 'already-crew' };
    if (this.crew.size >= this.rosterCap)
      return { ok: false, reason: 'roster-full', cap: this.rosterCap };
    const m = { id, faction, skill: clamp(skill, 0, 100),
      loyalty: 5, rank: 0, wage: this.wageFor(skill, 0),
      unpaidCycles: 0, jobsDone: 0, warned: false };
    this.crew.set(id, m); this.stats.hired++;
    this.#signal('hired', { id, wage: m.wage });
    return { ok: true, member: { ...m } }; }

  // Job outcome is how loyalty is EARNED (never bought in one go).
  recordJob(id, { success = true, danger = 0 } = {}) {
    const m = this.crew.get(id); if (!m) return null;
    m.jobsDone++;
    const gain = success ? 5 + Math.round(danger * 3) : 1;
    m.loyalty = clamp(m.loyalty + gain, 0, 100);
    return { loyalty: m.loyalty, gain }; }

  // Training: diminishing near the rank cap; a capo+ trainer
  // teaching below their own skill speeds it. Cap forces promotion.
  train(id, { hours = 1, trainerSkill = 0 } = {}) {
    const m = this.crew.get(id); if (!m) return null;
    const cap = RANKS[m.rank].skillCap;
    if (m.skill >= cap)
      return { ok: false, reason: 'at-rank-cap', cap,
        needsPromotion: true };
    const headroom = (cap - m.skill) / cap;
    const teach = trainerSkill > m.skill ? 1.5 : 1.0;
    const gain = Math.max(0.1, hours * 2 * headroom * teach);
    m.skill = Math.min(cap, m.skill + gain);
    m.wage = this.wageFor(m.skill, m.rank); // better = pricier
    return { ok: true, skill: m.skill, gain, wage: m.wage }; }

  promotionCheck(id) { const m = this.crew.get(id); if (!m) return null;
    const next = RANKS[m.rank + 1];
    if (!next) return { ok: false, reason: 'top-rank' };
    const missing = [];
    if (m.loyalty < next.loyaltyGate)
      missing.push(`loyalty ${m.loyalty}/${next.loyaltyGate}`);
    if (m.skill < next.skillGate)
      missing.push(`skill ${Math.floor(m.skill)}/${next.skillGate}`);
    return { ok: missing.length === 0, next: next.name, missing }; }
  promote(id) { const m = this.crew.get(id); if (!m) return null;
    const c = this.promotionCheck(id);
    if (!c.ok) return { ok: false, ...c };
    m.rank++; m.wage = this.wageFor(m.skill, m.rank);
    this.stats.promoted++;
    this.#signal('promoted', { id, rank: RANKS[m.rank].name, wage: m.wage });
    return { ok: true, rank: RANKS[m.rank].name, wage: m.wage }; }
  demote(id) { const m = this.crew.get(id); if (!m || m.rank === 0)
      return { ok: false, reason: 'bottom-rank' };
    m.rank--; m.loyalty = Math.floor(m.loyalty / 2); // cuts deep
    m.wage = this.wageFor(m.skill, m.rank); this.stats.demoted++;
    this.#signal('demoted', { id, rank: RANKS[m.rank].name,
      loyalty: m.loyalty });
    return { ok: true, rank: RANKS[m.rank].name, loyalty: m.loyalty }; }

  // Low-loyalty collectors pocket a cut of what they carry home.
  skimRate(id) { const m = this.crew.get(id); if (!m) return 0;
    return clamp((40 - m.loyalty) / 200, 0, 0.2); }
  collect(id, amount) { const m = this.crew.get(id);
    if (!m) return { delivered: amount, skimmed: 0 };
    const skimmed = Math.round(amount * this.skimRate(id));
    this.stats.skimmed += skimmed;
    if (skimmed > 0) this.#signal('skim', { id, skimmed, amount });
    return { delivered: amount - skimmed, skimmed }; }

  // Payday: caller passes treasury, gets who got what; treasury
  // mutation stays caller's. Full pay builds loyalty, short pay
  // burns it; desertion needs loyalty floor AND grace cycles of
  // non-payment, with a warning signal first — never instant.
  payday(treasury) {
    this.cycle++; this.stats.paydays++;
    let left = treasury; const paid = [], short = [], deserted = [];
    // Lowest loyalty paid first? No: seniority first is what crews
    // expect — rank desc, then loyalty desc. Deterministic.
    const order = [...this.crew.values()].sort((a, b) =>
      b.rank - a.rank || b.loyalty - a.loyalty || (a.id < b.id ? -1 : 1));
    for (const m of order) {
      if (left >= m.wage) { left -= m.wage; paid.push(m.id);
        m.unpaidCycles = 0; m.warned = false;
        m.loyalty = clamp(m.loyalty + 4, 0, 100); }
      else { short.push(m.id); m.unpaidCycles++;
        m.loyalty = clamp(m.loyalty - 6, 0, 100);
        if (!m.warned) { m.warned = true;
          this.#signal('unpaid-warning', { id: m.id,
            loyalty: m.loyalty, unpaidCycles: m.unpaidCycles }); } }
    }
    if (short.length) { this.stats.shortPaydays++;
      this.#signal('short-payday', { short, due: this.totalWageDue(),
        treasury }); }
    for (const m of [...this.crew.values()])
      if (m.loyalty <= this.desertLoyalty
          && m.unpaidCycles > this.graceCycles) {
        this.crew.delete(m.id); deserted.push(m.id);
        this.stats.deserted++;
        this.#signal('deserted', { id: m.id, rank: RANKS[m.rank].name }); }
    return { cycle: this.cycle, spent: treasury - left, left,
      paid, short, deserted }; }

  roster() { return [...this.crew.values()].map(m => ({
    id: m.id, rank: RANKS[m.rank].name, skill: Math.floor(m.skill),
    loyalty: m.loyalty, wage: m.wage, jobsDone: m.jobsDone,
    skimRate: this.skimRate(m.id) })); }
  validate() { const errs = [];
    if (this.crew.size > this.rosterCap) errs.push('over-cap');
    for (const m of this.crew.values()) {
      if (m.loyalty < 0 || m.loyalty > 100) errs.push('loyalty-range:' + m.id);
      // skillCap caps TRAINING only: a demoted veteran keeps skill.
      if (m.skill < 0 || m.skill > 100) errs.push('skill-range:' + m.id);
      if (m.wage !== this.wageFor(m.skill, m.rank))
        errs.push('wage-drift:' + m.id); }
    return { ok: errs.length === 0, errs }; }
}
