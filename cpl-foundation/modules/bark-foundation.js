// modules/bark-foundation.js — Surgeon tick 2026-12-30 11:13 CST
// (foundation only, CPL untouched): Eye bark-director into CPL
// foundation, first consumer of perception signals. Exact bark-director
// byte-copy in modules/eye/ (cmp-verified, own suite 17/17 PASS).
// Polls window.__perception feed: a gang sentry going suspicious /
// alert / searching requests a bark through the director (speaker =
// gang sentry, priority alert 3 > searching 2 > suspicious 1, dist =
// sentry->player for earshot). Director gates: speaker+line cooldowns,
// no-repeat memory, simultaneous cap 2, chill spacing, every refusal
// named. Honest limits: director returns play/refuse decisions only —
// no audio yet (recorded voices / soundboard hook owed, Pope grade
// owed); line ids are placeholders for soundboard takes. Pauses in
// blueprint void city like perception/eye-brains.
import { BarkDirector } from './eye/bark-director.js';

const LINES = {
  suspicious: ['who-that', 'hold-up-who', 'eyes-open'],
  alert: ['spotted-here', 'there-they-go', 'on-our-block'],
  searching: ['where-they-go', 'lost-em-look', 'check-the-alley'],
};
const PRIORITY = { suspicious: 1, searching: 2, alert: 3 };

export function createBarkFoundation(opts = {}) {
  const player = opts.player || null;
  const getPerception = opts.getPerception ||
    (() => (typeof window !== 'undefined' ? window.__perception : null));
  const feed = [];
  const director = new BarkDirector({
    onPlay: d => feed.unshift({ speaker: d.bark.speaker,
      lineId: d.bark.lineId, priority: d.bark.priority,
      interrupted: d.interrupted, at: +d.bark.startedAt.toFixed(1) }),
  });
  const seen = new Set(); // perception feed entries already handled
  const variant = {};     // rotate line variants, beat no-repeat
  let polls = 0, requests = 0;

  function poll() {
    polls++;
    const perc = getPerception();
    if (!perc || !Array.isArray(perc.feed)) return [];
    const decisions = [];
    // Oldest first so alert after suspicious in same poll wins spacing.
    for (const sig of [...perc.feed].reverse()) {
      const key = `${sig.gang}|${sig.from}>${sig.to}|${sig.at}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const lines = LINES[sig.to];
      if (!lines) continue; // unaware: silence, chill moment
      const sentry = (perc.sentries || []).find(s => s.gang === sig.gang);
      const pos = player && player.position;
      const dist = (sentry && pos)
        ? Math.hypot(pos.x - sentry.x, pos.z - sentry.z) : 0;
      const v = (variant[sig.to] = ((variant[sig.to] ?? -1) + 1) % lines.length);
      requests++;
      // Alert is the crew confirming the sentry's suspicion — a second
      // voice, so it is not eaten by the sentry's speaker cooldown.
      const speaker = sig.to === 'alert' ? `${sig.gang}-crew` : `${sig.gang}-sentry`;
      const d = director.request({ speaker,
        lineId: `${sig.to}-${lines[v]}`, priority: PRIORITY[sig.to], dist });
      decisions.push({ gang: sig.gang, to: sig.to, dist: +dist.toFixed(1),
        play: d.play, reason: d.reason || null });
    }
    if (seen.size > 500) seen.clear();
    return decisions;
  }

  const api = { director, feed, poll,
    audit: () => ({ polls, requests, validate: director.validate(),
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installBarkFoundation(opts = {}) {
  const api = createBarkFoundation(opts);
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.director.tick(_dt); api.poll(); }
    catch (e) { if (window.__cplLogError) window.__cplLogError('bark', e); else console.warn('bark', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('bark-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__bark = api;
  return api;
}
