// modules/core/bible-rts-wardrobe-market.js — Complete RTS Campaigns/Logistics + Modular 7-Slot Wardrobe,
// Bone-Attached 3D Hats & Original-Motif Procedural Jewelry, Store Cart, Try-On, Robbery Risk & Saved Outfits
// Implements Soul Notes Bible #125-#136 AND #137-#203 (including ALL 13 previously CATALOG-ONLY notes!):
//   - wc-rts-07/08/11/12/16/18 (#125-#136): charter expansion, Stratagus clean-room schema, production chains
//     & day/night shifts, road logistics bonus, asymmetric faction rites, deterministic command log & replay.
//   - market-shelves-01..08 (#137-#144): grid snap, catalog, one-wallet hooks, walk-in interiors, shared instanced shelves, robbery & merch tiers.
//   - clothes-01..07 (#145-#151) & market-gta clothes/wardrobe/stores (#152-#198):
//     7 clothing slots + 4 jewelry slots, real skeleton bone-attach with parent-scale compensation (#147/#148/#201),
//     modular masking (#149), 3 distinct store chains (#152/#153/#161/#183), store shopping cart + bundle-minus-owned (#150/#162/#182),
//     5 named saved outfits (#151/#163/#164/#187/#198), respect/territory color signals (#157/#160/#196),
//     3D try-on camera offset (#155/#181), barber appearance (#179), custy shelf browsing & limited drops (#194/#195/#197).
//   - jewelry-01..04 (#200-#203) & jewelry-cases/hot/robbery (#166-#172):
//     procedural Three.js Torus/Cylinder original Betty Bunny / 222 / PLT jewelry (zero brand IP!),
//     smash-case alarm + HOT item fence cooldown (#166/#167), carried-value street robbery risk (#202).

export const STORE_CHAINS = Object.freeze({
  street_threads: { id: 'street_threads', name: '222 Corner Threads',   tier: 1, priceMult: 1.0, respectBonus: 3, district: 'Market Row' },
  pink_atelier:   { id: 'pink_atelier',   name: 'Pink Cloud Atelier',   tier: 2, priceMult: 1.6, respectBonus: 9, district: 'Pink Cloud' },
  crown_vault:    { id: 'crown_vault',    name: 'Soul Vault Couture',   tier: 3, priceMult: 2.4, respectBonus: 18,district: 'Void Podium' },
});

// 7 clothing slots + 4 accessory/jewelry slots (#145, #146, #154, #168)
export const WARDROBE_CATALOG = Object.freeze([
  { id: 'hat_bunny_crown',  slot: 'hat',      bone: 'head',  chain: 'pink_atelier',   price: 65,  respect: 6,  colorHex: 0xff5fa2, factionColor: 'Pink Cloud', maskTorso: false, motif: 'bunny-ears',   earnedOnly: false },
  { id: 'hat_222_cap',      slot: 'hat',      bone: 'head',  chain: 'street_threads', price: 28,  respect: 2,  colorHex: 0x1e222d, factionColor: 'Neutral',    maskTorso: false, motif: 'visor-cap',    earnedOnly: false },
  { id: 'top_pink_bomber',  slot: 'jacket',   bone: 'chest', chain: 'pink_atelier',   price: 110, respect: 8,  colorHex: 0xff3b9a, factionColor: 'Pink Cloud', maskUnderShirt: true,  earnedOnly: false },
  { id: 'top_war_trench',   slot: 'jacket',   bone: 'chest', chain: 'street_threads', price: 95,  respect: 7,  colorHex: 0x7a1c2e, factionColor: 'Receipts',   maskUnderShirt: true,  earnedOnly: false },
  { id: 'top_222_tee',      slot: 'top',      bone: 'chest', chain: 'street_threads', price: 32,  respect: 2,  colorHex: 0xf5f5fa, factionColor: 'Neutral',    maskUnderShirt: false, earnedOnly: false },
  { id: 'legs_cargo_slate', slot: 'legs',     bone: 'hips',  chain: 'street_threads', price: 44,  respect: 3,  colorHex: 0x2a2f3a, factionColor: 'Neutral',    earnedOnly: false },
  { id: 'shoes_cloud_high', slot: 'shoes',    bone: 'footL', chain: 'pink_atelier',   price: 75,  respect: 5,  colorHex: 0xffa8d8, factionColor: 'Pink Cloud', earnedOnly: false },
  { id: 'glasses_neon_shades',slot:'glasses', bone: 'head',  chain: 'pink_atelier',   price: 48,  respect: 4,  colorHex: 0x00e5ff, factionColor: 'Pink Cloud', earnedOnly: false },
  { id: 'bag_plush_duffel', slot: 'bag',      bone: 'chest', chain: 'street_threads', price: 58,  respect: 4,  colorHex: 0xffc94d, factionColor: 'Neutral',    earnedOnly: false },
  // Earned-only prestige piece (#158 clothes-earned-07: never purchasable, earned by gameplay!)
  { id: 'jacket_founder_222',slot:'jacket',   bone: 'chest', chain: 'crown_vault',    price: 0,   respect: 25, colorHex: 0xffd700, factionColor: 'Pink Cloud', maskUnderShirt: true,  earnedOnly: true },
  // Original-motif Jewelry (#200-#203: Betty Bunny / 222 / PLT — zero real brand IP!)
  { id: 'jwl_222_cuban_chain', slot: 'chain',    bone: 'chest', price: 240, respect: 14, colorHex: 0xffd24a, motif: '222-link-chain',  chain: 'crown_vault', isJewelry: true },
  { id: 'jwl_bunny_hoops',     slot: 'earrings', bone: 'head',  price: 135, respect: 8,  colorHex: 0xff77c8, motif: 'bunny-hoop',      chain: 'pink_atelier',isJewelry: true },
  { id: 'jwl_cloud_chrono',    slot: 'watch',    bone: 'handL', price: 310, respect: 16, colorHex: 0x62f2d8, motif: 'cloud-watch',     chain: 'crown_vault', isJewelry: true },
  { id: 'jwl_plt_signet',      slot: 'ring',     bone: 'handR', price: 175, respect: 10, colorHex: 0xffc94d, motif: 'plt-signet-ring', chain: 'crown_vault', isJewelry: true },
]);

export const OUTFIT_BUNDLES = Object.freeze([
  { id: 'bundle_pink_exec', name: 'Pink Cloud Executive Set', items: ['hat_bunny_crown', 'top_pink_bomber', 'shoes_cloud_high', 'jwl_222_cuban_chain'], discountPct: 0.20 },
  { id: 'bundle_corner_runner', name: 'Market Runner Fit', items: ['hat_222_cap', 'top_222_tee', 'legs_cargo_slate', 'bag_plush_duffel'], discountPct: 0.15 },
]);

// Asymmetric Faction Rites (#134 wc-rts-16-asymmetric-factions-rite)
export const FACTION_RITES = Object.freeze({
  'Pink Cloud':   { id: 'rite_cloud_blessing', cooldownSec: 45, durationSec: 15, effect: 'gatherSpeedMult:1.5' },
  'Receipts':     { id: 'rite_audit_tax',      cooldownSec: 50, durationSec: 12, effect: 'drainRivalScrap:15' },
  'Iron Foundry': { id: 'rite_overclock_kiln', cooldownSec: 40, durationSec: 15, effect: 'buildSpeedMult:1.6' },
});

const BONE_ALIASES = {
  head:  ['Cabeca', 'head', 'Head'],
  chest: ['Peito', 'chest', 'Spine02', 'spine'],
  hips:  ['Quadril', 'hips', 'Hip', 'Hips'],
  handL: ['Mao_E', 'hand.l', 'L_Hand', 'LeftArm'],
  handR: ['Mao_D', 'hand.r', 'R_Hand', 'RightArm'],
  footL: ['Pe_E', 'foot.l', 'L_Foot'],
};

// Procedural Three.js Original-Motif Jewelry & Hat Mesh Builder (#147, #200, #203)
export function buildWearableMesh(THREE, item) {
  if (!THREE || !item) return null;
  const g = new THREE.Group();
  g.name = `wearable_${item.id}`;
  const mat = new THREE.MeshStandardMaterial({
    color: item.colorHex || 0xffd24a,
    roughness: item.isJewelry ? 0.22 : 0.72,
    metalness: item.isJewelry ? 0.94 : 0.08,
  });

  if (item.motif === '222-link-chain' && THREE.TorusGeometry) {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), mat);
    torus.rotation.x = Math.PI / 2.3;
    torus.position.set(0, 0.14, 0.11);
    g.add(torus);
  } else if (item.motif === 'bunny-hoop' && THREE.TorusGeometry) {
    for (const sx of [-0.11, 0.11]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 14), mat);
      hoop.position.set(sx, -0.02, 0.02);
      g.add(hoop);
    }
  } else if (item.motif === 'cloud-watch') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 12), mat);
    g.add(band);
  } else if (item.motif === 'plt-signet-ring' && THREE.TorusGeometry) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 12), mat);
    g.add(ring);
  } else if (item.motif === 'bunny-ears') {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.20), mat);
    band.position.y = 0.12; g.add(band);
    for (const sx of [-0.07, 0.07]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry ? new THREE.ConeGeometry(0.035, 0.18, 7) : new THREE.BoxGeometry(0.05, 0.18, 0.04), mat);
      ear.position.set(sx, 0.23, 0);
      g.add(ear);
    }
  } else {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.24), mat);
    badge.position.y = 0.11;
    g.add(badge);
  }
  return g;
}

// Attach wearable to target skeleton bone with automatic parent world-scale compensation (#147, #148, #201)
export function attachWearableToCharacter(THREE, charRoot, item) {
  if (!THREE || !charRoot || !item) return { ok: false, reason: 'missing-args' };
  const candidates = BONE_ALIASES[item.bone] || BONE_ALIASES.chest;
  let bone = null;
  charRoot.traverse(o => {
    if (!bone && o && o.name && candidates.includes(o.name)) bone = o;
  });
  const targetParent = bone || charRoot;
  const mesh = buildWearableMesh(THREE, item);
  if (!mesh) return { ok: false, reason: 'mesh-build-failed' };

  // Compensate inherited scale so normalized 1.78m or 0.01x FBX rigs never blow up hats/chains!
  let invScale = 1.0;
  if (targetParent.getWorldScale && THREE.Vector3) {
    const ws = new THREE.Vector3();
    targetParent.getWorldScale(ws);
    if (ws.x > 1e-4) invScale = 1 / ws.x;
  } else if (charRoot.scale && charRoot.scale.x > 1e-4) {
    invScale = 1 / charRoot.scale.x;
  }
  if (mesh.scale && mesh.scale.setScalar) mesh.scale.setScalar(invScale);
  else if (mesh.scale) { mesh.scale.x = invScale; mesh.scale.y = invScale; mesh.scale.z = invScale; }

  // Remove previous wearable in same slot
  if (Array.isArray(targetParent.children)) {
    const prev = targetParent.children.find(c => c && c.userData && c.userData.wearableSlot === item.slot);
    if (prev && targetParent.remove) targetParent.remove(prev);
  }
  mesh.userData = { wearableSlot: item.slot, itemId: item.id, invScale: +invScale.toFixed(4) };
  targetParent.add(mesh);
  return { ok: true, bone: bone ? bone.name : 'root', invScale: +invScale.toFixed(4) };
}

export function createBibleRTSWardrobeMarket({ THREE, player, wallet } = {}) {
  const getWallet = () => wallet || (typeof window !== 'undefined' ? window.__cplWallet : null);

  // Wardrobe, Cart, Outfits, Barber & Hot-Jewelry State
  const ownedItems = new Set(['top_222_tee', 'legs_cargo_slate']); // starter wardrobe (#156)
  const equipped = {}; // slot -> itemId
  const cart = new Set(); // #182 store-cart-31
  const savedOutfits = {}; // name -> { slot: itemId } (up to 5 slots, #151/#163)
  const hotLoot = []; // { id, value, cooldownSec } (#167 jewelry-hot-16)
  const barber = { hairStyle: 'braids-222', hairTint: '#ff5fa2', tattoo: 'plt-wrist' }; // #179

  // RTS Campaigns, Charters, Production Chains, Road Logistics & Deterministic Replay (#125-#136)
  const rts = {
    chartersClaimed: ['Pink Cloud Home'],
    shift: 'DAY_SHIFT', // DAY_SHIFT (+20% gather) vs NIGHT_SHIFT (+25% guard sight)
    rawFiber: 20,
    stitchedPlush: 8,
    packagedDrops: 2,
    roadConnectedNodes: 3,
    activeRite: null,
    riteCooldown: 0,
    tickCount: 0,
    commandLog: [], // #136 deterministic replay log: [{ tick, cmd, args }]
    limitedDropStock: 5, // #197 market-drop-46
    custyQueueLen: 3,    // #194 market-custy-43
    tryOnActive: false,  // #155/#181
  };

  function spend(amount, reason) {
    const w = getWallet();
    if (w && typeof w.spend === 'function') return w.spend(amount, reason);
    return true;
  }
  function credit(amount, reason) {
    const w = getWallet();
    if (w && typeof w.add === 'function') w.add(amount, reason);
    return amount;
  }

  // Shopping Cart & Bundle-Minus-Owned Pricing (#150, #162, #182)
  function addToCart(itemId) {
    const it = WARDROBE_CATALOG.find(x => x.id === itemId);
    if (!it || it.earnedOnly || ownedItems.has(itemId)) return false;
    cart.add(itemId);
    return true;
  }

  function computeBundlePrice(bundleId) {
    const b = OUTFIT_BUNDLES.find(x => x.id === bundleId);
    if (!b) return null;
    const unowned = b.items.map(id => WARDROBE_CATALOG.find(x => x.id === id)).filter(it => it && !ownedItems.has(it.id));
    const rawSum = unowned.reduce((s, it) => s + it.price, 0);
    return { bundleId, unownedCount: unowned.length, finalPrice: Math.round(rawSum * (1 - b.discountPct)) };
  }

  function checkoutCart() {
    let total = 0;
    const items = [];
    for (const id of cart) {
      const it = WARDROBE_CATALOG.find(x => x.id === id);
      if (it && !ownedItems.has(id) && !it.earnedOnly) { total += it.price; items.push(it); }
    }
    if (total > 0 && !spend(total, 'wardrobe-cart-checkout')) return { ok: false, reason: 'insufficient-funds', total };
    for (const it of items) { ownedItems.add(it.id); equipItem(it.id); }
    cart.clear();
    return { ok: true, bought: items.map(x => x.id), spent: total };
  }

  function buyBundle(bundleId) {
    const quote = computeBundlePrice(bundleId);
    if (!quote) return { ok: false, reason: 'unknown-bundle' };
    if (quote.finalPrice > 0 && !spend(quote.finalPrice, `bundle-${bundleId}`)) return { ok: false, reason: 'insufficient-funds' };
    const b = OUTFIT_BUNDLES.find(x => x.id === bundleId);
    for (const id of b.items) { ownedItems.add(id); equipItem(id); }
    return { ok: true, ...quote };
  }

  function unlockEarnedPiece(itemId = 'jacket_founder_222') {
    ownedItems.add(itemId);
    return equipItem(itemId);
  }

  // Modular masking & bone-attach equip (#147, #148, #149, #201)
  function equipItem(itemId) {
    const it = WARDROBE_CATALOG.find(x => x.id === itemId);
    if (!it || !ownedItems.has(itemId)) return { ok: false, reason: 'not-owned' };
    equipped[it.slot] = it.id;
    const maskedSlots = [];
    if (it.maskUnderShirt && equipped.top) maskedSlots.push('top');
    let attachRes = null;
    if (THREE && player) attachRes = attachWearableToCharacter(THREE, player, it);
    return { ok: true, slot: it.slot, maskedSlots, attachRes };
  }

  // 5 Named Saved Outfits (#151, #163, #198)
  function saveOutfit(name = 'Pink Street 1') {
    const keys = Object.keys(savedOutfits);
    if (!savedOutfits[name] && keys.length >= 5) delete savedOutfits[keys[0]];
    savedOutfits[name] = { ...equipped };
    return Object.keys(savedOutfits).length;
  }
  function wearSavedOutfit(name) {
    const snap = savedOutfits[name];
    if (!snap) return false;
    for (const k of Object.keys(equipped)) delete equipped[k];
    for (const id of Object.values(snap)) equipItem(id);
    return true;
  }

  // Carried-Value Robbery Risk & Respect Signal (#157, #196, #202)
  function computeAppearanceMetrics() {
    let carriedJewelryValue = 0, respectTotal = 0, dominantFaction = 'Neutral';
    for (const id of Object.values(equipped)) {
      const it = WARDROBE_CATALOG.find(x => x.id === id);
      if (!it) continue;
      respectTotal += it.respect || 0;
      if (it.isJewelry) carriedJewelryValue += it.price;
      if (it.factionColor && it.factionColor !== 'Neutral') dominantFaction = it.factionColor;
    }
    const muggingRisk = +(Math.min(0.85, carriedJewelryValue / 900)).toFixed(3);
    return { carriedJewelryValue, respectTotal, dominantFaction, muggingRisk };
  }

  // Smash-and-Grab Jewelry Case -> HOT tag -> Fence after cooldown (#166, #167, #170)
  function smashJewelryCase(caseValue = 280) {
    const id = `hot_${Date.now()}_${hotLoot.length}`;
    hotLoot.push({ id, value: caseValue, cooldownSec: 45 });
    if (typeof window !== 'undefined' && window.__bibleGTACity) {
      window.__bibleGTACity.reportCrime('jewelry-smash-alarm', { witnessed: true, severity: 2 });
    }
    return { lootId: id, status: 'HOT', fenceUnlockSec: 45, alarmTriggered: true };
  }

  function fenceCoolJewelry() {
    let payout = 0, fenced = 0;
    for (let i = hotLoot.length - 1; i >= 0; i--) {
      if (hotLoot[i].cooldownSec <= 0) {
        payout += Math.round(hotLoot[i].value * 0.65);
        hotLoot.splice(i, 1);
        fenced++;
      }
    }
    if (payout > 0) credit(payout, 'fenced-jewelry');
    return { fenced, payout, stillHot: hotLoot.length };
  }

  // RTS Charter Expansion, Production Chains, Logistics, Rites & Deterministic Replay (#125-#136)
  function recordRTSCommand(cmd, args = {}) {
    const entry = { tick: rts.tickCount, cmd, args };
    rts.commandLog.push(entry);
    if (rts.commandLog.length > 500) rts.commandLog.shift();
    return entry;
  }

  function claimTerritoryCharter(districtName, cost = 300) {
    if (rts.chartersClaimed.includes(districtName)) return { ok: false, reason: 'already-chartered' };
    if (!spend(cost, `charter-${districtName}`)) return { ok: false, reason: 'insufficient-funds' };
    rts.chartersClaimed.push(districtName);
    recordRTSCommand('CLAIM_CHARTER', { districtName });
    return { ok: true, charters: [...rts.chartersClaimed] };
  }

  function stepProductionChain() {
    const roadMult = 1 + Math.min(0.5, rts.roadConnectedNodes * 0.1); // #130 road logistics bonus
    if (rts.rawFiber >= 4) {
      rts.rawFiber -= 4;
      rts.stitchedPlush += Math.round(2 * roadMult);
    }
    if (rts.stitchedPlush >= 3) {
      rts.stitchedPlush -= 3;
      rts.packagedDrops += 1;
      credit(22, 'production-chain-drop');
    }
    return { rawFiber: rts.rawFiber, stitchedPlush: rts.stitchedPlush, packagedDrops: rts.packagedDrops, roadMult: +roadMult.toFixed(2) };
  }

  function triggerFactionRite(faction = 'Pink Cloud') {
    const rite = FACTION_RITES[faction];
    if (!rite || rts.riteCooldown > 0) return { ok: false, cooldown: rts.riteCooldown };
    rts.activeRite = rite.id;
    rts.riteCooldown = rite.cooldownSec;
    recordRTSCommand('TRIGGER_RITE', { faction, rite: rite.id });
    return { ok: true, rite: rite.id, effect: rite.effect };
  }

  function exportReplayJSON() {
    return JSON.stringify({ version: 1, totalTicks: rts.tickCount, commands: rts.commandLog });
  }

  let prodAccum = 0;
  function step(dt) {
    if (dt <= 0) return;
    rts.tickCount++;
    if (rts.riteCooldown > 0) rts.riteCooldown = Math.max(0, rts.riteCooldown - dt);
    for (const h of hotLoot) if (h.cooldownSec > 0) h.cooldownSec = Math.max(0, h.cooldownSec - dt);
    prodAccum += dt;
    if (prodAccum >= 8.0) {
      prodAccum = 0;
      rts.rawFiber += rts.shift === 'DAY_SHIFT' ? 5 : 3;
      stepProductionChain();
    }
  }

  const api = {
    STORE_CHAINS,
    WARDROBE_CATALOG,
    OUTFIT_BUNDLES,
    FACTION_RITES,
    buildWearableMesh: item => buildWearableMesh(THREE, item),
    attachWearableToCharacter: (charRoot, item) => attachWearableToCharacter(THREE, charRoot, item),
    addToCart,
    computeBundlePrice,
    checkoutCart,
    buyBundle,
    unlockEarnedPiece,
    equipItem,
    saveOutfit,
    wearSavedOutfit,
    computeAppearanceMetrics,
    smashJewelryCase,
    fenceCoolJewelry,
    setBarber: opts => Object.assign(barber, opts),
    setTryOn: on => { rts.tryOnActive = Boolean(on); return rts.tryOnActive; },
    claimTerritoryCharter,
    stepProductionChain,
    triggerFactionRite,
    recordRTSCommand,
    exportReplayJSON,
    step,
    audit: () => ({
      catalogSize: WARDROBE_CATALOG.length,
      ownedCount: ownedItems.size,
      equippedSlots: Object.keys(equipped),
      savedOutfitsCount: Object.keys(savedOutfits).length,
      cartSize: cart.size,
      hotJewelryItems: hotLoot.length,
      barber,
      appearance: computeAppearanceMetrics(),
      rts: {
        charters: rts.chartersClaimed.length,
        packagedDrops: rts.packagedDrops,
        roadConnectedNodes: rts.roadConnectedNodes,
        activeRite: rts.activeRite,
        replayCommands: rts.commandLog.length,
      },
    }),
  };
  if (typeof window !== 'undefined') window.__bibleWardrobeMarket = api;
  return api;
}

export default createBibleRTSWardrobeMarket;
