// SKY V37 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V36 already wired).
// Exact sky-planets-v37.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V37 Encke Gap disc 2.155R-2.278R child of each ringed planet cap12
// (325km gap centre 133590km 2.2165R width exaggerated labelled, 3
// diffuse ringlets, Pan knot ~28km 13.8h, scalloped inner edge,
// downstream wake stripes both sides wavelength growing from gap
// inner-lead/outer-trail, V13 exact tilt, renderOrder 7 over V36
// Keeler 6) + cloud-box octonary bow sunward (cap24 largest lobes,
// centre sunward at 15/45 scale footprint x0.34, 8 reflections
// sun-centred ~15deg deep in sun glow red-inner/violet-outer <=1%
// primary, renderOrder 14 over V36 septenary 13).
// Pope grade owed.
import './sky/sky-planets-v37.js';

export function installSkyV37(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV37;
  if (!mod || !mod.enhance) failed.push('v37: missing');
  else {
    try { results.v37 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v37: ' + e.message); console.warn('sky v37', e); }
  }
  let ticks = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    if (window.__bp && window.__bp.active) return; // pause in blueprint void city, like V3-V36
    const t = now / 1000;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) {} }
    ticks++;
  })(performance.now());
  const api = {
    results, failed,
    audit() { return { versions: [37], results, failed, ticks }; }
  };
  window.__skyV37 = api;
  return api;
}
