// modules/core/cutscene-director.js — Letterboxed in-engine cutscene director.
// Smooth multi-shot camera interpolation with speaker/subtitle bar, optional
// voice playback, instant SKIP / Esc, and exact camera restoration (zoom untouched).
// Zero external deps; runs on single rAF tick via aaa-graphics.js.

export const CUTSCENES = {
  'pink-arrival': {
    title: 'Pink Cloud — The Lantern That Never Goes Out',
    shots: [
      { pos: [0, 12, 34], look: [0, 2.5, -6], dur: 3.2, speaker: 'Rosa', line: 'Welcome back to Pink Cloud. The 222 lantern stays lit — nobody shoots inside this block.' },
      { pos: [-14, 4.2, -18], look: [-8, 1.8, -6], dur: 2.8, speaker: 'Pollen', line: 'Shade under the blossoms, fresh steam at the café. Rest before you push War Row.' },
      { pos: [14, 5.5, 22], look: [0, 2.2, 40], dur: 2.8, speaker: 'Sable', line: 'Market Row chalk changed at dawn. Flip the block, keep the money moving.' },
    ],
  },
  'block-flip': {
    title: 'Turf Block Captured',
    shots: [
      { pos: [28, 9, -12], look: [36, 2.5, -30], dur: 2.8, speaker: 'Vex', line: 'Receipt nails are down. Whole city heard that flip.' },
      { pos: [0, 14, -4], look: [0, 4.0, -24], dur: 2.4, speaker: 'Rosa', line: 'Turn the banner bright. The 222 lanterns burn higher tonight.' },
    ],
  },
  'war-sitdown': {
    title: 'War Row Sit-Down',
    shots: [
      { pos: [30, 3.2, -24], look: [38, 1.6, -32], dur: 3.0, speaker: 'Receipts', line: 'You came with heavy steel and clean cash. Talk truce or draw.' },
      { pos: [42, 3.5, -28], look: [32, 1.6, -30], dur: 2.6, speaker: 'Teal Kings', line: 'Every corner remembers who kept their word.' },
    ],
  },
  'raid-incoming': {
    title: 'Incoming Raid',
    shots: [
      { pos: [46, 11, -14], look: [24, 1.5, -30], dur: 2.5, speaker: 'Vex', line: 'Heads up — rival crew rolling in with heavy heat. Hold the line!' },
    ],
  },
};

export function createCutsceneDirector(ctx = {}) {
  const { camera } = ctx;
  let active = null; // { id, shots, idx, t, savedPos, savedRot }
  let barTop = null, barBot = null, subBox = null, subSpeaker = null, subLine = null, skipBtn = null;

  function ensureDOM() {
    if (typeof document === 'undefined' || barTop) return;
    barTop = document.createElement('div');
    barTop.style.cssText = 'position:fixed;left:0;right:0;top:0;height:0;background:#05030a;z-index:10050;transition:height .35s ease;pointer-events:none;';
    barBot = document.createElement('div');
    barBot.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:0;background:#05030a;z-index:10050;transition:height .35s ease;pointer-events:none;';
    subBox = document.createElement('div');
    subBox.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10051;width:min(640px,88vw);text-align:center;color:#fff;font:15px system-ui,sans-serif;text-shadow:0 2px 8px #000;opacity:0;transition:opacity .25s ease;pointer-events:none;';
    subSpeaker = document.createElement('div');
    subSpeaker.style.cssText = 'color:#ffd666;font-weight:700;font-size:12px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:3px;';
    subLine = document.createElement('div');
    subBox.appendChild(subSpeaker); subBox.appendChild(subLine);

    skipBtn = document.createElement('button');
    skipBtn.textContent = 'SKIP CUTSCENE →';
    skipBtn.style.cssText = 'position:fixed;right:20px;top:16px;z-index:10052;display:none;background:rgba(16,10,26,.85);color:#ffd666;border:1px solid rgba(255,214,102,.55);border-radius:999px;padding:6px 14px;font:600 12px system-ui,sans-serif;cursor:pointer;';
    skipBtn.onclick = stop;

    document.body.appendChild(barTop);
    document.body.appendChild(barBot);
    document.body.appendChild(subBox);
    document.body.appendChild(skipBtn);

    if (typeof addEventListener !== 'undefined') {
      addEventListener('keydown', e => { if (e.code === 'Escape' && active) stop(); });
    }
  }

  function speak(text) {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0; u.pitch = 1.0;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function play(idOrShots) {
    const def = typeof idOrShots === 'string' ? CUTSCENES[idOrShots] : { title: 'Scene', shots: idOrShots };
    if (!def || !Array.isArray(def.shots) || !def.shots.length) return false;
    ensureDOM();
    const savedPos = camera && camera.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null;
    const savedRot = camera && camera.rotation ? { x: camera.rotation.x, y: camera.rotation.y, z: camera.rotation.z } : null;
    active = { id: typeof idOrShots === 'string' ? idOrShots : 'custom', title: def.title, shots: def.shots, idx: 0, t: 0, savedPos, savedRot };
    if (barTop) { barTop.style.height = '10vh'; barBot.style.height = '12vh'; subBox.style.opacity = '1'; skipBtn.style.display = 'block'; }
    const s0 = def.shots[0];
    if (subSpeaker) subSpeaker.textContent = s0.speaker || '';
    if (subLine) subLine.textContent = s0.line || '';
    if (s0.line) speak(s0.line);
    return true;
  }

  function stop() {
    if (!active) return false;
    if (camera && active.savedPos && camera.position) {
      camera.position.x = active.savedPos.x;
      camera.position.y = active.savedPos.y;
      camera.position.z = active.savedPos.z;
    }
    if (camera && active.savedRot && camera.rotation) {
      camera.rotation.x = active.savedRot.x;
      camera.rotation.y = active.savedRot.y;
      camera.rotation.z = active.savedRot.z;
    }
    active = null;
    if (barTop) { barTop.style.height = '0'; barBot.style.height = '0'; subBox.style.opacity = '0'; skipBtn.style.display = 'none'; }
    if (typeof window !== 'undefined' && window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
    return true;
  }

  function step(dt) {
    if (!active || dt <= 0) return false;
    const shot = active.shots[active.idx];
    active.t += dt;
    if (camera && camera.position && shot.pos) {
      const k = Math.min(1, dt * 2.2);
      camera.position.x += (shot.pos[0] - camera.position.x) * k;
      camera.position.y += (shot.pos[1] - camera.position.y) * k;
      camera.position.z += (shot.pos[2] - camera.position.z) * k;
      if (camera.lookAt && shot.look) camera.lookAt(shot.look[0], shot.look[1], shot.look[2]);
    }
    if (active.t >= (shot.dur || 2.8)) {
      active.idx++;
      active.t = 0;
      if (active.idx >= active.shots.length) { stop(); return false; }
      const next = active.shots[active.idx];
      if (subSpeaker) subSpeaker.textContent = next.speaker || '';
      if (subLine) subLine.textContent = next.line || '';
      if (next.line) speak(next.line);
    }
    return true;
  }

  return {
    get active() { return !!active; },
    get currentId() { return active ? active.id : null; },
    scenes: Object.keys(CUTSCENES),
    play, stop, step,
  };
}
