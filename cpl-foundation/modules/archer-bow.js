// Archer bow — Pope Dec 30: Rogue_Hooded is crossbow-only, bow owed. Built Blender 4.2.3
// (archer-bow/build.py, 5 real recurve refs), GLBs byte-identical in ../assets/archer/.
// Stands: Pink Cloud apron by rifles rack + Void City portal. Key 5 / tap button equip,
// FIRE/KeyX looses a real arrow projectile (gravity), quiver rides the back. Pope grade owed.
export function initArcherBow(ctx={}){
 if(typeof window==='undefined'||window.__archerBow)return window.__archerBow||null;
 const THREE=ctx.THREE||window.THREE, scene=ctx.scene, camera=ctx.camera, player=ctx.player;
 if(!THREE||!scene||!camera||!player)return null;
 const base=new URL('../assets/archer/',import.meta.url).href;
 const state={equipped:false,arrows:24,loaded:[],failed:[],shots:0};
 const tpl={}, arrows=[];
 function label(txt){const c=document.createElement('canvas');c.width=768;c.height=160;const x=c.getContext('2d');
  x.fillStyle='rgba(10,4,24,.92)';x.fillRect(0,0,768,160);x.strokeStyle='#ff77cc';x.lineWidth=8;x.strokeRect(4,4,760,152);
  x.fillStyle='#fff';x.textAlign='center';x.font='900 54px system-ui';x.fillText(txt,384,100);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(4.4,.92,1);return s;}
 function stand(x,z,name){const g=new THREE.Group();g.position.set(x,0,z);g.name=name;
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,1.7,10),new THREE.MeshStandardMaterial({color:0x14081f,emissive:0x2a0a3a}));
  post.position.y=.85;g.add(post);const l=label('🏹 ARCHER BOW — press 5');l.position.y=2.6;g.add(l);scene.add(g);return g;}
 const stands=[stand(9.5,14.5,'Archer bow stand Pink Cloud'),stand(307,186,'Archer bow stand Void City')];
 const held=new THREE.Group();held.visible=false;scene.add(held);
 const quiverG=new THREE.Group();quiverG.visible=false;scene.add(quiverG);
 import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>{const L=new GLTFLoader();
  [['bow','archer-bow.glb'],['arrow','archer-arrow.glb'],['quiver','archer-quiver.glb']].forEach(([id,f])=>
   L.load(base+f,g=>{tpl[id]=g.scene;state.loaded.push(id);
     if(id==='bow')stands.forEach(s=>{const c=g.scene.clone(true);c.position.y=1.55;c.scale.setScalar(1.15);s.add(c);});
     if(id==='quiver')stands.forEach(s=>{const c=g.scene.clone(true);c.position.set(.7,1.15,0);s.add(c);});
     if(id==='bow'){held.add(g.scene.clone(true));}
     if(id==='arrow'){const a=g.scene.clone(true);a.position.set(-.17,0,0);a.name='nocked-arrow';held.add(a);}
     if(id==='quiver')quiverG.add(g.scene.clone(true));
   },undefined,e=>{state.failed.push(id+':'+e.message);console.warn('archer-bow load failed',id,e);}));});
 const btn=document.createElement('button');btn.textContent='🏹 BOW (5)';btn.id='archerBowBtn';
 btn.style.cssText='position:fixed;right:12px;bottom:210px;z-index:56;background:#ff2e9a;color:#fff;font:900 16px system-ui;padding:12px;border-radius:12px;border:3px solid #ffd700';
 document.body.appendChild(btn);
 function equip(on){state.equipped=on??!state.equipped;held.visible=state.equipped;quiverG.visible=state.equipped;
  btn.textContent=state.equipped?`🏹 BOW OUT · ${state.arrows} arrows`:'🏹 BOW (5)';}
 btn.onclick=()=>equip();
 function shoot(){if(!state.equipped||state.arrows<=0||!tpl.arrow)return;state.arrows--;state.shots++;
  const a=tpl.arrow.clone(true);const dir=new THREE.Vector3();camera.getWorldDirection(dir);
  a.position.copy(camera.position).addScaledVector(dir,.6);a.position.y-=.15;
  a.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),dir);
  scene.add(a);arrows.push({m:a,v:dir.multiplyScalar(38),life:6});equip(true);}
 addEventListener('keydown',e=>{if(e.code==='Digit5')equip();if(e.code==='KeyX')shoot();});
 addEventListener('pointerdown',e=>{if(e.target&&/FIRE/.test(e.target.textContent||''))shoot();});
 const fwd=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 (function loop(){requestAnimationFrame(loop);const t=performance.now()/1000;
  stands.forEach((s,i)=>{s.children.forEach(c=>{if(c.type==='Group')c.rotation.y=Math.sin(t*.6+i)*.25;});});
  if(state.equipped){camera.getWorldDirection(fwd);right.crossVectors(fwd,up).normalize();
   held.position.copy(camera.position).addScaledVector(fwd,.55).addScaledVector(right,-.28);held.position.y-=.18;
   held.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(),fwd,up));
   held.rotateY(-Math.PI/2); // bow plane vertical, string toward player, arrow +X downrange
   quiverG.position.copy(player.position);quiverG.position.y+=1.15;
   quiverG.position.addScaledVector(fwd,-.32);quiverG.rotation.set(.25,Math.atan2(fwd.x,fwd.z),0);}
  for(let i=arrows.length-1;i>=0;i--){const a=arrows[i];a.v.y-=9.8/60;a.m.position.addScaledVector(a.v,1/60);
   a.m.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),a.v.clone().normalize());
   if(--a.life*60<0||a.m.position.y<0){scene.remove(a.m);arrows.splice(i,1);}}})();
 const api={state,equip,shoot,stands};window.__archerBow=api;return api;
}
