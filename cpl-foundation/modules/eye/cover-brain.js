// Eye module: cover-brain — where an NPC fights from, and when it moves.
// why: Pope Dec 29-30 — factions visibly fight each other, chill
//   moments, shooting caused by interactions. Perception (last run)
//   decides WHEN an NPC notices; nothing decided WHERE it fights
//   from. Standing in the open trading shots reads as turrets, and
//   a whole squad piling on one crate reads as broken.
// Research: cover points authored/sampled with facing, height, peek
//   sides, capacity; score = protected (required/large) + can-shoot-
//   from-peek (large) + preferred range band + travel cost (never
//   run across the open) + facing dot + danger/influence (negative)
//   + occupied excluded; budget 6-12 candidates, decide 1-2s, not
//   every tick; profiles (timid/defensive/balanced/aggressive/
//   sniper/reckless) = same points, different enemy; reservation
//   broker with short-lived claims so same-frame askers never share
//   a spot; stance from height (crouch low / stand tall), corner
//   peek left/right, flank warning when threat crosses cover line
//   (>90deg) BEFORE damage; suppression meter 0-1 pinned-down with
//   decay; peek turns so ~half a squad is out at once, each ~2s
//   then rest; score against perception memory (LKP), never
//   omniscient threat truth; debug breakdown term by term.
//   Cloned+studied mshaheerz/fpp-tpp-shooter-starter (Apache-2.0,
//   cover-study/, read-only, no code copied/run): ring sampling
//   around agent, hide proof at two body heights, peek = same spot
//   if low else step aside, taken-spot spacing, gain>=3m advance
//   cover-to-cover from far. Theirs is geometry-coupled; ours is
//   the scoring/brain seam above any sampler.
// Compared vs us: field ahead shipped navmesh bake, editor tuning,
//   vaulting, live 3D debug; ours ahead zero-dep deterministic seam
//   fusing profile scoring + reservations + suppression + flank
//   relocate + peek turns in one testable module, score breakdown
//   returned for Everything Building, hysteresis so NPCs don't
//   thrash between near-equal crates, suppression feeds bark-
//   director ("pinned!") and perception LKP is the threat input.
// design: caller owns raycasts/geometry. Points: {id,x,z,height:
//   'low'|'tall',facingDeg,peekSides:['left','right'],danger 0-1}.
//   choose() takes evaluations {pointId:{protected 0-1,canShoot,
//   travelCost,exposure 0-1}} from caller's budgeted rays; missing
//   evaluation = unevaluated, never assumed safe. Sim-only.
export const PROFILES = {
  timid:      { range:[14,26], w:{protect:5,shoot:1,range:1,travel:2,facing:1,danger:4,exposure:4}, holdSeconds:8,  requireShoot:false },
  defensive:  { range:[10,20], w:{protect:4,shoot:2,range:1,travel:1.5,facing:1,danger:3,exposure:3}, holdSeconds:10, requireShoot:true },
  balanced:   { range:[8,18],  w:{protect:3,shoot:3,range:1.5,travel:1.5,facing:1,danger:2,exposure:2}, holdSeconds:7, requireShoot:true },
  aggressive: { range:[4,11],  w:{protect:2,shoot:4,range:2,travel:1,facing:0.5,danger:1,exposure:1}, holdSeconds:4, requireShoot:true },
  sniper:     { range:[22,45], w:{protect:3,shoot:5,range:3,travel:1,facing:1,danger:2,exposure:2}, holdSeconds:14, requireShoot:true },
  reckless:   { range:[2,8],   w:{protect:1,shoot:4,range:2,travel:0.5,facing:0.5,danger:0.5,exposure:0.5}, holdSeconds:3, requireShoot:true },
};
const clamp01 = v => Math.max(0, Math.min(1, v));
const dist = (a,b) => Math.hypot(a.x-b.x, a.z-b.z);
const angDiff = (a,b) => { let d = Math.abs(a-b) % 360; return d > 180 ? 360-d : d; };

export class CoverBrain {
  constructor({ reservationSeconds=6, relocateMargin=1.5, maxCandidates=12,
    suppressionDecayPerSec=0.18, pinnedAt=0.65, onSignal=null }={}) {
    Object.assign(this,{reservationSeconds,relocateMargin,maxCandidates,
      suppressionDecayPerSec,pinnedAt,onSignal});
    this.t=0; this.points=new Map(); this.claims=new Map(); // pointId->{agentId,until}
    this.agents=new Map(); // id->{pointId,since,suppression,lastNearMissAt}
    this.signals=[]; this.stats={choices:0,noCover:0,relocates:0,flankWarnings:0,pinned:0};
  }
  #signal(type,data){ const s={t:this.t,type,...data}; this.signals.push(s);
    if(this.onSignal) this.onSignal(s); return s; }
  #agent(id){ if(!this.agents.has(id)) this.agents.set(id,
    {pointId:null,since:0,suppression:0,lastNearMissAt:-999}); return this.agents.get(id); }

  addPoint(p){ if(!p?.id || !isFinite(p.x) || !isFinite(p.z))
      throw new Error('cover point needs id,x,z');
    this.points.set(p.id,{height:'tall',facingDeg:0,peekSides:['left','right'],
      danger:0,...p}); return this.points.get(p.id); }
  removePoint(id){ this.points.delete(id); this.claims.delete(id);
    for(const a of this.agents.values()) if(a.pointId===id) a.pointId=null; }

  #claimedByOther(pointId,agentId){ const c=this.claims.get(pointId);
    return !!c && c.agentId!==agentId && c.until>this.t; }

  // Score one point; returns {score,terms,rejected} — breakdown is
  // the debug card, never a bare number nobody can grade.
  scorePoint(point,{agentPos,threatPos,profile='balanced',evaluation}={}){
    const prof=PROFILES[profile]; if(!prof) throw new Error('unknown profile '+profile);
    if(!evaluation) return {score:-Infinity,terms:{},rejected:'unevaluated'};
    const {protected:prot=0,canShoot=false,travelCost=null,exposure=0}=evaluation;
    if(prot<=0) return {score:-Infinity,terms:{protect:0},rejected:'not-protected'};
    if(prof.requireShoot && !canShoot)
      return {score:-Infinity,terms:{protect:prot},rejected:'cannot-shoot'};
    const dThreat=dist(point,threatPos), travel=travelCost ?? dist(agentPos,point);
    const [lo,hi]=prof.range;
    const rangeFit = dThreat<lo ? Math.max(0,1-(lo-dThreat)/lo)
      : dThreat>hi ? Math.max(0,1-(dThreat-hi)/hi) : 1;
    const toThreatDeg=Math.atan2(threatPos.z-point.z,threatPos.x-point.x)*180/Math.PI;
    const facingFit=Math.max(0,Math.cos(angDiff(point.facingDeg,toThreatDeg)*Math.PI/180));
    const terms={
      protect: prof.w.protect*clamp01(prot),
      shoot:   prof.w.shoot*(canShoot?1:0),
      range:   prof.w.range*rangeFit,
      travel: -prof.w.travel*Math.min(1,travel/20),
      facing:  prof.w.facing*facingFit,
      danger: -prof.w.danger*clamp01(point.danger),
      exposure:-prof.w.exposure*clamp01(exposure),
    };
    return {score:Object.values(terms).reduce((a,b)=>a+b,0),terms,rejected:null,
      dThreat,travel,rangeFit};
  }

  // Pick + reserve. Candidates pre-filtered by distance (cheap sums
  // first, caller's rays already spent only on evaluations given).
  choose({agentId,agentPos,threatPos,profile='balanced',evaluations={}}={}){
    const agent=this.#agent(agentId);
    const cands=[...this.points.values()]
      .filter(p=>!this.#claimedByOther(p.id,agentId))
      .sort((a,b)=>dist(agentPos,a)-dist(agentPos,b))
      .slice(0,this.maxCandidates);
    let best=null;
    for(const p of cands){
      const s=this.scorePoint(p,{agentPos,threatPos,profile,evaluation:evaluations[p.id]});
      if(s.rejected) continue;
      if(!best || s.score>best.score) best={point:p,...s};
    }
    if(!best){ this.stats.noCover++;
      this.#signal('no-cover',{agentId,profile});
      return null; }
    // Hysteresis: keep current spot unless beaten by margin, so two
    // near-equal crates don't ping-pong an NPC across the street.
    if(agent.pointId && agent.pointId!==best.point.id){
      const cur=this.points.get(agent.pointId);
      const curScore=cur ? this.scorePoint(cur,{agentPos,threatPos,profile,
        evaluation:evaluations[cur.id]}) : null;
      if(curScore && !curScore.rejected && best.score-curScore.score<this.relocateMargin)
        best={point:cur,...curScore,keptByHysteresis:true};
    }
    if(agent.pointId && agent.pointId!==best.point.id) this.release(agentId);
    this.claims.set(best.point.id,{agentId,until:this.t+this.reservationSeconds});
    if(agent.pointId!==best.point.id){ agent.pointId=best.point.id; agent.since=this.t; }
    this.stats.choices++;
    const stance=best.point.height==='low'?'crouch':'stand';
    const peekSide=best.point.height==='low'?'over'
      :(best.point.peekSides?.[0] ?? 'left');
    this.#signal('cover-chosen',{agentId,pointId:best.point.id,stance,peekSide});
    return {...best,stance,peekSide,profile};
  }

  release(agentId){ const a=this.#agent(agentId);
    if(a.pointId){ const c=this.claims.get(a.pointId);
      if(c?.agentId===agentId) this.claims.delete(a.pointId); a.pointId=null; } }
  renew(agentId){ const a=this.#agent(agentId);
    if(a.pointId) this.claims.set(a.pointId,{agentId,until:this.t+this.reservationSeconds}); }

  // Threat crossed the cover line: cover faces threat within 90deg
  // or it is decoration. Warn BEFORE damage lands.
  isFlanked(agentId,threatPos){ const a=this.#agent(agentId);
    const p=a.pointId && this.points.get(a.pointId); if(!p) return false;
    const toThreatDeg=Math.atan2(threatPos.z-p.z,threatPos.x-p.x)*180/Math.PI;
    return angDiff(p.facingDeg,toThreatDeg)>90; }

  // Why move? Explicit reasons, caller/bark can say them out loud.
  relocateReason(agentId,{threatPos,profile='balanced',coverValid=true}={}){
    const a=this.#agent(agentId), prof=PROFILES[profile];
    if(!a.pointId) return 'no-cover';
    if(!coverValid || !this.points.has(a.pointId)) return 'cover-invalid';
    if(threatPos && this.isFlanked(agentId,threatPos)){
      this.stats.flankWarnings++; this.#signal('flanked',{agentId}); return 'flanked'; }
    if(this.isPinned(agentId) && this.t-a.since>prof.holdSeconds) return 'pinned-too-long';
    if(this.t-a.since>prof.holdSeconds*2.5) return 'stale-position';
    return null;
  }

  // Suppression: near misses pin, hits are perception/damage's job.
  nearMiss(agentId,{intensity=0.34}={}){ const a=this.#agent(agentId);
    const was=this.isPinned(agentId);
    a.suppression=clamp01(a.suppression+intensity); a.lastNearMissAt=this.t;
    if(!was && this.isPinned(agentId)){ this.stats.pinned++;
      this.#signal('pinned',{agentId,suppression:a.suppression}); }
    return a.suppression; }
  suppression(agentId){ return this.#agent(agentId).suppression; }
  isPinned(agentId){ return this.suppression(agentId)>=this.pinnedAt; }
  // Pinned NPCs peek less and shoot worse — readable, not a stun.
  peekWillingness(agentId){ return clamp01(1-this.suppression(agentId)*0.85); }
  accuracyMultiplier(agentId){ return clamp01(1-this.suppression(agentId)*0.5); }

  tick(dt){ this.t+=dt;
    for(const a of this.agents.values())
      a.suppression=clamp01(a.suppression-this.suppressionDecayPerSec*dt);
    for(const [pid,c] of this.claims) if(c.until<=this.t) this.claims.delete(pid);
  }
  validate(){ const errs=[];
    for(const [pid,c] of this.claims) if(!this.points.has(pid)) errs.push('claim on missing '+pid);
    const seen=new Map();
    for(const [pid,c] of this.claims){ if(seen.has(c.agentId) && seen.get(c.agentId)!==pid)
      errs.push('agent '+c.agentId+' holds two spots'); seen.set(c.agentId,pid); }
    for(const [id,a] of this.agents) if(a.suppression<0||a.suppression>1)
      errs.push('suppression out of range '+id);
    return {ok:errs.length===0,errors:errs}; }
}

// Peek turns: ~half the squad out at once, ~2s out, then rest —
// so return fire staggers instead of a synchronized pop-up row.
export class PeekTurns {
  constructor({fraction=0.5,peekSeconds=2,restSeconds=1.6}={}){
    Object.assign(this,{fraction,peekSeconds,restSeconds});
    this.t=0; this.out=new Map(); this.restUntil=new Map(); this.members=new Set();
  }
  join(id){ this.members.add(id); }
  leave(id){ this.members.delete(id); this.out.delete(id); this.restUntil.delete(id); }
  capacity(){ return Math.max(1,Math.floor(this.members.size*this.fraction)); }
  request(id,{willingness=1}={}){ this.join(id);
    if(this.out.has(id)) return true;
    if(willingness<0.25) return false; // pinned: stays down
    if((this.restUntil.get(id)??-999)>this.t) return false;
    if(this.out.size>=this.capacity()) return false;
    this.out.set(id,this.t+this.peekSeconds); return true; }
  duck(id){ if(this.out.delete(id)) this.restUntil.set(id,this.t+this.restSeconds); }
  isOut(id){ return this.out.has(id); }
  tick(dt){ this.t+=dt;
    for(const [id,until] of [...this.out]) if(until<=this.t) this.duck(id); }
}
