// Eye module: city-clock — the street has a day, not just a war.
// Why: Pope Dec 29-30 — start safe/peaceful in Pink Cloud, walk into
//   war, make money first, living world. Every Eye ledger so far ran
//   on caller ticks with no hour: shops never closed, factions fought
//   at dawn like midnight, nobody slept, worked, or went home. A
//   street that is identical at 03:00 and 15:00 is not alive.
// Research 2026-12-30 patterns only (no code copied):
//  - Schedule slots as data (npc, day set, start, anchor, activity,
//    priority), 5-8 rows a day; purpose decides fidelity: ambience
//    fakes offscreen, access gating must be legible, stealth exact.
//  - Priority override stack, never branching in rows: story 100 >
//    event 80 > condition (rain/crime) 60 > weekday routine 20 >
//    fallback home-idle 0. Fallback is the highest-value line.
//  - Time gates meetings/shops/missions; crime in a region changes
//    routines (people stay home, patrols rise); darkness lowers
//    witness/police effectiveness, raises street crime.
//  - Cloned yinggarykairui/npc-clockwork (MIT, clockwork-study/
//    read-only, nothing run/copied): same minute = same errand,
//    interrupt/hold someone mid-errand and on release they head for
//    where they SHOULD be by now, never rewinding.
// Compared vs us: field ahead bodies/animation/sky; ours ahead one
//   seam fusing schedules + shop hours + street-life multipliers
//   (footfall/witness/danger) into market, stickup, faction war.
// Design: sim-only, deterministic, no RNG. Caller owns bodies,
//   rendering, treasury. Quotes REPORT only. Hour is float 0-24.
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const wrap=h=>((h%24)+24)%24;
// slot: [startHour, anchor, activity]
export const ROLES={
 shopkeeper:{home:'home',slots:[[6,'home','wake'],[7,'shop','open-shop'],[12,'shop','lunch-counter'],[13,'shop','open-shop'],[19,'shop','close-shop'],[20,'bar','social'],[22,'home','sleep']]},
 factoryHand:{home:'home',slots:[[5.5,'home','wake'],[6.5,'factory','work'],[12,'canteen','eat'],[12.5,'factory','work'],[17,'market','shop'],[19,'home','rest'],[22,'home','sleep']]},
 civilian:{home:'home',slots:[[7,'home','wake'],[8,'street','commute'],[9,'office','work'],[13,'cafe','eat'],[14,'office','work'],[18,'market','shop'],[20,'home','rest'],[23,'home','sleep']]},
 gangster:{home:'hideout',slots:[[11,'hideout','wake'],[13,'corner','hustle'],[18,'corner','collect'],[21,'bar','social'],[23,'turf','patrol'],[3,'hideout','sleep']]},
 police:{home:'home',slots:[[6,'station','shift-start'],[7,'street','patrol'],[13,'station','eat'],[14,'street','patrol'],[19,'station','shift-end'],[20,'home','rest'],[23,'home','sleep']]},
 nightVendor:{home:'home',slots:[[16,'home','wake'],[17,'stall','open-stall'],[23,'stall','open-stall'],[2,'stall','close-stall'],[3,'home','sleep']]},
};
export const SHOPS={plushStore:{open:9,close:21},gunStore:{open:10,close:22},marketStall:{open:7,close:19},nightStall:{open:17,close:2},bar:{open:16,close:2},factory:{open:6,close:18}};
export function phaseAt(hour){const h=wrap(hour);return h<5?'night':h<7?'dawn':h<18?'day':h<20?'dusk':'night';}
export function daylightAt(hour){const h=wrap(hour); // smooth 0..1, peak 13:00
 return clamp(Math.sin((h-6)/12*Math.PI),0,1);}
function slotAt(role,hour){let best=null;for(const s of role.slots){ // latest start <= hour, wrapping past midnight
  const age=wrap(hour-s[0]); if(!best||age<best.age)best={age,start:s[0],anchor:s[1],activity:s[2]};}return best;}
export function createCityClock({startHour=8,day=1}={}){
 let hour=wrap(startHour),curDay=day; const holds=new Map(); let overrides=[];
 const api={
  now:()=>({day:curDay,hour:+hour.toFixed(3),phase:phaseAt(hour),daylight:+daylightAt(hour).toFixed(3)}),
  advance(hours){ if(!(hours>=0))throw new Error('advance must be >=0');
    const total=hour+hours; const days=Math.floor(total/24); curDay+=days; hour=wrap(total);
    return {...api.now(),daysPassed:days};},
  // Priority stack: story100 event80 condition60 routine20 fallback0.
  // override: {id,priority,anchor,activity,untilHour?,roles?[]}
  addOverride(o){ if(!o?.id||typeof o.priority!=='number')throw new Error('override needs id+priority');
    overrides=overrides.filter(x=>x.id!==o.id); overrides.push({...o}); return o.id;},
  clearOverride(id){overrides=overrides.filter(x=>x.id!==id);},
  // Crime/rain condition: civilians stay home, police patrol more.
  setCondition(kind,on=true){ const id='cond:'+kind;
    if(!on)return api.clearOverride(id);
    if(kind==='crimeWave'){api.addOverride({id,priority:60,anchor:'home',activity:'stay-home',roles:['civilian','shopkeeper']});
      api.addOverride({id:id+':police',priority:60,anchor:'street',activity:'extra-patrol',roles:['police']});}
    else if(kind==='rain')api.addOverride({id,priority:60,anchor:'indoors',activity:'shelter',roles:['civilian','nightVendor']});
    else throw new Error('unknown condition '+kind);},
  hold(npcId){holds.set(npcId,{sinceDay:curDay,sinceHour:hour});},
  release(npcId){const h=holds.get(npcId);holds.delete(npcId);
    return h?{heldHours:+(((curDay-h.sinceDay)*24+hour-h.sinceHour)).toFixed(2),resumesAt:'current-schedule-never-rewinds'}:null;},
  whereIs(npcId,roleName){ const role=ROLES[roleName]; if(!role)throw new Error('unknown role '+roleName);
    if(holds.has(npcId))return {npcId,role:roleName,held:true,anchor:'held-in-place',activity:'interrupted',priority:999,source:'hold'};
    const live=overrides.filter(o=>(!o.roles||o.roles.includes(roleName))&&(o.untilHour===undefined||wrap(o.untilHour-hour)>0&&wrap(o.untilHour-hour)<12))
      .sort((a,b)=>b.priority-a.priority)[0];
    if(live&&live.priority>20)return {npcId,role:roleName,held:false,anchor:live.anchor,activity:live.activity,priority:live.priority,source:'override:'+live.id};
    const s=slotAt(role,hour);
    return {npcId,role:roleName,held:false,anchor:s.anchor,activity:s.activity,priority:20,source:'routine',sinceHour:s.start};},
  shopQuote(kind){const s=SHOPS[kind];if(!s)throw new Error('unknown shop '+kind);
    const span=wrap(s.close-s.open),since=wrap(hour-s.open),open=since<span;
    return {kind,open,opensAt:s.open,closesAt:s.close,
      hoursUntilChange:+(open?span-since:wrap(s.open-hour)).toFixed(2),
      bark:open?'bark:open-for-business':'bark:closed-come-back'};},
  // Multipliers other ledgers read: market footfall, stickup
  // witnesses, faction-war intensity. Safe zone stays calm by day;
  // war block wakes at night. Peaceful start is a clock fact.
  streetLife(zone='pinkCloud'){ const d=daylightAt(hour),h=hour;
    const rush=(h>=7&&h<9)||(h>=17&&h<19)?1.4:1;
    const footfall=+(clamp((0.15+0.85*d)*rush,0,1.5)).toFixed(3);
    const witnesses=+(clamp(footfall*(zone==='pinkCloud'?1:0.55),0,1.5)).toFixed(3);
    const warBase=zone==='pinkCloud'?0.08:0.45;
    const danger=+(clamp(warBase+(1-d)*(zone==='pinkCloud'?0.12:0.5),0,1)).toFixed(3);
    return {zone,hour:+h.toFixed(2),phase:phaseAt(h),footfall,witnesses,danger,
      policeEffectiveness:+(0.45+0.55*d).toFixed(3),
      mood:danger<0.25?'peaceful':danger<0.6?'tense':'war'};},
  // Sleep/wait: report what was skipped, never silently lose it.
  sleepUntil(targetHour){const wait=wrap(targetHour-hour)||24; const skipped=[];
    for(const [k] of Object.entries(SHOPS)){const q=api.shopQuote(k);
      if(!q.open&&q.hoursUntilChange<wait)skipped.push(k+' opens');}
    const before=api.now(); api.advance(wait);
    return {sleptHours:wait,from:before,to:api.now(),skippedOpenings:skipped};},
  validate(){const errs=[];
    for(const [name,r] of Object.entries(ROLES)){ if(!r.slots.length)errs.push(name+' no slots');
      if(!r.slots.some(s=>s[2]==='sleep'))errs.push(name+' never sleeps');}
    for(const [k,s] of Object.entries(SHOPS))if(s.open===s.close)errs.push(k+' zero hours');
    return {ok:errs.length===0,errors:errs,roles:Object.keys(ROLES).length,shops:Object.keys(SHOPS).length};},
 }; return api;
}
