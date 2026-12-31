// modules/core/npc-navigation.js — Real NPC A* pathfinding, crowd separation
// steering, daily district schedules & faction patrol routes (zero set dressing).
// Zero external deps; deterministic, unit-testable in Node.

export const WAYPOINTS = {
  pink_center:  { x: 0,   z: -4 },
  pink_cafe:    { x: -12, z: -2 },
  market_west:  { x: -18, z: 42 },
  market_east:  { x: 18,  z: 42 },
  rosa_counter: { x: -11, z: 26 },
  harbor_west:  { x: -14, z: 98 },
  harbor_east:  { x: 20,  z: 102 },
  war_row_n:    { x: 34,  z: -36 },
  war_row_s:    { x: 34,  z: -16 },
  police_n:     { x: 54,  z: -34 },
  police_s:     { x: 54,  z: -18 },
  west_plaza:   { x: -34, z: -14 },
};

export const FACTION_PATROLS = {
  receipts: ['war_row_n', 'war_row_s', 'market_east', 'war_row_s'],
  teal:     ['market_east', 'harbor_east', 'harbor_west', 'market_west'],
  police:   ['police_n', 'police_s', 'pink_center', 'police_n'],
  civ:      ['pink_cafe', 'market_west', 'market_east', 'pink_center', 'west_plaza'],
};

export function scheduleTargetFor(role, dayPhase) {
  if (role === 'sweeper') return dayPhase === 'night' ? WAYPOINTS.pink_cafe : WAYPOINTS.rosa_counter;
  if (role === 'skipper') return dayPhase === 'night' ? WAYPOINTS.market_east : WAYPOINTS.harbor_east;
  if (role === 'shopper') {
    if (dayPhase === 'dawn') return WAYPOINTS.market_west;
    if (dayPhase === 'midday') return WAYPOINTS.market_east;
    if (dayPhase === 'dusk') return WAYPOINTS.pink_cafe;
    return WAYPOINTS.pink_center;
  }
  return WAYPOINTS.pink_center;
}

/**
 * Lightweight 2D A* pathfinder on a coarse world grid (cellSize = 4m).
 */
export function findPathAStar(start, goal, isBlockedCell, cellSize = 4, maxIters = 240) {
  const sx = Math.round(start.x / cellSize), sz = Math.round(start.z / cellSize);
  const gx = Math.round(goal.x / cellSize),  gz = Math.round(goal.z / cellSize);
  if (sx === gx && sz === gz) return [{ x: goal.x, z: goal.z }];

  const key = (x, z) => `${x},${z}`;
  const open = [{ x: sx, z: sz, g: 0, f: Math.hypot(gx - sx, gz - sz) }];
  const cameFrom = new Map();
  const gScore = new Map([[key(sx, sz), 0]]);
  const closed = new Set();
  const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

  let iters = 0;
  while (open.length && iters++ < maxIters) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    const ck = key(cur.x, cur.z);
    if (cur.x === gx && cur.z === gz) {
      const path = [{ x: goal.x, z: goal.z }];
      let k = ck;
      while (cameFrom.has(k)) {
        const prev = cameFrom.get(k);
        path.unshift({ x: prev.x * cellSize, z: prev.z * cellSize });
        k = key(prev.x, prev.z);
      }
      return path;
    }
    closed.add(ck);
    for (const [dx, dz] of dirs) {
      const nx = cur.x + dx, nz = cur.z + dz;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;
      if (isBlockedCell && (nx !== gx || nz !== gz) && isBlockedCell(nx * cellSize, nz * cellSize)) continue;
      const tentative = cur.g + Math.hypot(dx, dz);
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { x: cur.x, z: cur.z });
        gScore.set(nk, tentative);
        open.push({ x: nx, z: nz, g: tentative, f: tentative + Math.hypot(gx - nx, gz - nz) });
      }
    }
  }
  return [{ x: goal.x, z: goal.z }]; // graceful direct fallback
}

/**
 * Craig Reynolds seek + arrive + crowd separation steering.
 */
export function computeSteering(agent, target, neighbors = [], maxSpeed = 3.2, sepRadius = 1.8) {
  let dx = target.x - agent.x;
  let dz = target.z - agent.z;
  const dist = Math.hypot(dx, dz);
  let vx = 0, vz = 0;
  if (dist > 0.25) {
    const arrive = dist < 2.2 ? dist / 2.2 : 1;
    vx = (dx / dist) * maxSpeed * arrive;
    vz = (dz / dist) * maxSpeed * arrive;
  }
  // Personal-space separation force so crowds spread naturally
  let sx = 0, sz = 0;
  for (const n of neighbors) {
    if (!n || n === agent) continue;
    const ndx = agent.x - n.x;
    const ndz = agent.z - n.z;
    const nd = Math.hypot(ndx, ndz);
    if (nd > 0.001 && nd < sepRadius) {
      const push = (sepRadius - nd) / sepRadius;
      sx += (ndx / nd) * push * 2.4;
      sz += (ndz / nd) * push * 2.4;
    }
  }
  vx += sx; vz += sz;
  const sp = Math.hypot(vx, vz);
  if (sp > maxSpeed) { vx = (vx / sp) * maxSpeed; vz = (vz / sp) * maxSpeed; }
  return { vx, vz, speed: Math.hypot(vx, vz), arrived: dist <= 0.35 };
}
