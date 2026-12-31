// SKY V47 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V46 already wired).
// Exact sky-planets-v47.js in modules/sky/ (15,860 B, sha 767dedb4,
// own suite ALL PASS laplaceDiscs2/eighteenBows2, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V47 Laplace Gap complex lane disc 1.982R-2.000R child of each ringed
// planet cap12 (gap 119845-120086km tau~0 width exaggerated labelled,
// dense ringlet 120037-120078km tau~1 near outer edge, BOTH edges
// eccentric shared phase, heliotropic Charming ringlet ~119940km
// tau1e-3 + inner shelf, plateau bands, V13 exact tilt, renderOrder 17
// over V46 Kuiper 16) + cloud-box 18-reflection bow antisolar (cap24
// largest lobes, footprint x1.302, 18 reflections ~49.71deg yellow,
// red-outer 52.66deg / violet-inner 28.73deg dispersion ~23.9deg,
// <=1% primary, renderOrder 24 over V46 seventeen 23). Pope grade owed.
import './sky/sky-planets-v47.js';

export function installSkyV47(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV47;
  if (!mod || !mod.enhance) failed.push('v47: missing');
  else {
    try { results.v47 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v47: ' + e.message); console.warn('sky v47', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v47', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v47', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [47], results, failed, ticks }; }
  };
  window.__skyV47 = api;
  return api;
}
