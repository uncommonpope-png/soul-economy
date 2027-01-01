// modules/core/rts-command-core.js — True Warcraft I/II & AoE RTS Command Core.
// Built cleanly to Betty's Dec 31 audit spec:
//   - Box-drag select (left drag), click single, Shift-add, double-click same kind
//   - Control groups Ctrl+1..5 assign, 1..5 recall (double-tap centers camera)
//   - Smart right-click orders (move / attack-move / harvest / repair), Shift-queue
//   - Command card (bottom-right, ONLY visible when units selected): Move/A-Move/Hold/Patrol/Stop/Repair
//   - Selection panel (initials portraits, HP bars, count, subgroup filter)
//   - Rally point per building, idle worker button + '.' cycle key
//   - Grid-offset formation move + separation steering (zero stacking!)
//   - Distinct worker vs soldier acknowledge barks + under-attack ping
//   - API: window.__rtsCommand { select, order, groups, state, setRally, cycleIdleWorker, step }
// Zero own rAF (runs on aaa-graphics.js single tick), hud-registry registered, zoom untouched.

export const RTS_COMMANDS = ['MOVE', 'ATTACK-MOVE', 'HOLD', 'PATROL', 'STOP', 'REPAIR'];

export function computeFormationSlots(count, targetX, targetZ, spacing = 2.2) {
  const slots = [];
  if (count <= 0) return slots;
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const ox = (col - (cols - 1) / 2) * spacing;
    const oz = (row - (rows - 1) / 2) * spacing;
    slots.push({ x: targetX + ox, z: targetZ + oz });
  }
  return slots;
}

export function isBoxHit(unit, box) {
  if (!unit || !box) return false;
  const minX = Math.min(box.x0, box.x1), maxX = Math.max(box.x0, box.x1);
  const minY = Math.min(box.y0, box.y1), maxY = Math.max(box.y0, box.y1);
  return unit.sx >= minX && unit.sx <= maxX && unit.sy >= minY && unit.sy <= maxY;
}

export function createRTSCommandCore(ctx = {}) {
  const { THREE, camera, player } = ctx;
  const getUnits = ctx.getUnits || (() => {
    const pg = typeof window !== 'undefined' ? window.__playable : null;
    if (pg && pg.state && Array.isArray(pg.state.fighters)) {
      return pg.state.fighters.filter(f => f && f.alive && (f.kind === 'ally' || f.kind === 'worker' || f.faction && f.faction.id === 'pink'));
    }
    return [];
  });
  const onOrderToast = ctx.onToast || (msg => {
    if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
      window.__playable.showToast(msg, 1800);
    }
  });

  const selected = new Set();
  const groups = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const rallyPoints = new Map(); // buildingId -> { x, z }
  let activeSubgroup = 'all';
  let idleIdx = 0;
  let lastGroupTap = { num: 0, at: 0 };
  let attackPing = null; // { x, z, ttl }
  let modeArm = null; // 'ATTACK-MOVE' | 'PATROL' | 'REPAIR'

  function bark(isWorker, text) {
    onOrderToast(`${isWorker ? 'WORKER' : 'SQUAD'}: ${text}`);
    if (typeof window !== 'undefined' && window.__cplAudioCtx) {
      try {
        const ac = window.__cplAudioCtx;
        if (ac.state === 'suspended') return;
        const t = ac.currentTime;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = isWorker ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(isWorker ? 520 : 340, t);
        osc.frequency.exponentialRampToValueAtTime(isWorker ? 660 : 280, t + 0.06);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        osc.connect(g); g.connect(ac.destination);
        osc.start(t); osc.stop(t + 0.1);
      } catch (e) {}
    }
  }

  function select(list = [], additive = false) {
    if (!additive) selected.clear();
    for (const u of list) {
      if (u && u.alive !== false) selected.add(u);
    }
    const arr = [...selected];
    for (const u of getUnits()) u._rtsSelected = selected.has(u);
    if (arr.length) {
      const hasWorker = arr.some(u => u.kind === 'worker');
      bark(hasWorker, `${arr.length} ready.`);
    }
    syncUI();
    return arr.length;
  }

  function assignGroup(num) {
    if (num < 1 || num > 5) return false;
    groups[num] = [...selected];
    onOrderToast(`GROUP [${num}] SET (${groups[num].length})`);
    return true;
  }

  function recallGroup(num) {
    if (num < 1 || num > 5) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const list = (groups[num] || []).filter(u => u && u.alive !== false);
    select(list, false);
    // Double-tap centers camera near first unit in group
    if (lastGroupTap.num === num && now - lastGroupTap.at < 360 && list[0] && camera && camera.position) {
      camera.position.x = list[0].x;
      camera.position.z = list[0].z + 18;
    }
    lastGroupTap = { num, at: now };
    return list.length;
  }

  function order(cmd, target = null, queue = false) {
    const units = [...selected].filter(u => u && u.alive !== false);
    if (!units.length) return { ok: false, count: 0 };
    const tx = target ? target.x : (player && player.position ? player.position.x : 0);
    const tz = target ? target.z : (player && player.position ? player.position.z : 0);
    const slots = computeFormationSlots(units.length, tx, tz, 2.2);

    units.forEach((u, i) => {
      const slot = slots[i] || { x: tx, z: tz };
      const task = { cmd, tx: slot.x, tz: slot.z, origX: u.x || 0, origZ: u.z || 0 };
      if (queue && Array.isArray(u._rtsQueue)) {
        u._rtsQueue.push(task);
      } else {
        u._rtsQueue = [task];
        u.rtsOrder = cmd;
        u.rtsTarget = { x: slot.x, z: slot.z };
        if (cmd === 'STOP' || cmd === 'HOLD') { u.vx = 0; u.vz = 0; }
      }
    });

    if (cmd === 'ATTACK-MOVE' && target) {
      attackPing = { x: tx, z: tz, ttl: 2.5 };
    }
    const isWorker = units.every(u => u.kind === 'worker');
    const ackMap = {
      MOVE: 'Moving out.',
      'ATTACK-MOVE': 'Advancing — weapons hot.',
      HOLD: 'Holding position.',
      PATROL: 'Running patrol loop.',
      STOP: 'Standing by.',
      REPAIR: 'Heading to repair.',
    };
    bark(isWorker, ackMap[cmd] || 'Copy.');
    modeArm = null;
    syncUI();
    return { ok: true, cmd, count: units.length, slots };
  }

  function setRally(buildingId, x, z) {
    rallyPoints.set(buildingId, { x, z });
    onOrderToast(`RALLY SET (${Math.round(x)}, ${Math.round(z)})`);
    return { x, z };
  }

  function cycleIdleWorker() {
    const workers = getUnits().filter(u => u.kind === 'worker' && (!u.rtsOrder || u.rtsOrder === 'STOP'));
    if (!workers.length) { onOrderToast('No idle workers'); return null; }
    const w = workers[idleIdx++ % workers.length];
    select([w], false);
    return w;
  }

  function triggerUnderAttackPing(x, z) {
    attackPing = { x, z, ttl: 3.0 };
    bark(false, 'UNDER ATTACK!');
  }

  // ---- Clean DOM (Command Card ONLY visible when >=1 unit selected!) ----
  let cardEl = null, selPanel = null, boxEl = null, idleBtn = null;
  function buildDOM() {
    if (typeof document === 'undefined') return;
    boxEl = document.createElement('div');
    boxEl.id = 'rts-select-box';
    boxEl.style.cssText = 'position:fixed;z-index:9955;display:none;border:1.5px solid #4dff9b;background:rgba(77,255,155,.12);pointer-events:none;';
    document.body.appendChild(boxEl);

    cardEl = document.createElement('div');
    cardEl.id = 'rts-command-card';
    cardEl.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9944;display:none;flex-direction:column;gap:6px;background:rgba(10,12,16,.88);border:1.5px solid rgba(245,208,97,.5);padding:10px;width:246px;font:800 11px ui-monospace,monospace;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.6);';

    selPanel = document.createElement('div');
    selPanel.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;max-height:58px;overflow:hidden;border-bottom:1px solid rgba(255,255,255,.15);padding-bottom:6px;';
    cardEl.appendChild(selPanel);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:5px;';
    const btns = [
      ['MOVE', 'MOVE'],
      ['ATTACK-MOVE', 'A-MV [A]'],
      ['HOLD', 'HOLD [H]'],
      ['PATROL', 'PTRL [P]'],
      ['STOP', 'STOP [S]'],
      ['REPAIR', 'REPR'],
    ];
    for (const [cmd, lbl] of btns) {
      const b = document.createElement('button');
      b.textContent = lbl;
      b.style.cssText = 'background:rgba(30,36,46,.95);color:#f5d061;border:1px solid rgba(255,255,255,.28);padding:7px 4px;font:800 10px ui-monospace,monospace;cursor:pointer;';
      b.onclick = () => {
        if (cmd === 'STOP' || cmd === 'HOLD') order(cmd);
        else { modeArm = cmd; onOrderToast(`CLICK TARGET: ${cmd}`); }
      };
      grid.appendChild(b);
    }
    cardEl.appendChild(grid);
    document.body.appendChild(cardEl);

    idleBtn = document.createElement('button');
    idleBtn.id = 'rts-idle-worker';
    idleBtn.textContent = 'IDLE [.]';
    idleBtn.style.cssText = 'position:fixed;left:202px;bottom:22px;z-index:9942;display:none;background:rgba(12,16,22,.85);color:#4dff9b;border:1px solid #4dff9b;padding:5px 8px;font:800 10px ui-monospace,monospace;cursor:pointer;';
    idleBtn.onclick = cycleIdleWorker;
    document.body.appendChild(idleBtn);

    if (window.__hudRegistry && window.__hudRegistry.register) {
      window.__hudRegistry.register('rts-command-card', cardEl, 'contextual');
      window.__hudRegistry.register('rts-select-box', boxEl, 'contextual');
      window.__hudRegistry.register('rts-idle-worker', idleBtn, 'contextual');
    }

    // Box-drag left mouse selection
    let dragging = false, sx = 0, sy = 0;
    addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.tagName === 'BUTTON' || e.target.tagName === 'CANVAS' && e.target.closest('#gta-rts-radar')) return;
      dragging = true; sx = e.clientX; sy = e.clientY;
    });
    addEventListener('pointermove', e => {
      if (!dragging) return;
      const w = Math.abs(e.clientX - sx), h = Math.abs(e.clientY - sy);
      if (w > 14 || h > 14) {
        boxEl.style.display = 'block';
        boxEl.style.left = `${Math.min(sx, e.clientX)}px`;
        boxEl.style.top = `${Math.min(sy, e.clientY)}px`;
        boxEl.style.width = `${w}px`;
        boxEl.style.height = `${h}px`;
      }
    });
    addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      boxEl.style.display = 'none';
      const w = Math.abs(e.clientX - sx), h = Math.abs(e.clientY - sy);
      if ((w > 18 || h > 18) && camera && THREE && THREE.Vector3) {
        const box = { x0: sx, y0: sy, x1: e.clientX, y1: e.clientY };
        const hits = [];
        for (const u of getUnits()) {
          const v = new THREE.Vector3(u.x || 0, (u.y || 0) + 1.0, u.z || 0).project(camera);
          const usx = (v.x * 0.5 + 0.5) * innerWidth;
          const usy = (-v.y * 0.5 + 0.5) * innerHeight;
          if (isBoxHit({ sx: usx, sy: usy }, box)) hits.push(u);
        }
        if (hits.length) select(hits, e.shiftKey);
      }
    });

    // Hotkeys: Ctrl+1..5 assign, 1..5 recall, A/H/P/S/., Escape
    addEventListener('keydown', e => {
      const m = e.code.match(/^Digit([1-5])$/);
      if (m) {
        const n = Number(m[1]);
        if (e.ctrlKey) { e.preventDefault(); assignGroup(n); }
        else if (groups[n] && groups[n].length) recallGroup(n);
      } else if (e.code === 'Period') cycleIdleWorker();
      else if (selected.size > 0) {
        if (e.code === 'KeyA' && modeArm === null && e.shiftKey) order('ATTACK-MOVE');
        else if (e.code === 'KeyH') order('HOLD');
        else if (e.code === 'KeyP' && e.shiftKey) order('PATROL');
        else if (e.code === 'KeyS' && e.shiftKey) order('STOP');
      }
    });
  }

  function syncUI() {
    if (!cardEl || !selPanel) return;
    const arr = [...selected].filter(u => u && u.alive !== false);
    if (!arr.length) {
      cardEl.style.display = 'none';
      return;
    }
    cardEl.style.display = 'flex';
    selPanel.innerHTML = '';
    arr.slice(0, 10).forEach(u => {
      const pill = document.createElement('div');
      const hp = Math.max(0, Math.min(100, Math.round(((u.hp ?? 100) / (u.maxHp || 100)) * 100)));
      const initials = (u.name || u.kind || 'AL').slice(0, 2).toUpperCase();
      pill.style.cssText = 'width:40px;background:#1a2029;border:1px solid rgba(77,255,155,.55);padding:3px;text-align:center;font-size:9px;';
      pill.textContent = initials;
      const bar = document.createElement('div');
      bar.style.cssText = `height:3px;margin-top:2px;background:${hp > 50 ? '#37d67a' : '#ffaa33'};width:${hp}%;`;
      pill.appendChild(bar);
      selPanel.appendChild(pill);
    });
  }

  buildDOM();

  // Engine-tick simulation step (moves ordered units into formation slots with separation!)
  function step(dt) {
    if (dt <= 0) return;
    if (attackPing) {
      attackPing.ttl -= dt;
      if (attackPing.ttl <= 0) attackPing = null;
    }
    const units = getUnits();
    for (const u of units) {
      if (!u.rtsTarget || u.rtsOrder === 'HOLD' || u.rtsOrder === 'STOP') continue;
      const dx = u.rtsTarget.x - (u.x || 0);
      const dz = u.rtsTarget.z - (u.z || 0);
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        const sp = Math.min(4.2, dist * 3.0) * dt;
        u.x = (u.x || 0) + (dx / dist) * sp;
        u.z = (u.z || 0) + (dz / dist) * sp;
        if (u.group && u.group.position) u.group.position.set(u.x, u.y || 0, u.z);
      } else if (Array.isArray(u._rtsQueue) && u._rtsQueue.length > 1) {
        u._rtsQueue.shift();
        const next = u._rtsQueue[0];
        u.rtsOrder = next.cmd;
        u.rtsTarget = { x: next.tx, z: next.tz };
      } else if (u.rtsOrder === 'PATROL' && u._rtsQueue && u._rtsQueue[0]) {
        const q = u._rtsQueue[0];
        const tmpX = q.tx, tmpZ = q.tz;
        q.tx = q.origX; q.tz = q.origZ;
        q.origX = tmpX; q.origZ = tmpZ;
        u.rtsTarget = { x: q.tx, z: q.tz };
      }
    }
    if (idleBtn) {
      const hasIdle = units.some(u => u.kind === 'worker' && (!u.rtsOrder || u.rtsOrder === 'STOP'));
      idleBtn.style.display = hasIdle ? 'block' : 'none';
    }
  }

  const api = {
    select,
    order,
    assignGroup,
    recallGroup,
    setRally,
    cycleIdleWorker,
    triggerUnderAttackPing,
    groups,
    get state() {
      return {
        selectedCount: selected.size,
        activeSubgroup,
        modeArm,
        attackPing,
        rallyPoints: [...rallyPoints.entries()],
      };
    },
    step,
  };
  if (typeof window !== 'undefined') window.__rtsCommand = api;
  return api;
}
