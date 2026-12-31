// modules/core/face-rig-3d.js — Three.js blinking & expression head driver.
// Compatible with Blender shape keys & github.com/f/face-3d-skill GLB exports:
//   - Automatically detects morphTargetDictionary keys for blink, smile, brow/angry,
//     frown/hurt, jawOpen, and eye-look/saccade.
//   - Drives natural randomized blink timers, combat/Heat/Fame mood blending,
//     and subtle head tracking on every active rigged character + Don's View Boss.
//   - Exposes attachShapeKeyHead(obj, id) for drop-in phone-scan/Blender heads.

export const MOOD_WEIGHTS = {
  neutral: { smile: 0.08, angry: 0.00, hurt: 0.00, focused: 0.00, jaw: 0.02 },
  focused: { smile: 0.00, angry: 0.25, hurt: 0.00, focused: 0.65, jaw: 0.04 },
  angry:   { smile: 0.00, angry: 0.85, hurt: 0.05, focused: 0.45, jaw: 0.28 },
  smirk:   { smile: 0.55, angry: 0.05, hurt: 0.00, focused: 0.15, jaw: 0.05 },
  hurt:    { smile: 0.00, angry: 0.35, hurt: 0.90, focused: 0.10, jaw: 0.48 },
};

const KEY_MATCHERS = {
  blink:   [/eyeBlink/i, /blink/i, /eyes?Closed/i],
  smile:   [/mouthSmile/i, /smile/i, /happy/i, /smirk/i],
  angry:   [/browDown/i, /angry/i, /mad/i, /glare/i],
  hurt:    [/frown/i, /hurt/i, /pain/i, /sad/i, /grimace/i],
  focused: [/eyeSquint/i, /squint/i, /focus/i, /browInner/i],
  jaw:     [/jawOpen/i, /mouthOpen/i, /talk/i, /shout/i],
};

function findMorphTargets(root) {
  const targets = [];
  if (!root || !root.traverse) return targets;
  root.traverse(ch => {
    if (!ch.isMesh || !ch.morphTargetDictionary || !ch.morphTargetInfluences) return;
    const dict = ch.morphTargetDictionary;
    const map = {};
    for (const [channel, regexes] of Object.entries(KEY_MATCHERS)) {
      const idxs = [];
      for (const [key, idx] of Object.entries(dict)) {
        if (regexes.some(re => re.test(key))) idxs.push(idx);
      }
      if (idxs.length) map[channel] = idxs;
    }
    if (Object.keys(map).length) targets.push({ mesh: ch, map });
  });
  return targets;
}

export function createFaceRigManager() {
  const heads = new Map();

  function attachShapeKeyHead(root, id, initialMood = 'neutral') {
    if (!root || !id) return null;
    const morphs = findMorphTargets(root);
    const entry = {
      id,
      root,
      morphs,
      mood: initialMood,
      blinkTimer: 1.5 + Math.random() * 3.2,
      blinkProg: 0,
      blinking: false,
      saccadeTimer: 0.8 + Math.random() * 2.0,
      cur: { smile: 0, angry: 0, hurt: 0, focused: 0, jaw: 0 },
      headBone: null,
    };
    if (root.traverse) {
      root.traverse(o => {
        if (!entry.headBone && /^(Head|head|neck|Neck|mixamorigHead)$/.test(o.name)) entry.headBone = o;
      });
    }
    heads.set(id, entry);
    return entry;
  }

  function setMood(id, mood) {
    const h = heads.get(id);
    if (h && MOOD_WEIGHTS[mood]) h.mood = mood;
  }

  function step(dt, globalState = {}) {
    if (dt <= 0) return;
    const inCombat = !!globalState.aiming || !!globalState.inCombat;
    const heat = Number(globalState.heat || 0);
    const tNow = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;

    for (const h of heads.values()) {
      // Natural randomized blink cycle (~140ms close/open)
      h.blinkTimer -= dt;
      if (!h.blinking && h.blinkTimer <= 0) {
        h.blinking = true;
        h.blinkProg = 0;
        h.blinkTimer = 2.2 + Math.random() * 3.8;
      }
      let blinkVal = 0;
      if (h.blinking) {
        h.blinkProg += dt * 7.2;
        if (h.blinkProg >= Math.PI) { h.blinking = false; blinkVal = 0; }
        else blinkVal = Math.sin(h.blinkProg);
      }

      // Mood target (can escalate with combat/heat)
      let moodKey = h.mood;
      if (h.id === 'player') {
        moodKey = inCombat ? 'angry' : heat >= 2 ? 'focused' : 'smirk';
      }
      const tgt = MOOD_WEIGHTS[moodKey] || MOOD_WEIGHTS.neutral;
      const blend = Math.min(1, dt * 6.5);
      for (const k of ['smile', 'angry', 'hurt', 'focused', 'jaw']) {
        h.cur[k] += (tgt[k] - h.cur[k]) * blend;
      }

      // Apply Blender / face-3d morph target weights
      for (const mt of h.morphs) {
        const inf = mt.mesh.morphTargetInfluences;
        if (mt.map.blink) mt.map.blink.forEach(i => { inf[i] = blinkVal; });
        for (const k of ['smile', 'angry', 'hurt', 'focused', 'jaw']) {
          if (mt.map[k]) mt.map[k].forEach(i => { inf[i] = Math.max(0, Math.min(1, h.cur[k])); });
        }
      }

      // Subtle living micro head turn / breathing nod
      if (h.headBone && h.headBone.rotation) {
        h.saccadeTimer -= dt;
        const yaw = Math.sin(tNow * 0.8 + (h.id.charCodeAt(0) || 1)) * 0.06;
        const nod = Math.cos(tNow * 1.1 + (h.id.charCodeAt(0) || 1)) * 0.03;
        h.headBone.rotation.y = (h.headBone.rotation.y || 0) * 0.85 + yaw * 0.15;
        h.headBone.rotation.x = (h.headBone.rotation.x || 0) * 0.85 + nod * 0.15;
      }
    }
  }

  function stats() {
    let morphMeshes = 0;
    for (const h of heads.values()) morphMeshes += h.morphs.length;
    return { trackedHeads: heads.size, morphMeshes };
  }

  return {
    heads,
    attachShapeKeyHead,
    setMood,
    step,
    stats,
    // Drop-in schema descriptor for Blender / f/face-3d-skill exports
    supportedShapeKeys: Object.keys(KEY_MATCHERS),
  };
}
