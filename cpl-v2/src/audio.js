// Pink Cloud V2 — Lightweight Procedural WebAudio SFX
let ac = null;
function ctx() {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

export function playShot(cat = 'pistol') {
  try {
    const a = ctx();
    const t = a.currentTime;
    const dur = cat === 'shotgun' || cat === 'sniper' || cat === 'heavy' ? 0.16 : 0.085;
    const n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, n, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.22));
    const src = a.createBufferSource();
    src.buffer = buf;
    const fl = a.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = cat === 'shotgun' ? 380 : cat === 'sniper' ? 320 : cat === 'smg' ? 1450 : 1100;
    const gn = a.createGain();
    gn.gain.setValueAtTime(cat === 'shotgun' || cat === 'sniper' ? 0.34 : 0.22, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(fl); fl.connect(gn); gn.connect(a.destination);
    src.start(t);
  } catch {}
}

export function playReload() {
  try {
    const a = ctx();
    const t = a.currentTime;
    const o = a.createOscillator(), gn = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.08);
    gn.gain.setValueAtTime(0.11, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(gn); gn.connect(a.destination);
    o.start(t); o.stop(t + 0.12);
  } catch {}
}

export function playHit(kill = false) {
  try {
    const a = ctx();
    const t = a.currentTime;
    const o = a.createOscillator(), gn = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(kill ? 980 : 1650, t);
    o.frequency.exponentialRampToValueAtTime(kill ? 520 : 1100, t + 0.06);
    gn.gain.setValueAtTime(0.09, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    o.connect(gn); gn.connect(a.destination);
    o.start(t); o.stop(t + 0.07);
  } catch {}
}
