// modules/core/street-props.js — Destructible district props, bouncing debris,
// bullet decals/scorch marks, grounded contact shadows & explosion shockwaves.
// Runs on window.__cplRegisterTick (single rAF tick). Zero external assets.

import { hashXZ, seededRng } from './world-craft.js';

export const PROP_ARCHETYPES = {
  crate:   { hp: 35, radius: 0.55, height: 0.85, color: 0x6e4e2e, roughness: 0.88, metalness: 0.05, debrisColor: 0x805b36, debrisCount: 6 },
  barrel:  { hp: 50, radius: 0.42, height: 1.05, color: 0x424852, roughness: 0.58, metalness: 0.62, debrisColor: 0x565c66, debrisCount: 5, explosive: false },
  cone:    { hp: 15, radius: 0.25, height: 0.62, color: 0xd96024, roughness: 0.72, metalness: 0.04, debrisColor: 0xe67232, debrisCount: 4 },
  planter: { hp: 60, radius: 0.75, height: 0.65, color: 0xb87c9a, roughness: 0.84, metalness: 0.06, debrisColor: 0xc28ca8, debrisCount: 6 },
  trash:   { hp: 28, radius: 0.36, height: 0.88, color: 0x3a4048, roughness: 0.65, metalness: 0.48, debrisColor: 0x525860, debrisCount: 5 },
};

// Hand-crafted district dressing blueprints (original Betty Plush / Soul Economy districts)
export const DISTRICT_DRESSING = [
  { name: 'Pink Cloud',  cx: 0,   cz: -8,  spread: 14, types: ['planter', 'crate'],           count: 10 },
  { name: 'Market Row',  cx: 0,   cz: 48,  spread: 34, types: ['crate', 'trash', 'planter'],  count: 16 },
  { name: 'War Row',     cx: 38,  cz: -32, spread: 24, types: ['barrel', 'cone', 'crate'],    count: 16 },
  { name: 'Police Block',cx: 56,  cz: -28, spread: 18, types: ['cone', 'trash', 'barrel'],    count: 10 },
  { name: 'West Plaza',  cx: -36, cz: -14, spread: 22, types: ['trash', 'planter', 'cone'],   count: 10 },
];

export function createStreetPropsManager(ctx) {
  const { THREE, scene, onDebrisBurst } = ctx;
  const props = [];
  const debris = [];
  const decals = [];
  const MAX_DECALS = 48;
  const MAX_DEBRIS = 60;

  // Shared lightweight geometries (no per-instance leaks)
  const crateGeo = new THREE.BoxGeometry(0.85, 0.85, 0.85);
  const barrelGeo = new THREE.CylinderGeometry(0.36, 0.38, 1.02, 10);
  const coneGeo = new THREE.ConeGeometry(0.24, 0.62, 8);
  const planterGeo = new THREE.BoxGeometry(1.15, 0.60, 0.72);
  const trashGeo = new THREE.CylinderGeometry(0.30, 0.25, 0.86, 10);
  const debrisGeo = new THREE.BoxGeometry(0.18, 0.14, 0.18);
  const decalGeo = new THREE.CircleGeometry(0.16, 8);

  const group = new THREE.Group();
  group.name = 'street-props-root';
  scene.add(group);

  // Soft radial contact shadow texture shared across all fighters/props
  let contactTex = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.52)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    contactTex = new THREE.CanvasTexture(c);
  }

  function createContactShadow(radius = 0.85) {
    const mat = new THREE.MeshBasicMaterial({
      map: contactTex,
      color: 0x000000,
      transparent: true,
      opacity: contactTex ? 0.75 : 0.28,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    return m;
  }

  function spawnProp(type, x, z, district, seed) {
    const spec = PROP_ARCHETYPES[type] || PROP_ARCHETYPES.crate;
    const r = seededRng(seed);
    const geo = type === 'barrel' ? barrelGeo
      : type === 'cone' ? coneGeo
      : type === 'planter' ? planterGeo
      : type === 'trash' ? trashGeo : crateGeo;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.color).multiplyScalar(0.86 + r() * 0.28),
      roughness: Math.min(0.96, spec.roughness + (r() - 0.5) * 0.12),
      metalness: spec.metalness,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const h = spec.height;
    mesh.position.set(x, h / 2, z);
    mesh.rotation.y = r() * Math.PI * 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const p = {
      type, district, mesh, x, y: h / 2, z,
      vx: 0, vz: 0,
      hp: spec.hp, maxHp: spec.hp,
      radius: spec.radius, height: h,
      alive: true, respawnT: 0,
      spec,
    };
    props.push(p);
    return p;
  }

  function populateDistricts() {
    for (const d of DISTRICT_DRESSING) {
      for (let i = 0; i < d.count; i++) {
        const seed = hashXZ(d.cx + i * 7, d.cz + i * 11, 91);
        const r = seededRng(seed);
        const ang = r() * Math.PI * 2;
        const dist = 4 + r() * d.spread;
        const px = d.cx + Math.cos(ang) * dist;
        const pz = d.cz + Math.sin(ang) * dist;
        const type = d.types[Math.floor(r() * d.types.length)];
        spawnProp(type, px, pz, d.name, seed);
      }
    }
  }

  function spawnDebrisBurst(x, y, z, colorHex, count = 5) {
    for (let i = 0; i < count; i++) {
      if (debris.length >= MAX_DEBRIS) {
        const old = debris.shift();
        group.remove(old.mesh);
        if (old.mesh.material) old.mesh.material.dispose();
      }
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85, metalness: 0.1 });
      const mesh = new THREE.Mesh(debrisGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
      const sc = 0.65 + Math.random() * 0.85;
      mesh.scale.set(sc, sc * 0.7, sc * 1.1);
      group.add(mesh);
      debris.push({
        mesh,
        vx: (Math.random() - 0.5) * 6.5,
        vy: 2.8 + Math.random() * 4.2,
        vz: (Math.random() - 0.5) * 6.5,
        rx: (Math.random() - 0.5) * 12,
        rz: (Math.random() - 0.5) * 12,
        bounces: 0,
        life: 6.5 + Math.random() * 2.5,
      });
    }
    if (onDebrisBurst) onDebrisBurst(x, y, z);
  }

  function addDecal(pos, normalY = 1, isScorch = false) {
    if (!pos) return;
    if (decals.length >= MAX_DECALS) {
      const old = decals.shift();
      group.remove(old.mesh);
      if (old.mesh.material) old.mesh.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({
      color: isScorch ? 0x0b080a : 0x161418,
      transparent: true,
      opacity: isScorch ? 0.65 : 0.48,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(decalGeo, mat);
    const sc = isScorch ? (2.2 + Math.random() * 1.8) : (0.55 + Math.random() * 0.5);
    mesh.scale.setScalar(sc);
    mesh.position.set(pos.x, Math.max(0.025, pos.y + (normalY > 0.5 ? 0.025 : 0)), pos.z);
    if (normalY > 0.5) mesh.rotation.x = -Math.PI / 2;
    group.add(mesh);
    decals.push({ mesh, life: isScorch ? 18 : 11, maxLife: isScorch ? 18 : 11 });
  }

  function hitPropsInRadius(center, radius, dmg = 25, pushForce = 5.5) {
    let hit = 0;
    for (const p of props) {
      if (!p.alive) continue;
      const dx = p.x - center.x;
      const dz = p.z - center.z;
      const d = Math.hypot(dx, dz);
      if (d <= radius + p.radius) {
        hit++;
        p.hp -= dmg;
        const kd = d || 1;
        const f = pushForce * (1 - Math.min(0.8, d / (radius + p.radius + 0.5)));
        p.vx += (dx / kd) * f;
        p.vz += (dz / kd) * f;
        if (p.hp <= 0) {
          p.alive = false;
          p.respawnT = 45;
          p.mesh.visible = false;
          spawnDebrisBurst(p.x, p.y, p.z, p.spec.debrisColor, p.spec.debrisCount);
          addDecal({ x: p.x, y: 0, z: p.z }, 1, true);
        }
      }
    }
    return hit;
  }

  function applyExplosionShockwave(center, radius, fighters, drops, applyFighterImpulseFn) {
    hitPropsInRadius(center, radius * 1.15, 70, 9.5);
    addDecal({ x: center.x, y: 0, z: center.z }, 1, true);
    if (Array.isArray(fighters) && applyFighterImpulseFn) {
      for (const f of fighters) {
        if (!f || !f.alive || f.kind === 'civ') continue;
        const dx = f.x - center.x, dz = f.z - center.z;
        const d = Math.hypot(dx, dz);
        if (d < radius && d > 0.01) {
          const force = (1 - d / radius) * 10.5;
          applyFighterImpulseFn(f, dx, dz, force);
        }
      }
    }
    if (Array.isArray(drops)) {
      for (const dr of drops) {
        if (!dr || !dr.mesh) continue;
        const dx = dr.mesh.position.x - center.x;
        const dz = dr.mesh.position.z - center.z;
        const d = Math.hypot(dx, dz);
        if (d < radius && d > 0.01) {
          const f = (1 - d / radius) * 6.5;
          dr.vx = (dr.vx || 0) + (dx / d) * f;
          dr.vz = (dr.vz || 0) + (dz / d) * f;
          dr.vy = Math.max(dr.vy || 0, 2.2 + (1 - d / radius) * 3.0);
          dr.landed = false;
        }
      }
    }
  }

  function step(dt) {
    // 1. Sliding props + respawn
    for (const p of props) {
      if (!p.alive) {
        p.respawnT -= dt;
        if (p.respawnT <= 0) {
          p.alive = true;
          p.hp = p.maxHp;
          p.vx = 0; p.vz = 0;
          p.mesh.visible = true;
          p.mesh.position.set(p.x, p.y, p.z);
        }
        continue;
      }
      const sp = Math.hypot(p.vx, p.vz);
      if (sp > 0.02) {
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.y += sp * dt * 0.45;
        const drag = Math.pow(0.002, dt * 1.4);
        p.vx *= drag; p.vz *= drag;
      } else { p.vx = 0; p.vz = 0; }
    }

    // 2. Bouncing debris chunks
    for (let i = debris.length - 1; i >= 0; i--) {
      const db = debris[i];
      db.life -= dt;
      if (db.life <= 0) {
        group.remove(db.mesh);
        if (db.mesh.material) db.mesh.material.dispose();
        debris.splice(i, 1);
        continue;
      }
      if (db.bounces < 3) {
        db.vy -= 14.5 * dt;
        db.mesh.position.x += db.vx * dt;
        db.mesh.position.y += db.vy * dt;
        db.mesh.position.z += db.vz * dt;
        db.mesh.rotation.x += db.rx * dt;
        db.mesh.rotation.z += db.rz * dt;
        if (db.mesh.position.y <= 0.08) {
          db.mesh.position.y = 0.08;
          db.bounces++;
          db.vy = -db.vy * 0.38;
          db.vx *= 0.56;
          db.vz *= 0.56;
          db.rx *= 0.5;
          db.rz *= 0.5;
        }
      }
      if (db.life < 1.5 && db.mesh.material) {
        db.mesh.material.transparent = true;
        db.mesh.material.opacity = db.life / 1.5;
      }
    }

    // 3. Fade decals
    for (let i = decals.length - 1; i >= 0; i--) {
      const dc = decals[i];
      dc.life -= dt;
      if (dc.life <= 0) {
        group.remove(dc.mesh);
        if (dc.mesh.material) dc.mesh.material.dispose();
        decals.splice(i, 1);
        continue;
      }
      if (dc.life < 3 && dc.mesh.material) {
        dc.mesh.material.opacity = (dc.life / 3) * 0.5;
      }
    }
  }

  populateDistricts();
  return {
    props, debris, decals,
    createContactShadow,
    hitPropsInRadius,
    applyExplosionShockwave,
    addDecal,
    step,
  };
}
