// Pink Cloud V2 — Directed Opening Cutscene (4 Skippable Camera Shots)
// Act X (Phases 91-92) — clean zero-legacy module.

export function createCutscene(THREE, toast) {
  const SHOTS = [
    { pos: [0, 14, 62],   look: [0, 4, -20], dur: 2.6, cap: 'SOUL & STEEL STREET — ONE CLEAN WORLD' },
    { pos: [14, 5.2, 22], look: [24, 1.5, 4], dur: 2.4, cap: 'MARKET ROW — STALLS, GEAR & WORKERS' },
    { pos: [-7, 4.5, -34],look: [0, 1.2, -44],dur: 2.4, cap: 'WAR ROW — WET NEON DUEL RING' },
    { pos: [2.6, 2.2, 34],look: [0, 1.4, 28], dur: 2.2, cap: 'LOCKED IN. YOUR BLOCK STARTS NOW.' },
  ];

  let active = false;
  let shotIdx = 0;
  let t = 0;

  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;inset:auto 0 0 0;height:68px;background:rgba(5,4,12,.86);display:none;align-items:center;justify-content:center;flex-direction:column;z-index:11;pointer-events:auto';
  bar.innerHTML = `<div id="v2-cs-cap" style="font:800 14px system-ui;letter-spacing:1.4px;color:#ffe6f2"></div><button id="v2-cs-skip" style="margin-top:6px;background:none;border:1px solid rgba(255,255,255,.35);color:#fff;padding:2px 12px;border-radius:99px;font:700 10px system-ui;cursor:pointer">SKIP [SPACE]</button>`;
  document.body.appendChild(bar);

  function stop() {
    active = false;
    bar.style.display = 'none';
  }
  bar.querySelector('#v2-cs-skip').addEventListener('click', stop);

  return {
    get active() { return active; },
    start() {
      active = true; shotIdx = 0; t = 0;
      bar.style.display = 'flex';
      bar.querySelector('#v2-cs-cap').textContent = SHOTS[0].cap;
    },
    stop,
    update(dt, camera) {
      if (!active) return false;
      const sh = SHOTS[shotIdx];
      t += dt;
      const desired = new THREE.Vector3(...sh.pos);
      const look = new THREE.Vector3(...sh.look);
      camera.position.lerp(desired, 1 - Math.exp(-dt * 2.8));
      camera.lookAt(look);
      if (t >= sh.dur) {
        t = 0; shotIdx++;
        if (shotIdx >= SHOTS.length) {
          stop(); toast('Play live — WASD · V 1P · F Car · Tab RTS · P Phone');
          return false;
        }
        bar.querySelector('#v2-cs-cap').textContent = SHOTS[shotIdx].cap;
      }
      return true;
    },
  };
}
