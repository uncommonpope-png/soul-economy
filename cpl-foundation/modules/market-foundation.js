// modules/market-foundation.js — Surgeon tick 2026-12-30 12:08 CST
// (foundation only, CPL untouched): Eye market-ledger into CPL
// foundation. Exact module byte-copied modules/eye/market-ledger.js
// (cmp-verified, own suite 16/16 PASS). Pope law: make money FIRST,
// market block buy/sell in-room, carrying supplies/merch risks
// robbery. Stock had no buyer and price never answered back. Now:
// buy stock with gun-store cash (pocket) at attitude prices, sell it
// back / haggle (push nerve, keeper locks if pushed too far) /
// fence it specialist-rate with cooldown / run a passive stall —
// every trade moves supply/demand so fair price answers back.
// Pocket cash is exposed: carryExposure prices the walk, deposit
// moves pocket -> banked (safe, stickup can never take banked),
// market day every 600s restocks toward baseline + rotating
// headline. Signals feed window.__market.feed + bark-director.
// Pauses in blueprint. Honest limits: no stock seeded free, shop
// till/attitude are adapter constants until store interiors own
// them, factory stock seam not yet feeding inventory. Pope grade owed.
import { GOODS, makeMarket, fairPrice, trendOf, applyTrade,
  marketDay, quoteTrade, openHaggle, pushHaggle, settleHaggle,
  stallTick, quoteFence, commitFence, tickMarket, carryExposure,
  resolveStickup, quoteDeposit, validate } from './eye/market-ledger.js';

const HEADLINES = [
  { good: 'plushie', kind: 'shortage' }, { good: 'keychain', kind: 'rush' },
  { good: 'jewelry', kind: 'glut' }, { good: 'outfit', kind: 'rush' },
  { good: 'purse', kind: 'shortage' }, { good: 'merch', kind: 'glut' },
];

export function createMarketFoundation(opts = {}) {
  const getCash = opts.getCash || (() => null);
  const addCash = opts.addCash || (() => false);
  const onSignal = opts.onSignal || null;
  const daySeconds = opts.daySeconds || 600;
  const till = opts.till ?? 5000;
  const m = makeMarket();
  const stock = {}; for (const id of Object.keys(GOODS)) stock[id] = 0;
  let banked = 0;
  const feed = [];
  const note = (type, data = {}) => { feed.unshift({ type, ...data });
    if (onSignal && data.bark) onSignal({ speaker: 'pink-market',
      lineId: data.bark, priority: 2, dist: 0, signal: { type, ...data } }); };

  function trade(id, qty, side, o = {}) {
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    if (side === 'sell' && stock[id] < qty)
      return { ok: false, why: 'not enough stock', have: stock[id] || 0 };
    const q = quoteTrade(m, id, qty, side,
      { attitude: o.attitude || 'neutral', till, pocket: cash });
    if (!q.ok) return q;
    if (side === 'buy' && q.total > cash)
      return { ok: false, why: 'cannot afford', total: q.total, cash };
    if (!addCash(side === 'buy' ? -q.total : q.total))
      return { ok: false, why: 'charge-failed' };
    stock[id] += side === 'buy' ? qty : -qty;
    const moved = applyTrade(m, id, qty, side);
    note('trade', { id, qty, side, total: q.total, fair: q.fair,
      priceAfter: moved.priceAfter, trend: moved.trend });
    return { ok: true, ...q, stock: stock[id], cashAfter: getCash(),
             priceAfter: moved.priceAfter };
  }

  function haggle(id, qty, side, o = {}) {
    const h = openHaggle(m, id, qty, side, o);
    if (!h.ok) return h;
    return { ok: true, haggle: h,
      push: () => pushHaggle(h),
      settle: choice => {
        const s = settleHaggle(h, choice);
        if (!s.ok || s.walked) { if (s.ok) note('haggle-walk', { id, qty, side }); return s; }
        const cash = getCash();
        if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
        if (side === 'sell' && stock[id] < qty)
          return { ok: false, why: 'not enough stock', have: stock[id] || 0 };
        if (side === 'buy' && s.total > cash)
          return { ok: false, why: 'cannot afford', total: s.total, cash };
        if (!addCash(side === 'buy' ? -s.total : s.total))
          return { ok: false, why: 'charge-failed' };
        stock[id] += side === 'buy' ? qty : -qty;
        const moved = applyTrade(m, id, qty, side);
        note('haggle-accept', { id, qty, side, total: s.total,
          savedVsOpen: s.savedVsOpen, priceAfter: moved.priceAfter });
        return { ...s, stock: stock[id], cashAfter: getCash(),
                 priceAfter: moved.priceAfter };
      } };
  }

  function fence(fenceId, id, qty, o = {}) {
    if (stock[id] < qty)
      return { ok: false, why: 'not enough stock', have: stock[id] || 0 };
    const q = quoteFence(m, fenceId, id, qty, o);
    if (!q.ok) return q;
    if (!addCash(q.total)) return { ok: false, why: 'charge-failed' };
    stock[id] -= qty; commitFence(m, fenceId);
    note('fence', { fenceId, id, qty, total: q.total, rate: q.rate });
    return { ok: true, ...q, stock: stock[id], cashAfter: getCash() };
  }

  function stall(roll = 0.5, o = {}) {
    const listPrice = {};
    for (const id of Object.keys(GOODS))
      listPrice[id] = o.markup ? Math.round(fairPrice(m, id) * o.markup * 100) / 100
                               : fairPrice(m, id);
    const r = stallTick({ stock: { ...stock }, listPrice,
      footfall: o.footfall ?? 10, appealMult: o.appealMult ?? 1 }, m, roll);
    if (r.revenue > 0) {
      if (!addCash(r.revenue)) return { ok: false, why: 'charge-failed' };
      for (const [id, n] of Object.entries(r.sold)) {
        stock[id] -= n; applyTrade(m, id, n, 'sell'); }
      note('stall', { sold: r.sold, revenue: r.revenue, buyers: r.buyers });
    }
    return { ok: true, ...r, cashAfter: getCash() };
  }

  function deposit(amount) {
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    const q = quoteDeposit(cash, amount);
    if (!q.ok) return q;
    if (!addCash(-amount)) return { ok: false, why: 'charge-failed' };
    banked += amount;
    note('deposit', { amount, banked, exposureAfter: q.exposureAfter });
    return { ok: true, ...q, banked, cashAfter: getCash() };
  }
  function withdraw(amount) {
    if (amount <= 0 || amount > banked)
      return { ok: false, why: 'bad amount', banked };
    if (!addCash(amount)) return { ok: false, why: 'charge-failed' };
    banked -= amount; note('withdraw', { amount, banked });
    return { ok: true, banked, cashAfter: getCash() };
  }
  function stickup(choice, roll = 0.5, o = {}) {
    const cash = getCash();
    if (typeof cash !== 'number') return { ok: false, why: 'treasury-not-up' };
    const r = resolveStickup({ pocket: cash, banked, choice, roll, ...o });
    if (r.ok && r.lost > 0) addCash(-r.lost);
    if (r.ok) note('stickup', { choice, lost: r.lost, keptBanked: banked,
      bark: r.lost > 0 ? 'market-robbed' : null });
    return { ...r, cashAfter: getCash() };
  }

  let clock = 0;
  function tick(dt) {
    clock += dt;
    if (clock >= daySeconds) { clock = 0; tickMarket(m, 1);
      const headline = HEADLINES[m.day % HEADLINES.length];
      const r = marketDay(m, headline);
      note('market-day', { day: r.day, headline,
        bark: 'market-headline' });
      return r; }
    return null;
  }

  const api = { market: m, stock, feed, tick, trade, haggle, fence,
    stall, deposit, withdraw, stickup,
    prices: () => Object.keys(GOODS).map(id => ({ id,
      fair: fairPrice(m, id), trend: trendOf(m, id), stock: stock[id] })),
    exposure: (o = {}) => { const cash = getCash();
      const goodsValue = Object.entries(stock)
        .reduce((s, [id, n]) => s + n * fairPrice(m, id), 0);
      return carryExposure({ pocket: typeof cash === 'number' ? cash : 0,
        goodsValue, ...o }); },
    audit: () => ({ day: m.day, tick: m.tick, headline: m.headline,
      prices: api.prices(), stock: { ...stock }, banked,
      cash: getCash(), exposure: api.exposure(),
      validate: validate(m), feed: feed.slice(0, 8) }) };
  return api;
}

export function installMarketFoundation(opts = {}) {
  const G = () => window.__gunStore && window.__gunStore.G;
  const api = createMarketFoundation({
    getCash: () => { const g = G();
      return g && typeof g.state.cash === 'number' ? g.state.cash : null; },
    addCash: n => { const g = G(); if (!g) return false;
      if (g.addCash) g.addCash(n); else g.state.cash += n; return true; },
    onSignal: b => { const bark = window.__bark;
      if (bark && bark.director) bark.director.request(b); },
  });
  const _step = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return; // pause in blueprint
    try { api.tick(_dt); } catch (e) { if (window.__cplLogError) window.__cplLogError('market', e); else console.warn('market', e); }
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('market-foundation', _step);
  } else {
    let last = performance.now();
    (function raf(now) { requestAnimationFrame(raf); const dt = (now - last) / 1000; last = now; _step(dt); })(performance.now());
  }
  window.__market = api;
  return api;
}
