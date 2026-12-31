// SKY V28 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V27 already wired).
// Exact sky-planets-v28.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V28 ring bending-wave vertical corrugation (Mimas 5:3 m=3 A-ring
// slopes ~10deg + Titan nodal m=1 C-ring slopes to 45deg on disc
// 1.35R-2.35R ringed planets cap12, wavelength shrinking from
// resonance, slope shading near/far reversal, density-mirrored
// Cassini dark, V13 exact tilt) + cloud-box shadow rainbow
// diffraction fringe (cap24 largest lobes over V27 caustic, 3 Airy
// orders blue-inside/red-outside, droplet radius 5-15um sets
// spacing, pastel, never black).
// Pope grade owed.
import './sky/sky-planets-v28.js';

export function installSkyV28(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV28;
  if (!mod || !mod.enhance) failed.push('v28: missing');
  else {
    try { results.v28 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v28: ' + e.message); console.warn('sky v28', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v28', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v28', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [28], results, failed, ticks }; }
  };
  window.__skyV28 = api;
  return api;
}
