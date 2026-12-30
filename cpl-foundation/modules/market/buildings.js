// Pink Cloud Market — building definitions + layouts + walk-in zones.
// Def shape is creator/catalog.js-compatible ({id,name,glyph,category,cost,
// upkeep,income,footprint,height,shape,palette,capacity,buildSeconds,
// description}) so grid.js canPlace/placeBuilding + placement.js accept
// these defs unchanged. Extra market fields: storeKind, doorSide, layout.
// Local coords: origin building center, x east, z south, front = doorSide.
// Zones/colliders are plain data; host game owns movement + popups.

export const BUILDINGS_VERSION = 1;

const def = (d) => Object.freeze(d);
export const MARKET_BUILDINGS = [
  def({ id: 'phone-store', name: 'Bapple Phone Store', glyph: 'PHN', category: 'Market',
    cost: 2600, upkeep: 55, income: 240, footprint: { w: 12, d: 9 }, height: 6,
    shape: 'store', palette: [0xffe3ee, 0x8e2a56, 0x22d3ee], capacity: 16, buildSeconds: 45,
    storeKind: 'phone', doorSide: 'south',
    description: 'Buy and swap character phones — Bapple, Soulsung, PLT 222. Trade-ins at the counter.' }),
  def({ id: 'clothes-store', name: 'Pink Cloud Clothes', glyph: 'FIT', category: 'Market',
    cost: 2200, upkeep: 45, income: 200, footprint: { w: 12, d: 9 }, height: 6,
    shape: 'store', palette: [0xf7d9c4, 0xb3543f, 0xff5fa2], capacity: 20, buildSeconds: 40,
    storeKind: 'clothes', doorSide: 'south',
    description: 'Outfits for the eight. Racks clean, fits on the character.' }),
  def({ id: 'merch-store', name: 'Betty Plush Merch', glyph: 'MRCH', category: 'Market',
    cost: 2400, upkeep: 50, income: 260, footprint: { w: 12, d: 9 }, height: 6,
    shape: 'store', palette: [0xffe3ee, 0x7a4a63, 0xff2e88], capacity: 24, buildSeconds: 40,
    storeKind: 'merch', doorSide: 'east',
    description: 'Keychains, plushies, purses, book bags on clean shelves. Real products, game cash.' }),
  def({ id: 'jewelry-store', name: '222 Jewelry', glyph: 'ICE', category: 'Market',
    cost: 3800, upkeep: 85, income: 320, footprint: { w: 10, d: 8 }, height: 6,
    shape: 'store', palette: [0x2b2135, 0x171021, 0xf5c542], capacity: 10, buildSeconds: 55,
    storeKind: 'jewelry', doorSide: 'west',
    description: 'Chains, pendants, pink ice. Glass cases, respect on the neck.' }),
  def({ id: 'supply-store', name: 'Plushie Supply Warehouse Store', glyph: 'SUP', category: 'Market',
    cost: 3000, upkeep: 60, income: 180, footprint: { w: 18, d: 7 }, height: 7,
    shape: 'warehouse', palette: [0xb8b0a4, 0x5c564c, 0xf5c542], capacity: 30, buildSeconds: 60,
    storeKind: 'supply', doorSide: 'north',
    description: 'Fabric, stuffing, thread for the plushie warehouses. Leaving loaded? Somebody might rob you.' }),
];
export const MARKET_BY_ID = Object.freeze(
  Object.fromEntries(MARKET_BUILDINGS.map(b => [b.id, b])));
export const MARKET_BY_KIND = Object.freeze(
  Object.fromEntries(MARKET_BUILDINGS.map(b => [b.storeKind, b])));

// Market block: all five on ONE 28x28 creator-grid slab (next block over),
// block-local centers. Verified non-overlapping + inside slab by tests.
export const MARKET_BLOCK_LAYOUT = Object.freeze([
  { buildingId: 'phone-store',   x: -7.5, z: -9,   rot: 0 },
  { buildingId: 'clothes-store', x: 7.5,  z: -9,   rot: 0 },
  { buildingId: 'merch-store',   x: -7.5, z: 1.5,  rot: 0 },
  { buildingId: 'jewelry-store', x: 8,    z: 1,    rot: 0 },
  { buildingId: 'supply-store',  x: 0,    z: 10,   rot: 0 },
]);

// Interior layout in building-local coords. Shelf units line walls +
// gondolas; every aisle >= 1.6 wide; door swing + checkout kept clear.
// unit: {id,x,z,rotY(deg, facing),cols,levels,kind:'wall'|'gondola'|'case'|'rack'|'pallet'}
export function interiorLayout(def) {
  const hw = def.footprint.w / 2, hd = def.footprint.d / 2;
  const units = [];
  const wall = (id, x, z, rotY, cols) =>
    units.push({ id, x, z, rotY, cols, levels: 3, kind: def.storeKind === 'jewelry' ? 'case' : 'wall' });
  // back wall (opposite door gets most shelves; door wall stays clear)
  if (def.doorSide !== 'north') wall('back', 0, -hd + 0.45, 0, Math.floor(def.footprint.w / 1.2));
  if (def.doorSide !== 'south') wall('front', 0, hd - 0.45, 180, Math.floor(def.footprint.w / 1.2));
  if (def.doorSide !== 'west') wall('west', -hw + 0.45, 0, 90, Math.floor(def.footprint.d / 1.2));
  if (def.doorSide !== 'east') wall('east', hw - 0.45, 0, -90, Math.floor(def.footprint.d / 1.2));
  // gondolas / racks / pallets in the middle, clean rows
  const midKind = def.storeKind === 'clothes' ? 'rack'
    : def.storeKind === 'supply' ? 'pallet' : 'gondola';
  const rows = def.footprint.w >= 16 ? 3 : 2;
  for (let r = 0; r < rows; r++) {
    const x = rows === 1 ? 0 : -hw / 2 + r * (hw / (rows - 1 || 1));
    units.push({ id: 'mid-' + r, x: Math.round(x * 10) / 10, z: 0, rotY: 0,
      cols: Math.max(3, Math.floor(def.footprint.d / 1.2) - 2), levels: 2, kind: midKind, alongZ: true });
  }
  const door = doorPoint(def);
  return {
    buildingId: def.id, storeKind: def.storeKind,
    floor: { w: def.footprint.w, d: def.footprint.d },
    door, // {x,z,side} local, on the wall line
    checkout: { x: door.x * 0.72, z: door.z * 0.72, hw: 1.1, hd: 0.45 },
    clerkSpot: { x: door.x * 0.72, z: door.z * 0.88 },
    units,
    zones: zonesFor(def),
  };
}

export function doorPoint(def) {
  const hw = def.footprint.w / 2, hd = def.footprint.d / 2;
  switch (def.doorSide) {
    case 'north': return { x: 0, z: -hd, side: 'north' };
    case 'east': return { x: hw, z: 0, side: 'east' };
    case 'west': return { x: -hw, z: 0, side: 'west' };
    default: return { x: 0, z: hd, side: 'south' };
  }
}

// Walk-in zones (local AABBs {minX,maxX,minZ,maxZ}):
//  interior: whole floor inset by wall thickness
//  entry:    just outside the door (prompt / walk-in trigger)
//  exit:     just inside the door (leaving trigger — robbery roll here)
//  checkout: counter area
export function zonesFor(def) {
  const hw = def.footprint.w / 2, hd = def.footprint.d / 2, door = doorPoint(def);
  const out = door.side === 'north' ? { x: 0, z: -1 } : door.side === 'south' ? { x: 0, z: 1 }
    : door.side === 'east' ? { x: 1, z: 0 } : { x: -1, z: 0 };
  const box = (cx, cz, w, d) => ({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  return {
    interior: box(0, 0, def.footprint.w - 0.6, def.footprint.d - 0.6),
    entry: box(door.x + out.x * 1.1, door.z + out.z * 1.1, 2.4, 2.2),
    exit: box(door.x - out.x * 0.9, door.z - out.z * 0.9, 2.4, 1.8),
    checkout: box(door.x * 0.72, door.z * 0.72, 2.8, 2.0),
  };
}

export const inBox = (p, b) => p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ;

// Which zone is a building-local point in? exit > checkout > interior > entry.
export function zoneAt(def, p) {
  const z = zonesFor(def);
  if (inBox(p, z.exit)) return 'exit';
  if (inBox(p, z.checkout)) return 'checkout';
  if (inBox(p, z.interior)) return 'interior';
  if (inBox(p, z.entry)) return 'entry';
  return null;
}

// Colliders in host shape {x,z,hw,hd} (interiors.js G.colliders parity),
// building-local; host adds building world offset. Walls have a door gap.
export function collidersFor(def) {
  const hw = def.footprint.w / 2, hd = def.footprint.d / 2, t = 0.18, gap = 1.0;
  const cols = [];
  const wallX = (z, side) => { // wall along X at z
    if (def.doorSide === side) {
      cols.push({ x: -(gap + (hw - gap) / 2), z, hw: (hw - gap) / 2, hd: t });
      cols.push({ x: gap + (hw - gap) / 2, z, hw: (hw - gap) / 2, hd: t });
    } else cols.push({ x: 0, z, hw, hd: t });
  };
  const wallZ = (x, side) => {
    if (def.doorSide === side) {
      cols.push({ x, z: -(gap + (hd - gap) / 2), hw: t, hd: (hd - gap) / 2 });
      cols.push({ x, z: gap + (hd - gap) / 2, hw: t, hd: (hd - gap) / 2 });
    } else cols.push({ x, z: 0, hw: t, hd });
  };
  wallX(-hd, 'north'); wallX(hd, 'south'); wallZ(-hw, 'west'); wallZ(hw, 'east');
  const lay = interiorLayout(def);
  for (const u of lay.units) {
    cols.push(u.alongZ ? { x: u.x, z: u.z, hw: 0.35, hd: u.cols * 0.6 }
      : { x: u.x, z: u.z, hw: (u.rotY === 90 || u.rotY === -90) ? 0.35 : u.cols * 0.6,
          hd: (u.rotY === 90 || u.rotY === -90) ? u.cols * 0.6 : 0.35 });
  }
  cols.push({ x: lay.checkout.x, z: lay.checkout.z, hw: lay.checkout.hw, hd: lay.checkout.hd });
  return cols;
}

// Place the whole market block onto a creator grid block (grid.js api).
// Returns per-store results; refuses nothing itself — grid enforces rules.
export function placeMarketBlock(grid, blockId) {
  return MARKET_BLOCK_LAYOUT.map(p => ({
    buildingId: p.buildingId,
    result: grid.placeBuilding(blockId, p.buildingId,
      MARKET_BY_ID[p.buildingId].footprint, p.x, p.z, p.rot),
  }));
}
