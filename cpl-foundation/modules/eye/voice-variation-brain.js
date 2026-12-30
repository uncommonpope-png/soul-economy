// The Eye — voice-variation-brain.js (original, pure logic, no DOM/audio)
// Why voices sound robotic: one static pitch/rate per character, whole line
// in one flat utterance (the pattern in cloned descent-audio: 3 profiles).
// Fix: a stable per-speaker voice identity + per-clause prosody (question
// rise, shout push, trailing fall), seeded jitter so no two deliveries are
// identical, emotion modifiers, and distance falloff. Output is a *plan*:
// segments the game feeds to speechSynthesis (or the soundboard) one by one,
// pausing pauseAfterMs between them. Authored lines stay Pope's words —
// this only decides how they are delivered, never rewrites them.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// deterministic hash -> [0,1) stream, seeded per speaker+utterance
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Stable identity: same name always = same base voice, on every device.
// Pope can override any field per character in the soundboard; overrides win.
export function voiceProfile(name, overrides = {}) {
  const r = rng(hashStr('voice:' + name));
  const profile = {
    name,
    basePitch: 0.72 + r() * 0.62,        // 0.72..1.34, speechSynthesis range 0..2
    baseRate: 0.88 + r() * 0.30,         // 0.88..1.18
    brightness: 0.85 + r() * 0.40,       // formant scale for blip fallback
    breathiness: r() * 0.3,
    energy: 0.8 + r() * 0.45,            // how hard emotion moves this speaker
    pauseScale: 0.8 + r() * 0.6,         // talkers vs. measured speakers
  };
  return { ...profile, ...overrides };
}

const EMOTIONS = {
  calm:    { pitch: 1.00, rate: 1.00, volume: 1.00, pause: 1.0 },
  angry:   { pitch: 1.12, rate: 1.14, volume: 1.00, pause: 0.55 },
  shout:   { pitch: 1.22, rate: 1.08, volume: 1.00, pause: 0.7 },
  hurt:    { pitch: 1.08, rate: 0.86, volume: 0.8,  pause: 1.5 },
  whisper: { pitch: 1.05, rate: 0.92, volume: 0.45, pause: 1.3 },
  laugh:   { pitch: 1.18, rate: 1.12, volume: 0.95, pause: 0.8 },
  sad:     { pitch: 0.92, rate: 0.88, volume: 0.85, pause: 1.6 },
  hype:    { pitch: 1.15, rate: 1.16, volume: 1.00, pause: 0.6 },
};

// Split an authored line into clauses, keeping its punctuation as prosody.
export function splitClauses(text) {
  const parts = String(text).match(/[^.!?,;:…]+(?:\.\.\.|[.!?,;:…])?/g) || [];
  return parts.map(s => s.trim()).filter(Boolean).map(s => {
    const end = s.endsWith('...') ? '...' : (s.match(/[.!?,;:…]$/)?.[0] ?? '');
    return { text: s, end };
  });
}

// Plan one delivery. utteranceIndex makes repeats differ (seeded, testable).
// distance in metres: far speakers get quieter + slower/clearer, and past
// blipRange the game should use formant blips instead of full TTS (cheap,
// and far-away mumbling reads as alive, not robotic).
export function planDelivery(profile, text, opts = {}) {
  const { emotion = 'calm', utteranceIndex = 0, distance = 0, blipRange = 28 } = opts;
  const emo = EMOTIONS[emotion] ?? EMOTIONS.calm;
  const r = rng(hashStr(`${profile.name}#${utteranceIndex}#${text}`));
  const jitter = (amt) => 1 + (r() * 2 - 1) * amt;
  const distVol = clamp(1 / (1 + distance * 0.09), 0.12, 1);
  const clauses = splitClauses(text);
  const segments = clauses.map((c, i) => {
    let pitch = profile.basePitch * (1 + (emo.pitch - 1) * profile.energy);
    let rate = profile.baseRate * (1 + (emo.rate - 1) * profile.energy);
    let pauseAfterMs = 90;
    if (c.end === '?') { pitch *= 1.14; pauseAfterMs = 240; }        // question rise
    else if (c.end === '!') { pitch *= 1.10; rate *= 1.05; pauseAfterMs = 200; }
    else if (c.end === '...') { pitch *= 0.90; rate *= 0.92; pauseAfterMs = 420; }
    else if (c.end === ',' || c.end === ';' || c.end === ':') pauseAfterMs = 130;
    else if (c.end === '.') { pitch *= 0.97; pauseAfterMs = 260; }   // sentence fall
    // declination: pitch settles slightly across a long line, like real speech
    pitch *= 1 - i * 0.012;
    return {
      text: c.text,
      pitch: clamp(pitch * jitter(0.035), 0.4, 1.9),
      rate: clamp(rate * jitter(0.04), 0.55, 1.7),
      volume: clamp(emo.volume * distVol * jitter(0.05), 0.05, 1),
      pauseAfterMs: Math.round(pauseAfterMs * profile.pauseScale * emo.pause * jitter(0.25)),
    };
  });
  return {
    speaker: profile.name, emotion, segments,
    mode: distance > blipRange ? 'blip' : 'tts',
    blip: { formant: profile.brightness, basePitch: profile.basePitch, stepMs: Math.round(115 / profile.baseRate) },
    estDurationMs: segments.reduce((a, s) => a + (s.text.length * 62) / s.rate + s.pauseAfterMs, 0) | 0,
  };
}

// Pick the best installed voice for a profile from speechSynthesis.getVoices()
// output (plain objects in tests). Prefers lang match, then name hints.
export function pickVoice(profile, voices, { lang = 'en', prefer = [] } = {}) {
  if (!voices?.length) return null;
  const score = (v) => {
    let s = 0;
    if (v.lang?.toLowerCase().startsWith(lang)) s += 4;
    if (v.default) s += 1;
    for (const hint of prefer) if (v.name?.toLowerCase().includes(hint.toLowerCase())) s += 3;
    // stable tie-break per speaker so cast members spread across voices
    s += (hashStr(profile.name + v.name) % 100) / 1000;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a))[0];
}
