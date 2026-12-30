// Pink Cloud Market — procedural shelf/store mesh builders (THREE injected).
// Phone-safe: shared unit-box geometry + shared materials, shelf items are
// ONE InstancedMesh per store (color per instance, scale 0 = sold out),
// no textures except an optional canvas sign. Origin: building center,
// floor y=0, local coords match buildings.js/shelves.js exactly.

import { getItem } from './catalogs.js';
import { doorPoint, interiorLayout } from './buildings.js';
import { SLOT_PITCH } from './shelves.js';

function signTexture(THREE, text, bg, fg) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 96);
  g.fillStyle = fg; g.font = '900 52px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text.toUpperCase(), 256, 52, 492);
  const t = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// One shelf unit frame: 2 sides + level boards + back. ~5 meshes.
export function buildShelfUnit(THREE, unit, mats, boxGeo) {
  const g = new THREE.Group();
  g.name = 'shelf:' + unit.id;
  const len = unit.cols * SLOT_PITCH, h = 0.45 + unit.levels * 0.55 + 0.25;
  const add = (sx, sy, sz, x, y, z, m) => {
    const mesh = new THREE.Mesh(boxGeo, m);
    mesh.scale.set(sx, sy, sz); mesh.position.set(x, y, z);
    mesh.castShadow = false; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  const frame = unit.kind === 'case' ? mats.glass : mats.frame;
  add(len, 0.06, 0.7, 0, 0.03, 0, mats.frame);                    // plinth
  add(0.06, h, 0.7, -len / 2, h / 2, 0, frame);                  // sides
  add(0.06, h, 0.7, len / 2, h / 2, 0, frame);
  add(len, h, 0.05, 0, h / 2, -0.33, unit.kind === 'pallet' ? mats.wood : mats.back);
  for (let l = 0; l < unit.levels; l++)
    add(len, 0.05, 0.66, 0, 0.42 + l * 0.55, 0, mats.board);     // boards
  if (unit.kind === 'rack') add(len, 0.05, 0.05, 0, h - 0.15, 0.1, mats.metal); // hang rail
  g.position.set(unit.x, 0, unit.z);
  g.rotation.y = unit.alongZ ? Math.PI / 2 : (unit.rotY || 0) * Math.PI / 180;
  return g;
}

// Whole store: shell (floor/walls w/ door gap/roof/sign/awning/counter)
// + shelf frames + instanced items. store = createStoreShelves() result.
export function buildStore(THREE, store, opts = {}) {
  const def = store.def, layout = store.layout || interiorLayout(def);
  const [wallC, roofC, accentC] = def.palette;
  const std = (color, rough = 0.85, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05, ...extra });
  const mats = {
    wall: std(wallC), roof: std(roofC), accent: std(accentC, 0.5),
    floor: std(opts.floorColor ?? 0x3a2b3f, 0.95), frame: std(0x4a3f4d, 0.7),
    board: std(0xffd7ea, 0.8), back: std(0x2b2135, 0.9), wood: std(0xc98d5e, 0.9),
    metal: std(0x9aa3ad, 0.35, { metalness: 0.7 }),
    glass: std(0x9fd8e8, 0.15, { metalness: 0.4, transparent: true, opacity: 0.45 }),
    item: std(0xffffff, 0.6),
  };
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const group = new THREE.Group();
  group.name = 'market:' + def.id;
  group.userData = { buildingId: def.id, storeKind: def.storeKind, market: true };
  const add = (sx, sy, sz, x, y, z, m, ry = 0) => {
    const mesh = new THREE.Mesh(boxGeo, m);
    mesh.scale.set(sx, sy, sz); mesh.position.set(x, y, z); mesh.rotation.y = ry;
    mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  const hw = def.footprint.w / 2, hd = def.footprint.d / 2, H = def.height;
  add(def.footprint.w, 0.1, def.footprint.d, 0, -0.05, 0, mats.floor);       // floor
  add(def.footprint.w + 0.4, 0.25, def.footprint.d + 0.4, 0, H, 0, mats.roof); // roof
  const door = doorPoint(def), gap = 1.0;
  const wallX = (z, side) => {
    if (def.doorSide === side) {
      add(hw - gap, H, 0.3, -(gap + (hw - gap) / 2), H / 2, z, mats.wall);
      add(hw - gap, H, 0.3, gap + (hw - gap) / 2, H / 2, z, mats.wall);
      add(gap * 2, H - 2.7, 0.3, 0, 2.7 + (H - 2.7) / 2, z, mats.wall); // lintel
    } else add(def.footprint.w, H, 0.3, 0, H / 2, z, mats.wall);
  };
  const wallZ = (x, side) => {
    if (def.doorSide === side) {
      add(0.3, H, hd - gap, x, H / 2, -(gap + (hd - gap) / 2), mats.wall);
      add(0.3, H, hd - gap, x, H / 2, gap + (hd - gap) / 2, mats.wall);
      add(0.3, H - 2.7, gap * 2, x, 2.7 + (H - 2.7) / 2, 0, mats.wall);
    } else add(0.3, H, def.footprint.d, x, H / 2, 0, mats.wall);
  };
  wallX(-hd, 'north'); wallX(hd, 'south'); wallZ(-hw, 'west'); wallZ(hw, 'east');
  // sign + awning over door, accent trim
  const out = door.side === 'north' ? [0, -1] : door.side === 'south' ? [0, 1]
    : door.side === 'east' ? [1, 0] : [-1, 0];
  const signTex = opts.sign === false ? null : signTexture(THREE, def.name, '#2b2135', '#ffb7d5');
  const signMat = signTex ? new THREE.MeshBasicMaterial({ map: signTex }) : mats.accent;
  const sign = add(4.6, 0.85, 0.12, door.x + out[0] * 0.25, 3.6, door.z + out[1] * 0.25,
    signMat, out[0] !== 0 ? Math.PI / 2 : 0);
  sign.name = 'sign';
  add(out[0] ? 1.4 : 3.2, 0.08, out[1] ? 1.4 : 3.2,
    door.x + out[0] * 0.8, 2.95, door.z + out[1] * 0.8, mats.accent); // awning
  add(2.2, 1.05, 0.9, layout.checkout.x, 0.52, layout.checkout.z, mats.frame,
    out[0] !== 0 ? Math.PI / 2 : 0); // checkout counter

  for (const u of layout.units) group.add(buildShelfUnit(THREE, u, mats, boxGeo));

  // Items: one InstancedMesh, per-instance color, hidden when sold out.
  const slots = store.slots;
  const items = new THREE.InstancedMesh(boxGeo, mats.item, Math.max(1, slots.length));
  items.name = 'shelf-items';
  items.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const slotIndex = new Map(slots.map((s, i) => [s.id, i]));
  function paintSlot(slot) {
    const i = slotIndex.get(slot.id);
    if (i === undefined) return;
    const item = getItem(slot.itemId);
    const s = slot.stock > 0 ? 1 : 0.0001;
    dummy.position.set(slot.x, slot.y + 0.22, slot.z);
    dummy.rotation.set(0, (slot.rotY || 0) * Math.PI / 180, 0);
    dummy.scale.set(0.62 * s, 0.44 * s, 0.4 * s);
    dummy.updateMatrix();
    items.setMatrixAt(i, dummy.matrix);
    items.setColorAt(i, color.setHex(item.color));
    items.instanceMatrix.needsUpdate = true;
    if (items.instanceColor) items.instanceColor.needsUpdate = true;
  }
  slots.forEach(paintSlot);
  group.add(items);

  let meshCount = 0;
  group.traverse(o => { if (o.isMesh) meshCount++; });
  return {
    group, items, slotIndex, meshCount,
    refreshSlot: paintSlot,
    refreshAll() { slots.forEach(paintSlot); },
    dispose() {
      group.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); });
      Object.values(mats).forEach(m => m.dispose());
      signMat.dispose && signMat.dispose();
      boxGeo.dispose();
      if (group.parent) group.parent.remove(group);
    },
  };
}
