// SKY V23 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V22 already wired).
// Exact sky-planets-v23.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V23 Saturnshine on rings (additive ring overlay 1.35R-2.35R ringed
// planets cap12, sunward-bright planetshine, equinox contrast,
// density-mirrored Cassini dark, solid-angle inner falloff, F-ring
// forward scatter, V13 exact tilt) + cloud-box shadow on lower deck
// (deck blob cap40 paired caster->lower receiver lobe only where
// down-sun tube lands on receiver top, slate never black).
// Pope grade owed.
import './sky/sky-planets-v23.js';

export function installSkyV23(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV23;
  if (!mod || !mod.enhance) failed.push('v23: missing');
  else {
    try { results.v23 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v23: ' + e.message); console.warn('sky v23', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v23', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v23', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [23], results, failed, ticks }; }
  };
  window.__skyV23 = api;
  return api;
}
