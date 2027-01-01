// archers-magicians.js — Pope Dec 30 2026: good GLBs, archers + magicians
// into the foundation. KayKit CC0-1.0, clips verified in typed catalog
// (rigs-way-more/TYPED-CATALOG.md). Each hero stands at its faction's
// void city (faction-void-cities.js), animated, name sign overhead.
//
// Integrator (one merge push):
//   Promise.all([import('three/addons/loaders/GLTFLoader.js'),
//     import('./modules/archers-magicians.js')])
//     .then(([{GLTFLoader},m])=>{window.__heroes=m.installArchersMagicians(THREE,GLTFLoader,scene)});
//   in tick: if(window.__heroes) window.__heroes.tick(dt);

export const HEROES = [
  { id:'mage', name:'MAGE', role:'magician, staff/wand/spellbook',
    glb:'./assets/heroes/mage.glb', faction:'pink', voidCity:'Soul Home',
    x:-218, y:0, z:-288, dx:8, dz:8, color:0xff5fa2, css:'#ff5fa2',
    clips:['Spellcast_Raise','Spellcast_Long','Spellcast_Shoot','Idle'] },
  { id:'archer', name:'ARCHER', role:'hooded crossbow archer, shoots bolts',
    glb:'./assets/heroes/archer-rogue-hooded.glb', faction:'teal', voidCity:'New City',
    x:313, y:0, z:179, dx:8, dz:8, color:0x0fbfae, css:'#2ee6c8',
    clips:['2H_Ranged_Aiming','2H_Ranged_Shoot','2H_Ranged_Reload','Idle'] },
  { id:'skeleton-mage', name:'SKELETON MAGE', role:'magician, summon caster (staff attach owed)',
    glb:'./assets/heroes/skeleton-mage.glb', faction:'facets222', voidCity:'Soul Arena',
    x:-1048, y:-8.8, z:-2792, dx:8, dz:8, color:0xff2e88, css:'#ff2e88',
    clips:['Spellcast_Summon','Spellcast_Raise','Spellcast_Shoot','Idle'] },
  { id:'skeleton-archer', name:'SKELETON ARCHER', role:'crossbow archer (crossbow attach owed)',
    glb:'./assets/heroes/skeleton-archer.glb', faction:'receipts', voidCity:'Arena Core',
    x:-360, y:0, z:-21, dx:8, dz:8, color:0xe01f2e, css:'#ff3344',
    clips:['2H_Ranged_Aiming','2H_Ranged_Shoot','2H_Ranged_Reload','Idle'] },
];

export function installArchersMagicians(THREE, GLTFLoader, scene, opts={}){
  const loader=new GLTFLoader();
  const mixers=[]; const loaded=[]; const failed=[];
  const group=new THREE.Group(); group.name='archers-magicians'; scene.add(group);
  for(const h of HEROES){
    loader.load(h.glb, gltf=>{
      const obj=gltf.scene; obj.name='hero-'+h.id;
      obj.position.set(h.x+h.dx, h.y, h.z+h.dz);
      // NPC scale law (Pope Dec 31): measured normalize, never blind scale.
      // KayKit natives are 2.31-3.03m; old 2.2x made 5-6.7m giants.
      // Heroes/bosses slightly bigger than player 1.8m: 1.95m.
      { const _b=new THREE.Box3().setFromObject(obj),_h=_b.max.y-_b.min.y;
        if(_h>0)obj.scale.multiplyScalar((opts.height||1.95)/_h);
        const _b2=new THREE.Box3().setFromObject(obj); obj.position.y-=_b2.min.y-h.y; }
      obj.traverse(o=>{ if(o.isMesh){o.castShadow=true;} });
      group.add(obj);
      // name sign
      try{
        const c=document.createElement('canvas'); c.width=768; c.height=160;
        const g=c.getContext('2d');
        g.fillStyle='rgba(5,5,16,0.82)'; g.fillRect(0,0,768,160);
        g.strokeStyle=h.css; g.lineWidth=8; g.strokeRect(6,6,756,148);
        g.textAlign='center'; g.fillStyle=h.css;
        g.font='900 64px system-ui,sans-serif'; g.fillText(h.name,384,72);
        g.fillStyle='#fff'; g.font='800 40px system-ui,sans-serif';
        g.fillText(h.voidCity,384,128);
        const spr=new THREE.Sprite(new THREE.SpriteMaterial({
          map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
        spr.scale.set(4.4,.92,1); spr.position.set(h.x+h.dx,h.y+2.7,h.z+h.dz);
        group.add(spr);
      }catch(e){}
      // animate: cycle the verified clips in order
      const mixer=new THREE.AnimationMixer(obj);
      const byName={}; (gltf.animations||[]).forEach(a=>byName[a.name]=a);
      const seq=h.clips.filter(n=>byName[n]);
      let i=0;
      const playNext=()=>{
        if(!seq.length) return;
        const action=mixer.clipAction(byName[seq[i%seq.length]]);
        action.reset(); action.setLoop(THREE.LoopOnce,1);
        action.clampWhenFinished=true; action.play(); i++;
      };
      mixer.addEventListener('finished',playNext);
      playNext(); mixers.push(mixer);
      loaded.push({id:h.id,clips:seq,allClips:Object.keys(byName).length});
    }, undefined, err=>{ failed.push({id:h.id,error:String(err&&err.message||err)}); });
  }
  return { group, heroes:HEROES, loaded, failed,
           tick(dt){ for(const m of mixers) m.update(dt); } };
}
