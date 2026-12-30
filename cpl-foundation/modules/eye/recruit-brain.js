// recruit-brain.js — Eye cycle 20 (2026-12-30 02:29 CST), original.
// Pope Dec 29: recruit / train / follow minions, form faction. Cycle 19
// chill-moment emits 'dialogue-recruit' when an honored-tier NPC agrees
// — and nothing consumed it. Same wiring-debt class as cycles 15/18/19:
// the promise existed, the squad did not. This is the consumer.
// Research grafted (journal cycle 20): five orders cover companion
// games (follow/hold/move/attack/passive), formation slots fan behind
// the leader and MUST renumber when roster changes, engagement measured
// from the LEADER not the minion, hard leash => break off and catch up,
// teleport recovery only off-camera on cooldown, re-order on drift not
// every tick, immediate interruption when a new order lands.
// Eye additions: recruit gated by the SAME tier table chill uses
// (canRecruit), squad cap named not silent, upkeep paid from
// blackboard.money (economy causes loyalty, Pope's law) with a warned
// desertion instead of a vanish, training levels raise damage share
// but capped so minions never clear the room for Pope.
// Pure logic: positions fed in, orders out as events. NOT wired live.

import { tierFor } from './chill-moment-brain.js';

export const ORDERS = ['follow', 'hold', 'move', 'attack', 'passive'];
export const LEASH = { comfort: 4, followTrigger: 6, hard: 24,
                       engageRadius: 18, teleportCooldown: 20 };

export function createSquad(cfg = {}) {
  const cap = cfg.cap ?? 4;                 // Pope + 4 reads as a crew
  const upkeepPerMin = cfg.upkeepPerMin ?? 2; // $/minion/min, economy law
  const members = new Map(); // id -> {id,slot,order,level,xp,x,z,alive,
                             //        holdAt,moveTo,targetId,lastOrderKey,
                             //        teleportAt,unpaidWarned}
  const audit = { recruited: 0, refused: [], deserted: [], orders: 0,
                  teleports: 0, upkeepPaid: 0 };
  let clock = 0, upkeepAcc = 0;

  const alive = () => [...members.values()].filter(m => m.alive);
  function renumber() { alive().forEach((m, i) => m.slot = i); }
  // Formation slot: fan behind leader, lone minion tucks directly back.
  function slotPos(leader, m) {
    const n = alive().length;
    const spread = n <= 1 ? 0 : (m.slot - (n - 1) / 2) * 0.55; // radians
    const back = leader.yaw + Math.PI + spread;
    const dist = LEASH.comfort + Math.floor(m.slot / 3) * 1.6;
    return { x: leader.x + Math.sin(back) * dist,
             z: leader.z + Math.cos(back) * dist };
  }
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function recruit(id, rel) {
    const tier = tierFor(rel ?? 0);
    if (!tier.canRecruit) { audit.refused.push({ id, why: 'tier:' + tier.name }); return { ok: false, why: 'tier:' + tier.name }; }
    if (members.has(id) && members.get(id).alive) { audit.refused.push({ id, why: 'already-in' }); return { ok: false, why: 'already-in' }; }
    if (alive().length >= cap) { audit.refused.push({ id, why: 'squad-full' }); return { ok: false, why: 'squad-full' }; }
    members.set(id, { id, slot: 0, order: 'follow', level: 1, xp: 0,
      x: 0, z: 0, alive: true, holdAt: null, moveTo: null, targetId: null,
      lastOrderKey: '', teleportAt: -Infinity, unpaidWarned: false });
    renumber(); audit.recruited++;
    return { ok: true, slot: members.get(id).slot };
  }
  function dismiss(id, why = 'dismissed') {
    const m = members.get(id); if (!m?.alive) return false;
    m.alive = false; renumber();
    if (why === 'deserted') audit.deserted.push(id);
    return true;
  }
  function order(id, orderName, args = {}) {
    const m = members.get(id);
    if (!m?.alive || !ORDERS.includes(orderName)) return false;
    m.order = orderName; m.lastOrderKey = ''; // immediate interruption
    if (orderName === 'hold') m.holdAt = { x: args.x ?? m.x, z: args.z ?? m.z };
    if (orderName === 'move') m.moveTo = { x: args.x, z: args.z };
    if (orderName === 'attack') m.targetId = args.targetId;
    return true;
  }
  const orderAll = (orderName, args) =>
    alive().map(m => order(m.id, orderName, args)).filter(Boolean).length;

  // Training: xp from credited work (kills/escorts caller reports);
  // level raises damage share 10% -> capped 20% (help, never carry).
  function credit(id, xp) {
    const m = members.get(id); if (!m?.alive) return null;
    m.xp += xp;
    const lvl = Math.min(5, 1 + Math.floor(m.xp / 100));
    const leveled = lvl > m.level; m.level = lvl;
    return { level: m.level, leveled,
             damageShare: Math.min(0.20, 0.10 + (m.level - 1) * 0.025) };
  }

  // tick(dt, leader, hostiles, wallet) -> orders[] (only on change/drift)
  // leader {x,z,yaw,speed,offCamera(id)->bool}; hostiles [{id,x,z}];
  // wallet {money} mutated for upkeep. Caller moves bodies to targets.
  function tick(dt, leader, hostiles = [], wallet = null) {
    clock += dt;
    const out = [];
    // Upkeep: economy holds the crew. Broke once = warned, broke at
    // next due = lowest-level minion deserts, named, never a vanish.
    upkeepAcc += dt;
    if (wallet && upkeepAcc >= 60) {
      upkeepAcc -= 60;
      const due = alive().length * upkeepPerMin;
      if (due > 0 && wallet.money >= due) {
        wallet.money -= due; audit.upkeepPaid += due;
        alive().forEach(m => m.unpaidWarned = false);
      } else if (due > 0) {
        const warned = alive().filter(m => m.unpaidWarned);
        if (warned.length) {
          const gone = warned.sort((a, b) => a.level - b.level)[0];
          dismiss(gone.id, 'deserted');
          out.push({ id: gone.id, action: 'deserted', why: 'unpaid' });
        }
        alive().forEach(m => m.unpaidWarned = true);
        out.push({ action: 'upkeep-warning', due, money: wallet.money });
      }
    }
    for (const m of alive()) {
      const dLeader = dist2(m, leader);
      let want = null;
      // Hard leash beats everything except a pinned attack order.
      if (dLeader > LEASH.hard && m.order !== 'attack') {
        if (leader.offCamera?.(m.id) && clock - m.teleportAt >= LEASH.teleportCooldown) {
          const p = slotPos(leader, m); m.x = p.x; m.z = p.z;
          m.teleportAt = clock; audit.teleports++;
          want = { id: m.id, action: 'teleport-catchup', x: p.x, z: p.z };
        } else want = { id: m.id, action: 'catchup', ...slotPos(leader, m),
                        speedMul: 1.5 };
      } else if (m.order === 'attack') {
        const t = hostiles.find(h => h.id === m.targetId);
        want = t ? { id: m.id, action: 'attack', targetId: t.id, x: t.x, z: t.z }
                 : { id: m.id, action: 'follow', ...slotPos(leader, m) };
        if (!t) { m.order = 'follow'; m.targetId = null; }
      } else if (m.order === 'hold') {
        const near = hostiles.filter(h => dist2(h, m) <= LEASH.engageRadius)
                             .sort((a, b) => dist2(a, m) - dist2(b, m))[0];
        want = near ? { id: m.id, action: 'attack', targetId: near.id, x: near.x, z: near.z }
                    : { id: m.id, action: 'hold', ...m.holdAt };
      } else if (m.order === 'move') {
        if (dist2(m, m.moveTo) < 1.2) { m.order = 'follow'; m.moveTo = null;
          want = { id: m.id, action: 'follow', ...slotPos(leader, m) }; }
        else want = { id: m.id, action: 'move', ...m.moveTo };
      } else { // follow / passive: engage only hostiles near the LEADER
        const near = m.order === 'passive' ? null
          : hostiles.filter(h => dist2(h, leader) <= LEASH.engageRadius)
                    .sort((a, b) => dist2(a, leader) - dist2(b, leader))[0];
        if (near) want = { id: m.id, action: 'attack', targetId: near.id, x: near.x, z: near.z };
        else {
          const p = slotPos(leader, m);
          want = dist2(m, p) > 1.0
            ? { id: m.id, action: 'follow', ...p,
                speedMul: dLeader > LEASH.followTrigger ? 1.15 : 1.0 }
            : { id: m.id, action: 'idle', x: m.x, z: m.z };
        }
      }
      // Re-order on drift/change only — same order to same spot is noise
      // that thrashes pathfinding (research law).
      const key = [want.action, want.targetId ?? '',
                   Math.round((want.x ?? 0) / 2), Math.round((want.z ?? 0) / 2)].join('|');
      if (key !== m.lastOrderKey) { m.lastOrderKey = key; audit.orders++; out.push(want); }
    }
    return out;
  }
  return { recruit, dismiss, order, orderAll, credit, tick, slotPos,
    members: () => alive().map(m => ({ ...m })), audit,
    setPos(id, x, z) { const m = members.get(id); if (m) { m.x = x; m.z = z; } },
    serialize: () => JSON.stringify(alive().map(({ lastOrderKey, ...m }) => m)),
    restore(json) { members.clear();
      for (const m of JSON.parse(json)) members.set(m.id, { ...m, lastOrderKey: '' });
      renumber(); } };
}

// wireRecruit(loop, { memory, squad }) — consumes chill's recruit event,
// squad orders from phone HUD, publishes blackboard.squad for combat/HUD.
// Events in:  'dialogue-recruit' {npcId} · 'squad-order' {id?,order,...}
//             'kill' {by} credits xp · 'member-pos' {id,x,z}
// Events out: 'minion-recruited' / 'minion-refused' {why} /
//             'minion-order' per changed order / 'minion-deserted' /
//             'squad-upkeep-warning' / 'minion-leveled'
export function wireRecruit(loop, cfg = {}) {
  const squad = cfg.squad ?? createSquad(cfg);
  const memory = cfg.memory ?? null;
  const publish = () => loop.blackboard.squad = {
    size: squad.members().length,
    members: squad.members().map(m => ({ id: m.id, slot: m.slot,
      order: m.order, level: m.level })) };
  loop.on('dialogue-recruit', (ev) => {
    const rel = ev.rel ?? memory?.get(ev.npcId)?.rel ?? 0;
    const r = squad.recruit(ev.npcId, rel);
    loop.emit(r.ok ? 'minion-recruited' : 'minion-refused',
              { npcId: ev.npcId, ...r });
    publish();
  });
  loop.on('squad-order', (ev) => {
    if (ev.id) squad.order(ev.id, ev.order, ev);
    else squad.orderAll(ev.order, ev);
    publish();
  });
  loop.on('member-pos', (ev) => squad.setPos(ev.id, ev.x, ev.z));
  loop.on('kill', (ev) => {
    if (!ev.by) return;
    const r = squad.credit(ev.by, ev.xp ?? 25);
    if (r?.leveled) loop.emit('minion-leveled', { id: ev.by, ...r });
  });
  loop.addSystem('ai', 'squad', (dt) => {
    const leader = loop.blackboard.player; if (!leader) return;
    const wallet = loop.blackboard; // money lives on blackboard
    for (const o of squad.tick(dt, leader,
        loop.blackboard.hostiles ?? [], wallet)) {
      if (o.action === 'deserted') loop.emit('minion-deserted', o);
      else if (o.action === 'upkeep-warning')
        loop.emit('squad-upkeep-warning', o);
      else loop.emit('minion-order', o);
    }
    publish();
  });
  publish();
  return squad;
}
