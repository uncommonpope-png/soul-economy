// SKY V32 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V31 already wired).
// Exact sky-planets-v32.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V32 Phoebe ring retrograde dust halo (disc 4.90R-7.20R starting where
// V31 E disc ends, truncated from real 100-270R labelled, V13 tilt +
// 27deg Phoebe plane, retrograde drift, inward spiral streaks, dark
// reddish dust, ringed planets cap12) + cloud-box tertiary bow sunward
// proxy (cap24 largest lobes, centre shifted sunward, red-out/blue-in,
// zero-order glow fill, renderOrder 9 over V31 secondary).
// Pope grade owed.
import './sky/sky-planets-v32.js';

export function installSkyV32(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV32;
  if (!mod || !mod.enhance) failed.push('v32: missing');
  else {
    try { results.v32 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v32: ' + e.message); console.warn('sky v32', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v32', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v32', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [32], results, failed, ticks }; }
  };
  window.__skyV32 = api;
  return api;
}
