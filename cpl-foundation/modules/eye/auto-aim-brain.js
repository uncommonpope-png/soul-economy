// The Eye cycle 8 — original pure logic, renderer-free.
// Pope law: auto-aim may stay; ring and shot must never disagree.
// Lessons grafted (ideas, no code copied): screen-space candidate ellipse
// + score screen-first/range-second (devcol UE5 lock-on, Samurai template);
// hysteresis margin 0.10 cuts flicker (Andrade Dec 27 2026 study);
// break range 1.2x acquire range, 1.5s lost-sight grace (devcol).
// Candidates arrive already projected: {id, sx, sy in -1..1 NDC-ish,
// range (m from player), alive, hostile, occluded}. Renderer owns
// projection + LOS ray; this brain owns who is locked and why.

export function createAutoAimBrain(opts = {}) {
  const cfg = {
    ellipseX: opts.ellipseX ?? 0.7,      // fraction of half-width
    ellipseY: opts.ellipseY ?? 0.7,
    acquireRange: opts.acquireRange ?? 40,
    breakRangeScale: opts.breakRangeScale ?? 1.2,
    hysteresis: opts.hysteresis ?? 0.10, // challenger must beat by this
    lostSightGrace: opts.lostSightGrace ?? 1.5,
    rangeWeight: opts.rangeWeight ?? 0.25,
  };
  let lockId = null, lostSight = 0;
  const events = [];
  const emit = (type, data) => events.push({ type, ...data });

  function score(c) {
    const ex = c.sx / cfg.ellipseX, ey = c.sy / cfg.ellipseY;
    const ellipse = Math.hypot(ex, ey);           // 0 centre, 1 edge
    return ellipse + cfg.rangeWeight * (c.range / cfg.acquireRange);
  }
  function eligible(c, forAcquire) {
    if (!c.alive) return 'dead';
    if (!c.hostile) return 'not-hostile';
    const maxRange = cfg.acquireRange * (forAcquire ? 1 : cfg.breakRangeScale);
    if (c.range > maxRange) return 'out-of-range';
    const ex = c.sx / cfg.ellipseX, ey = c.sy / cfg.ellipseY;
    // Incumbent tolerated slightly outside ellipse (exit cone wider).
    const limit = forAcquire ? 1 : 1.25;
    if (Math.hypot(ex, ey) > limit) return 'off-screen-ellipse';
    if (forAcquire && c.occluded) return 'occluded';
    return null;
  }

  // One call per frame. Returns THE answer: ring target === shot target.
  function update(candidates, dt = 0) {
    const byId = new Map(candidates.map(c => [c.id, c]));
    const rejected = {};
    const pool = [];
    for (const c of candidates) {
      const why = eligible(c, c.id !== lockId);
      if (why) rejected[c.id] = why; else pool.push(c);
    }
    pool.sort((a, b) => score(a) - score(b));
    const best = pool[0] ?? null;
    const incumbent = lockId ? byId.get(lockId) : null;

    if (lockId) {
      if (!incumbent || !incumbent.alive) {
        emit('lock-broken', { id: lockId, reason: !incumbent ? 'gone' : 'dead' });
        lockId = null; lostSight = 0;
      } else if (rejected[lockId] && rejected[lockId] !== 'occluded') {
        emit('lock-broken', { id: lockId, reason: rejected[lockId] });
        lockId = null; lostSight = 0;
      } else if (incumbent.occluded) {
        lostSight += dt;
        if (lostSight > cfg.lostSightGrace) {
          emit('lock-broken', { id: lockId, reason: 'lost-sight' });
          lockId = null; lostSight = 0;
        }
      } else lostSight = 0;
    }

    if (lockId && best && best.id !== lockId) {
      const inc = byId.get(lockId);
      if (score(best) < score(inc) - cfg.hysteresis) {
        emit('lock-switched', { from: lockId, to: best.id,
          margin: +(score(inc) - score(best)).toFixed(3) });
        lockId = best.id; lostSight = 0;
      } else {
        emit('challenger-held-off', { incumbent: lockId, challenger: best.id });
      }
    } else if (!lockId && best && !eligible(best, true)) {
      // Acquire rules re-checked: a just-broken incumbent was only in the
      // pool under keep-rules (e.g. occluded grace) and must not re-acquire.
      lockId = best.id; lostSight = 0;
      emit('lock-acquired', { id: lockId, score: +score(best).toFixed(3) });
    }

    const locked = lockId ? byId.get(lockId) : null;
    return {
      ringTargetId: lockId,               // draw ring here
      shotTargetId: lockId,               // fire resolves here — same value
      canShoot: !!locked && !locked.occluded,
      shootBlockedReason: !locked ? 'no-lock' : locked.occluded ? 'occluded-grace' : null,
      lostSight: +lostSight.toFixed(3),
      rejected,
      ranked: pool.map(c => ({ id: c.id, score: +score(c).toFixed(3) })),
    };
  }

  // Player flicks to next target: cycle ranked pool excluding current.
  function switchTarget(candidates) {
    const pool = candidates.filter(c => !eligible(c, true))
      .sort((a, b) => score(a) - score(b));
    if (!pool.length) return null;
    const i = pool.findIndex(c => c.id === lockId);
    const next = pool[(i + 1) % pool.length];
    if (next.id !== lockId) emit('lock-switched', { from: lockId, to: next.id, reason: 'player-flick' });
    lockId = next.id; lostSight = 0;
    return lockId;
  }

  return { update, switchTarget, score, events,
           get lockId() { return lockId; }, cfg };
}
