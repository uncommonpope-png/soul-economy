// modules/clock-foundation.js — Surgeon tick 2026-12-30 12:48 CST
// (foundation only, CPL untouched): Eye city-clock into CPL
// foundation. Exact module byte-copied modules/eye/city-clock.js
// (cmp-verified, own suite 32/32 PASS). Pope law: start safe and
// peaceful in Pink Cloud, walk into war, make money first, living
// world. Every ledger wired so far ran on caller ticks with no
// hour — shops never closed, gangs fought at dawn like midnight.
// Now the foundation has a DAY: clock starts 08:00 peaceful
// morning, 1 real second = 1 game minute (24-minute day), pauses
// in blueprint. Shop hours map to real foundation places (Betty
// Plush + gun store + Market Row stall + night stall + bar +
// factory), schedules answer whereIs for shopkeeper/factoryHand/
// civilian/gangster/police/nightVendor with the priority override
// stack (story100 > event80 > condition60 > routine20), crime
// wave / rain conditions move civilians and police, hold/release
// never rewinds an interrupted NPC. streetLife(zone) prices
// footfall/witnesses/danger/policeEffectiveness from daylight —
// Pink Cloud safe zone stays calm by day, war block wakes at
// night — exposed for market/stickup/faction consumers. Phase
// changes and shop open/close transitions signal feed +
// bark-director. Zone reads the real player position.
// Honest limits: no sun/sky lighting hook yet (sky swarm owns
// visuals, daylight quote is the seam), no NPC bodies walking
// schedules yet (whereIs answers, locomotion is its own piece),
// shop gates are quotes — phone store UIs do not refuse sales
// after hours yet, multipliers recorded for consumers not yet
// consumed by market/stickup math, no clock phone UI yet.
// Pope grade owed.
import { ROLES, SHOPS, createCityClock } from './eye/city-clock.js';

export const SHOP_PLACES = {
  plushStore: 'BETTY PLUSH, Market Row (0,49)',
  gunStore: 'gun store, Market Row',
  marketStall: 'Market Row stall',
  nightStall: 'night stall, War Row',
  bar: 'PLT bar',
  factory: 'plushie factory',
};
// One named schedule answer per gang home role; colors/outfits/
// cities/coords unchanged — this only says where they should be.
export const SCHEDULE_CAST = [
  { id: 'pink-shopkeeper', role: 'shopkeeper', home: 'Soul Home' },
  { id: 'pink-factory-hand', role: 'factoryHand', home: 'Soul Home' },
  { id: 'pink-civilian', role: 'civilian', home: 'Pink Cloud' },
  { id: 'receipts-gangster', role: 'gangster', home: 'Arena Core' },
  { id: 'teal-gangster', role: 'gangster', home: 'New City' },
  { id: 'police-patrol', role: 'police', home: 'Neon Citadel' },
  { id: 'facets-night-vendor', role: 'nightVendor', home: 'Soul Arena' },
];
const SECONDS_PER_GAME_HOUR = 60; // 1s real = 1min game

export function createClockFoundation(opts = {}) {
  const onSignal = opts.onSignal || (() => {});
  const getPlayerPos = opts.getPlayerPos || (() => null);
  const clock = createCityClock({ startHour: opts.startHour ?? 8, day: 1 });
  const feed = [];
  let lastPhase = clock.now().phase;
  let lastShopOpen = Object.fromEntries(
    Object.keys(SHOPS).map(k => [k, clock.shopQuote(k).open]));

  function note(kind, data) {
    const entry = { kind, at: clock.now(), ...data };
    feed.unshift(entry); if (feed.length > 40) feed.pop();
    try { onSignal({ id: 'clock:' + kind, bark: data.bark || ('clock:' + kind),
      ...data }); } catch (e) {}
    return entry;
  }
  function zoneOf(pos) {
    if (!pos) return 'pinkCloud';
    // Pink Cloud safe block around origin / Soul Home side stays
    // calm; everywhere else prices as war block at night.
    return (Math.abs(pos.x) < 90 && pos.z > -90 && pos.z < 90)
      ? 'pinkCloud' : 'warBlock';
  }
  function transitions() {
    const now = clock.now();
    if (now.phase !== lastPhase) {
      note('phase', { from: lastPhase, to: now.phase,
        bark: 'clock:' + now.phase });
      lastPhase = now.phase;
    }
    for (const k of Object.keys(SHOPS)) {
      const open = clock.shopQuote(k).open;
      if (open !== lastShopOpen[k]) {
        note(open ? 'shop-open' : 'shop-close',
          { shop: k, place: SHOP_PLACES[k],
            bark: open ? 'bark:open-for-business' : 'bark:closed-come-back' });
        lastShopOpen[k] = open;
      }
    }
  }
  function tick(dt) {
    if (!(dt > 0)) return [];
    clock.advance(dt / SECONDS_PER_GAME_HOUR);
    transitions();
    return [];
  }
  const api = {
    clock, feed, tick,
    now: () => clock.now(),
    zone: () => zoneOf(getPlayerPos()),
    streetLife: zone => clock.streetLife(zone || zoneOf(getPlayerPos())),
    shopQuote: kind => ({ ...clock.shopQuote(kind), place: SHOP_PLACES[kind] }),
    shops: () => Object.keys(SHOPS).map(k => api.shopQuote(k)),
    whereIs: (id, role) => clock.whereIs(id, role),
    cast: () => SCHEDULE_CAST.map(c =>
      ({ ...c, ...clock.whereIs(c.id, c.role) })),
    hold: id => { clock.hold(id); return note('hold', { id }); },
    release: id => { const r = clock.release(id);
      note('release', { id, ...r }); return r; },
    setCondition: (kind, on = true) => {
      clock.setCondition(kind, on);
      return note('condition', { condition: kind, on }); },
    addOverride: o => clock.addOverride(o),
    clearOverride: id => clock.clearOverride(id),
    sleepUntil: h => { const r = clock.sleepUntil(h);
      transitions(); note('sleep', { sleptHours: r.sleptHours,
        skippedOpenings: r.skippedOpenings }); return r; },
    advanceHours: h => { const r = clock.advance(h);
      transitions(); return r; },
    catalog: () => ({ roles: ROLES, shops: SHOPS, places: SHOP_PLACES,
      cast: SCHEDULE_CAST, secondsPerGameHour: SECONDS_PER_GAME_HOUR }),
    audit: () => ({ now: clock.now(), zone: api.zone(),
      streetLife: api.streetLife(), shops: api.shops(),
      cast: api.cast(), validate: clock.validate(),
      feed: feed.slice(0, 8) }),
  };
  return api;
}

export function installClockFoundation(opts = {}) {
  const player = opts.player || null;
  const api = createClockFoundation({
    getPlayerPos: () => player && player.position
      ? { x: player.position.x, z: player.position.z } : null,
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('clock', e); else console.warn('clock', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('clock-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__clock = api;
  return api;
}
