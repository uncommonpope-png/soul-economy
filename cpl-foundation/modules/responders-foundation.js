// modules/responders-foundation.js — Surgeon tick 2026-12-30 11:33 CST
// (foundation only, CPL untouched): Eye faction-responders into CPL
// foundation, third consumer of perception signals (after bark, cover).
// Exact faction-responders byte-copy in modules/eye/ (cmp-verified, own
// suite 11/11 PASS). When a gang sentry at its own void-city home goes
// alert, it starts a 6s witness call at the perception last-known
// position; dropping below alert before the call completes interrupts
// it (chill moment survives, no dispatch). A completed call dispatches
// one car FROM that gang's home (colors/outfits/cities unchanged) with
// distance-based ETA — no psychic spawn near the player — occupants
// take suppress/flank slots around the LKP, search ring expands while
// unseen, give up + retire after long unseen. Spot updates only while
// the sentry is alert (seen), never omniscient player truth. Honest
// limits: sim positions only — car/occupant rigs do not render yet,
// that renderer seam is next; no nav-router (open void pads). Pauses
// in blueprint void city like perception/bark/cover. Pope grade owed.
import { createFactionResponders } from './eye/faction-responders.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

export function createRespondersFoundation(opts = {}) {
  const getPerception = opts.getPerception ||
    (() => (typeof window !== 'undefined' ? window.__perception : null));
  const getPlayerPos = opts.getPlayerPos || (() => {
    const p = opts.player && opts.player.position;
    return p ? { x: p.x, z: p.z } : null;
  });
  const feed = [];
  const responders = createFactionResponders({
    onEvent: e => feed.unshift({ ...e }) });
  for (const f of FACTION_VOID_CITIES)
    responders.setHome(f.id, { x: f.x, z: f.z });
  const calling = new Set(); // gangs with a witness call in progress
  let ticks = 0;

  function tick(dt) {
    ticks++;
    const perc = getPerception();
    const sentries = (perc && Array.isArray(perc.sentries))
      ? perc.sentries : [];
    const byGang = new Map(sentries.map(s => [s.gang, s]));
    for (const s of sentries) {
      const state = s.perception.state;
      if (state === 'alert' && !calling.has(s.gang)
          && responders.state(s.gang).cars === 0) {
        const lkp = s.perception.investigatePoint?.()
          || getPlayerPos() || { x: s.x, z: s.z };
        if (responders.startCall(s.gang, lkp)) calling.add(s.gang);
      } else if (state !== 'alert' && calling.has(s.gang)) {
        // Sentry lost the player mid-call: call interrupted, no car.
        // (If the call already completed, interruptCall returns false
        // and the dispatched car keeps searching the LKP.)
        if (responders.interruptCall(s.gang)) calling.delete(s.gang);
        else if (!responders.state(s.gang).pendingCall)
          calling.delete(s.gang);
      }
    }
    const pos = getPlayerPos() || { x: 0, z: 0 };
    const levels = {};
    for (const f of FACTION_VOID_CITIES) levels[f.id] = 1;
    return responders.step(dt, {
      pos,
      visibleTo: id => byGang.get(id)?.perception.state === 'alert',
    }, levels);
  }

  const api = { responders, feed, tick, calling,
    audit: () => ({ ticks,
      gangs: FACTION_VOID_CITIES.map(f => ({
        gang: f.id, city: f.voidCity, ...responders.state(f.id) })),
      occupants: responders.occupantCount(),
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installRespondersFoundation(opts = {}) {
  const api = createRespondersFoundation(opts);
  let last = performance.now();
  (function raf(now) {
    requestAnimationFrame(raf);
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(dt); } catch (e) { console.warn('responders', e); }
  })(performance.now());
  window.__responders = api;
  return api;
}
