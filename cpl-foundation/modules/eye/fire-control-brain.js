// Fire-control brain — Eye cycle 5 (2026-12-29 23:59 CST)
// Pope's grade: "can't shoot". Law this module enforces:
//  1. A FIRE press ALWAYS yields a shot or a named reason — never silence.
//  2. Hitscan tests ONLY a small registry of hit-proxies (sphere per actor,
//     sphere/box-approx per cover), nearest-first, early-out — never the
//     whole ~2,333-mesh scene. (three-mesh-bvh firstHitOnly is the upgrade
//     for dense static geometry; proxies are the cheap floor.)
//  3. Tracers/muzzle flashes come from a bounded pool — no per-shot alloc.
//  4. Bullets are bought (Pope): reserve ammo only grows via buyAmmo().
// Pure logic, renderer-free, deterministic with a seeded RNG. Original code;
// patterns learned from dustline-fps (MIT, studied read-only) + three.js
// forum/BVH docs. NOT wired live; Pope phone grade owed.

export function makeRng(seed = 222) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v/l); };

// Ray vs sphere: returns distance along ray or null. Cheap early rejects first.
export function raySphere(origin, dir, center, radius, far) {
  const oc = sub(center, origin);
  const tca = dot(oc, dir);
  if (tca < -radius || tca > far + radius) return null;      // behind / beyond
  const d2 = dot(oc, oc) - tca*tca;
  if (d2 > radius*radius) return null;                        // misses sphere
  const t = tca - Math.sqrt(radius*radius - d2);
  return t >= 0 && t <= far ? t : (tca <= far ? Math.max(t, 0) : null);
}

export class FireControl {
  constructor({ magSize = 30, reserve = 0, rpm = 600, range = 80, damage = 34,
                headMultiplier = 2, tracerPoolSize = 24, seed = 222 } = {}) {
    this.magSize = magSize; this.mag = magSize; this.reserve = reserve;
    this.cooldown = 60 / rpm; this.range = range; this.damage = damage;
    this.headMultiplier = headMultiplier; this.rng = makeRng(seed);
    this.time = 0; this.nextShotAt = 0; this.reloadingUntil = 0;
    this.phoneOpen = false; this.heat = 0;
    this.proxies = new Map(); // id -> {id,kind:'actor'|'cover',center,radius,headCenter?,headRadius?,faction?,hp?}
    this.tracers = Array.from({length: tracerPoolSize}, () => ({active:false, from:null, to:null, bornAt:0}));
    this.audit = { presses:0, shots:0, hits:0, headHits:0, coverHits:0, misses:0,
                   reasons:{}, proxiesTested:0, tracersReused:0 };
  }
  registerProxy(p) { this.proxies.set(p.id, p); }
  removeProxy(id) { this.proxies.delete(id); }
  buyAmmo(n) { if (n > 0) this.reserve += n; return this.reserve; } // only way reserve grows
  setPhoneOpen(v) { this.phoneOpen = !!v; }
  tick(dt) { this.time += dt; this.heat = Math.max(0, this.heat - dt * 2);
    for (const t of this.tracers) if (t.active && this.time - t.bornAt > 0.09) t.active = false; }
  reload() {
    if (this.mag === this.magSize) return { ok:false, reason:'mag-full' };
    if (this.reserve <= 0) return { ok:false, reason:'no-reserve-buy-bullets' };
    this.reloadingUntil = this.time + 1.2; // simple reload (Pope)
    const take = Math.min(this.magSize - this.mag, this.reserve);
    this.mag += take; this.reserve -= take;
    return { ok:true, mag:this.mag, reserve:this.reserve };
  }
  _deny(reason) { this.audit.reasons[reason] = (this.audit.reasons[reason]||0)+1;
    return { fired:false, reason }; }
  // origin/dir: arrays. moveSpeed 0..1 (spread punishes firing on the move).
  fire(origin, dir, { moveSpeed = 0, shooterFaction = null } = {}) {
    this.audit.presses++;
    if (this.phoneOpen) return this._deny('phone-open');
    if (this.time < this.reloadingUntil) return this._deny('reloading');
    if (this.time < this.nextShotAt) return this._deny('cooldown');
    if (this.mag <= 0) { const r = this.reload(); // auto-reload on empty
      return this._deny(r.ok ? 'empty-auto-reloading' : r.reason); }
    this.mag--; this.nextShotAt = this.time + this.cooldown; this.audit.shots++;
    this.heat = Math.min(1, this.heat + 0.08);
    // spread: still is tight, moving/heat opens it (dustline pattern, own numbers)
    const spread = 0.002 + moveSpeed * 0.028 + this.heat * 0.006;
    const d = norm([dir[0] + (this.rng()-0.5)*2*spread,
                    dir[1] + (this.rng()-0.5)*2*spread,
                    dir[2] + (this.rng()-0.5)*2*spread]);
    // nearest hit among proxies ONLY, sorted by rough distance for early-out
    const candidates = [...this.proxies.values()]
      .map(p => ({ p, rough: dot(sub(p.center, origin), d) }))
      .filter(c => c.rough > -2 && c.rough < this.range + 2)
      .sort((a, b) => a.rough - b.rough);
    let best = null;
    for (const { p, rough } of candidates) {
      if (best && rough - p.radius > best.dist) break; // early-out: can't beat best
      this.audit.proxiesTested++;
      let dist = raySphere(origin, d, p.center, p.radius, this.range);
      let zone = 'body';
      if (p.kind === 'actor' && p.headCenter) {
        const hd = raySphere(origin, d, p.headCenter, p.headRadius ?? 0.22, this.range);
        if (hd !== null && (dist === null || hd <= dist + 0.5)) { dist = hd; zone = 'head'; }
      }
      if (dist !== null && (!best || dist < best.dist)) best = { p, dist, zone };
    }
    const endDist = best ? best.dist : this.range;
    const end = origin.map((v, i) => v + d[i] * endDist);
    const tracer = this.tracers.find(t => !t.active) || this.tracers[0];
    if (tracer.active) this.audit.tracersReused++;
    Object.assign(tracer, { active:true, from:[...origin], to:end, bornAt:this.time });
    if (!best) { this.audit.misses++; return { fired:true, hit:null, end, mag:this.mag }; }
    if (best.p.kind === 'cover') { this.audit.coverHits++;
      return { fired:true, hit:{ id:best.p.id, kind:'cover', dist:best.dist }, end, mag:this.mag }; }
    // actor hit: damage with falloff past half range; friendly fire named, not silent
    const falloff = best.dist <= this.range/2 ? 1 : Math.max(0.4, 1 - (best.dist - this.range/2) / this.range);
    const dmg = Math.round(this.damage * falloff * (best.zone === 'head' ? this.headMultiplier : 1));
    this.audit.hits++; if (best.zone === 'head') this.audit.headHits++;
    const friendly = shooterFaction && best.p.faction === shooterFaction;
    return { fired:true, end, mag:this.mag,
      hit:{ id:best.p.id, kind:'actor', zone:best.zone, dist:best.dist, damage:dmg,
            friendly:!!friendly, hitmarker: friendly ? 'friendly' : best.zone } };
  }
}
