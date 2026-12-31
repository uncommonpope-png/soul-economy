// modules/core/structural-physics.js — Arcade-mode cascading structural collapse
// (inspired by Bbeierle12/Skill-MCP-Claude structural-physics).
// Fighting-block structures have real support graphs (ground -> base -> pillar -> roof).
// Destroy a support piece and BFS recomputes stability; unsupported pieces detach,
// fall with gravity/weight/tumble spin, bounce on the asphalt, leave block-memory
// aftermath, and can be rebuilt by named repair crews (Milo & Jules).
// Zero external deps; runs on single rAF tick via aaa-graphics.js.

export const STRUCTURE_BLUEPRINTS = [
  {
    id: 'war-watch', name: 'War Row Watch Frame', x: 36, z: -26, color: 0x5c4b42,
    pieces: [
      { id: 'pL', kind: 'pillar', lx: -1.4, ly: 1.5, lz: 0, w: 0.45, h: 3.0, d: 0.45, hp: 55, mass: 1.2, grounded: true, supports: [] },
      { id: 'pR', kind: 'pillar', lx:  1.4, ly: 1.5, lz: 0, w: 0.45, h: 3.0, d: 0.45, hp: 55, mass: 1.2, grounded: true, supports: [] },
      { id: 'deck', kind: 'beam', lx: 0, ly: 3.25, lz: 0, w: 3.6, h: 0.45, d: 1.8, hp: 70, mass: 2.0, grounded: false, supports: ['pL', 'pR'] },
      { id: 'cap',  kind: 'roof', lx: 0, ly: 3.95, lz: 0, w: 2.2, h: 0.90, d: 1.4, hp: 45, mass: 1.0, grounded: false, supports: ['deck'] },
    ],
  },
  {
    id: 'market-awning', name: 'Market Awning Frame', x: 10, z: 42, color: 0x805b36,
    pieces: [
      { id: 'aL', kind: 'pillar', lx: -1.8, ly: 1.35, lz: 0, w: 0.28, h: 2.7, d: 0.28, hp: 35, mass: 0.9, grounded: true, supports: [] },
      { id: 'aR', kind: 'pillar', lx:  1.8, ly: 1.35, lz: 0, w: 0.28, h: 2.7, d: 0.28, hp: 35, mass: 0.9, grounded: true, supports: [] },
      { id: 'top', kind: 'roof',  lx: 0, ly: 2.85, lz: 0, w: 4.4, h: 0.32, d: 2.2, hp: 40, mass: 1.4, grounded: false, supports: ['aL', 'aR'] },
    ],
  },
  {
    id: 'east-barrier', name: 'Receipts Barrier Stack', x: 26, z: -20, color: 0x484d57,
    pieces: [
      { id: 'b1', kind: 'base', lx: -0.9, ly: 0.6, lz: 0, w: 1.5, h: 1.2, d: 0.7, hp: 60, mass: 1.6, grounded: true, supports: [] },
      { id: 'b2', kind: 'base', lx:  0.9, ly: 0.6, lz: 0, w: 1.5, h: 1.2, d: 0.7, hp: 60, mass: 1.6, grounded: true, supports: [] },
      { id: 'b3', kind: 'beam', lx:  0,   ly: 1.7, lz: 0, w: 2.4, h: 0.9, d: 0.6, hp: 50, mass: 1.5, grounded: false, supports: ['b1', 'b2'] },
    ],
  },
  {
    id: 'police-arch', name: 'Citadel Checkpoint Arch', x: 52, z: -30, color: 0x2b3b56,
    pieces: [
      { id: 'cL', kind: 'pillar', lx: -2.0, ly: 1.65, lz: 0, w: 0.5, h: 3.3, d: 0.5, hp: 70, mass: 1.5, grounded: true, supports: [] },
      { id: 'cR', kind: 'pillar', lx:  2.0, ly: 1.65, lz: 0, w: 0.5, h: 3.3, d: 0.5, hp: 70, mass: 1.5, grounded: true, supports: [] },
      { id: 'bar', kind: 'beam',  lx: 0, ly: 3.55, lz: 0, w: 5.0, h: 0.55, d: 0.7, hp: 65, mass: 2.2, grounded: false, supports: ['cL', 'cR'] },
    ],
  },
];

export function createStructuralPhysics(ctx) {
  const { THREE, scene } = ctx;
  const root = new THREE.Group();
  root.name = 'structural-physics-root';
  scene.add(root);

  const structures = [];
  const stats = { structures: 0, piecesIntact: 0, collapses: 0, debrisBounces: 0, rebuilt: 0 };

  for (const bp of STRUCTURE_BLUEPRINTS) {
    const sg = new THREE.Group();
    sg.position.set(bp.x, 0, bp.z);
    const mat = new THREE.MeshStandardMaterial({ color: bp.color, roughness: 0.84, metalness: 0.22 });
    const pieces = bp.pieces.map(ps => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(ps.w, ps.h, ps.d), mat.clone());
      mesh.position.set(ps.lx, ps.ly, ps.lz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      sg.add(mesh);
      return {
        ...ps,
        mesh,
        maxHp: ps.hp,
        state: 'intact', // intact | falling | settled | broken
        vx: 0, vy: 0, vz: 0,
        rx: 0, rz: 0,
        bounces: 0,
      };
    });
    root.add(sg);
    structures.push({ ...bp, group: sg, pieces, repairT: 0 });
    stats.structures++;
    stats.piecesIntact += pieces.length;
  }

  function recomputeCounts() {
    let intact = 0;
    for (const st of structures) {
      for (const p of st.pieces) if (p.state === 'intact') intact++;
    }
    stats.piecesIntact = intact;
  }

  // BFS support-graph validation: grounded pieces anchor everything above them
  function validateSupport(st) {
    const byId = new Map(st.pieces.map(p => [p.id, p]));
    const supported = new Set();
    const queue = [];

    for (const p of st.pieces) {
      if (p.state === 'intact' && p.grounded) {
        supported.add(p.id);
        queue.push(p);
      }
    }
    while (queue.length) {
      const cur = queue.shift();
      for (const p of st.pieces) {
        if (p.state !== 'intact' || supported.has(p.id)) continue;
        if (p.supports.includes(cur.id)) {
          supported.add(p.id);
          queue.push(p);
        }
      }
    }

    let detached = 0;
    for (const p of st.pieces) {
      if (p.state === 'intact' && !supported.has(p.id)) {
        p.state = 'falling';
        p.vx = (Math.random() - 0.5) * 3.2;
        p.vy = 0.8 + Math.random() * 1.4;
        p.vz = (Math.random() - 0.5) * 3.2;
        p.rx = (Math.random() - 0.5) * 3.8;
        p.rz = (Math.random() - 0.5) * 3.8;
        detached++;
        stats.collapses++;
      }
    }
    if (detached > 0) {
      st.repairT = 28; // named repair crew rebuilds after fight clears
      if (typeof window !== 'undefined' && window.__blockMemory && window.__blockMemory.recordFall) {
        window.__blockMemory.recordFall(st.x, st.z, st.color, false);
      }
    }
    recomputeCounts();
    return detached;
  }

  function applyDamageInRadius(center, radius = 4.0, dmg = 45) {
    let hit = 0, collapsed = 0;
    for (const st of structures) {
      let dirty = false;
      for (const p of st.pieces) {
        if (p.state !== 'intact') continue;
        const wx = st.x + p.lx, wy = p.ly, wz = st.z + p.lz;
        const d = Math.hypot(wx - center.x, wy - (center.y || 1), wz - center.z);
        if (d <= radius + Math.max(p.w, p.d) * 0.5) {
          hit++;
          p.hp -= dmg;
          if (p.hp <= 0) {
            p.state = 'falling';
            p.vx = ((wx - center.x) / Math.max(0.2, d)) * (4.2 / p.mass);
            p.vy = 2.2 / Math.max(0.7, p.mass);
            p.vz = ((wz - center.z) / Math.max(0.2, d)) * (4.2 / p.mass);
            p.rx = (Math.random() - 0.5) * 4.5;
            p.rz = (Math.random() - 0.5) * 4.5;
            dirty = true;
            collapsed++;
            stats.collapses++;
          }
        }
      }
      if (dirty) collapsed += validateSupport(st);
    }
    recomputeCounts();
    return { hit, collapsed };
  }

  function rebuildStructure(id) {
    const st = structures.find(s => s.id === id);
    if (!st) return false;
    for (const p of st.pieces) {
      p.state = 'intact';
      p.hp = p.maxHp;
      p.vx = p.vy = p.vz = p.rx = p.rz = 0;
      p.bounces = 0;
      p.mesh.position.set(p.lx, p.ly, p.lz);
      p.mesh.rotation.set(0, 0, 0);
      p.mesh.visible = true;
    }
    st.repairT = 0;
    stats.rebuilt++;
    recomputeCounts();
    return true;
  }

  function step(dt) {
    if (dt <= 0) return;
    for (const st of structures) {
      let anyFalling = false;
      for (const p of st.pieces) {
        if (p.state !== 'falling') continue;
        anyFalling = true;
        const g = 14.5 * Math.max(0.8, p.mass * 0.85);
        p.vy -= g * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.z += p.rz * dt;
        const floorY = p.h * 0.35;
        if (p.mesh.position.y <= floorY) {
          p.mesh.position.y = floorY;
          p.bounces++;
          stats.debrisBounces++;
          if (Math.abs(p.vy) > 1.1 && p.bounces < 3) {
            p.vy = -p.vy * 0.32;
            p.vx *= 0.55;
            p.vz *= 0.55;
            p.rx *= 0.45;
            p.rz *= 0.45;
          } else {
            p.state = 'settled';
            p.vx = p.vy = p.vz = 0;
          }
        }
      }
      if (!anyFalling && st.repairT > 0) {
        st.repairT -= dt;
        if (st.repairT <= 0) rebuildStructure(st.id);
      }
    }
  }

  return {
    structures,
    applyDamageInRadius,
    validateSupport,
    rebuildStructure,
    step,
    stats: () => ({ ...stats }),
  };
}
