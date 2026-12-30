// eye-loop-brain.js — Eye cycle 15 (2026-12-30 01:39 CST), original.
// Wiring audit answer: 13 brains, none connected. This is the connector —
// one fixed-step loop every brain plugs into, instead of a 14th brain.
// Laws: (1) sim at fixed dt, render reads alpha — choppy frames never
// change gameplay; (2) frame dt clamped + max steps = no spiral of death
// after a tab stall; (3) systems run in named phases in order, events
// drain BETWEEN phases (a kill raised in combat is handled by loot/
// faction/bark in the same step, never re-entrantly mid-system);
// (4) one shared blackboard, systems talk via events, not each other;
// (5) a throwing system is named in audit and skipped, loop survives —
// one bad module must not freeze Pope's game. Pure logic, no THREE/DOM.
// Patterns: fixed-timestep accumulator + phase order + event bus
// (see journal cycle 15 sources). NOT wired live; Pope grade owed.

export const PHASES = ['input','ai','combat','world','economy','audio','present'];

export function createEyeLoop({ fixedDt = 1/60, maxFrame = 0.1, maxSteps = 5 } = {}) {
  const systems = new Map(PHASES.map(p => [p, []])); // phase -> [{name,fn}]
  const handlers = new Map();                        // event type -> [fn]
  let queue = [], acc = 0, simTime = 0, stepCount = 0;
  const audit = { steps: 0, droppedTime: 0, events: 0, unhandled: {},
                  errors: [], phaseRuns: {} };
  const blackboard = {}; // shared state: player, heat, supply, lockId...

  function addSystem(phase, name, fn) {
    if (!systems.has(phase)) throw new Error('unknown phase: ' + phase);
    systems.get(phase).push({ name, fn });
    return api;
  }
  function on(type, fn) {
    if (!handlers.has(type)) handlers.set(type, []);
    handlers.get(type).push(fn);
    return api;
  }
  // type LAST: payloads from other brains carry their own .type field
  // (loot collect etc.) and must not overwrite the routed event name —
  // bug caught by the cycle-15 wiring test, supply never landed.
  function emit(type, data = {}) { queue.push({ ...data, type }); }

  // Drain events queued so far; events raised BY handlers wait for the
  // next drain (next phase boundary) — bounded, ordered, no recursion.
  function drain(phase) {
    const batch = queue; queue = [];
    for (const ev of batch) {
      audit.events++;
      const hs = handlers.get(ev.type);
      if (!hs?.length) { audit.unhandled[ev.type] = (audit.unhandled[ev.type]||0)+1; continue; }
      for (const h of hs) {
        try { h(ev, api); }
        catch (e) { audit.errors.push({ phase, event: ev.type, error: String(e?.message||e) }); }
      }
    }
    return batch.length;
  }

  function step() {
    stepCount++; audit.steps++; simTime += fixedDt;
    for (const phase of PHASES) {
      for (const { name, fn } of systems.get(phase)) {
        audit.phaseRuns[name] = (audit.phaseRuns[name]||0)+1;
        try { fn(fixedDt, api); }
        catch (e) { audit.errors.push({ phase, system: name, error: String(e?.message||e) }); }
      }
      drain(phase); // consequences land before the next phase reads state
    }
  }

  // frame(realDt): call from rAF. Returns {steps, alpha} for render
  // interpolation. Clamped dt + capped steps; excess is dropped and
  // COUNTED (audit.droppedTime) — slow-mo beats spiral-of-death freeze.
  function frame(realDt) {
    acc += Math.min(Math.max(realDt, 0), maxFrame);
    let steps = 0;
    while (acc >= fixedDt && steps < maxSteps) { step(); acc -= fixedDt; steps++; }
    if (acc >= fixedDt) { audit.droppedTime += acc; acc = 0; }
    return { steps, alpha: acc / fixedDt };
  }

  const api = { addSystem, on, emit, frame, blackboard, audit,
                get simTime() { return simTime; },
                get stepCount() { return stepCount; },
                pending: () => queue.length };
  return api;
}

// --- Standard wiring: the kill chain Pope ordered Dec 30 -------------
// combat raises 'kill' {victimId, victimFaction, shooterFaction, x, z}
// -> loot bursts plushies at the body, faction heat rises (war caused
// by economy/interaction), bark asks for kill-clear. Loot collect ->
// supply on blackboard for shop/economy. Traffic passenger-exit ->
// 'spawn-npc' for the renderer/faction roster. All injected, optional.
export function wireKillChain(loop, { loot, faction, bark, soundboard } = {}) {
  const seenVictims = new Set(); // cycle 23: one kill per victim, ever
  loop.on('kill', (ev) => {
    if (ev.victimId != null && seenVictims.has(ev.victimId)) {
      loop.emit('kill-duplicate-refused', { victimId: ev.victimId });
      return; // no double loot, heat, bark, or kill count
    }
    if (ev.victimId != null) seenVictims.add(ev.victimId);
    if (loot) for (const e of loot.burst(ev.x ?? 0, ev.z ?? 0, { count: ev.lootCount ?? 10 }))
      loop.emit('loot-' + e.type, e);
    if (faction && ev.shooterFaction && ev.victimFaction)
      faction.reportIncident(ev.shooterFaction, ev.victimFaction, 'kill');
    if (soundboard) {
      // Cycle 23 reroute: soundboard owns the WORDS (Pope's authored
      // pool); direct bark-play carried hardcoded placeholders and
      // bypassed his edits. BarkDirector still gates inside it.
      loop.emit('bark-request', { trigger: 'kill-clear',
        speakerId: ev.shooterId ?? 'player', distance: 0 });
    } else if (bark) {
      const r = bark.request('kill-clear', { id: ev.shooterId ?? 'player', dist: 0 });
      loop.emit(r.play ? 'bark-play' : 'bark-refused', r);
    }
    loop.blackboard.kills = (loop.blackboard.kills || 0) + 1;
  });
  loop.on('loot-collect', (ev) => {
    loop.blackboard.supply = (loop.blackboard.supply || 0) + (ev.supply ?? 1);
  });
  loop.on('passenger-exit', (ev) => loop.emit('spawn-npc', ev));
  return loop;
}
