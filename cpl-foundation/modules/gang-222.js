// =====================================================================
// PINK CLOUD — gang.js  (isolated rival-gang module, pure logic)
// THE 222 FACETS — one woman, six facets. Rival crew the player fights,
// and the same six facets are avatar-change options for the player.
//
// PIVOT (Pope, Dec 30 2026): the gang is six facets of the uploaded
// freckled woman (reference below) — Original, Pink Braids, Blonde Bob,
// Teal Pigtails, Red Waves, Silver Ponytail. Same face, same freckles,
// pink/black branded, tattoos Betty Plush / 222 / PLT. Hair + outfit +
// role are what change facet to facet. This supersedes the earlier
// ACID TAX roster in this folder; GANG.md is the other hands' doc and
// was not edited here.
//
// PURE LOGIC, RENDERER-FREE: no THREE, no DOM, no timers, no I/O.
// The game layer reads roster/colorway data to dress GLBs, feeds events
// in, and applies the intents that come out (move target, fire, bark).
// Deterministic when an rng is injected. Node: require('./gang.js').
// Browser: plain script include, exposes globalThis.Facets222.
// Does not touch prototype index/modules — wiring is a later step.
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------
const REFERENCE_IMAGE = '~/workspace/user/files/1000001969_17_cfw2.jpg';

const GANG = Object.freeze({
  id: 'the-222-facets',
  name: 'THE 222 FACETS',
  motto: 'One face. Six ways you lose.',
  referenceImage: REFERENCE_IMAGE,
  // Pink/black branded — deliberately on-brand, not anti-pink: the
  // horror is that she looks like the brand because she IS the brand.
  colors: Object.freeze({
    pink: '#ff7eb6', hotPink: '#ff2e88', palePink: '#ffd3e6',
    black: '#141014', ink: '#241722', silver: '#c9ccd6',
  }),
  // Shared by every facet — the sculpt/GLB identity lock.
  sharedIdentity: Object.freeze({
    sameWoman: true,
    freckles: 'dense across nose bridge and both cheeks',
    brows: 'strong dark arched brows',
    lashes: 'long lashes, winged liner',
    lips: 'full lips, gloss',
    necklace: 'silver chain, butterfly pendant',
    brand: 'pink/black Betty Plush branded clothing, logo on the garment',
    tattoos: Object.freeze(['Betty Plush', '222', 'PLT']),
  }),
});

// ---------------------------------------------------------------------
// Roster — 6 facets, 6 roles. Stats: speed m/s, hp, accuracy 0..1,
// aggression 0..1 (how fast she closes / how rarely she backs off).
// weaponPreference ids match the guns module catalog ids.
// ---------------------------------------------------------------------
const ROSTER = Object.freeze([
  {
    id: 'original', name: 'Original', facet: 'Original', role: 'boss',
    hair: { style: 'long straight, center part', color: '#171114' },
    colors: { primary: '#ffd3e6', secondary: '#141014', accent: '#ff2e88' },
    outfit: 'pale-pink off-shoulder top, black trim and bow, black mini skirt, pink/black Betty Plush logo across the top, strappy heels',
    tattooPlacements: { 'Betty Plush': 'left collarbone script', '222': 'right wrist', 'PLT': 'left ankle' },
    weaponPreference: 'gold-1911', weaponFallback: 'glock',
    stats: { speed: 3.4, hp: 260, accuracy: 0.82, aggression: 0.65, range: 26, damage: 22 },
    bountyBase: 2222,
    avatar: { starter: true, price: 0, respectRequired: 0 },
    personality: 'The prime facet. Calm, amused, parleys first, retreats last — if she leaves, the others were already gone.',
  },
  {
    id: 'pink-braids', name: 'Pink Braids', facet: 'Pink Braids', role: 'lookout',
    hair: { style: 'long pink box braids with black beads', color: '#ff7eb6' },
    colors: { primary: '#ff2e88', secondary: '#141014', accent: '#ffd3e6' },
    outfit: 'hot-pink cropped Betty Plush hoodie, black cargos, pink sneakers, 222 cap worn backwards',
    tattooPlacements: { 'Betty Plush': 'right forearm', '222': 'left side of neck', 'PLT': 'right calf' },
    weaponPreference: 'tec9', weaponFallback: 'glock',
    stats: { speed: 4.6, hp: 110, accuracy: 0.55, aggression: 0.45, range: 18, damage: 9 },
    bountyBase: 600,
    avatar: { starter: false, price: 900, respectRequired: 5 },
    personality: 'Street eyes. Spots the player a block early, calls it in, harasses from cover. Weakest straight fight, hardest to corner.',
  },
  {
    id: 'blonde-bob', name: 'Blonde Bob', facet: 'Blonde Bob', role: 'hacker',
    hair: { style: 'sharp blonde bob, blunt ends', color: '#f2d38a' },
    colors: { primary: '#141014', secondary: '#ff7eb6', accent: '#c9ccd6' },
    outfit: 'black tailored blazer over pink Betty Plush tee, black shorts, silver chain belt, pink ankle boots',
    tattooPlacements: { 'Betty Plush': 'left ribs', '222': 'behind right ear', 'PLT': 'left wrist' },
    weaponPreference: 'glock', weaponFallback: 'beretta',
    stats: { speed: 3.8, hp: 130, accuracy: 0.68, aggression: 0.35, range: 22, damage: 12 },
    bountyBase: 850,
    avatar: { starter: false, price: 1200, respectRequired: 10 },
    personality: 'Phone witch. Jams player apps, calls the regroup, fights from the second line. Kill her first or the fight never ends.',
  },
  {
    id: 'teal-pigtails', name: 'Teal Pigtails', facet: 'Teal Pigtails', role: 'runner',
    hair: { style: 'teal twin pigtails, pink ties', color: '#1fc8c0' },
    colors: { primary: '#ff7eb6', secondary: '#141014', accent: '#1fc8c0' },
    outfit: 'pink Betty Plush tracksuit jacket, black bike shorts, teal/pink sneakers, mini backpack',
    tattooPlacements: { 'Betty Plush': 'right thigh', '222': 'left forearm', 'PLT': 'sternum, small' },
    weaponPreference: 'beretta', weaponFallback: 'glock',
    stats: { speed: 5.6, hp: 100, accuracy: 0.58, aggression: 0.55, range: 16, damage: 10 },
    bountyBase: 650,
    avatar: { starter: false, price: 900, respectRequired: 5 },
    personality: 'Fastest facet. Grabs the cash, flanks wide, flees with loot if the fight turns. Chase her or lose the money.',
  },
  {
    id: 'red-waves', name: 'Red Waves', facet: 'Red Waves', role: 'enforcer',
    hair: { style: 'long red waves over one shoulder', color: '#c81e2b' },
    colors: { primary: '#141014', secondary: '#ff2e88', accent: '#c81e2b' },
    outfit: 'black puffer vest over hot-pink Betty Plush top, black leather pants, pink combat boots',
    tattooPlacements: { 'Betty Plush': 'full left upper arm', '222': 'right shoulder blade', 'PLT': 'left hand' },
    weaponPreference: 'shotgun', weaponFallback: 'vector',
    stats: { speed: 3.0, hp: 320, accuracy: 0.5, aggression: 0.9, range: 11, damage: 30 },
    bountyBase: 1100,
    avatar: { starter: false, price: 1500, respectRequired: 15 },
    personality: 'The wall. Slow, huge hp, walks straight at you. The facet that makes parley sound like a good idea.',
  },
  {
    id: 'silver-ponytail', name: 'Silver Ponytail', facet: 'Silver Ponytail', role: 'shooter',
    hair: { style: 'high silver ponytail, pink wrap', color: '#c9ccd6' },
    colors: { primary: '#141014', secondary: '#ffd3e6', accent: '#ff2e88' },
    outfit: 'black cropped moto jacket, pale-pink Betty Plush tank, black leggings, silver/pink runners',
    tattooPlacements: { 'Betty Plush': 'spine, vertical script', '222': 'left hip', 'PLT': 'right forearm' },
    weaponPreference: 'fal', weaponFallback: 'vector',
    stats: { speed: 4.0, hp: 140, accuracy: 0.9, aggression: 0.5, range: 42, damage: 20 },
    bountyBase: 1000,
    avatar: { starter: false, price: 1500, respectRequired: 15 },
    personality: 'Marksman. Holds the long angle, flanks to keep it, rarely misses twice. Her bark means move.',
  },
].map(m => Object.freeze(m)));

const BY_ID = Object.freeze(Object.fromEntries(ROSTER.map(m => [m.id, m])));
const BOSS_ID = 'original';

function member(id) {
  const m = BY_ID[id];
  if (!m) throw new Error('unknown facet: ' + id);
  return m;
}

// ---------------------------------------------------------------------
// Colorways — 3 per facet, material tint maps for the same GLB.
// Slots name GLB material groups; values are hex tints the renderer
// multiplies/sets. Hair keeps its facet hue family in every colorway
// (hair IS the facet tell); clothing shifts pink <-> black weight.
//   bubblegum  home colors, pink-forward
//   hot-pink   war colors, saturated
//   blackout   night/raid, black-forward, pink only as trim/tattoo ink
// ---------------------------------------------------------------------
const COLORWAY_IDS = Object.freeze(['bubblegum', 'hot-pink', 'blackout']);
const TINT_SLOTS = Object.freeze(
  ['hair', 'top', 'trim', 'bottoms', 'shoes', 'tattooInk', 'jewelry', 'accent']);

function shade(hex, f) { // f<1 darken, f>1 lighten toward white
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v =>
    Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)))));
  return '#' + ch.map(v => v.toString(16).padStart(2, '0')).join('');
}

function colorwayFor(memberId, colorwayId) {
  const m = member(memberId);
  if (!COLORWAY_IDS.includes(colorwayId)) throw new Error('unknown colorway: ' + colorwayId);
  const hair = m.hair.color;
  const maps = {
    'bubblegum': {
      hair, top: m.colors.primary, trim: '#141014', bottoms: '#241722',
      shoes: '#ff7eb6', tattooInk: '#241722', jewelry: '#c9ccd6', accent: m.colors.accent,
    },
    'hot-pink': {
      hair: shade(hair, 1.25), top: '#ff2e88', trim: '#141014', bottoms: '#141014',
      shoes: '#ff2e88', tattooInk: '#ff2e88', jewelry: '#ffd3e6', accent: '#ffd3e6',
    },
    'blackout': {
      hair: shade(hair, 0.55), top: '#141014', trim: '#ff2e88', bottoms: '#0c0a0c',
      shoes: '#141014', tattooInk: '#ff7eb6', jewelry: '#8a8f9c', accent: '#ff2e88',
    },
  };
  return Object.freeze({ memberId, colorwayId, tints: Object.freeze(maps[colorwayId]) });
}

function allColorways(memberId) {
  return COLORWAY_IDS.map(c => colorwayFor(memberId, c));
}

// Territory level picks the colorway the squad wears (readable escalation).
function colorwayForTerritory(level) {
  return level >= 5 ? 'blackout' : level >= 3 ? 'hot-pink' : 'bubblegum';
}

// ---------------------------------------------------------------------
// Barks — 222 / PLT / facet themed. Situations: parley, fight, flank,
// hurt, retreat, regroup, victory, defeat, spot (lookout/hacker call).
// ---------------------------------------------------------------------
const BARKS = Object.freeze({
  'original': {
    parley: ['You are standing in my face, baby. All six of them. Pay the 222 and walk.', 'Profit, love, tax. You owe the third one. Talk before my other faces do.'],
    fight: ['Fine. Meet the rest of me.', 'You chose every facet at once.'],
    flank: ['Girls — show him the other angles of me.'],
    hurt: ['That one counted. Remember it for the ledger.'],
    retreat: ['Not today. I keep my faces.'],
    regroup: ['To me. All of me, to me.'],
    victory: ['Collected. 222 always collects.'],
    defeat: ['You beat one face... there are five more where I came from.'],
    spot: ['I see you. I always see you — six pairs of eyes.'],
  },
  'pink-braids': {
    parley: ['Boss says talk first. I say you already owe.'],
    fight: ['You heard her! Light him up, pretty!'],
    flank: ['Going around — watch the braids, baby!'],
    hurt: ['Ow! That is going in the book!'],
    retreat: ['Nah nah nah, I am out, tell Original!'],
    regroup: ['Coming back to me — I mean to her — same thing!'],
    victory: ['Saw you coming, still got paid. 222!'],
    defeat: ['Tell my other faces... I saw him first...'],
    spot: ['Got eyes! Pink block, player, moving! All facets wake up!'],
  },
  'blonde-bob': {
    parley: ['Your phone just went quiet, did you notice? That was me being polite.'],
    fight: ['Apps down. Sisters up.'],
    flank: ['Repositioning. Your map will not help you.'],
    hurt: ['Rude. Logging that under tax.'],
    retreat: ['Disconnecting. This facet will return.'],
    regroup: ['Regroup ping sent. Converge on Original.'],
    victory: ['Signal lost. Payment received.'],
    defeat: ['System... facet... offline...'],
    spot: ['Camera three has him. Sharing to every face.'],
  },
  'teal-pigtails': {
    parley: ['Pay fast, I have somewhere to be — everywhere, actually!'],
    fight: ['Catch me if you can pay me!'],
    flank: ['Wide! Wide! Coming in cute and sideways!'],
    hurt: ['Hey! That slowed me down — barely!'],
    retreat: ['Got the cash, got the cash, BYE!'],
    regroup: ['Looping back to Original, do not blink!'],
    victory: ['Ran the bag up. Literally ran it.'],
    defeat: ['Too... fast... to fall...'],
    spot: ['Spotted! Race you to him, sisters!'],
  },
  'red-waves': {
    parley: ['Talk quick. I am the part of her that does not.'],
    fight: ['Come here. Face the red one.'],
    flank: ['I do not flank. I arrive.'],
    hurt: ['That tickled the tattoo. Again.'],
    retreat: ['Original called it. That is the only reason.'],
    regroup: ['Back to her. Nobody touches her but me.'],
    victory: ['Tax collected in person.'],
    defeat: ['The wall... has a door...'],
    spot: ['There he is. Let me introduce myself.'],
  },
  'silver-ponytail': {
    parley: ['You are in my scope and my sister is talking. Choose the talking.'],
    fight: ['Angle held. Firing.'],
    flank: ['New angle. Same face.'],
    hurt: ['Adjusting. You will not get a second one.'],
    retreat: ['Breaking angle. Covering my faces.'],
    regroup: ['Falling back to Original, eyes up.'],
    victory: ['One shot, one receipt.'],
    defeat: ['The ponytail... falls...'],
    spot: ['Target marked. 222 meters of bad day coming.'],
  },
});
const BARK_SITUATIONS = Object.freeze(
  ['parley', 'fight', 'flank', 'hurt', 'retreat', 'regroup', 'victory', 'defeat', 'spot']);

function bark(memberId, situation, rng) {
  member(memberId);
  const lines = BARKS[memberId] && BARKS[memberId][situation];
  if (!lines || !lines.length) throw new Error('no bark: ' + memberId + '/' + situation);
  const r = rng ? rng() : Math.random();
  return lines[Math.min(lines.length - 1, Math.floor(r * lines.length))];
}

// ---------------------------------------------------------------------
// Avatar-change options — the same six facets, player-side.
// Original is the starter. A facet unlocks by defeating her in a fight
// (the loop: beat a face, wear the face) OR buying her with cash +
// respect. Pure check; the game layer owns cash/respect/defeated state.
// ---------------------------------------------------------------------
function avatarOptions(state) {
  const s = state || {};
  const defeated = new Set(s.defeated || []);
  const bought = new Set(s.bought || []);
  return ROSTER.map(m => {
    const unlocked = m.avatar.starter || defeated.has(m.id) || bought.has(m.id);
    const buyable = !unlocked && (s.cash || 0) >= m.avatar.price &&
      (s.respect || 0) >= m.avatar.respectRequired;
    return {
      memberId: m.id, name: m.name, facet: m.facet, hair: m.hair,
      outfit: m.outfit, tattooPlacements: m.tattooPlacements,
      colorways: COLORWAY_IDS.slice(),
      starter: m.avatar.starter, price: m.avatar.price,
      respectRequired: m.avatar.respectRequired,
      unlocked, buyable, selectable: unlocked,
      unlockHint: m.avatar.starter ? 'Starter facet'
        : unlocked ? 'Unlocked'
        : 'Defeat ' + m.name + ' in a fight, or buy for $' + m.avatar.price +
          ' + ' + m.avatar.respectRequired + ' respect',
    };
  });
}

function selectAvatar(memberId, state) {
  const opt = avatarOptions(state).find(o => o.memberId === memberId);
  if (!opt) throw new Error('unknown facet: ' + memberId);
  if (!opt.selectable) return { ok: false, reason: 'locked', unlockHint: opt.unlockHint };
  return { ok: true, memberId, name: opt.name, colorways: opt.colorways };
}

// ---------------------------------------------------------------------
// Receipts ledger — the gang's memory. Every parley, tribute, refusal,
// first blood, defeat and retreat is a receipt; grudge is read off it.
// Hooks let the game layer persist/announce without this module doing I/O.
// ---------------------------------------------------------------------
const RECEIPT_TYPES = Object.freeze(
  ['parley', 'tribute', 'refused', 'first-blood', 'defeat', 'retreat', 'bounty-paid']);
const GRUDGE_WEIGHT = Object.freeze({
  'parley': 0, 'tribute': -2, 'refused': 1, 'first-blood': 2,
  'defeat': 3, 'retreat': 1, 'bounty-paid': -3,
});

function createLedger(hooks) {
  const entries = [];
  return {
    entries,
    record(type, detail) {
      if (!RECEIPT_TYPES.includes(type)) throw new Error('unknown receipt: ' + type);
      const entry = Object.freeze({ type, ...(detail || {}), seq: entries.length + 1 });
      entries.push(entry);
      if (hooks && hooks.onReceipt) hooks.onReceipt(entry);
      return entry;
    },
    grudge() {
      return Math.max(0, entries.reduce((sum, e) => sum + (GRUDGE_WEIGHT[e.type] || 0), 0));
    },
    count(type) { return entries.filter(e => e.type === type).length; },
  };
}

// ---------------------------------------------------------------------
// Squad composition by territory level (1..5). Facets are unique —
// there is one of each face, never duplicates. Escalation adds facets
// in street order and ends with Original herself at level 5.
// ---------------------------------------------------------------------
const MAX_ACTIVE = 6;               // perf cap: never more than six live
const SQUADS = Object.freeze({
  1: Object.freeze(['pink-braids', 'teal-pigtails']),
  2: Object.freeze(['pink-braids', 'teal-pigtails', 'blonde-bob']),
  3: Object.freeze(['pink-braids', 'teal-pigtails', 'blonde-bob', 'red-waves']),
  4: Object.freeze(['pink-braids', 'teal-pigtails', 'blonde-bob', 'red-waves', 'silver-ponytail']),
  5: Object.freeze(['original', 'pink-braids', 'blonde-bob', 'teal-pigtails', 'red-waves', 'silver-ponytail']),
});

function clampLevel(level) {
  return Math.max(1, Math.min(5, Math.round(level || 1)));
}

function squadForTerritory(level) {
  return SQUADS[clampLevel(level)].slice();
}

// Spawn plan: instances with scaled stats + stagger phase. Requests
// beyond MAX_ACTIVE (or duplicate facets) queue instead of spawning —
// the cap is a hard perf wall, not a suggestion.
function spawnSquad(level, opts) {
  const o = opts || {};
  const lvl = clampLevel(level);
  const wanted = o.memberIds || squadForTerritory(lvl);
  const hpScale = 1 + (lvl - 1) * 0.15;
  const seen = new Set();
  const active = [], queued = [];
  for (const id of wanted) {
    member(id); // validate
    if (seen.has(id) || active.length >= MAX_ACTIVE) { queued.push(id); continue; }
    seen.add(id);
    const m = member(id);
    active.push({
      memberId: id, role: m.role, state: 'patrol',
      hp: Math.round(m.stats.hp * hpScale), maxHp: Math.round(m.stats.hp * hpScale),
      stats: { ...m.stats }, weapon: m.weaponPreference,
      colorwayId: o.colorwayId || colorwayForTerritory(lvl),
      territoryLevel: lvl, phase: active.length % TICK_STAGGER,
      flankSide: active.length % 2 === 0 ? 1 : -1,
      parleyDone: false, alive: true,
    });
  }
  return { level: lvl, active, queued };
}

// ---------------------------------------------------------------------
// Perf: staggered logic ticks. Six facets max, logic runs every
// TICK_STAGGER frames per facet, phases spread so at most
// TICK_BUDGET facets think on any one frame (60fps -> ~20Hz each).
// Rendering/animation is the game layer's problem; thinking is cheap
// and never all-at-once.
// ---------------------------------------------------------------------
const TICK_STAGGER = 3;
const TICK_BUDGET = 2;

function shouldTick(instance, frame) {
  return instance.alive && (frame % TICK_STAGGER) === (instance.phase % TICK_STAGGER);
}

function planTicks(instances, frame, budget) {
  const cap = budget == null ? TICK_BUDGET : budget;
  return instances.filter(i => shouldTick(i, frame)).slice(0, cap);
}

// ---------------------------------------------------------------------
// Faction behavior. Encounter phases: patrol -> parley -> fight, with
// flank / retreat / regroup as member states inside the fight, and
// resolved (paid / wiped / escaped) as the end. PARLEY BEFORE FIRE
// (Gemini law): on first spot the gang talks, weapons down, unless
// grudge is already high or the player fires first. Nobody shoots
// during parley — stepMember enforces fire:false there.
// ---------------------------------------------------------------------
const STATES = Object.freeze(
  ['patrol', 'parley', 'fight', 'flank', 'retreat', 'regroup', 'defeated']);
const PARLEY_SECONDS = 12;
const GRUDGE_SKIPS_PARLEY = 6;
const REGROUP_DISTANCE = 30;

function tributeFor(level, grudge) {
  return Math.round((150 + clampLevel(level) * 100) * (1 + (grudge || 0) * 0.1));
}

function createEncounter(opts) {
  const o = opts || {};
  const level = clampLevel(o.level);
  const squad = spawnSquad(level, o);
  return {
    gangId: GANG.id, level, grudge: o.grudge || 0,
    phase: 'patrol', squad: squad.active, queued: squad.queued,
    ledger: o.ledger || createLedger(o.hooks),
    tributeDue: tributeFor(level, o.grudge || 0),
    parleySecondsLeft: PARLEY_SECONDS, parleyOffered: false,
    firstBloodBy: null,
  };
}

function setAll(enc, state, exceptBoss) {
  for (const i of enc.squad) {
    if (!i.alive) continue;
    if (exceptBoss && i.memberId === BOSS_ID) continue;
    i.state = state;
  }
}
function speaker(enc) { // who talks: Original if present, else senior facet alive
  const order = ['original', 'blonde-bob', 'red-waves', 'silver-ponytail', 'pink-braids', 'teal-pigtails'];
  for (const id of order) {
    const i = enc.squad.find(s => s.memberId === id && s.alive);
    if (i) return i;
  }
  return null;
}

// Events in, intents out. The game layer applies intents (bark audio/
// text, cash movement, state visuals); this module decides.
function encounterEvent(enc, event, ctx) {
  const intents = [];
  const say = (inst, situation) => {
    if (inst) intents.push({ type: 'bark', memberId: inst.memberId, situation,
      line: bark(inst.memberId, situation, ctx && ctx.rng) });
  };
  const receipt = (type, detail) => {
    const entry = enc.ledger.record(type, detail);
    intents.push({ type: 'receipt', entry });
  };
  const startFight = (why) => {
    enc.phase = 'fight';
    setAll(enc, 'fight');
    intents.push({ type: 'fight-start', why });
    say(speaker(enc), 'fight');
  };

  switch (event) {
    case 'spot-player': {
      if (enc.phase !== 'patrol') break;
      const spotter = enc.squad.find(i => i.alive && i.role === 'lookout') || speaker(enc);
      say(spotter, 'spot');
      if (enc.grudge >= GRUDGE_SKIPS_PARLEY) {
        intents.push({ type: 'parley-skipped', reason: 'grudge', grudge: enc.grudge });
        startFight('grudge');
      } else {
        enc.phase = 'parley';
        enc.parleyOffered = true;
        enc.parleySecondsLeft = PARLEY_SECONDS;
        setAll(enc, 'parley');
        receipt('parley', { level: enc.level, tributeDue: enc.tributeDue });
        intents.push({ type: 'parley-start', tributeDue: enc.tributeDue,
          seconds: PARLEY_SECONDS, speakerId: speaker(enc) && speaker(enc).memberId });
        say(speaker(enc), 'parley');
      }
      break;
    }
    case 'pay-tribute': {
      if (enc.phase !== 'parley') break;
      const paid = (ctx && ctx.amount) || 0;
      if (paid < enc.tributeDue) {
        intents.push({ type: 'tribute-short', due: enc.tributeDue, paid });
        break; // still parley; underpaying is not refusing
      }
      receipt('tribute', { amount: paid, level: enc.level });
      enc.phase = 'resolved';
      setAll(enc, 'patrol');
      intents.push({ type: 'resolved', how: 'tribute', amount: paid });
      say(speaker(enc), 'victory');
      break;
    }
    case 'refuse':
      if (enc.phase !== 'parley') break;
      receipt('refused', { level: enc.level, tributeDue: enc.tributeDue });
      startFight('refused');
      break;
    case 'parley-timeout':
      if (enc.phase !== 'parley') break;
      receipt('refused', { level: enc.level, tributeDue: enc.tributeDue, timeout: true });
      startFight('timeout');
      break;
    case 'attack-first': // player fires during patrol/parley: grudge, no more talk
      if (enc.phase === 'fight' || enc.phase === 'resolved') break;
      enc.firstBloodBy = 'player';
      receipt('first-blood', { by: 'player', phase: enc.phase });
      startFight('attacked-first');
      break;
    case 'member-defeated': {
      const inst = enc.squad.find(i => i.memberId === (ctx && ctx.memberId));
      if (inst && inst.alive) {
        inst.alive = false; inst.hp = 0; inst.state = 'defeated';
        receipt('defeat', { memberId: inst.memberId });
        say(inst, 'defeat');
        intents.push({ type: 'avatar-unlock', memberId: inst.memberId,
          hint: 'Defeated ' + member(inst.memberId).name + ' — facet unlocked as avatar' });
        intents.push({ type: 'loot', memberId: inst.memberId,
          loot: lootFor(inst.memberId, { level: enc.level, rng: ctx && ctx.rng }),
          bounty: bountyFor(inst.memberId, { level: enc.level, grudge: enc.grudge }) });
      }
      if (!enc.squad.some(i => i.alive)) {
        enc.phase = 'resolved';
        intents.push({ type: 'resolved', how: 'wiped' });
      } else if (inst && inst.memberId === BOSS_ID) {
        // Boss down: survivors break — regroup is impossible, retreat.
        setAll(enc, 'retreat');
        intents.push({ type: 'boss-down', order: 'retreat' });
      }
      break;
    }
    case 'regroup-call': { // boss (or hacker if boss absent) pulls them in
      if (enc.phase !== 'fight') break;
      const caller = speaker(enc);
      say(caller, 'regroup');
      for (const i of enc.squad) {
        if (i.alive && caller && i.memberId !== caller.memberId) i.state = 'regroup';
      }
      intents.push({ type: 'regroup', toMemberId: caller && caller.memberId });
      break;
    }
    default:
      throw new Error('unknown encounter event: ' + event);
  }
  return { phase: enc.phase, intents };
}

// Per-member step. ctx: { distToPlayer, distToBoss, bossAlive,
// playerVisible, phase } — distances in meters. Returns the member's
// next state + an intent the game layer executes (movement + fire).
const FLANK_ROLES = Object.freeze(['shooter', 'runner', 'lookout']);
const RETREAT_HP_FRAC = 0.25;
const BOSS_RETREAT_HP_FRAC = 0.15; // Original retreats last

function stepMember(inst, ctx) {
  const c = ctx || {};
  const phase = c.phase || 'patrol';
  const hpFrac = inst.maxHp ? inst.hp / inst.maxHp : 0;
  const dist = c.distToPlayer == null ? Infinity : c.distToPlayer;
  let state = inst.state;
  let intent = { move: 'hold', fire: false };

  if (!inst.alive || inst.hp <= 0) {
    inst.alive = false; state = 'defeated';
  } else if (phase === 'patrol' || phase === 'resolved') {
    state = 'patrol'; intent = { move: 'patrol-route', fire: false };
  } else if (phase === 'parley') {
    state = 'parley'; intent = { move: 'face-player', fire: false }; // parley before fire
  } else { // fight
    const retreatAt = inst.memberId === BOSS_ID ? BOSS_RETREAT_HP_FRAC : RETREAT_HP_FRAC;
    if (state === 'retreat' || hpFrac < retreatAt) {
      state = 'retreat'; intent = { move: 'away-from-player', fire: false, bark: 'retreat' };
    } else if (state === 'regroup' ||
        (inst.memberId !== BOSS_ID && c.bossAlive && (c.distToBoss || 0) > REGROUP_DISTANCE)) {
      state = 'regroup';
      intent = { move: 'to-boss', fire: false };
      if ((c.distToBoss || 0) <= REGROUP_DISTANCE / 3) state = 'fight'; // arrived
    } else if (FLANK_ROLES.includes(inst.role) && dist <= inst.stats.range * 1.2 &&
        dist > inst.stats.range * 0.35) {
      state = 'flank';
      intent = { move: inst.flankSide > 0 ? 'flank-left' : 'flank-right',
        fire: !!c.playerVisible && dist <= inst.stats.range, bark: 'flank' };
    } else {
      state = 'fight';
      intent = {
        move: dist > inst.stats.range ? 'toward-player' : 'strafe',
        fire: !!c.playerVisible && dist <= inst.stats.range,
      };
      if (inst.role === 'hacker') intent.jamApps = true; // Blonde Bob's phone jam
      if (inst.role === 'runner' && c.lootOnGround) intent.move = 'grab-loot';
    }
  }
  inst.state = state;
  return { memberId: inst.memberId, state, intent };
}

// ---------------------------------------------------------------------
// Loot + bounty. Bounty is what the block pays for beating a facet;
// it grows with territory and grudge. Loot is what she drops.
// ---------------------------------------------------------------------
const LOOT_ITEMS = Object.freeze({
  'original': ['butterfly-pendant-copy', '222-receipt-book'],
  'pink-braids': ['222-cap', 'pink-beads'],
  'blonde-bob': ['phone-jammer', 'silver-chain-belt'],
  'teal-pigtails': ['mini-backpack', 'teal-hair-ties'],
  'red-waves': ['pink-combat-boots', 'puffer-vest'],
  'silver-ponytail': ['silver-hair-wrap', 'moto-jacket'],
});

function lootFor(memberId, opts) {
  const o = opts || {};
  const m = member(memberId);
  const rng = o.rng || Math.random;
  const lvl = clampLevel(o.level);
  const base = 80 + m.bountyBase * 0.15;
  const cash = Math.round(base * (0.8 + rng() * 0.6) * (1 + (lvl - 1) * 0.2));
  return { memberId, cash, items: LOOT_ITEMS[memberId].slice(),
    ammo: m.weaponPreference, ammoCount: 12 + Math.floor(rng() * 24) };
}

function bountyFor(memberId, opts) {
  const o = opts || {};
  const m = member(memberId);
  const lvl = clampLevel(o.level);
  return Math.round(m.bountyBase * (1 + (lvl - 1) * 0.25) * (1 + (o.grudge || 0) * 0.05));
}

function squadBounty(memberIds, opts) {
  return memberIds.reduce((sum, id) => sum + bountyFor(id, opts), 0);
}

// Deterministic rng helper for tests/replays (mulberry32).
function seededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const api = {
  GANG, REFERENCE_IMAGE, ROSTER, BOSS_ID, member,
  COLORWAY_IDS, TINT_SLOTS, colorwayFor, allColorways, colorwayForTerritory,
  BARKS, BARK_SITUATIONS, bark,
  avatarOptions, selectAvatar,
  RECEIPT_TYPES, createLedger,
  MAX_ACTIVE, SQUADS, clampLevel, squadForTerritory, spawnSquad,
  TICK_STAGGER, TICK_BUDGET, shouldTick, planTicks,
  STATES, PARLEY_SECONDS, GRUDGE_SKIPS_PARLEY, REGROUP_DISTANCE,
  tributeFor, createEncounter, encounterEvent, stepMember,
  FLANK_ROLES, lootFor, bountyFor, squadBounty, seededRng,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof globalThis !== 'undefined') globalThis.Facets222 = api;
