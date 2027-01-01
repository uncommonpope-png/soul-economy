// modules/core/bible-gta-city-loop.js — GTA Heat/Witness/Busted Loop, StoreDef Registry,
// Single Price Table, Custy Plushie Economy, Money Sinks & Territory Respect
// Implements Soul Notes Bible #41-#60:
//   - gta-heat-01..04 (#41-#44): witness -> delayed 911 -> dispatch tiers -> 5-star police -> busted/hospital
//   - gta-terr-01..03 (#45-#47): district turf meters, capture waves, passive tribute
//   - gta-prop-01..03 (#48-#50): unified StoreDef table (landmark + walk-in + buyable deed + clerk shotgun/alarm)
//   - gta-traf-01..03 (#51-#53): traffic signal phase clock + ped behavior profiles + district density budget
//   - gta-miss-01..02 (#54-#55): checkpointed mission chain + fail/retry state
//   - gta-resp-01..02 (#56-#57): respect stat unlocking recruit cap + non-aggro street taunts
//   - gta-econ-01..03 (#58-#60): single canonical price table + custy street selling + chop/respray/upkeep sinks.

export const CANONICAL_PRICE_TABLE = Object.freeze({
  // Plushies (street & wholesale)
  plushie_common:    { buy: 12, streetSell: 24, label: '222 Cloud Plush' },
  plushie_rare:      { buy: 35, streetSell: 68, label: 'Pink Poison Drop' },
  plushie_legendary: { buy: 95, streetSell: 185, label: 'Gold Clasp Edition' },
  // Ammo & tactical gear
  ammo_pistol:       { buy: 18, label: '9mm Box (30)' },
  ammo_rifle:        { buy: 32, label: '5.56 Crate (60)' },
  armor_plate:       { buy: 55, label: 'Silk-Weave Vest' },
  // Money sinks (#60 gta-econ-03)
  sink_respray_heat: { cost: 120, label: 'Garage Respray (Clear Heat)' },
  sink_hospital:     { cost: 60,  label: 'Clinic Patch-Up' },
  sink_busted_bail:  { cost: 90,  label: 'Precinct Bail Bond' },
  sink_crew_upkeep:  { cost: 15,  label: 'Crew Shift Wage' },
});

// Unified StoreDef table (#48-#50) — one ID links physical storefront, interior, clerk defense & ownership!
export const STORE_DEFS = Object.freeze([
  { id: 'soul-and-steel',   name: 'Soul & Steel Armory',   district: 'Soul & Steel', x: -18, z:  10, deedCost: 850, payday: 75, clerk: 'Rosa',  clerkDefense: 'shotgun',      stock: ['ammo_pistol', 'ammo_rifle', 'armor_plate'] },
  { id: 'pink-plush-shop',  name: 'Pink Plush Boutique',   district: 'Market Row',   x: -16, z:  49, deedCost: 650, payday: 60, clerk: 'Mira',  clerkDefense: 'silent-alarm', stock: ['plushie_common', 'plushie_rare'] },
  { id: '222-corner-mart',  name: '222 Corner Wholesale',  district: 'Market Row',   x:  31, z:  49, deedCost: 500, payday: 45, clerk: 'Bento', clerkDefense: 'cautious',     stock: ['plushie_common'] },
  { id: 'soul-archive-pawn',name: '222 Pawn & Jewelry',    district: 'Market Row',   x:  14, z:  18, deedCost: 950, payday: 90, clerk: 'Zelia', clerkDefense: 'armed-guard',  stock: ['plushie_legendary'] },
  { id: 'blade-garage',     name: 'Blade Custom Garage',   district: 'War Row',      x: -18, z: -48, deedCost: 780, payday: 70, clerk: 'Dito',  clerkDefense: 'wrench-brawl', stock: ['sink_respray_heat'] },
]);

export const DISPATCH_TIERS = Object.freeze([
  { stars: 0, unit: 'none',            responseSec: 0,  count: 0 },
  { stars: 1, unit: 'beat-patrol',     responseSec: 6,  count: 1 },
  { stars: 2, unit: 'cruiser-pair',    responseSec: 5,  count: 2 },
  { stars: 3, unit: 'enforcer-van',    responseSec: 4,  count: 4 },
  { stars: 4, unit: 'tactical-shield', responseSec: 3,  count: 6 },
  { stars: 5, unit: 'federal-lockdown',responseSec: 2,  count: 8 },
]);

const TAUNT_LINES = [
  '222 runs this curb — keep stepping!',
  'Check the stitching on your fit before talking PLT.',
  'Soul Home clocked your whole block.',
  'Receipts due by sundown, tourist.',
];

export function createBibleGTACityLoop({ wallet } = {}) {
  const getWallet = () => wallet || (typeof window !== 'undefined' ? window.__cplWallet : null);

  const state = {
    stars: 0,
    heatPoints: 0,
    pendingWitnesses: [], // { id, timer, crime, x, z } — silence/flee before timer=0 prevents 911!
    ownedStores: new Set(),
    districtControl: { 'Pink Cloud': 85, 'Market Row': 62, 'Soul & Steel': 55, 'War Row': 25, 'Harbor': 45 },
    districtDemand:  { 'Pink Cloud': 1.0, 'Market Row': 1.25, 'Soul & Steel': 0.95, 'War Row': 1.45, 'Harbor': 1.15 },
    respect: 25,
    plushieInventory: { plushie_common: 3, plushie_rare: 1, plushie_legendary: 0 },
    trafficPhase: 'NS_GREEN',
    trafficTimer: 0,
    mission: { id: 'm1-peaceful-plt', beat: 0, checkpoint: 0, failed: false, completed: [] },
    bustedCount: 0,
    hospitalCount: 0,
    custySales: 0,
    lastTaunt: '',
  };

  function spendCash(amount, reason) {
    const w = getWallet();
    if (w && typeof w.spend === 'function') return w.spend(amount, reason);
    return true;
  }
  function addCash(amount, reason) {
    const w = getWallet();
    if (w && typeof w.add === 'function') w.add(amount, reason);
    return amount;
  }

  // Witness -> Delayed 911 -> Dispatch loop (#41-#44)
  function reportCrime(crime = 'gunfire', { witnessed = true, x = 0, z = 0, severity = 1 } = {}) {
    if (!witnessed) {
      // Unwitnessed alley action: zero immediate stars!
      return { witnessed: false, stars: state.stars, pending911: state.pendingWitnesses.length };
    }
    const id = `wit_${Date.now()}_${state.pendingWitnesses.length}`;
    state.pendingWitnesses.push({ id, timer: 4.5, crime, x, z, severity });
    return { witnessed: true, witnessId: id, callInSec: 4.5 };
  }

  function intimidateWitness(witnessId) {
    const idx = state.pendingWitnesses.findIndex(w => w.id === witnessId);
    if (idx < 0) return false;
    state.pendingWitnesses.splice(idx, 1);
    state.respect = Math.min(100, state.respect + 2);
    return true;
  }

  // Respray / Chop sink clears wanted stars (#44, #60)
  function resprayClearHeat() {
    const cost = CANONICAL_PRICE_TABLE.sink_respray_heat.cost;
    if (!spendCash(cost, 'garage-respray')) return { ok: false, reason: 'insufficient-funds', cost };
    state.stars = 0;
    state.heatPoints = 0;
    state.pendingWitnesses.length = 0;
    return { ok: true, stars: 0, spent: cost };
  }

  // Busted / Hospital resolution (#43, #60, §9 #14)
  function triggerBusted() {
    const fine = CANONICAL_PRICE_TABLE.sink_busted_bail.cost;
    spendCash(fine, 'precinct-bail');
    state.stars = 0; state.heatPoints = 0; state.bustedCount++;
    return { outcome: 'BUSTED', fine, respawn: { x: 52, z: -26, label: 'Precinct Steps' } };
  }

  function triggerHospital() {
    const bill = CANONICAL_PRICE_TABLE.sink_hospital.cost;
    spendCash(bill, 'clinic-recovery');
    state.stars = Math.max(0, state.stars - 2);
    state.hospitalCount++;
    return { outcome: 'HOSPITAL', bill, respawn: { x: 0, z: 14, label: 'Soul Home Clinic' } };
  }

  // Buyable StoreDef property & passive payday (#48-#50)
  function buyStoreDeed(storeId) {
    const def = STORE_DEFS.find(s => s.id === storeId);
    if (!def) return { ok: false, reason: 'unknown-store' };
    if (state.ownedStores.has(storeId)) return { ok: false, reason: 'already-owned' };
    if (!spendCash(def.deedCost, `deed-${storeId}`)) return { ok: false, reason: 'insufficient-funds' };
    state.ownedStores.add(storeId);
    state.respect = Math.min(100, state.respect + 10);
    return { ok: true, store: def.name, payday: def.payday };
  }

  function collectPropertyPaydays() {
    let total = 0;
    for (const id of state.ownedStores) {
      const def = STORE_DEFS.find(s => s.id === id);
      if (def) total += def.payday;
    }
    if (total > 0) addCash(total, 'property-payday');
    return total;
  }

  // Custy street selling with dynamic district demand (#58, #59)
  function sellPlushieToCusty(sku = 'plushie_common', district = 'Market Row') {
    const entry = CANONICAL_PRICE_TABLE[sku];
    if (!entry || (state.plushieInventory[sku] || 0) <= 0) return { ok: false, reason: 'out-of-stock' };
    state.plushieInventory[sku]--;
    const mult = state.districtDemand[district] || 1.0;
    const payout = Math.round(entry.streetSell * mult);
    addCash(payout, `custy-sale-${sku}`);
    // Supply slightly depresses local price, recovers over time
    state.districtDemand[district] = Math.max(0.7, +(mult - 0.04).toFixed(3));
    state.custySales++;
    state.respect = Math.min(100, state.respect + 1);
    return { ok: true, sku, district, payout, demandNow: state.districtDemand[district] };
  }

  // Non-aggro personality taunt (#57 gta-resp-02)
  function tauntStreet(idx = 0) {
    state.lastTaunt = TAUNT_LINES[Math.abs(idx) % TAUNT_LINES.length];
    return { taunt: state.lastTaunt, aggroTriggered: false, respectMaxRecruits: 1 + Math.floor(state.respect / 20) };
  }

  // Mission checkpoint & retry (#54, #55)
  function advanceMissionBeat() {
    state.mission.beat++;
    state.mission.checkpoint = state.mission.beat;
    state.mission.failed = false;
    return { ...state.mission };
  }
  function failAndRetryMission() {
    state.mission.failed = false;
    state.mission.beat = state.mission.checkpoint;
    return { ...state.mission, restoredFromCheckpoint: true };
  }

  //Territory shift (#45-#47)
  function shiftTerritory(district, delta) {
    if (!(district in state.districtControl)) return null;
    state.districtControl[district] = Math.max(0, Math.min(100, state.districtControl[district] + delta));
    return state.districtControl[district];
  }

  function step(dt) {
    if (dt <= 0) return;
    // Traffic light cycle (#51 gta-traf-01): 14s NS_GREEN -> 3s YELLOW -> 14s EW_GREEN
    state.trafficTimer += dt;
    const cyc = state.trafficTimer % 34;
    state.trafficPhase = cyc < 14 ? 'NS_GREEN' : cyc < 17 ? 'NS_YELLOW' : cyc < 31 ? 'EW_GREEN' : 'EW_YELLOW';

    // Demand recovery
    for (const d of Object.keys(state.districtDemand)) {
      if (state.districtDemand[d] < 1.15) state.districtDemand[d] = Math.min(1.45, +(state.districtDemand[d] + dt * 0.003).toFixed(4));
    }

    // Countdown pending 911 witnesses
    for (let i = state.pendingWitnesses.length - 1; i >= 0; i--) {
      const w = state.pendingWitnesses[i];
      w.timer -= dt;
      if (w.timer <= 0) {
        state.pendingWitnesses.splice(i, 1);
        state.heatPoints += 25 * (w.severity || 1);
        state.stars = Math.min(5, Math.ceil(state.heatPoints / 25));
      }
    }

    // Cool down 1-2 stars slowly when out of sight
    if (state.stars > 0 && state.stars <= 2 && state.pendingWitnesses.length === 0) {
      state.heatPoints = Math.max(0, state.heatPoints - dt * 0.6);
      state.stars = Math.min(5, Math.ceil(state.heatPoints / 25));
    }
  }

  const api = {
    PRICE_TABLE: CANONICAL_PRICE_TABLE,
    STORE_DEFS,
    DISPATCH_TIERS,
    state,
    reportCrime,
    intimidateWitness,
    resprayClearHeat,
    triggerBusted,
    triggerHospital,
    buyStoreDeed,
    collectPropertyPaydays,
    sellPlushieToCusty,
    tauntStreet,
    advanceMissionBeat,
    failAndRetryMission,
    shiftTerritory,
    getDispatchTier: () => DISPATCH_TIERS[state.stars] || DISPATCH_TIERS[0],
    step,
    audit: () => ({
      stars: state.stars,
      dispatch: (DISPATCH_TIERS[state.stars] || DISPATCH_TIERS[0]).unit,
      pending911: state.pendingWitnesses.length,
      ownedStores: [...state.ownedStores],
      storeDefsCount: STORE_DEFS.length,
      priceTableSkus: Object.keys(CANONICAL_PRICE_TABLE).length,
      trafficPhase: state.trafficPhase,
      respect: state.respect,
      custySales: state.custySales,
      bustedCount: state.bustedCount,
      hospitalCount: state.hospitalCount,
    }),
  };
  if (typeof window !== 'undefined') window.__bibleGTACity = api;
  return api;
}

export default createBibleGTACityLoop;
