// Eye cycle 14 — plushie-drop loot brain (original code, study-only graft
// of ideas: Gridwright loot feel — even-split burst ring+jitter, landed-only
// accelerating magnet; Excoris collectible FX — pooled visuals, one shared
// loop, glint not glow, rarity by motion/beam not size; RPGJS loot —
// magnet/touch/action collect modes, server owns records; Kingsfoil item
// magnet — pickup delay so the drop is seen landing first).
// Pope Dec 30: killed people burst/drop many plushies, pick up to supply;
// bigger kill confirm with dollar/plushie sounds.
// Pure data, no THREE, no DOM, seeded deterministic. Renderer pools visuals
// from snapshot(); this brain owns records, physics-lite, magnet, supply.
// Better-version claims vs studied systems:
//  - Hard pool cap with stack-merge: when active drops hit maxActive, new
//    commons merge into the oldest same-kind stack instead of spawning a
//    new visual — kill bursts can never explode draw calls (our 2,333-mesh
//    lesson). Rare+ never merges away; it evicts/merges a common instead.
//  - Landed-only magnet + 0.4s seen-landing delay, accelerating pull with
//    speed cap and no-overshoot step: catches a running player, never
//    sticky-lerps, never steals a drop mid-air across a fight.
//  - Combo pitch ladder: rapid collects climb semitones (cap 12, 0.6s
//    window) so a burst becomes a melody — event carries pitch for the
//    soundboard; rarity adds its own base offset, not just volume.
//  - Rarity by motion: rare bobs slower, glints oftener, beam flag on;
//    size stays honest. Glint events are phase-seeded, one shared loop.
export function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const RARITIES={
  common:{weight:70,supply:1,beam:false,glintEvery:[2.2,3.2],bobRate:2.4,pitch:0},
  rare:{weight:22,supply:3,beam:true,glintEvery:[1.2,2.0],bobRate:1.6,pitch:4},
  epic:{weight:7,supply:8,beam:true,glintEvery:[0.8,1.4],bobRate:1.1,pitch:7},
  legendary:{weight:1,supply:25,beam:true,glintEvery:[0.5,0.9],bobRate:0.8,pitch:12},
};
export function createLoot(cfgIn={}){
  const cfg={seed:222,maxActive:120,magnetRadius:7,collectRadius:1.1,
    magnetAccel:38,magnetMax:26,magnetStart:3.5,landDelay:0.4,
    gravity:22,bounce:0.42,comboWindow:0.6,comboCap:12,despawnAfter:180,
    kinds:['plushie'],...cfgIn};
  const rng=mulberry32(cfg.seed);
  const drops=new Map(); let nextId=1, time=0;
  const supply={total:0,byKind:{},byRarity:{}};
  let combo=0, comboT=-99;
  const pickRarity=(table)=>{
    const names=Object.keys(table||RARITIES); let tot=0;
    for(const n of names)tot+=(table?table[n]:RARITIES[n].weight);
    let r=rng()*tot;
    for(const n of names){r-=(table?table[n]:RARITIES[n].weight);if(r<=0)return n}
    return names[0];
  };
  function spawnOne(x,z,kind,rarity,angle,speed,up,events){
    // Pool cap: merge commons into oldest same-kind stack; rare+ forces a
    // common merge/evict so a legendary is never silently swallowed.
    if(drops.size>=cfg.maxActive){
      let oldestCommon=null,oldestSame=null;
      for(const d of drops.values()){
        if(d.rarity==='common'&&(!oldestCommon||d.id<oldestCommon.id))oldestCommon=d;
        if(d.kind===kind&&d.rarity===rarity&&(!oldestSame||d.id<oldestSame.id))oldestSame=d;
      }
      if(rarity==='common'&&oldestSame){oldestSame.stack++;events.push({type:'merge',id:oldestSame.id,stack:oldestSame.stack});return oldestSame}
      if(oldestCommon&&rarity!=='common'){ // make room, value not lost: stack onto another common if any
        let other=null;for(const d of drops.values())if(d!==oldestCommon&&d.rarity==='common'&&d.kind===oldestCommon.kind){other=d;break}
        if(other){other.stack+=oldestCommon.stack;events.push({type:'merge',id:other.id,stack:other.stack})}
        else events.push({type:'evict',id:oldestCommon.id,kind:oldestCommon.kind,stack:oldestCommon.stack});
        drops.delete(oldestCommon.id);
      } else if(oldestSame){oldestSame.stack++;events.push({type:'merge',id:oldestSame.id,stack:oldestSame.stack});return oldestSame}
      else {events.push({type:'drop-overflow',kind,rarity});return null}
    }
    const R=RARITIES[rarity];
    const d={id:nextId++,kind,rarity,x,z,height:0.9,
      vx:Math.cos(angle)*speed,vz:Math.sin(angle)*speed,vy:up,
      state:'air',landedAt:null,bornAt:time,stack:1,magnetSpeed:0,
      phase:rng()*Math.PI*2,
      nextGlint:time+R.glintEvery[0]+rng()*(R.glintEvery[1]-R.glintEvery[0])};
    drops.set(d.id,d); events.push({type:'spawn',id:d.id,kind,rarity,x,z});
    return d;
  }
  // Kill burst: even-split ring + jitter so drops land as a loose ring,
  // never a clump. opts: count, kinds, rarityTable, guaranteed (rarity name)
  function burst(x,z,opts={}){
    const count=opts.count??8, kinds=opts.kinds||cfg.kinds, events=[];
    const base=rng()*Math.PI*2;
    for(let i=0;i<count;i++){
      const angle=base+(Math.PI*2*i)/count+(rng()-0.5)*0.6;
      const kind=kinds[Math.floor(rng()*kinds.length)];
      const rarity=(opts.guaranteed&&i===0)?opts.guaranteed:pickRarity(opts.rarityTable);
      spawnOne(x,z,kind,rarity,angle,2.2+rng()*2.6,5.2+rng()*2.4,events);
    }
    return events;
  }
  function collect(d,events){
    const R=RARITIES[d.rarity];
    if(time-comboT>cfg.comboWindow)combo=0;
    const pitch=Math.min(combo,cfg.comboCap)+R.pitch;
    combo++; comboT=time;
    const gained=R.supply*d.stack;
    supply.total+=gained;
    supply.byKind[d.kind]=(supply.byKind[d.kind]||0)+gained;
    supply.byRarity[d.rarity]=(supply.byRarity[d.rarity]||0)+gained;
    events.push({type:'collect',id:d.id,kind:d.kind,rarity:d.rarity,
      stack:d.stack,supply:gained,pitchSemitones:pitch,combo});
    drops.delete(d.id);
  }
  // player {x,z}; opts.magnetRadius overrides (upgrade stat), opts.mode
  // 'magnet'|'touch'|'action' (+opts.actionPressed), opts.vacuum pulls all landed.
  function tick(dt,player,opts={}){
    time+=dt; const events=[];
    const magnetR=opts.magnetRadius??cfg.magnetRadius;
    for(const d of [...drops.values()]){
      if(time-d.bornAt>cfg.despawnAfter&&d.rarity==='common'){
        events.push({type:'despawn',id:d.id});drops.delete(d.id);continue;
      }
      if(d.state==='air'){
        d.vy-=cfg.gravity*dt; d.height+=d.vy*dt;
        d.x+=d.vx*dt; d.z+=d.vz*dt;
        if(d.height<=0){
          d.height=0;
          if(Math.abs(d.vy)>2.2){d.vy=-d.vy*cfg.bounce;d.vx*=0.5;d.vz*=0.5;
            events.push({type:'bounce',id:d.id,x:d.x,z:d.z});}
          else{d.state='landed';d.landedAt=time;d.vx=d.vz=d.vy=0;
            events.push({type:'landed',id:d.id,x:d.x,z:d.z});}
        }
        continue; // never magnet mid-air: player sees what fell first
      }
      // landed: idle glint, phase-seeded
      if(time>=d.nextGlint){
        const R=RARITIES[d.rarity];
        events.push({type:'glint',id:d.id,rarity:d.rarity});
        d.nextGlint=time+R.glintEvery[0]+rng()*(R.glintEvery[1]-R.glintEvery[0]);
      }
      if(!player)continue;
      const dx=player.x-d.x,dz=player.z-d.z,dist=Math.hypot(dx,dz);
      const seen=time-d.landedAt>=cfg.landDelay;
      const mode=opts.mode||'magnet';
      if(mode==='touch'){if(seen&&dist<=cfg.collectRadius)collect(d,events);continue}
      if(mode==='action'){if(seen&&opts.actionPressed&&dist<=2.2)collect(d,events);continue}
      // magnet
      if(d.state==='landed'&&seen&&(opts.vacuum||dist<=magnetR))d.state='magnet';
      if(d.state==='magnet'){
        if(dist<=cfg.collectRadius){collect(d,events);continue}
        d.magnetSpeed=Math.min((d.magnetSpeed||cfg.magnetStart)+cfg.magnetAccel*dt,cfg.magnetMax);
        const step=Math.min(d.magnetSpeed*dt,dist); // no overshoot, ever
        d.x+=dx/dist*step; d.z+=dz/dist*step;
        if(Math.hypot(player.x-d.x,player.z-d.z)<=cfg.collectRadius)collect(d,events);
      }
    }
    return events;
  }
  function snapshot(){ // pooled-visual feed: one shared render loop reads this
    return [...drops.values()].map(d=>{const R=RARITIES[d.rarity];return{
      id:d.id,kind:d.kind,rarity:d.rarity,x:d.x,z:d.z,stack:d.stack,
      height:d.height,state:d.state,beam:R.beam,
      bob:d.state==='air'?0:Math.sin(time*R.bobRate+d.phase)*0.12,
      spin:d.phase+time*(d.rarity==='common'?1.6:0.8)}});
  }
  return{burst,tick,snapshot,
    get supply(){return JSON.parse(JSON.stringify(supply))},
    get activeCount(){return drops.size},
    get time(){return time}};
}
