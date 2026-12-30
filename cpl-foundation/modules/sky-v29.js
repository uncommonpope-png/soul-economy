// SKY V29 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V28 already wired).
// Exact sky-planets-v29.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V29 ring F-ring streamer-channels + clumps (3 braided strands, dark
// channels every 3.2deg Kepler-sheared, bright core clump knots, fan
// channels, disc 1.35R-2.35R ringed planets cap12, V13 exact tilt) +
// cloud-box shadow glory rings (cap24 largest lobes over V28 rainbow,
// bluish aureole + 4 concentric rings blue-inside/red-outside, red
// rings 24/r-76/r deg droplet-set spacing).
// Pope grade owed.
import './sky/sky-planets-v29.js';

export function installSkyV29(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV29;
  if (!mod || !mod.enhance) failed.push('v29: missing');
  else {
    try { results.v29 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v29: ' + e.message); console.warn('sky v29', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V28
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [29], results, failed, ticks }; }
  };
  window.__skyV29 = api;
  return api;
}
