// Pink Cloud Market — store catalogs (buildings+shelves team)
// Plain ES module, no deps, no DOM, no popup. Game cash only, never Stripe.
//
// HOOK SHAPES for other teams (each item carries `hook` — the exact
// descriptor handed to that team's callback on buy; see shelves.js):
//   phone team:    {team:'phone', phoneId, brand, tier, camera, battery,
//                   tradeInValue}  -> swap character's current phone
//   clothes team:  {team:'clothes', outfitId, slot, characterFit:[slugs]|'all',
//                   respect}       -> equip outfit piece on character
//   merch team:    {team:'merch', collectionId, piece, realProduct:true}
//                   -> collection piece (picture-box / shelf pull-out lane)
//   supply team:   {team:'supply', resource, units, warehouse:true}
//                   -> plushie-warehouse stock; also becomes carried cargo
//   jewelry team:  {team:'jewelry', piece, slot, respect, shine}
//                   -> equip bling, respect/shine stats
// Character slugs are roster.js OURS slugs (read-only reference).

export const CATALOGS_VERSION = 1;
export const CHARACTER_SLUGS = Object.freeze([
  '1-split-pigtails-doll', '2-blonde-bob-doll', '3-black-hood-bunny',
  '4-pink-tentacle-eye', '5-pink-liberty', '6-screaming-buns',
  '7-afro-puffs-headphones', '8-graffiti-girl',
]);

// item: {id,name,price,stock(max shelf),color,glyph,kind,hook}
const it = (id, name, price, stock, color, glyph, kind, hook) =>
  ({ id, name, price, stock, color, glyph, kind, hook });

export const PHONES = [
  it('bapple-17', 'Bapple 17', 900, 6, 0xf7a8c4, 'B17', 'phone',
    { team: 'phone', phoneId: 'bapple-17', brand: 'Bapple', tier: 3, camera: 3, battery: 3, tradeInValue: 450 }),
  it('bapple-17-pro-max', 'Bapple 17 Pro Max', 1400, 4, 0xff2e88, 'BPM', 'phone',
    { team: 'phone', phoneId: 'bapple-17-pro-max', brand: 'Bapple', tier: 5, camera: 5, battery: 5, tradeInValue: 800 }),
  it('bapple-se', 'Bapple SE', 450, 8, 0xffd7ea, 'BSE', 'phone',
    { team: 'phone', phoneId: 'bapple-se', brand: 'Bapple', tier: 2, camera: 2, battery: 2, tradeInValue: 200 }),
  it('soulsung-fold', 'Soulsung Fold', 1200, 4, 0x22d3ee, 'FLD', 'phone',
    { team: 'phone', phoneId: 'soulsung-fold', brand: 'Soulsung', tier: 4, camera: 4, battery: 3, tradeInValue: 600 }),
  it('soulsung-a', 'Soulsung A', 350, 10, 0x2ee6c8, 'SGA', 'phone',
    { team: 'phone', phoneId: 'soulsung-a', brand: 'Soulsung', tier: 1, camera: 1, battery: 4, tradeInValue: 120 }),
  it('plt-222-phone', 'PLT 222 Phone', 2222, 2, 0xf5c542, '222', 'phone',
    { team: 'phone', phoneId: 'plt-222-phone', brand: 'PLT', tier: 5, camera: 5, battery: 5, tradeInValue: 1500 }),
  it('burner', 'Corner Burner', 80, 20, 0x333344, 'BRN', 'phone',
    { team: 'phone', phoneId: 'burner', brand: 'NoName', tier: 0, camera: 0, battery: 1, tradeInValue: 10 }),
  it('phone-case-pink', 'Pink Poison Case', 60, 16, 0xff5fa2, 'CASE', 'phone',
    { team: 'phone', phoneId: null, accessory: 'case', brand: 'Betty Plush', tier: 1, tradeInValue: 0 }),
];

export const CLOTHES = [
  it('pink-puffer', 'Pink Puffer', 320, 6, 0xff5fa2, 'PUF', 'clothes',
    { team: 'clothes', outfitId: 'pink-puffer', slot: 'top', characterFit: 'all', respect: 3 }),
  it('plt-222-hoodie', 'PLT 222 Hoodie', 180, 10, 0x2b2135, '222', 'clothes',
    { team: 'clothes', outfitId: 'plt-222-hoodie', slot: 'top', characterFit: 'all', respect: 2 }),
  it('betty-plush-tee', 'Betty Plush Tee', 90, 14, 0xffe3ee, 'TEE', 'clothes',
    { team: 'clothes', outfitId: 'betty-plush-tee', slot: 'top', characterFit: 'all', respect: 1 }),
  it('graffiti-jacket', 'Graffiti Jacket', 420, 4, 0xaa77ff, 'GRF', 'clothes',
    { team: 'clothes', outfitId: 'graffiti-jacket', slot: 'top', characterFit: ['8-graffiti-girl'], respect: 5 }),
  it('bunny-beret', 'Bunny Beret', 140, 8, 0x333344, 'BER', 'clothes',
    { team: 'clothes', outfitId: 'bunny-beret', slot: 'hat', characterFit: ['3-black-hood-bunny'], respect: 3 }),
  it('stiletto-boots', 'Stiletto Boots', 380, 5, 0x171021, 'BT', 'clothes',
    { team: 'clothes', outfitId: 'stiletto-boots', slot: 'shoes', characterFit: 'all', respect: 4 }),
  it('soul-economy-set', 'Soul Economy Set', 650, 3, 0xf5c542, 'SET', 'clothes',
    { team: 'clothes', outfitId: 'soul-economy-set', slot: 'full', characterFit: 'all', respect: 6 }),
  it('cargo-pants', 'Cargo Pants', 150, 10, 0x565d52, 'CGO', 'clothes',
    { team: 'clothes', outfitId: 'cargo-pants', slot: 'bottom', characterFit: 'all', respect: 1 }),
];

export const MERCH = [
  it('merch-keychain', 'Betty Plush Keychain', 100, 12, 0xff5fa2, 'KEY', 'merch',
    { team: 'merch', collectionId: 'flagship', piece: 'keychain', realProduct: true }),
  it('merch-plushie', 'Betty Plush Plushie', 400, 6, 0xff2e88, 'PLSH', 'merch',
    { team: 'merch', collectionId: 'flagship', piece: 'plushie', realProduct: true }),
  it('merch-purse', 'Betty Plush Purse', 800, 3, 0x8e2a56, 'PUR', 'merch',
    { team: 'merch', collectionId: 'flagship', piece: 'purse', realProduct: true }),
  it('merch-bookbag', 'Betty Plush Book Bag', 650, 4, 0x22d3ee, 'BAG', 'merch',
    { team: 'merch', collectionId: 'flagship', piece: 'book-bag', realProduct: true }),
  it('merch-entry-keychain', 'Entry Keychain', 30, 20, 0xffd7ea, 'E30', 'merch',
    { team: 'merch', collectionId: 'entry', piece: 'keychain', realProduct: true }),
  it('merch-222-cap', '222 Cap', 75, 12, 0x2b2135, '222', 'merch',
    { team: 'merch', collectionId: '222', piece: 'cap', realProduct: false }),
  it('merch-poster', 'Soul Economy Poster', 45, 16, 0xf7a8c4, 'PST', 'merch',
    { team: 'merch', collectionId: 'soul-economy', piece: 'poster', realProduct: false }),
  it('merch-god-crown-cash', 'God Crown Cash Trio', 999, 2, 0xf5c542, 'GCC', 'merch',
    { team: 'merch', collectionId: 'god-crown-cash', piece: 'trio', realProduct: true }),
];

// Supplies feed plushie warehouses/factories. Bought units become carried
// cargo (value = price paid) until delivered — that cargo is the rob risk.
export const SUPPLIES = [
  it('supply-fabric', 'Fabric Bolt', 120, 24, 0xf2c9d8, 'FAB', 'supply',
    { team: 'supply', resource: 'fabric', units: 10, warehouse: true }),
  it('supply-stuffing', 'Stuffing Bale', 90, 24, 0xffffff, 'STF', 'supply',
    { team: 'supply', resource: 'stuffing', units: 10, warehouse: true }),
  it('supply-thread', 'Thread Crate', 60, 30, 0xff5fa2, 'THR', 'supply',
    { team: 'supply', resource: 'thread', units: 10, warehouse: true }),
  it('supply-eyes', 'Plush Eyes Box', 75, 20, 0x1a0a1a, 'EYE', 'supply',
    { team: 'supply', resource: 'eyes', units: 10, warehouse: true }),
  it('supply-boxes', 'Shipping Boxes', 50, 30, 0xc98d5e, 'BOX', 'supply',
    { team: 'supply', resource: 'boxes', units: 20, warehouse: true }),
  it('supply-sewing-parts', 'Sewing Machine Parts', 300, 8, 0x9aa3ad, 'PRT', 'supply',
    { team: 'supply', resource: 'parts', units: 2, warehouse: true }),
  it('supply-dye-pink', 'Pink Dye Vat', 160, 12, 0xff2e88, 'DYE', 'supply',
    { team: 'supply', resource: 'dye', units: 5, warehouse: true }),
  it('supply-full-load', 'Full Warehouse Load', 1500, 3, 0xf5c542, 'LOAD', 'supply',
    { team: 'supply', resource: 'mixed', units: 100, warehouse: true }),
];

export const JEWELRY = [
  it('jewel-222-chain', '222 Chain', 850, 4, 0xf5c542, '222', 'jewelry',
    { team: 'jewelry', piece: '222-chain', slot: 'neck', respect: 6, shine: 5 }),
  it('jewel-plt-pendant', 'PLT Pendant', 600, 5, 0xffd23f, 'PLT', 'jewelry',
    { team: 'jewelry', piece: 'plt-pendant', slot: 'neck', respect: 5, shine: 4 }),
  it('jewel-pink-ice', 'Pink Ice Grill', 1100, 3, 0xff8fab, 'ICE', 'jewelry',
    { team: 'jewelry', piece: 'pink-ice-grill', slot: 'mouth', respect: 7, shine: 8 }),
  it('jewel-hoops', 'Gold Hoops', 240, 8, 0xd9a821, 'HOOP', 'jewelry',
    { team: 'jewelry', piece: 'gold-hoops', slot: 'ears', respect: 3, shine: 3 }),
  it('jewel-bunny-ring', 'Bunny Ring', 320, 6, 0xff5fa2, 'RING', 'jewelry',
    { team: 'jewelry', piece: 'bunny-ring', slot: 'finger', respect: 3, shine: 2 }),
  it('jewel-crown', 'God Crown', 2500, 1, 0xf5c542, 'CRWN', 'jewelry',
    { team: 'jewelry', piece: 'god-crown', slot: 'head', respect: 10, shine: 10 }),
  it('jewel-watch', 'Soul Watch', 950, 4, 0x22d3ee, 'WCH', 'jewelry',
    { team: 'jewelry', piece: 'soul-watch', slot: 'wrist', respect: 5, shine: 4 }),
  it('jewel-anklet', 'Pink Anklet', 130, 10, 0xffb7d5, 'ANK', 'jewelry',
    { team: 'jewelry', piece: 'pink-anklet', slot: 'ankle', respect: 2, shine: 2 }),
];

export const STORE_CATALOGS = Object.freeze({
  phone: PHONES, clothes: CLOTHES, merch: MERCH,
  supply: SUPPLIES, jewelry: JEWELRY,
});
export const ITEM_BY_ID = Object.freeze(Object.fromEntries(
  Object.values(STORE_CATALOGS).flat().map(i => [i.id, i])));
export function getItem(id) {
  const i = ITEM_BY_ID[id];
  if (!i) throw new Error(`Unknown market item id: ${id}`);
  return i;
}
