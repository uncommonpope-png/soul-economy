// SKY V36 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V35 already wired).
// Exact sky-planets-v36.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V36 Keeler Gap disc 2.245R-2.285R child of each ringed planet cap12
// (42km gap at 2.2648R width exaggerated labelled, scalloped edges
// inner-lead/outer-trail, Daphnis knot + tendril, downstream
// vertical-wave shadows, V13 exact tilt, renderOrder 6 over V35
// Roche 5) + cloud-box septenary bow sunward (cap24 largest lobes,
// centre sunward past V33 quaternary at 64/45 scale footprint x1.45,
// 7 reflections sun-centred ~64deg red-outer/violet-inner <=1%
// primary, polarization 75.9%, renderOrder 13 over V35 senary 12).
// Pope grade owed.
import './sky/sky-planets-v36.js';

export function installSkyV36(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV36;
  if (!mod || !mod.enhance) failed.push('v36: missing');
  else {
    try { results.v36 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v36: ' + e.message); console.warn('sky v36', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v36', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v36', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [36], results, failed, ticks }; }
  };
  window.__skyV36 = api;
  return api;
}
