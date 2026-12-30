// Mechanism hand 9 — Bapple / market store brain (pure, node-testable).
// Catalog lifted from clearview.js store app (phones/clothes/merch/supply/jewelry,
// carried-merch rob risk). Fixes vs clearview:
//  - effects[] returned, caller applies via G.addCash/addRespect (ledger, not s.cash-=)
//  - respect goods are one-time (no infinite +respect farm by re-buying a chain)
//  - sell-carried only at a buyer (market/home), buy/swap phones only on market
//    block (Pope: phone store on market block) — anywhere-buy/sell killed rob risk
//  - rob roll takes injected rng + zone, deterministic in tests; safe zone = never
// Game cash only. Never real Stripe money.

export const PHONES = Object.freeze([
  { id: 'bapple',      name: 'Bapple Phone',      desc: 'Starter. Pink Cloud edition.', price: 0,    frame: '#ff5fa2' },
  { id: 'bapple-plus', name: 'Bapple Phone Plus', desc: 'Bigger screen, gold trim.',    price: 500,  frame: '#ffd23f' },
  { id: 'bapple-boy',  name: 'Bapple Boy',        desc: 'Game-boy shell, teal buttons.',price: 750,  frame: '#2ee6c8' },
  { id: 'bapple-max',  name: 'Bapple Phone Max',  desc: 'Empire flagship. Diamond pink.',price: 1500, frame: '#ff2e88' },
]);
export const GOODS = Object.freeze([
  { sec: 'CLOTHES',  id: 'fit-pink',  name: 'Pink Poison Fit',       desc: 'Branded outfit, +5 respect', price: 300, kind: 'clothes', respect: 5 },
  { sec: 'CLOTHES',  id: 'fit-teal',  name: 'Teal King Fit',         desc: 'Street royalty, +5 respect', price: 300, kind: 'clothes', respect: 5 },
  { sec: 'MERCH',    id: 'merch-box', name: 'Betty Plush Merch Box', desc: 'Carry it, sell it for profit', price: 200, kind: 'merch', value: 320 },
  { sec: 'SUPPLY',   id: 'supply-10', name: 'Plushie Supply x10',    desc: '+10 stock for the house',    price: 150, kind: 'supply', stock: 10 },
  { sec: 'SUPPLY',   id: 'supply-50', name: 'Plushie Supply x50',    desc: '+50 stock, warehouse deal',  price: 600, kind: 'supply', stock: 50 },
  { sec: 'JEWELRY',  id: 'chain',     name: '222 Gold Chain',        desc: '+10 respect, shines in war', price: 800, kind: 'jewelry', respect: 10 },
  { sec: 'JEWELRY',  id: 'ring',      name: 'Soul Collection Ring',  desc: '+10 respect',               price: 650, kind: 'jewelry', respect: 10 },
]);
export const ROB_RISK_AT = 200;

export class BappleStore {
  constructor(opts = {}) {
    this.ownedPhones = [...(opts.ownedPhones || ['bapple'])];
    this.equippedPhone = opts.equippedPhone || 'bapple';
    this.carried = opts.carried || 0;          // $ value on your body = rob risk
    this.ownedGoods = [...(opts.ownedGoods || [])]; // respect goods, one-time
  }
  get robRisk() { return this.carried >= ROB_RISK_AT; }
  frame() { return (PHONES.find(p => p.id === this.equippedPhone) || PHONES[0]).frame; }

  /** ctx: {cash, atMarket} — phones bought/swapped at market block store only. */
  buyOrSwapPhone(id, ctx = {}) {
    const ph = PHONES.find(p => p.id === id);
    if (!ph) return { ok: false, why: 'unknown-phone' };
    if (!ctx.atMarket) return { ok: false, why: 'market-block-only', msg: 'Bapple store is on the market block.' };
    const effects = [];
    if (!this.ownedPhones.includes(id)) {
      if ((ctx.cash || 0) < ph.price) return { ok: false, why: 'need-cash', need: ph.price };
      effects.push({ type: 'cash', delta: -ph.price, reason: 'bapple ' + id });
      this.ownedPhones.push(id);
    }
    this.equippedPhone = id;
    effects.push({ type: 'phone-frame', frame: ph.frame, phone: id });
    return { ok: true, phone: id, effects };
  }

  /** ctx: {cash, atMarket} — goods from market shelves (clothes/jewelry/merch/supply). */
  buyGood(id, ctx = {}) {
    const g = GOODS.find(x => x.id === id);
    if (!g) return { ok: false, why: 'unknown-good' };
    if (!ctx.atMarket) return { ok: false, why: 'market-block-only' };
    if ((g.kind === 'clothes' || g.kind === 'jewelry') && this.ownedGoods.includes(id))
      return { ok: false, why: 'already-owned' };
    if ((ctx.cash || 0) < g.price) return { ok: false, why: 'need-cash', need: g.price };
    const effects = [{ type: 'cash', delta: -g.price, reason: 'store ' + id }];
    if (g.kind === 'supply') {
      effects.push({ type: 'stock', delta: g.stock });
      this.carried += Math.round(g.price * 0.6);
    } else if (g.kind === 'merch') {
      this.carried += g.value;
    } else { // clothes / jewelry: respect once, half value rides on your body
      this.ownedGoods.push(id);
      effects.push({ type: 'respect', delta: g.respect });
      this.carried += Math.round(g.price * 0.5);
    }
    return { ok: true, good: id, carried: this.carried, robRisk: this.robRisk, effects };
  }

  /** ctx: {atBuyer} — sell at market/home buyer only, never mid-war-block by phone. */
  sellCarried(ctx = {}) {
    if (this.carried <= 0) return { ok: false, why: 'nothing-carried' };
    if (!ctx.atBuyer) return { ok: false, why: 'buyer-only', msg: 'Carry it to a buyer — that trip is the risk.' };
    const amount = this.carried; this.carried = 0;
    return { ok: true, amount, effects: [{ type: 'cash', delta: amount, reason: 'merch sold' }] };
  }
  stashCarried(ctx = {}) { // home stash: safe, no cash until sold
    if (!ctx.atHome) return { ok: false, why: 'home-only' };
    const amount = this.carried; this.carried = 0;
    return { ok: true, stashed: amount, effects: [{ type: 'stash', delta: amount }] };
  }

  /** One rob check. rng: () => [0,1). Safe zone / home block = never robbed. */
  robCheck({ inSafeZone = false, rng = Math.random } = {}) {
    if (inSafeZone || this.carried < ROB_RISK_AT) return { robbed: false, lost: 0 };
    if (rng() >= 0.06 + this.carried / 20000) return { robbed: false, lost: 0 };
    const lost = Math.round(this.carried * (0.3 + rng() * 0.4));
    this.carried -= lost;
    return { robbed: true, lost, carried: this.carried };
  }
  snapshot() {
    return { ownedPhones: [...this.ownedPhones], equippedPhone: this.equippedPhone,
             carried: this.carried, robRisk: this.robRisk, ownedGoods: [...this.ownedGoods] };
  }
}
