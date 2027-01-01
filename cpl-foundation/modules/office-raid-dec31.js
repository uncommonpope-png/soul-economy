// office-raid-dec31.js — Pope video b4fcc: FPS interior bolt rifle.
// Enterable Receipts ledger office: doorway clearing, papers, window light,
// surrender hands-up clerk (real GLB), soul/ghost reveal, rob choices,
// muzzle/recoil/bolt-cycle feel, hit reaction. Original names/assets.
export function installOfficeRaid({THREE,scene,camera,player}={}){
 if(!THREE||!scene||window.__officeRaid) return window.__officeRaid||null;
 const root=new THREE.Group();root.name='office-raid';root.position.set(38,0,18);scene.add(root);
 const M=(c,r=.75,m=.08,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:c,emissiveIntensity:e});
 const wall=M(0xd8c9ae,.9),wood=M(0x6b4426,.65),dark=M(0x2a2d36,.6,.3),paper=M(0xf5efdd,.95),pink=M(0xff5fa2,.5,0,.35),teal=M(0x19e6d2,.5,0,.3);
 function box(w,h,d,x,y,z,mat=wall,ry=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;root.add(o);return o}
 // shell: back/sides, open doorway front (enterable), 3.2m story, 2.1m door
 box(14,3.2,.3,0,1.6,-5);box(.3,3.2,10,-7,1.6,0);box(.3,3.2,10,7,1.6,0);
 box(5.4,3.2,.3,-4.3,1.6,5);box(5.4,3.2,.3,4.3,1.6,5);box(3.2,1.1,.3,0,2.65,5); // doorway 3.2 wide? header above 2.1
 const door=box(.12,2.1,1.5,1.65,1.05,4.4,wood,.8);
 box(14,.18,10,0,3.25,0,dark);box(14,.08,10,0,.04,0,M(0x3d4a63,.95));
 // windows + light shafts + blinds shadows (fake gobos)
 for(let i=-1;i<=1;i++){box(2.2,1.8,.08,i*4,1.9,-4.8,M(0xbfd9e8,.25,.1,.55));
  const shaft=new THREE.Mesh(new THREE.PlaneGeometry(2.1,6),new THREE.MeshBasicMaterial({color:0xffe2ae,transparent:true,opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  shaft.position.set(i*4,.9,-2);shaft.rotation.x=-1.05;root.add(shaft);}
 // desks, cabinets, chairs, ledger safe
 [[-4,-2],[0,-3],[4,-2],[-3,2],[3.5,2]].forEach(([x,z],i)=>{box(2.6,.12,1.1,x,.78,z,wood);box(.12,.78,1,x-1.15,.39,z,dark);box(.12,.78,1,x+1.15,.39,z,dark);box(.65,.45,.08,x+.5,1.12,z-.25,dark);box(.55,.08,.55,x,.45,z+.85,i%2?pink:teal)});
 for(let i=0;i<4;i++)box(1,1.5,.55,-6.2,.75,-3+i*1.15,M(0xb7a77f,.7,.25));
 box(1.3,1.3,1.3,6,0.65,-3.8,dark);box(.9,.9,.08,6,.65,-3.1,teal);
 // papers everywhere, flutter pool
 const papers=[];const paperGeo=new THREE.PlaneGeometry(.3,.42);
 for(let i=0;i<130;i++){const p=new THREE.Mesh(paperGeo,paper);p.rotation.set(-Math.PI/2,0,Math.random()*6.28);p.position.set(-6.4+Math.random()*12.8,.1+Math.random()*.03,-4.4+Math.random()*8.8);p.userData={ph:Math.random()*9,base:p.position.y};root.add(p);papers.push(p)}
 // sign
 const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const g=cv.getContext('2d');g.fillStyle='#160a1e';g.fillRect(0,0,1024,128);g.font='900 64px system-ui';g.textAlign='center';g.fillStyle='#ffd23f';g.fillText('RECEIPTS LEDGER OFFICE — RAID / ROB',512,82);
 const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));sign.scale.set(9,1.12,1);sign.position.set(0,4.1,5.4);root.add(sign);
 // clerk GLB + surrender arms + ghost soul
 let clerk=null,mixer=null,arms=[],state='idle',surrenderAt=0,robbed=false,hitAt=0;
 const ghost=new THREE.Group();ghost.position.set(0,1.5,-3);ghost.visible=false;root.add(ghost);
 const ghostBody=new THREE.Mesh(new THREE.SphereGeometry(.55,20,16),new THREE.MeshBasicMaterial({color:0xaef7ff,transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending}));
 ghostBody.scale.y=1.7;ghost.add(ghostBody);
 const ghostCore=new THREE.Mesh(new THREE.SphereGeometry(.24,16,12),new THREE.MeshBasicMaterial({color:0xff8fc0,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));ghost.add(ghostCore);
 (async()=>{try{const m=await import('three/addons/loaders/GLTFLoader.js');const base=new URL('../assets/',import.meta.url).href;
  const gltf=await new m.GLTFLoader().loadAsync(base+'rigs/crowd_spectator_man_navy_suit_tie.glb');clerk=gltf.scene;
  const bb=new THREE.Box3().setFromObject(clerk),sz=new THREE.Vector3();bb.getSize(sz);const s=1.78/Math.max(sz.y,.01);clerk.scale.setScalar(s);
  const bb2=new THREE.Box3().setFromObject(clerk);clerk.position.set(0,-bb2.min.y,-1.6);clerk.rotation.y=Math.PI;root.add(clerk);
  clerk.traverse(o=>{if(o.isBone&&/arm|shoulder|braco|ombro/i.test(o.name))arms.push(o);o.castShadow=true});
  if(gltf.animations&&gltf.animations.length){mixer=new THREE.AnimationMixer(clerk);const clip=gltf.animations.find(a=>/parado|idle/i.test(a.name))||gltf.animations[0];mixer.clipAction(clip).play()}
 }catch(e){console.warn('office clerk',e)}})();
 // UI pill + bolt feel
 const pill=document.createElement('div');pill.style.cssText='position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:9998;background:rgba(12,6,20,.88);color:#fff;border:2px solid #ffd23f;border-radius:14px;padding:10px 16px;font:900 17px system-ui;display:none;text-align:center';
 document.body.appendChild(pill);
 let boltUntil=0,flashUntil=0;
 const flash=new THREE.PointLight(0xffc65c,0,18);flash.position.set(0,1.6,4);root.add(flash);
 function near(){const p=player&&player.position;return p&&Math.hypot(p.x-38,p.z-18)<11}
 function notify(t){window.__pinkNotify&&window.__pinkNotify(t,'raid','Ledger Office')}
 function surrender(){if(state==='surrender')return;state='surrender';surrenderAt=performance.now();ghost.visible=true;notify('🙌 Clerk surrendered — soul revealed. 1 cash · 2 plushie · 3 let go')}
 function rob(kind){if(state!=='surrender'||robbed)return;robbed=true;
  if(kind===1){window.__cplWallet&&window.__cplWallet.add&&window.__cplWallet.add(140);notify('💵 Ledger cash +$140 (one wallet)')}
  else if(kind===2){window.__warcraft&&window.__warcraft.addPlush&&window.__warcraft.addPlush(6);notify('🧸 Ledger plushies +6 stock')}
  else notify('🕊️ Let him go — soul stays, trust up');
  ghost.visible=false;state='done';setTimeout(()=>{robbed=false;state='idle'},180000)}
 addEventListener('keydown',e=>{if(!near())return;
  if(e.code==='KeyG')surrender();
  if(e.code==='Digit1')rob(1);if(e.code==='Digit2')rob(2);if(e.code==='Digit3')rob(3);
  if(e.code==='KeyV'){ // bolt cycle feel anywhere near office
   boltUntil=performance.now()+850;notify('🔩 Bolt cycle — lift · back · forward · lock');}
 });
 addEventListener('pointerdown',()=>{if(!near())return;flashUntil=performance.now()+90;boltUntil=performance.now()+850;hitAt=performance.now();
  papers.forEach(p=>p.userData.kick=1); if(state==='idle'&&Math.random()<.7)surrender();});
 let last=performance.now();
 (function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(mixer)mixer.update(dt);
  const t=now/1000;
  if(clerk){const up=state==='surrender'?1:0;arms.forEach((a,i)=>{a.rotation.z+=(((i%2?2.55:-2.55)*up)-a.rotation.z)*Math.min(1,dt*7)});
   const stagger=now-hitAt<450?Math.sin((now-hitAt)/450*Math.PI)*.28:0;clerk.rotation.x=stagger;clerk.position.y=Math.abs(Math.sin(t*2))*.015;}
  ghost.position.y=1.5+Math.sin(t*2.2)*.22;ghost.rotation.y=t*.8;ghostCore.scale.setScalar(1+Math.sin(t*5)*.18);
  papers.forEach(p=>{if(p.userData.kick){p.position.y=p.userData.base+Math.sin(Math.min(1,(now-hitAt)/700)*Math.PI)*(.25+Math.random()*.4);p.rotation.z+=dt*3;if(now-hitAt>750){p.userData.kick=0;p.position.y=p.userData.base}}});
  flash.intensity=now<flashUntil?28:0;
  if(near()){pill.style.display='block';pill.innerHTML=state==='surrender'?'🙌 SURRENDERED — <b>1</b> cash · <b>2</b> plushie · <b>3</b> let go':(now<boltUntil?'🔩 BOLT CYCLE…':'🏢 LEDGER OFFICE — <b>G</b> surrender/rob · <b>V</b> bolt cycle · click fire')}
  else pill.style.display='none';
 })(last);
 const api={group:root,surrender,rob,audit:()=>({state,robbed,clerkLoaded:!!clerk,armBones:arms.length,papers:papers.length,ghostVisible:ghost.visible,keys:'G surrender, 1/2/3 rob choices, V bolt, click muzzle/hit',place:'Receipts Ledger Office (38,18) enterable doorway'})};
 window.__officeRaid=api;return api;
}
