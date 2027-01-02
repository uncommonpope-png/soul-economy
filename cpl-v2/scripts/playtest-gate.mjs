// Pink Cloud V2 — Fail-Closed Architecture & Asset Integrity Gate (Phase 98)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(process.cwd(), 'cpl-v2');
const srcDir = path.join(root, 'src');
const assetsRoot = path.resolve(process.cwd(), 'cpl-foundation/assets');

let failures = 0;
function check(label, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${label}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

// 1. Module cap <= 20
const srcFiles = fs.readdirSync(srcDir).filter((f) => f.endsWith('.js')).sort();
check('Module cap (<=20)', srcFiles.length <= 20, `${srcFiles.length} modules in cpl-v2/src/`);

// 2. Zero legacy imports from cpl-foundation/modules/
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const allSources = [
  { name: 'index.html', text: indexHtml },
  ...srcFiles.map((f) => ({ name: `src/${f}`, text: fs.readFileSync(path.join(srcDir, f), 'utf8') })),
];
const legacyHits = allSources.filter((s) => /import\s+.*cpl-foundation\/modules\//.test(s.text));
check('Zero legacy code imports', legacyHits.length === 0, legacyHits.map((h) => h.name).join(', ') || 'clean');

// 3. Single rAF master tick
const rafCount = allSources.reduce((acc, s) => acc + (s.text.match(/requestAnimationFrame\s*\(/g) || []).length, 0);
check('Single rAF master tick', rafCount === 1, `found ${rafCount}`);

// 4. Syntax check all src/*.js
let synOk = true;
for (const f of srcFiles) {
  try { execFileSync(process.execPath, ['--check', path.join(srcDir, f)], { stdio: 'pipe' }); }
  catch (e) { synOk = false; console.error(`  Syntax error in src/${f}:`, e.stderr?.toString()); }
}
check('All src/*.js syntax valid', synOk, `${srcFiles.length}/${srcFiles.length}`);

// 5. All 19 weapons + rigs referenced actually exist on disk
const cfgText = fs.readFileSync(path.join(srcDir, 'config.js'), 'utf8');
const gunPaths = [...cfgText.matchAll(/file:\s*'([^']+)'/g)].map((m) => m[1]);
const missingGuns = gunPaths.filter((p) => !fs.existsSync(path.join(assetsRoot, p)));
check('All 19 weapon GLBs exist', gunPaths.length === 19 && missingGuns.length === 0, `${gunPaths.length - missingGuns.length}/${gunPaths.length}`);

const rigRefs = new Set([
  ...[...indexHtml.matchAll(/'((?:rigs|heroes)\/[^']+\.glb)'/g)].map((m) => m[1]),
]);
const missingRigs = [...rigRefs].filter((p) => !fs.existsSync(path.join(assetsRoot, p)));
check('All referenced hero/NPC rigs exist', missingRigs.length === 0, `${rigRefs.size - missingRigs.length}/${rigRefs.size}${missingRigs.length ? ' missing: ' + missingRigs.join(',') : ''}`);

const carIds = ['spoiler-sport-sedan', 'luxury-suv', 'sport-hatchback', 'flatbed-hauler', 'futuristic-track-car'];
const missingCars = carIds.filter((id) => !fs.existsSync(path.join(assetsRoot, 'cars', `${id}.glb`)));
check('All 5 car GLBs exist', missingCars.length === 0, `${carIds.length - missingCars.length}/${carIds.length}`);

// 6. Single save key truth
const lsHits = allSources.reduce((acc, s) => acc + (s.text.match(/localStorage\.(getItem|setItem)/g) || []).length, 0);
check('Single save key (config.js only)', lsHits === 2, `${lsHits} localStorage calls`);

console.log(failures === 0 ? '\nGATE GREEN — 0 FAILURES' : `\nGATE FAILED — ${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
