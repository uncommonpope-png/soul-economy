// Eye module: kill-confirm + plushie burst drops for Pink Cloud — original code.
// Pope spec (Dec 30): bigger kill confirms with dollar/plushie sounds; killed
// people burst/drop many plushies the player picks up to add to supply.
// Pattern studied: sim apart from rendering (The Lost Storm, MIT — combat/loot
// in plain sim code, three.js only renders), Dustfall (MIT) loot/pickup flow.
// This file has NO three.js/DOM: renderer reads drops[] each frame and draws
// them (one InstancedMesh = 1 draw call for all drops, perf law).
// Hooks: onKillConfirm({combo,totalKills}) -> soundboard/HUD,
//        onPickup({supply,combo}) -> dollar/plushie sound + phone supply UI.

export class PlushieDrops{
  constructor({ maxDrops=240, magnetRadius=6, pickupRadius=1.4,
                comboWindow=4, gravity=-22, hooks={}, rng=Math.random }={}){
    this.maxDrops=maxDrops; this.magnetRadius=magnetRadius;
    this.pickupRadius=pickupRadius; this.comboWindow=comboWindow;
    this.gravity=gravity; this.hooks=hooks; this.rng=rng;
    this.drops=[]; this.supply=0; this.totalKills=0;
    this.combo=0; this.comboTimer=0; this.time=0;
  }
  // Killed NPC at pos bursts into `count` plushies (faction colour kept for render).
  burst(pos,{ count=8, faction=null, power=5 }={}){
    this.totalKills++;
    this.combo = this.comboTimer>0 ? this.combo+1 : 1;
    this.comboTimer=this.comboWindow;
    this.hooks.onKillConfirm?.({ combo:this.combo, totalKills:this.totalKills, faction, pos:{...pos} });
    for(let i=0;i<count;i++){
      const a=this.rng()*Math.PI*2, r=this.rng()*power;
      this.drops.push({ x:pos.x, y:pos.y+1, z:pos.z,
        vx:Math.cos(a)*r, vy:3+this.rng()*4, vz:Math.sin(a)*r,
        faction, settled:false, born:this.time, spin:this.rng()*Math.PI*2 });
    }
    // Perf cap: oldest settled drops merge into supply silently, never grow unbounded.
    while(this.drops.length>this.maxDrops){
      const i=this.drops.findIndex(d=>d.settled);
      if(i<0) break;
      this.drops.splice(i,1); this.supply++;
    }
    return count;
  }
  // dt seconds; player {x,y,z}; groundY = floor height at drop (flat default 0).
  update(dt, player, groundY=0){
    this.time+=dt;
    if(this.comboTimer>0){ this.comboTimer-=dt; if(this.comboTimer<=0) this.combo=0; }
    let picked=0;
    for(let i=this.drops.length-1;i>=0;i--){
      const d=this.drops[i];
      // Pope Dec31 perf: settled drops expire (30s) instead of sitting
      // in the scene forever until the cap merges them.
      if(this.time-d.born>30){ this.drops.splice(i,1); this.expired=(this.expired||0)+1; continue; }
      const dx=player.x-d.x, dy=(player.y+1)-d.y, dz=player.z-d.z;
      const dist=Math.hypot(dx,dy,dz);
      if(dist<this.pickupRadius){
        this.drops.splice(i,1); this.supply++; picked++;
        this.hooks.onPickup?.({ supply:this.supply, combo:this.combo, faction:d.faction });
        continue;
      }
      if(d.settled && dist<this.magnetRadius){
        // Magnet: fly to player, accelerating — pickup feels generous, not fiddly.
        const pull=18*dt/Math.max(dist,0.001);
        d.x+=dx*pull; d.y+=dy*pull; d.z+=dz*pull; d.spin+=dt*10;
        continue;
      }
      if(!d.settled){
        d.vy+=this.gravity*dt;
        d.x+=d.vx*dt; d.y+=d.vy*dt; d.z+=d.vz*dt; d.spin+=dt*6;
        if(d.y<=groundY+0.3){
          d.y=groundY+0.3;
          if(Math.abs(d.vy)>2.5){ d.vy*=-0.35; d.vx*=0.6; d.vz*=0.6; } // one soft bounce
          else { d.vx=d.vy=d.vz=0; d.settled=true; }
        }
      }
    }
    return picked;
  }
  // Renderer contract: plain array, no allocation per frame beyond this call.
  snapshot(){ return this.drops; }
}
