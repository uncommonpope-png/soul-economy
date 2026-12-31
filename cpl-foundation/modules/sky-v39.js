// SKY V39 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V38 already wired).
// Exact sky-planets-v39.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V39 Colombo Gap disc 1.240R-1.340R child of each ringed planet cap12
// (150-170km gap at 77870km 1.292R inner C ring width exaggerated
// labelled, bright narrow Titan ringlet a=77878.7km ~23km opaque sharp
// edges e=2.88e-4 ae=22.3km outer third, apoapse Titan-locked 1:0
// apsidal resonance pattern speed Titan mean motion, inner bending-wave
// stripes, V13 exact tilt, renderOrder 9 over V38 Maxwell 8) + cloud-box
// denary bow antisolar (cap24 largest lobes, footprint x0.0262, 10
// reflections ~1deg red-inner/violet-outer <=1% primary, renderOrder 16
// over V38 nonary 15).
// Pope grade owed.
import './sky/sky-planets-v39.js';

export function installSkyV39(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV39;
  if (!mod || !mod.enhance) failed.push('v39: missing');
  else {
    try { results.v39 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v39: ' + e.message); console.warn('sky v39', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v39', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v39', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [39], results, failed, ticks }; }
  };
  window.__skyV39 = api;
  return api;
}
