// Eye module: market-ledger — sell the stock, mind the cash.
// Why: Pope Dec 29-30 — market block (clothes/jewelry/merch/gun
//   stores), make money FIRST, carrying supplies/merch risks
//   robbery, buy/sell in-room. property-factory now MAKES plushies,
//   turf-ledger earns, crew-ledger pays, ammo-supply prices war —
//   but finished stock had no buyer, no price that answers back,
//   no fence for hot goods, and cash on your body was safe forever.
// Research 2026-12-30 patterns only (no code copied):
//  - Cloned yinggarykairui/shop-keeper (MIT, market-study/ read-only,
//    nothing run/copied): buying makes a good scarcer and pushes
//    price up, selling floods and pushes it down; haggle = keeper
//    price with cut baked in, 3 nerve to Push toward fair, push too
//    often and keeper takes a concession back and locks; Accept /
//    Walk free; market day restocks part-way to baseline + one
//    seeded headline (shortage/glut/rush).
//  - ED5 economy: supply/demand price + trend arrows, drift back to
//    baseline, four shop types (general/fence ~40% for stolen/black
//    market rotating stock/player stall passive NPC shoppers, till
//    accumulates for collection).
//  - Bazaar & Barter: attitude prices — hostile 150% and won't buy,
//    distrustful 120%/buys 35%, neutral 100%/50%, friendly 90%/55%,
//    allied better; till finite, empty till stops buying.
//  - GTA fence/cash studies: shop list prices fixed, SELLING is
//    where value moves — buyer specialty by category, condition,
//    delivery method (drop-off fee vs in-person full price), fence
//    cooldown + refuses goods stolen near them; three wealth forms
//    (banked safe / pocket cash lost if wasted+busted / loot unsold
//    until fenced), pocket cap forces bank trips, robbery payout
//    grows with time stayed while response closes in.
// Compared vs us: field ahead shop UI/portraits/LLM negotiation.
//   Ours ahead: one seam fusing dynamic price + haggle nerve +
//   passive stall + specialist fence + pocket-vs-bank robbery
//   exposure into factory/turf/crew/ammo economy, quotes REPORT.
// Design: sim-only. Caller owns treasury/bodies/rendering; quotes
//   REPORT only — never move money. Deterministic, no RNG inside
//   (caller passes roll 0..1 for stall buyers / stickup outcome).

export const GOODS = {
  keychain: { base: 30,  cat: 'plush' },
  plushie:  { base: 120, cat: 'plush' },
  purse:    { base: 240, cat: 'plush' },
  bookbag:  { base: 195, cat: 'plush' },
  outfit:   { base: 90,  cat: 'clothes' },
  jewelry:  { base: 300, cat: 'jewelry' },
  merch:    { base: 45,  cat: 'merch' },
  supplies: { base: 60,  cat: 'supplies' },
};
// attitude -> [customer pays x, shop buys x of fair]; null = won't buy
export const ATTITUDE = {
  hostile:    [1.50, null],
  distrustful:[1.20, 0.35],
  neutral:    [1.00, 0.50],
  friendly:   [0.90, 0.55],
  allied:     [0.80, 0.65],
};
// fence specialty: rate by category (fraction of fair value)
export const FENCES = {
  corner:  { plush: 0.30, clothes: 0.25, jewelry: 0.35, merch: 0.25, supplies: 0.30, cooldownTicks: 2 },
  jeweler: { plush: 0.20, clothes: 0.15, jewelry: 0.65, merch: 0.15, supplies: 0.10, cooldownTicks: 4 },
  plushie: { plush: 0.60, clothes: 0.30, jewelry: 0.20, merch: 0.35, supplies: 0.20, cooldownTicks: 3 },
};
export const POCKET_CAP = 20000;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r2 = v => Math.round(v * 100) / 100;

export function makeMarket() {
  const goods = {};
  for (const [id, g] of Object.entries(GOODS))
    goods[id] = { supply: 20, demand: 20, prevPrice: g.base };
  return { goods, day: 0, headline: null, fenceReadyAt: {}, tick: 0 };
}

// Fair price answers back: scarcity (demand>supply) raises it,
// flooding lowers it; hard floor/ceiling stop runaway loops.
export function fairPrice(m, id) {
  const g = GOODS[id]; if (!g) return null;
  const s = m.goods[id];
  const ratio = clamp(s.demand / Math.max(1, s.supply), 0.4, 2.5);
  return r2(g.base * ratio);
}
export function trendOf(m, id) {
  const p = fairPrice(m, id), prev = m.goods[id].prevPrice;
  const pct = prev ? (p - prev) / prev : 0;
  return { dir: pct > 0.02 ? 1 : pct < -0.02 ? -1 : 0, pct: r2(pct) };
}

// A trade moves the market it just used: buy = scarcer = dearer,
// sell = flooded = cheaper. Diminishing per unit via sqrt.
export function applyTrade(m, id, qty, side) {
  const s = m.goods[id]; if (!s || qty <= 0) return { ok: false, why: 'bad trade' };
  s.prevPrice = fairPrice(m, id);
  const move = Math.sqrt(qty) * 2;
  if (side === 'buy') { s.supply = clamp(s.supply - move, 10, 60); s.demand = clamp(s.demand + move * 0.5, 10, 60); }
  else if (side === 'sell') { s.supply = clamp(s.supply + move, 10, 60); s.demand = clamp(s.demand - move * 0.5, 10, 60); }
  else return { ok: false, why: 'side must be buy|sell' };
  return { ok: true, priceAfter: fairPrice(m, id), trend: trendOf(m, id) };
}

// Market day: restock part-way to baseline + one headline shock.
export function marketDay(m, headline = null) {
  m.day++; m.headline = headline;
  for (const s of Object.values(m.goods)) {
    s.supply += (20 - s.supply) * 0.4;
    s.demand += (20 - s.demand) * 0.4;
  }
  if (headline && m.goods[headline.good]) {
    const s = m.goods[headline.good];
    s.prevPrice = fairPrice(m, headline.good);
    if (headline.kind === 'shortage') s.supply = clamp(s.supply * 0.5, 10, 60);
    if (headline.kind === 'glut') s.supply = clamp(s.supply * 1.8, 10, 60);
    if (headline.kind === 'rush') s.demand = clamp(s.demand * 1.8, 10, 60);
  }
  return { day: m.day, headline };
}

// Quote only. Attitude + till gate the shop side; pocket cap gates
// how much sale cash you can even carry away.
export function quoteTrade(m, id, qty, side, { attitude = 'neutral', till = Infinity, pocket = 0 } = {}) {
  const fair = fairPrice(m, id);
  if (fair == null || qty <= 0) return { ok: false, why: 'unknown good/qty' };
  const [payX, buyX] = ATTITUDE[attitude] || ATTITUDE.neutral;
  if (side === 'sell' && buyX == null)
    return { ok: false, why: 'shop will not buy from you', fair };
  const unit = r2(fair * (side === 'buy' ? payX : buyX));
  const total = r2(unit * qty);
  if (side === 'sell' && total > till)
    return { ok: false, why: 'till cannot cover it', fair, unit, total, maxQty: Math.floor(till / unit) };
  if (side === 'sell' && pocket + total > POCKET_CAP)
    return { ok: false, why: 'pocket full — bank it first', fair, unit, total };
  return { ok: true, fair, unit, total, trend: trendOf(m, id) };
}

// Haggle: keeper opens with cut baked in. Push moves toward fair,
// each push spends nerve and keeper patience; pushing past patience
// takes a concession BACK and locks. Walk is always free.
export function openHaggle(m, id, qty, side, { attitude = 'neutral', patience = 3 } = {}) {
  const q = quoteTrade(m, id, qty, side, { attitude });
  if (!q.ok) return q;
  const fairTotal = r2(q.fair * qty);
  // keeper opening is worse for you than fair; haggling closes gap
  const open = side === 'buy' ? r2(Math.max(q.total, fairTotal * 1.15))
                              : r2(Math.min(q.total, fairTotal * 0.85));
  return { ok: true, id, qty, side, fairTotal, price: open, open,
           nerve: 3, patience, pushes: 0, locked: false, done: false };
}
export function pushHaggle(h) {
  if (!h.ok || h.done) return { ok: false, why: 'haggle over' };
  if (h.locked) return { ok: false, why: 'keeper locked the deal', price: h.price };
  if (h.nerve <= 0) return { ok: false, why: 'out of nerve — accept or walk', price: h.price };
  h.nerve--; h.pushes++;
  if (h.pushes > h.patience) { // one push too many
    const back = (h.price - h.fairTotal) * 0.5;
    h.price = r2(h.price + (h.side === 'buy' ? Math.abs(back) : -Math.abs(back)));
    h.locked = true;
    return { ok: true, price: h.price, locked: true, nerve: h.nerve,
             signal: 'keeper takes a concession back and locks' };
  }
  const gap = h.fairTotal - h.price;
  h.price = r2(h.price + gap * 0.45); // each push closes ~45% of gap
  return { ok: true, price: h.price, locked: false, nerve: h.nerve };
}
export function settleHaggle(h, choice) {
  if (!h.ok || h.done) return { ok: false, why: 'haggle over' };
  h.done = true;
  if (choice === 'walk') return { ok: true, walked: true, total: 0 };
  if (choice === 'accept') return { ok: true, walked: false, total: h.price,
    savedVsOpen: r2(Math.abs(h.open - h.price)) };
  return { ok: false, why: 'accept|walk' };
}

// Player stall: passive shoppers. Expected buyers from footfall x
// appeal x price elasticity (overprice = fewer buyers, underprice
// = sell out and leave money). Caller roll decides the fraction.
export function stallTick({ stock = {}, listPrice = {}, footfall = 10, appealMult = 1 }, m, roll = 0.5) {
  const sold = {}; let revenue = 0, buyers = 0;
  for (const [id, qty] of Object.entries(stock)) {
    if (qty <= 0 || !GOODS[id]) continue;
    const fair = fairPrice(m, id);
    const price = listPrice[id] ?? fair;
    const elasticity = clamp(Math.pow(fair / Math.max(1, price), 1.5), 0.05, 2.5);
    const expected = footfall * appealMult * elasticity * 0.08;
    const n = Math.min(qty, Math.floor(expected * (0.5 + clamp(roll, 0, 1))));
    if (n > 0) { sold[id] = n; revenue = r2(revenue + n * price); buyers += n; }
  }
  return { sold, revenue, buyers };
}

// Fence: specialist rate x condition, heat shaves it, drop-off fee
// vs in-person, cooldown + hot-nearby refusal. Quote only.
export function quoteFence(m, fenceId, id, qty, { condition = 1, heat = 0, dropoff = false, stolenNear = false } = {}) {
  const f = FENCES[fenceId], g = GOODS[id];
  if (!f || !g || qty <= 0) return { ok: false, why: 'unknown fence/good' };
  if (stolenNear) return { ok: false, why: 'fence refuses goods stolen near them' };
  if (m.tick < (m.fenceReadyAt[fenceId] || 0))
    return { ok: false, why: 'fence cooling down', readyAt: m.fenceReadyAt[fenceId] };
  const rate = f[g.cat];
  const heatCut = clamp(heat, 0, 1) * 0.3;
  const unit = r2(fairPrice(m, id) * rate * clamp(condition, 0.1, 1) * (1 - heatCut));
  const gross = r2(unit * qty);
  const fee = dropoff ? r2(gross * 0.15) : 0;
  return { ok: true, rate, unit, gross, fee, total: r2(gross - fee) };
}
export function commitFence(m, fenceId) {
  const f = FENCES[fenceId]; if (!f) return { ok: false };
  m.fenceReadyAt[fenceId] = m.tick + f.cooldownTicks;
  return { ok: true, readyAt: m.fenceReadyAt[fenceId] };
}
export function tickMarket(m, n = 1) { m.tick += n; return m.tick; }

// Pocket vs bank: banked is safe, pocket is what a stickup (or
// wasted/busted) takes. Exposure prices the walk to the ATM.
export function carryExposure({ pocket = 0, goodsValue = 0, heat = 0, allies = 0, witnesses = 0 } = {}) {
  const carried = pocket + goodsValue;
  const valueRisk = clamp(carried / 5000, 0, 1);
  const risk = clamp(valueRisk * 0.6 + clamp(heat, 0, 1) * 0.3
    - allies * 0.08 - clamp(witnesses, 0, 10) * 0.02, 0, 1);
  return { carried, risk: r2(risk),
    verdict: risk >= 0.6 ? 'walking target — bank it or bring crew'
           : risk >= 0.3 ? 'worth robbing — stay moving'
           : 'not worth the trouble',
    signal: risk >= 0.6 ? 'bark:bank-it' : null };
}
// Stickup resolution: comply loses pocket only (banked untouchable),
// run/fight are caller rolls vs odds; fighting makes heat either way.
export function resolveStickup({ pocket = 0, banked = 0, choice, roll = 0.5, allies = 0, armed = false }) {
  if (choice === 'comply')
    return { ok: true, lost: pocket, keptBanked: banked, heatDelta: 0, signal: 'robbed:complied' };
  const odds = choice === 'run' ? 0.45 + allies * 0.1
             : choice === 'fight' ? 0.3 + allies * 0.12 + (armed ? 0.25 : 0) : null;
  if (odds == null) return { ok: false, why: 'comply|run|fight' };
  const escaped = clamp(roll, 0, 1) < clamp(odds, 0.05, 0.95);
  return { ok: true, escaped, lost: escaped ? 0 : pocket, keptBanked: banked,
    heatDelta: choice === 'fight' ? 0.25 : 0.05,
    signal: escaped ? `robbed:${choice}-escaped` : `robbed:${choice}-caught` };
}
export function quoteDeposit(pocket, amount) {
  if (amount <= 0 || amount > pocket) return { ok: false, why: 'bad amount' };
  return { ok: true, deposit: amount, pocketAfter: pocket - amount,
           exposureAfter: carryExposure({ pocket: pocket - amount }).risk };
}

export function validate(m) {
  const problems = [];
  for (const [id, s] of Object.entries(m.goods)) {
    if (!(s.supply > 0) || !(s.demand > 0)) problems.push(`${id} supply/demand not positive`);
    const p = fairPrice(m, id);
    if (p < GOODS[id].base * 0.39 || p > GOODS[id].base * 2.51) problems.push(`${id} price out of band`);
  }
  return { ok: problems.length === 0, problems };
}
