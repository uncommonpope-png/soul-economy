// SKY V50 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V49 already wired).
// Exact sky-planets-v50.js in modules/sky/ (12,732 B, sha 308fb320,
// cmp identical to sky-planets source, own suite ALL PASS
// A-ring inner edge + twentyone bow, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V50 A-ring inner edge ramp disc 2.010R-2.045R child of each ringed
// planet cap12 (Cassini smooth brightening ramp, sharp A-edge step at
// 2.027R, dense inner-A band tau~0.9 easing outward, fine striations,
// width exaggerated labelled, V13 exact tilt, renderOrder 20 over V49
// Barnard 19) + cloud-box 21-reflection bow sunward (cap24 largest
// lobes, footprint x0.431, 21 reflections sun-centred ~19.01deg yellow,
// red-inner 15.60deg / violet-outer 43.32deg dispersion ~27.7deg,
// <=1% primary in sun glare, renderOrder 27). Pope grade owed.
import './sky/sky-planets-v50.js';

export function installSkyV50(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV50;
  if (!mod || !mod.enhance) failed.push('v50: missing');
  else {
    try { results.v50 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v50: ' + e.message); console.warn('sky v50', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v50', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v50', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [50], results, failed, ticks }; }
  };
  window.__skyV50 = api;
  return api;
}
