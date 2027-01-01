// modules/core/brawl-action.js — Crisp melee brawl combo, shove, dodge-dash
// with i-frames, directional hit arc, kill-streak tracker & Web Audio crunch SFX.
// Keys: V or Q = 3-hit melee combo (JAB -> CROSS -> HEAVY), Shift/C = dodge-dash.
// Zero external dependencies; runs on single rAF tick via aaa-graphics.js.

export const COMBO_STEPS = [
  { name: 'JAB',   dmg: 26, range: 2.8, lunge: 2.2, knock: 4.2, hitstop: 0.032, shake: 0.14, cd: 0.28 },
  { name: 'CROSS', dmg: 34, range: 3.0, lunge: 2.8, knock: 5.8, hitstop: 0.042, shake: 0.20, cd: 0.34 },
  { name: 'HEAVY', dmg: 52, range: 3.3, lunge: 3.6, knock: 9.2, hitstop: 0.062, shake: 0.34, cd: 0.48 },
];

export function createBrawlAction(ctx = {}) {
  const { player, camera } = ctx;
  const state = {
    comboIdx: 0,
    comboResetT: 0,
    attackCd: 0,
    dashCd: 0,
    invulnT: 0,
    dashVx: 0,
    dashVz: 0,
    streak: 0,
    streakT: 0,
    missStreak: 0,
    lastHitFromAngle: null,
    hitArcAlpha: 0,
    hitLabel: '',
    hitLabelT: 0,
    swingT: 0,
    swingDir: 1,
    baseFov: null,
  };

  function playHeadshotSFX() {
    if (typeof window === 'undefined' || !window.__cplAudioCtx) return;
    try {
      const ac = window.__cplAudioCtx;
      if (ac.state === 'suspended') return;
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, t);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.09);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.15);
    } catch (e) {}
  }

  function playCrunchSFX(heavy = false) {
    if (typeof window === 'undefined' || !window.__cplAudioCtx) return;
    try {
      const ac = window.__cplAudioCtx;
      if (ac.state === 'suspended') return;
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(heavy ? 140 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + (heavy ? 0.13 : 0.08));
      g.gain.setValueAtTime(heavy ? 0.42 : 0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.15 : 0.095));
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.17);
    } catch (e) {}
  }

  function playDashSFX() {
    if (typeof window === 'undefined' || !window.__cplAudioCtx) return;
    try {
      const ac = window.__cplAudioCtx;
      if (ac.state === 'suspended') return;
      const t = ac.currentTime;
      const len = Math.floor(ac.sampleRate * 0.14);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource(); src.buffer = buf;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
      const g = ac.createGain(); g.gain.value = 0.18;
      src.connect(bp); bp.connect(g); g.connect(ac.destination);
      src.start(t);
    } catch (e) {}
  }

  function triggerMelee(fighters = [], onHit = null) {
    if (state.attackCd > 0) return { ok: false, reason: 'cooldown' };
    const step = COMBO_STEPS[state.comboIdx % COMBO_STEPS.length];
    state.attackCd = step.cd;
    state.comboResetT = 1.05;
    state.swingT = 0.22;
    state.swingDir = state.comboIdx % 2 === 0 ? 1 : -1;
    state.comboIdx = (state.comboIdx + 1) % COMBO_STEPS.length;

    // Forward lunge along camera look XZ
    let fx = 0, fz = -1;
    if (camera && camera.getWorldDirection) {
      const d = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      try {
        const tmp = camera.getWorldDirection({ x: 0, y: 0, z: -1, copy() {}, normalize() { return this; } });
        if (tmp) { fx = tmp.x; fz = tmp.z; }
      } catch (e) {}
    }
    const flen = Math.hypot(fx, fz) || 1;
    fx /= flen; fz /= flen;
    state.dashVx += fx * step.lunge;
    state.dashVz += fz * step.lunge;

    const px = player && player.position ? player.position.x : 0;
    const pz = player && player.position ? player.position.z : 0;
    let hits = 0, kos = 0;

    for (const f of fighters) {
      if (!f || !f.alive || f.kind === 'civ' || f.kind === 'ally') continue;
      const d = Math.hypot(f.x - px, f.z - pz);
      if (d <= step.range) {
        hits++;
        const kd = d || 1;
        f.vx = (f.vx || 0) + ((f.x - px) / kd) * step.knock;
        f.vz = (f.vz || 0) + ((f.z - pz) / kd) * step.knock;
        f.flinchTimer = 0.28;
        f.staggerTimer = step.name === 'HEAVY' ? 0.55 : 0.28;
        f.leanBack = step.name === 'HEAVY' ? 0.45 : 0.24;
        if (onHit) {
          const wasAlive = f.alive;
          onHit(f, step.dmg, step.name);
          if (wasAlive && !f.alive) kos++;
        }
      }
    }

    if (hits > 0) {
      playCrunchSFX(step.name === 'HEAVY');
      state.hitLabel = kos > 0 ? `${step.name} KO` : step.name;
      state.hitLabelT = 0.65;
      if (typeof window !== 'undefined' && window.__trashTalk) {
        window.__trashTalk.say(null, kos > 0 ? 'melee-ko' : 'melee-hit', { x: px + fx * 1.6, y: 1.8, z: pz + fz * 1.6 });
      }
    }
    return { ok: true, step: step.name, dmg: step.dmg, hits, kos, hitstop: hits > 0 ? step.hitstop : 0, shake: hits > 0 ? step.shake : 0.05 };
  }

  function triggerDash(dirX = 0, dirZ = 0) {
    if (state.dashCd > 0) return false;
    let dx = dirX, dz = dirZ;
    if (Math.hypot(dx, dz) < 0.01) { dx = 0; dz = -1; }
    const len = Math.hypot(dx, dz) || 1;
    state.dashVx = (dx / len) * 14.5;
    state.dashVz = (dz / len) * 14.5;
    state.dashCd = 0.72;
    state.invulnT = 0.28;
    playDashSFX();
    return true;
  }

  function recordDamageTaken(fromX, fromZ) {
    if (!player || !player.position || fromX === undefined || fromZ === undefined) return;
    const dx = fromX - player.position.x;
    const dz = fromZ - player.position.z;
    state.lastHitFromAngle = Math.atan2(dx, dz);
    state.hitArcAlpha = 1.0;
  }

  function recordKill() {
    state.streak = state.streakT > 0 ? state.streak + 1 : 1;
    state.streakT = 5.5;
    state.missStreak = 0;
    if (state.streak >= 2) {
      state.hitLabel = state.streak >= 4 ? `${state.streak}X RAMPAGE` : `${state.streak}X STREAK`;
      state.hitLabelT = 1.1;
    }
    return state.streak;
  }

  function recordShot(hit = false) {
    if (hit) state.missStreak = 0;
    else state.missStreak++;
    return state.missStreak;
  }

  function step(dt) {
    if (dt <= 0) return state;
    if (state.attackCd > 0) state.attackCd = Math.max(0, state.attackCd - dt);
    if (state.dashCd > 0) state.dashCd = Math.max(0, state.dashCd - dt);
    if (state.invulnT > 0) state.invulnT = Math.max(0, state.invulnT - dt);
    if (state.comboResetT > 0) {
      state.comboResetT -= dt;
      if (state.comboResetT <= 0) state.comboIdx = 0;
    }
    if (state.streakT > 0) {
      state.streakT -= dt;
      if (state.streakT <= 0) state.streak = 0;
    }
    if (state.hitArcAlpha > 0) state.hitArcAlpha = Math.max(0, state.hitArcAlpha - dt * 1.9);
    if (state.hitLabelT > 0) state.hitLabelT = Math.max(0, state.hitLabelT - dt);
    if (state.swingT > 0) state.swingT = Math.max(0, state.swingT - dt);

    // Subtle snappy over-the-shoulder ADS FOV pull-in (camera zoom distance untouched!)
    if (camera && typeof camera.fov === 'number' && camera.updateProjectionMatrix) {
      if (state.baseFov === null) state.baseFov = camera.fov;
      const aiming = typeof window !== 'undefined' && !!window.__aiming;
      const targetFov = aiming ? Math.max(48, state.baseFov - 12) : state.baseFov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 11);
        camera.updateProjectionMatrix();
      }
    }

    // Apply dash/lunge velocity onto player position with snappy drag
    const spd = Math.hypot(state.dashVx, state.dashVz);
    if (spd > 0.05 && player && player.position) {
      player.position.x += state.dashVx * dt;
      player.position.z += state.dashVz * dt;
      const drag = Math.pow(0.0004, dt * 1.8);
      state.dashVx *= drag;
      state.dashVz *= drag;
    } else {
      state.dashVx = 0; state.dashVz = 0;
    }
    return state;
  }

  return {
    state,
    get invulnerable() { return state.invulnT > 0; },
    triggerMelee,
    triggerDash,
    recordDamageTaken,
    recordKill,
    recordShot,
    playHeadshotSFX,
    step,
  };
}
