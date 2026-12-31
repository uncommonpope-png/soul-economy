// Pink Cloud Market — shelf system: clean grid slots, stock, prices, buy API.
// No DOM/popup: host renders prompts from focus() data and calls buy().
// Wallet adapter (any of, checked in order):
//   buyer.wallet {get(), spend(n)->bool, refund?(n)}   (placement.js parity)
//   G-like buyer.host {state:{cash}, spendMoney?(n), addCash?(n)}
//   buyer.cash number (mutated in place)
// Buy hooks: buyer.hooks[team](hookDescriptor, receipt) — phone/clothes/
// merch/supply/jewelry teams receive their catalogs.js hook shape.
// Phone swap: buyer.currentPhoneId -> trade-in credit toward a new phone.
// Supply buys add buyer.cargo {value, units, loads[]} (robbery.js reads it).

import { STORE_CATALOGS, getItem } from './catalogs.js';
import { interiorLayout } from './buildings.js';

export const SHELVES_VERSION = 1;
export const SLOT_PITCH = 1.2;   // clean grid: one item face every 1.2u
export const LEVEL_H = 0.55;     // shelf level height step
export const SHELF_BASE_Y = 0.45;

// Build shelf state for one store def: units -> slots in a clean grid.
// Items cycle through the store catalog so every shelf face is stocked
// and priced; slot = {id,unitId,col,level,x,y,z,rotY,itemId,price,stock,maxStock}
export function createStoreShelves(def, opts = {}) {
  const catalog = STORE_CATALOGS[def.storeKind];
  const layout = interiorLayout(def);
  const slots = [], byId = new Map();
  let n = 0;
  for (const u of layout.units) {
    for (let level = 0; level < u.levels; level++) {
      for (let col = 0; col < u.cols; col++) {
        const item = catalog[n++ % catalog.length];
        const off = (col - (u.cols - 1) / 2) * SLOT_PITCH;
        const rad = (u.rotY || 0) * Math.PI / 180;
        // alongZ gondolas run north-south; wall units run along their wall
        const x = u.alongZ ? u.x : u.x + off * Math.cos(rad);
        const z = u.alongZ ? u.z + off : u.z - off * Math.sin(rad);
        const slot = {
          id: `${def.id}:${u.id}:${col}:${level}`, storeId: def.id,
          unitId: u.id, unitKind: u.kind, col, level,
          x: round2(x), y: round2(SHELF_BASE_Y + level * LEVEL_H), z: round2(z),
          rotY: u.rotY || 0, itemId: item.id, price: item.price,
          stock: Math.min(item.stock, 4), maxStock: Math.min(item.stock, 4), // per-face stock
        };
        slots.push(slot); byId.set(slot.id, slot);
      }
    }
  }
  return {
    version: SHELVES_VERSION, def, layout, slots, byId,
    priceMul: opts.priceMul ?? 1, // host pricing lever (demand/heat)
    slot(id) { return byId.get(id) || null; },
    inStock() { return slots.filter(s => s.stock > 0); },
    totalValue() { return slots.reduce((a, s) => a + s.price * s.stock, 0); },
    serialize() {
      return { version: SHELVES_VERSION, storeId: def.id, priceMul: this.priceMul,
        slots: slots.map(s => ({ id: s.id, itemId: s.itemId, stock: s.stock, price: s.price })) };
    },
    restore(save) {
      if (!save || save.storeId !== def.id) return { ok: false, reason: 'wrong store save' };
      for (const s of save.slots || []) {
        const slot = byId.get(s.id);
        if (slot) { slot.itemId = s.itemId; slot.stock = s.stock; slot.price = s.price; }
      }
      if (typeof save.priceMul === 'number') this.priceMul = save.priceMul;
      return { ok: true };
    },
  };
}
const round2 = v => Math.round(v * 100) / 100;

export function slotPrice(store, slot) {
  return Math.max(1, Math.round(slot.price * (store.priceMul ?? 1)));
}

// Nearest stocked slot to a building-local point (buy prompt focus).
export function focusSlot(store, p, maxDist = 2.2) {
  let best = null, bestD = maxDist;
  for (const s of store.slots) {
    if (s.stock <= 0) continue;
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    if (d < bestD) { bestD = d; best = s; }
  }
  if (!best) return null;
  const item = getItem(best.itemId);
  return { slot: best, item, price: slotPrice(store, best), dist: round2(bestD),
    prompt: `Buy ${item.name} — $${slotPrice(store, best)} (${best.stock} on shelf)` };
}

function walletOf(buyer) {
  if (buyer.wallet && buyer.wallet.get && buyer.wallet.spend) return buyer.wallet;
  const host = buyer.host;
  if (host && host.state && typeof host.state.cash === 'number') return {
    get: () => host.state.cash,
    spend: n => { if (host.spendMoney) return host.spendMoney(n) !== false;
      if (host.state.cash < n) return false; host.state.cash -= n; return true; },
    refund: n => { if (host.addCash) host.addCash(n); else host.state.cash += n; },
  };
  if (typeof buyer.cash === 'number') return {
    get: () => buyer.cash,
    spend: n => { if (buyer.cash < n) return false; buyer.cash -= n; return true; },
    refund: n => { buyer.cash += n; },
  };
  return null;
}

// Buy qty from a slot. Returns receipt or {ok:false,reason}. Never throws
// on gameplay refusals. Receipt: {ok,storeId,slotId,item,qty,unitPrice,
// tradeIn,totalPaid,stockLeft,hook,cargo?}
export function buyFromSlot(store, slotId, buyer, qty = 1) {
  const slot = store.slot(slotId);
  if (!slot) return { ok: false, reason: 'no such slot' };
  qty = Math.max(1, Math.floor(qty));
  if (slot.stock < qty) return { ok: false, reason: slot.stock === 0 ? 'sold out' : 'not enough stock', stock: slot.stock };
  const item = getItem(slot.itemId);
  const wallet = walletOf(buyer);
  if (!wallet) return { ok: false, reason: 'buyer has no wallet/cash/host' };
  const unitPrice = slotPrice(store, slot);
  // phone swap: trade current phone in toward a real phone (not a case)
  let tradeIn = 0;
  if (item.kind === 'phone' && item.hook.phoneId && buyer.currentPhoneId &&
      buyer.currentPhoneId !== item.id) {
    try { tradeIn = Math.min(getItem(buyer.currentPhoneId).hook.tradeInValue || 0, unitPrice - 1); }
    catch { tradeIn = 0; }
  }
  const total = Math.max(1, unitPrice * qty - tradeIn);
  // No money without delivery (Dec 31 audit fix): clothes/merch/jewelry
  // only deliver through the host hook, so refuse BEFORE charging when
  // no hook is wired. Phone (swap) and supply (cargo) self-deliver below.
  const hookFn0 = buyer.hooks && buyer.hooks[item.hook.team];
  if (['clothes', 'merch', 'jewelry'].includes(item.kind) &&
      typeof hookFn0 !== 'function')
    return { ok: false, reason: 'no delivery hook for ' + item.kind + ' — not charged' };
  if (wallet.get() < total) return { ok: false, reason: 'not enough cash', need: total, have: wallet.get() };
  if (!wallet.spend(total)) return { ok: false, reason: 'wallet refused' };
  slot.stock -= qty;
  const receipt = { ok: true, storeId: store.def.id, slotId, item, qty,
    unitPrice, tradeIn, totalPaid: total, stockLeft: slot.stock, hook: item.hook };
  if (item.kind === 'phone' && item.hook.phoneId) {
    receipt.swappedFrom = buyer.currentPhoneId || null;
    buyer.currentPhoneId = item.id;
  }
  if (item.kind === 'supply') {
    buyer.cargo = buyer.cargo || { value: 0, units: 0, loads: [] };
    buyer.cargo.value += total;
    buyer.cargo.units += item.hook.units * qty;
    buyer.cargo.loads.push({ itemId: item.id, qty, value: total, resource: item.hook.resource });
    receipt.cargo = { ...buyer.cargo };
  }
  const hookFn = buyer.hooks && buyer.hooks[item.hook.team];
  if (typeof hookFn === 'function') {
    try { receipt.hookResult = hookFn(item.hook, receipt, buyer); }
    catch (e) { receipt.hookError = String(e && e.message || e); }
    // Delivery failed -> full refund + restock, never keep the money.
    if (receipt.hookError || (receipt.hookResult && receipt.hookResult.ok === false)) {
      if (wallet.refund) wallet.refund(total);
      slot.stock += qty;
      if (item.kind === 'phone' && item.hook.phoneId)
        buyer.currentPhoneId = receipt.swappedFrom || null;
      if (item.kind === 'supply' && buyer.cargo) {
        buyer.cargo.value -= total;
        buyer.cargo.units -= item.hook.units * qty;
        buyer.cargo.loads.pop();
      }
      return { ok: false, reason: 'delivery failed — refunded $' + total,
        hookError: receipt.hookError || (receipt.hookResult && receipt.hookResult.reason) };
    }
  }
  return receipt;
}

// Restock toward max (delivery / overnight). Returns units added.
export function restock(store, fraction = 1) {
  let added = 0;
  for (const s of store.slots) {
    const target = Math.round(s.maxStock * Math.min(1, fraction));
    if (s.stock < target) { added += target - s.stock; s.stock = target; }
  }
  return added;
}

// Team-place everything: assign a specific item to a slot (creator/host).
export function placeOnShelf(store, slotId, itemId, stock) {
  const slot = store.slot(slotId), item = getItem(itemId);
  if (!slot) return { ok: false, reason: 'no such slot' };
  if (item.kind !== store.def.storeKind)
    return { ok: false, reason: `${item.name} does not belong in ${store.def.name}` };
  slot.itemId = item.id; slot.price = item.price;
  slot.maxStock = item.stock; slot.stock = stock ?? item.stock;
  return { ok: true, slot };
}
