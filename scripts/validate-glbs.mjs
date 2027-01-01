// scripts/validate-glbs.mjs — Binary glTF 2.0 / GLB Validator & Asset Census Gate (Bible #12-#15, #22, §8.8)
// Parses every .glb under cpl-foundation/assets/, validates binary header, version=2, length match,
// JSON chunk schema, BIN chunk bounds, node/mesh/skin/joint/animation/material counts, hand sockets,
// and texture compression census. Writes cpl-foundation/modules/glb-validation-report.json
// and exits non-zero on any malformed or corrupt GLB.

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const assetsRoot = path.resolve('cpl-foundation', 'assets');
const outPath = path.resolve('cpl-foundation', 'modules', 'glb-validation-report.json');

function walkGlbs(dir) {
  let out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkGlbs(p));
    else if (e.name.toLowerCase().endsWith('.glb')) out.push(p);
  }
  return out.sort();
}

const HAND_RE = /^(handslot\.[lr]|hand\.[lr]|mao_[de]|[lr]_hand|righthand|lefthand|hand_[lr]|hand[lr]|rightarm|leftarm)$/i;

function validateGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  const rel = path.relative(path.resolve('cpl-foundation'), filePath).replace(/\\/g, '/');
  const errors = [];
  const warnings = [];

  if (buf.length < 20) {
    return { path: rel, bytes: buf.length, valid: false, errors: ['File < 20 bytes'] };
  }
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  if (magic !== 0x46546C67) errors.push(`Invalid magic 0x${magic.toString(16)} (expected glTF)`);
  if (version !== 2) errors.push(`Unsupported glTF version ${version} (expected 2)`);
  if (totalLen !== buf.length) errors.push(`Header length ${totalLen} !== file bytes ${buf.length}`);

  let offset = 12;
  let json = null;
  let binBytes = 0;
  while (offset + 8 <= buf.length) {
    const chunkLen = buf.readUInt32LE(offset);
    const chunkType = buf.readUInt32LE(offset + 4);
    offset += 8;
    if (offset + chunkLen > buf.length) {
      errors.push(`Chunk overflows file buffer at offset ${offset}`);
      break;
    }
    if (chunkType === 0x4E4F534A) { // JSON
      try {
        json = JSON.parse(buf.slice(offset, offset + chunkLen).toString('utf8'));
      } catch (e) {
        errors.push(`Invalid JSON chunk: ${e.message}`);
      }
    } else if (chunkType === 0x004E4942) { // BIN
      binBytes += chunkLen;
    }
    offset += chunkLen;
  }

  if (!json) {
    errors.push('Missing JSON chunk');
    return { path: rel, bytes: buf.length, valid: false, errors };
  }

  if (!json.asset || !String(json.asset.version || '').startsWith('2')) {
    errors.push(`Invalid asset.version: ${json.asset && json.asset.version}`);
  }

  const nodes = json.nodes || [];
  const meshes = json.meshes || [];
  const skins = json.skins || [];
  const animations = json.animations || [];
  const materials = json.materials || [];
  const textures = json.textures || [];
  const extensionsUsed = json.extensionsUsed || [];

  // Validate bufferViews stay inside declared buffer byteLengths
  const buffers = json.buffers || [];
  for (let i = 0; i < (json.bufferViews || []).length; i++) {
    const bv = json.bufferViews[i];
    const b = buffers[bv.buffer || 0];
    if (!b) errors.push(`bufferView[${i}] references missing buffer ${bv.buffer}`);
    else if ((bv.byteOffset || 0) + (bv.byteLength || 0) > b.byteLength + 4) {
      errors.push(`bufferView[${i}] exceeds buffer byteLength (${b.byteLength})`);
    }
  }

  const joints = skins.reduce((acc, s) => acc + ((s.joints && s.joints.length) || 0), 0);
  const handNodes = nodes.map(n => n.name).filter(n => n && HAND_RE.test(n));
  const clipNames = animations.map((a, idx) => a.name || `clip_${idx}`);
  const usesMeshopt = extensionsUsed.includes('EXT_meshopt_compression');
  const usesKtx2 = extensionsUsed.includes('KHR_texture_basisu');
  const usesDraco = extensionsUsed.includes('KHR_draco_mesh_compression');

  if (rel.startsWith('assets/rigs/') && joints === 0) {
    warnings.push('Rig folder GLB has 0 skin joints');
  }
  if (buf.length > 2_500_000 && !usesMeshopt && !usesKtx2 && !usesDraco) {
    warnings.push(`Heavy uncompressed GLB (${(buf.length / 1048576).toFixed(2)} MiB) — derivative candidate`);
  }

  const sha256Short = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);

  return {
    path: rel,
    bytes: buf.length,
    sha256: sha256Short,
    valid: errors.length === 0,
    nodes: nodes.length,
    meshes: meshes.length,
    skins: skins.length,
    joints,
    clips: clipNames.length,
    clipNames: clipNames.slice(0, 20),
    handNodes: [...new Set(handNodes)],
    materials: materials.length,
    textures: textures.length,
    compressed: { meshopt: usesMeshopt, ktx2: usesKtx2, draco: usesDraco },
    errors,
    warnings,
  };
}

const files = walkGlbs(assetsRoot);
const results = files.map(validateGlb);
const invalid = results.filter(r => !r.valid);
const totalBytes = results.reduce((a, r) => a + r.bytes, 0);
const derivativeCandidates = results.filter(r => r.bytes > 2_500_000).map(r => ({ path: r.path, mib: +(r.bytes / 1048576).toFixed(2) }));

const summary = {
  generatedAt: new Date().toISOString(),
  totalGlbs: results.length,
  validGlbs: results.length - invalid.length,
  invalidGlbs: invalid.length,
  totalMiB: +(totalBytes / 1048576).toFixed(2),
  byFolder: results.reduce((acc, r) => {
    const folder = r.path.split('/').slice(0, 2).join('/');
    acc[folder] = (acc[folder] || 0) + 1;
    return acc;
  }, {}),
  derivativeCandidates,
  files: results,
};

fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
console.log(`GLB Validator Gate: ${summary.validGlbs}/${summary.totalGlbs} valid (${summary.totalMiB} MiB across ${JSON.stringify(summary.byFolder)})`);
console.log(`Derivative candidates (>2.5 MiB): ${derivativeCandidates.length}`);
if (invalid.length > 0) {
  console.error('INVALID GLBS:', invalid);
  process.exit(1);
}
console.log('PASS: 0 GLB binary/schema errors!');
