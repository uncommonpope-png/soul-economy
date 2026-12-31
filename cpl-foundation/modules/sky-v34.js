// SKY V34 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V33 already wired).
// Exact sky-planets-v34.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V34 ring-rain infall shell 1.058R child of each ringed planet cap12
// (dark washed bands +45/-39deg, equatorial infall streaks, H3+ tint,
// contrast exaggerated labelled) + cloud-box quinary bow in Alexander
// dark band (cap24 largest lobes, footprint x1.28 between V30 primary
// x1.10 and V31 secondary x1.45, green-dominant/blue-violet inner/red
// outer hidden, renderOrder 11 over V33 quaternary 10).
// Pope grade owed.
import './sky/sky-planets-v34.js';

export function installSkyV34(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV34;
  if (!mod || !mod.enhance) failed.push('v34: missing');
  else {
    try { results.v34 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v34: ' + e.message); console.warn('sky v34', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v34', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v34', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [34], results, failed, ticks }; }
  };
  window.__skyV34 = api;
  return api;
}
