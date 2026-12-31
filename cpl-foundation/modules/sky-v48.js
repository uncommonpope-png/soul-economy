// SKY V48 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V47 already wired).
// Exact sky-planets-v48.js in modules/sky/ (14,146 B, sha 652503ce,
// cmp identical to sky-planets source, own suite ALL PASS
// besselDiscs2/nineteenBows2, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V48 Bessel Gap empty lane disc 1.990R-2.008R child of each ringed
// planet cap12 (gap 120231-120244km tau~0 width exaggerated labelled,
// NO ringlet, one of five ringlet-free gaps, eccentric inner edge,
// circular outer edge, plateau bands, V13 exact tilt, renderOrder 18
// over V47 Laplace 17) + cloud-box 19-reflection bow antisolar (cap24
// largest lobes, footprint x0.870, 19 reflections ~33.21deg yellow,
// red-inner 30.11deg / violet-outer 55.30deg dispersion ~25.2deg,
// <=1% primary, renderOrder 25). Pope grade owed.
import './sky/sky-planets-v48.js';

export function installSkyV48(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV48;
  if (!mod || !mod.enhance) failed.push('v48: missing');
  else {
    try { results.v48 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v48: ' + e.message); console.warn('sky v48', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v48', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v48', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [48], results, failed, ticks }; }
  };
  window.__skyV48 = api;
  return api;
}
