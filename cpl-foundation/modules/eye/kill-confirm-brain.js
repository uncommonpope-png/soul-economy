// kill-confirm-brain.js — Eye cycle 23 (2026-12-30 02:59 CST), original.
// Pope Dec 30: bigger/better muzzle + kill confirms with cool dollar/
// plushie sounds; killed people burst plushies. Audit gap (cycle 22
// next): wireKillChain emitted 'bark-play' with HARDCODED placeholder
// text directly, bypassing the soundboard — Pope's authored kill-clear
// line would never be heard on an actual kill. Fixed in eye-loop-brain
// (soundboard option -> 'bark-request'); this brain adds the layered
// confirm the research describes, as pure plans the renderer/audio play:
//  - hit cue is immediate/predicted; kill marker+sound only on the
//    CONFIRMED kill event, shooter-only, ~300ms, distinct from hit.
//  - streak ladder: kills inside the window climb single->double->
//    triple->rampage, each rung a longer cue (numbers game already has).
//  - concurrency cap on hit sounds, per-signal scale (0 = off), so
//    feedback can be tuned/killed per layer without code changes.
//  - duplicate kill for same victim refused by name (no double confirm).
// Patterns: devcol hit-feedback map (predicted vs confirmed, caps,
// scales), Reticle ladder wiring, Bow Hitmarker 0.3s shooter-only mark.
// Pure logic, no THREE/DOM/audio. NOT wired live; Pope grade owed.

export const STREAK_RUNGS = [
  { min: 1, name: 'single',  cue: 'kill_confirm_01', markerMs: 300, dollar: 1 },
  { min: 2, name: 'double',  cue: 'multikill_double', markerMs: 380, dollar: 2 },
  { min: 3, name: 'triple',  cue: 'multikill_triple', markerMs: 460, dollar: 3 },
  { min: 4, name: 'rampage', cue: 'multikill_rampage', markerMs: 600, dollar: 5 },
];

export function createKillConfirm({
  streakWindow = 4, maxHitSounds = 4, hitSoundMs = 120,
  scales = {}, // {marker, sound, dollar, flash} 0 disables that layer
} = {}) {
  let now = 0;
  const streaks = new Map();   // shooterId -> {count, lastAt}
  const confirmed = new Set(); // victimIds already confirmed
  let hitSoundsUntil = [];     // end times of playing hit sounds
  const audit = { hits: 0, kills: 0, refused: {}, capped: 0, bestStreak: 0 };
  const scale = (k) => scales[k] ?? 1;
  const refuse = (why) => { audit.refused[why] = (audit.refused[why] || 0) + 1; return { ok: false, why }; };

  // Predicted layer: immediate, local, capped — never claims a kill.
  function hit({ shooterId = 'player', headshot = false } = {}) {
    audit.hits++;
    hitSoundsUntil = hitSoundsUntil.filter(t => t > now);
    const capped = hitSoundsUntil.length >= maxHitSounds;
    if (capped) audit.capped++; else hitSoundsUntil.push(now + hitSoundMs / 1000);
    return { ok: true, kind: 'hit', shooterId, headshot,
      marker: scale('marker') ? { color: 'white', ms: 150, scale: scale('marker') } : null,
      sound: (capped || !scale('sound')) ? null
        : { cue: headshot ? 'hit_head_heavy_01' : 'hit_body_light_01', scale: scale('sound') },
      capped };
  }

  // Confirmed layer: only a real kill event reaches here.
  function kill({ shooterId = 'player', victimId = null, headshot = false } = {}) {
    if (victimId != null && confirmed.has(victimId)) return refuse('duplicate-kill');
    if (victimId != null) confirmed.add(victimId);
    audit.kills++;
    const s = streaks.get(shooterId);
    const count = (s && now - s.lastAt <= streakWindow) ? s.count + 1 : 1;
    streaks.set(shooterId, { count, lastAt: now });
    audit.bestStreak = Math.max(audit.bestStreak, count);
    const rung = [...STREAK_RUNGS].reverse().find(r => count >= r.min);
    return { ok: true, kind: 'kill', shooterId, victimId, headshot,
      streak: count, rung: rung.name,
      // shooter-only: other players hear the world bark, not this mark
      marker: scale('marker') ? { color: headshot ? 'gold' : 'red', ms: rung.markerMs, scale: scale('marker'), audience: shooterId } : null,
      sound: scale('sound') ? { cue: rung.cue, scale: scale('sound'), audience: shooterId } : null,
      dollarPlushie: scale('dollar') ? { chimes: rung.dollar, scale: scale('dollar') } : null,
      flash: scale('flash') ? { ms: 65, scale: scale('flash') } : null };
  }

  return { hit, kill, tick: (dt) => { now += dt; },
           streakOf: (id = 'player') => {
             const s = streaks.get(id);
             return (s && now - s.lastAt <= streakWindow) ? s.count : 0;
           }, audit };
}

// Loop wiring: 'hit' -> 'hit-confirm', 'kill' -> 'kill-confirm' plan.
// Bark is NOT emitted here: wireKillChain(soundboard) owns kill-clear
// words via 'bark-request', so authored lines are the only voice path.
export function wireKillConfirm(loop, confirm) {
  loop.on('hit', (ev) => loop.emit('hit-confirm', confirm.hit(ev)));
  loop.on('kill', (ev) => {
    const r = confirm.kill(ev);
    loop.emit(r.ok ? 'kill-confirm' : 'kill-confirm-refused', r);
    if (r.ok) loop.blackboard.lastKillConfirm = r;
  });
  loop.addSystem('audio', 'kill-confirm-clock', (dt) => confirm.tick(dt));
  return confirm;
}
