// Eye module: rival-ledger — named street rivals who remember you.
// Why: Pope Dec 29-30 — nemesis/rival was on the Soul Notes harvest
//   list; factions fight each other, chill dialogue, kill confirms.
//   alliance-ledger made factions remember; no individual enemy had
//   a name, a grudge, or a reason the player would hunt HIM back.
// Research 2026-12-30 patterns only (no code copied; note WB patent
//   US 10,926,179 on the Mordor system to 2036 — this is an original
//   street-ledger design, mechanics re-derived for our economy):
//  - Mordor/War studies: named captains with traits, memory of kill/
//    flee/wound surfaced as taunt next meeting, killer promoted and
//    sheds weakness, every fight has non-death exits (flee, retreat,
//    spare/humiliate) so rivals survive to continue, scarred cheat-
//    death returns, hierarchy vacancies promote underlings, player
//    picks own revenge target from the insult.
//  - Cloned viper-mods/mod-nemesis-system (GPL-3, nemesis-study/
//    read-only, nothing run/copied): persistent hierarchy across
//    factions, power rank + weapon tier + strengths/weaknesses +
//    encounter history, ambushes suppressed in missions, bounty on
//    defeat, dossier + mark-and-hunt vendetta.
// Compared vs us: field ahead bodies/voices/dossier UI. Ours ahead:
//   rival fused to turf (home block), market (bounty/fence), alliance
//   (faction attitude), crew (spared rival can be recruited), bark
//   seam — quotes REPORT only, caller owns treasury/bodies.
// Design: sim-only, deterministic — caller passes rolls, no RNG here.

export const RANKS = ['marked', 'enforcer', 'captain', 'shot-caller', 'kingpin'];
export const STRENGTHS = { armored: 0.7, sharpshooter: 1.3, ambush: 1.25, relentless: 1.15, connected: 1.1 };
export const WEAKNESSES = { 'fears-fire': 'fire', 'fears-dogs': 'dogs', 'glass-jaw': 'melee', 'slow-reload': 'rush', 'hates-heights': 'rooftop' };
// memory interest: which past event a rival throws in your face first
const INTEREST = { killedPlayer: 100, humiliatedPlayer: 90, scarredByPlayer: 80,
  sparedByPlayer: 70, playerFled: 60, escapedPlayer: 50, robbedPlayer: 85, recruited: 40 };

export function createRivalLedger() {
  const rivals = new Map(); // id -> rival
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function addRival({ id, name, faction, homeBlock = null, rank = 0, strengths = [], weaknesses = [] }) {
    if (rivals.has(id)) return { ok: false, reason: 'exists' };
    const r = { id, name, faction, homeBlock, rank: clamp(rank, 0, 4),
      strengths: [...strengths], weaknesses: [...weaknesses],
      memory: [], scars: 0, alive: true, recruited: false, returns: 0,
      grudge: 0, respect: 0, lastSeenTick: 0, epithet: null };
    rivals.set(id, r);
    return { ok: true, rival: view(r) };
  }
  const view = r => ({ ...r, rankName: RANKS[r.rank], strengths: [...r.strengths],
    weaknesses: [...r.weaknesses], memory: r.memory.map(m => ({ ...m })) });
  const get = id => rivals.get(id) || null;

  // combat math: strengths scale damage dealt, a matched weakness
  // exploit scales damage taken — intel (below) is how you learn it
  function powerOf(id) {
    const r = get(id); if (!r) return null;
    let p = 1 + r.rank * 0.35 + r.scars * 0.05;
    for (const s of r.strengths) p *= STRENGTHS[s] ?? 1;
    return Math.round(p * 100) / 100;
  }
  function exploitMult(id, tactic) {
    const r = get(id); if (!r) return 1;
    return r.weaknesses.some(w => WEAKNESSES[w] === tactic) ? 1.8 : 1;
  }
  // intel: pay (quote only) or interrogate a lower rank to reveal
  // one unknown trait at a time; kingpins cost more
  function intelQuote(id, known = []) {
    const r = get(id); if (!r || !r.alive) return { ok: false, reason: 'gone' };
    const hidden = [...r.strengths, ...r.weaknesses].filter(t => !known.includes(t));
    if (!hidden.length) return { ok: false, reason: 'fully-known' };
    return { ok: true, cost: 50 * (r.rank + 1), reveals: hidden[0], hiddenLeft: hidden.length - 1 };
  }

  function remember(r, type, tick, detail = '') {
    r.memory.push({ type, tick, detail });
    if (r.memory.length > 24) r.memory.shift();
    r.lastSeenTick = tick;
  }
  // the bark seam: most interesting memory wins the greeting
  function greetingFor(id) {
    const r = get(id); if (!r) return null;
    if (!r.memory.length) return { bark: 'rival:first-meeting', memory: null };
    const best = [...r.memory].sort((a, b) =>
      (INTEREST[b.type] ?? 0) - (INTEREST[a.type] ?? 0) || b.tick - a.tick)[0];
    return { bark: 'rival:' + best.type, memory: best, epithet: r.epithet };
  }

  // encounter outcomes — every exit writes memory, death is not default
  function recordEncounter(id, outcome, { tick = 0, tactic = null, roll = 1 } = {}) {
    const r = get(id); if (!r || !r.alive) return { ok: false, reason: 'gone' };
    const out = { ok: true, id, outcome, promoted: false, epithet: r.epithet };
    if (outcome === 'killedPlayer') {
      remember(r, 'killedPlayer', tick);
      r.grudge = clamp(r.grudge - 10, 0, 100); r.respect = clamp(r.respect + 5, 0, 100);
      if (r.rank < 4) { r.rank++; out.promoted = true; }
      if (r.weaknesses.length) out.shedWeakness = r.weaknesses.shift(); // victory teaches
      r.epithet = r.epithet || 'the Gravewalker-Bane'.replace('Gravewalker', 'Block');
      out.bark = 'rival:killedPlayer';
    } else if (outcome === 'playerFled') {
      remember(r, 'playerFled', tick); r.respect = clamp(r.respect - 8, 0, 100);
      out.bark = 'rival:playerFled';
    } else if (outcome === 'escapedPlayer') { // wounded, got away, scarred
      remember(r, 'escapedPlayer', tick); r.scars++;
      remember(r, 'scarredByPlayer', tick, tactic || '');
      r.grudge = clamp(r.grudge + 25, 0, 100); out.bark = 'rival:scarredByPlayer';
    } else if (outcome === 'sparedByPlayer') {
      remember(r, 'sparedByPlayer', tick);
      r.respect = clamp(r.respect + 30, 0, 100); r.grudge = clamp(r.grudge - 20, 0, 100);
      out.recruitable = r.respect >= 50 && r.rank <= 2; out.bark = 'rival:sparedByPlayer';
    } else if (outcome === 'humiliatedPlayer') { // downed you, let you crawl
      remember(r, 'humiliatedPlayer', tick); r.respect = clamp(r.respect - 15, 0, 100);
      out.vendetta = true; out.bark = 'rival:humiliatedPlayer';
    } else if (outcome === 'robbedPlayer') {
      remember(r, 'robbedPlayer', tick); out.vendetta = true; out.bark = 'rival:robbedPlayer';
    } else if (outcome === 'killedByPlayer') {
      remember(r, 'killedByPlayer', tick);
      // cheat-death: rarer each return, never for a recruited rival,
      // exploit-tactic kills stick (you did your homework)
      const exploited = tactic && exploitMult(id, tactic) > 1;
      const chance = exploited ? 0 : 0.2 / (r.returns + 1);
      if (!r.recruited && roll < chance) {
        r.returns++; r.scars += 2; r.grudge = clamp(r.grudge + 40, 0, 100);
        r.epithet = ['the Scarred', 'the Unkillable', 'the Vengeful'][Math.min(r.returns - 1, 2)];
        out.cheatedDeath = true; out.epithet = r.epithet; out.bark = 'rival:returned';
      } else {
        r.alive = false; out.bounty = bountyFor(id);
        out.vacancy = { faction: r.faction, rank: r.rank, homeBlock: r.homeBlock };
        out.bark = 'rival:dead';
      }
    } else return { ok: false, reason: 'unknown-outcome' };
    out.rank = r.rank; out.rankName = RANKS[r.rank]; out.power = powerOf(id);
    return out;
  }

  function bountyFor(id) {
    const r = get(id); if (!r) return 0;
    return Math.round(100 * (r.rank + 1) * (1 + r.returns * 0.5) + r.grudge);
  }
  // vacancy: strongest living same-faction underling steps up
  function fillVacancy(faction) {
    const pool = [...rivals.values()].filter(r => r.alive && !r.recruited && r.faction === faction)
      .sort((a, b) => powerOf(b.id) - powerOf(a.id));
    if (!pool.length) return { ok: false, reason: 'no-successor' };
    const heir = pool[0];
    if (heir.rank < 4) heir.rank++;
    return { ok: true, heir: heir.id, rank: heir.rank, rankName: RANKS[heir.rank] };
  }
  // spared + respected rivals can flip to crew (crew-ledger seam)
  function recruit(id, { tick = 0 } = {}) {
    const r = get(id); if (!r || !r.alive) return { ok: false, reason: 'gone' };
    if (r.recruited) return { ok: false, reason: 'already-crew' };
    if (r.respect < 50) return { ok: false, reason: 'no-respect', respect: r.respect };
    if (r.rank > 2) return { ok: false, reason: 'too-big-to-flip' };
    r.recruited = true; remember(r, 'recruited', tick);
    return { ok: true, id, wageQuote: 40 * (r.rank + 1), bark: 'rival:recruited' };
  }
  // ambush pressure: grudge + rank hunt you, suppressed in safe zone /
  // story mission / allied faction (alliance-ledger attitude seam)
  function ambushCheck(id, { inSafeZone = false, inMission = false, attitude = 'neutral', roll = 1 } = {}) {
    const r = get(id); if (!r || !r.alive || r.recruited) return { ambush: false, reason: 'inactive' };
    if (inSafeZone) return { ambush: false, reason: 'safe-zone' };
    if (inMission) return { ambush: false, reason: 'mission' };
    if (attitude === 'allied' || attitude === 'truce') return { ambush: false, reason: 'pact' };
    const chance = clamp(0.05 + r.grudge / 400 + r.rank * 0.03, 0, 0.6);
    return { ambush: roll < chance, chance: Math.round(chance * 1000) / 1000,
      crewSize: 1 + r.rank, bark: 'rival:ambush' };
  }
  // vendetta board: who the player most wants settled, worst first
  function vendettaBoard() {
    return [...rivals.values()].filter(r => r.alive && !r.recruited)
      .map(r => ({ id: r.id, name: r.name, epithet: r.epithet, faction: r.faction,
        rankName: RANKS[r.rank], bounty: bountyFor(r.id),
        heat: r.memory.reduce((s, m) => s + (INTEREST[m.type] ?? 0), 0) + r.grudge }))
      .sort((a, b) => b.heat - a.heat);
  }
  function validate() {
    const problems = [];
    for (const r of rivals.values()) {
      if (r.rank < 0 || r.rank > 4) problems.push(r.id + ':rank');
      if (r.memory.length > 24) problems.push(r.id + ':memory-cap');
      if (r.recruited && !r.alive) problems.push(r.id + ':dead-crew');
    }
    return { ok: problems.length === 0, problems, count: rivals.size };
  }
  return { addRival, get: id => { const r = get(id); return r ? view(r) : null; },
    powerOf, exploitMult, intelQuote, greetingFor, recordEncounter,
    bountyFor, fillVacancy, recruit, ambushCheck, vendettaBoard, validate };
}
