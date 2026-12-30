// Eye module: wardrobe-ledger — what you wear is who the street reads.
// Why: Pope Dec 29-30 — market block clothes/jewelry stores, clothes
//   fitted on the actual main eight, each faction own color/outfit,
//   carrying rich risks robbery. Every Eye ledger priced money, turf,
//   war and time; nobody could buy, wear, or be recognized by an
//   outfit. Faction colors were paint, not a signal anyone read.
// Research 2026-12-30 patterns only (no code copied):
//  - Slot grid + try-on on your own body (removed if you leave unpaid),
//    buy-and-wear vs buy-to-wardrobe, named saved outfits, quick
//    toggles for hat/glasses/mask, store tier x label tier sets price.
//  - Counterfeits cheap, no certificate, police/luxury staff can spot
//    them; faction uniforms issued by rank from lockers, server owns
//    prices/stock/ownership/uniform rules.
//  - Police remember the outfit: changing clothes clears outfit heat,
//    hat/glasses/hair only make recognition harder, a mask put on
//    BEFORE the crime conceals identity; clothing/headwear/vehicle
//    tracked separately, one change may not be enough.
//  - Cloned psiberx/cp2077-equipment-ex (MIT, wardrobe-study/
//    read-only, nothing run/copied): appearance layer separate from
//    stat gear, named outfit manager, grouped by slot. Lesson from
//    the field: worn state must keep the whole piece (wear/quality),
//    never just an id, or condition silently resets on unequip.
// Compared vs us: field ahead bodies/UI; ours ahead one seam fusing
//   fit-for-the-eight + faction-color signal + outfit-heat recognition
//   + counterfeit/pawn pricing into turf, stickup and market ledgers.
// Design: sim-only, deterministic, rolls passed in. Caller owns
//   bodies, rendering, treasury. Quotes REPORT only.
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const r2=v=>+v.toFixed(2);
export const SLOTS=['top','bottom','shoes','hat','glasses','mask','chain','watch','bag'];
// item: {id,slot,name,price,style,respect,armor,color,brand,certified,
//        counterfeit,fitFor:['all'|charId],conceal,flash}
export const CATALOG=[
 {id:'pink-puffer',slot:'top',name:'Pink Puffer',price:240,style:8,respect:5,armor:1,color:'pink',brand:'betty-plush',certified:true,fitFor:['all'],conceal:0,flash:2},
 {id:'teal-hoodie',slot:'top',name:'Teal Hoodie',price:90,style:5,respect:3,armor:0,color:'teal',brand:'street',certified:true,fitFor:['all'],conceal:0,flash:0},
 {id:'plum-suit',slot:'top',name:'Velvet Plum Suit',price:900,style:10,respect:9,armor:0,color:'plum',brand:'luxury',certified:true,fitFor:['all'],conceal:0,flash:4},
 {id:'fake-plum-suit',slot:'top',name:'Velvet Plum Suit (knockoff)',price:120,style:9,respect:8,armor:0,color:'plum',brand:'knockoff',certified:false,counterfeit:true,fitFor:['all'],conceal:0,flash:4},
 {id:'cargo-pants',slot:'bottom',name:'Cargo Pants',price:80,style:4,respect:2,armor:0,color:'black',brand:'street',certified:true,fitFor:['all'],conceal:0,flash:0},
 {id:'pink-skirt',slot:'bottom',name:'Pink Skirt',price:110,style:7,respect:4,armor:0,color:'pink',brand:'betty-plush',certified:true,fitFor:['betty','pink-poison'],conceal:0,flash:1},
 {id:'boots',slot:'shoes',name:'Stiletto Boots',price:180,style:7,respect:4,armor:0,color:'black',brand:'betty-plush',certified:true,fitFor:['all'],conceal:0,flash:1},
 {id:'cap',slot:'hat',name:'222 Cap',price:45,style:4,respect:3,armor:0,color:'pink',brand:'betty-plush',certified:true,fitFor:['all'],conceal:1,flash:0},
 {id:'shades',slot:'glasses',name:'Shades',price:60,style:5,respect:3,armor:0,color:'black',brand:'street',certified:true,fitFor:['all'],conceal:2,flash:1},
 {id:'plush-mask',slot:'mask',name:'Plush Mask',price:75,style:6,respect:4,armor:0,color:'pink',brand:'betty-plush',certified:true,fitFor:['all'],conceal:6,flash:2},
 {id:'gold-chain',slot:'chain',name:'Gold 222 Chain',price:1500,style:9,respect:8,armor:0,color:'gold',brand:'luxury',certified:true,fitFor:['all'],conceal:0,flash:8},
 {id:'fake-chain',slot:'chain',name:'Gold 222 Chain (knockoff)',price:90,style:8,respect:7,armor:0,color:'gold',brand:'knockoff',certified:false,counterfeit:true,fitFor:['all'],conceal:0,flash:8},
 {id:'diamond-watch',slot:'watch',name:'Diamond Watch',price:3200,style:10,respect:10,armor:0,color:'silver',brand:'luxury',certified:true,fitFor:['all'],conceal:0,flash:10},
 {id:'plush-bag',slot:'bag',name:'Plush Book Bag',price:650,style:8,respect:6,armor:0,color:'pink',brand:'betty-plush',certified:true,fitFor:['all'],conceal:0,flash:3},
];
const STORE_TIER={discount:0.7,street:1,boutique:1.35,luxury:1.8,swapMeet:0.45};
export function createWardrobe({catalog=CATALOG,maxOutfits=12}={}){
 const items=new Map(catalog.map(i=>[i.id,i]));
 const owners=new Map(); // id -> {owned:Map instId->inst, worn:{slot:instId}, outfits:Map, description:null, tryOn:null}
 let seq=0;
 const owner=id=>{ if(!owners.has(id))owners.set(id,{owned:new Map(),worn:{},outfits:new Map(),description:null,tryOn:null}); return owners.get(id); };
 const fits=(item,charId)=>item.fitFor.includes('all')||item.fitFor.includes(charId);
 const wornInsts=o=>Object.values(o.worn).map(id=>o.owned.get(id)).filter(Boolean);
 const api={
  catalog:()=>[...items.values()].map(i=>({...i})),
  // Price = base x store tier; counterfeits only at swapMeet/discount.
  buyQuote({charId,itemId,store='street'}={}){ const it=items.get(itemId);
    if(!it)return{ok:false,reason:'unknown-item'};
    if(!(store in STORE_TIER))return{ok:false,reason:'unknown-store'};
    if(it.counterfeit&&!['swapMeet','discount'].includes(store))return{ok:false,reason:'counterfeit-not-sold-here'};
    if(!it.counterfeit&&store==='swapMeet')return{ok:false,reason:'swap-meet-sells-fakes-only'};
    if(!fits(it,charId))return{ok:false,reason:'does-not-fit',fitFor:it.fitFor};
    return{ok:true,itemId,store,price:r2(it.price*STORE_TIER[store]),certified:!!it.certified,
      warning:it.counterfeit?'no-certificate: police/luxury staff can spot it, pawn pays near zero':null}; },
  // Caller pays; we record the whole instance (condition survives wear).
  grant({charId,itemId,condition=1}={}){ const it=items.get(itemId); if(!it)throw new Error('unknown item '+itemId);
    if(!fits(it,charId))return{ok:false,reason:'does-not-fit'};
    const inst={instId:'w'+(++seq),itemId,condition:clamp(condition,0,1)};
    owner(charId).owned.set(inst.instId,inst); return{ok:true,...inst}; },
  owned:charId=>[...owner(charId).owned.values()].map(i=>({...i,...items.get(i.itemId)})),
  wear({charId,instId}={}){ const o=owner(charId),inst=o.owned.get(instId);
    if(!inst)return{ok:false,reason:'not-owned'};
    const slot=items.get(inst.itemId).slot, replaced=o.worn[slot]||null;
    o.worn[slot]=instId; return{ok:true,slot,replaced}; },
  unequip({charId,slot}={}){ const o=owner(charId); const was=o.worn[slot]||null; delete o.worn[slot]; return{ok:true,slot,was}; },
  quickToggle({charId,slot}={}){ if(!['hat','glasses','mask'].includes(slot))return{ok:false,reason:'not-a-quick-toggle'};
    const o=owner(charId);
    if(o.worn[slot])return api.unequip({charId,slot});
    const cand=[...o.owned.values()].find(i=>items.get(i.itemId).slot===slot);
    return cand?api.wear({charId,instId:cand.instId}):{ok:false,reason:'none-owned'}; },
  wearing:charId=>{ const o=owner(charId); const out={};
    for(const[slot,instId]of Object.entries(o.worn)){const inst=o.owned.get(instId);
      if(inst)out[slot]={...items.get(inst.itemId),instId,itemId:inst.itemId,condition:inst.condition};} return out; },
  // Try-on: preview stats, reverts unless bought (grant+worn) before leave.
  tryOn({charId,itemId}={}){ const it=items.get(itemId); if(!it)return{ok:false,reason:'unknown-item'};
    if(!fits(it,charId))return{ok:false,reason:'does-not-fit'};
    const o=owner(charId); o.tryOn={itemId,slot:it.slot,previous:o.worn[it.slot]||null};
    return{ok:true,slot:it.slot,preview:api.stats(charId,{extra:it})}; },
  endTryOn({charId,boughtInstId=null}={}){ const o=owner(charId); if(!o.tryOn)return{ok:false,reason:'no-try-on'};
    const t=o.tryOn; o.tryOn=null;
    if(boughtInstId&&o.owned.has(boughtInstId)){o.worn[t.slot]=boughtInstId;return{ok:true,kept:true,slot:t.slot};}
    if(t.previous)o.worn[t.slot]=t.previous; else delete o.worn[t.slot];
    return{ok:true,kept:false,slot:t.slot,revertedTo:t.previous}; },
  saveOutfit({charId,name}={}){ const o=owner(charId);
    if(!name)return{ok:false,reason:'name-required'};
    if(!o.outfits.has(name)&&o.outfits.size>=maxOutfits)return{ok:false,reason:'outfit-cap',maxOutfits};
    o.outfits.set(name,{...o.worn}); return{ok:true,name,pieces:Object.keys(o.worn).length}; },
  applyOutfit({charId,name}={}){ const o=owner(charId),saved=o.outfits.get(name);
    if(!saved)return{ok:false,reason:'unknown-outfit'};
    const missing=[]; let applied=0;
    for(const[slot,instId]of Object.entries(saved)){
      if(o.owned.has(instId)){o.worn[slot]=instId;applied++;} else missing.push(slot); }
    return{ok:missing.length===0,applied,missing}; },
  outfits:charId=>[...owner(charId).outfits.keys()],
  // Stats: condition scales style/respect; armor capped; flash feeds
  // stickup exposure; matching brand set (3+) adds respect.
  stats(charId,{extra=null}={}){ const o=owner(charId); let style=0,respect=0,armor=0,flash=0,conceal=0;
    const brands={};
    const add=(it,cond)=>{ style+=it.style*cond; respect+=it.respect*cond; armor+=it.armor||0;
      flash+=it.flash||0; conceal+=it.conceal||0; brands[it.brand]=(brands[it.brand]||0)+1; };
    for(const inst of wornInsts(o))add(items.get(inst.itemId),inst.condition);
    if(extra){ const cur=o.worn[extra.slot]?items.get(o.owned.get(o.worn[extra.slot]).itemId):null;
      if(cur){style-=cur.style;respect-=cur.respect;armor-=cur.armor||0;flash-=cur.flash||0;conceal-=cur.conceal||0;brands[cur.brand]--;}
      add(extra,1); }
    const setBonus=Object.values(brands).some(n=>n>=3)?3:0;
    return{style:r2(style),respect:r2(respect+setBonus),setBonus,armor:clamp(armor,0,5),
      flash,conceal,robberyAttraction:r2(clamp(flash/20,0,1))}; },
  damage({charId,slot,amount=0.2}={}){ const o=owner(charId),inst=o.owned.get(o.worn[slot]);
    if(!inst)return{ok:false,reason:'nothing-worn'};
    inst.condition=clamp(inst.condition-amount,0,1);
    return{ok:true,slot,condition:r2(inst.condition),repairQuote:r2(items.get(inst.itemId).price*0.15*(1-inst.condition))}; },
  // Faction-color signal: dominant worn color share reads as allegiance.
  signal(charId){ const o=owner(charId),counts={}; let total=0;
    for(const inst of wornInsts(o)){const it=items.get(inst.itemId);
      if(['chain','watch'].includes(it.slot))continue; // jewelry is flash, not colors
      counts[it.color]=(counts[it.color]||0)+1; total++; }
    if(!total)return{dominant:null,share:0,counts};
    const[dominant,n]=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
    return{dominant,share:r2(n/total),counts}; },
  // Wearing rival colors on their turf provokes; own colors earn respect.
  turfRead({charId,turfOwnerColor=null,ownColor=null}={}){ const s=api.signal(charId);
    if(!s.dominant||s.share<0.4)return{read:'neutral',signal:s,provocation:0,respectBonus:0,bark:null};
    if(turfOwnerColor&&s.dominant===turfOwnerColor&&ownColor!==turfOwnerColor)
      return{read:'rival-colors',signal:s,provocation:r2(s.share),respectBonus:0,bark:'wardrobe:impersonating-colors'};
    if(turfOwnerColor&&ownColor&&s.dominant===ownColor&&ownColor!==turfOwnerColor)
      return{read:'rival-colors',signal:s,provocation:r2(s.share*0.8),respectBonus:0,bark:'wardrobe:flying-flag-on-rival-turf'};
    if(ownColor&&s.dominant===ownColor)
      return{read:'own-colors',signal:s,provocation:0,respectBonus:r2(3*s.share),bark:'wardrobe:own-colors'};
    return{read:'neutral',signal:s,provocation:0,respectBonus:0,bark:null}; },
  // Crime description: mask worn BEFORE conceals identity entirely.
  recordDescription(charId){ const w=api.wearing(charId);
    const masked=!!w.mask;
    const desc={masked,top:w.top?.itemId||null,bottom:w.bottom?.itemId||null,
      hat:w.hat?.itemId||null,glasses:w.glasses?.itemId||null,
      colors:api.signal(charId).dominant};
    owner(charId).description=desc;
    return{...desc,identityKnown:!masked}; },
  // Recognition vs recorded description: changed top+bottom clears
  // outfit heat; hat/glasses only shave it; same outfit = fast ID.
  recognition(charId){ const o=owner(charId),d=o.description;
    if(!d)return{heat:0,recognized:false,reason:'no-description'};
    if(d.masked)return{heat:0,recognized:false,reason:'masked-before-crime'};
    const w=api.wearing(charId); let heat=0;
    if(d.top&&w.top?.itemId===d.top)heat+=0.45;
    if(d.bottom&&w.bottom?.itemId===d.bottom)heat+=0.35;
    if(d.colors&&api.signal(charId).dominant===d.colors)heat+=0.2;
    if(w.hat&&w.hat.itemId!==d.hat)heat-=0.1;
    if(w.glasses&&w.glasses.itemId!==d.glasses)heat-=0.1;
    if(w.mask)heat-=0.25; // mask after only helps a little
    heat=r2(clamp(heat,0,1));
    return{heat,recognized:heat>=0.6,reason:heat===0?'outfit-changed':'description-match'}; },
  clearDescription(charId){ owner(charId).description=null; return{ok:true}; },
  // Counterfeit check: inspector skill vs fake quality (style hides it).
  checkFit({charId,inspectorSkill=0.5,roll=0.5}={}){ const o=owner(charId);
    const fakes=wornInsts(o).map(i=>items.get(i.itemId)).filter(i=>i.counterfeit);
    if(!fakes.length)return{spotted:false,fakes:0};
    const chance=clamp(inspectorSkill-fakes[0].style*0.03,0.05,0.95);
    const spotted=roll<chance;
    return{spotted,fakes:fakes.length,chance:r2(chance),
      quote:spotted?{fine:r2(fakes.reduce((s,f)=>s+f.price,0)*0.5),confiscate:fakes.map(f=>f.id),bark:'wardrobe:fake-spotted'}:null}; },
  // Pawn/fence seam: certified jewelry holds value, fakes near zero,
  // condition and heat (caller passes) cut the offer.
  pawnQuote({charId,instId,heat=0}={}){ const o=owner(charId),inst=o.owned.get(instId);
    if(!inst)return{ok:false,reason:'not-owned'};
    const it=items.get(inst.itemId);
    const base=it.counterfeit?it.price*0.05:it.price*(it.certified?0.55:0.35);
    return{ok:true,itemId:it.id,offer:r2(base*inst.condition*(1-clamp(heat,0,0.8))),
      note:it.counterfeit?'fake: fence pays scrap':null}; },
  validate(){ const problems=[];
    for(const it of items.values()){ if(!SLOTS.includes(it.slot))problems.push(it.id+':bad-slot');
      if(!(it.price>0))problems.push(it.id+':bad-price'); }
    for(const[id,o]of owners){ for(const[slot,instId]of Object.entries(o.worn))
      if(!o.owned.has(instId))problems.push(id+':worn-not-owned:'+slot); }
    return{ok:problems.length===0,problems,owners:owners.size,items:items.size}; },
 };
 return api;
}
