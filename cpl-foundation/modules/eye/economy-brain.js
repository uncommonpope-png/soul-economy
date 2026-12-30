// economy-brain.js — Eye cycle 24 (2026-12-30 03:09 CST), original.
// Audit finding: supply accumulated on the blackboard with NO reader, and
// blackboard.money was only ever DEBITED (recruit upkeep) — nothing
// credited it. Pope's money-first law had no first step: kill -> plushies
// -> supply -> dead end. This brain closes the loop: sell supply for
// money, spend money through one gate, ledger every source and sink.
// Laws from research: every currency needs a source AND a sink at matched
// rates or it inflates/stalls; sell price well under buy price; dumping
// loot at one buyer craters the price (dynamic NPC demand, recovers over
// time); far buyer pays +50% for the longer/riskier run (GTA MC/bunker);
// price purchases in minutes of play, not vibes. Pure logic, no THREE/DOM.
// NOT wired live; Pope grade owed.

export function createEconomy({
  basePrice = 10,          // $ per supply unit at full demand, local buyer
  demandFloor = 0.35,      // price never craters below 35% of base
  demandPerUnit = 0.01,    // each unit sold knocks demand down 1%
  demandRecoverPerSec = 0.005, // demand heals ~full in ~3.3 min idle
  farBonus = 0.5,          // far buyer +50% (longer drive, robbery risk)
  specialOrderBonus = 0.1, // filled shopping-list order +10% premium
  wallet = null,           // pass loop.blackboard to share money/supply
} = {}) {
  const w = wallet || { money: 0, supply: 0 };
  if (w.money == null) w.money = 0;
  if (w.supply == null) w.supply = 0;
  let demand = 1; // 1 = hungry market, demandFloor = saturated
  const ledger = []; // {t, kind:'source'|'sink', label, amount, moneyAfter}
  const audit = { soldUnits: 0, earned: 0, spent: 0, refused: {}, sales: 0 };
  let t = 0;

  const unitPrice = ({ far = false, specialOrder = false } = {}) =>
    basePrice * demand * (1 + (far ? farBonus : 0) + (specialOrder ? specialOrderBonus : 0));

  // Quote without selling: what N units fetch right now, walking demand
  // down unit by unit so a big dump honestly pays less per unit.
  function quote(units, opts = {}) {
    let d = demand, total = 0;
    for (let i = 0; i < units; i++) {
      total += basePrice * d * (1 + (opts.far ? farBonus : 0) +
        (opts.specialOrder ? specialOrderBonus : 0));
      d = Math.max(demandFloor, d - demandPerUnit);
    }
    return { units, total: Math.round(total), perUnit: units ? total / units : 0,
             demandAfter: d };
  }

  // Sell supply -> money. Refusals are named, never silent, never negative.
  function sell(units, opts = {}) {
    if (!Number.isFinite(units) || units <= 0)
      return refuse('bad-units', { units });
    if (units > w.supply)
      return refuse('not-enough-supply', { units, supply: w.supply });
    const q = quote(units, opts);
    w.supply -= units; w.money += q.total; demand = q.demandAfter;
    audit.soldUnits += units; audit.earned += q.total; audit.sales++;
    ledger.push({ t, kind: 'source', label: opts.far ? 'sell-far' : 'sell-local',
                  amount: q.total, moneyAfter: w.money });
    return { ok: true, ...q, money: w.money, supply: w.supply };
  }

  // The one spend gate: buildings, recruits, guns, furniture all pass here.
  // Money-first law = nothing builds on credit; shortfall is reported so
  // the phone UI can say "need $X more — sell plushies" instead of failing mute.
  function spend(amount, label = 'spend') {
    if (!Number.isFinite(amount) || amount <= 0)
      return refuse('bad-amount', { amount });
    if (amount > w.money)
      return refuse('not-enough-money', { amount, money: w.money,
                                           shortfall: amount - w.money });
    w.money -= amount; audit.spent += amount;
    ledger.push({ t, kind: 'sink', label, amount, moneyAfter: w.money });
    return { ok: true, amount, label, money: w.money };
  }

  function credit(amount, label = 'credit') { // shop receipts, missions
    if (!Number.isFinite(amount) || amount <= 0)
      return refuse('bad-amount', { amount });
    w.money += amount; audit.earned += amount;
    ledger.push({ t, kind: 'source', label, amount, moneyAfter: w.money });
    return { ok: true, amount, label, money: w.money };
  }

  function refuse(why, extra) {
    audit.refused[why] = (audit.refused[why] || 0) + 1;
    return { ok: false, why, ...extra };
  }

  function tick(dt) {
    t += dt;
    demand = Math.min(1, demand + demandRecoverPerSec * dt);
  }

  // Price in minutes of play: given observed income/min, how long until a
  // purchase is affordable — the tuning check research says to run before
  // players feel a price is wrong.
  function minutesToAfford(price, incomePerMin) {
    if (price <= w.money) return 0;
    if (!(incomePerMin > 0)) return Infinity;
    return (price - w.money) / incomePerMin;
  }

  // Inflation check: balance vs next worthwhile purchase. Ratio >> 1 with
  // nothing wanted = sources outrunning sinks; add a recurring sink.
  function health(nextPurchasePrice) {
    const ratio = nextPurchasePrice > 0 ? w.money / nextPurchasePrice : 0;
    return { money: w.money, supply: w.supply, demand,
             earned: audit.earned, spent: audit.spent,
             verdict: ratio > 4 ? 'inflating-add-sink'
                    : ratio < 0.25 && audit.sales > 0 ? 'stalling-widen-source'
                    : 'balanced' };
  }

  return { sell, quote, spend, credit, tick, minutesToAfford, health,
           unitPrice, wallet: w, ledger, audit,
           get demand() { return demand; } };
}

// Wiring: economy phase system ticks demand recovery; events are the doors
// other brains use — 'sell-supply' {units, far, specialOrder} ->
// 'sale-complete'/'sale-refused'; 'spend' {amount, label} ->
// 'spend-complete'/'spend-refused'; 'shop-receipt' {total} credits money
// (mall NPC purchases finally pay the player). Wallet IS the blackboard,
// so loot-collect supply and recruit-upkeep money share one truth.
export function wireEconomy(loop, economy) {
  loop.addSystem('economy', 'economy-demand', (dt) => economy.tick(dt));
  loop.on('sell-supply', (ev) => {
    const r = economy.sell(ev.units ?? loop.blackboard.supply ?? 0, ev);
    loop.emit(r.ok ? 'sale-complete' : 'sale-refused', r);
  });
  loop.on('spend', (ev) => {
    const r = economy.spend(ev.amount, ev.label);
    loop.emit(r.ok ? 'spend-complete' : 'spend-refused', r);
  });
  loop.on('shop-receipt', (ev) => {
    if (ev.total > 0) loop.emit('money-credited',
      economy.credit(ev.total, 'shop-receipt'));
  });
  return loop;
}
