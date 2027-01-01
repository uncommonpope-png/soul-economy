// proportion-normalize-dec31.js — ONE scale contract for Pink Cloud (Pope Dec31).
// 1 unit = 1 metre. Human is the anchor; everything else is a ratio of human.
// Standards: game level scale cheat sheets (door 2.1, story ~3-3.2, lane 3-3.5,
// person 1.7-1.8 eye 1.6) + citygen/threejs-city lot/building grammar pattern:
// class -> fixed dimensions, never per-asset eyeballing.
export const SCALE_CONTRACT = Object.freeze({
  human:1.78, eye:1.60, boss:1.95, elite:1.82, civilian:1.72, minion:1.25, beast:1.10,
  doorH:2.10, doorW:0.95, story:3.20, shopStory:3.60, ceiling:2.70,
  lane:3.50, sidewalk:2.20, curb:0.15, counter:0.95, table:0.75, chair:0.45,
  stallW:3.60, stallD:2.20, stallAwning:2.55, stallSignW:3.60,
  billboardW:6.00, billboardH:3.375, billboardCenter:4.60, // 16:9, bottom 2.91
  houseW:7.20, houseWall:3.20, houseRoofTop:5.40,
  carL:4.60, carW:1.85, carH:1.45, suvH:1.75, lamp:4.60, tree:4.20,
  signW:3.60, zoneSignW:4.20, flagPole:5.00
});
export function installProportionNormalize({THREE,scene}={}){
  if(!THREE||!scene) return {audit:()=>({error:'no scene'}),contract:SCALE_CONTRACT};
  const C=SCALE_CONTRACT, stats={sweeps:0,npc:0,clamped:0,checked:0};
  const box=new THREE.Box3(), size=new THREE.Vector3(), center=new THREE.Vector3();
  const done=new WeakMap();
  function measure(o){ try{box.setFromObject(o);box.getSize(size);box.getCenter(center);
    return {w:size.x,h:size.y,d:size.z,minY:box.min.y,maxY:box.max.y};}catch(e){return null;} }
  function nameOf(o){return ((o.name||'')+' '+(o.userData?.rigId||'')+' '+(o.userData?.kind||'')+' '+(o.userData?.role||'')).toLowerCase();}
  function npcTarget(o){const n=nameOf(o);
    if(/minion|goblin|imp\b/.test(n))return C.minion;
    if(/beast|boar|animal|wolf|dog|cat\b/.test(n))return C.beast;
    if(/boss|mage|hero|king|queen|don\b|papa/.test(n))return C.boss;
    if(/elite|capo|lieutenant/.test(n))return C.elite;
    if(/civilian|shopper|worker|vendor|rosa|mira|dev|saya/.test(n))return C.civilian;
    return C.human;}
  function rescaleToHeight(o,target,ground=true){
    const m=measure(o); if(!m||!isFinite(m.h)||m.h<0.05)return false;
    const ratio=target/m.h; if(Math.abs(ratio-1)<0.04)return false;
    const beforeMin=m.minY; o.scale.multiplyScalar(ratio);
    if(ground){const m2=measure(o); if(m2) o.position.y += (beforeMin-m2.minY);}
    o.userData.__proportion={from:+m.h.toFixed(2),to:target,scale:+ratio.toFixed(3)};
    stats.clamped++; return true;
  }
  function rootOf(o){let r=o;while(r.parent&&r.parent!==scene)r=r.parent;return r;}
  function sweep(){
    stats.sweeps++;
    // 1) NPCs: every skinned root to its class height. This is the giant killer:
    //    exact target, not cap-only, re-checked as GLBs stream in.
    const roots=new Set();
    scene.traverse(o=>{if(o.isSkinnedMesh)roots.add(rootOf(o));});
    roots.forEach(r=>{stats.checked++; if(rescaleToHeight(r,npcTarget(r)))stats.npc++;});
    // 2) Named world classes: clamp to contract bands (uniform scale only,
    //    never distort). Unnamed procedural groups are fixed at source
    //    (mechanics-street stalls, billboards module) — see Bible §proportion.
    scene.traverse(o=>{
      if(!o.isGroup||done.has(o))return; const n=nameOf(o); let band=null;
      if(o.userData?.billboard||/billboard/.test(n))band=[5.5,7.0];       // panel+frame+pole
      else if(/market.?stall|stall\b|vendor.?cart/.test(n))band=[2.7,3.4];
      else if(/^house\d|peoplehouses|corehouse/.test(n))band=[4.8,6.2]; // wall+roof
      else if(/shop|storefront|market.?store/.test(n))band=[3.4,4.4];    // one shop story
      if(!band)return; const m=measure(o); if(!m||m.h<0.1)return;
      if(m.h>band[1])rescaleToHeight(o,band[1]);
      else if(m.h<band[0]&&m.h>1)rescaleToHeight(o,band[0]);
      done.set(o,1);
    });
    return audit();
  }
  function audit(){
    const bodies=[];scene.traverse(o=>{if(o.userData?.__proportion)bodies.push({name:o.name||'body',...o.userData.__proportion});});
    return {contract:C,...stats,adjusted:bodies.slice(0,60)};
  }
  const api={sweep,audit,contract:C,stats:()=>({...stats})};
  if(typeof window!=='undefined'){window.__proportion=api;window.__scaleContract=C;
    setTimeout(sweep,2500);setTimeout(sweep,7000);setInterval(sweep,12000);}
  return api;
}
export default installProportionNormalize;
