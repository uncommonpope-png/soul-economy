/* Betty Plush GLB rigid-bake worker (Packet 3 §4, comlink).
   Parse + merge prep off the main thread for large GLBs only (small heroes
   stay on the budgeted main-thread path — worker overhead loses there).
   Same bake as the main-thread mergeGlb: opaque, texture-free primitives,
   material color/emissive baked to vertex color, one draw call out.
   Anything unexpected throws and the main thread falls back to its parser.
   Never Stripe/payment/cart logic in here — manifest stays truth. */
importScripts("comlink.js", "meshopt-decoder.js");
"use strict";

var COMP = {5120: Int8Array, 5121: Uint8Array, 5122: Int16Array,
 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array};
var NCOMP = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16};

function matIdentity() { return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; }
function matMul(a, b) { /* column-major a*b */
 var o = new Array(16);
 for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
  var s = 0;
  for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
  o[c * 4 + r] = s;
 }
 return o;
}
function nodeMatrix(n) {
 if (n.matrix) return n.matrix.slice();
 var t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1],
     sc = n.scale || [1, 1, 1];
 var x = q[0], y = q[1], z = q[2], w = q[3];
 var x2 = x + x, y2 = y + y, z2 = z + z;
 var xx = x * x2, xy = x * y2, xz = x * z2;
 var yy = y * y2, yz = y * z2, zz = z * z2;
 var wx = w * x2, wy = w * y2, wz = w * z2;
 return [
  (1 - (yy + zz)) * sc[0], (xy + wz) * sc[0], (xz - wy) * sc[0], 0,
  (xy - wz) * sc[1], (1 - (xx + zz)) * sc[1], (yz + wx) * sc[1], 0,
  (xz + wy) * sc[2], (yz - wx) * sc[2], (1 - (xx + yy)) * sc[2], 0,
  t[0], t[1], t[2], 1];
}
function normalMatrix(m) { /* inverse-transpose of upper 3x3, column-major */
 var a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6],
     g = m[8], h = m[9], i = m[10];
 var A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
 var det = a * A + b * B + c * C;
 if (!det) return [1,0,0, 0,1,0, 0,0,1];
 var s = 1 / det;
 /* adjugate transposed twice = cofactor matrix / det */
 return [
  A * s, (-(b * i - c * h)) * s, (b * f - c * e) * s,
  B * s, (a * i - c * g) * s, (-(a * f - c * d)) * s,
  C * s, (-(a * h - b * g)) * s, (a * e - b * d) * s];
}

function parseGlb(buf) {
 var dv = new DataView(buf);
 if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("not GLB");
 var jsonLen = dv.getUint32(12, true);
 var gltf = JSON.parse(new TextDecoder().decode(
  new Uint8Array(buf, 20, jsonLen)));
 var binOff = 20 + jsonLen, bin = null;
 if (binOff + 8 <= buf.byteLength) {
  var binLen = dv.getUint32(binOff, true);
  bin = new Uint8Array(buf, binOff + 8, binLen);
 }
 if (!bin) throw new Error("no BIN chunk");
 if ((gltf.extensionsRequired || []).some(function (e) {
   return e !== "EXT_meshopt_compression" && e !== "KHR_mesh_quantization";
 })) throw new Error("unsupported required extension");

 /* decode bufferViews (meshopt where present) */
 var views = gltf.bufferViews.map(function (bv) {
  var ext = bv.extensions && bv.extensions.EXT_meshopt_compression;
  if (!ext) {
   if (bv.buffer !== 0) throw new Error("external buffer");
   return bin.subarray(bv.byteOffset || 0,
    (bv.byteOffset || 0) + bv.byteLength);
  }
  var target = new Uint8Array(ext.count * ext.byteStride);
  MeshoptDecoder.decodeGltfBuffer(target, ext.count, ext.byteStride,
   bin.subarray(ext.byteOffset || 0, (ext.byteOffset || 0) + ext.byteLength),
   ext.mode, ext.filter);
  return target;
 });

 function accessor(idx) {
  var a = gltf.accessors[idx];
  if (a.sparse) throw new Error("sparse accessor");
  var bv = gltf.bufferViews[a.bufferView];
  var bytes = views[a.bufferView];
  var Type = COMP[a.componentType];
  if (!Type) throw new Error("componentType " + a.componentType);
  var n = NCOMP[a.type], stride = bv.byteStride || Type.BYTES_PER_ELEMENT * n;
  var out = new Float64Array(a.count * n);
  var raw = new Type(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / Type.BYTES_PER_ELEMENT));
  var elemStride = stride / Type.BYTES_PER_ELEMENT;
  var base = (a.byteOffset || 0) / Type.BYTES_PER_ELEMENT;
  var norm = a.normalized
   ? (a.componentType === 5120 ? 127 : a.componentType === 5121 ? 255
     : a.componentType === 5122 ? 32767 : a.componentType === 5123 ? 65535 : 1)
   : 1;
  for (var i = 0; i < a.count; i++)
   for (var j = 0; j < n; j++) {
    var v = raw[base + i * elemStride + j] / norm;
    out[i * n + j] = a.normalized && v < -1 ? -1 : v;
   }
  return {data: out, count: a.count, n: n};
 }
 function indices(idx) {
  var a = gltf.accessors[idx];
  var bv = gltf.bufferViews[a.bufferView];
  var bytes = views[a.bufferView];
  var Type = COMP[a.componentType];
  var stride = bv.byteStride || Type.BYTES_PER_ELEMENT;
  var raw = new Type(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / Type.BYTES_PER_ELEMENT));
  var elemStride = stride / Type.BYTES_PER_ELEMENT;
  var base = (a.byteOffset || 0) / Type.BYTES_PER_ELEMENT;
  var out = new Uint32Array(a.count);
  for (var i = 0; i < a.count; i++) out[i] = raw[base + i * elemStride];
  return out;
 }

 var pos = [], nor = [], col = [], idx = [];
 var min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
 function bakeMesh(meshIdx, world) {
  var nm = normalMatrix(world);
  gltf.meshes[meshIdx].primitives.forEach(function (prim) {
   if ((prim.mode == null ? 4 : prim.mode) !== 4) throw new Error("non-triangle prim");
   var mat = prim.material != null ? gltf.materials[prim.material] : null;
   var pbr = (mat && mat.pbrMetallicRoughness) || {};
   if (pbr.baseColorTexture || (mat && mat.emissiveTexture) ||
       (mat && mat.alphaMode && mat.alphaMode !== "OPAQUE"))
    throw new Error("textured/transparent prim — main-thread path");
   var base = pbr.baseColorFactor || [1, 1, 1, 1];
   if (base[3] < 1) throw new Error("transparent prim");
   var em = (mat && mat.emissiveFactor) || [0, 0, 0];
   var P = accessor(prim.attributes.POSITION);
   var N = prim.attributes.NORMAL != null ? accessor(prim.attributes.NORMAL) : null;
   var C = prim.attributes.COLOR_0 != null ? accessor(prim.attributes.COLOR_0) : null;
   var vbase = pos.length / 3;
   for (var i = 0; i < P.count; i++) {
    var px = P.data[i * 3], py = P.data[i * 3 + 1], pz = P.data[i * 3 + 2];
    var wx = world[0] * px + world[4] * py + world[8] * pz + world[12];
    var wy = world[1] * px + world[5] * py + world[9] * pz + world[13];
    var wz = world[2] * px + world[6] * py + world[10] * pz + world[14];
    pos.push(wx, wy, wz);
    if (wx < min[0]) min[0] = wx; if (wx > max[0]) max[0] = wx;
    if (wy < min[1]) min[1] = wy; if (wy > max[1]) max[1] = wy;
    if (wz < min[2]) min[2] = wz; if (wz > max[2]) max[2] = wz;
    if (N) {
     var nx = N.data[i * 3], ny = N.data[i * 3 + 1], nz = N.data[i * 3 + 2];
     var tx = nm[0] * nx + nm[3] * ny + nm[6] * nz;
     var ty = nm[1] * nx + nm[4] * ny + nm[7] * nz;
     var tz = nm[2] * nx + nm[5] * ny + nm[8] * nz;
     var tl = Math.hypot(tx, ty, tz) || 1;
     nor.push(tx / tl, ty / tl, tz / tl);
    } else nor.push(0, 1, 0);
    var cr = C ? C.data[i * C.n] : 1,
        cg = C ? C.data[i * C.n + 1] : 1,
        cb = C ? C.data[i * C.n + 2] : 1;
    col.push(Math.min(1, cr * base[0] + em[0] * 0.5),
             Math.min(1, cg * base[1] + em[1] * 0.5),
             Math.min(1, cb * base[2] + em[2] * 0.5));
   }
   if (prim.indices != null) {
    var ii = indices(prim.indices);
    for (var k = 0; k < ii.length; k++) idx.push(vbase + ii[k]);
   } else {
    for (var k2 = 0; k2 < P.count; k2++) idx.push(vbase + k2);
   }
  });
 }
 function walk(nodeIdx, parent) {
  var node = gltf.nodes[nodeIdx];
  var world = matMul(parent, nodeMatrix(node));
  if (node.mesh != null) bakeMesh(node.mesh, world);
  (node.children || []).forEach(function (c) { walk(c, world); });
 }
 var scene = gltf.scenes[gltf.scene || 0];
 scene.nodes.forEach(function (n) { walk(n, matIdentity()); });
 if (!idx.length) throw new Error("empty bake");

 var position = new Float32Array(pos), normal = new Float32Array(nor),
     color = new Float32Array(col), index = new Uint32Array(idx);
 return Comlink.transfer(
  {position: position, normal: normal, color: color, index: index,
   tris: index.length / 3, verts: position.length / 3, min: min, max: max},
  [position.buffer, normal.buffer, color.buffer, index.buffer]);
}

var api = {
 bake: function (buf) {
  return MeshoptDecoder.ready.then(function () { return parseGlb(buf); });
 }
};
Comlink.expose(api);
