// modules/perf-instancing-dec31.js — Betty lane2 performance, Dec 31 2026.
// Draw-call offenders audit (local foundation): 484 `new THREE.Mesh`
// construction sites vs 5 InstancedMesh sites in index+modules; assets
// 129 files, 114 GLBs ~122MB, foundation dir 449MB. Repeated static
// props (trees/lamps/pillars/rings/pads/props) each cost a draw call
// (+shadow pass). This module: (1) census, (2) SAFE reversible
// instancing of static repeated meshes sharing geometry+material,
// (3) NPC animation tiers near/mid/far/offscreen.
// No guns/combat, no zoom/camera changes. Pope grade owed.
export function censusScene(scene){
  const c={meshes:0,instanced:0,sprites:0,skinned:0,transparent:0,shadowCasters:0,lights:0,groups:new Map()};
  scene.traverse(o=>{
    if(o.isLight)c.lights++;
    if(o.isSprite)c.sprites++;
    if(o.isSkinnedMesh)c.skinned++;
    if(o.isInstancedMesh){c.instanced++;return;}
    if(!o.isMesh||o.visible===false)return;
    c.meshes++; if(o.castShadow)c.shadowCasters++;
    const m=Array.isArray(o.material)?o.material[0]:o.material;
    if(m&&m.transparent)c.transparent++;
    const k=(o.geometry&&o.geometry.uuid)+'|'+(m&&m.uuid);
    c.groups.set(k,(c.groups.get(k)||0)+1);
  });
  c.repeatGroups=[...c.groups.values()].filter(n=>n>=4).length;
  c.repeatMeshes=[...c.groups.values()].filter(n=>n>=4).reduce((a,b)=>a+b,0);
  c.estDrawCalls=c.meshes+c.instanced+c.sprites+c.shadowCasters;
  return c;
}
const STATIC_NAME=/(tree|lamp|pillar|ring|pad|plot|prop|bench|planter|lantern|bollard|crate|barrel|signpost|fence|curb|tile)/i;
function eligible(o){
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh)return false;
  const u=o.userData||{};
  if(u.noInstance||u.dynamic||u.keepVisible||u.shootable||u.destructible)return false;
  const m=o.material; if(!m||Array.isArray(m)||m.transparent)return false;
  if(o.morphTargetInfluences||(o.geometry&&o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length))return false;
  return u.static===true||STATIC_NAME.test(o.name||'');
}
export function instanceStatic(THREE,scene,{minGroup=4}={}){
  const buckets=new Map();
  scene.traverse(o=>{ if(!eligible(o))return;
    const k=o.geometry.uuid+'|'+o.material.uuid+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0);
    if(!buckets.has(k))buckets.set(k,[]); buckets.get(k).push(o); });
  let groups=0,before=0,after=0; const made=[];
  const m4=new THREE.Matrix4();
  for(const list of buckets.values()){
    if(list.length<minGroup)continue;
    // only same-parent groups: preserves transforms/hierarchy exactly
    const byParent=new Map();
    for(const o of list){const p=o.parent;if(!byParent.has(p))byParent.set(p,[]);byParent.get(p).push(o);}
    for(const [parent,items] of byParent){
      if(!parent||items.length<minGroup)continue;
      const inst=new THREE.InstancedMesh(items[0].geometry,items[0].material,items.length);
      inst.castShadow=items[0].castShadow; inst.receiveShadow=items[0].receiveShadow;
      inst.name='perf-instanced-'+(items[0].name||'prop');
      items.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);o.visible=false;});
      inst.instanceMatrix.needsUpdate=true;
      inst.userData.perfOriginals=items; parent.add(inst); made.push(inst);
      groups++; before+=items.length; after+=1;
    }
  }
  return {groups,before,after,saved:before-after,instanced:made,
    undo(){for(const i of made){i.userData.perfOriginals.forEach(o=>o.visible=true);i.parent&&i.parent.remove(i);}}};
}
// NPC anim tiers: near full rate, mid every 2nd, far every 4th,
// offscreen/far-away paused. Caller: if(tier.shouldUpdate(frame)) mixer.update(dt*tier.dtScale)
export function npcTier(distSq,{near=35,mid=80,far=160}={}){
  const d=Math.sqrt(Math.max(0,distSq));
  if(d<=near)return{tier:'near',step:1,dtScale:1,shouldUpdate:()=>true};
  if(d<=mid)return{tier:'mid',step:2,dtScale:2,shouldUpdate:f=>f%2===0};
  if(d<=far)return{tier:'far',step:4,dtScale:4,shouldUpdate:f=>f%4===0};
  return{tier:'off',step:Infinity,dtScale:0,shouldUpdate:()=>false};
}
export function tierCounts(positions,player){
  const c={near:0,mid:0,far:0,off:0};
  for(const p of positions){const dx=p.x-player.x,dz=p.z-player.z;c[npcTier(dx*dx+dz*dz).tier]++;}
  return c;
}
export function installPerfInstancing({THREE,scene,renderer}={}){
  const api={census:()=>censusScene(scene),instance:()=>instanceStatic(THREE,scene),npcTier,tierCounts,last:null};
  // run once after world settles; census before/after for Pope proof
  setTimeout(()=>{ try{
    const b=censusScene(scene); const r=instanceStatic(THREE,scene); const a=censusScene(scene);
    api.last={before:{meshes:b.meshes,estDrawCalls:b.estDrawCalls,repeatMeshes:b.repeatMeshes},
      after:{meshes:a.meshes,estDrawCalls:a.estDrawCalls},saved:r.saved,groups:r.groups};
    console.info('[perf-instancing]',JSON.stringify(api.last));
  }catch(e){console.warn('[perf-instancing]',e);} },4000);
  if(typeof window!=='undefined')window.__perfInstancing=api;
  return api;
}
export default installPerfInstancing;
