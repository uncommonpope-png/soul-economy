// SKY V49 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V48 already wired).
// Exact sky-planets-v49.js in modules/sky/ (14,572 B, sha 34cc5ba3,
// cmp identical to sky-planets source, own suite ALL PASS
// Barnard Gap m=5 lane + twenty bow, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V49 Barnard Gap m=5 resonant lane disc 1.998R-2.016R child of each
// ringed planet cap12 (gap 120304-120316km tau~0 width exaggerated
// labelled, NO ringlet, last of eight Cassini-Division gaps, m=5
// five-lobed inner edge mean 120303.7km sd2.4km at Prometheus 5:4 ILR
// 120304.1km NOT eccentric, sharp circular outer edge mean 120315.9km
// sd0.7km, plateau bands, V13 exact tilt, renderOrder 19 over V48
// Bessel 18) + cloud-box 20-reflection bow sunward (cap24 largest
// lobes, footprint x1.448, 20 reflections sun-centred ~63.88deg yellow,
// red-outer 67.14deg / violet-inner 40.69deg dispersion ~26.5deg,
// <=1% primary in sun glare, renderOrder 26). Pope grade owed.
import './sky/sky-planets-v49.js';

export function installSkyV49(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV49;
  if (!mod || !mod.enhance) failed.push('v49: missing');
  else {
    try { results.v49 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v49: ' + e.message); console.warn('sky v49', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v49', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v49', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [49], results, failed, ticks }; }
  };
  window.__skyV49 = api;
  return api;
}
