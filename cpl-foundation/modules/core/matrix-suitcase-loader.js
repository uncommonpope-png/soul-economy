// modules/core/matrix-suitcase-loader.js — Signature Betty Plush / 222 Loading Screen:
//   - Raining Matrix glyphs in Pink / Green / Gold (222, PLT, soul names)
//   - Glyphs hitting bottom burst & transform into bouncing money bags + plushies
//   - Real gravity/bounce/pile physics inside an open suitcase with gold clasps & 222 lining
//   - Lid strains as real load progress advances -> slams shut -> clasps snap -> 222 burst
//   - Tied to REAL load progress (walkers + readyState + __playable), auto-skips fast loads
//   - Exposes window.__suitcaseLoader.replay() so Pope can watch it anytime!

export const MATRIX_TOKENS = [
  '222', 'PLT', 'SOUL', 'MENDIE', 'HONEY', 'TAG', 'DRIPPY',
  'JESTER', 'LISTEN', 'BUNNY', 'SPIKE', '$', '♥', '◆', '★', '2', '0',
];

export const GLYPH_COLORS = ['#ff69b4', '#4dff9b', '#ffd666'];

export function createSuitcaseParticles(count = 14) {
  const streams = [];
  for (let i = 0; i < count; i++) {
    streams.push({
      x: (i + 0.5) / count,
      y: -Math.random(),
      speed: 0.28 + Math.random() * 0.38,
      token: MATRIX_TOKENS[i % MATRIX_TOKENS.length],
      color: GLYPH_COLORS[i % GLYPH_COLORS.length],
      burstAt: 0.68 + Math.random() * 0.14,
    });
  }
  return streams;
}

export function stepSuitcaseItems(items, dt, floorY) {
  const gravity = 980;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.settled) continue;
    it.vy += gravity * dt;
    it.x += it.vx * dt;
    it.y += it.vy * dt;
    it.rot += it.vr * dt;
    if (it.y >= floorY) {
      it.y = floorY;
      it.bounces = (it.bounces || 0) + 1;
      if (Math.abs(it.vy) > 95 && it.bounces < 4) {
        it.vy = -it.vy * 0.42;
        it.vx *= 0.62;
        it.vr *= 0.5;
      } else {
        it.vy = 0; it.vx = 0; it.vr = 0;
        it.settled = true;
      }
    }
  }
  return items;
}

export function installMatrixSuitcaseLoader(opts = {}) {
  if (typeof document === 'undefined') {
    return { active: false, progress: 1, replay: () => {}, destroy: () => {} };
  }
  // Skip automatically on fast already-loaded sessions unless replay() is called
  const fastLoaded = document.readyState === 'complete' && (window.__walkers || []).length >= 6 && !opts.force;
  let overlay = null;
  let canvas = null;
  let g = null;
  let rafId = null;
  let active = false;
  let progress = 0;
  let phase = 'fill'; // fill -> strain -> slam -> done
  let phaseT = 0;
  let streams = [];
  let items = [];
  let sparks = [];

  function measureRealProgress() {
    let p = 0.15;
    if (document.readyState === 'interactive') p += 0.2;
    else if (document.readyState === 'complete') p += 0.3;
    const walkers = (window.__walkers || []).length;
    p += Math.min(0.4, (walkers / 8) * 0.4);
    if (window.__playable) p += 0.15;
    if (window.__aaaGfx) p += 0.05;
    return Math.min(1, p);
  }

  function spawnBurst(x, y, col) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 90 + Math.random() * 190;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.45 + Math.random() * 0.25, color: col });
    }
    const W = canvas.width, H = canvas.height;
    const cx = W * 0.5;
    const kind = Math.random() < 0.48 ? 'bag' : 'plush';
    const targetX = cx + (Math.random() - 0.5) * Math.min(260, W * 0.34);
    items.push({
      kind,
      x: Math.max(cx - 140, Math.min(cx + 140, x * 0.35 + targetX * 0.65)),
      y: Math.min(y, H * 0.62),
      vx: (Math.random() - 0.5) * 90,
      vy: -(160 + Math.random() * 140),
      rot: (Math.random() - 0.5) * 0.8,
      vr: (Math.random() - 0.5) * 5,
      color: kind === 'bag' ? '#ffd666' : (Math.random() < 0.5 ? '#ff7ac4' : '#7ef2c8'),
      label: kind === 'bag' ? '$' : '222',
      bounces: 0,
      settled: false,
    });
    if (items.length > 42) items.shift();
  }

  function buildDOM() {
    if (overlay) overlay.remove();
    overlay = document.createElement('div');
    overlay.id = 'matrix-suitcase-loader';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at center,#1d0d29 0%,#07040c 100%);transition:opacity .55s ease;pointer-events:auto;';
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:100%;height:100%;display:block;';
    overlay.appendChild(canvas);

    const skip = document.createElement('button');
    skip.textContent = 'SKIP →';
    skip.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:100000;background:rgba(24,12,34,.82);color:#ffd666;border:1px solid rgba(255,214,102,.55);border-radius:999px;padding:8px 16px;font:600 13px system-ui,sans-serif;letter-spacing:.08em;cursor:pointer;';
    skip.onclick = close;
    overlay.appendChild(skip);
    document.body.appendChild(overlay);

    const resize = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    };
    resize();
    g = canvas.getContext('2d');
  }

  function drawSuitcase(cx, cy, sw, sh, lidAngle, strain) {
    // Ground glow
    const glow = g.createRadialGradient(cx, cy + sh * 0.55, 10, cx, cy + sh * 0.55, sw * 0.9);
    glow.addColorStop(0, 'rgba(255,105,180,0.32)');
    glow.addColorStop(0.5, 'rgba(255,214,102,0.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(cx - sw, cy - sh, sw * 2, sh * 2.2);

    // Back velvet Betty Plush / 222 lining interior
    g.save();
    g.translate(cx, cy);
    g.fillStyle = '#2d1238';
    g.strokeStyle = '#ffd666';
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(-sw / 2, -sh / 2, sw, sh, 16);
    g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,105,180,0.18)';
    g.font = 'bold 28px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('BETTY PLUSH · 222', 0, 8);

    // Hinged lid rotating open/straining/slamming
    g.save();
    g.translate(0, -sh / 2);
    g.scale(1, Math.max(0.12, Math.cos(lidAngle) + Math.sin(strain * 18) * 0.04));
    g.fillStyle = '#1b0f26';
    g.strokeStyle = '#ffd666';
    g.lineWidth = 3.5;
    g.beginPath();
    g.roundRect(-sw / 2, -sh * 0.58, sw, sh * 0.58, 14);
    g.fill(); g.stroke();
    // Gold brass clasps
    g.fillStyle = '#ffd666';
    g.fillRect(-sw * 0.30, -10, 26, 16);
    g.fillRect(sw * 0.30 - 26, -10, 26, 16);
    g.restore();

    // Front rim lip + brass corners
    g.strokeStyle = '#ffd666';
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(-sw / 2, 0, sw, sh / 2, [0, 0, 16, 16]);
    g.stroke();
    g.fillStyle = '#ffd666';
    g.fillRect(-sw * 0.32, sh / 2 - 12, 28, 12);
    g.fillRect(sw * 0.32 - 28, sh / 2 - 12, 28, 12);
    g.restore();
  }

  let lastT = 0;
  function frame(now) {
    if (!active) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;

    const W = canvas.width, H = canvas.height;
    const cx = W * 0.5, cy = H * 0.58;
    const sw = Math.min(360, W * 0.72), sh = Math.min(185, H * 0.28);

    const realP = measureRealProgress();
    progress = Math.max(progress, Math.min(1, progress + Math.max(0.14, (realP - progress) * 2.2) * dt));

    if (phase === 'fill' && progress >= 0.88) { phase = 'strain'; phaseT = 0; }
    else if (phase === 'strain') { phaseT += dt; if (phaseT > 0.75) { phase = 'slam'; phaseT = 0; } }
    else if (phase === 'slam') { phaseT += dt; if (phaseT > 0.85) { close(); return; } }

    // Background clear
    g.fillStyle = 'rgba(10, 5, 18, 0.32)';
    g.fillRect(0, 0, W, H);

    // 1. Matrix glyph rain
    g.font = 'bold 16px ui-monospace, monospace';
    g.textAlign = 'center';
    for (const s of streams) {
      s.y += s.speed * dt;
      const sx = s.x * W, sy = s.y * H;
      g.fillStyle = s.color;
      g.fillText(s.token, sx, sy);
      if (s.y >= s.burstAt) {
        if (phase === 'fill') spawnBurst(sx, sy, s.color);
        s.y = -0.05 - Math.random() * 0.25;
        s.token = MATRIX_TOKENS[Math.floor(Math.random() * MATRIX_TOKENS.length)];
      }
    }

    // 2. Suitcase
    const lidAngle = phase === 'slam' ? (1 - Math.min(1, phaseT * 3.2)) * 1.15 : phase === 'strain' ? 0.92 : 1.25;
    drawSuitcase(cx, cy, sw, sh, lidAngle, phase === 'strain' ? phaseT : 0);

    // 3. Bouncing money bags & plushies piling inside suitcase
    stepSuitcaseItems(items, dt, cy + sh * 0.26);
    for (const it of items) {
      g.save();
      g.translate(it.x, it.y);
      g.rotate(it.rot);
      g.fillStyle = it.color;
      g.strokeStyle = '#180c24';
      g.lineWidth = 2;
      if (it.kind === 'bag') {
        g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill(); g.stroke();
      } else {
        g.beginPath(); g.roundRect(-14, -13, 28, 26, 8); g.fill(); g.stroke();
      }
      g.fillStyle = '#180c24';
      g.font = 'bold 11px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(it.label, 0, 4);
      g.restore();
    }

    // 4. Sparks + slam 222 burst
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) { sparks.splice(i, 1); continue; }
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 320 * dt;
      g.fillStyle = sp.color;
      g.globalAlpha = Math.min(1, sp.life * 2);
      g.fillRect(sp.x - 2, sp.y - 2, 4, 4);
      g.globalAlpha = 1;
    }

    // 5. Real load % readout
    g.fillStyle = '#ffd666';
    g.font = '700 18px system-ui, sans-serif';
    g.textAlign = 'center';
    const label = phase === 'slam' ? '222 · SUITCASE LOCKED — OPENING PINK CLOUD'
      : phase === 'strain' ? '222 · LID STRAINING…'
      : `PACKING PINK CLOUD · ${Math.round(progress * 100)}%`;
    g.fillText(label, cx, cy + sh * 0.78);
  }

  function start(force = false) {
    if (active) return;
    buildDOM();
    active = true;
    progress = force ? 0.08 : measureRealProgress();
    phase = 'fill'; phaseT = 0;
    streams = createSuitcaseParticles(16);
    items = []; sparks = [];
    lastT = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function close() {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (overlay) {
      overlay.style.opacity = '0';
      const old = overlay;
      setTimeout(() => old.remove(), 550);
      overlay = null;
    }
  }

  if (!fastLoaded) start(false);

  const api = {
    get active() { return active; },
    get progress() { return progress; },
    replay: () => start(true),
    destroy: close,
  };
  window.__suitcaseLoader = api;
  return api;
}
