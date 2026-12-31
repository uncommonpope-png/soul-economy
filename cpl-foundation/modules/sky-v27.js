// SKY V27 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V26 already wired).
// Exact sky-planets-v27.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V27 ring density-wave spiral trains (3 trains m=2 B / m=6+m=7 A on
// disc 1.35R-2.35R ringed planets cap12, wavelength shrinking
// downstream, quadratic phase, viscous damping, density-mirrored
// Cassini dark, V13 exact tilt) + cloud-box wet-ground shadow caustic
// fringe (cap24 largest lobes over V26 wet sheen, two Voronoi
// fold-line layers power-sharpened, dispersion RGB split, sunward
// shadow-boundary band, never black).
// Pope grade owed.
import './sky/sky-planets-v27.js';

export function installSkyV27(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV27;
  if (!mod || !mod.enhance) failed.push('v27: missing');
  else {
    try { results.v27 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v27: ' + e.message); console.warn('sky v27', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v27', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v27', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [27], results, failed, ticks }; }
  };
  window.__skyV27 = api;
  return api;
}
