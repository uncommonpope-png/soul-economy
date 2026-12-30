// Pink Cloud Market — buildings+shelves team barrel + host wiring.
// No popup/DOM/live-index changes: host calls update(playerLocalByStore)
// for prompt data and interact() to buy the focused slot. Exit from the
// supply store rolls robbery on carried cargo (robbery.js).

export * from './catalogs.js';
export * from './buildings.js';
export * from './shelves.js';
export * from './robbery.js';
export * from './mesh.js';

import { MARKET_BUILDINGS, MARKET_BY_ID, zoneAt } from './buildings.js';
import { createStoreShelves, focusSlot, buyFromSlot, restock } from './shelves.js';
import { rollExitRobbery } from './robbery.js';

// createMarket({priceMul}) -> {stores:Map id->shelfState, defs,
//   update(storeId, localPoint) -> {zone, focus} | null,
//   interact(storeId, localPoint, buyer) -> receipt,
//   exitStore(storeId, buyer, ctx, rng) -> robbery event | null,
//   restockAll(), serialize(), restore(save)}
export function createMarket(opts = {}) {
  const stores = new Map(MARKET_BUILDINGS.map(d =>
    [d.id, createStoreShelves(d, { priceMul: opts.priceMul })]));
  let wasInSupply = false;
  return {
    stores, defs: MARKET_BUILDINGS,
    store(id) { return stores.get(id) || null; },
    update(storeId, p) {
      const store = stores.get(storeId);
      if (!store || !p) return null;
      const zone = zoneAt(store.def, p);
      if (storeId === 'supply-store') wasInSupply = zone === 'interior' || zone === 'checkout' || zone === 'exit';
      return { storeId, zone, focus: zone ? focusSlot(store, p) : null,
        prompt: zone === 'entry' ? `Enter ${store.def.name}` : null };
    },
    interact(storeId, p, buyer, qty = 1) {
      const store = stores.get(storeId);
      if (!store) return { ok: false, reason: 'no such store' };
      const focus = focusSlot(store, p);
      if (!focus) return { ok: false, reason: 'nothing in reach' };
      return buyFromSlot(store, focus.slot.id, buyer, qty);
    },
    // Call when player crosses entry zone outward / leaves interior.
    exitStore(storeId, buyer, ctx = {}, rng) {
      if (storeId !== 'supply-store') return null;
      const evt = rollExitRobbery(buyer, { ...ctx, storeId }, rng);
      wasInSupply = false;
      return evt;
    },
    get wasInSupply() { return wasInSupply; },
    restockAll(fraction = 1) {
      let n = 0; for (const s of stores.values()) n += restock(s, fraction); return n;
    },
    serialize() {
      return { version: 1, stores: [...stores.values()].map(s => s.serialize()) };
    },
    restore(save) {
      if (!save || !Array.isArray(save.stores)) return { ok: false, reason: 'bad market save' };
      for (const s of save.stores) {
        const store = stores.get(s.storeId);
        if (store) store.restore(s);
      }
      return { ok: true };
    },
  };
}
export { MARKET_BY_ID };
