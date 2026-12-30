// The Eye — dialogue-map-brain.js (original, pure logic, no DOM/audio)
// Pope Dec 30: chill moments, multiple-choice dialogue where the player
// character ACTUALLY SPEAKS the chosen line and the NPC replies through a
// dialogue map; soundboard tied to authored lines. Studied ink (knots,
// once-only * vs sticky + choices, visit counts, VAR) and Yarn Spinner
// (nodes, options, <<commands>>, variable storage outside UI) — both MIT,
// cloned inkjs study-only, NOT run/imported. This is the small data runner
// those docs recommend when lines/choices/flags are enough: no new language,
// conditions are DATA ({var,op,value}) never eval'd strings, so Pope-authored
// maps are safe to load and validate before they ship.
//
// Node shape (authored data, e.g. from the soundboard/story bible):
// { id, speaker, text, emotion?, chill?:true, commands?:[{name,args}],
//   choices?:[{ id, label, spoken?, to, once?, if?:cond, set?:{k:v},
//               add?:{k:n}, rel?:n, commands?:[...] }],
//   next?: nodeId|'END' }
// label = button text; spoken = line player character says aloud (defaults
// to label). text/spoken interpolate {$var}. rel = relationship delta.

export function validateMap(map) {
  const errors = [], warnings = [];
  const nodes = map?.nodes ?? {};
  if (!map?.start || !nodes[map.start]) errors.push(`start node missing: ${map?.start}`);
  const targets = new Set();
  for (const [id, n] of Object.entries(nodes)) {
    if (n.id && n.id !== id) warnings.push(`node key ${id} != id ${n.id}`);
    if (!n.text && !n.choices?.length && !n.next) warnings.push(`empty node: ${id}`);
    const seenChoice = new Set();
    for (const c of n.choices ?? []) {
      if (seenChoice.has(c.id)) errors.push(`dup choice ${c.id} in ${id}`);
      seenChoice.add(c.id);
      if (!c.label) errors.push(`choice ${c.id} in ${id} has no label`);
      if (c.to !== 'END' && !nodes[c.to]) errors.push(`choice ${c.id} in ${id} -> missing ${c.to}`);
      else targets.add(c.to);
    }
    if (n.next && n.next !== 'END' && !nodes[n.next]) errors.push(`${id} next -> missing ${n.next}`);
    else if (n.next) targets.add(n.next);
    if (!n.choices?.length && !n.next) warnings.push(`dead end (implicit END): ${id}`);
  }
  // reachability from start
  const seen = new Set(); const stack = map?.start ? [map.start] : [];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id) || !nodes[id]) continue;
    seen.add(id);
    for (const c of nodes[id].choices ?? []) stack.push(c.to);
    if (nodes[id].next) stack.push(nodes[id].next);
  }
  for (const id of Object.keys(nodes)) if (!seen.has(id)) warnings.push(`unreachable: ${id}`);
  return { ok: errors.length === 0, errors, warnings, reachable: seen.size, total: Object.keys(nodes).length };
}

const OPS = {
  '==': (a, b) => a === b, '!=': (a, b) => a !== b,
  '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b,
  truthy: (a) => !!a, falsy: (a) => !a,
};
export function evalCond(cond, vars, visited = {}) {
  if (!cond) return true;
  if (Array.isArray(cond.all)) return cond.all.every(c => evalCond(c, vars, visited));
  if (Array.isArray(cond.any)) return cond.any.some(c => evalCond(c, vars, visited));
  if (cond.not) return !evalCond(cond.not, vars, visited);
  const lhs = cond.visited ? (visited[cond.visited] ?? 0) : vars[cond.var];
  const op = OPS[cond.op ?? 'truthy'];
  return op ? op(lhs, cond.value) : false; // unknown op fails closed, never eval
}
export const interpolate = (text, vars) =>
  String(text ?? '').replace(/\{\$(\w+)\}/g, (_, k) => vars[k] ?? '');

// Runner: state lives outside UI (vars/visited/usedOnce/rel survive saves).
// heat: faction heat 0..1 from faction-brain; a chill node suspends when
// heat crosses heatInterrupt (default .75) so combat can break in, and
// resume() returns to the exact suspended node — chill is not lost.
export function createDialogue(map, opts = {}) {
  const v = validateMap(map);
  if (!v.ok) throw new Error('invalid dialogue map: ' + v.errors.join('; '));
  const state = {
    nodeId: null, vars: { ...(map.vars ?? {}), ...(opts.vars ?? {}) },
    visited: {}, usedOnce: new Set(), rel: opts.rel ?? 0,
    suspended: null, ended: false, log: [],
  };
  const heatInterrupt = opts.heatInterrupt ?? 0.75;
  const node = () => map.nodes[state.nodeId];

  function enter(id) {
    if (id === 'END' || !id) { state.ended = true; state.nodeId = null; return view(); }
    state.nodeId = id; state.ended = false;
    state.visited[id] = (state.visited[id] ?? 0) + 1;
    const n = node();
    for (const [k, val] of Object.entries(n.set ?? {})) state.vars[k] = val;
    state.log.push({ speaker: n.speaker, text: interpolate(n.text, state.vars) });
    return view();
  }
  function choices() {
    if (state.ended || !node()) return [];
    return (node().choices ?? [])
      .filter(c => !(c.once && state.usedOnce.has(state.nodeId + ':' + c.id)))
      .filter(c => evalCond(c.if, state.vars, state.visited))
      .map(c => ({ id: c.id, label: interpolate(c.label, state.vars),
                   spoken: interpolate(c.spoken ?? c.label, state.vars) }));
  }
  function view(extra = {}) {
    const n = state.ended ? null : node();
    return {
      ended: state.ended, nodeId: state.nodeId,
      line: n ? { speaker: n.speaker, text: interpolate(n.text, state.vars),
                  emotion: n.emotion ?? 'calm', chill: !!n.chill } : null,
      choices: choices(), commands: n?.commands ?? [],
      vars: { ...state.vars }, rel: state.rel, ...extra,
    };
  }
  return {
    start: (id = map.start) => enter(id),
    view,
    // Returns the spoken player line FIRST (game speaks it via voice brain),
    // then the NPC node it leads to. Effects apply once, on choose.
    choose(choiceId) {
      const c = (node()?.choices ?? []).find(x => x.id === choiceId);
      if (!c || !choices().some(x => x.id === choiceId))
        return view({ error: `choice unavailable: ${choiceId}` });
      if (c.once) state.usedOnce.add(state.nodeId + ':' + c.id);
      for (const [k, val] of Object.entries(c.set ?? {})) state.vars[k] = val;
      for (const [k, val] of Object.entries(c.add ?? {})) state.vars[k] = (state.vars[k] ?? 0) + val;
      state.rel += c.rel ?? 0;
      const spoken = { speaker: opts.playerName ?? 'Player',
                       text: interpolate(c.spoken ?? c.label, state.vars),
                       emotion: c.emotion ?? 'calm' };
      state.log.push(spoken);
      const next = enter(c.to);
      return { ...next, spoken, choiceCommands: c.commands ?? [] };
    },
    advance() { // no-choice node: follow next (gather/join point)
      if (state.ended || choices().length) return view({ error: 'choices pending or ended' });
      return enter(node()?.next ?? 'END');
    },
    // Call each tick with faction heat. Interrupts chill talk only.
    tickHeat(heat) {
      const n = state.ended ? null : node();
      if (n?.chill && heat >= heatInterrupt && !state.suspended) {
        state.suspended = state.nodeId;
        return view({ interrupted: true, resumeNode: state.suspended });
      }
      return view({ interrupted: false });
    },
    resume() {
      if (!state.suspended) return view({ error: 'nothing suspended' });
      const id = state.suspended; state.suspended = null;
      return enter(id); // visited++ lets authors write "where were we" lines
    },
    save: () => ({ nodeId: state.nodeId, vars: { ...state.vars }, visited: { ...state.visited },
                   usedOnce: [...state.usedOnce], rel: state.rel, ended: state.ended }),
    load(s) { Object.assign(state, { ...s, usedOnce: new Set(s.usedOnce ?? []), suspended: null, log: [] }); return view(); },
    get log() { return [...state.log]; },
  };
}
