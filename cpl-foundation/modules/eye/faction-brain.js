// faction-brain.js — Eye cycle 9 original module (not wired, not live).
// Factions fight EACH OTHER over turf whether or not the player is
// present (Pope Dec 29: factions visibly fight, not wait to shoot
// player; shooting caused by interactions/economy). Pure logic, no
// renderer: caller feeds positions/events, gets orders + audit.
// Amortized thinking (crowd research): only a slice of members think
// per tick, round-robin, so CPU stays flat as cast grows.

export function createFactionBrain(cfg = {}) {
  const thinkSlice = cfg.thinkSlice ?? 8;       // members thinking / tick
  const heatDecay = cfg.heatDecay ?? 0.02;      // per second
  const warHeat = cfg.warHeat ?? 0.6;           // heat => open fighting
  const truceHeat = cfg.truceHeat ?? 0.25;      // below => stand down
  const factions = new Map(); // id -> {id, turf:Set, money, members:[]}
  const heat = new Map();     // "a|b" sorted -> 0..1+
  const events = [];
  let thinkCursor = 0, tickCount = 0;

  const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const log = (type, data) => events.push({ tick: tickCount, type, ...data });

  function addFaction(id, turf = []) {
    factions.set(id, { id, turf: new Set(turf), money: 0, members: [] });
  }
  function addMember(factionId, memberId) {
    factions.get(factionId)?.members.push({ id: memberId, alive: true, state: 'idle' });
  }
  function bumpHeat(a, b, amt, why) {
    if (a === b || !factions.has(a) || !factions.has(b)) return;
    const k = key(a, b), before = heat.get(k) ?? 0;
    const after = Math.max(0, Math.min(1.5, before + amt));
    heat.set(k, after);
    if (before < warHeat && after >= warHeat) log('war-start', { a, b, why });
    if (before >= truceHeat && after < truceHeat && before >= warHeat) log('truce', { a, b, why });
  }
  // Economy causes: turf pays its owner; contested turf (two owners
  // claim same block) slowly raises heat until somebody fights for it.
  function tickEconomy(dt) {
    const claims = new Map();
    for (const f of factions.values()) {
      f.money += f.turf.size * dt; // $1/block/sec baseline
      for (const block of f.turf) {
        if (!claims.has(block)) claims.set(block, []);
        claims.get(block).push(f.id);
      }
    }
    for (const [block, owners] of claims)
      if (owners.length > 1)
        for (let i = 0; i < owners.length; i++)
          for (let j = i + 1; j < owners.length; j++)
            bumpHeat(owners[i], owners[j], 0.03 * dt, 'contested:' + block); // must beat heatDecay
  }
  // World events in: a kill/robbery/insult between factions, or the
  // player hitting one faction (player is just another actor id).
  function reportIncident(actorFaction, victimFaction, kind) {
    const amt = { kill: 0.35, rob: 0.2, insult: 0.08, stealTurf: 0.5 }[kind] ?? 0.05;
    bumpHeat(actorFaction, victimFaction, amt, kind);
    log('incident', { actorFaction, victimFaction, kind });
  }
  function captureTurf(factionId, block) {
    for (const f of factions.values())
      if (f.id !== factionId && f.turf.has(block)) {
        f.turf.delete(block);
        bumpHeat(factionId, f.id, 0.5, 'stealTurf:' + block);
        log('turf-captured', { factionId, from: f.id, block });
      }
    factions.get(factionId)?.turf.add(block);
  }
  // Orders out, amortized: each tick only thinkSlice members decide.
  // A member fights the hottest enemy faction; calm => patrol own turf.
  // Player absence changes nothing — war runs offscreen as orders too.
  function tick(dt) {
    tickCount++;
    tickEconomy(dt);
    for (const [k, v] of heat) heat.set(k, Math.max(0, v - heatDecay * dt));
    const all = [];
    for (const f of factions.values())
      for (const m of f.members) if (m.alive) all.push({ f, m });
    const orders = [];
    if (!all.length) return orders;
    for (let n = 0; n < Math.min(thinkSlice, all.length); n++) {
      const { f, m } = all[thinkCursor % all.length];
      thinkCursor++;
      let worst = null, worstHeat = 0;
      for (const other of factions.keys()) {
        if (other === f.id) continue;
        const h = heat.get(key(f.id, other)) ?? 0;
        if (h > worstHeat) { worstHeat = h; worst = other; }
      }
      const order = worstHeat >= warHeat
        ? { memberId: m.id, faction: f.id, action: 'fight', targetFaction: worst, heat: worstHeat }
        : { memberId: m.id, faction: f.id, action: 'patrol', turf: [...f.turf], heat: worstHeat };
      m.state = order.action;
      orders.push(order);
    }
    return orders;
  }
  return {
    addFaction, addMember, reportIncident, captureTurf, tick,
    heatBetween: (a, b) => heat.get(key(a, b)) ?? 0,
    faction: (id) => factions.get(id),
    events: () => [...events],
  };
}
