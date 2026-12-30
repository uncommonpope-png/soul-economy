// SKY V16 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V15 already wired).
// Exact sky-planets-v16.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V16 banded jet-stream drift + one great storm oval per large planet
// (zonal bands flow opposite neighbours, storm confined 22S, polar mute).
// Pope grade owed.
import './sky/sky-planets-v16.js';

export function installSkyV16(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV16;
  if (!mod || !mod.enhance) failed.push('v16: missing');
  else {
    try { results.v16 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v16: ' + e.message); console.warn('sky v16', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V15
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [16], results, failed, ticks }; }
  };
  window.__skyV16 = api;
  return api;
}
