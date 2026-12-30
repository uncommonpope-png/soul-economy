// The Eye — draw-call census brain (original, pure logic, no three.js).
// Pope phone grade Dec 29: choppy. Research: every mesh = >=1 draw call
// (+1 if it casts shadow); mid phones want ~100-150 calls/frame; repeated
// copies belong in one InstancedMesh, static same-material parts merged.
// This brain only MEASURES a mesh list and proposes a plan — it never
// touches the scene. Wiring needs the real census + Pope phone grade.

export function census(meshes, { budget = 150, minInstance = 8 } = {}) {
  const visible = meshes.filter(m => m.visible !== false);
  const callsOf = m => 1 + (m.castShadow ? 1 : 0);
  const before = visible.reduce((s, m) => s + callsOf(m), 0);
  const triangles = visible.reduce((s, m) => s + (m.triangles || 0), 0);

  // Group instanceable copies: same geometry+material, static, not
  // individually interactive (NPCs/buyables keep their own mesh).
  const groups = new Map();
  const singles = [];
  for (const m of visible) {
    if (m.dynamic || m.interactive || !m.geometryId || !m.materialId) { singles.push(m); continue; }
    const key = `${m.geometryId}|${m.materialId}|${m.chunk || ''}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }

  const instancePlan = [], mergePool = [];
  let after = singles.reduce((s, m) => s + callsOf(m), 0);
  for (const [key, list] of groups) {
    if (list.length >= minInstance) {
      const shadow = list.some(m => m.castShadow) ? 1 : 0;
      instancePlan.push({ key, count: list.length, names: list.slice(0, 3).map(m => m.name),
        callsBefore: list.reduce((s, m) => s + callsOf(m), 0), callsAfter: 1 + shadow,
        saved: list.reduce((s, m) => s + callsOf(m), 0) - (1 + shadow),
        note: list[0].chunk ? 'chunked: frustum culling still works per chunk'
                             : 'unchunked: whole batch draws if any copy in view — split by block' });
      after += 1 + shadow;
    } else mergePool.push(...list);
  }
  // Merge candidates: leftover static meshes sharing a material.
  const byMat = new Map();
  for (const m of mergePool) { if (!byMat.has(m.materialId)) byMat.set(m.materialId, []); byMat.get(m.materialId).push(m); }
  const mergePlan = [];
  for (const [materialId, list] of byMat) {
    if (list.length >= 4) {
      const shadow = list.some(m => m.castShadow) ? 1 : 0;
      mergePlan.push({ materialId, count: list.length,
        callsBefore: list.reduce((s, m) => s + callsOf(m), 0), callsAfter: 1 + shadow,
        saved: list.reduce((s, m) => s + callsOf(m), 0) - (1 + shadow) });
      after += 1 + shadow;
    } else after += list.reduce((s, m) => s + callsOf(m), 0);
  }
  instancePlan.sort((a, b) => b.saved - a.saved);
  mergePlan.sort((a, b) => b.saved - a.saved);
  return { meshCount: visible.length, triangles, callsBefore: before, callsAfter: after,
    saved: before - after, budget, overBudgetBefore: before > budget, overBudgetAfter: after > budget,
    verdict: after <= budget ? 'within phone budget if plan is wired'
      : `still ${after - budget} over budget — next: fewer materials, chunk/LOD, shadow casters off props`,
    instancePlan, mergePlan, keptSingles: singles.length };
}
