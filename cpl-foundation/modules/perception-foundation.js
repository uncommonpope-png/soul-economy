// modules/perception-foundation.js — Surgeon tick 2026-12-30 11:03 CST
// (foundation only, CPL untouched): Eye perception into CPL foundation.
// Exact perception.js byte-copy in modules/eye/ (cmp-verified, own suite
// 35/35 PASS). One sentry Perception per gang at its own void-city home
// (faction-void-cities coords/colors/outfits unchanged), ticking against
// the real player position: focal/peripheral/proximity tiers, awareness
// meter, suspicious->alert stepwise, last-known-position memory, hearing
// hook for gunshots. Honest limits: no occlusion raycast yet
// (visibleRatio=1 in tier), sentry facing = toward city centre, NPC bodies
// do not consume signals yet — bark-director/cover-brain are next seams.
// Pauses inside blueprint void city like eye-brains. Pope grade owed.
import { Perception, STATES } from './eye/perception.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

export function installPerceptionFoundation(opts = {}) {
  const player = opts.player || null;
  const feed = [];
  const sentries = FACTION_VOID_CITIES.map(f => {
    const p = new Perception({
      onSignal: sig => feed.unshift({ gang: f.id, city: f.voidCity,
        from: sig.from, to: sig.to, why: sig.why, at: +sig.at.toFixed(1) }),
    });
    // Sentry stands at the gang home pad, facing the city centre.
    const facing = Math.atan2(-f.x, -f.z);
    return { gang: f.id, city: f.voidCity, css: f.css, x: f.x, z: f.z,
             facing, perception: p };
  });

  let ticks = 0, lastPos = null;
  function tick(dt) {
    ticks++;
    const pos = player && player.position;
    if (!pos) { for (const s of sentries) s.perception.tick?.(dt); return; }
    const speed = lastPos ? Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z) / Math.max(dt, 1e-4) : 0;
    lastPos = { x: pos.x, z: pos.z };
    for (const s of sentries) {
      const dx = pos.x - s.x, dz = pos.z - s.z;
      const dist = Math.hypot(dx, dz);
      let angleDeg = 180;
      if (dist > 0.01) {
        let d = Math.atan2(dx, dz) - s.facing;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        angleDeg = Math.abs(d) * 180 / Math.PI;
      }
      s.perception.observe({ id: 'player', pos: { x: pos.x, z: pos.z },
        dist, angleDeg, visibleRatio: 1, light: 1, speed }, dt);
      s.perception.tick(dt); // intended observe+tick loop (own test sim)
    }
  }

  // Gunshot / loud noise hook: sound gives position, never instant alert.
  function hearNoise(x, z, radius = 40) {
    const heard = [];
    for (const s of sentries) {
      const dist = Math.hypot(x - s.x, z - s.z);
      const r = s.perception.hearAt({ id: 'noise', pos: { x, z }, dist, radius, walls: 0 });
      if (r && r.heard) heard.push(s.gang);
    }
    return heard;
  }

  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('perception', e); else console.warn('perception', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('perception-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }

  const api = { sentries, feed, tick, hearNoise, states: STATES,
    audit: () => ({ ticks, sentries: sentries.map(s => ({
      gang: s.gang, city: s.city, state: s.perception.state,
      transitions: s.perception.stats.transitions,
      heard: s.perception.stats.heard })),
      feed: feed.slice(0, 8) }) };
  window.__perception = api;
  return api;
}
