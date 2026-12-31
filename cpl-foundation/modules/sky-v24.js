// SKY V24 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V23 already wired).
// Exact sky-planets-v24.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V24 B-ring spokes (spoke overlay 1.55R-1.93R outer B only ringed
// planets cap12, sync-orbit 1.86R peak, equinox season gate,
// morning-ansa bias, Gaussian wedges corotating with lifecycle fade,
// dark backscatter/bright forward scatter, V13 exact tilt) +
// cloud-box low-sun shadow elongation (elongated penumbra halo cap24
// largest lobes, major axis down-sun stretch by sun elevation +
// oblateness, alpha diluted 1/sqrt(stretch) blue-enriched never black).
// Pope grade owed.
import './sky/sky-planets-v24.js';

export function installSkyV24(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV24;
  if (!mod || !mod.enhance) failed.push('v24: missing');
  else {
    try { results.v24 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v24: ' + e.message); console.warn('sky v24', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v24', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v24', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [24], results, failed, ticks }; }
  };
  window.__skyV24 = api;
  return api;
}
