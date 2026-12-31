// SKY V5-V13 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on inline V3+V4).
// Exact sky-planets-v5..v13.js byte-copies in modules/sky/ (cmp-verified,
// own test suites ALL PASS, positionsMoved 0 every version). Pope law:
// DO NOT move/remove anything — blueprint sky/planet positions stay
// exactly; only graphics/detail improve. CPL untouched (foundation only).
// V5 dome horizon glow / V6 planet surface+atmosphere / V7 cloud puffs /
// V8 aurora ribbons / V9 meteors / V10 comet / V11 moonlets+shepherd
// ridges / V12 night-side city lights+terminator / V13 ring detail
// Cassini+Encke+Keeler+Kepler ice. Pope grade owed.
import './sky/sky-planets-v5.js';
import './sky/sky-planets-v6.js';
import './sky/sky-planets-v7.js';
import './sky/sky-planets-v8.js';
import './sky/sky-planets-v9.js';
import './sky/sky-planets-v10.js';
import './sky/sky-planets-v11.js';
import './sky/sky-planets-v12.js';
import './sky/sky-planets-v13.js';

const VERSIONS = [5, 6, 7, 8, 9, 10, 11, 12, 13];

export function installSkyV5V13(THREE, scene) {
  const results = {};
  const failed = [];
  for (const v of VERSIONS) {
    const mod = window['SkyPlanetsV' + v];
    if (!mod || !mod.enhance) { failed.push('v' + v + ': missing'); continue; }
    try { results['v' + v] = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v' + v + ': ' + e.message); console.warn('sky v' + v, e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3/V4
    for (const v of VERSIONS) {
      const mod = window['SkyPlanetsV' + v];
      if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v' + v, e); } }
    }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v5-v13', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: VERSIONS.slice(), results, failed, ticks }; }
  };
  window.__skyV5V13 = api;
  return api;
}
