// SKY V20 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V19 already wired).
// Exact sky-planets-v20.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V20 cloud-box silver lining (dual-lobe Henyey-Greenstein forward
// scattering, shell 1.035R child of each flattened cloud lobe) +
// parallel crepuscular ray shafts under the 12 largest lobes.
// Pope grade owed.
import './sky/sky-planets-v20.js';

export function installSkyV20(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV20;
  if (!mod || !mod.enhance) failed.push('v20: missing');
  else {
    try { results.v20 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v20: ' + e.message); console.warn('sky v20', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V19
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [20], results, failed, ticks }; }
  };
  window.__skyV20 = api;
  return api;
}
