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
  const MULTI_CONTAINERS = /^(living-workers|living-workers-rts-root|rigged-scenes|hero-block-life|beasts-bosses-lazy|world-life|glb-crowd|archers-magicians)$/i;
  const PROP_EXCLUDE = /^(1H_|2H_|.*_Shield|Spellbook|.*_Axe|.*_Sword|.*_Staff|.*_Wand|wearable_|carryCrate|selRing|aaa-contact-shadow)/i;

  function isVisibleActorMesh(node, stopAt) {
    if (!node || (!node.isMesh && !node.isSkinnedMesh)) return false;
    if (node.isSprite || node.isLine || node.isPoints) return false;
    let cur = node;
    while (cur && cur !== stopAt) {
      if (cur.visible === false) return false;
      if (PROP_EXCLUDE.test(cur.name || '')) return false;
      if (cur.userData && (cur.userData.wearableSlot || cur.userData.ignoreScaleMeasure || cur.userData.hpPlane || cur.userData.heldGun)) return false; // Jan1: hp-bar plane at 2.15m + held gun inflated measure -> fighters shrunk to ~1.42m, guns oversized
      cur = cur.parent;
    }
    return cur ? cur.visible !== false : true;
  }

  function measure(o) {
    try {
      o.updateMatrixWorld(true);
      // 1) If skinned character with skeleton bones, measure real world bone span first
      //    so hidden weapons, sprites, or un-posed cm-scale geometry never corrupt height!
      let minBoneY = Infinity, maxBoneY = -Infinity, boneCount = 0;
      const v = new THREE.Vector3();
      o.traverse(ch => {
        if (ch.isSkinnedMesh && ch.visible !== false && ch.skeleton && ch.skeleton.bones) {
          for (const b of ch.skeleton.bones) {
            if (!b || /ik|target|pole|weapon|handslot/i.test(b.name || '')) continue;
            b.getWorldPosition(v);
            if (isFinite(v.y)) {
              if (v.y < minBoneY) minBoneY = v.y;
              if (v.y > maxBoneY) maxBoneY = v.y;
              boneCount++;
            }
          }
        }
      });

      // 2) Visible-only mesh bounding box (excludes Sprites, hidden KayKit staves, selection rings)
      box.makeEmpty();
      const childBox = new THREE.Box3();
      let meshCount = 0;
      o.traverse(ch => {
        if (!isVisibleActorMesh(ch, o)) return;
        if (ch.geometry) {
          if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
          if (ch.geometry.boundingBox && !ch.geometry.boundingBox.isEmpty()) {
            childBox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);
            box.union(childBox);
            meshCount++;
          }
        }
      });

      if (boneCount >= 5 && maxBoneY > minBoneY + 0.02) {
        const boneSpan = maxBoneY - minBoneY;
        // Crown sits ~12% above head joint, soles ~3% below ankle joint
        const estH = boneSpan * 1.15;
        const meshH = meshCount > 0 ? (box.max.y - box.min.y) : estH;
        // Use meshH if close to skeletal height; otherwise trust skeletal bone span (kills 3.5m Rosa & 0.6m KayKit bugs!)
        const h = (meshH > estH * 0.72 && meshH < estH * 1.35) ? meshH : estH;
        const minY = (meshCount > 0 && Math.abs(box.min.y - minBoneY) < 0.45) ? box.min.y : (minBoneY - boneSpan * 0.04);
        return { w: meshCount ? (box.max.x - box.min.x) : h * 0.35, h, d: meshCount ? (box.max.z - box.min.z) : h * 0.3, minY, maxY: minY + h };
      }

      if (meshCount === 0 || box.isEmpty()) return null;
      box.getSize(size); box.getCenter(center);
      return { w: size.x, h: size.y, d: size.z, minY: box.min.y, maxY: box.max.y };
    } catch (e) { return null; }
  }

  function countDistinctSkeletons(node) {
    const skels = new Set();
    node.traverse(c => { if (c.isSkinnedMesh && c.skeleton) skels.add(c.skeleton); });
    return skels.size;
  }

  // Stop at the individual character root — NEVER climb into a multi-character container group!
  function rootOf(o) {
    let r = o;
    while (r.parent && r.parent !== scene) {
      const p = r.parent;
      if (MULTI_CONTAINERS.test(p.name || '')) break;
      if (countDistinctSkeletons(p) > 1) break;
      r = p;
    }
    return r;
  }

  function sweep() {
    stats.sweeps++;
    // Heal any multi-character container accidentally scaled earlier
    scene.children.forEach(ch => {
      if (ch && MULTI_CONTAINERS.test(ch.name || '') && Math.abs(ch.scale.x - 1) > 0.01) {
        ch.scale.set(1, 1, 1);
        if (ch.name !== 'rigged-scenes') ch.position.y = 0;
      }
    });
    // 1) NPCs: every individual skinned character root to its exact class height.
    const roots = new Set();
    scene.traverse(o => { if (o.isSkinnedMesh) roots.add(rootOf(o)); });
    roots.forEach(r => { stats.checked++; if (rescaleToHeight(r, npcTarget(r))) stats.npc++; });
    // 2) Named world classes: clamp to contract bands (uniform scale only,
    //    never distort). Unnamed procedural groups are fixed at source
    //    (mechanics-street stalls, billboards module) — see Bible §proportion.
    scene.traverse(o=>{
      if(!o.isGroup||done.has(o))return; const n=nameOf(o); let band=null;
      if(o.userData?.billboard||/billboard/.test(n))band=[5.5,7.0];       // panel+frame+pole
      else if(/market.?stall|stall\b|vendor.?cart/.test(n))band=[2.9,3.6];
      else if(/^house\d|peoplehouses|corehouse/.test(n))band=[5.4,7.2]; // wall+roof, Pope Jan1 buildings bigger
      else if(/shop|storefront|market.?store/.test(n))band=[4.2,7.5];    // shop story 3.6 + upper floor; was [3.4,4.4] shrinking buildings (Pope Jan1)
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
