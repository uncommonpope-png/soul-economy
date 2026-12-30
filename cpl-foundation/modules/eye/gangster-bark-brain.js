// Gangster bark brain — Eye cycle 7 (2026-12-30 00:19 CST)
// Pope Dec 30: talking/screaming gangster, kill clear, soundboard options
// for shooting/NPC lines. Additive pure logic, renderer/audio-free: the game
// asks request(trigger, speaker) and gets {play,line,volume,reason?} — every
// refusal is NAMED (never silent), same law as fire-control.
// Design learned from bark-system research (priority tiers with hard
// pre-emption, cooldowns at global/trigger/line scopes, shuffle bags never
// plain random, earshot + simultaneous-speaker ceiling, refusal reasons):
//  https://gamedesignerx.com/blog/barks-that-don-t-wear-out-budgets-cooldowns-and-priority-for-reactive-dialogue
//  https://www.fab.com/listings/f788a7d1-1d3d-463e-a670-249ebe470036
// Lines below are original placeholders for the soundboard to replace with
// recorded takes; tiers: 1 critical (kill-clear, man-down), 2 combat info
// (spotted, reloading, flank), 3 reaction (hit, taunt), 4 texture (idle).
// NOT wired live. Pope grade owed on the real game (build proper first).

export function makeRng(seed = 222) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const TRIGGERS = {
  'kill-clear':   { tier: 1, cooldown: 0,  earshot: 60, lines: [
    'Block clear! Pink Cloud run this!', 'That is how we clear a street!',
    'Nobody left standing — count the money!', 'Clear! Next block ours too!'] },
  'man-down':     { tier: 1, cooldown: 4,  earshot: 50, lines: [
    'Man down! Cover me!', 'He hit! Somebody grab him!', 'Down! Down! Move!'] },
  'spotted':      { tier: 2, cooldown: 10, earshot: 45, lines: [
    'There they go!', 'I see em — right there!', 'Contact! Pink Cloud, move!',
    'They on our block!'] },
  'reloading':    { tier: 2, cooldown: 8,  earshot: 35, lines: [
    'Reloading — cover!', 'Mag out, hold em!', 'Gimme a second, reloading!'] },
  'flank':        { tier: 2, cooldown: 12, earshot: 45, lines: [
    'Round the side! Go!', 'Cut em off at the alley!', 'Push left, push left!'] },
  'hurt':         { tier: 3, cooldown: 6,  earshot: 35, lines: [
    'I am hit!', 'Ah — that burned!', 'Still standing, keep shooting!'] },
  'taunt':        { tier: 3, cooldown: 15, earshot: 40, lines: [
    'This our street, you lost?', 'Come get collected!', 'Souls due — pay up!',
    'Run home, this block Pink!'] },
  'idle':         { tier: 4, cooldown: 45, earshot: 25, lines: [
    'Plushies selling, souls stacking.', 'Quiet street, good street.',
    '222 forever.', 'Money first, war second.'] },
};

export class BarkDirector {
  constructor({ seed = 222, globalFloor = 1.6, lineLockout = 90,
                speakerCooldown = 4, maxSpeakers = 2, lineSeconds = 1.8 } = {}) {
    this.rng = makeRng(seed);
    this.globalFloor = globalFloor; this.lineLockout = lineLockout;
    this.speakerCooldown = speakerCooldown; this.maxSpeakers = maxSpeakers;
    this.lineSeconds = lineSeconds;
    this.time = 0; this.lastBarkAt = -Infinity;
    this.triggerReadyAt = new Map();   // trigger -> time
    this.lineReadyAt = new Map();      // line -> time (per-line lockout)
    this.speakerReadyAt = new Map();   // speakerId -> time
    this.bags = new Map();             // trigger -> shuffled remaining lines
    this.lastLineByTrigger = new Map();
    this.active = [];                  // {speakerId, tier, endsAt}
    this.audit = { played: 0, refused: {}, preemptions: 0 };
  }
  tick(dt) {
    this.time += dt;
    this.active = this.active.filter(a => a.endsAt > this.time);
  }
  _refuse(reason) {
    this.audit.refused[reason] = (this.audit.refused[reason] || 0) + 1;
    return { play: false, reason };
  }
  _draw(trigger, def) {
    let bag = this.bags.get(trigger);
    if (!bag || bag.length === 0) {
      bag = [...def.lines];
      for (let i = bag.length - 1; i > 0; i--) {           // shuffle bag
        const j = Math.floor(this.rng() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // never let old bag's last line open the new bag
      const last = this.lastLineByTrigger.get(trigger);
      if (bag.length > 1 && bag[bag.length - 1] === last)
        [bag[bag.length - 1], bag[0]] = [bag[0], bag[bag.length - 1]];
      this.bags.set(trigger, bag);
    }
    // prefer a line not in per-line lockout; if all locked, take the draw
    let idx = bag.findIndex(l => (this.lineReadyAt.get(l) || 0) <= this.time);
    if (idx < 0) idx = bag.length - 1;
    const [line] = bag.splice(idx, 1);
    this.lastLineByTrigger.set(trigger, line);
    return line;
  }
  // speaker: {id, distance} distance to listener in metres.
  request(trigger, speaker = {}) {
    const def = TRIGGERS[trigger];
    if (!def) return this._refuse('unknown-trigger');
    const dist = speaker.distance ?? 0;
    if (dist > def.earshot) return this._refuse('out-of-earshot');
    if (this.time - this.lastBarkAt < this.globalFloor && def.tier > 1)
      return this._refuse('global-floor');
    if ((this.triggerReadyAt.get(trigger) || 0) > this.time)
      return this._refuse('trigger-cooldown');
    if (speaker.id && (this.speakerReadyAt.get(speaker.id) || 0) > this.time)
      return this._refuse('speaker-cooldown');
    // simultaneous ceiling + hard pre-emption: only strictly higher tier cuts in
    const sameSpeaker = this.active.some(a => a.speakerId === speaker.id);
    if (this.active.length >= this.maxSpeakers || sameSpeaker) {
      const weakest = Math.max(...this.active.map(a => a.tier));
      if (def.tier >= weakest) return this._refuse('over-speaker-ceiling');
      this.active = this.active.filter(a => a.tier < def.tier);
      this.audit.preemptions++;
    }
    const line = this._draw(trigger, def);
    const volume = Math.max(0.15, 1 - dist / (def.earshot * 1.4)); // scream carries
    this.lastBarkAt = this.time;
    this.triggerReadyAt.set(trigger, this.time + def.cooldown);
    this.lineReadyAt.set(line, this.time + this.lineLockout);
    if (speaker.id) this.speakerReadyAt.set(speaker.id, this.time + this.speakerCooldown);
    this.active.push({ speakerId: speaker.id, tier: def.tier, endsAt: this.time + this.lineSeconds });
    this.audit.played++;
    return { play: true, trigger, tier: def.tier, line, volume: +volume.toFixed(2),
             speakerId: speaker.id ?? null };
  }
}
