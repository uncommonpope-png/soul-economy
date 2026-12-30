// Eye module: turf-ledger — take the street, hold it, get paid.
// Why: Pope Dec 29-30 — make money FIRST, take/add streets, form a
//   faction, recruit/train. crew-ledger prices the crew and payday,
//   faction-heat grudges, cover-brain fights — but nothing owned
//   the income side: which streets a gang holds, how a takeover
//   actually progresses, what turf pays, and whether it covers
//   wages. Without it money appears from nowhere and streets are
//   decoration, not territory.
// Research 2026-12-30 patterns only (no code copied):
//  - Turf Warz rules: claim by standing in zone holding a countdown,
//    defender stepping in pauses it (Contested), attackers wiped /
//    gone resets clock, protection window after capture or failed
//    attack, challenge only zones bordering yours (or neutral),
//    region-holding bonus, hourly turf income to treasury, zone
//    turns gang colour, gang tier gates zone tier.
//  - FiveM Gang Territories (QBCore/ESX): hold point N minutes,
//    more members = faster, only on-foot standing members count,
//    owner gang alerted wherever they are, contested area pays
//    nothing, income only while a member is online, daily income
//    cap so turf is not a money machine, map shows owners.
//  - The Undercity territory wiki: claiming cost scales hard with
//    territories already held, protection cut from businesses on
//    turf, land tax share doubling per extra territory (anti-
//    snowball), immunity window after buy/take, one war at a time.
//  - Cloned ori1202/Gang-Territories (sparse src+wiki, turf-study/
//    read-only, nothing run/copied): capture only after clearing
//    escalating waves (no early ownership flip), respect gained on
//    capture / lost on timeout and recruit death, respect gates
//    recruit cap and weapon tiers, attack delay between wars.
// Compared vs us: faction-responders rush a fight and crew-ledger
//   spends money, but no brain decided who owns a street or paid
//   for holding it. Field ahead: live map UI, wave spawns, safe
//   UI. Ours ahead: one deterministic seam fusing adjacency-gated
//   takeover countdown + contested pause/decay + protection +
//   anti-snowball land tax + connected-cluster bonus + daily cap
//   + respect->recruit-cap, reporting income against crew-ledger
//   wage due (coversWages) so Pope sees if turf pays the crew.
// Design: sim-only. Caller owns treasury, bodies, spawning, map
//   rendering; this owns zones, takeover state, income math,
//   respect. Income/claim quotes REPORT only — never move money.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class TurfLedger {
  constructor({ captureSeconds = 300, protectionSeconds = 600,
    failGraceSeconds = 30, dailyCapPerGang = 20000,
    clusterBonusAt = 3, clusterBonusPct = 0.15,
    onSignal = null } = {}) {
    Object.assign(this, { captureSeconds, protectionSeconds,
      failGraceSeconds, dailyCapPerGang, clusterBonusAt,
      clusterBonusPct, onSignal });
    this.now = 0; this.zones = new Map(); this.respect = new Map();
    this.paidToday = new Map(); this.day = 0; this.signals = [];
    this.stats = { captures: 0, failedAttacks: 0, claims: 0,
      abandoned: 0, incomePaid: 0, taxTaken: 0 };
  }
  #signal(type, data) { const s = { at: this.now, type, ...data };
    this.signals.push(s); if (this.onSignal) this.onSignal(s); return s; }
  #zone(id) { const z = this.zones.get(id);
    if (!z) throw new Error('unknown zone ' + id); return z; }
  respectOf(gang) { return this.respect.get(gang) || 0; }
  #addRespect(gang, delta) {
    const v = clamp(this.respectOf(gang) + delta, 0, 100);
    this.respect.set(gang, v); return v; }
  // Seam into crew-ledger rosterCap: respect earns a bigger crew.
  recruitCapFor(gang) { const r = this.respectOf(gang);
    return r >= 80 ? 12 : r >= 60 ? 10 : r >= 40 ? 8
      : r >= 20 ? 6 : r >= 10 ? 5 : 4; }

  addZone({ id, name = id, tier = 1, incomePerHour = 100,
    neighbors = [], owner = null, color = null }) {
    if (this.zones.has(id)) throw new Error('duplicate zone ' + id);
    const z = { id, name, tier: clamp(tier, 1, 5),
      incomePerHour, neighbors: [...neighbors], owner, color,
      protectedUntil: 0, contest: null };
    this.zones.set(id, z); return z;
  }
  zonesOf(gang) { return [...this.zones.values()]
    .filter(z => z.owner === gang); }
  isAdjacentToGang(zoneId, gang) { const z = this.#zone(zoneId);
    return z.neighbors.some(n => this.zones.get(n)?.owner === gang); }
  // Largest connected cluster of a gang's zones (BFS on neighbors).
  largestCluster(gang) { const owned = new Set(
      this.zonesOf(gang).map(z => z.id)); let best = 0;
    const seen = new Set();
    for (const id of owned) { if (seen.has(id)) continue;
      let size = 0; const stack = [id];
      while (stack.length) { const cur = stack.pop();
        if (seen.has(cur) || !owned.has(cur)) continue;
        seen.add(cur); size++;
        for (const n of this.zones.get(cur).neighbors) stack.push(n); }
      best = Math.max(best, size); }
    return best; }

  // --- claiming neutral turf (quote reports; caller pays) ---
  claimQuote(zoneId, gang) { const z = this.#zone(zoneId);
    const held = this.zonesOf(gang).length;
    // Anti-snowball: each street held makes the next claim dearer.
    const cost = Math.round(z.incomePerHour * 2 * Math.pow(2, held));
    const reasons = [];
    if (z.owner) reasons.push('already-owned');
    if (z.contest) reasons.push('contested');
    if (held > 0 && !this.isAdjacentToGang(zoneId, gang))
      reasons.push('not-adjacent-to-your-turf');
    if (this.now < z.protectedUntil) reasons.push('protected');
    return { zoneId, gang, cost, ok: reasons.length === 0, reasons,
      paybackHours: z.incomePerHour
        ? +(cost / z.incomePerHour).toFixed(1) : Infinity }; }
  claim(zoneId, gang, { paid = false } = {}) {
    const q = this.claimQuote(zoneId, gang);
    if (!q.ok) return { ...q, ok: false };
    if (!paid) return { ...q, ok: false, reasons: ['unpaid'] };
    const z = this.#zone(zoneId); z.owner = gang;
    z.protectedUntil = this.now + this.protectionSeconds;
    this.stats.claims++; this.#addRespect(gang, 5);
    this.#signal('zone-claimed', { zoneId, gang, cost: q.cost });
    return { ...q, ok: true }; }
  abandon(zoneId, gang) { const z = this.#zone(zoneId);
    if (z.owner !== gang) return { ok: false, reason: 'not-yours' };
    if (z.contest) return { ok: false, reason: 'contested' };
    z.owner = null; this.stats.abandoned++;
    this.#signal('zone-abandoned', { zoneId, gang });
    return { ok: true }; }

  // --- takeover: hold the countdown, defender pauses it ---
  startTakeover(zoneId, gang) { const z = this.#zone(zoneId);
    const reasons = [];
    if (z.owner === gang) reasons.push('already-yours');
    if (!z.owner) reasons.push('neutral-claim-instead');
    if (z.contest) reasons.push('already-contested');
    if (this.now < z.protectedUntil) reasons.push('protected');
    if (this.zonesOf(gang).length > 0
      && !this.isAdjacentToGang(zoneId, gang))
      reasons.push('not-adjacent-to-your-turf');
    // One war at a time per gang (attacker or defender).
    for (const o of this.zones.values()) if (o.contest
      && (o.contest.attacker === gang || o.owner === gang))
      reasons.push('already-at-war');
    if (reasons.length) return { ok: false, reasons };
    z.contest = { attacker: gang, progress: 0, absentFor: 0,
      needed: this.captureSeconds * z.tier };
    this.#signal('takeover-started',
      { zoneId, attacker: gang, defender: z.owner });
    this.#signal('defend-your-turf',
      { zoneId, gang: z.owner, attacker: gang });
    return { ok: true, needed: z.contest.needed }; }
  // presence: { gangName: onFootStandingCount } inside the zone.
  tick(dt, presenceByZone = {}) { this.now += dt;
    const events = [];
    for (const z of this.zones.values()) { if (!z.contest) continue;
      const p = presenceByZone[z.id] || {};
      const atk = p[z.contest.attacker] || 0;
      const def = p[z.owner] || 0;
      if (atk > 0 && def === 0) {
        // More bodies hold faster, with diminishing returns.
        z.contest.progress += dt * (1 + 0.5 * Math.sqrt(atk - 1));
        z.contest.absentFor = 0;
      } else if (atk > 0 && def > 0) {
        z.contest.absentFor = 0; // contested: clock paused, not reset
        events.push({ type: 'contested-paused', zoneId: z.id });
      } else {
        z.contest.absentFor += dt;
        z.contest.progress = Math.max(0, z.contest.progress - dt);
        if (z.contest.absentFor >= this.failGraceSeconds) {
          const loser = z.contest.attacker; z.contest = null;
          z.protectedUntil = this.now + this.protectionSeconds;
          this.stats.failedAttacks++;
          this.#addRespect(loser, -5); this.#addRespect(z.owner, 3);
          this.#signal('takeover-failed', { zoneId: z.id, attacker: loser });
          events.push({ type: 'takeover-failed', zoneId: z.id });
          continue;
        }
      }
      if (z.contest && z.contest.progress >= z.contest.needed) {
        const from = z.owner, to = z.contest.attacker;
        z.owner = to; z.contest = null;
        z.protectedUntil = this.now + this.protectionSeconds;
        this.stats.captures++;
        this.#addRespect(to, 10 + 5 * z.tier);
        this.#addRespect(from, -8);
        this.#signal('zone-captured', { zoneId: z.id, from, to });
        events.push({ type: 'zone-captured', zoneId: z.id, from, to });
      }
    }
    return events; }
  contestState(zoneId) { const z = this.#zone(zoneId);
    if (!z.contest) return { contested: false, owner: z.owner };
    return { contested: true, owner: z.owner,
      attacker: z.contest.attacker,
      pct: Math.round(100 * z.contest.progress / z.contest.needed) }; }

  // --- income: contested pays 0, land tax anti-snowball ---
  landTaxPct(gang) { const n = this.zonesOf(gang).length;
    return n === 0 ? 0 : clamp(0.02 * Math.pow(2, n - 1), 0, 0.6); }
  incomePerHour(gang) {
    const zones = this.zonesOf(gang).filter(z => !z.contest);
    let gross = zones.reduce((s, z) => s + z.incomePerHour, 0);
    const cluster = this.largestCluster(gang);
    const bonus = cluster >= this.clusterBonusAt
      ? gross * this.clusterBonusPct : 0;
    const tax = (gross + bonus) * this.landTaxPct(gang);
    return { gross: Math.round(gross), cluster, bonus: Math.round(bonus),
      tax: Math.round(tax), net: Math.round(gross + bonus - tax),
      contestedZones: this.zonesOf(gang).length - zones.length }; }
  // Report only: caller credits treasury. online: Set/array of gangs
  // with a member present; omitted = everyone counts as present.
  collectIncome(hours, { online = null } = {}) {
    const gangs = [...new Set([...this.zones.values()]
      .map(z => z.owner).filter(Boolean))];
    const out = {};
    for (const gang of gangs) {
      if (online && !online.includes(gang)) {
        out[gang] = { paid: 0, reason: 'nobody-online' }; continue; }
      const rate = this.incomePerHour(gang);
      const already = this.paidToday.get(gang) || 0;
      const room = Math.max(0, this.dailyCapPerGang - already);
      const paid = Math.min(room, Math.round(rate.net * hours));
      this.paidToday.set(gang, already + paid);
      this.stats.incomePaid += paid;
      this.stats.taxTaken += Math.round(rate.tax * hours);
      out[gang] = { paid, ...rate, capped: paid < rate.net * hours };
      if (paid > 0) this.#signal('turf-income', { gang, paid });
    }
    return out; }
  newDay() { this.day++; this.paidToday.clear(); }
  // The Pope question: does the turf pay the crew? wageDue from
  // crew-ledger totalWageDue(); cycleHours = hours per payday cycle.
  coversWages(gang, wageDue, cycleHours = 24) {
    const net = this.incomePerHour(gang).net;
    const perCycle = Math.min(this.dailyCapPerGang, net * cycleHours);
    return { netPerHour: net, incomePerCycle: perCycle, wageDue,
      surplus: perCycle - wageDue, covers: perCycle >= wageDue,
      zonesNeededHint: net > 0 && perCycle < wageDue
        ? Math.ceil((wageDue - perCycle) / (net * cycleHours)
            * Math.max(1, this.zonesOf(gang).length)) : 0 }; }
  mapState() { return [...this.zones.values()].map(z => ({
    id: z.id, name: z.name, tier: z.tier, owner: z.owner,
    color: z.color, contested: !!z.contest,
    protected: this.now < z.protectedUntil })); }
  validate() { const problems = [];
    for (const z of this.zones.values()) {
      for (const n of z.neighbors) if (!this.zones.has(n))
        problems.push(z.id + ' neighbor missing ' + n);
      if (z.contest && z.contest.attacker === z.owner)
        problems.push(z.id + ' contest attacker is owner');
      if (z.contest && z.contest.progress < 0)
        problems.push(z.id + ' negative progress');
    }
    for (const [g, r] of this.respect)
      if (r < 0 || r > 100) problems.push(g + ' respect out of range');
    return { ok: problems.length === 0, problems }; }
}
