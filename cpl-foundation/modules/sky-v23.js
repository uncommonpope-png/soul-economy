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
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V22
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [23], results, failed, ticks }; }
  };
  window.__skyV23 = api;
  return api;
}
