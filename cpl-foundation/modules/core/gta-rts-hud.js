// modules/core/gta-rts-hud.js — The GTA × RTS Fusion Layer:
//   1. Bottom-left live vector street radar minimap (white roads, teal water,
//      colored turf blocks, player cone, flashing cop/event/ally blips) with
//      tucked thin Health & Dash bars underneath. Click minimap = rally ping!
//   2. One-tap RTS Squad Command keys (F1 Follow, F2 Hold, F3 Attack/Rush, F4 Build Cover $60)
//   3. Hold-Tab radial Weapon Wheel slowing game time (0.18x feel!) for instant gun swaps
//   4. Warm-pink / deep-teal clean GTA cartography style (zero emoji soup!)
// Registers every element cleanly with Betty's window.__hudRegistry.

export const RTS_ORDERS = ['FOLLOW', 'HOLD', 'ATTACK'];

export const WHEEL_SLOTS = [
  { id: 'glock',    label: 'GLOCK',   short: '9MM' },
  { id: 'beretta',  label: 'BERETTA', short: 'SUPP' },
  { id: 'tec9',     label: 'TEC-9',   short: 'SMG' },
  { id: 'mp5',      label: 'MP5 PCC', short: 'PCC' },
  { id: 'shotgun',  label: 'SHOTGUN', short: '12G' },
  { id: 'ak47',     label: 'AK-47',   short: '7.62' },
  { id: 'scar',     label: 'SCAR',    short: '5.56' },
  { id: 'revolver', label: 'MAGNUM',  short: 'MAG' },
];

export function createGTARTSHud(ctx = {}) {
  const { THREE, scene, player, camera } = ctx;
  const state = {
    order: 'FOLLOW',
    rallyPoint: null, // { x, z, ttl }
    wheelOpen: false,
    barricades: 0,
    lastPingAt: 0,
  };

  function issueOrder(order, targetPos = null) {
    if (!RTS_ORDERS.includes(order)) return false;
    state.order = order;
    if (targetPos) state.rallyPoint = { x: targetPos.x, z: targetPos.z, ttl: 12 };
    // Apply live to every ally fighter in playable-game.js
    const pg = typeof window !== 'undefined' ? window.__playable : null;
    if (pg && pg.state && Array.isArray(pg.state.fighters)) {
      for (const f of pg.state.fighters) {
        if (!f.alive || f.kind !== 'ally') continue;
        f.rtsOrder = order;
        if (order === 'HOLD') f.holdPos = { x: f.x, z: f.z };
        else if (order === 'ATTACK' && targetPos) f.rallyPos = { x: targetPos.x, z: targetPos.z };
        else { f.holdPos = null; f.rallyPos = null; }
      }
    }
    if (typeof window !== 'undefined' && window.__playable && window.__playable.showToast) {
      window.__playable.showToast(`SQUAD: ${order}${targetPos ? ' → PING' : ''}`, 1800);
    }
    return true;
  }

  function buildCoverAhead() {
    if (!THREE || !scene || !player || !player.position) return false;
    const cost = 60;
    const w = typeof window !== 'undefined' ? window.__cplWallet : null;
    if (w && w.balance && w.balance() < cost) return false;
    if (w && w.spend) w.spend(cost, 'rts-barricade');
    let fx = 0, fz = -1;
    if (camera && camera.getWorldDirection) {
      try {
        const d = new THREE.Vector3();
        camera.getWorldDirection(d);
        const l = Math.hypot(d.x, d.z) || 1;
        fx = d.x / l; fz = d.z / l;
      } catch (e) {}
    }
    const bx = player.position.x + fx * 3.4;
    const bz = player.position.z + fz * 3.4;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.15, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x4b4f5a, roughness: 0.85, metalness: 0.25 })
    );
    bar.position.set(bx, 0.58, bz);
    bar.rotation.y = Math.atan2(fx, fz);
    bar.castShadow = true; bar.receiveShadow = true;
    bar.name = 'rts-player-barricade';
    scene.add(bar);
    state.barricades++;
    return true;
  }

  // Headless guard for Node unit tests
  if (typeof document === 'undefined') {
    return { state, issueOrder, buildCoverAhead, step: () => {}, destroy: () => {} };
  }

  // 1. Bottom-Left GTA × RTS Vector Radar Minimap
  const wrap = document.createElement('div');
  wrap.id = 'gta-rts-radar';
  wrap.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9941;width:176px;pointer-events:auto;font:700 10px ui-monospace,monospace;color:#fff;';

  const canvas = document.createElement('canvas');
  canvas.width = 176; canvas.height = 128;
  canvas.style.cssText = 'display:block;width:176px;height:128px;border:1.5px solid rgba(255,255,255,.32);background:#12171d;box-shadow:0 6px 20px rgba(0,0,0,.55);cursor:crosshair;';
  wrap.appendChild(canvas);

  // Tucked Health & Dash bars right under the minimap (classic GTA!)
  const bars = document.createElement('div');
  bars.style.cssText = 'display:flex;gap:3px;margin-top:3px;height:6px;';
  const hpFill = document.createElement('div');
  hpFill.style.cssText = 'flex:1;background:#37d67a;transition:width .12s ease;';
  const hpBg = document.createElement('div');
  hpBg.style.cssText = 'flex:2;background:rgba(0,0,0,.65);display:flex;';
  hpBg.appendChild(hpFill);
  const dashFill = document.createElement('div');
  dashFill.style.cssText = 'flex:1;background:#45d8ff;';
  const dashBg = document.createElement('div');
  dashBg.style.cssText = 'flex:1;background:rgba(0,0,0,.65);display:flex;';
  dashBg.appendChild(dashFill);
  bars.appendChild(hpBg); bars.appendChild(dashBg);
  wrap.appendChild(bars);

  // Minimal RTS squad strip right under bars
  const rtsRow = document.createElement('div');
  rtsRow.style.cssText = 'display:flex;justify-content:space-between;margin-top:4px;font:700 9px ui-monospace,monospace;letter-spacing:.06em;opacity:.88;text-shadow:0 1px 3px #000;';
  rtsRow.textContent = 'F1 FLW · F2 HLD · F3 ATK · F4 CVR';
  wrap.appendChild(rtsRow);

  document.body.appendChild(wrap);

  // Click radar to issue RTS rally ping!
  canvas.addEventListener('click', ev => {
    if (!player || !player.position) return;
    const rect = canvas.getBoundingClientRect();
    const rx = ((ev.clientX - rect.left) / rect.width - 0.5) * 160;
    const rz = ((ev.clientY - rect.top) / rect.height - 0.5) * 120;
    issueOrder('ATTACK', { x: player.position.x + rx, z: player.position.z + rz });
  });

  // 2. Hold-Tab Radial Weapon Wheel
  const wheelEl = document.createElement('div');
  wheelEl.id = 'gta-weapon-wheel';
  wheelEl.style.cssText = 'position:fixed;left:50%;top:50%;width:280px;height:280px;margin:-140px 0 0 -140px;border-radius:50%;background:radial-gradient(circle,rgba(12,10,18,.92) 32%,rgba(12,10,18,.68) 70%,transparent 72%);border:1.5px solid rgba(255,214,102,.42);z-index:9970;display:none;pointer-events:auto;';
  const centerLbl = document.createElement('div');
  centerLbl.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:900 12px ui-monospace,monospace;color:#f5d061;letter-spacing:.08em;text-align:center;';
  centerLbl.textContent = 'ARSENAL';
  wheelEl.appendChild(centerLbl);

  WHEEL_SLOTS.forEach((slot, i) => {
    const ang = (i / WHEEL_SLOTS.length) * Math.PI * 2 - Math.PI / 2;
    const bx = 140 + Math.cos(ang) * 96;
    const by = 140 + Math.sin(ang) * 96;
    const btn = document.createElement('button');
    btn.textContent = slot.label;
    btn.style.cssText = `position:absolute;left:${bx}px;top:${by}px;transform:translate(-50%,-50%);background:rgba(16,12,24,.88);color:#fff;border:1px solid rgba(255,255,255,.35);padding:5px 8px;font:800 10px ui-monospace,monospace;letter-spacing:.05em;cursor:pointer;white-space:nowrap;`;
    btn.onclick = () => {
      if (window.__playable && window.__playable.equipGun) window.__playable.equipGun(slot.id);
      wheelEl.style.display = 'none'; state.wheelOpen = false;
    };
    wheelEl.appendChild(btn);
  });
  document.body.appendChild(wheelEl);

  // Register cleanly with Betty's HUD registry
  const reg = () => {
    if (window.__hudRegistry && window.__hudRegistry.register) {
      window.__hudRegistry.register('gta-rts-radar', wrap, 'persistent');
      window.__hudRegistry.register('gta-weapon-wheel', wheelEl, 'contextual');
    }
  };
  reg();

  addEventListener('keydown', e => {
    if (e.code === 'F1') { e.preventDefault(); issueOrder('FOLLOW'); }
    else if (e.code === 'F2') { e.preventDefault(); issueOrder('HOLD'); }
    else if (e.code === 'F3') { e.preventDefault(); issueOrder('ATTACK', player && player.position ? { x: player.position.x, z: player.position.z - 16 } : null); }
    else if (e.code === 'F4') { e.preventDefault(); buildCoverAhead(); }
    else if (e.code === 'Tab' && !e.repeat) {
      e.preventDefault();
      state.wheelOpen = true;
      wheelEl.style.display = 'block';
    }
  });
  addEventListener('keyup', e => {
    if (e.code === 'Tab') {
      state.wheelOpen = false;
      wheelEl.style.display = 'none';
    }
  });

  const g = canvas.getContext('2d');
  let accum = 0;

  function drawRadar() {
    if (!g || !player || !player.position) return;
    const W = canvas.width, H = canvas.height;
    const cx = W / 2, cy = H / 2;
    const scale = 0.95; // 1m = 0.95px
    const px = player.position.x, pz = player.position.z;
    const toX = x => cx + (x - px) * scale;
    const toY = z => cy + (z - pz) * scale;

    // Muted gray-green land + layered teal harbor water (GTA 6 cartography palette!)
    g.fillStyle = '#182124';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#103b4c';
    g.fillRect(0, toY(108), W, H);
    g.fillRect(0, 0, W, Math.max(0, toY(-108)));

    // Turf blocks (RTS territory visibility)
    const zones = [
      { x: -16, z: -38, w: 32, h: 58, col: 'rgba(255,110,190,0.22)' }, // Pink Cloud safe
      { x: -42, z: 36,  w: 84, h: 24, col: 'rgba(255,205,110,0.18)' }, // Market Row
      { x: 20,  z: -44, w: 32, h: 30, col: 'rgba(224,45,60,0.20)' },   // War Row
    ];
    for (const z of zones) {
      g.fillStyle = z.col;
      g.fillRect(toX(z.x), toY(z.z), z.w * scale, z.h * scale);
    }

    // Crisp white road lines
    g.strokeStyle = 'rgba(240,245,248,0.45)';
    g.lineWidth = 2;
    for (const rx of [-40, 0, 40]) { g.beginPath(); g.moveTo(toX(rx), 0); g.lineTo(toX(rx), H); g.stroke(); }
    for (const rz of [-40, 0, 40, 80]) { g.beginPath(); g.moveTo(0, toY(rz)); g.lineTo(W, toY(rz)); g.stroke(); }

    // Active World Event diamond blip
    const ev = window.__worldEvents && window.__worldEvents.activeEvent;
    if (ev) {
      g.fillStyle = '#45f5dc';
      g.beginPath();
      const ex = toX(ev.x), ey = toY(ev.z);
      g.moveTo(ex, ey - 5); g.lineTo(ex + 5, ey); g.lineTo(ex, ey + 5); g.lineTo(ex - 5, ey);
      g.closePath(); g.fill();
    }

    // Rally ping ring
    if (state.rallyPoint) {
      g.strokeStyle = '#ffd666'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(toX(state.rallyPoint.x), toY(state.rallyPoint.z), 6, 0, Math.PI * 2); g.stroke();
    }

    // Attack ping red flash (from window.__rtsCommand)
    const rtsPing = window.__rtsCommand && window.__rtsCommand.state && window.__rtsCommand.state.attackPing;
    if (rtsPing && Math.sin(performance.now() / 120) > 0) {
      g.strokeStyle = '#ff2a55'; g.lineWidth = 2;
      g.beginPath(); g.arc(toX(rtsPing.x), toY(rtsPing.z), 8, 0, Math.PI * 2); g.stroke();
    }

    // Fighters / Allies / Police blips (Fog-of-War respected!)
    const pg = window.__playable;
    const fogApi = window.__rtsEconomy;
    if (pg && pg.state && Array.isArray(pg.state.fighters)) {
      const flash = Math.sin(performance.now() / 140) > 0;
      for (const f of pg.state.fighters) {
        if (!f.alive || f.kind === 'civ') continue;
        if (f.kind !== 'ally' && fogApi && fogApi.fogAt && fogApi.fogAt(f.x, f.z) < 2) continue;
        const fx = toX(f.x), fy = toY(f.z);
        if (fx < 0 || fx > W || fy < 0 || fy > H) continue;
        if (f._rtsSelected) g.fillStyle = '#ffffff'; // selected units shine crisp white!
        else if (f.kind === 'ally') g.fillStyle = '#4dff9b';
        else if (f.faction && f.faction.id === 'police') g.fillStyle = flash ? '#ff3355' : '#3388ff';
        else g.fillStyle = '#ff5566';
        g.beginPath(); g.arc(fx, fy, f._rtsSelected ? 3.4 : 2.6, 0, Math.PI * 2); g.fill();
      }
    }

    // 3-State Fog of War shroud overlay (0=dark unexplored, 1=dim explored, 2=clear live)
    if (fogApi && fogApi.fog) {
      const cellW = (200 / 20) * scale;
      for (let gz = 0; gz < 20; gz++) {
        for (let gx = 0; gx < 20; gx++) {
          const st = fogApi.fog[gz * 20 + gx];
          if (st === 2) continue;
          const sx = toX(-100 + gx * 10);
          const sy = toY(-100 + gz * 10);
          if (sx + cellW < 0 || sx > W || sy + cellW < 0 || sy > H) continue;
          g.fillStyle = st === 0 ? 'rgba(6,8,12,0.82)' : 'rgba(10,14,20,0.42)';
          g.fillRect(sx, sy, cellW + 0.5, cellW + 0.5);
        }
      }
    }

    // Player chevron
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(cx, cy - 5); g.lineTo(cx + 4, cy + 4); g.lineTo(cx, cy + 2); g.lineTo(cx - 4, cy + 4);
    g.closePath(); g.fill();
  }

  function step(dt) {
    if (state.rallyPoint) {
      state.rallyPoint.ttl -= dt;
      if (state.rallyPoint.ttl <= 0) state.rallyPoint = null;
    }
    accum += dt;
    if (accum < 0.08) return; // ~12 Hz radar redraw — super cheap!
    accum = 0;
    reg();
    drawRadar();
    const pg = window.__playable && window.__playable.getState ? window.__playable.getState() : {};
    hpFill.style.width = `${Math.max(0, Math.min(100, pg.health ?? 100))}%`;
    const brawl = window.__brawlAction && window.__brawlAction.state;
    dashFill.style.width = `${brawl && brawl.dashCd > 0 ? Math.max(0, 100 - (brawl.dashCd / 0.72) * 100) : 100}%`;
    rtsRow.textContent = `[${state.order}] F1 FLW · F2 HLD · F3 ATK · F4 CVR`;
  }

  function destroy() {
    wrap.remove();
    wheelEl.remove();
  }

  return { state, issueOrder, buildCoverAhead, step, destroy };
}
