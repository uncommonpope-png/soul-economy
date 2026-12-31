// SKY V41 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V40 already wired).
// Exact sky-planets-v41.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V41 Bond Gap ringlet disc 1.440R-1.500R child of each ringed planet cap12
// (gap 37km 88686-88723km 1.472R width exaggerated labelled, sharp-edged
// circular ringlet 17km tau~1 a88710km no free eccentricity, Mimas 3:1 IVR
// 88702.2km inner edge + Prometheus 2:1 ILR 88713.1km centreline, vertical
// corrugation proxy exaggerated, V13 exact tilt, renderOrder 11 over V40
// Dawes 10) + cloud-box duodenary bow sunward (cap24 largest lobes,
// footprint x0.174, 12 reflections sun-centred ~7.7deg in sun glare
// red-outer/violet-inner <=1% primary, renderOrder 18 over V40 undenary 17).
// Pope grade owed.
import './sky/sky-planets-v41.js';

export function installSkyV41(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV41;
  if (!mod || !mod.enhance) failed.push('v41: missing');
  else {
    try { results.v41 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v41: ' + e.message); console.warn('sky v41', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v41', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v41', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [41], results, failed, ticks }; }
  };
  window.__skyV41 = api;
  return api;
}
