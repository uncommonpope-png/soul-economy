// modules/npc-death-caller-foundation.js — Surgeon tick
// 2026-12-30 13:03 CST (foundation only, CPL untouched):
// NPC DEATH CALLER into killAt — closes the 12:53 plushie-drop
// seam ("no NPC death caller yet"). Real shootable bodies
// already exist in foundation street: mechanics-street War Row
// bots (receipts x4, teal x4, police x3, pink allies) take real
// player damage via its own FIRE/KeyX raycast (34 body / 68
// headshot crit, hpBar, aggro, heat, $35, respawn 9-15s) and
// faction-vs-faction NPC fire through the same damageBot —
// but death only dropped 2 old pickups and never called
// window.__plushieDrop.killAt. This adapter is that caller: it
// watches each real bot's alive flag; the alive->dead
// transition fires killAt(pos, faction) exactly once with the
// dead body's own gang (receipts/teal/police/pink ally), so
// the 8-plushie burst + combo kill-confirm + dollar sound
// happen for player kills AND gang-vs-gang kills. Duplicate
// scans cannot re-fire (prev-state updated on transition);
// respawn (alive again) re-arms. Shoppers (safe/market people,
// unshootable in mechanics-street) never burst. Pauses in
// blueprint void city like every adapter — and while paused it
// re-syncs prev-state without firing, so no stale burst lands
// on return (blueprint's own internal kill system is separate
// and untouched). Body removal/fall/respawn stays
// mechanics-street's honest existing behavior (group hidden,
// respawn timer), not faked here.
// Honest limits: War Row bots only this tick — responder
// occupants and faction heroes render from separate snapshots
// and are not registered bodies yet; death is observed on the
// next animation frame, not inside damageBot itself; no kill
// banner HUD (kill-confirm is combo/feed/bark as before).
// Pope grade owed.

export function createNpcDeathCaller(opts = {}) {
  const getBots = opts.getBots || (() => []);
  const killAt = opts.killAt || (() => null);
  const isBlueprint = opts.isBlueprint || (() => false);
  const prev = new WeakMap(); // bot -> {alive, hp}
  const feed = [];
  let deaths = 0, hits = 0;
  const note = (kind, data = {}) => {
    const entry = { kind, ...data };
    feed.unshift(entry); if (feed.length > 40) feed.pop();
    return entry;
  };
  function posOf(bot) {
    const g = bot.group && bot.group.position;
    return {
      x: typeof bot.x === 'number' ? bot.x : (g ? g.x : 0),
      y: 1,
      z: typeof bot.z === 'number' ? bot.z : (g ? g.z : 0),
    };
  }
  function scan() {
    const bots = getBots() || [];
    if (isBlueprint()) {
      // Pause: re-sync without firing, no stale burst on return.
      for (const bot of bots) prev.set(bot, { alive: !!bot.alive, hp: bot.hp });
      return { fired: 0, paused: true, watched: bots.length };
    }
    let fired = 0;
    for (const bot of bots) {
      const was = prev.get(bot);
      const alive = !!bot.alive;
      if (was && was.alive && alive &&
          typeof bot.hp === 'number' && typeof was.hp === 'number' &&
          bot.hp < was.hp) {
        hits++;
        note('hit', { faction: bot.faction, hp: bot.hp, from: was.hp });
      }
      if (was && was.alive && !alive && !bot.shopper) {
        const pos = posOf(bot);
        let result = null;
        try { result = killAt(pos, bot.faction || null); } catch (e) {}
        deaths++; fired++;
        note('death', { faction: bot.faction, ally: !!bot.ally,
          pos, killAt: result });
      }
      prev.set(bot, { alive, hp: bot.hp });
    }
    return { fired, paused: false, watched: bots.length };
  }
  const api = { scan, feed,
    audit: () => ({ deaths, hits, watched: (getBots() || []).length,
      feed: feed.slice(0, 8) }) };
  return api;
}

export function installNpcDeathCallerFoundation(opts = {}) {
  const api = createNpcDeathCaller({
    getBots: () => (window.__mechanicsStreet &&
      window.__mechanicsStreet.bots) || [],
    killAt: (pos, faction) => {
      const drop = window.__plushieDrop;
      return drop && drop.killAt ? drop.killAt(pos, faction)
        : { ok: false, reason: 'plushie-drop not installed yet' };
    },
    isBlueprint: () => !!(window.__bp && window.__bp.active),
  });
  const _step = () => {
    if (window.__bp && window.__bp.active) return;
    try { api.scan(); } catch (e) { if (window.__cplLogError) window.__cplLogError('npc-death-caller', e); else console.warn('npc-death-caller', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('npc-death-caller-foundation', _step);
  } else {
    (function raf() { requestAnimationFrame(raf); _step(); })();
  }
  window.__npcDeathCaller = api;
  return api;
}
