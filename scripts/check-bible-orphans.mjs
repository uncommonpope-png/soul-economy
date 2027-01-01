// scripts/check-bible-orphans.mjs — Fail-closed wiring gate (Bible §9)
// Exits non-zero if ANY JS file in cpl-foundation/modules/ or cpl-foundation/modules/core/
// is unreachable from index.html or any ES import / script src in cpl-foundation.
import fs from 'fs';
import path from 'path';

const root = path.resolve('cpl-foundation');
function walk(d) {
  let r = [];
  if (!fs.existsSync(d)) return r;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) r.push(...walk(p));
    else if (/\.(js|html|mjs)$/.test(e.name)) r.push(p);
  }
  return r;
}

const files = walk(root).filter(f => !f.includes('node_modules'));
const allImports = new Set();
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/(?:import|export)\s+[^;'"]*?from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|<script[^>]+src=['"]([^'"]+)['"]/g)) {
    allImports.add(path.basename((m[1] || m[2] || m[3]).split('?')[0]));
  }
}
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const mods = fs.readdirSync(path.join(root, 'modules')).filter(f => f.endsWith('.js'));
const coreMods = fs.readdirSync(path.join(root, 'modules', 'core')).filter(f => f.endsWith('.js'));
const orphTop = mods.filter(m => !allImports.has(m) && !idx.includes(m));
const orphCore = coreMods.filter(m => !allImports.has(m) && !idx.includes(m));

console.log(`Bible Wiring Gate: top-level orphans ${orphTop.length}/${mods.length} | core orphans ${orphCore.length}/${coreMods.length}`);
if (orphTop.length || orphCore.length) {
  if (orphTop.length) console.error('Unwired top-level:', orphTop.join(', '));
  if (orphCore.length) console.error('Unwired core:', orphCore.join(', '));
  process.exit(1);
}
console.log('PASS: 0 orphaned modules!');
