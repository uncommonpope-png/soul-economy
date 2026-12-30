// Eye module: bark-director — who may shout, which line, or nobody.
// why: Pope Dec 30 — gangster talking/screaming, chill moments not
//   constant chaos, voices less robotic. Soundboard queues ONE voice
//   with per-speaker cooldown, but a whole squad can echo the same
//   line back-to-back and far-off NPCs shout over the scene.
// research: BarkDirector (Fab listing, patterns only) — priority,
//   TWO cooldowns (speaker stops monologue, line stops echo),
//   no-repeat memory, simultaneous cap per listener, earshot,
//   cutscene mute discards, every refusal carries its reason.
//   Rod and Reef ambient barks — global spacing, shuffled deck,
//   availability gate shared with menus. Roseblox (MIT, cloned
//   2026-12-30, studied): ability cooldowns only, no bark layer.
// compared: field ahead shipped audio + editor; ours ahead zero-dep
//   deterministic gate in front of soundboard (returns play/refuse
//   + reason, plays no audio itself), per-listener cap, house
//   chill spacing that relaxes only for high priority.
// design: request({speaker,lineId,priority,dist,dur}) -> decision.
//   Strictly-higher priority interrupts lowest playing line; equal
//   never interrupts (stuttering-radio guard). Muted (cutscene/
//   dialogue) discards, never queues. Refusals counted by reason
//   so silence is debuggable. Sim-only, no DOM/Web Audio.
export const REFUSALS = ['muted','earshot','speaker-cooldown','line-cooldown','repeat','cap','lower-priority','spacing'];
export class BarkDirector {
  constructor({ maxSimultaneous=2, speakerCooldown=4, lineCooldown=12,
    earshot=45, repeatMemory=6, repeatWindow=20, spacing=0.9, onPlay=null }={}) {
    Object.assign(this,{maxSimultaneous,speakerCooldown,lineCooldown,earshot,repeatMemory,repeatWindow,spacing,onPlay});
    this.t=0; this.playing=[]; this.muted=false;
    this.speakerUntil=new Map(); this.lineUntil=new Map();
    this.recent=[]; this.lastStart=-999;
    this.stats={played:0,interrupted:0,refused:Object.fromEntries(REFUSALS.map(r=>[r,0]))};
  }
  setMuted(m){ this.muted=!!m; if(m){ this.playing=[]; } } // discard, don't save up
  tick(dt){ this.t+=dt; this.playing=this.playing.filter(p=>p.endsAt>this.t); }
  #refuse(reason,extra={}){ this.stats.refused[reason]++;
    return {play:false,reason,...extra}; }
  request({speaker,lineId,priority=1,dist=0,dur=1.6}={}) {
    if(!speaker||!lineId) throw new Error('bark needs speaker + lineId');
    if(this.muted) return this.#refuse('muted');
    if(dist>this.earshot) return this.#refuse('earshot',{dist});
    if((this.speakerUntil.get(speaker)??-999)>this.t)
      return this.#refuse('speaker-cooldown',{until:this.speakerUntil.get(speaker)});
    if((this.lineUntil.get(lineId)??-999)>this.t)
      return this.#refuse('line-cooldown',{until:this.lineUntil.get(lineId)});
    this.recent=this.recent.filter(r=>this.t-r.at<this.repeatWindow);
    if(this.recent.some(r=>r.lineId===lineId)) return this.#refuse('repeat');
    // chill spacing: low-priority barks don't machine-gun; urgent pass
    if(priority<3 && this.t-this.lastStart<this.spacing)
      return this.#refuse('spacing');
    let interrupted=null;
    if(this.playing.length>=this.maxSimultaneous){
      const lowest=[...this.playing].sort((a,b)=>a.priority-b.priority)[0];
      if(priority<=lowest.priority) return this.#refuse(
        this.playing.some(p=>p.priority>=priority)?'lower-priority':'cap');
      interrupted=lowest;
      this.playing=this.playing.filter(p=>p!==lowest);
      this.stats.interrupted++;
    }
    const bark={speaker,lineId,priority,startedAt:this.t,endsAt:this.t+dur};
    this.playing.push(bark); this.lastStart=this.t;
    this.speakerUntil.set(speaker,this.t+dur+this.speakerCooldown);
    this.lineUntil.set(lineId,this.t+this.lineCooldown);
    this.recent.push({lineId,at:this.t});
    if(this.recent.length>this.repeatMemory) this.recent.shift();
    this.stats.played++;
    const decision={play:true,bark,interrupted:interrupted?.lineId??null};
    this.onPlay?.(decision);
    return decision;
  }
  validate(){
    const errors=[];
    if(this.maxSimultaneous<1) errors.push('maxSimultaneous<1');
    if(this.lineCooldown<this.speakerCooldown)
      errors.push('line cooldown shorter than speaker: echo possible');
    if(this.earshot<=0) errors.push('earshot<=0');
    return {ok:errors.length===0,errors,stats:this.stats,
      playing:this.playing.map(p=>p.lineId)};
  }
}
