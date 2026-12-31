// modules/core/rig-contact-validator.js — Runtime rig contact & deformation guard
// (inspired by github.com/gokayfem/conceptual-smooth-rigging).
// Checks active rigs (main 8 + elites/heroes + streamed OpenGame NPCs) in motion:
//   1. Sole-to-ground planting (eliminates floating/sinking feet)
//   2. Biomechanical joint pinch clamping (prevents collapsed elbows/knees)
//   3. Stride-speed vs animation timeScale sync (reduces foot-sliding/skating)
// Zero external deps; runs on single rAF tick via aaa-graphics.js.

const JOINT_LIMITS = {
  elbow: { min: -2.35, max: 0.12 },
  knee:  { min: -0.08, max: 2.35 },
  spine: { min: -0.58, max: 0.62 },
};

const FOOT_RE = /(foot|ankle|toe|shoe|sole)/i;
const ELBOW_RE = /(forearm|lowerarm|lower_arm|elbow)/i;
const KNEE_RE = /(shin|calf|lowerleg|lower_leg|knee)/i;
const SPINE_RE = /(spine|chest|torso)/i;

export function createRigContactValidator(THREE) {
  const stats = { checked: 0, groundedFixes: 0, pinchClamps: 0, skateAdjusts: 0 };

  function validateRig(body, groundY = 0, worldSpeed = 0, action = null) {
    if (!body || !body.traverse) return null;
    stats.checked++;
    let minFootY = Infinity;
    let clamps = 0;

    if (body.updateMatrixWorld) body.updateMatrixWorld(true);
    body.traverse(node => {
      if (!node || !node.name) return;
      // 1. Track lowest foot/sole world height
      if (FOOT_RE.test(node.name) && node.getWorldPosition && THREE && THREE.Vector3) {
        const wp = new THREE.Vector3();
        node.getWorldPosition(wp);
        if (wp.y < minFootY) minFootY = wp.y;
      }
      // 2. Clamp extreme joint bends that pinch meshes
      if (node.rotation) {
        if (ELBOW_RE.test(node.name)) {
          const rx = node.rotation.x;
          if (rx < JOINT_LIMITS.elbow.min || rx > JOINT_LIMITS.elbow.max) {
            node.rotation.x = Math.max(JOINT_LIMITS.elbow.min, Math.min(JOINT_LIMITS.elbow.max, rx));
            clamps++;
          }
        } else if (KNEE_RE.test(node.name)) {
          const rx = node.rotation.x;
          if (rx < JOINT_LIMITS.knee.min || rx > JOINT_LIMITS.knee.max) {
            node.rotation.x = Math.max(JOINT_LIMITS.knee.min, Math.min(JOINT_LIMITS.knee.max, rx));
            clamps++;
          }
        } else if (SPINE_RE.test(node.name)) {
          const rx = node.rotation.x;
          if (rx < JOINT_LIMITS.spine.min || rx > JOINT_LIMITS.spine.max) {
            node.rotation.x = Math.max(JOINT_LIMITS.spine.min, Math.min(JOINT_LIMITS.spine.max, rx));
            clamps++;
          }
        }
      }
    });

    let groundedDelta = 0;
    if (isFinite(minFootY) && body.position) {
      const err = minFootY - groundY;
      // Correct gentle floating/sinking within realistic contact envelope (avoid teleporting jumping rigs!)
      if (Math.abs(err) > 0.04 && Math.abs(err) < 0.45) {
        body.position.y -= err * 0.45;
        groundedDelta = -err * 0.45;
        stats.groundedFixes++;
      }
    }
    if (clamps > 0) stats.pinchClamps += clamps;

    // 3. Match stride cadence to ground speed so feet stop ice-skating
    if (action && worldSpeed > 0.25) {
      const desired = Math.max(0.65, Math.min(2.1, worldSpeed / 3.8));
      if (Math.abs((action.timeScale || 1) - desired) > 0.15) {
        action.timeScale = desired;
        stats.skateAdjusts++;
      }
    }
    return { groundedDelta, clamps };
  }

  return {
    validateRig,
    report: () => ({ ...stats }),
  };
}
