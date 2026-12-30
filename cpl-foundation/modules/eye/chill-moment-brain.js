// chill-moment-brain.js — Eye cycle 19 (2026-12-30 02:19 CST), original.
// Pope Dec 30: chill interaction moments, not constant chaos — talk, the
// player character SPEAKS the chosen line, NPC replies through a dialogue
// map, and the choice must change the world (faction/shop), or it is a
// false choice. Audit finding: dialogue-map-brain existed since cycle 12
// but nothing consumed it — rel/commands went nowhere, faction heat never
// reached tickHeat(), the spoken line never reached a voice, and no NPC
// remembered you between talks. This is the wiring, not a 2nd dialogue
// runner: declarative command effects routed through eye-loop events,
// reputation tiers with visible consequences (price / talk / recruit),
// heat interrupt + resume fed from faction-brain, NPC memory across
// sessions. Effects are DATA ({name,args}); unknown commands are named
// in audit, never eval'd, never crash the loop. Pure logic, no DOM.
// NOT wired live; Pope grade owed.

import { createDialogue } from './dialogue-map-brain.js';

// Tier boundaries are data so Pope can tune without code. Every tier
// must change something visible: price, whether they talk, recruiting.
export const TIERS = [
  { name: 'hostile',    min: -Infinity, priceMul: 1.5,  canTalk: false, canRecruit: false },
  { name: 'unfriendly', min: -20,       priceMul: 1.25, canTalk: true,  canRecruit: false },
  { name: 'neutral',    min: -5,        priceMul: 1.0,  canTalk: true,  canRecruit: false },
  { name: 'friendly',   min: 10,        priceMul: 0.9,  canTalk: true,  canRecruit: false },
  { name: 'honored',    min: 25,        priceMul: 0.8,  canTalk: true,  canRecruit: true },
];
export const tierFor = (rel) => [...TIERS].reverse().find(t => rel >= t.min) ?? TIERS[0];

// NPC memory: what survives between talks (met, rel, dialogue save,
// last outcome). Keyed by npcId; serialize() is save-file plain JSON.
export function createNpcMemory() {
  const npcs = new Map();
  const get = (id) => npcs.get(id) ?? null;
  return {
    get,
    remember(id, patch) {
      const cur = npcs.get(id) ?? { id, met: 0, rel: 0, save: null, lastOutcome: null };
      Object.assign(cur, patch); npcs.set(id, cur); return { ...cur };
    },
    serialize: () => JSON.stringify([...npcs.values()]),
    restore(json) {
      npcs.clear();
      for (const n of JSON.parse(json)) npcs.set(n.id, n);
    },
  };
}

// wireChill(loop, { map, npcId, npcFaction, faction, memory,
//                   playerFaction='player', playerName, heatInterrupt })
// Events in:  'talk-start' {npcId?} · 'talk-choose' {choiceId}
//             'talk-advance' · 'talk-end' · 'kill' (consequence)
// Events out: 'dialogue-line' {speaker,text,emotion,spoken?} — spoken
//             player line FIRST, then NPC reply, same step, so the
//             voice brain speaks in order; 'dialogue-choices' {choices}
//             'dialogue-effect' {name,args,applied} per command
//             'reputation-tier' {npcId,from,to,rel,priceMul}
//             'dialogue-interrupted' / '-resumed' / '-ended' {outcome}
//             'dialogue-refused' {reason} (hostile / already talking)
// Blackboard: blackboard.dialogue {active,npcId,nodeId,rel,tier,
//             priceMul,chill} — combat reads .chill, shop reads price.
export function wireChill(loop, cfg = {}) {
  const { map, npcId = 'npc', npcFaction, faction, memory = createNpcMemory(),
          playerFaction = 'player', playerName = 'Player' } = cfg;
  const audit = { talks: 0, choices: 0, effects: 0, unknownCommands: [],
                  interrupts: 0, refusals: 0 };
  let dlg = null, active = false, interrupted = false, lastTier = null;

  const heat = () => (faction && npcFaction)
    ? faction.heatBetween(playerFaction, npcFaction) : 0;

  function publish(view) {
    const tier = tierFor(view.rel);
    loop.blackboard.dialogue = {
      active, npcId, nodeId: view.nodeId, rel: view.rel,
      tier: tier.name, priceMul: tier.priceMul,
      chill: active && !interrupted && !!view.line?.chill,
      interrupted,
    };
    if (lastTier && lastTier !== tier.name)
      loop.emit('reputation-tier', { npcId, from: lastTier, to: tier.name,
                                     rel: view.rel, priceMul: tier.priceMul });
    lastTier = tier.name;
    return tier;
  }

  // Declarative effects. Each returns applied bool; world changes go
  // out as events so loot/economy/recruit systems own their state.
  function applyCommand(cmd) {
    const { name, args = {} } = cmd ?? {};
    let applied = true;
    switch (name) {
      case 'give-supply':
        loop.blackboard.supply = (loop.blackboard.supply || 0) + (args.n ?? 1); break;
      case 'give-money':
        loop.blackboard.money = (loop.blackboard.money || 0) + (args.n ?? 0); break;
      case 'pay-money': // refused, not negative, if the player is short
        if ((loop.blackboard.money || 0) < (args.n ?? 0)) applied = false;
        else loop.blackboard.money -= args.n; break;
      case 'heat': // insult / rob / truce-talk lands on the faction pair
        if (faction && npcFaction) faction.reportIncident(
          args.by ?? playerFaction, args.against ?? npcFaction, args.kind ?? 'insult');
        else applied = false; break;
      case 'open-shop': case 'recruit': case 'give-item': case 'quest':
        loop.emit('dialogue-' + name, { npcId, ...args }); break;
      default:
        applied = false; audit.unknownCommands.push(name ?? '(unnamed)');
    }
    if (applied) audit.effects++;
    loop.emit('dialogue-effect', { npcId, name, args, applied });
    return applied;
  }
  const applyAll = (cmds) => (cmds ?? []).map(applyCommand);

  function present(view) {
    publish(view);
    if (view.line) loop.emit('dialogue-line', { npcId, ...view.line });
    if (view.choices?.length)
      loop.emit('dialogue-choices', { npcId, choices: view.choices });
    if (view.ended) endTalk('ended');
  }
  function endTalk(outcome) {
    if (!active && outcome === 'ended') { /* still record first end */ }
    const rel = dlg ? dlg.view().rel : (memory.get(npcId)?.rel ?? 0);
    memory.remember(npcId, { rel, save: dlg ? dlg.save() : null,
                             lastOutcome: outcome });
    active = false; interrupted = false;
    loop.blackboard.dialogue = { active: false, npcId, rel,
      tier: tierFor(rel).name, priceMul: tierFor(rel).priceMul, chill: false };
    loop.emit('dialogue-ended', { npcId, outcome, rel, tier: tierFor(rel).name });
  }

  loop.on('talk-start', (ev) => {
    if (ev.npcId && ev.npcId !== npcId) return;
    if (active) { audit.refusals++;
      loop.emit('dialogue-refused', { npcId, reason: 'already-talking' }); return; }
    const mem = memory.get(npcId);
    const rel = mem?.rel ?? 0;
    if (!tierFor(rel).canTalk) { audit.refusals++;
      loop.emit('dialogue-refused', { npcId, reason: 'hostile', rel }); return; }
    dlg = createDialogue(map, { playerName, rel,
                                heatInterrupt: cfg.heatInterrupt ?? 0.75 });
    // Returning NPC remembers: restore vars/visited/once, restart at
    // map start so authors can write a "you again" greeting branch.
    if (mem?.save) { dlg.load({ ...mem.save, nodeId: null, ended: false }); }
    memory.remember(npcId, { met: (mem?.met ?? 0) + 1 });
    active = true; interrupted = false; audit.talks++;
    lastTier = tierFor(rel).name;
    const view = dlg.start();
    applyAll(view.commands);
    present(view);
  });

  loop.on('talk-choose', (ev) => {
    if (!active || !dlg || interrupted) { audit.refusals++;
      loop.emit('dialogue-refused', { npcId,
        reason: interrupted ? 'interrupted' : 'not-talking' }); return; }
    const view = dlg.choose(ev.choiceId);
    if (view.error) { audit.refusals++; // stale/double tap: no effects
      loop.emit('dialogue-refused', { npcId, reason: view.error }); return; }
    audit.choices++;
    // Spoken line first — the player character actually says it —
    // then effects, then the NPC reply node.
    loop.emit('dialogue-line', { npcId, ...view.spoken, spoken: true });
    applyAll(view.choiceCommands);
    applyAll(view.commands);
    present(view);
  });

  loop.on('talk-advance', () => {
    if (!active || !dlg || interrupted) return;
    const view = dlg.advance();
    if (view.error) { audit.refusals++;
      loop.emit('dialogue-refused', { npcId, reason: view.error }); return; }
    applyAll(view.commands);
    present(view);
  });

  loop.on('talk-end', () => { if (active) endTalk('walked-away'); });

  // Consequence: killing their people mid-talk ends the chill, by name.
  loop.on('kill', (ev) => {
    if (active && npcFaction && ev.victimFaction === npcFaction &&
        (ev.shooterFaction ?? playerFaction) === playerFaction)
      endTalk('violence');
  });

  // Heat watcher in ai phase: war breaking out suspends chill talk;
  // calm resumes the exact node. Runs every step, cheap when idle.
  loop.addSystem('ai', 'chill-heat', () => {
    if (!active || !dlg) return;
    if (!interrupted) {
      const v = dlg.tickHeat(heat());
      if (v.interrupted) {
        interrupted = true; audit.interrupts++;
        publish(dlg.view());
        loop.emit('dialogue-interrupted', { npcId, resumeNode: v.resumeNode,
                                            heat: heat() });
      }
    } else if (heat() < (cfg.heatInterrupt ?? 0.75) * 0.6) {
      interrupted = false;
      const view = dlg.resume();
      loop.emit('dialogue-resumed', { npcId, nodeId: view.nodeId });
      present(view);
    }
  });

  return { audit, memory,
           get active() { return active; },
           shopPrice: (base) => Math.round(base * tierFor(
             active && dlg ? dlg.view().rel
                           : (memory.get(npcId)?.rel ?? 0)).priceMul) };
}
