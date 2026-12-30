// Pink Cloud Market — robbery risk on leaving the supply store loaded.
// Pope: supply store for plushie warehouses, leaving = rob risk.
// Pure data + injectable RNG (deterministic in tests). Host/npc teams
// spawn the robbers from the returned event; this module never moves NPCs.
// Event shape: {type:'supply-robbery', storeId, cargoValue, stolenValue,
//   stolenLoads, chance, heatGain, witnesses} — heat team adds heatGain,
//   npc team sends `robbers` count. Safe: home block / no cargo / escorted.

export const ROBBERY_VERSION = 1;

// Chance 0..0.85. Value is the driver: a full warehouse load is a target,
// a thread crate is not. Heat + night + rival block raise it; guards and
// escort lower it. ctx: {cargoValue, heat(0..5), night, rivalBlock,
// guards, escorted, safeZone}
export function robberyChance(ctx = {}) {
  const value = Math.max(0, ctx.cargoValue || 0);
  if (value <= 0 || ctx.safeZone) return 0;
  let p = 0.04 + Math.min(0.46, value / 4000);       // $1500 load ≈ 0.42 base
  p += (ctx.heat || 0) * 0.03;
  if (ctx.night) p += 0.08;
  if (ctx.rivalBlock) p += 0.12;
  p -= Math.min(0.24, (ctx.guards || 0) * 0.08);
  if (ctx.escorted) p -= 0.15;
  return Math.round(Math.max(0, Math.min(0.85, p)) * 1000) / 1000;
}

// Roll on exit. buyer.cargo {value,units,loads[]} from shelves.js.
// rng: () => 0..1. On a hit, robbers take a cut of the cargo value
// (loads trimmed from the back); buyer keeps the rest if they run/fight
// is the host's call — pass resist:0..1 to shrink the cut.
export function rollExitRobbery(buyer, ctx = {}, rng = Math.random) {
  const cargo = buyer.cargo || { value: 0, units: 0, loads: [] };
  const chance = robberyChance({ ...ctx, cargoValue: cargo.value });
  const base = { type: 'supply-robbery', storeId: ctx.storeId || 'supply-store',
    chance, cargoValue: cargo.value, robbed: false, stolenValue: 0,
    stolenLoads: [], heatGain: 0, robbers: 0 };
  if (chance === 0 || rng() >= chance) return base;
  const cut = Math.max(0.1, 0.7 - Math.min(0.6, ctx.resist || 0));
  let steal = Math.round(cargo.value * cut);
  const stolenLoads = [];
  while (steal > 0 && cargo.loads.length) {
    const load = cargo.loads[cargo.loads.length - 1];
    const take = Math.min(load.value, steal);
    stolenLoads.push({ ...load, value: take });
    load.value -= take; steal -= take;
    if (load.value <= 0) cargo.loads.pop();
  }
  const stolenValue = stolenLoads.reduce((a, l) => a + l.value, 0);
  cargo.value = Math.max(0, cargo.value - stolenValue);
  cargo.units = Math.max(0, cargo.units - Math.round(cargo.units * cut));
  return { ...base, robbed: true, stolenValue, stolenLoads,
    cargoLeft: cargo.value, heatGain: 1,
    robbers: cargo.value + stolenValue >= 1200 ? 3 : 2 };
}

// Deliver cargo to a warehouse: clears risk, returns what arrived.
// Supply team hook receives {team:'supply', delivered:{...}} via callback.
export function deliverCargo(buyer, onDeliver) {
  const cargo = buyer.cargo || { value: 0, units: 0, loads: [] };
  const delivered = { value: cargo.value, units: cargo.units, loads: [...cargo.loads] };
  buyer.cargo = { value: 0, units: 0, loads: [] };
  if (typeof onDeliver === 'function' && delivered.units > 0) {
    try { onDeliver({ team: 'supply', delivered }); } catch { /* host's problem */ }
  }
  return delivered;
}
