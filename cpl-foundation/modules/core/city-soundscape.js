// modules/core/city-soundscape.js — Procedural Web Audio city soundscape.
// Zero external downloads! Adds real acoustic depth to the Hero Block & city:
//   - Gentle wind & leaf rustle (filtered noise, swells inside Pink Cloud canopies)
//   - Warm Market Row ambient bed when walking near Market Row
//   - Distant city traffic wash near outer avenues
//   - Surface-aware footsteps (asphalt, concrete, puddle splash, wood, metal)
//   - Building-bounce gun echo impulse helper
// Respects user mute / gesture unlock and runs cleanly on __cplRegisterTick.

export function surfaceAt(x, z) {
  // Pink Cloud central promenade (stone/concrete + rain puddles)
  if (Math.abs(x) < 15 && z > -36 && z < 22) {
    const puddle = Math.sin(x * 0.7) * Math.cos(z * 0.5) > 0.72;
    return puddle ? 'puddle' : 'concrete';
  }
  // Market Row boardwalk / storefront strip
  if (z > 36 && z < 56 && Math.abs(x) < 42) return 'wood';
  // Street grates along corners
  if ((Math.abs(x + 8) < 2 && Math.abs(z - 45) < 2) || (Math.abs(x - 16) < 2 && Math.abs(z - 46) < 2)) return 'metal';
  return 'asphalt';
}

export const FOOTSTEP_PROFILES = {
  asphalt:  { freq: 185, q: 1.8, dur: 0.055, gain: 0.16, tone: 85 },
  concrete: { freq: 240, q: 2.2, dur: 0.050, gain: 0.15, tone: 105 },
  puddle:   { freq: 1350, q: 0.9, dur: 0.095, gain: 0.22, tone: 220 },
  wood:     { freq: 145, q: 2.8, dur: 0.065, gain: 0.19, tone: 72 },
  metal:    { freq: 520, q: 4.5, dur: 0.080, gain: 0.17, tone: 190 },
};

export function createCitySoundscape(ctx = {}) {
  const getAudioCtx = ctx.getAudioCtx || (() => (typeof window !== 'undefined' ? window.__cplAudioCtx : null));
  const getMasterGain = ctx.getMasterGain || (() => null);

  let started = false;
  let noiseBuf = null;
  let windGain = null;
  let marketGain = null;
  let trafficGain = null;
  let stepAccum = 0;

  function ensureNoise(ac) {
    if (noiseBuf) return noiseBuf;
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    // Soft pink-ish noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
    }
    noiseBuf = buf;
    return buf;
  }

  function startBeds() {
    if (started) return true;
    const ac = getAudioCtx();
    if (!ac || ac.state === 'suspended') return false;
    const dest = getMasterGain() || ac.destination;
    const nb = ensureNoise(ac);

    // 1. Breeze / leaf rustle (bandpass ~420 Hz)
    const windSrc = ac.createBufferSource();
    windSrc.buffer = nb; windSrc.loop = true;
    const windFilter = ac.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 420; windFilter.Q.value = 0.9;
    windGain = ac.createGain(); windGain.gain.value = 0.0;
    windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(dest);
    windSrc.start();

    // 2. Warm Market Row chatter bed (low-mid murmur ~680 Hz)
    const mktSrc = ac.createBufferSource();
    mktSrc.buffer = nb; mktSrc.loop = true;
    const mktFilter = ac.createBiquadFilter();
    mktFilter.type = 'bandpass'; mktFilter.frequency.value = 680; mktFilter.Q.value = 1.4;
    marketGain = ac.createGain(); marketGain.gain.value = 0.0;
    mktSrc.connect(mktFilter); mktFilter.connect(marketGain); marketGain.connect(dest);
    mktSrc.start();

    // 3. Distant avenue traffic rumble (lowpass ~140 Hz)
    const trfSrc = ac.createBufferSource();
    trfSrc.buffer = nb; trfSrc.loop = true;
    const trfFilter = ac.createBiquadFilter();
    trfFilter.type = 'lowpass'; trfFilter.frequency.value = 140;
    trafficGain = ac.createGain(); trafficGain.gain.value = 0.0;
    trfSrc.connect(trfFilter); trfFilter.connect(trafficGain); trafficGain.connect(dest);
    trfSrc.start();

    started = true;
    return true;
  }

  function playFootstep(surface = 'asphalt', weight = 1) {
    const ac = getAudioCtx();
    if (!ac || ac.state === 'suspended') return false;
    const dest = getMasterGain() || ac.destination;
    const prof = FOOTSTEP_PROFILES[surface] || FOOTSTEP_PROFILES.asphalt;
    const t = ac.currentTime;
    const nb = ensureNoise(ac);

    const src = ac.createBufferSource();
    src.buffer = nb;
    src.playbackRate.value = 0.92 + Math.random() * 0.18;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = prof.freq * (0.94 + Math.random() * 0.12);
    bp.Q.value = prof.q;
    const g = ac.createGain();
    const vol = prof.gain * Math.max(0.6, Math.min(1.5, weight));
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + prof.dur);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t, Math.random() * 1.2);
    src.stop(t + prof.dur + 0.02);
    return true;
  }

  function playGunEcho(dist = 0) {
    const ac = getAudioCtx();
    if (!ac || ac.state === 'suspended') return false;
    const dest = getMasterGain() || ac.destination;
    const nb = ensureNoise(ac);
    const t = ac.currentTime + 0.09 + Math.min(0.28, dist * 0.003);
    const src = ac.createBufferSource();
    src.buffer = nb;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.max(420, 1400 - dist * 12);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09 / (1 + dist * 0.04), t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    src.connect(lp); lp.connect(g); g.connect(dest);
    src.start(t, Math.random());
    src.stop(t + 0.6);
    return true;
  }

  function step(dt, playerPos, speed = 0, weight = 1) {
    if (!started) startBeds();
    if (!playerPos) return;
    const x = playerPos.x || 0, z = playerPos.z || 0;
    const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;

    if (started && windGain && marketGain && trafficGain) {
      const inPink = Math.abs(x) < 18 && z > -38 && z < 24;
      const windTarget = (inPink ? 0.085 : 0.042) * (0.8 + Math.sin(now * 0.45) * 0.2);
      const mktDist = Math.abs(z - 46);
      const mktTarget = mktDist < 32 ? (1 - mktDist / 32) * 0.075 : 0.0;
      const outerDist = Math.max(Math.abs(x), Math.abs(z));
      const trfTarget = Math.min(0.06, Math.max(0.015, (outerDist - 25) * 0.0008));
      const ac = getAudioCtx();
      if (ac) {
        const t = ac.currentTime;
        windGain.gain.setTargetAtTime(windTarget, t, 0.25);
        marketGain.gain.setTargetAtTime(mktTarget, t, 0.35);
        trafficGain.gain.setTargetAtTime(trfTarget, t, 0.35);
      }
    }

    if (speed > 0.7 && (playerPos.y || 0.9) < 1.1) {
      const cadence = speed > 8 ? 0.28 : 0.46;
      stepAccum += dt;
      if (stepAccum >= cadence) {
        stepAccum -= cadence;
        playFootstep(surfaceAt(x, z), weight);
      }
    } else {
      stepAccum = 0.22;
    }
  }

  return {
    get started() { return started; },
    startBeds,
    playFootstep,
    playGunEcho,
    surfaceAt,
    step,
  };
}
