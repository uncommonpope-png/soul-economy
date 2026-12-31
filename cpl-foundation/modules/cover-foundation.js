// modules/cover-foundation.js — Surgeon tick 2026-12-30 11:23 CST
// (foundation only, CPL untouched): Eye cover-brain into CPL
// foundation, second consumer of perception signals (after bark).
// Exact cover-brain byte-copy in modules/eye/ (cmp-verified, own
// suite 45/45 PASS). Each gang home pad gets 8 authored cover points
// on its ring (radius 10, alternating low/tall, facing outward, gang
// color/outfit/city unchanged). When a gang sentry goes alert or
// searching, it chooses+reserves cover scored against the perception
// last-known-position (never omniscient player truth), profile per
// gang; unaware releases the spot. PeekTurns staggers who is out.
// Honest limits: evaluations are a geometric facing proxy, no
// occlusion raycast yet; decisions only — NPC bodies do not move to
// the chosen spot yet, that locomotion seam is next. Pauses in
// blueprint void city like perception/bark. Pope grade owed.
import { CoverBrain, PeekTurns } from './eye/cover-brain.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

const PROFILE = { pink: 'balanced', receipts: 'aggressive',
  teal: 'defensive', police: 'defensive', facets222: 'aggressive' };

export function createCoverFoundation(opts = {}) {
  const getPerception = opts.getPerception ||
    (() => (typeof window !== 'undefined' ? window.__perception : null));
  const feed = [];
  const brain = new CoverBrain({
    onSignal: s => feed.unshift({ type: s.type, agentId: s.agentId,
      pointId: s.pointId || null, at: +s.t.toFixed(1) }) });
  const peek = new PeekTurns();
  const homes = new Map(); // gang -> {f, pointIds}
  for (const f of FACTION_VOID_CITIES) {
    const pointIds = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const id = `${f.id}-cover-${i}`;
      brain.addPoint({ id, x: f.x + Math.cos(a) * 10,
        z: f.z + Math.sin(a) * 10,
        height: i % 2 ? 'tall' : 'low',
        facingDeg: a * 180 / Math.PI,
        peekSides: ['left', 'right'], danger: 0 });
      pointIds.push(id);
    }
    homes.set(f.id, { f, pointIds });
  }
  let decisions = 0;

  // Geometric evaluation proxy: a point protects when its facing
  // covers the threat bearing; unevaluated points stay unevaluated.
  function evaluationsFor(gang, threat) {
    const ev = {};
    for (const id of homes.get(gang).pointIds) {
      const p = brain.points.get(id);
      const toThreat = Math.atan2(threat.z - p.z, threat.x - p.x);
      const align = Math.cos(toThreat - p.facingDeg * Math.PI / 180);
      const prot = Math.max(0, align);
      ev[id] = { protected: prot, canShoot: prot > 0.3,
        exposure: 1 - prot };
    }
    return ev;
  }

  function decide() {
    const perc = getPerception();
    if (!perc || !Array.isArray(perc.sentries)) return [];
    const out = [];
    for (const s of perc.sentries) {
      const home = homes.get(s.gang);
      if (!home) continue;
      const agentId = `${s.gang}-sentry`;
      const state = s.perception.state;
      if (state === 'unaware') { brain.release(agentId); peek.leave(agentId); continue; }
      if (state !== 'alert' && state !== 'searching') continue;
      const lkp = s.perception.investigatePoint?.();
      if (!lkp) continue; // no memory, no cover decision
      const reason = brain.relocateReason(agentId,
        { threatPos: lkp, profile: PROFILE[s.gang] || 'balanced' });
      if (reason === null) { // good cover held; maybe peek
        out.push({ gang: s.gang, held: true,
          peek: peek.request(agentId,
            { willingness: brain.peekWillingness(agentId) }) });
        continue;
      }
      const c = brain.choose({ agentId,
        agentPos: { x: s.x, z: s.z }, threatPos: lkp,
        profile: PROFILE[s.gang] || 'balanced',
        evaluations: evaluationsFor(s.gang, lkp) });
      decisions++;
      out.push({ gang: s.gang, reason,
        point: c ? c.point.id : null,
        stance: c ? c.stance : null, peekSide: c ? c.peekSide : null,
        score: c ? +c.score.toFixed(2) : null,
        peek: c ? peek.request(agentId,
          { willingness: brain.peekWillingness(agentId) }) : false });
    }
    return out;
  }

  const api = { brain, peek, feed, decide, homes,
    audit: () => ({ decisions, points: brain.points.size,
      validate: brain.validate(), stats: brain.stats,
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installCoverFoundation(opts = {}) {
  const api = createCoverFoundation(opts);
  let acc = 0;
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try {
      api.brain.tick(_dt); api.peek.tick(_dt);
      acc += _dt;
      if (acc >= 1.5) { acc = 0; api.decide(); } // decide 1.5s, not per frame
    } catch (e) { if (window.__cplLogError) window.__cplLogError('cover', e); else console.warn('cover', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('cover-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__cover = api;
  return api;
}
