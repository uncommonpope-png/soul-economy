// SKY V33 INTO FOUNDATION (Pope Dec 30 surgeon switch: Everything
// Building sky into CPL foundation, additive on V3-V32 already wired).
// Exact sky-planets-v33.js byte-copy in modules/sky/ (cmp-verified,
// own test suite ALL PASS, positionsMoved 0).
// Pope law: DO NOT move/remove anything — blueprint sky/planet positions
// stay exactly; only graphics/detail improve. CPL untouched.
// V33 D-ring innermost faint sheet (disc 1.110R-1.236R child of each
// ringed planet cap12, V13 exact seeded tilt, ringlets D68/D72/D73 with
// D72 broadened + shifted inward, corrugation bands, forward-scatter,
// inward drift streaks, contrast exaggerated vs tau 1e-5 labelled) +
// cloud-box quaternary bow sunward proxy (cap24 largest lobes, centre
// shifted sunward past V32 tertiary by 45/40 ratio, red-inner/blue-out
// reversed vs tertiary, renderOrder 10 over V32 tertiary 9).
// Pope grade owed.
import './sky/sky-planets-v33.js';

export function installSkyV33(THREE, scene) {
  const results = {};
  const failed = [];
  const mod = window.SkyPlanetsV33;
  if (!mod || !mod.enhance) failed.push('v33: missing');
  else {
    try { results.v33 = mod.enhance(THREE, scene); }
    catch (e) { failed.push('v33: ' + e.message); console.warn('sky v33', e); }
  }
  let ticks = 0;
  const step = (dt, t) => {
    if (window.__bp && window.__bp.active) return;
    if (mod && mod.tick) { try { mod.tick(t); } catch (e) { if (window.__cplLogError) window.__cplLogError('sky-v33', e); } }
    ticks++;
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('sky-v33', step);
  } else {
    (function loop(now) { requestAnimationFrame(loop); step(0.016, now / 1000); })(performance.now());
  }
  const api = {
    results, failed,
    audit() { return { versions: [33], results, failed, ticks }; }
  };
  window.__skyV33 = api;
  return api;
}
