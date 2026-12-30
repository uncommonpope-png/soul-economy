// god-mode.js — Lane A, CPL Foundation. Pope (Dec 30, 2026): god mode is
// SIMPLE — tap up / tap down, a directional pad with diagonals, fly all the
// way to the skybox and to every grid square / block, place things, move
// things. No child-card UI: plain tap buttons only, no cards, no panels.
//
// Self-contained ES module. THREE is passed in (CPL owns its copy, r160).
//
// INTEGRATION (surgeon, in cpl-foundation/index.html — 2 lines + 1 gate):
//   import { initGodMode } from './modules/god-mode.js';   // with the imports
//   const god = initGodMode(THREE, scene, camera, player); // after player exists
//   // in tick(), gate the existing walk/orbit block so gravity + the ±290
//   // clamp stop fighting flight (this is the ONLY tick change needed):
//   if (god.enabled) god.update(dt);
//   else if (mode === 'walk') { /* ...existing walk block, unchanged... */ }
//   else { /* ...existing orbit block, unchanged... */ }
//
// If god.update(dt) is never called, the module runs its own rAF loop as a
// fallback — but then the walk tick still clamps x/z to ±290 and gravity
// still accumulates, so the gate line above is the correct integration.
// Calling update() once switches the fallback loop off permanently.
//
// CONTROLS (all plain buttons, bottom-right, above the existing JUMP button):
//   GOD button (top-right) or G key ....... god mode on/off
//   8-way pad (incl. diagonals) ........... tap = exactly one grid square,
//                                           hold = fly (speed ramps with
//                                           altitude + hold time)
//   ▲ UP / ▼ DOWN ......................... tap = one square up/down,
//                                           hold = fly to the skybox / ground
//   ● (pad center) ........................ PLACE a pin on the highlighted
//                                           square / DROP the grabbed thing
//   MOVE .................................. grab nearest placed thing; the
//                                           pad + up/down now move IT
//   ✕ ..................................... delete grabbed / nearest pin
//   drag on the world ..................... look around (god mode only)
//   wheel / pinch ......................... camera distance
//   keys: arrows = pad, E/Q or R/F or PgUp/PgDn = up/down, P = place, M = move
//
// The highlighted square under you is the exact square PLACE will use.
// Placements persist in localStorage ('god-mode-placements-v1') and are
// exposed as window.__godPlacements + 'godmode:place' / 'godmode:move' /
// 'godmode:delete' CustomEvents, so Betty / other lanes can see every pin.
//
// API: const god = initGodMode(THREE, scene, camera, player, opts?)
//   god.enabled (bool, read it in tick)   god.toggle() / god.setEnabled(b)
//   god.update(dt)                        god.dispose()
//   god.place(object3D?)  no arg = drop a pin; with an object = put that
//                         object on the highlighted square and register it
//   god.grab(object3D?)   no arg = nearest placed thing; then pad moves it
//   god.drop()            god.remove(object3D?)   god.list() -> placements
//   god.register(object3D, label?)  make an existing thing grabbable/movable
//   god.state             { x, y, z, square:{gx,gz}, grabbed, count }
// opts: { square=4, bounds=4500, minY=-80, maxY=1500, groundY=0.9,
//         startEnabled=false, domElement, onPlace, onMove, onDelete, onToggle }
// Defaults cover the whole foundation: void cities reach ±4200, the inner
// sky dome is r=470 and the void dome r=8000 — maxY 1500 flies well past
// the inner dome toward the skybox; raise opts.maxY to go further.

const DEFAULTS = {
  square: 4,        // one grid square: GridHelper(160, 40) => 4 units
  bounds: 4500,     // covers every void-city foundation (max |4200|)
  minY: -80,        // underneath the city plate too
  maxY: 1500,       // up past the r=470 inner dome, toward the skybox
  groundY: 0.9,     // player rest height in the existing walk code
  startEnabled: false,
  storageKey: 'god-mode-placements-v1',
};

export function initGodMode(THREE, scene, camera, player, opts = {}) {
  if (!THREE || !scene || !camera || !player || !player.position) {
    throw new Error('initGodMode(THREE, scene, camera, player): missing argument');
  }
  const o = { ...DEFAULTS, ...opts };
  const doc = o.document || (typeof document !== 'undefined' ? document : null);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let enabled = false;
  let disposed = false;
  let manualUpdate = false;          // surgeon calls update(dt) in tick()
  let grabbed = null;                // placed record currently being moved
  let nextId = 1;
  const placed = [];                 // {id,label,object,pin}
  const held = new Set();            // 'n','ne','e','se','s','sw','w','nw','up','down'
  const vel = { x: 0, y: 0, z: 0 };
  let holdTime = 0;

  // Camera orbit state, seeded from wherever the camera already is.
  let yaw = 0, pitch = 0.35, camDist = 14;
  function seedCamera() {
    const dx = camera.position.x - player.position.x;
    const dy = camera.position.y - player.position.y;
    const dz = camera.position.z - player.position.z;
    camDist = clamp(Math.hypot(dx, dy, dz) || 14, 4, 400);
    yaw = Math.atan2(dx, dz);
    pitch = clamp(Math.asin(clamp(dy / (camDist || 1), -1, 1)), -1.2, 1.35);
  }

  // ---- highlighted target square (the square PLACE will use) -------------
  const target = new THREE.Group();
  target.name = 'god-mode-target-square';
  const sqGeo = new THREE.PlaneGeometry(o.square, o.square);
  const sqMat = new THREE.MeshBasicMaterial({
    color: 0xff3df0, transparent: true, opacity: 0.28,
    side: THREE.DoubleSide, depthWrite: false, fog: false,
  });
  const sqMesh = new THREE.Mesh(sqGeo, sqMat);
  sqMesh.rotation.x = -Math.PI / 2;
  target.add(sqMesh);
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(sqGeo),
    new THREE.LineBasicMaterial({ color: 0xff77cc, fog: false }),
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.02;
  target.add(edge);
  target.visible = false;
  scene.add(target);

  const squareOf = (x, z) => ({
    gx: Math.round(x / o.square), gz: Math.round(z / o.square),
  });
  function refreshTarget() {
    const focus = grabbed ? grabbed.object.position : player.position;
    const { gx, gz } = squareOf(focus.x, focus.z);
    // On the ground plane when low, floating with you when flying.
    const y = Math.max(0.06, focus.y - o.groundY + 0.06);
    target.position.set(gx * o.square, y, gz * o.square);
    return { gx, gz, x: gx * o.square, z: gz * o.square, y };
  }

  // ---- placed pins --------------------------------------------------------
  function makePin(id) {
    const g = new THREE.Group();
    g.name = 'god-pin-' + id;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(o.square * 0.42, 0.09, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x00ffcc, fog: false }),
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring);
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.34, 3.2, 10),
      new THREE.MeshBasicMaterial({
        color: 0xff3df0, transparent: true, opacity: 0.75, fog: false,
      }),
    );
    pillar.position.y = 1.6; g.add(pillar);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe14d, fog: false }),
    );
    orb.position.y = 3.5; g.add(orb);
    return g;
  }

  function persist() {
    const list = placed.filter(r => r.pin).map(r => ({
      id: r.id, label: r.label,
      x: +r.object.position.x.toFixed(2),
      y: +r.object.position.y.toFixed(2),
      z: +r.object.position.z.toFixed(2),
    }));
    if (typeof window !== 'undefined') window.__godPlacements = list;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(o.storageKey, JSON.stringify(list));
      }
    } catch (e) { /* private mode / file:// — pins still work this session */ }
    return list;
  }

  function emit(kind, rec) {
    const detail = rec ? {
      id: rec.id, label: rec.label,
      x: rec.object.position.x, y: rec.object.position.y, z: rec.object.position.z,
      square: squareOf(rec.object.position.x, rec.object.position.z),
    } : null;
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('godmode:' + kind, { detail }));
    }
    const cb = kind === 'place' ? o.onPlace : kind === 'move' ? o.onMove : o.onDelete;
    if (cb) cb(detail);
  }

  function addRecord(object, label, pin) {
    const id = nextId++;
    const rec = { id, label: label || ((pin ? 'pin ' : 'thing ') + id), object, pin: !!pin };
    placed.push(rec);
    return rec;
  }

  function place(object) {
    const t = refreshTarget();
    let rec;
    if (object && object.position) {
      rec = placed.find(r => r.object === object) || addRecord(object, object.name, false);
      object.position.set(t.x, Math.max(t.y, 0), t.z);
      if (!object.parent) scene.add(object);
    } else {
      const pinObj = makePin(nextId);
      pinObj.position.set(t.x, Math.max(t.y - 0.06, 0), t.z);
      scene.add(pinObj);
      rec = addRecord(pinObj, null, true);
    }
    grabbed = null;
    persist(); emit('place', rec); syncButtons();
    return rec;
  }

  function nearest() {
    let best = null, bestD = Infinity;
    for (const r of placed) {
      const d = r.object.position.distanceTo
        ? r.object.position.distanceTo(player.position)
        : Math.hypot(r.object.position.x - player.position.x,
                     r.object.position.z - player.position.z);
      if (d < bestD) { bestD = d; best = r; }
    }
    return best;
  }

  function grab(object) {
    grabbed = object
      ? (placed.find(r => r.object === object) || addRecord(object, object.name, false))
      : nearest();
    syncButtons();
    return grabbed;
  }

  function drop() {
    if (!grabbed) return null;
    const t = refreshTarget();
    grabbed.object.position.x = t.x;
    grabbed.object.position.z = t.z;
    const rec = grabbed;
    grabbed = null;
    persist(); emit('move', rec); syncButtons();
    return rec;
  }

  function remove(object) {
    const rec = object
      ? placed.find(r => r.object === object)
      : (grabbed || nearest());
    if (!rec) return null;
    if (rec.object.parent) rec.object.parent.remove(rec.object);
    placed.splice(placed.indexOf(rec), 1);
    if (grabbed === rec) grabbed = null;
    persist(); emit('delete', rec); syncButtons();
    return rec;
  }

  function register(object, label) {
    return placed.find(r => r.object === object) || addRecord(object, label || object.name, false);
  }

  // Restore last session's pins so placed things survive a reload.
  (function restore() {
    try {
      if (typeof localStorage === 'undefined') return;
      const saved = JSON.parse(localStorage.getItem(o.storageKey) || '[]');
      for (const s of saved) {
        const pinObj = makePin(s.id);
        pinObj.position.set(s.x, s.y, s.z);
        scene.add(pinObj);
        const rec = addRecord(pinObj, s.label, true);
        rec.id = s.id; nextId = Math.max(nextId, s.id + 1);
      }
      if (saved.length) persist();
    } catch (e) { /* corrupted storage never blocks god mode */ }
  })();

  // ---- movement -----------------------------------------------------------
  // Pad directions are camera-relative: pad-up flies away from the camera.
  function padVector() {
    let fx = 0, fz = 0; // forward/right in pad space
    if (held.has('n') || held.has('ne') || held.has('nw')) fx += 1;
    if (held.has('s') || held.has('se') || held.has('sw')) fx -= 1;
    if (held.has('e') || held.has('ne') || held.has('se')) fz += 1;
    if (held.has('w') || held.has('nw') || held.has('sw')) fz -= 1;
    // Camera forward on XZ: camera sits at player + (sin yaw, ., cos yaw)*d.
    const fwd = { x: -Math.sin(yaw), z: -Math.cos(yaw) };
    const right = { x: -fwd.z, z: fwd.x };
    let x = fwd.x * fx + right.x * fz;
    let z = fwd.z * fx + right.z * fz;
    const len = Math.hypot(x, z);
    if (len > 0) { x /= len; z /= len; } // diagonals same speed, not faster
    return { x, z, active: len > 0 };
  }

  function moveFocus(dx, dy, dz) {
    const focus = grabbed ? grabbed.object : player;
    focus.position.x = clamp(focus.position.x + dx, -o.bounds, o.bounds);
    focus.position.z = clamp(focus.position.z + dz, -o.bounds, o.bounds);
    const minY = grabbed ? o.minY : o.groundY;
    focus.position.y = clamp(focus.position.y + dy, minY, o.maxY);
    if (!grabbed && (dx || dz) && player.rotation) player.rotation.y = Math.atan2(dx, dz);
    if (grabbed) persist();
  }

  // One tap = exactly one square of travel in the pad direction.
  function tapStep(dir) {
    if (dir === 'up') return moveFocus(0, o.square, 0);
    if (dir === 'down') return moveFocus(0, -o.square, 0);
    const v = padVectorFor(dir);
    moveFocus(v.x * o.square, 0, v.z * o.square);
  }
  function padVectorFor(dir) {
    const was = new Set(held);
    held.clear(); held.add(dir);
    const v = padVector();
    held.clear(); was.forEach(d => held.add(d));
    // Normalized: a tap travels exactly one square of distance in the
    // pad direction (diagonals included); PLACE snaps to the square grid.
    return v;
  }

  function step(dt) {
    if (!enabled || disposed) return;
    dt = clamp(dt || 0.016, 0, 0.05);
    const v = padVector();
    const vyIn = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0);
    const active = v.active || vyIn !== 0;
    holdTime = active ? holdTime + dt : 0;

    // Speed: gentle at ground level for placing, fast up high / held long
    // so the skybox and the far void squares are seconds away, not minutes.
    const focus = grabbed ? grabbed.object : player;
    const alt = Math.max(0, focus.position.y);
    const speed = clamp(11 + alt * 0.55 + holdTime * holdTime * 26, 11, 520);
    const k = 1 - Math.exp(-dt * 7); // smooth accel / glide to a stop
    vel.x += (v.x * speed - vel.x) * k;
    vel.z += (v.z * speed - vel.z) * k;
    vel.y += (vyIn * speed * 0.85 - vel.y) * k;
    if (Math.abs(vel.x) > 0.01 || Math.abs(vel.y) > 0.01 || Math.abs(vel.z) > 0.01) {
      moveFocus(vel.x * dt, vel.y * dt, vel.z * dt);
    }

    // Camera follows the player (never the grabbed thing), pulling back as
    // you climb so every square below stays visible.
    const wantDist = clamp(camDist + alt * 0.12, camDist, 320);
    camera.position.set(
      player.position.x + Math.sin(yaw) * Math.cos(pitch) * wantDist,
      player.position.y + Math.sin(pitch) * wantDist + 2,
      player.position.z + Math.cos(yaw) * Math.cos(pitch) * wantDist,
    );
    camera.lookAt(player.position.x, player.position.y + 1.2, player.position.z);
    refreshTarget();
    updateReadout();
  }

  // ---- plain-button UI (no cards) -----------------------------------------
  let root = null, toggleBtn = null, readout = null, centerBtn = null, moveBtn = null;
  function syncButtons() {
    if (!doc || !root) return;
    root.style.display = enabled ? 'flex' : 'none';
    if (readout) readout.style.display = enabled ? 'block' : 'none';
    toggleBtn.textContent = enabled ? 'GOD ON' : 'GOD';
    toggleBtn.style.background = enabled ? '#ff3df0' : 'rgba(6,10,20,.85)';
    toggleBtn.style.color = enabled ? '#000' : '#ff77cc';
    if (centerBtn) centerBtn.textContent = grabbed ? 'DROP' : 'PLACE';
    if (moveBtn) {
      moveBtn.textContent = grabbed ? 'MOVING' : 'MOVE';
      moveBtn.style.background = grabbed ? '#ffe14d' : 'rgba(6,10,20,.85)';
      moveBtn.style.color = grabbed ? '#000' : '#00ffcc';
    }
  }
  let lastReadout = 0;
  function updateReadout() {
    if (!readout) return;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (now - lastReadout < 200) return;
    lastReadout = now;
    const p = player.position, s = squareOf(p.x, p.z);
    readout.textContent =
      Math.round(p.x) + ',' + Math.round(p.z) +
      ' · sq ' + s.gx + ',' + s.gz + ' · y ' + Math.round(p.y) +
      (grabbed ? ' · moving ' + grabbed.label : '');
  }

  function holdButton(el, dir) {
    let downAt = 0, movedAtDown = null;
    const start = e => {
      e.preventDefault(); e.stopPropagation();
      downAt = Date.now();
      const f = grabbed ? grabbed.object.position : player.position;
      movedAtDown = { x: f.x, y: f.y, z: f.z };
      held.add(dir);
      el.style.background = '#ff3df0'; el.style.color = '#000';
      if (el.setPointerCapture && e.pointerId !== undefined) {
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      }
    };
    const end = e => {
      if (!held.has(dir)) return;
      held.delete(dir);
      el.style.background = 'rgba(6,10,20,.85)'; el.style.color = '#fff';
      // Short press that barely moved = a tap: finish the one-square step.
      const f = grabbed ? grabbed.object.position : player.position;
      const travelled = movedAtDown
        ? Math.hypot(f.x - movedAtDown.x, f.y - movedAtDown.y, f.z - movedAtDown.z) : 99;
      if (Date.now() - downAt < 240 && travelled < o.square * 0.9) {
        vel.x = vel.y = vel.z = 0;
        // Undo the partial glide, then take the exact square step.
        if (movedAtDown) { f.x = movedAtDown.x; f.y = movedAtDown.y; f.z = movedAtDown.z; }
        tapStep(dir);
      }
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  function buildUI() {
    if (!doc || !doc.body) return;
    const style = doc.createElement('style');
    style.textContent =
      '.gm-btn{width:54px;height:54px;border-radius:14px;border:2px solid #ff77cc;' +
      'background:rgba(6,10,20,.85);color:#fff;font:900 19px system-ui;' +
      'touch-action:none;user-select:none;-webkit-user-select:none;padding:0}' +
      '.gm-btn:active{background:#ff3df0;color:#000}' +
      '@media (max-width:480px){.gm-btn{width:48px;height:48px;font-size:16px}}';
    doc.head.appendChild(style);

    toggleBtn = doc.createElement('button');
    toggleBtn.textContent = 'GOD';
    toggleBtn.setAttribute('aria-label', 'Toggle god mode');
    toggleBtn.style.cssText =
      'position:fixed;right:12px;top:12px;z-index:30;width:86px;height:48px;' +
      'border-radius:14px;border:2px solid #ff77cc;background:rgba(6,10,20,.85);' +
      'color:#ff77cc;font:900 17px system-ui;touch-action:none';
    toggleBtn.addEventListener('pointerdown', e => { e.preventDefault(); setEnabled(!enabled); });
    doc.body.appendChild(toggleBtn);

    readout = doc.createElement('div');
    readout.style.cssText =
      'position:fixed;right:12px;top:66px;z-index:30;color:#00ffcc;' +
      'font:700 13px system-ui;text-shadow:0 1px 3px #000;pointer-events:none;text-align:right';
    doc.body.appendChild(readout);

    root = doc.createElement('div');
    root.style.cssText =
      'position:fixed;right:12px;bottom:132px;z-index:30;display:none;' +
      'flex-direction:column;align-items:flex-end;gap:6px';
    doc.body.appendChild(root);

    const row = () => {
      const r = doc.createElement('div');
      r.style.cssText = 'display:flex;gap:6px';
      root.appendChild(r);
      return r;
    };
    const btn = (parent, label, aria) => {
      const b = doc.createElement('button');
      b.className = 'gm-btn'; b.textContent = label;
      b.setAttribute('aria-label', aria);
      parent.appendChild(b);
      return b;
    };

    // Up / down: their own row, big and obvious.
    const upRow = row();
    const upBtn = btn(upRow, '▲ UP', 'Fly up'); upBtn.style.width = '114px';
    const dnBtn = btn(upRow, '▼ DN', 'Fly down'); dnBtn.style.width = '114px';
    holdButton(upBtn, 'up'); holdButton(dnBtn, 'down');

    // 8-way pad with diagonals; center is PLACE / DROP.
    const pad = [
      [['nw', '↖'], ['n', '↑'], ['ne', '↗']],
      [['w', '←'], null, ['e', '→']],
      [['sw', '↙'], ['s', '↓'], ['se', '↘']],
    ];
    for (const line of pad) {
      const r = row();
      for (const cell of line) {
        if (!cell) {
          centerBtn = btn(r, 'PLACE', 'Place here');
          centerBtn.style.fontSize = '12px';
          centerBtn.style.borderColor = '#00ffcc'; centerBtn.style.color = '#00ffcc';
          centerBtn.addEventListener('pointerdown', e => {
            e.preventDefault(); e.stopPropagation();
            if (grabbed) drop(); else place();
          });
        } else {
          holdButton(btn(r, cell[1], 'Move ' + cell[0]), cell[0]);
        }
      }
    }

    const actRow = row();
    moveBtn = btn(actRow, 'MOVE', 'Grab nearest placed thing to move it');
    moveBtn.style.width = '114px'; moveBtn.style.fontSize = '14px';
    moveBtn.style.borderColor = '#00ffcc'; moveBtn.style.color = '#00ffcc';
    moveBtn.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (grabbed) drop(); else grab();
    });
    const delBtn = btn(actRow, '✕', 'Delete grabbed or nearest pin');
    delBtn.style.width = '60px'; delBtn.style.borderColor = '#ff3355'; delBtn.style.color = '#ff8899';
    delBtn.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); remove();
    });
  }

  // Drag-look + wheel zoom, god mode only, on the world canvas.
  function wireLook() {
    if (!doc) return;
    const el = o.domElement || doc.querySelector('canvas');
    if (!el || !el.addEventListener) return;
    let dragId = null, lx = 0, ly = 0;
    el.addEventListener('pointerdown', e => {
      if (!enabled) return;
      dragId = e.pointerId; lx = e.clientX; ly = e.clientY;
    });
    el.addEventListener('pointermove', e => {
      if (!enabled || e.pointerId !== dragId) return;
      yaw -= (e.clientX - lx) * 0.006;
      pitch = clamp(pitch + (e.clientY - ly) * 0.005, -1.2, 1.35);
      lx = e.clientX; ly = e.clientY;
    });
    const endDrag = e => { if (e.pointerId === dragId) dragId = null; };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', e => {
      if (enabled) camDist = clamp(camDist + e.deltaY * 0.03, 4, 400);
    }, { passive: true });
  }

  const KEYMAP = {
    ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e',
    KeyE: 'up', KeyR: 'up', PageUp: 'up',
    KeyQ: 'down', KeyF: 'down', PageDown: 'down',
  };
  function onKey(down) {
    return e => {
      if (e.code === 'KeyG' && down && !e.repeat) return setEnabled(!enabled);
      if (!enabled) return;
      if (KEYMAP[e.code]) {
        e.preventDefault();
        if (down) held.add(KEYMAP[e.code]); else held.delete(KEYMAP[e.code]);
      } else if (down && e.code === 'KeyP') { if (grabbed) drop(); else place(); }
      else if (down && e.code === 'KeyM') { if (grabbed) drop(); else grab(); }
    };
  }
  const keyDown = onKey(true), keyUp = onKey(false);

  function setEnabled(b) {
    enabled = !!b;
    held.clear(); vel.x = vel.y = vel.z = 0; holdTime = 0;
    if (enabled) seedCamera();
    target.visible = enabled;
    if (readout) readout.style.display = enabled ? 'block' : 'none';
    syncButtons();
    if (o.onToggle) o.onToggle(enabled);
    return enabled;
  }

  buildUI();
  wireLook();
  if (typeof addEventListener !== 'undefined') {
    addEventListener('keydown', keyDown);
    addEventListener('keyup', keyUp);
  }

  // Fallback loop: only until the surgeon wires god.update(dt) into tick().
  let lastT = 0;
  function loop(t) {
    if (disposed) return;
    requestAnimationFrame(loop);
    if (manualUpdate || !enabled) { lastT = t; return; }
    step(lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
  }
  if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(loop);

  if (o.startEnabled) setEnabled(true); else syncButtons();

  const api = {
    get enabled() { return enabled; },
    get state() {
      const p = player.position;
      return {
        enabled, x: p.x, y: p.y, z: p.z,
        square: squareOf(p.x, p.z),
        grabbed: grabbed ? grabbed.label : null,
        count: placed.length,
      };
    },
    update(dt) { manualUpdate = true; step(dt); },
    toggle() { return setEnabled(!enabled); },
    setEnabled, place, grab, drop, remove, register,
    list() { return persist(); },
    dispose() {
      disposed = true; setEnabled(false);
      if (typeof removeEventListener !== 'undefined') {
        removeEventListener('keydown', keyDown);
        removeEventListener('keyup', keyUp);
      }
      if (target.parent) target.parent.remove(target);
      for (const el of [root, toggleBtn, readout]) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      }
    },
  };
  if (typeof window !== 'undefined') window.__godMode = api;
  return api;
}

export { initGodMode as init };
export default initGodMode;
if (typeof window !== 'undefined') window.GodMode = { initGodMode, init: initGodMode };
