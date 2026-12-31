// gun-merge-dec31.js — Betty big fix 1: held-gun draw calls.
// Audit Dec31: guns 51-451 prims each, ~1400-1600 calls/frame at cap.
// Merge each gun GLB by material at load: 1 mesh/material (6-16/gun,
// most <=10), baked transforms, Muzzle/GripSocket/GripPoint preserved
// as nodes with original local transforms. Merged geometry+material are
// SHARED across clones (userData.sharedMerged) — dispose must skip them.
const cache = new Map();
export const gunMergeStats = {};

function mergeGeos(THREE, items) {
  // items: [{geo, matrix}] -> one BufferGeometry, attributes union-safe:
  // only position/normal/uv/color kept, missing filled, index rebuilt.
  let vTotal = 0, iTotal = 0;
  const prepared = items.map(({ geo, matrix }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matrix);
    vTotal += g.attributes.position.count;
    return g;
  });
  const pos = new Float32Array(vTotal * 3), nor = new Float32Array(vTotal * 3);
  const uv = new Float32Array(vTotal * 2), col = new Float32Array(vTotal * 3);
  let hasUv = false, hasCol = false, off = 0;
  for (const g of prepared) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, off * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3);
    else for (let i = 0; i < n; i++) nor.set([0, 1, 0], (off + i) * 3);
    if (g.attributes.uv) { hasUv = true; uv.set(g.attributes.uv.array, off * 2); }
    if (g.attributes.color) { hasCol = true; col.set(g.attributes.color.array, off * 3); }
    else for (let i = 0; i < n; i++) col.set([1, 1, 1], (off + i) * 3);
    off += n; g.dispose && g !== items[0].geo && g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (hasUv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (hasCol) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}

export function mergeGun(THREE, scene, gunId) {
  if (gunId && cache.has(gunId)) return cache.get(gunId);
  scene.updateWorldMatrix(true, true);
  const rootInv = new THREE.Matrix4().copy(scene.matrixWorld).invert();
  const groups = new Map(); let before = 0, tris = 0;
  const sockets = [];
  scene.traverse(o => {
    if (o.name === 'Muzzle' || o.name === 'GripSocket' || o.name === 'GripPoint') {
      const s = new THREE.Object3D(); s.name = o.name;
      const m = new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld);
      m.decompose(s.position, s.quaternion, s.scale); sockets.push(s);
    }
    if (!o.isMesh || !o.geometry) return;
    if (o.isSkinnedMesh) return; // guns are rigid; never bake skinned
    before++;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    // multi-material groups: fall back to whole-mesh clone in its group
    const key = mats.map(m => m.uuid).join('|') + ':' + (o.castShadow ? 1 : 0);
    if (!groups.has(key)) groups.set(key, { mat: o.material, items: [], cast: o.castShadow, recv: o.receiveShadow });
    const matrix = new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld);
    if (Array.isArray(o.material) && o.geometry.groups && o.geometry.groups.length > 1) {
      // split groups into per-material sub-geometries
      for (const gr of o.geometry.groups) {
        const sub = o.geometry.clone();
        sub.setDrawRange(gr.start, gr.count);
        const k2 = mats[gr.materialIndex].uuid + ':' + (o.castShadow ? 1 : 0);
        if (!groups.has(k2)) groups.set(k2, { mat: mats[gr.materialIndex], items: [], cast: o.castShadow, recv: o.receiveShadow });
        groups.get(k2).items.push({ geo: sub, matrix, ranged: true });
      }
    } else groups.get(key).items.push({ geo: o.geometry, matrix });
    const idx = o.geometry.index;
    tris += Math.floor((idx ? idx.count : o.geometry.attributes.position.count) / 3);
  });
  const merged = new THREE.Group(); merged.name = scene.name || gunId || 'gun-merged';
  // preserve root transform of original scene
  merged.position.copy(scene.position); merged.quaternion.copy(scene.quaternion); merged.scale.copy(scene.scale);
  for (const { mat, items, cast, recv } of groups.values()) {
    if (!items.length) continue;
    // ranged sub-geos need drawRange honoured: toNonIndexed keeps range? No —
    // expand manually via index slice before merge.
    const norm = items.map(it => {
      if (!it.ranged) return it;
      const g = it.geo, idx = g.index, dr = g.drawRange;
      const sub = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv', 'color']) {
        const a = g.attributes[name]; if (!a) continue;
        const sz = a.itemSize, arr = new Float32Array(dr.count * sz);
        for (let i = 0; i < dr.count; i++) {
          const vi = idx ? idx.getX(dr.start + i) : dr.start + i;
          for (let c = 0; c < sz; c++) arr[i * sz + c] = a.array[vi * sz + c];
        }
        sub.setAttribute(name, new THREE.BufferAttribute(arr, sz));
      }
      return { geo: sub, matrix: it.matrix };
    });
    const mesh = new THREE.Mesh(mergeGeos(THREE, norm), mat);
    mesh.castShadow = cast; mesh.receiveShadow = recv;
    mesh.userData.sharedMerged = true; mesh.name = 'merged:' + (mat.name || mat.uuid);
    merged.add(mesh);
  }
  sockets.forEach(s => merged.add(s));
  const after = merged.children.filter(c => c.isMesh).length;
  merged.userData.gunMerge = { gunId, before, after, tris };
  if (gunId) { cache.set(gunId, merged); gunMergeStats[gunId] = { before, after, tris }; }
  return merged;
}
export function clearGunMergeCache() { cache.clear(); }
