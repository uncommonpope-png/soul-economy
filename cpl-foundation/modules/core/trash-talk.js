// modules/core/trash-talk.js — Reactive overhead world-space shit-talking!
// Projects sharp, high-contrast callout bubbles directly above the fighter's
// head in 3D space (not buried in tiny bottom text). Reacts to real combat:
// miss streaks, mid-fight reloads, headshots, melee hits/KOs, kill streaks,
// low-HP panic, and block takeovers. No back-to-back repeats.

export const TRASH_LINES = {
  'miss-streak': [
    'Shooting at the clouds?',
    'Eyes open, rookie!',
    'My grandma shoots straighter.',
    'All that iron and no aim!',
  ],
  'reload-rush': [
    "He's dry — rush him!",
    'Reloading? My turn!',
    'Click click! Push up!',
    'Catch him slipping!',
  ],
  headshot: [
    'OH! Clean dome!',
    'Lights out!',
    'Dropped him cold!',
    'Straight to sleep!',
  ],
  'melee-hit': [
    'Eat that!',
    'Back the hell up!',
    'Too close!',
    'Check that chin!',
  ],
  'melee-ko': [
    'Sit down!',
    'Sleep tight!',
    'Folded him!',
    'Night night!',
  ],
  streak: [
    "He's wiping the block!",
    'Somebody drop him!',
    'Call backup right now!',
    'This fool is crazy!',
  ],
  'low-hp': [
    "I'm leaking — cover me!",
    'Fall back!',
    'Back me up!',
    'Need help over here!',
  ],
  combat: [
    'Wrong block, wrong day.',
    'Stay down or get laid down.',
    'You crossed the wrong crew.',
    'Talk less, shoot straight.',
  ],
};

export function createTrashTalk(ctx = {}) {
  const { THREE, camera } = ctx;
  const bubbles = [];
  const lastByCat = new Map();
  let lastGlobalAt = 0;
  let container = null;

  if (typeof document !== 'undefined') {
    container = document.createElement('div');
    container.id = 'trash-talk-layer';
    container.style.cssText = 'position:fixed;inset:0;z-index:9960;pointer-events:none;overflow:hidden;';
    document.body.appendChild(container);
    if (typeof window !== 'undefined' && window.__hudRegistry && window.__hudRegistry.register) {
      window.__hudRegistry.register('trash-talk-layer', container, 'contextual');
    }
  }

  function pickLine(cat) {
    const pool = TRASH_LINES[cat] || TRASH_LINES.combat;
    let line = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && line === lastByCat.get(cat)) {
      line = pool[(pool.indexOf(line) + 1) % pool.length];
    }
    lastByCat.set(cat, line);
    return line;
  }

  function say(speakerObj, cat = 'combat', fallbackPos = null, force = false) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - lastGlobalAt < 850) return null;
    lastGlobalAt = now;

    const text = pickLine(cat);
    const pos = speakerObj
      ? { x: speakerObj.x || 0, y: (speakerObj.y || 0) + 2.35, z: speakerObj.z || 0 }
      : (fallbackPos || { x: 0, y: 2.2, z: 0 });

    let el = null;
    if (container && typeof document !== 'undefined') {
      el = document.createElement('div');
      el.textContent = text.toUpperCase();
      const isHeavy = cat === 'headshot' || cat === 'melee-ko' || cat === 'streak';
      el.style.cssText = `position:fixed;transform:translate(-50%,-100%);padding:4px 9px;background:${isHeavy ? '#ff2a55' : 'rgba(10,10,14,.92)'};color:${isHeavy ? '#fff' : '#f5d061'};border:1.5px solid ${isHeavy ? '#fff' : '#f5d061'};font:800 ${isHeavy ? '12px' : '11px'} system-ui,sans-serif;letter-spacing:.04em;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.6);transition:opacity .2s ease;`;
      container.appendChild(el);
      if (bubbles.length >= 4) {
        const old = bubbles.shift();
        if (old.el) old.el.remove();
      }
    }

    const b = { text, cat, speaker: speakerObj, pos, el, life: 1.85, maxLife: 1.85 };
    bubbles.push(b);
    return b;
  }

  function step(dt) {
    if (dt <= 0) return;
    const W = typeof innerWidth !== 'undefined' ? innerWidth : 1280;
    const H = typeof innerHeight !== 'undefined' ? innerHeight : 720;

    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life -= dt;
      if (b.life <= 0) {
        if (b.el) b.el.remove();
        bubbles.splice(i, 1);
        continue;
      }
      if (b.speaker) {
        b.pos.x = b.speaker.x || b.pos.x;
        b.pos.y = (b.speaker.y || 0) + 2.35 + (1 - b.life / b.maxLife) * 0.35;
        b.pos.z = b.speaker.z || b.pos.z;
      } else {
        b.pos.y += dt * 0.25;
      }

      if (b.el && camera && THREE && THREE.Vector3) {
        const v = new THREE.Vector3(b.pos.x, b.pos.y, b.pos.z);
        if (v.project) {
          v.project(camera);
          const behind = v.z > 1 || v.z < -1;
          if (behind) {
            b.el.style.opacity = '0';
          } else {
            const sx = (v.x * 0.5 + 0.5) * W;
            const sy = (-v.y * 0.5 + 0.5) * H;
            b.el.style.left = `${Math.max(60, Math.min(W - 60, sx))}px`;
            b.el.style.top = `${Math.max(48, Math.min(H - 60, sy))}px`;
            b.el.style.opacity = b.life < 0.35 ? String(b.life / 0.35) : '1';
          }
        }
      }
    }
  }

  return { bubbles, say, step };
}
