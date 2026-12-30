// Adaptive quality governor — original Eye module, pure logic, no renderer.
// Lesson grafted (pattern only): judge windows by p75, skip settle frames
// after a change, relative pace bar (120Hz phones), a failed step-up closes
// that ceiling for the visit, big drop when far below target, ignore gaps
// and simulation-long frames, and probe from the floor to learn whether
// pixels cost anything at all (CPU-bound / 30Hz-capped phones get pixels back).
export const STEPS = [0.75, 1, 1.25, 1.5, 2]; // pixel-ratio steps
export const WINDOW = 45, SETTLE = 30, GAP_MS = 250, SIM_LONG_MS = 12;
const FAST_MS = 18.5, SLOW_MS = 26, FAR_SLOW_MS = 1000 / 45, PACE_TOL = 1.15;

export function createGovernor({ deviceRatio = 2, startRatio = 1.5, floorProbeWindows = 27 } = {}) {
  const steps = STEPS.filter((s, i) => i === 0 || s <= deviceRatio + 1e-3);
  let idx = Math.max(0, steps.reduce((b, s, i) => (s <= startRatio ? i : b), 0));
  let ceiling = steps.length - 1, pace = Infinity, settle = SETTLE;
  let buf = [], calm = 0, floorSlow = 0, probing = false, probePace = null;
  const out = (changed, reason) => ({ changed, reason, pixelRatio: steps[idx],
    shadows: steps[idx] >= 1.25, shadowMapSize: steps[idx] >= 1.5 ? 1024 : 512,
    ceiling: steps[ceiling], paceMs: pace === Infinity ? null : +pace.toFixed(2) });
  return {
    state: () => out(false, 'state'),
    // dtMs: rAF interval; simMs: time the game's own simulation took.
    sample(dtMs, simMs = 0) {
      if (!(dtMs > 0) || dtMs > GAP_MS || simMs > SIM_LONG_MS) return out(false, 'ignored-frame');
      if (settle > 0) { settle--; return out(false, 'settling'); }
      buf.push(dtMs);
      if (buf.length < WINDOW) return out(false, 'collecting');
      const sorted = [...buf].sort((a, b) => a - b); buf = [];
      const p75 = sorted[Math.floor(sorted.length * 0.75)];
      const prevPace = pace; pace = Math.min(pace, p75);
      const held = p75 <= pace * PACE_TOL;
      const change = (to, reason) => { idx = to; settle = SETTLE; calm = 0; return out(true, reason); };
      if (probing) { // at floor we stepped up to test if pixels cost anything
        probing = false;
        if (p75 <= probePace * 1.06 && idx < ceiling) { probePace = p75; probing = true; return change(idx + 1, 'floor-probe-pixels-free'); }
        if (p75 > probePace * 1.06) return change(idx - 1, 'floor-probe-pixels-cost');
        return out(false, 'floor-probe-done');
      }
      if (p75 >= FAR_SLOW_MS && idx > 0) { // far below: halve pixels at once (~0.7x ratio)
        ceiling = Math.min(ceiling, idx - 1); // this ratio failed; never re-climb into it
        const target = steps[idx] * 0.7;
        let to = 0; steps.forEach((s, i) => { if (s <= target + 1e-3) to = i; });
        return change(Math.min(to, idx - 1), 'far-slow-big-drop');
      }
      if ((p75 >= SLOW_MS || !held) && idx > 0) {
        ceiling = Math.min(ceiling, idx - 1); // failed step stays closed
        return change(idx - 1, 'slow-step-down-ceiling-closed');
      }
      if (idx === 0 && p75 >= SLOW_MS) { // stuck at floor: maybe CPU-bound
        if (++floorSlow >= floorProbeWindows && ceiling > 0) {
          floorSlow = 0; probing = true; probePace = p75;
          return change(1, 'floor-probe-start');
        }
        return out(false, 'floor-slow-waiting');
      }
      floorSlow = 0;
      if (p75 <= FAST_MS && held && idx < ceiling) {
        if (++calm >= 3) return change(idx + 1, 'calm-step-up'); // 3 calm windows earn it
        return out(false, 'calm-counting');
      }
      calm = 0;
      return out(false, prevPace === pace ? 'holding' : 'new-pace');
    },
  };
}
