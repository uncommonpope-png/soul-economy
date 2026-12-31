// SKY V31 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V30 already wired).
// Exact sky-planets-v31.js byte-copy in modules/sky/ (cmp-verified,
// positionsMoved 0; no v31 test file shipped with it this tick).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V31 ring E-ring Enceladus plume torus (diffuse disc 2.95R-4.90R
// starting where V30 G disc ends, peaking 3.95R, double-band waist,
// wispy leading/trailing fingers, swept dark gore, forward-scatter
// brightening, ringed planets cap12, V13 exact tilt) + cloud-box
// shadow secondary fogbow (cap24 largest lobes over V30 primary,
// ~50-53deg reversed red-inside/blue-outside fringe, Alexander dark
// band annulus inside it, normal blending so band can darken).
// Pope grade owed.
import './sky/sky-planets-v31.js';

export function installSkyV31(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV31;
  if (!mod || !mod.enhance) failed.push('v31: missing');
  else {
    try { results.v31 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v31: ' + e.message); console.warn('sky v31', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v31', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v31', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [31], results, failed, ticks }; }
  };
  window.__skyV31 = api;
  return api;
}
