// modules/wardrobe-foundation.js — Surgeon tick 2026-12-30 13:13 CST
// (foundation only, CPL untouched): Eye wardrobe-ledger into CPL
// foundation. Exact module byte-copied modules/eye/wardrobe-ledger.js
// (cmp-verified, own suite 32/32 PASS). Pope law: market block
// clothes/jewelry stores, clothes fitted on the main eight, each
// faction own color/outfit, carrying rich risks robbery. Faction
// colors were paint nobody read; now what you wear is who the
// street reads: buy at real store tiers with real gun-store cash
// (counterfeits only swap-meet/discount, fakes only at swap meet,
// fit-for-the-eight enforced), try-on reverts unless bought, worn
// color signal reads against the nearest gang void-city home
// (own colors respect, rival colors provoke, colors/outfits/cities
// unchanged), mask-before-crime conceals identity and changing
// top+bottom clears outfit heat (recognition seam for police),
// counterfeit check + pawn quote (certified jewelry holds value,
// fakes near zero, pawn settles once per piece), flash feeds
// robbery attraction for stickup exposure. Transitions signal
// feed + bark-director. Pauses in blueprint.
// Honest limits: no clothes-store bodies/UI or worn GLB swap on
// the player body yet (ledger state is the seam), pawned pieces
// stay in owned list flagged (ledger has no remove), turf owner
// is nearest void-city home not turf-ledger zone lookup yet,
// recognition/damage callers (police/combat) not wired yet.
// Pope grade owed.
import { SLOTS, CATALOG, createWardrobe } from './eye/wardrobe-ledger.js';
import { FACTION_VOID_CITIES } from './faction-void-cities.js';

export const STORES = {
  street: 'Market Row clothes store',
  boutique: 'Market Row boutique',
  luxury: 'Market Row jewelry / luxury',
  discount: 'discount rack, War Row',
  swapMeet: 'swap meet (fakes only)',
};
// Catalog color word per gang; homes/coords/outfits unchanged.
export const GANG_COLOR = {
  pink: 'pink', receipts: 'red', teal: 'teal',
  police: 'blue', facets222: 'pink',
};
export const PLAYER = 'betty';

export function createWardrobeFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const getPlayerPos = opts.getPlayerPos || (() => null);
  const onSignal = opts.onSignal || (() => {});
  const wardrobe = createWardrobe();
  const feed = [];
  const pawned = new Set();
  let lastTurfRead = 'neutral';
  let sinceRead = 0;

  function note(kind, data) {
    const entry = { kind, ...data };
    feed.unshift(entry); if (feed.length > 40) feed.pop();
    if (data.bark) {
      try { onSignal({ speaker: 'wardrobe', lineId: data.bark,
        priority: 3, dist: 0, signal: { type: kind, ...data } }); }
      catch (e) {}
    }
    return entry;
  }
  function nearestHome(pos) {
    if (!pos) return null;
    let best = null;
    for (const f of FACTION_VOID_CITIES) {
      const d = Math.hypot(pos.x - f.x, pos.z - f.z);
      if (!best || d < best.dist) best = { ...f, dist: Math.round(d) };
    }
    return best;
  }
  function turfHere() {
    const home = nearestHome(getPlayerPos());
    const read = wardrobe.turfRead({ charId: PLAYER,
      turfOwnerColor: home ? GANG_COLOR[home.id] : null,
      ownColor: GANG_COLOR.pink });
    return { ...read, home: home ? home.voidCity : null,
      owner: home ? home.id : null, dist: home ? home.dist : null };
  }

  const api = {
    wardrobe, feed,
    catalog: () => wardrobe.catalog(),
    stores: () => ({ ...STORES }),
    slots: () => [...SLOTS],
    quote: (itemId, store = 'street') =>
      wardrobe.buyQuote({ charId: PLAYER, itemId, store }),
    // Real cash out, whole instance recorded, worn if asked.
    // Failed grant refunds — never pay for nothing.
    buy(itemId, store = 'street', wear = true) {
      const q = api.quote(itemId, store);
      if (!q.ok) return q;
      const cash = getCash();
      if (cash == null) return { ok: false, reason: 'no-cash-seam' };
      if (cash < q.price) return { ok: false, reason: 'insufficient-cash',
        price: q.price, cash };
      if (!addCash(-q.price)) return { ok: false, reason: 'cash-refused' };
      const g = wardrobe.grant({ charId: PLAYER, itemId });
      if (!g.ok) { addCash(q.price); return { ...g, refunded: q.price }; }
      const worn = wear ? wardrobe.wear({ charId: PLAYER, instId: g.instId }) : null;
      note('buy', { itemId, store, place: STORES[store], price: q.price,
        bark: 'wardrobe:bought-' + itemId });
      return { ok: true, itemId, store, price: q.price, instId: g.instId,
        worn: worn ? worn.slot : null, cashAfter: getCash(),
        warning: q.warning };
    },
    wear: instId => wardrobe.wear({ charId: PLAYER, instId }),
    unequip: slot => wardrobe.unequip({ charId: PLAYER, slot }),
    quickToggle: slot => wardrobe.quickToggle({ charId: PLAYER, slot }),
    wearing: () => wardrobe.wearing(PLAYER),
    owned: () => wardrobe.owned(PLAYER)
      .map(i => ({ ...i, pawned: pawned.has(i.instId) })),
    tryOn: itemId => wardrobe.tryOn({ charId: PLAYER, itemId }),
    // Leaving the store unpaid reverts the try-on; buying keeps it.
    endTryOn(boughtInstId = null) {
      return wardrobe.endTryOn({ charId: PLAYER, boughtInstId });
    },
    saveOutfit: name => wardrobe.saveOutfit({ charId: PLAYER, name }),
    applyOutfit: name => wardrobe.applyOutfit({ charId: PLAYER, name }),
    outfits: () => wardrobe.outfits(PLAYER),
    stats: () => wardrobe.stats(PLAYER),
    signal: () => wardrobe.signal(PLAYER),
    turfHere,
    damageWorn(slot, amount) {
      const r = wardrobe.damage({ charId: PLAYER, slot, amount });
      if (r.ok) note('damage', { slot, condition: r.condition,
        bark: 'wardrobe:torn-' + slot });
      return r;
    },
    // Police seam: record at crime, recognition reads current outfit.
    recordDescription: () => wardrobe.recordDescription(PLAYER),
    recognition: () => wardrobe.recognition(PLAYER),
    clearDescription: () => wardrobe.clearDescription(PLAYER),
    checkFit(inspectorSkill, roll) {
      const r = wardrobe.checkFit({ charId: PLAYER, inspectorSkill, roll });
      if (r.spotted) note('fake-spotted', { fakes: r.fakes,
        bark: 'wardrobe:fake-spotted' });
      return r;
    },
    pawnQuote: (instId, heat = 0) =>
      wardrobe.pawnQuote({ charId: PLAYER, instId, heat }),
    // Pawn settles once per piece; offer credits real cash.
    pawn(instId, heat = 0) {
      if (pawned.has(instId)) return { ok: false, reason: 'already-pawned' };
      const q = api.pawnQuote(instId, heat);
      if (!q.ok) return q;
      pawned.add(instId);
      const w = wardrobe.wearing(PLAYER);
      for (const [slot, inst] of Object.entries(w))
        if (inst.instId === instId) wardrobe.unequip({ charId: PLAYER, slot });
      addCash(q.offer);
      note('pawn', { itemId: q.itemId, offer: q.offer,
        bark: 'wardrobe:pawned-' + q.itemId });
      return { ...q, cashAfter: getCash() };
    },
    // Street reads your colors every few seconds; bark on change.
    tick(dt) {
      if (!(dt > 0)) return [];
      sinceRead += dt;
      if (sinceRead < 5) return [];
      sinceRead = 0;
      const t = turfHere();
      if (t.read !== lastTurfRead) {
        lastTurfRead = t.read;
        note('turf-read', { read: t.read, home: t.home, owner: t.owner,
          provocation: t.provocation, respectBonus: t.respectBonus,
          bark: t.bark });
        return [t];
      }
      return [];
    },
    audit: () => ({ wearing: api.wearing(), stats: api.stats(),
      signal: api.signal(), turf: turfHere(),
      recognition: api.recognition(), outfits: api.outfits(),
      owned: api.owned().length, pawned: pawned.size,
      catalog: CATALOG.length, stores: STORES,
      validate: wardrobe.validate(), feed: feed.slice(0, 8) }),
  };
  return api;
}

export function installWardrobeFoundation(opts = {}) {
  const player = opts.player || null;
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createWardrobeFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    getPlayerPos: () => player && player.position
      ? { x: player.position.x, z: player.position.z } : null,
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('wardrobe', e); else console.warn('wardrobe', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('wardrobe-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__wardrobe = api;
  return api;
}
