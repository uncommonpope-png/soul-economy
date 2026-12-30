// Eye cycle 13 — traffic lane-graph brain (original code, study-only graft
// of ideas: sunset-city right-hand lane graph / straight-bias / probe-brake /
// honk / blocked-recovery; Harbor Heat road-graph traffic; Teddy Yee lane
// speed-sync lesson). Pure data, no THREE, no DOM, seeded deterministic.
// Better-version claims vs studied repos:
//  - IDM-lite car following (gap+closing speed) instead of binary probe
//    brake: cars queue smoothly, no stop-go slam, same-lane speed sync free.
//  - Intersection reservation tokens: one car claims a junction box, others
//    yield at the stop line — no two cars crossing through each other.
//  - Pull-up mission state machine (Pope Dec 30: "cars pull up and people
//    jump out"): route -> curb stop -> doors stagger -> passengers exit
//    events -> depart; faction/heat aware (abort pull-up if heat high).
//  - Far cars sleep (chunk-window brain): tick cost scales with near cars.
//  - Blocked recovery never teleports a visible car: honk, wait, then only
//    recycle when >recycleDist from player (sunset-city teleports at 10s).
export function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
export const rightOf=(dx,dz)=>({x:-dz,z:dx}); // right-hand traffic offset dir
export function lanePoint(node,dir,cfg,along){ // along: 0..1 across segment
  const P=cfg.pitch, r=rightOf(dir[0],dir[1]);
  return {x:(node.i+dir[0]*along)*P+r.x*cfg.laneOffset,
          z:(node.j+dir[1]*along)*P+r.z*cfg.laneOffset};
}
export function createTraffic(cfgIn={}){
  const cfg={pitch:96,laneOffset:3.6,grid:8,cruise:11,accel:5,brake:9,
    minGap:5.5,headway:0.9,junctionRadius:14,sleepDist:220,recycleDist:160,
    honkAfter:1.3,blockedRecycleAfter:12,straightBias:2.6,seed:222,...cfgIn};
  const rng=mulberry32(cfg.seed);
  const cars=new Map(); let nextId=1;
  const junctionClaims=new Map(); // "i,j" -> carId
  const key=(i,j)=>i+","+j;
  const inGrid=(i,j)=>i>=0&&j>=0&&i<=cfg.grid&&j<=cfg.grid;
  function chooseDir(node,backDir){
    let cands=DIRS.filter(d=>inGrid(node.i+d[0],node.j+d[1]));
    const noU=cands.filter(d=>!(backDir&&d[0]===-backDir[0]&&d[1]===-backDir[1]));
    if(noU.length)cands=noU; // U-turn only at dead end
    let total=0;const ws=cands.map(d=>{const w=(backDir&&d[0]===backDir[0]&&d[1]===backDir[1])?cfg.straightBias:1;total+=w;return w});
    let r=rng()*total;
    for(let k=0;k<cands.length;k++){r-=ws[k];if(r<=0)return cands[k]}
    return cands[0];
  }
  function spawn(opts={}){
    const node=opts.node||{i:Math.floor(rng()*(cfg.grid+1)),j:Math.floor(rng()*(cfg.grid+1))};
    const dir=opts.dir||chooseDir(node,null);
    const car={id:nextId++,node:{...node},dir:[...dir],t:opts.t??0.15,
      speed:opts.speed??cfg.cruise*0.7,cruise:opts.cruise??cfg.cruise*(0.85+rng()*0.3),
      state:'drive',blockedFor:0,honkCool:0,mission:opts.mission||null,
      passengers:opts.passengers??0,doorTimer:0,exited:0,faction:opts.faction||'civilian'};
    car.pos=lanePoint(car.node,car.dir,cfg,car.t);
    cars.set(car.id,car);return car;
  }
  // IDM-lite: desired speed limited by leader gap on same directed segment
  function leaderOf(car){
    let best=null,bestGap=Infinity;
    for(const o of cars.values()){
      if(o===car)continue;
      if(o.node.i!==car.node.i||o.node.j!==car.node.j)continue;
      if(o.dir[0]!==car.dir[0]||o.dir[1]!==car.dir[1])continue;
      const gap=(o.t-car.t)*cfg.pitch;
      if(gap>0&&gap<bestGap){bestGap=gap;best=o}
    }
    return best?{car:best,gap:bestGap}:null;
  }
  function tick(dt,ctx={}){
    const events=[];const player=ctx.player||{x:0,z:0};const heat=ctx.heat??0;
    for(const car of cars.values()){
      const distP=Math.hypot(car.pos.x-player.x,car.pos.z-player.z);
      if(distP>cfg.sleepDist&&car.state==='drive')continue; // asleep, free
      car.honkCool=Math.max(0,car.honkCool-dt);
      if(car.state==='doors'){
        car.speed=0;car.doorTimer-=dt;
        if(car.doorTimer<=0&&car.exited<car.passengers){
          car.exited++;events.push({type:'passenger-exit',carId:car.id,
            index:car.exited,faction:car.faction,
            x:car.pos.x+rightOf(car.dir[0],car.dir[1]).x*2.2,
            z:car.pos.z+rightOf(car.dir[0],car.dir[1]).z*2.2});
          car.doorTimer=0.45; // stagger, people jump out one by one
        }else if(car.exited>=car.passengers){
          car.state='drive';car.mission=null;
          events.push({type:'pullup-depart',carId:car.id});
        }
        continue;
      }
      // mission pull-up: stop at target segment point, unless heat aborts
      let targetSpeed=car.cruise;
      if(car.mission&&car.mission.type==='pullup'){
        const m=car.mission;
        if(heat>=0.85&&!m.committed){events.push({type:'pullup-abort',carId:car.id,reason:'heat'});car.mission=null}
        else if(car.node.i===m.node.i&&car.node.j===m.node.j&&car.dir[0]===m.dir[0]&&car.dir[1]===m.dir[1]){
          const remain=(m.t-car.t)*cfg.pitch;
          if(remain<=0.4&&car.speed<0.6){
            car.state='doors';car.speed=0;car.doorTimer=0.3;car.exited=0;
            events.push({type:'pullup-arrive',carId:car.id,passengers:car.passengers});
            continue;
          }
          targetSpeed=Math.min(targetSpeed,Math.max(0,remain*0.55)); // ease to curb
        }
      }
      // junction reservation: approaching end of segment
      const distToEnd=(1-car.t)*cfg.pitch;
      if(distToEnd<cfg.junctionRadius){
        const ni=car.node.i+car.dir[0],nj=car.node.j+car.dir[1];
        const claim=junctionClaims.get(key(ni,nj));
        if(claim!==undefined&&claim!==car.id){
          targetSpeed=Math.min(targetSpeed,Math.max(0,(distToEnd-6)*0.5)); // yield at stop line
        }else junctionClaims.set(key(ni,nj),car.id);
      }
      // car following
      const lead=leaderOf(car);
      if(lead){
        const desiredGap=cfg.minGap+car.speed*cfg.headway;
        if(lead.gap<desiredGap){
          const closing=car.speed-lead.car.speed;
          targetSpeed=Math.min(targetSpeed,Math.max(0,
            lead.car.speed-(desiredGap-lead.gap)*0.8-Math.max(0,closing)*0.6));
        }
      }
      // integrate speed with accel/brake limits (smooth queue, no slam)
      const dv=targetSpeed-car.speed;
      car.speed+=Math.max(-cfg.brake*dt,Math.min(cfg.accel*dt,dv));
      if(car.speed<0.05)car.speed=targetSpeed>0.2?car.speed:0;
      // blocked / honk / far-only recycle
      if(car.speed<0.4&&targetSpeed<0.4&&car.state==='drive'&&!car.mission){
        car.blockedFor+=dt;
        if(car.blockedFor>cfg.honkAfter&&car.honkCool<=0&&distP<110){
          events.push({type:'honk',carId:car.id,volume:0.75*(1-distP/110)});
          car.honkCool=4+rng()*3;
        }
        if(car.blockedFor>cfg.blockedRecycleAfter&&distP>cfg.recycleDist){
          events.push({type:'recycle',carId:car.id});car.blockedFor=0;
          car.node={i:Math.floor(rng()*(cfg.grid+1)),j:Math.floor(rng()*(cfg.grid+1))};
          car.dir=chooseDir(car.node,null);car.t=0.1;car.speed=car.cruise*0.7;
        }
      }else car.blockedFor=0;
      car.t+=car.speed*dt/cfg.pitch;
      if(car.t>=1){
        const arrived={i:car.node.i+car.dir[0],j:car.node.j+car.dir[1]};
        if(junctionClaims.get(key(arrived.i,arrived.j))===car.id)
          junctionClaims.delete(key(arrived.i,arrived.j));
        const back=car.dir;car.node=arrived;car.t-=1;
        car.dir=chooseDir(car.node,back);
        if(car.dir[0]!==back[0]||car.dir[1]!==back[1])
          car.speed=Math.min(car.speed,6.2); // turn slowdown (sunset-city lesson)
      }
      car.pos=lanePoint(car.node,car.dir,cfg,car.t);
      car.heading=Math.atan2(car.dir[0],car.dir[1]);
    }
    return events;
  }
  return {cfg,cars,spawn,tick,chooseDir,
    pullUp(carId,mission,passengers){const c=cars.get(carId);if(!c)return false;
      c.mission={type:'pullup',...mission};if(passengers!=null)c.passengers=passengers;return true},
    snapshot(){return[...cars.values()].map(c=>({id:c.id,x:c.pos.x,z:c.pos.z,
      speed:c.speed,state:c.state,faction:c.faction}))}};
}
