// cutscene-director-jan1.js — Lane C (Jan 1 2027): opening cutscene with
// REAL camera moves. Fixes flaws #31/#32 (letterbox boxes, opening film
// data-only never plays). Lines adapted from story-first-mission.js
// CUTSCENE (data-only host script) mapped to real foundation geography:
// spawn (0,.9,6), Pink safe sign z=20.6, gun counter (21,33) Rosa,
// Market Row z=49 fronts facing Pink, merch stall (0,40.8).
//
// Camera ownership: index.html walk tick overwrites camera every frame
// before render, so a module rAF can never win. Director exposes
// window.__cutsceneCam {active, apply(camera,dt)} and index tick calls
// apply() INSTEAD of the walk branch while active (one guard line).
// Player movement freezes during the scene; camDist/wheel zoom untouched,
// walk camera lerps back on end. Skippable: Space / Esc / SKIP button.
// Autoplays once per tab session near spawn; ▶ OPENING pill replays.
export function installCutsceneDirector(ctx) {
  if (window.__openingDirector) return window.__openingDirector;
  const player = (ctx && ctx.player) ||
    (window.CPL_FOUNDATION && window.CPL_FOUNDATION.player);

  // shot: cam from->to, look from->to, dur s, who, line
  const SHOTS = [
    { dur: 3.2, cam: [[26, 24, 46], [13, 11, 30]], look: [[0, 2, 12], [0, 2, 8]],
      who: 'PINK CLOUD', line: 'Morning. The block is quiet — this side of the gate always is.' },
    { dur: 3.0, cam: [[6.5, 3.4, 16], [3.1, 2.3, 11.2]], look: [[0, 1.8, 6], [0, 1.8, 6]],
      who: 'YOU', line: 'Another day. Rent, respect, and one plushie left on the shelf.' },
    { dur: 3.6, cam: [[-19, 4.2, 33], [19, 4.2, 33]], look: [[-6, 2, 46], [6, 2, 46]],
      who: 'MARKET ROW', line: 'Stalls open, workers hauling. Walk in — E buys off the counter.' },
    { dur: 3.2, cam: [[13.5, 2.5, 40.5], [25, 2.5, 40.5]], look: [[21, 1.7, 33.9], [21, 1.7, 33.9]],
      who: 'ROSA — SOUL & STEEL', line: 'Guns on the counter, real prices. Bullets cost cash, baby.' },
    { dur: 2.8, cam: [[0, 6.5, 25], [0, 11, 36]], look: [[0, 3, 6], [0, 3, 10]],
      who: 'PINK CLOUD', line: 'Mission 1: First Money. Make money first — always.' },
  ];
  const TOTAL = SHOTS.reduce((a, s) => a + s.dur, 0);

  // ---------- letterbox UI ----------
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;inset:0;z-index:10040;pointer-events:none;' +
    'display:none;font-family:system-ui';
  bar.innerHTML =
    '<div style="position:absolute;top:0;left:0;right:0;height:10vh;background:#000"></div>' +
    '<div style="position:absolute;bottom:0;left:0;right:0;height:10vh;background:#000"></div>' +
    '<div style="position:absolute;left:50%;bottom:12vh;transform:translateX(-50%);' +
    'width:min(840px,94vw);text-align:center;color:#fff;text-shadow:0 2px 10px #000">' +
    '<div id="cd-who" style="font:900 15px system-ui;color:#ff9ad5;letter-spacing:.14em"></div>' +
    '<div id="cd-line" style="font:800 24px/1.35 system-ui;margin-top:4px"></div></div>' +
    '<button id="cd-skip" style="position:absolute;right:18px;bottom:12vh;pointer-events:auto;' +
    'min-height:52px;padding:10px 20px;border-radius:999px;border:2px solid #ffd23f;' +
    'background:rgba(10,4,24,.9);color:#fff;font:900 16px system-ui;cursor:pointer">SKIP ▸▸</button>';
  document.body.appendChild(bar);
  const whoEl = bar.querySelector('#cd-who'), lineEl = bar.querySelector('#cd-line');

  const replay = document.createElement('button');
  replay.textContent = '▶ OPENING';
  replay.style.cssText = 'position:fixed;left:12px;bottom:176px;z-index:10029;' +
    'min-height:48px;padding:8px 16px;border-radius:999px;border:2px solid #ff77cc;' +
    'background:rgba(10,4,24,.88);color:#fff;font:900 14px system-ui;cursor:pointer';
  document.body.appendChild(replay);

  let active = false, t = 0, shotIdx = -1, plays = 0;
  const smooth = u => u * u * (3 - 2 * u);
  const lerp3 = (a, b, u, out) => {
    out.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
    return out;
  };
  let V = null; // THREE.Vector3 temps, made lazily from camera constructor
  function shotAt(time) {
    let acc = 0;
    for (let i = 0; i < SHOTS.length; i++) {
      if (time < acc + SHOTS[i].dur) return { shot: SHOTS[i], idx: i, u: (time - acc) / SHOTS[i].dur };
      acc += SHOTS[i].dur;
    }
    return null;
  }
  function end(reason) {
    if (!active) return;
    active = false; bar.style.display = 'none'; shotIdx = -1;
    try { sessionStorage.setItem('cpl-opening-seen', '1'); } catch (e) {}
    try { dispatchEvent(new CustomEvent('cpl:cutscene-end',
      { detail: { id: 'opening', reason: reason || 'done', plays } })); } catch (e) {}
  }
  function play() {
    if (active) return false;
    active = true; t = 0; shotIdx = -1; plays++;
    bar.style.display = 'block';
    return true;
  }
  // Called by index tick instead of walk branch while active.
  function apply(camera, dt) {
    if (!active) return;
    t += Math.min(dt || 0, .05);
    const cur = shotAt(t);
    if (!cur) { end('done'); return; }
    if (cur.idx !== shotIdx) {
      shotIdx = cur.idx;
      whoEl.textContent = cur.shot.who; lineEl.textContent = cur.shot.line;
    }
    if (!V) V = { pos: camera.position.clone(), look: camera.position.clone() };
    const u = smooth(Math.max(0, Math.min(1, cur.u)));
    lerp3(cur.shot.cam[0], cur.shot.cam[1], u, V.pos);
    lerp3(cur.shot.look[0], cur.shot.look[1], u, V.look);
    camera.position.copy(V.pos);
    camera.lookAt(V.look);
  }

  bar.querySelector('#cd-skip').onclick = () => end('skip');
  replay.onclick = () => play();
  addEventListener('keydown', e => {
    if (active && (e.code === 'Space' || e.code === 'Escape')) {
      e.preventDefault(); end('skip');
    }
  });

  // Autoplay once per session, only if still near spawn (never hijack a
  // player who already teleported / flew somewhere).
  setTimeout(() => {
    let seen = false;
    try { seen = sessionStorage.getItem('cpl-opening-seen') === '1'; } catch (e) {}
    const p = player && player.position;
    if (!seen && p && Math.hypot(p.x, p.z - 6) < 14) play();
  }, 900);

  const api = {
    play, end,
    get active() { return active; },
    audit: () => ({ active, t: +t.toFixed(2), shot: shotIdx,
      shots: SHOTS.length, totalDur: TOTAL, plays }),
  };
  window.__openingDirector = api;
  window.__cutsceneCam = { get active() { return active; }, apply };
  return api;
}
