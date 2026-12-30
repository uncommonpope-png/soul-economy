// Eye module: faction-responders (original, sim-only, no three.js/DOM)
// Bridge: faction-heat (witnessed heat -> pull-up cars) x nav-router/squad-nav
// pattern (waypoints, slots, unseen-only recovery). Named next step 06:49.
// Research this run (patterns only, no code copied):
//  - GTA VI reporting (speculative guides, treated as design patterns, NOT
//    confirmed Rockstar facts): witness call window you can interrupt,
//    physical dispatch delay by distance (no psychic spawns), search
//    perimeter around last-known position instead of omniscient GPS.
//  - GTA V cop tactics summaries: squad roles — suppress front, flankers
//    break line-of-sight around cover; spotter radios position to nearby
//    units only, cone shrinks when LOS breaks.
// Compared vs us: faction-heat emitted onPullUp instantly with a fixed
// brakeOffset and no memory — responders effectively teleported knowing
// exactly where the player is. That kills chill moments + escape play.
// This module: call window -> dispatch delay from faction home -> car
// arrives at perimeter slot -> occupants take suppress/flank slots routed
// via nav-router waypoints -> track LAST-KNOWN pos, search ring expands
// while unseen, give up + retire when heat level drops to 0.
// Perf law: caps everywhere (4 cars/faction inherited, 16 occupants total,
// 1 repath/tick), deterministic, Node-testable. Renderer contract:
// events {type:'call'|'dispatch'|'arrive'|'search'|'retire', ...} drive
// car/occupant rigs; occupant.pos/vel are sim truth like squad-nav.
// Surgeon tick 2026-12-30 11:38 CST: + read-only snapshot() accessor
// (renderer seam) — sim logic unchanged, this copy is the only source.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const CALL_WINDOW=6;          // s witness needs to finish the call
export const CAR_SPEED=14;           // m/s dispatch transit
export const SEARCH_GIVE_UP=25;      // s unseen before occupants stand down
export const MAX_OCCUPANTS=16;

export function createFactionResponders({router=null,onEvent=null}={}){
  const factions=new Map(); // id -> {home, pendingCall, cars:[], lastKnown, lastSeenAt}
  const events=[]; let time=0;
  const emit=e=>{events.push(e);onEvent?.(e);};
  function F(id,home){ if(!factions.has(id)) factions.set(id,
    {home:home||{x:0,z:0},pendingCall:null,cars:[],lastKnown:null,lastSeenAt:-999});
    return factions.get(id); }
  const occupantCount=()=>[...factions.values()].reduce((n,f)=>n+
    f.cars.reduce((m,c)=>m+c.occupants.length,0),0);

  return {
    events, occupantCount,
    setHome(id,home){F(id).home={...home};},
    // Witness starts calling. Interrupt (scare/down/aim) before window ends
    // = no dispatch ever happens. Returns false if a call already pending.
    startCall(id,at){const f=F(id); if(f.pendingCall) return false;
      f.pendingCall={at:{...at},doneAt:time+CALL_WINDOW};
      emit({type:'call',faction:id,at:{...at}}); return true;},
    interruptCall(id){const f=F(id); if(!f.pendingCall) return false;
      f.pendingCall=null; emit({type:'call-interrupted',faction:id}); return true;},
    // faction-heat onPullUp hook: queue a car, delay = distance home->scene.
    // Spawn point is home (their void-city), never near the player.
    dispatch(id,{level=1,occupants=2,scene}={}){const f=F(id);
      if(f.cars.length>=4||occupantCount()+occupants>MAX_OCCUPANTS) return null;
      const target=scene||f.lastKnown||f.home;
      const eta=dist(f.home,target)/CAR_SPEED;
      const car={id:`${id}-car${f.cars.length+1}-${Math.round(time*10)}`,
        faction:id,level,pos:{...f.home},eta,arrived:false,
        occupants:Array.from({length:occupants},(_,i)=>({
          id:`${id}-occ${Math.round(time*10)}-${i}`,pos:{...f.home},
          vel:{x:0,z:0},role:i===0?'suppress':'flank',path:null,wp:0,slot:null}))};
      f.cars.push(car);
      emit({type:'dispatch',faction:id,car:car.id,eta:+eta.toFixed(1),from:{...f.home}});
      return car;},
    // Spotter sighting: only this updates last-known. No sighting = search.
    spot(id,pos){const f=F(id);f.lastKnown={...pos};f.lastSeenAt=time;},
    retire(id,n=1){const f=F(id);let done=0;
      while(done<n&&f.cars.length){const c=f.cars.pop();done++;
        emit({type:'retire',faction:id,car:c.id});} return done;},
    // player: {pos, visibleTo:factionId->bool}. levelByFaction from heat.
    step(dt,player,levelByFaction={}){ time+=dt; let repaths=0;
      for(const [id,f] of factions){
        if(f.pendingCall&&time>=f.pendingCall.doneAt){
          const at=f.pendingCall.at; f.pendingCall=null;
          this.spot(id,at);
          emit({type:'call-complete',faction:id,at});
          this.dispatch(id,{level:levelByFaction[id]||1,scene:at});
        }
        if(player?.visibleTo?.(id)) this.spot(id,player.pos);
        const unseenFor=time-f.lastSeenAt;
        if((levelByFaction[id]??1)===0&&f.cars.length) this.retire(id,f.cars.length);
        else if(f.cars.length&&unseenFor>SEARCH_GIVE_UP&&f.lastKnown){
          emit({type:'search-failed',faction:id,unseenFor:+unseenFor.toFixed(1)});
          f.lastKnown=null; this.retire(id,f.cars.length);
        }
        for(const car of f.cars){
          if(!car.arrived){ car.eta-=dt;
            const goal=f.lastKnown||f.home, d=dist(car.pos,goal);
            if(d>0.01){const s=Math.min(d,CAR_SPEED*dt);
              car.pos.x+=(goal.x-car.pos.x)/d*s; car.pos.z+=(goal.z-car.pos.z)/d*s;}
            if(car.eta<=0||d<=16){car.arrived=true;
              emit({type:'arrive',faction:id,car:car.id,pos:{...car.pos}});
              car.occupants.forEach(o=>o.pos={...car.pos});}
            continue; }
          // Occupants: suppress holds LOS ring, flankers take side slots
          // around last-known (search ring expands while unseen).
          const center=f.lastKnown||car.pos;
          const ring=10+Math.min(30,Math.max(0,unseenFor)*1.2);
          car.occupants.forEach((o,i)=>{
            const ang=(i/Math.max(1,car.occupants.length))*Math.PI*2
              +(o.role==='flank'?0.9:0);
            // Slot inside/near a building = occupant walks into wall
            // (boundary nodes graze corners). Rotate slot around ring
            // until slot + probes are clear; snap as last resort.
            const nearWall=p=>router?.insideObstacle&&(router.insideObstacle(p)
              ||[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].some(([dx,dz])=>
                router.insideObstacle({x:p.x+dx,z:p.z+dz})));
            let a=ang; o.slot={x:center.x+Math.cos(a)*ring,z:center.z+Math.sin(a)*ring};
            for(let k=0;k<10&&nearWall(o.slot);k++){a+=0.45;
              o.slot={x:center.x+Math.cos(a)*ring,z:center.z+Math.sin(a)*ring};}
            if(nearWall(o.slot)){const c=router.closest(o.slot);
              if(c)o.slot={x:c.x,z:c.z};}
            if(router&&repaths<1&&!router.clearLOS(o.pos,o.slot)
               &&(!o.path||dist(o.path[o.path.length-1],o.slot)>6)){
              o.path=router.findPath(o.pos,o.slot); o.wp=0; repaths++; }
            let target=o.slot;
            if(o.path&&o.wp<o.path.length){target=o.path[o.wp];
              // Tight arrival: loose 1.2m switching cuts corners INTO walls
              // (caught by test: corner-grazing leg + early switch = clip).
              if(dist(o.pos,target)<0.35)o.wp++;}
            const d=dist(o.pos,target), sp=o.role==='flank'?5.2:4.2;
            o.vel=d<0.4?{x:0,z:0}:{x:(target.x-o.pos.x)/d*sp,z:(target.z-o.pos.z)/d*sp};
            o.pos.x+=o.vel.x*dt; o.pos.z+=o.vel.z*dt;
          });
        }
      }
      return events.splice(0);
    },
    // Read-only renderer view: live cars + occupants (copies, no refs
    // into sim state a renderer could mutate).
    snapshot(){return [...factions.entries()].flatMap(([id,f])=>
      f.cars.map(c=>({id:c.id,faction:id,arrived:c.arrived,
        pos:{...c.pos},eta:+c.eta.toFixed(2),
        lastKnown:f.lastKnown&&{...f.lastKnown},
        occupants:c.occupants.map(o=>({id:o.id,role:o.role,
          pos:{...o.pos},vel:{...o.vel},
          slot:o.slot&&{...o.slot}}))})));},
    state(id){const f=F(id);return{cars:f.cars.length,
      occupants:f.cars.reduce((n,c)=>n+c.occupants.length,0),
      pendingCall:!!f.pendingCall,lastKnown:f.lastKnown&&{...f.lastKnown}};},
  };
}
