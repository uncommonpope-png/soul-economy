// SKY V40 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V39 already wired).
// Exact sky-planets-v40.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V40 Dawes Gap plateau disc 1.460R-1.530R child of each ringed planet cap12
// (21km gap at 90210km 1.497R width exaggerated labelled, opaque streaky
// plateau 62km tau0.2-1 hard against inner edge not detached, outer edge
// sympathetically forced free+forced harmonics, V13 exact tilt,
// renderOrder 10 over V39 Colombo 9) + cloud-box undenary bow sunward
// (cap24 largest lobes, footprint x2.267, 11 reflections sun-centred
// ~100deg clear sky red-outer/violet-inner <=1% primary, renderOrder 17
// over V39 denary 16).
// Pope grade owed.
import './sky/sky-planets-v40.js';

export function installSkyV40(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV40;
  if (!mod || !mod.enhance) failed.push('v40: missing');
  else {
    try { results.v40 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v40: ' + e.message); console.warn('sky v40', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v40', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v40', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [40], results, failed, ticks }; }
  };
  window.__skyV40 = api;
  return api;
}
