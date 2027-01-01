// rigged-scenes-dec31.js — Pope Dec 31: "Do you have rigged scenes per
// character?" Honest answer built as proof: press Y (or 🎭 RIGS button) and
// one rigged body per character class stands in a row in front of you —
// main-eight, KayKit elite, hero, skeleton, civilian, minion — each with a
// name label. State buttons play idle/walk/shoot/reload/hit/death/rob/talk/
// cutscene on ALL bodies at once. A class with no real clip for a state is
// labeled ✗ MISSING in the panel (procedural tilt only, never faked as a
// clip). window.__riggedScenes.audit() returns the full clip matrix.
// Heights = proportion contract. Zoom/camera untouched. Original names.
export const STATES=['idle','walk','shoot','reload','hit','death','rob','talk','cutscene'];
// state -> clip candidates across packs (verified names, rigs-roster-data)
export const CLIPS={
  idle:['Idle','parado','movement'],
  walk:['Walking_A','andar','Walk','movement'],
  shoot:['2H_Ranged_Shooting','2H_Ranged_Shoot','1H_Ranged_Shooting','1H_Ranged_Shoot','Spellcast_Shoot'],
  reload:['2H_Ranged_Reload','1H_Ranged_Reload'],
  hit:['Hit_A','Hit_B','hurt'],
  death:['Death_A','Death_B'],
  rob:[],            // no pack ships a hands-up clip: procedural, labeled
  talk:['Wave','acenar','Cheer','apontar'],
  cutscene:['Wave','acenar','Spellcast_Raise','Idle','parado'],
};
export const CLASSES=[
  {id:'main-eight',label:'MAIN EIGHT (player)',height:1.78,walker:true,
   note:'Idle/Walk/Wave only; aim+reload-dip procedural in playable-game'},
  {id:'elite',label:'ELITE (Rogue)',height:1.82,glb:'rigs/rogue.glb',
   note:'KayKit 41j/76 clips: full ranged set'},
  {id:'hero',label:'HERO (Mage)',height:1.95,glb:'heroes/mage.glb',
   note:'KayKit hero: spellcast shoot, NO reload clip'},
  {id:'skeleton',label:'SKELETON (Warrior)',height:1.82,glb:'rigs/skeleton_warrior.glb',
   note:'KayKit skeletons 41j/95 clips: melee, no ranged reload'},
  {id:'civilian',label:'CIVILIAN (Rosa)',height:1.72,glb:'rigs/team_boss_rosa.glb',
   note:'low-poly 19j/10 social clips: NO shoot/reload/hit/death by design'},
  {id:'minion',label:'MINION',height:1.25,glb:'rigs/minion-a01.glb',
   note:'gobkit 5j: movement clip only, no hand bone'},
];
export function resolveClip(state,clipNames){
  for(const n of (CLIPS[state]||[])) if(clipNames.includes(n)) return n;
  return null;
}
export function installRiggedScenes(ctx={}){
  if(window.__riggedScenes) return window.__riggedScenes;
  const THREE=ctx.THREE,scene=ctx.scene,player=ctx.player;
  if(!THREE||!scene) return {audit:()=>({error:'no scene'})};
  const assetBase=new URL('../assets/',import.meta.url).href;
  const bodies=[];let built=false,building=false,visible=false,lastState='idle';
  const group=new THREE.Group();group.name='rigged-scenes';group.visible=false;scene.add(group);

  // ---- panel + button (large bold, Pope-readable) ----
  const btn=document.createElement('button');btn.textContent='🎭 RIGS (Y)';
  btn.style.cssText='position:fixed;left:12px;bottom:172px;z-index:66;min-height:52px;padding:10px 16px;border-radius:999px;border:2px solid #ff77cc;background:rgba(8,8,16,.92);color:#fff;font:900 16px system-ui;cursor:pointer';
  document.body.appendChild(btn);
  const panel=document.createElement('div');
  panel.style.cssText='position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:67;display:none;width:min(920px,96vw);max-height:46vh;overflow:auto;background:rgba(5,5,14,.95);border:2px solid #ff77cc;border-radius:16px;padding:14px 16px;color:#fff;font-family:system-ui';
  panel.innerHTML='<div style="font:900 20px system-ui">🎭 RIGGED SCENES — one body per character class</div>'
    +'<div id="rs-sub" style="font:800 16px/1.4 system-ui;color:#ffd6ec;margin:6px 0"></div>'
    +'<div id="rs-btns" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"></div>'
    +'<div id="rs-matrix" style="font:700 14px/1.5 ui-monospace,monospace;white-space:pre-wrap"></div>';
  document.body.appendChild(panel);
  const sub=panel.querySelector('#rs-sub'),matrixEl=panel.querySelector('#rs-matrix');
  const btns=panel.querySelector('#rs-btns');
  STATES.forEach(s=>{const b=document.createElement('button');b.textContent=s.toUpperCase();
    b.style.cssText='min-height:52px;padding:10px 16px;border-radius:12px;border:2px solid #ffd166;background:#241408;color:#fff;font:900 16px system-ui;cursor:pointer';
    b.onclick=()=>play(s);btns.appendChild(b);});
  const close=document.createElement('button');close.textContent='✕ CLOSE';
  close.style.cssText='min-height:52px;padding:10px 16px;border-radius:12px;border:2px solid #888;background:#111;color:#fff;font:900 16px system-ui;cursor:pointer';
  close.onclick=()=>toggle(false);btns.appendChild(close);

  function label(text,css){
    const c=document.createElement('canvas');c.width=640;c.height=110;
    const g=c.getContext('2d');g.fillStyle='rgba(5,5,16,.85)';g.fillRect(0,0,640,110);
    g.strokeStyle=css;g.lineWidth=6;g.strokeRect(4,4,632,102);
    g.textAlign='center';g.fillStyle='#fff';g.font='900 40px system-ui';
    g.fillText(text,320,68);
    const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
    spr.scale.set(2.6,.45,1);return spr;
  }
  function normalize(root,target){
    root.updateMatrixWorld(true);
    let minBoneY=Infinity,maxBoneY=-Infinity,boneCount=0;
    const v=new THREE.Vector3();
    root.traverse(ch=>{
      if(ch.isSkinnedMesh&&ch.visible!==false&&ch.skeleton&&ch.skeleton.bones){
        for(const b of ch.skeleton.bones){
          if(!b||/ik|target|pole|weapon|handslot/i.test(b.name||''))continue;
          b.getWorldPosition(v);
          if(isFinite(v.y)){if(v.y<minBoneY)minBoneY=v.y;if(v.y>maxBoneY)maxBoneY=v.y;boneCount++;}
        }
      }
    });
    const box=new THREE.Box3(),cbox=new THREE.Box3();
    let meshCount=0;
    root.traverse(ch=>{
      if(!ch.isMesh&&!ch.isSkinnedMesh)return;
      if(ch.isSprite||/^(1H_|2H_|.*_Shield|Spellbook|.*_Axe|.*_Sword|.*_Staff|.*_Wand)/i.test(ch.name||''))return;
      let cur=ch,vis=true;while(cur&&cur!==root){if(cur.visible===false){vis=false;break;}cur=cur.parent;}
      if(!vis||!ch.geometry)return;
      if(!ch.geometry.boundingBox)ch.geometry.computeBoundingBox();
      if(ch.geometry.boundingBox&&!ch.geometry.boundingBox.isEmpty()){
        cbox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);box.union(cbox);meshCount++;
      }
    });
    const rawH=(boneCount>=5&&maxBoneY>minBoneY+0.02)?((maxBoneY-minBoneY)*1.15):(meshCount>0?(box.max.y-box.min.y):0);
    if(!(rawH>0))return 0;
    root.scale.multiplyScalar(target/rawH);
    root.updateMatrixWorld(true);
    if(boneCount>=5){
      let minBY2=Infinity;
      root.traverse(ch=>{if(ch.isSkinnedMesh&&ch.skeleton)for(const b of ch.skeleton.bones){if(b){b.getWorldPosition(v);if(v.y<minBY2)minBY2=v.y;}}});
      if(isFinite(minBY2))root.position.y-=(minBY2-target*0.035);
    }else if(meshCount>0){
      const b2=new THREE.Box3();
      root.traverse(ch=>{if((ch.isMesh||ch.isSkinnedMesh)&&ch.visible!==false&&ch.geometry?.boundingBox){cbox.copy(ch.geometry.boundingBox).applyMatrix4(ch.matrixWorld);b2.union(cbox);}});
      if(!b2.isEmpty())root.position.y-=b2.min.y;
    }
    return rawH;
  }
  async function build(){
    if(built||building)return;building=true;sub.textContent='Loading rigged bodies…';
    const [{GLTFLoader},SU]=await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/utils/SkeletonUtils.js')]);
    const loader=new GLTFLoader();
    for(let i=0;i<CLASSES.length;i++){
      const cls=CLASSES[i];let root=null,clips=[];
      try{
        if(cls.walker){
          const w=(window.__walkers||[])[0];
          if(!w)throw new Error('main-eight walker not loaded yet');
          root=SU.clone(w.m);root.position.set(0,0,0);root.rotation.set(0,0,0);
          clips=w.clips||(w.mixer&&w.mixer._actions?w.mixer._actions.map(a=>a.getClip()):[]);
        }else{
          const gltf=await loader.loadAsync(assetBase+cls.glb);
          root=gltf.scene;clips=gltf.animations||[];
          root.traverse(o=>{if(/^(1H_|2H_|.*_Shield|Spellbook|.*_Axe|.*_Sword|.*_Staff|.*_Wand)/.test(o.name))o.visible=false;});
        }
      }catch(e){console.warn('rigged-scenes',cls.id,e&&e.message);
        bodies.push({cls,root:null,error:String(e&&e.message||e),clips:[]});continue;}
      const holder=new THREE.Group();
      holder.position.set((i-(CLASSES.length-1)/2)*2.4,0,0);
      holder.add(root);normalize(root,cls.height);
      const spr=label(cls.label,'#ff77cc');spr.position.y=cls.height+.45;holder.add(spr);
      group.add(holder);
      const mixer=new THREE.AnimationMixer(root);
      const actions={};clips.forEach(c=>{actions[c.name]=mixer.clipAction(c);});
      bodies.push({cls,root,holder,mixer,actions,clips:clips.map(c=>c.name),current:null});
    }
    built=true;building=false;renderMatrix();play('idle');
  }
  function matrix(){
    return bodies.map(b=>({class:b.cls.id,label:b.cls.label,height:b.cls.height,
      clips:b.clips.length,error:b.error||null,
      states:Object.fromEntries(STATES.map(s=>[s,
        s==='rob'?'PROCEDURAL (no hands-up clip in any pack)':
        (resolveClip(s,b.clips)||'✗ MISSING')]))}));
  }
  function renderMatrix(){
    matrixEl.textContent=matrix().map(m=>m.error
      ?'✗ '+m.label+' — FAILED: '+m.error
      :'• '+m.label+' ('+m.clips+' clips)  '+STATES.map(s=>
        s+':'+(String(m.states[s]).startsWith('✗')?'✗':String(m.states[s]).startsWith('PROC')?'~proc':'✓')).join('  ')
      ).join('\n');
  }
  function play(state){
    lastState=state;
    if(state==='cutscene'&&window.__robCutscene)window.__robCutscene.play('market-intro');
    const lines=[];
    for(const b of bodies){
      if(!b.root){lines.push(b.cls.label+': ✗ not loaded');continue;}
      b.holder.rotation.z=state==='rob'?0.14:0; // hands-up read, labeled procedural
      const clip=resolveClip(state,b.clips);
      if(!clip){lines.push(b.cls.label+': '+(state==='rob'?'~procedural hands-up':'✗ MISSING clip'));
        if(state==='hit'||state==='death')b.holder.rotation.z=state==='death'?1.35:0.3;
        continue;}
      if(state!=='death')b.holder.rotation.z=state==='rob'?0.14:0;
      const a=b.actions[clip];a.reset();
      const once=['shoot','reload','hit','death','talk'].includes(state);
      a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);
      a.clampWhenFinished=once;a.fadeIn(.15);a.play();
      if(b.current&&b.current!==a)b.current.fadeOut(.15);
      b.current=a;lines.push(b.cls.label+': ✓ '+clip);
    }
    sub.textContent=state.toUpperCase()+' — '+lines.join(' · ');
    renderMatrix();
    return lines;
  }
  function toggle(force){
    visible=force!==undefined?force:!visible;
    if(visible){
      // stage the row 7m in front of the player, facing them
      const p=player?player.position:{x:0,y:0,z:0};
      group.position.set(p.x,0,p.z-7);group.rotation.y=0;
      build();
    }
    group.visible=visible;panel.style.display=visible?'block':'none';
    return visible;
  }
  btn.onclick=()=>toggle();
  addEventListener('keydown',e=>{
    if(e.code==='KeyY'&&!e.repeat&&!/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName||''))toggle();
  });
  let last=performance.now();
  function step(){
    const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
    if(visible)for(const b of bodies)if(b.mixer)b.mixer.update(dt);
  }
  if(window.__cplRegisterTick)window.__cplRegisterTick('rigged-scenes',step);
  else setInterval(step,50);
  const api={toggle,play,matrix,STATES,CLASSES,
    audit:()=>({built,visible,lastState,bodies:bodies.length,matrix:matrix()})};
  window.__riggedScenes=api;return api;
}
export default installRiggedScenes;
