// Eye module: perception — how an NPC notices, doubts, then knows.
// why: Pope Dec 29-30 — factions visibly fight each other (not waiting
//   to shoot the player), chill moments, shooting caused by
//   interactions. Bark-director decides who shouts and faction-heat
//   tracks grudges, but nothing decides WHEN an NPC notices someone:
//   binary sight = instant aggro or blind guards, ducking behind a
//   crate = instant amnesia. Both read as fake.
// Research: dual-tier cones (focal 30-40deg half-angle long reach +
//   peripheral 70-85deg short + 1.5-2.5m proximity bubble), weighted
//   multi-point visibility (head/chest/pelvis/shoulders) so partial
//   cover fills slower, awareness 0-1 filling ~1.5s close/bright to
//   ~4s far/shadow and draining ~half rate, Schmitt hysteresis so
//   states don't flicker, hearing radii walk 6/run 14/gunshot 40m
//   attenuated through walls, noise alone never = combat (a sound
//   gives a position, not an identity), damage = instant combat,
//   last-known-position memory with decaying confidence, stepwise
//   de-escalation (combat->alert->suspicious->unaware, never a snap
//   back to patrol), every transition emits a readable signal.
//   Patterns only, no code copied, no clone run.
// Compared vs us: field ahead shipped sensors + editor tuning; ours ahead
//   zero-dep deterministic seam returning state+signals+LKP for the
//   existing stack (bark-director shouts the transition, faction
//   responders investigate LKP), house caps, per-target meters so
//   two guards track independently and factions can perceive each
//   other without the player present.
// design: one Perception per NPC. observe(target, dt) feeds sight;
//   hear({pos,radius,walls}) feeds sound; damage(from) instant.
//   Sight input is geometry the caller already has (dist, angleDeg,
//   visibleRatio 0-1 from its raycasts, light 0-1, speed, crouched)
//   — this module owns the meter, states, memory, signals, not rays.
//   Sim-only, no DOM/Three.
export const STATES = ['unaware','suspicious','alert','searching'];
const clamp01 = v => Math.max(0, Math.min(1, v));

export class Perception {
  constructor({ focalHalfAngle=35, focalRange=32, peripheralHalfAngle=80,
    peripheralRange=12, proximity=2.2, suspiciousAt=0.3, suspiciousExit=0.1,
    fillSecondsClose=1.5, fillSecondsFar=4, drainRatio=0.5,
    memorySeconds=12, searchSeconds=10, alertHoldSeconds=6,
    minAlertness=null, onSignal=null }={}) {
    Object.assign(this,{focalHalfAngle,focalRange,peripheralHalfAngle,
      peripheralRange,proximity,suspiciousAt,suspiciousExit,
      fillSecondsClose,fillSecondsFar,drainRatio,memorySeconds,
      searchSeconds,alertHoldSeconds,minAlertness,onSignal});
    this.t=0; this.state='unaware'; this.stateSince=0;
    this.targets=new Map(); // id -> {meter,lkp,lkpAt,confidence,seen}
    this.focusId=null; this.signals=[];
    this.stats={transitions:0,heard:0,ignoredSounds:0,damaged:0,alertCalls:0};
  }

  #target(id){
    if(!this.targets.has(id)) this.targets.set(id,
      {meter:0,lkp:null,lkpAt:-999,confidence:0,seen:false,heardAt:-999});
    return this.targets.get(id);
  }
  #setState(next,why){
    if(next===this.state) return null;
    // minimum-alertness floor: never drop below it while set
    if(this.minAlertness && STATES.indexOf(next)<STATES.indexOf(this.minAlertness)
       && STATES.indexOf(this.state)>=STATES.indexOf(this.minAlertness)) return null;
    const sig={from:this.state,to:next,why,at:this.t,
      channels:['pose','bark','ui']}; // no silent transition
    this.state=next; this.stateSince=this.t; this.stats.transitions++;
    this.signals.push(sig); this.onSignal?.(sig);
    return sig;
  }
  setMinAlertness(s){ this.minAlertness=s;
    if(s && STATES.indexOf(this.state)<STATES.indexOf(s)) this.#setState(s,'floor'); }

  // Which tier sees this geometry, or null. Cheapest first.
  tier({dist,angleDeg,visibleRatio=1}){
    if(visibleRatio<=0) return null;
    if(dist<=this.proximity) return 'proximity';
    if(dist<=this.focalRange && angleDeg<=this.focalHalfAngle) return 'focal';
    if(dist<=this.peripheralRange && angleDeg<=this.peripheralHalfAngle) return 'peripheral';
    return null;
  }
  fillRate({dist,visibleRatio=1,light=1,speed=0,crouched=false},tier){
    const range = tier==='peripheral'?this.peripheralRange:this.focalRange;
    const dFrac = clamp01(dist/Math.max(range,1));
    const secs = this.fillSecondsClose +
      (this.fillSecondsFar-this.fillSecondsClose)*dFrac;
    let rate = 1/secs;
    rate *= visibleRatio;                       // partial cover = slower
    rate *= 0.35+0.65*clamp01(light);           // shadow helps, never invis
    rate *= 1+Math.min(speed,6)*0.08;           // running is conspicuous
    if(crouched) rate*=0.6;
    if(tier==='peripheral') rate*=0.45;         // head-turn beat first
    if(tier==='proximity') rate=Math.max(rate,1/0.6);
    return rate;
  }

  observe({id,pos,dist,angleDeg,visibleRatio=1,light=1,speed=0,crouched=false},dt){
    if(!id||!(dt>0)) throw new Error('observe needs id + dt>0');
    const tg=this.#target(id);
    const tier=this.tier({dist,angleDeg,visibleRatio});
    if(tier){
      tg.meter=clamp01(tg.meter+
        this.fillRate({dist,visibleRatio,light,speed,crouched},tier)*dt);
      tg.seen=true; tg.lkp=pos?{...pos}:tg.lkp; tg.lkpAt=this.t;
      tg.confidence=1;
    } else {
      tg.seen=false;
      tg.meter=clamp01(tg.meter-(this.drainRatio/this.fillSecondsClose)*dt);
    }
    this.#reevaluate(id,tg);
    return {tier,meter:tg.meter,state:this.state};
  }

  hear({id=null,pos,radius,walls=0}={}){
    // walls attenuate: each solid wall cuts effective radius hard
    const eff=radius*Math.pow(0.35,walls);
    return {effectiveRadius:eff};
  }
  hearAt({id='unknown',pos,dist,radius,walls=0}={}){
    const eff=radius*Math.pow(0.35,walls);
    if(dist>eff){ this.stats.ignoredSounds++; return {heard:false,effectiveRadius:eff}; }
    const tg=this.#target(id);
    // a sound gives a position, not an identity: cap below alert
    tg.meter=Math.max(tg.meter,Math.min(0.55,this.suspiciousAt+0.15));
    tg.lkp=pos?{...pos}:tg.lkp; tg.lkpAt=this.t; tg.heardAt=this.t;
    tg.confidence=Math.max(tg.confidence,0.5);
    this.stats.heard++;
    if(this.state==='unaware') this.#setState('suspicious','heard');
    this.#pickFocus();
    return {heard:true,effectiveRadius:eff,state:this.state};
  }

  damage({id,pos}={}){
    const tg=this.#target(id);
    tg.meter=1; tg.lkp=pos?{...pos}:tg.lkp; tg.lkpAt=this.t; tg.confidence=1;
    this.stats.damaged++;
    this.#setState('alert','damaged'); // no ramp when shot
    this.#pickFocus();
    return {state:this.state};
  }

  // Alert ally shares LKP; receivers get suspicion, not certainty.
  alertCall({id,pos}={}){
    const tg=this.#target(id);
    tg.meter=Math.max(tg.meter,0.5);
    tg.lkp=pos?{...pos}:tg.lkp; tg.lkpAt=this.t;
    tg.confidence=Math.max(tg.confidence,0.6);
    this.stats.alertCalls++;
    if(this.state==='unaware') this.#setState('suspicious','alert-call');
    this.#pickFocus();
    return {state:this.state};
  }

  #pickFocus(){
    // sticky: keep current focus unless another meter beats it clearly
    let best=null,bestMeter=-1;
    for(const [id,tg] of this.targets)
      if(tg.meter>bestMeter){best=id;bestMeter=tg.meter;}
    if(!this.focusId) this.focusId=best;
    else {
      const cur=this.targets.get(this.focusId)?.meter??0;
      if(best!==this.focusId && bestMeter>cur+0.25) this.focusId=best;
    }
  }
  #reevaluate(id,tg){
    this.#pickFocus();
    if(tg.meter>=1) this.#setState('alert','meter-full');
    else if(tg.meter>=this.suspiciousAt && this.state==='unaware')
      this.#setState('suspicious','meter');
  }

  tick(dt){
    this.t+=dt;
    for(const tg of this.targets.values()){
      if(!tg.seen) tg.meter=clamp01(tg.meter-(this.drainRatio/this.fillSecondsClose)*dt);
      const age=this.t-tg.lkpAt;
      tg.confidence = tg.lkp? clamp01(1-age/this.memorySeconds):0;
      if(age>this.memorySeconds && !tg.seen){ tg.lkp=null; tg.confidence=0; }
    }
    const focus=this.focusId?this.targets.get(this.focusId):null;
    const inState=this.t-this.stateSince;
    // stepwise de-escalation, each step timed — never snap to unaware
    if(this.state==='alert' && focus && !focus.seen &&
       this.t-focus.lkpAt>this.alertHoldSeconds)
      this.#setState('searching','lost-target');
    else if(this.state==='searching' && inState>this.searchSeconds)
      this.#setState('suspicious','search-expired');
    else if(this.state==='suspicious' && inState>3 &&
       (!focus || focus.meter<this.suspiciousExit))
      this.#setState('unaware','calmed');
    return this.state;
  }

  investigatePoint(){
    const f=this.focusId?this.targets.get(this.focusId):null;
    return f?.lkp? {...f.lkp,confidence:f.confidence,age:this.t-f.lkpAt}:null;
  }
  validate(){
    const problems=[];
    if(this.suspiciousExit>=this.suspiciousAt) problems.push('no hysteresis band');
    if(this.peripheralRange>=this.focalRange) problems.push('peripheral must be shorter than focal');
    if(this.peripheralHalfAngle<=this.focalHalfAngle) problems.push('peripheral must be wider than focal');
    if(this.fillSecondsFar<this.fillSecondsClose) problems.push('far must fill slower than close');
    if(this.memorySeconds<this.alertHoldSeconds) problems.push('memory shorter than alert hold: LKP dies mid-search');
    return {ok:problems.length===0,problems};
  }
}
