// soundboard-brain.js — Eye cycle 22 (2026-12-30 02:49 CST), original.
// Pope Dec 30: soundboard tied to authored lines — he writes what
// characters say and chooses their sounds/voices. Audit gap: dialogue-map
// returns spoken/NPC lines, voice-variation plans delivery, bark-director
// gates triggers with HARDCODED placeholder lines — nothing consumed any
// of them, and Pope editing a line changed nothing he would hear.
// This is the connector, not a 4th voice brain:
//  - BarkDirector still decides play/refuse (tiers/cooldowns/earshot);
//    the soundboard decides the WORDS (Pope's authored pool replaces the
//    placeholder pool per trigger), the VOICE (per-character overrides),
//    and the SOUND (clip id if he picked one, else tts, else far blip).
//  - Scene dialogue (chosen spoken line, then NPC reply) queues in order
//    on one dialogue bus and is NEVER dropped; barks are world dialogue:
//    tier-1 pre-empts queued texture, lower tiers drop named, never silent.
//  - Every played line carries a subtitle + duck level (dialogue in
//    front, other buses duck) — intelligible first, per dialogue-mix law.
//  - Live edits ('soundboard-edit') validate and take effect on the NEXT
//    line; a bad edit is refused by name, never crashes the loop.
// Patterns: scene vs world dialogue, bark pools/priority/cooldowns,
// interrupt-then-resume (dialogue-map already suspends/resumes chill).
// Pure logic, no DOM/audio. NOT wired live; Pope grade owed.
import { voiceProfile, planDelivery } from './voice-variation-brain.js';

const EMOTIONS = ['calm','angry','shout','hurt','whisper','laugh','sad','hype'];
const TIER_EMOTION = { 1: 'shout', 2: 'hype', 3: 'angry', 4: 'calm' };

export function createSoundboard({ bark = null, lines = {}, voices = {}, sounds = {} } = {}) {
  // authored state — exactly what Pope edits in the soundboard UI
  const bank = {
    lines: structuredClone(lines),    // trigger -> [authored lines]
    voices: structuredClone(voices),  // speaker -> voiceProfile overrides
    sounds: structuredClone(sounds),  // "trigger:line" or speaker -> {clip}
  };
  const bags = new Map();             // trigger -> remaining authored lines
  const utterances = new Map();       // speaker -> count (delivery varies)
  let queue = [];                     // pending voice-play payloads
  let busyUntil = 0, now = 0;
  const audit = { played: 0, refused: {}, edits: 0, editRefused: {}, preemptions: 0 };
  const refuse = (bag, why) => { audit[bag][why] = (audit[bag][why] || 0) + 1; return { ok: false, why }; };

  function drawLine(trigger, fallback) {
    const pool = bank.lines[trigger];
    if (!pool?.length) return { line: fallback, authored: false };
    let bag = bags.get(trigger);
    if (!bag?.length) { bag = [...pool].reverse(); bags.set(trigger, bag); }
    return { line: bag.pop(), authored: true }; // cycle pool, no immediate repeat within a bag
  }

  function plan(speaker, text, { emotion = 'calm', distance = 0, trigger = null, tier = 4, kind = 'bark' } = {}) {
    const profile = voiceProfile(speaker, bank.voices[speaker] ?? {});
    const n = utterances.get(speaker) ?? 0; utterances.set(speaker, n + 1);
    const delivery = planDelivery(profile, text, { emotion, distance, utteranceIndex: n });
    const clip = bank.sounds[`${trigger}:${text}`]?.clip ?? bank.sounds[speaker]?.clip ?? null;
    return {
      speaker, text, emotion, trigger, tier, kind,
      subtitle: `${speaker}: ${text}`,
      sound: clip ? { mode: 'clip', clip } : { mode: delivery.mode },
      delivery, duckOthersTo: 0.35, // dialogue bus in front
      estDurationMs: delivery.estDurationMs,
    };
  }

  // Queue law: scene dialogue always queues in order. A bark plays now if
  // bus free, tier-1 pre-empts queued barks (named in audit), else drops.
  function enqueue(payload) {
    if (payload.kind === 'scene') { queue.push(payload); return { queued: true, position: queue.length }; }
    if (now >= busyUntil && !queue.length) { queue.push(payload); return { queued: true, position: 1 }; }
    if (payload.tier === 1) {
      const dropped = queue.filter(q => q.kind === 'bark');
      queue = queue.filter(q => q.kind === 'scene');
      audit.preemptions += dropped.length;
      queue.push(payload);
      return { queued: true, preempted: dropped.map(d => d.trigger) };
    }
    return refuse('refused', 'dialogue-bus-busy');
  }

  // Pull next line to actually play; caller feeds delivery segments to
  // speechSynthesis / clip player, then calls tick(dt) as time passes.
  function next() {
    if (!queue.length || now < busyUntil) return null;
    const payload = queue.shift();
    busyUntil = now + payload.estDurationMs / 1000;
    audit.played++;
    return payload;
  }
  const tick = (dt) => { now += dt; if (bark?.tick) bark.tick(dt); };

  function speakLine({ speaker, text, emotion, distance } = {}) {
    if (!speaker || !String(text ?? '').trim()) return refuse('refused', 'empty-line');
    if (emotion && !EMOTIONS.includes(emotion)) return refuse('refused', 'unknown-emotion');
    const p = plan(speaker, String(text).trim(), { emotion: emotion ?? 'calm', distance, kind: 'scene', tier: 1 });
    return { ok: true, ...enqueue(p), payload: p };
  }

  // dialogue-map choose() result: player speaks FIRST, NPC reply after —
  // order preserved by the scene queue even if a bark lands between.
  function speakChoiceResult(result) {
    const out = [];
    if (result?.spoken) out.push(speakLine(result.spoken));
    if (result?.line) out.push(speakLine(result.line));
    return out;
  }

  function requestBark(trigger, { speakerId = 'NPC', distance = 0, emotion } = {}) {
    if (!bark) return refuse('refused', 'no-bark-director');
    const r = bark.request(trigger, { id: speakerId, distance });
    if (!r.play) return refuse('refused', r.reason);
    const { line, authored } = drawLine(trigger, r.line);
    const p = plan(speakerId, line, {
      emotion: emotion ?? TIER_EMOTION[r.tier] ?? 'calm',
      distance, trigger, tier: r.tier, kind: 'bark',
    });
    p.authored = authored; p.volume = r.volume;
    const q = enqueue(p);
    return q.ok === false ? q : { ok: true, ...q, payload: p };
  }

  // Pope's edits. Validated, named refusals, effective next line.
  function edit(op = {}) {
    const bad = (why) => refuse('editRefused', why);
    switch (op.op) {
      case 'add-line': {
        const line = String(op.line ?? '').trim();
        if (!op.trigger || !line) return bad('empty-line');
        const pool = bank.lines[op.trigger] ??= [];
        if (pool.includes(line)) return bad('duplicate-line');
        pool.push(line); bags.delete(op.trigger); break;
      }
      case 'remove-line': {
        const pool = bank.lines[op.trigger] ?? [];
        const i = pool.indexOf(op.line);
        if (i < 0) return bad('line-not-found');
        pool.splice(i, 1); bags.delete(op.trigger); break;
      }
      case 'set-voice': {
        if (!op.speaker || typeof op.overrides !== 'object' || !op.overrides) return bad('bad-voice');
        for (const [k, v] of Object.entries(op.overrides))
          if (typeof v !== 'number' || v < 0 || v > 2) return bad(`voice-out-of-range:${k}`);
        bank.voices[op.speaker] = { ...(bank.voices[op.speaker] ?? {}), ...op.overrides }; break;
      }
      case 'set-sound': {
        if (!op.key || !op.clip) return bad('bad-sound');
        bank.sounds[op.key] = { clip: String(op.clip) }; break;
      }
      default: return bad('unknown-edit');
    }
    audit.edits++;
    return { ok: true, op: op.op };
  }

  return {
    speakLine, speakChoiceResult, requestBark, edit, next, tick,
    pending: () => queue.map(q => ({ kind: q.kind, trigger: q.trigger, speaker: q.speaker, text: q.text })),
    serialize: () => structuredClone(bank),
    restore(saved) { Object.assign(bank, structuredClone(saved ?? {})); bags.clear(); },
    audit,
  };
}

// Loop wiring: dialogue/bark/edit events in, voice-play/refused out.
// Audio phase pulls next() so lines start on the sim clock, not rAF jitter.
export function wireSoundboard(loop, board) {
  loop.on('dialogue-line', (ev) => {
    const r = board.speakLine(ev);
    loop.emit(r.ok ? 'voice-queued' : 'voice-refused', r.ok ? r.payload : r);
  });
  loop.on('dialogue-choice-result', (ev) => {
    for (const r of board.speakChoiceResult(ev.result))
      loop.emit(r.ok ? 'voice-queued' : 'voice-refused', r.ok ? r.payload : r);
  });
  loop.on('bark-request', (ev) => {
    const r = board.requestBark(ev.trigger, ev);
    loop.emit(r.ok ? 'voice-queued' : 'voice-refused', r.ok ? r.payload : r);
  });
  loop.on('soundboard-edit', (ev) => {
    const r = board.edit(ev);
    loop.emit(r.ok ? 'soundboard-edited' : 'soundboard-edit-refused', r);
  });
  loop.addSystem('audio', 'soundboard', (dt) => {
    board.tick(dt);
    const p = board.next();
    if (p) { loop.blackboard.nowSpeaking = p; loop.emit('voice-play', p); }
  });
  return board;
}
