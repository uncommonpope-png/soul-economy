// SKY V35 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V34 already wired).
// Exact sky-planets-v35.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V35 Roche Division dust sheet disc 2.269R-2.313R child of each
// ringed planet cap12 (tau 1e-4 exaggerated labelled, S1 Atlas/S2
// concentrations, canted azimuthal streaks 3:4 pattern, forward
// scatter, V13 exact tilt, renderOrder 5) + cloud-box senary bow
// inside primary (cap24 largest lobes, footprint x0.786 inside V30
// primary x1.10, 6 reflections antisolar ~30deg red-inner/violet-
// outer <=1% primary, renderOrder 12 over V34 quinary 11).
// Pope grade owed.
import './sky/sky-planets-v35.js';

export function installSkyV35(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV35;
  if (!mod || !mod.enhance) failed.push('v35: missing');
  else {
    try { results.v35 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v35: ' + e.message); console.warn('sky v35', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v35', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v35', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [35], results, failed, ticks }; }
  };
  window.__skyV35 = api;
  return api;
}
