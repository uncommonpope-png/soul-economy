// modules/empire/empire-social.js — Empire / Ecosystem layer, steps 5–9.
// Pure logic (no THREE / DOM) for headless testing.
// Original Betty Plush / Soul Economy mechanics & names only (zero trademarks):
//   * Crime rings (set-completion bonuses across business types)
//   * Main Eight heroes (passive aura + signature ability + cooldown)
//   * Named crew (5 professions, roles, loyalty, bonds, fatigue, defection/mutiny)
//   * Reputation triad (Liked / Feared / Heat), Fame, Clean/Dirty money
//   * Police heat, raids, deflection, bribes
//   * Diplomacy state machine (AI-to-AI + player): relations -100..+100,
//     treaty ladder, loans, hooks, sit-downs, entice/absorb, 40% coalition rule
//   * People layer: needs -> thoughts -> mood -> combinatorial non-repeating barks
//   * Tactical layer: AP/stamina, cover bonus, overwatch, downed/recovery
//   * Storyteller director, emergent missions, world states, chronicle, 4 win paths

export const PROFESSIONS = ['medic', 'shooter', 'enforcer', 'con_artist', 'demolitionist'];
export const ROLES = ['soldier', 'lieutenant', 'underboss', 'advisor', 'mole'];
export const TREATIES = [
  'trade', 'standing_order', 'business_arrangement', 'tribute',
  'protection', 'truce', 'defense_pact', 'alliance', 'client_state',
];

export const MAIN_EIGHT_HEROES = [
  { id: 'mendie',            name: 'Mendie',            passive: 'Medic Aura (+25% recovery)',       ability: 'Mend Pulse',      ap: 2, cd: 18 },
  { id: 'honey-blossom',     name: 'Honey Blossom',     passive: 'Fashion Buzz (+15% shop traffic)', ability: 'Velvet Charm',    ap: 2, cd: 20 },
  { id: 'blackbunny',        name: 'Blackbunny',        passive: 'Shadow Cover (-20% raid risk)',    ability: 'Smoke Veil',      ap: 2, cd: 16 },
  { id: 'drippy',            name: 'Drippy',            passive: 'Factory Flow (+18% output)',       ability: 'Crown Surge',     ap: 2, cd: 22 },
  { id: 'spike-pink-poison', name: 'Spike Pink Poison', passive: 'Sharp Shot (+15% gun dmg)',        ability: 'Pink Barrage',    ap: 2, cd: 15 },
  { id: 'jester',            name: 'Jester',            passive: 'Con Spark (+15% sit-down odds)',   ability: 'Wild Bluff',      ap: 2, cd: 20 },
  { id: 'listen',            name: 'Listen',            passive: 'Intel Wire (+1 hook/week)',        ability: 'Call the Room',   ap: 2, cd: 24 },
  { id: 'tag',               name: 'Tag',               passive: 'Street Pace (+12% squad speed)',   ability: 'Tag Rush',        ap: 2, cd: 14 },
];

export const CRIME_RINGS = [
  { id: 'ring-factory', type: 'factory', name: 'Maker Ring',   bonus: '+25% factory output & lower material cost' },
  { id: 'ring-shop',    type: 'shop',    name: 'Market Ring',  bonus: '+25% stall revenue across all districts' },
  { id: 'ring-casino',  type: 'casino',  name: 'Crown Ring',   bonus: 'Half casino payout losses' },
  { id: 'ring-theater', type: 'theater', name: 'Stage Ring',   bonus: '+50% fame from theaters' },
  { id: 'ring-houses',  type: 'houses',  name: 'Block Ring',   bonus: '+25% district population & rent' },
];

const FIRST_NAMES = ['Nova', 'Vee', 'Kiko', 'Saffron', 'Roxy', 'Juno', 'Mina', 'Zara', 'Cali', 'Tessa', 'Luma', 'Nori', 'Bria', 'Kaya', 'Remi', 'Sora'];
const LAST_NAMES = ['Vale', 'Bloom', 'Cross', 'Kite', 'Silk', 'Frost', 'Sparks', 'Reed', 'Moon', 'Banks', 'Jet', 'Luxe'];
const PERSONALITIES = ['proud', 'cautious', 'greedy', 'loyal', 'chaotic'];

const THOUGHT_TEMPLATES = {
  ate_good:      { text: 'Good food today',       val: 10, days: 4 },
  paid_full:     { text: 'Got paid on time',      val: 8,  days: 5 },
  unpaid:        { text: 'Missed payday',         val: -16, days: 6 },
  won_fight:     { text: 'Won a street fight',    val: 12, days: 4 },
  friend_down:   { text: 'Saw a friend go down',  val: -18, days: 7 },
  pink_rest:     { text: 'Rested in Pink Cloud',  val: 9,  days: 3 },
  rich_district: { text: 'Market Row is booming', val: 7,  days: 4 },
  ignored:       { text: 'Boss forgot about me',  val: -12, days: 6 },
};

const BARK_INTROS = [
  'Heard the buzz?', 'Real talk,', 'Between us,', 'Look around:', 'Straight up,', 'Keep it moving —',
];
const BARK_TOPICS = {
  high_mood: [
    'this block is shining.', 'we eat good when the stalls stay stocked.',
    'nobody touches Pink Cloud.', 'feels like we really run the avenue.',
  ],
  low_mood: [
    'morale is thin out here.', 'pay the squad before people start talking.',
    'I am tired of watching empty streets.', 'somebody is going to walk soon.',
  ],
  heat_high: [
    'blue lights are circling too close.', 'stash the till and cool off in Pink.',
    'pay the precinct before they lock the doors.', 'too loud on the block right now.',
  ],
  war: [
    'rival crews are testing our corners.', 'hold the doorway and watch the flank.',
    'they take one block, we take their HQ.', 'keep the factory running — war costs cash.',
  ],
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createEmpireSocial({ empire, heroId = 'tag', seed = 222 } = {}) {
  if (!empire) throw new Error('createEmpireSocial requires { empire }');
  const rng = mulberry32(seed);
  const wallet = empire.wallet;

  const st = {
    heroId: MAIN_EIGHT_HEROES.some(h => h.id === heroId) ? heroId : 'tag',
    heroCooldown: 0,
    reputation: { liked: 25, feared: 10, heat: 0 },
    dirtyCash: 0,
    influence: 0,
    ap: 2, maxAp: 2, apRegen: 0,
    crewStance: 'follow', // follow | overwatch | guard
    crew: [],             // named recruits
    bonds: {},            // "id1|id2" -> 0..100
    factions: {},         // factionId -> { id, name, personality, power, leaderAlive, absorbed, hooks, treaty:{} }
    relations: {},        // "a|b" -> -100..+100
    treaties: {},         // "a|b" -> Set/array of treaty strings
    loans: [],            // { id, from, to, amount, interest, dueDay, defaulted }
    worldFlags: [],       // persistent world-state events
    missions: [],         // emergent jobs
    coalitionAgainst: null,
    barkCooldowns: {},
    victory: null,        // { path, day, title }
    lastDirectorDay: 0,
    seq: 1,
    raidCount: 0,
  };

  const relKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const addChronicle = (type, text) => {
    empire.state.chronicle.unshift({ day: empire.state.day, type, text });
    if (empire.state.chronicle.length > 100) empire.state.chronicle.pop();
  };

  // Seed factions from empire districts
  function ensureFactions() {
    if (!st.factions.pink) {
      st.factions.pink = { id: 'pink', name: 'Pink Cloud', personality: 'loyal', power: 20, leaderAlive: true, absorbed: false, hooks: 0 };
    }
    for (const d of empire.districts.values()) {
      const f = d.faction;
      if (!f || !f.id || st.factions[f.id]) continue;
      st.factions[f.id] = {
        id: f.id,
        name: f.name || f.id,
        personality: PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)],
        power: 12 + Math.floor(rng() * 18),
        leaderAlive: true,
        absorbed: false,
        hooks: 0,
      };
    }
    const ids = Object.keys(st.factions);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const k = relKey(ids[i], ids[j]);
        if (st.relations[k] === undefined) {
          st.relations[k] = ids[i] === 'pink' || ids[j] === 'pink' ? Math.round(-25 + rng() * 55) : Math.round(-40 + rng() * 80);
        }
        if (!st.treaties[k]) st.treaties[k] = [];
      }
    }
  }
  ensureFactions();

  // ---------- 1. Main Eight Hero ----------
  function getHero() {
    return MAIN_EIGHT_HEROES.find(h => h.id === st.heroId) || MAIN_EIGHT_HEROES[0];
  }
  function setHero(id) {
    if (MAIN_EIGHT_HEROES.some(h => h.id === id)) { st.heroId = id; return true; }
    return false;
  }
  function useSignatureAbility() {
    const h = getHero();
    if (st.heroCooldown > 0) return { ok: false, why: 'cooldown', left: Math.ceil(st.heroCooldown) };
    if (st.ap < h.ap) return { ok: false, why: 'low-ap', ap: st.ap, need: h.ap };
    st.ap -= h.ap;
    st.heroCooldown = h.cd;
    st.influence += 2;
    addChronicle('ability', h.name + ' triggered ' + h.ability + '!');
    return { ok: true, hero: h.name, ability: h.ability, apLeft: st.ap, cooldown: h.cd };
  }
  function setCrewStance(stance) {
    if (!['follow', 'overwatch', 'guard'].includes(stance)) return { ok: false, why: 'bad-stance' };
    if (stance === 'overwatch') {
      if (st.ap < 1) return { ok: false, why: 'low-ap' };
      st.ap -= 1;
    }
    st.crewStance = stance;
    return { ok: true, stance, apLeft: st.ap };
  }

  // ---------- 2. Crime Rings (set-completion bonuses) ----------
  function activeRings() {
    const out = [];
    const allSites = [...empire.sites.values()];
    for (const ring of CRIME_RINGS) {
      const ofType = allSites.filter(s => s.biz && s.biz.type === ring.type);
      if (ofType.length > 0 && ofType.every(s => s.state === 'yours')) out.push(ring);
    }
    return out;
  }

  // ---------- 3. Named Crew, Loyalty, Thoughts, Bonds, Lieutenants ----------
  function makeRecruit(opts = {}) {
    const id = 'soul-' + (st.seq++);
    const prof = opts.profession && PROFESSIONS.includes(opts.profession)
      ? opts.profession
      : PROFESSIONS[Math.floor(rng() * PROFESSIONS.length)];
    const name = opts.name || (FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)] + ' ' + LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]);
    return {
      id, name, profession: prof, role: 'soldier',
      skill: opts.skill ?? (25 + Math.floor(rng() * 35)),
      loyalty: opts.loyalty ?? 70,
      wage: opts.wage ?? (15 + Math.floor(rng() * 15)),
      fatigue: 0, downed: false, trauma: null,
      assignedDistrict: null,
      needs: { rest: 80, safety: 80, fun: 75, pay: 85 },
      thoughts: [],
      ignoredDays: 0,
      defectedTo: null,
    };
  }
  function addThought(member, key) {
    const tpl = THOUGHT_TEMPLATES[key];
    if (!tpl || !member) return;
    member.thoughts.unshift({ key, text: tpl.text, val: tpl.val, expiresDay: empire.state.day + tpl.days });
    if (member.thoughts.length > 8) member.thoughts.pop();
  }
  function moodOf(member) {
    const needAvg = (member.needs.rest + member.needs.safety + member.needs.fun + member.needs.pay) / 4;
    const thoughtSum = member.thoughts
      .filter(t => t.expiresDay >= empire.state.day)
      .reduce((s, t) => s + t.val, 0);
    return clamp(Math.round(needAvg * 0.65 + 20 + thoughtSum), 0, 100);
  }
  function hireCrew(opts = {}) {
    const fameCap = 3 + Math.floor(empire.state.fame / 15);
    const active = st.crew.filter(c => !c.defectedTo).length;
    if (active >= fameCap) return { ok: false, why: 'fame-cap', cap: fameCap };
    const fee = opts.fee ?? 100;
    if (!wallet.spend(fee, 'hire-named-crew')) return { ok: false, why: 'cannot-afford', cost: fee };
    const m = makeRecruit(opts);
    addThought(m, 'ate_good');
    st.crew.push(m);
    addChronicle('hire', 'Hired ' + m.name + ' (' + m.profession + ')');
    return { ok: true, member: m, fee };
  }
  function assignRole(memberId, role, districtId = null) {
    const m = st.crew.find(c => c.id === memberId && !c.defectedTo);
    if (!m) return { ok: false, why: 'no-member' };
    if (!ROLES.includes(role)) return { ok: false, why: 'bad-role' };
    const fameGate = { soldier: 0, lieutenant: 5, advisor: 10, mole: 12, underboss: 20 }[role] || 0;
    if (empire.state.fame < fameGate) return { ok: false, why: 'need-fame', need: fameGate };
    m.role = role;
    m.assignedDistrict = districtId;
    m.ignoredDays = 0;
    m.loyalty = clamp(m.loyalty + 10, 0, 100);
    addThought(m, 'paid_full');
    addChronicle('role', m.name + ' named ' + role + (districtId ? ' of ' + districtId : ''));
    return { ok: true, member: m };
  }
  function bondKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function boostBond(idA, idB, amt = 10) {
    if (idA === idB) return 0;
    const k = bondKey(idA, idB);
    st.bonds[k] = clamp((st.bonds[k] || 0) + amt, 0, 100);
    return st.bonds[k];
  }
  function recoverCrew(memberId) {
    const m = st.crew.find(c => c.id === memberId && !c.defectedTo);
    if (!m) return { ok: false, why: 'no-member' };
    if (!wallet.spend(40, 'crew-medic')) return { ok: false, why: 'cannot-afford', cost: 40 };
    m.downed = false; m.trauma = null; m.fatigue = 0;
    m.needs.rest = 95; m.needs.safety = 90;
    addThought(m, 'pink_rest');
    return { ok: true, member: m };
  }

  // ---------- 4. Anti-Repetition Context Bark Generator ----------
  function barkFor(member) {
    if (!member) return null;
    const cd = st.barkCooldowns[member.id] || 0;
    if (cd > 0) return null;
    const mood = moodOf(member);
    let bucket = 'high_mood';
    if (st.reputation.heat >= 55) bucket = 'heat_high';
    else if (mood < 45) bucket = 'low_mood';
    else if (empire.state.heat > 40) bucket = 'war';
    const intro = BARK_INTROS[Math.floor(rng() * BARK_INTROS.length)];
    const pool = BARK_TOPICS[bucket];
    const body = pool[Math.floor(rng() * pool.length)];
    const th = member.thoughts.find(t => t.expiresDay >= empire.state.day);
    const tail = th ? ' (' + th.text + ')' : '';
    st.barkCooldowns[member.id] = 10;
    return member.name + ': "' + intro + ' ' + body + '"' + tail;
  }

  // ---------- 5. Dual Economy & Police Heat / Bribes ----------
  function addDirtyCash(amt) {
    st.dirtyCash = Math.max(0, Math.round(st.dirtyCash + amt));
    st.reputation.feared = clamp(st.reputation.feared + 1, 0, 100);
    return st.dirtyCash;
  }
  function launder(amt) {
    const cleanAmt = Math.min(st.dirtyCash, Math.round(amt || 0));
    if (cleanAmt <= 0) return { ok: false, why: 'no-dirty-cash' };
    const net = Math.round(cleanAmt * 0.85);
    st.dirtyCash -= cleanAmt;
    wallet.add(net, 'launder');
    return { ok: true, spentDirty: cleanAmt, gainedClean: net, fee: cleanAmt - net };
  }
  function reportCrime(severity = 10) {
    st.reputation.heat = clamp(st.reputation.heat + severity, 0, 100);
    st.reputation.feared = clamp(st.reputation.feared + severity * 0.4, 0, 100);
    st.reputation.liked = clamp(st.reputation.liked - severity * 0.25, 0, 100);
    if (st.reputation.heat >= 70) triggerRaid('police');
    return { heat: st.reputation.heat };
  }
  function payBribe(cost = 150) {
    if (!wallet.spend(cost, 'police-bribe')) return { ok: false, why: 'cannot-afford', cost };
    st.reputation.heat = Math.max(0, st.reputation.heat - 35);
    addChronicle('bribe', 'Paid $' + cost + ' precinct bribe — heat dropped.');
    return { ok: true, heat: st.reputation.heat };
  }
  function triggerRaid(source = 'police') {
    const targets = [...empire.sites.values()].filter(s => s.state === 'yours' && s.biz && s.biz.type !== 'hq' && s.smashedDays === 0);
    if (!targets.length) return { ok: false, why: 'no-target' };
    const target = targets[Math.floor(rng() * targets.length)];
    // Cover upgrade reduces raid chance (20% deflection per level above 1)
    const deflectChance = (target.biz.level.cover - 1) * 0.18;
    if (rng() < deflectChance) {
      addChronicle('raid-deflected', 'Cover deflected a ' + source + ' raid at ' + target.name + '!');
      return { ok: true, deflected: true, siteId: target.id };
    }
    target.smashedDays = 2;
    st.raidCount++;
    addChronicle('raid', source + ' raided ' + target.name + ' (closed 2 days)!');
    st.missions.unshift({
      id: 'm-' + (st.seq++), kind: 'defense', title: 'Repair/defend ' + target.name,
      reward: 120, done: false, targetId: target.id,
    });
    return { ok: true, deflected: false, siteId: target.id };
  }

  // ---------- 6. Diplomacy State Machine (AI-to-AI + Player) ----------
  function relationOf(a, b) {
    ensureFactions();
    return st.relations[relKey(a, b)] ?? 0;
  }
  function adjustRelation(a, b, delta) {
    if (a === b) return 0;
    ensureFactions();
    const k = relKey(a, b);
    st.relations[k] = clamp((st.relations[k] ?? 0) + delta, -100, 100);
    return st.relations[k];
  }
  function treatyList(a, b) {
    ensureFactions();
    return st.treaties[relKey(a, b)] || [];
  }
  function proposeDeal(from, to, kind, opts = {}) {
    ensureFactions();
    const fTo = st.factions[to];
    if (!fTo || fTo.absorbed || from === to) return { ok: false, why: 'bad-faction' };
    const rel = relationOf(from, to);
    const fFrom = st.factions[from];
    const strengthDiff = (fFrom ? fFrom.power : 10) - fTo.power;
    const score = rel + strengthDiff * 0.8 + (opts.gift ? opts.gift / 15 : 0) + (fTo.hooks * 15) + (from === 'pink' ? empire.state.fame * 0.4 : 0);
    const need = {
      trade: -10, standing_order: 5, business_arrangement: 15, tribute: 25,
      protection: 10, truce: -5, defense_pact: 30, alliance: 45, client_state: 55,
    }[kind] ?? 20;
    // Proud bosses refuse tribute unless heavily coerced
    const personalityMod = (fTo.personality === 'proud' && kind === 'tribute') ? -30
      : (fTo.personality === 'cautious' && kind === 'protection') ? 20
      : (fTo.personality === 'greedy' && opts.gift) ? 18 : 0;
    if (opts.gift && from === 'pink' && !wallet.spend(opts.gift, 'diplomacy-gift')) {
      return { ok: false, why: 'cannot-afford', cost: opts.gift };
    }
    if (score + personalityMod < need) {
      adjustRelation(from, to, -3);
      return { ok: false, why: 'refused', score: Math.round(score + personalityMod), need };
    }
    const list = st.treaties[relKey(from, to)];
    if (!list.includes(kind)) list.push(kind);
    adjustRelation(from, to, 12);
    st.influence += (from === 'pink' ? 3 : 0);
    addChronicle('treaty', from + ' signed ' + kind + ' with ' + fTo.name);
    return { ok: true, kind, with: to, relation: relationOf(from, to) };
  }
  function sitDown(targetId, approach = 'persuade', dealKind = 'trade') {
    ensureFactions();
    const f = st.factions[targetId];
    if (!f || f.absorbed) return { ok: false, why: 'bad-faction' };
    const bonus = approach === 'intimidate'
      ? st.reputation.feared * 0.6 + (f.personality === 'cautious' ? 20 : -10)
      : st.reputation.liked * 0.5 + (getHero().id === 'jester' ? 15 : 0);
    const gift = Math.round(clamp(bonus * 6, 0, 400));
    const r = proposeDeal('pink', targetId, dealKind, { gift: 0 });
    if (r.ok) return { ok: true, outcome: 'deal-struck', deal: r, approach };
    if (bonus >= 25) {
      const list = st.treaties[relKey('pink', targetId)];
      if (!list.includes(dealKind)) list.push(dealKind);
      adjustRelation('pink', targetId, 10);
      addChronicle('sit-down', 'Sit-down won over ' + f.name + ' (' + approach + ') → ' + dealKind);
      return { ok: true, outcome: 'sit-down-won', kind: dealKind, approach, bonus: Math.round(gift) };
    }
    adjustRelation('pink', targetId, -6);
    return { ok: false, why: 'sit-down-failed', approach };
  }
  function enticeAbsorb(targetId, gift = 350) {
    ensureFactions();
    const f = st.factions[targetId];
    if (!f || f.absorbed || targetId === 'pink') return { ok: false, why: 'bad-faction' };
    const rel = relationOf('pink', targetId);
    const readiness = rel + empire.state.fame * 0.9 + (gift / 10) + f.hooks * 20 - f.power * 0.8;
    if (readiness < 45) return { ok: false, why: 'not-convinced', readiness: Math.round(readiness), need: 45 };
    if (gift > 0 && !wallet.spend(gift, 'entice:' + targetId)) return { ok: false, why: 'cannot-afford', cost: gift };
    f.absorbed = true;
    // Flip every district & site owned by this faction to Pink Cloud!
    let flipped = 0;
    for (const d of empire.districts.values()) {
      if (d.faction && d.faction.id === targetId) {
        d.faction = { id: 'pink', name: 'Pink Cloud', color: 0xff2e88 };
      }
      for (const s of empire.siteList(d)) {
        if (s.owner === targetId) {
          s.owner = 'pink'; s.state = 'yours'; s.defenders = 0; flipped++;
        }
      }
    }
    // Former leader joins as lieutenant!
    const leader = makeRecruit({ name: f.name + ' Boss', profession: 'enforcer', skill: 65, loyalty: 75 });
    leader.role = 'lieutenant';
    st.crew.push(leader);
    empire.state.fame += 10;
    st.influence += 8;
    addChronicle('absorb', f.name + ' joined Pink Cloud! (' + flipped + ' sites absorbed, boss joined as lieutenant)');
    checkVictory();
    return { ok: true, absorbed: targetId, flipped, lieutenant: leader.name };
  }
  function addHook(targetId) {
    ensureFactions();
    const f = st.factions[targetId];
    if (!f || f.absorbed) return { ok: false, why: 'bad-faction' };
    f.hooks++;
    addChronicle('hook', 'Gained leverage hook on ' + f.name + ' (' + f.hooks + ' total)');
    return { ok: true, hooks: f.hooks };
  }
  function issueLoan(targetId, amount = 300, interest = 0.25) {
    if (!wallet.spend(amount, 'loan:' + targetId)) return { ok: false, why: 'cannot-afford', cost: amount };
    const loan = { id: 'ln-' + (st.seq++), from: 'pink', to: targetId, amount, due: Math.round(amount * (1 + interest)), dueDay: empire.state.day + 10, defaulted: false };
    st.loans.push(loan);
    adjustRelation('pink', targetId, 10);
    return { ok: true, loan };
  }
  function killLeader(targetId) {
    ensureFactions();
    const f = st.factions[targetId];
    if (!f || !f.leaderAlive) return { ok: false, why: 'already-down' };
    f.leaderAlive = false;
    st.worldFlags.push({ flag: 'leader-fallen:' + targetId, day: empire.state.day });
    for (const d of empire.districts.values()) {
      if (d.faction && d.faction.id === targetId) d.prosperity = Math.max(15, d.prosperity - 15);
    }
    addChronicle('world-state', f.name + ' leader fell — district prices dropped & patrols shook!');
    checkVictory();
    return { ok: true, flag: 'leader-fallen:' + targetId };
  }

  // Coalition Rule: any faction controlling >= 40% of districts triggers coalition
  function evaluateCoalition() {
    const total = empire.districts.size;
    if (total === 0) return null;
    const counts = {};
    for (const d of empire.districts.values()) {
      const id = d.faction && d.faction.id;
      if (id) counts[id] = (counts[id] || 0) + 1;
    }
    for (const [id, n] of Object.entries(counts)) {
      if (n / total >= 0.4 && id !== st.coalitionAgainst) {
        st.coalitionAgainst = id;
        addChronicle('coalition', '⚠ Coalition formed against ' + id + ' (holds ' + Math.round((n / total) * 100) + '% of districts)!');
        for (const other of Object.keys(st.factions)) {
          if (other !== id && !st.factions[other].absorbed) adjustRelation(other, id, -20);
        }
        return id;
      }
    }
    return st.coalitionAgainst;
  }

  // ---------- 7. Victory Paths (4 ways to win) ----------
  function checkVictory() {
    if (st.victory) return st.victory;
    const rivalFactions = Object.values(st.factions).filter(f => f.id !== 'pink' && !f.absorbed && f.leaderAlive);
    const allDistricts = [...empire.districts.values()];
    const allHQs = allDistricts.filter(d => empire.siteList(d).some(s => s.biz && s.biz.type === 'hq'));
    const ownedHQs = allHQs.filter(d => empire.siteList(d).some(s => s.biz && s.biz.type === 'hq' && s.state === 'yours'));
    const wholesaleCount = allDistricts.filter(d => empire.isWholesale(d)).length;

    if (rivalFactions.length === 0 && Object.keys(st.factions).length > 1) {
      st.victory = { path: 'all-factions', day: empire.state.day, title: 'All Factions Absorbed or Eliminated' };
    } else if (allHQs.length > 0 && ownedHQs.length === allHQs.length) {
      st.victory = { path: 'all-hqs', day: empire.state.day, title: 'Every District HQ Owned' };
    } else if (wallet.get() >= 25000 && wholesaleCount >= 2 && empire.state.fame >= 100) {
      st.victory = { path: 'soul-throne-222', day: empire.state.day, title: 'Soul Throne 222 Built' };
    } else if (empire.state.fame >= 200) {
      st.victory = { path: 'fame-legend', day: empire.state.day, title: 'Legendary Soul Fame' };
    }
    if (st.victory) addChronicle('victory', '👑 VICTORY: ' + st.victory.title + ' (Day ' + st.victory.day + ')!');
    return st.victory;
  }

  // ---------- 8. Day Tick: Crew Wages/Defection, AI Diplomacy, Director ----------
  function onDay() {
    const day = empire.state.day;
    if (day === st.lastDirectorDay) return;
    st.lastDirectorDay = day;

    // 1. Crew wages, needs, loyalty & defection
    for (const m of st.crew) {
      if (m.defectedTo) continue;
      m.needs.rest = clamp(m.needs.rest - 6, 0, 100);
      m.needs.fun = clamp(m.needs.fun - 4, 0, 100);
      m.needs.safety = clamp(m.needs.safety - (st.reputation.heat > 50 ? 10 : 2), 0, 100);
      if (wallet.spend(m.wage, 'crew-wage:' + m.id)) {
        m.needs.pay = clamp(m.needs.pay + 15, 0, 100);
        m.loyalty = clamp(m.loyalty + 2, 0, 100);
      } else {
        m.needs.pay = clamp(m.needs.pay - 25, 0, 100);
        m.loyalty = clamp(m.loyalty - 15, 0, 100);
        addThought(m, 'unpaid');
      }
      if (!m.assignedDistrict && m.role === 'soldier') m.ignoredDays++;
      if (m.ignoredDays >= 8) {
        m.loyalty = clamp(m.loyalty - 5, 0, 100);
        addThought(m, 'ignored');
      }
      if (m.loyalty <= 10) {
        const rivals = Object.values(st.factions).filter(f => f.id !== 'pink' && !f.absorbed);
        const dest = rivals.length ? rivals[Math.floor(rng() * rivals.length)].id : 'rival';
        m.defectedTo = dest;
        addChronicle('defection', m.name + ' defected to ' + dest + '!');
        st.missions.unshift({ id: 'm-' + (st.seq++), kind: 'revenge', title: 'Bring back / confront ' + m.name, reward: 150, done: false });
      }
    }

    // 2. Loans due
    for (const ln of st.loans) {
      if (ln.defaulted || day < ln.dueDay) continue;
      if (rng() < 0.7) {
        wallet.add(ln.due, 'loan-repaid:' + ln.to);
        addChronicle('loan', ln.to + ' repaid $' + ln.due + ' loan!');
        ln.defaulted = true;
      } else {
        ln.defaulted = true;
        adjustRelation('pink', ln.to, -25);
        addChronicle('loan-default', ln.to + ' defaulted on loan — casus belli!');
        st.missions.unshift({ id: 'm-' + (st.seq++), kind: 'collection', title: 'Collect overdue debt from ' + ln.to, reward: ln.due, done: false });
      }
    }

    // 3. AI-to-AI living diplomacy (factions deal with EACH OTHER every 3 days!)
    if (day % 3 === 0) {
      const active = Object.values(st.factions).filter(f => f.id !== 'pink' && !f.absorbed && f.leaderAlive);
      if (active.length >= 2) {
        const a = active[Math.floor(rng() * active.length)];
        const b = active[Math.floor(rng() * active.length)];
        if (a !== b) {
          const kind = TREATIES[Math.floor(rng() * 3)]; // trade / standing_order / business_arrangement
          proposeDeal(a.id, b.id, kind, {});
        }
      }
    }

    // 4. Storyteller director (threat scales with wealth)
    const wealth = wallet.get();
    if (day % 5 === 0) {
      if (empire.state.stock.entry === 0 && empire.state.stock.flagship === 0) {
        st.missions.unshift({ id: 'm-' + (st.seq++), kind: 'shortage', title: 'Restock factories — shops running dry!', reward: 90, done: false });
      } else if (wealth > 3500 && rng() < 0.35) {
        triggerRaid('rival-crew');
      }
    }

    // 5. Passive Pink Cloud cooling + coalition + victory check
    st.reputation.heat = Math.max(0, st.reputation.heat - 2);
    evaluateCoalition();
    checkVictory();
    if (st.missions.length > 10) st.missions.length = 10;
  }

  function tick(dt) {
    if (st.heroCooldown > 0) st.heroCooldown = Math.max(0, st.heroCooldown - dt);
    if (st.ap < st.maxAp) {
      st.apRegen += dt;
      if (st.apRegen >= 6) { st.apRegen = 0; st.ap = Math.min(st.maxAp, st.ap + 1); }
    }
    for (const k of Object.keys(st.barkCooldowns)) {
      st.barkCooldowns[k] -= dt;
      if (st.barkCooldowns[k] <= 0) delete st.barkCooldowns[k];
    }
    if (empire.state.day !== st.lastDirectorDay) onDay();
  }

  function serialize() { return { v: 1, ...st }; }
  function load(data) {
    if (!data || data.v !== 1) return false;
    Object.assign(st, data);
    ensureFactions();
    return true;
  }

  function audit() {
    ensureFactions();
    return {
      hero: getHero().name,
      ap: st.ap + '/' + st.maxAp,
      crewStance: st.crewStance,
      crewActive: st.crew.filter(c => !c.defectedTo).length,
      crewDefected: st.crew.filter(c => c.defectedTo).length,
      rings: activeRings().map(r => r.name),
      reputation: { ...st.reputation },
      dirtyCash: st.dirtyCash,
      influence: st.influence,
      coalitionAgainst: st.coalitionAgainst,
      missions: st.missions.length,
      worldFlags: st.worldFlags.length,
      victory: st.victory,
    };
  }

  return {
    state: st, tick, onDay,
    getHero, setHero, useSignatureAbility, setCrewStance,
    activeRings,
    hireCrew, assignRole, boostBond, recoverCrew, moodOf, barkFor, addThought,
    addDirtyCash, launder, reportCrime, payBribe, triggerRaid,
    relationOf, adjustRelation, treatyList, proposeDeal, sitDown, enticeAbsorb, addHook, issueLoan, killLeader,
    evaluateCoalition, checkVictory,
    serialize, load, audit,
  };
}
