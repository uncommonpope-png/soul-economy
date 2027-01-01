// rig-normalize-dec31.js — Betty slice: Soul Note scale-normalize contract.
// Humanoid target 1.78m, boss cap 2.05m, feet at ground. Caps giant NPCs only
// (height > 2.35m with a skeleton) so intentional props/vehicles are untouched.
export function installRigNormalize({THREE,scene}={}){
  if(!THREE||!scene) return {audit:()=>({error:'no scene'})};
  const TARGET=1.78, BOSS_CAP=2.05, GIANT=2.35, stats={checked:0,capped:0,skinned:0};
  const box=new THREE.Box3(), size=new THREE.Vector3();
  function hasSkeleton(o){let f=false;o.traverse(c=>{if(c.isSkinnedMesh)f=true;});return f;}
  function handBones(o){const names=[];o.traverse(c=>{if(/handslot|hand|mao_|rightarm|leftarm/i.test(c.name||''))names.push(c.name);});return [...new Set(names)].slice(0,12);}
  function normalize(root){
    if(!root||root.userData.__rigNormalized)return false;
    if(!hasSkeleton(root))return false;
    stats.skinned++;
    box.setFromObject(root); box.getSize(size);
    const h=size.y; if(!isFinite(h)||h<=0)return false;
    stats.checked++;
    const boss=/boss|mage|hero|king|queen|don/i.test(root.name||root.userData.rigId||'');
    const cap=boss?BOSS_CAP:TARGET;
    if(h>GIANT){
      const s=cap/h; root.scale.multiplyScalar(s);
      box.setFromObject(root); root.position.y-=box.min.y; // feet to ground plane of parent
      root.userData.__rigNormalized={from:+h.toFixed(2),to:cap,scale:+s.toFixed(3)};
      stats.capped++; return true;
    }
    root.userData.__rigNormalized={from:+h.toFixed(2),to:+h.toFixed(2),scale:1};
    return false;
  }
  function sweep(){const roots=new Set();scene.traverse(o=>{if(o.isSkinnedMesh){let r=o;while(r.parent&&r.parent!==scene)r=r.parent;roots.add(r);}});roots.forEach(normalize);return audit();}
  function audit(){
    const bodies=[];scene.traverse(o=>{if(o.userData&&o.userData.__rigNormalized)bodies.push({name:o.name||o.userData.rigId||'body',...o.userData.__rigNormalized,hands:handBones(o)});});
    return {target:TARGET,bossCap:BOSS_CAP,giantThreshold:GIANT,...stats,bodies:bodies.slice(0,40)};
  }
  const api={normalize,sweep,audit,stats:()=>({...stats})};
  if(typeof window!=='undefined'){window.__rigNormalize=api; setTimeout(sweep,4000); setInterval(sweep,15000);}
  return api;
}
export default installRigNormalize;
