// SKY V18 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V17 already wired).
// Exact sky-planets-v18.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V18 equatorial super-rotation + ammonia cirrus: Gaussian drift laps
// the bands, 9 arrow plumes, northern clearings, within ~28deg only.
// Pope grade owed.
import './sky/sky-planets-v18.js';

export function installSkyV18(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV18;
  if (!mod || !mod.enhance) failed.push('v18: missing');
  else {
    try { results.v18 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v18: ' + e.message); console.warn('sky v18', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V17
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [18], results, failed, ticks }; }
  };
  window.__skyV18 = api;
  return api;
}
