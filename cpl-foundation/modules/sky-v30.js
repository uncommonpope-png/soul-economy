// SKY V30 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V29 already wired).
// Exact sky-planets-v30.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V30 ring G-ring arc (bright 60deg arc at 2.78R in 7:6 CER with
// Mimas, Aegaeon libration +-10deg, diffuse G band + outward dust tail
// + dark gap, disc 2.35R-2.95R ringed planets cap12, V13 exact tilt) +
// cloud-box shadow fogbow (cap24 largest lobes over V29 glory, broad
// white primary red-out/blue-in + 3 pastel supernumerary arcs,
// (lambda/a)^(2/3) droplet-set spacing).
// Pope grade owed.
import './sky/sky-planets-v30.js';

export function installSkyV30(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV30;
  if (!mod || !mod.enhance) failed.push('v30: missing');
  else {
    try { results.v30 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v30: ' + e.message); console.warn('sky v30', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v30', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v30', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [30], results, failed, ticks }; }
  };
  window.__skyV30 = api;
  return api;
}
