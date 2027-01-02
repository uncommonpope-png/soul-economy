// Pink Cloud V2 — Clean Minimal GTA-Style HUD, Radar Minimap, Toast & Opt-In Touch Controls
// Act IX (Phases 81, 82, 96) — clean zero-legacy module.

export function createHUD() {
  const style = document.createElement('style');
  style.textContent = `
    #v2-mini{position:fixed;left:18px;bottom:42px;width:136px;height:136px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(9,6,20,.76);box-shadow:0 4px 20px rgba(0,0,0,.5);pointer-events:none;z-index:4}
    #v2-stars{font:900 17px system-ui;letter-spacing:3px;color:#ffd23f;margin-top:4px;min-height:20px;text-shadow:0 0 10px rgba(255,180,40,.6)}
    #v2-mode{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:99px;background:rgba(255,46,154,.24);border:1px solid rgba(255,46,154,.55);font:700 10px system-ui;letter-spacing:.9px}
    #v2-res{font:700 11px system-ui;color:#a5efff;opacity:.92;margin-top:4px}
    #v2-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:rgba(10,7,20,.78);border:1px solid rgba(255,255,255,.18);font:700 12px system-ui;letter-spacing:.4px;opacity:0;transition:opacity .18s;pointer-events:none;z-index:8;text-shadow:0 1px 4px #000}
    #v2-touch{position:fixed;inset:auto 14px 86px auto;display:none;gap:8px;z-index:9}
    #v2-touch button{width:54px;height:54px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(18,12,32,.68);color:#fff;font:800 11px system-ui}
    @media (pointer:coarse){#v2-touch{display:flex}}
    @media (max-width:820px){#v2-mini{width:104px;height:104px;left:8px;bottom:36px}}
  `;
  document.head.appendChild(style);

  const mini = document.createElement('canvas');
  mini.id = 'v2-mini'; mini.width = 136; mini.height = 136;
  document.body.appendChild(mini);
  const ctx = mini.getContext('2d');

  const tr = document.getElementById('hud-tr');
  const resEl = document.createElement('div'); resEl.id = 'v2-res'; resEl.textContent = 'MAT 120 · LV 1';
  const starsEl = document.createElement('div'); starsEl.id = 'v2-stars';
  const modeEl = document.createElement('div'); modeEl.id = 'v2-mode'; modeEl.textContent = '3P';
  if (tr) { tr.appendChild(resEl); tr.appendChild(starsEl); tr.appendChild(modeEl); }

  const toastEl = document.createElement('div'); toastEl.id = 'v2-toast';
  document.body.appendChild(toastEl);
  let toastTimer = null;
  function toast(msg, ms = 2200) {
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; }, ms);
  }

  // Opt-in touch buttons (hidden on desktop via CSS @media pointer:coarse)
  const touch = document.createElement('div'); touch.id = 'v2-touch';
  touch.innerHTML = `<button data-k="fire">FIRE</button><button data-k="reload">RLD</button><button data-k="phone">PHN</button>`;
  document.body.appendChild(touch);

  return {
    toast,
    touch,
    updateStatus({ cash, hp, maxHp, mat, level, wanted, mode, turfPct }) {
      const cashEl = document.getElementById('cash');
      const hpEl = document.getElementById('hpfill');
      if (cashEl) cashEl.textContent = `$${cash.toLocaleString()}`;
      if (hpEl) hpEl.style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
      resEl.textContent = `MAT ${mat} · TURF ${turfPct}% · LV ${level}`;
      starsEl.textContent = wanted > 0 ? '★'.repeat(wanted) : '';
      modeEl.textContent = mode;
    },
    drawMinimap({ playerPos, playerYaw, enemies, civs, cars, workers, ringPos, gps }) {
      const w = 136, h = 136, cx = w / 2, cy = h / 2, s = 1.15;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(10,7,20,0.9)'; ctx.fillRect(0, 0, w, h);

      const toM = (x, z) => [cx + (x - playerPos.x) * s, cy + (z - playerPos.z) * s];

      // Roads
      ctx.fillStyle = 'rgba(90,94,120,0.45)';
      const [rx0] = toM(-3.5, 0); ctx.fillRect(rx0, 0, 7 * s, h);
      const [, rz0] = toM(0, 5.5); ctx.fillRect(0, rz0, w, 7.5 * s);

      // War Row duel ring
      if (ringPos) {
        const [wx, wy] = toM(ringPos.x, ringPos.z);
        ctx.strokeStyle = '#ff2e9a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(wx, wy, 5.4 * s, 0, Math.PI * 2); ctx.stroke();
      }
      // Active GPS courier waypoint line & pulsing yellow dot
      if (gps) {
        const [gx, gy] = toM(gps.x, gps.z);
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(gx, gy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath(); ctx.arc(gx, gy, 3.8, 0, Math.PI * 2); ctx.fill();
      }
      // Cars
      ctx.fillStyle = '#9aa8ff';
      for (const c of cars) { const [x, y] = toM(c.mesh.position.x, c.mesh.position.z); ctx.fillRect(x - 2, y - 2, 4, 4); }
      // Workers
      ctx.fillStyle = '#2bff88';
      for (const wk of workers) { const [x, y] = toM(wk.mesh.position.x, wk.mesh.position.z); ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
      // Enemies
      ctx.fillStyle = '#ff4466';
      for (const e of enemies) {
        if (e.dead) continue;
        const [x, y] = toM(e.holder.position.x, e.holder.position.z);
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      }
      // Civilians
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (const c of civs) { const [x, y] = toM(c.holder.position.x, c.holder.position.z); ctx.fillRect(x - 1, y - 1, 2, 2); }
      // Player arrow
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(playerYaw);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    },
  };
}
