// SKY V17 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V16 already wired).
// Exact sky-planets-v17.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V17 polar cyclone clusters (8N ditetragonal + 5S pentagon + central
// eyes) + Saturn hexagon standing-wave jet, poleward of ~62deg only.
// Pope grade owed.
import './sky/sky-planets-v17.js';

export function installSkyV17(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV17;
  if (!mod || !mod.enhance) failed.push('v17: missing');
  else {
    try { results.v17 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v17: ' + e.message); console.warn('sky v17', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V16
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [17], results, failed, ticks }; }
  };
  window.__skyV17 = api;
  return api;
}
