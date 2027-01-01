// graphics-keywords-dec31.js — Pope uploaded 3 reference videos Dec31 8:29PM.
// Original Pink Cloud implementation of techniques, no Star Wars/Roblox IP:
// kitbashing + procedural greebles, procedural planets, HDR-style emissive
// bloom sprites, volumetric puffs/shafts, boid soul-drones, anamorphic flares.
// F8 toggles. Hero gantry near Soul & Steel + Soul Runner over Soul Home void.
export function installGraphicsKeywords({THREE,scene,camera,player,renderer}={}){
 if(!THREE||!scene) return null;
 const root=new THREE.Group(); root.name='graphics-keywords-dec31'; scene.add(root);
 const rand=(s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296})(222222);
 // Canvas PBR-ish maps (Poly Haven lesson: albedo+roughness variation, CC0 source next)
 function canvasTex(draw){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
 const albedo=canvasTex(g=>{g.fillStyle='#8a8f98';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${40+rand()*80},${45+rand()*80},${55+rand()*80},.35)`;g.fillRect(rand()*256,rand()*256,2+rand()*8,1+rand()*3)}g.strokeStyle='rgba(20,22,28,.65)';for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,256);g.stroke();g.beginPath();g.moveTo(0,i*64);g.lineTo(256,i*64);g.stroke()}});
 const rough=canvasTex(g=>{g.fillStyle='#b8b8b8';g.fillRect(0,0,256,256);for(let i=0;i<1800;i++){const v=90+rand()*140;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(rand()*256,rand()*256,3+rand()*12,2+rand()*5)}});
 const hull=new THREE.MeshStandardMaterial({map:albedo,roughnessMap:rough,roughness:.72,metalness:.55});
 const dark=new THREE.MeshStandardMaterial({color:0x232733,roughness:.6,metalness:.65});
 const pink=new THREE.MeshStandardMaterial({color:0xff5fa2,emissive:0xff2e88,emissiveIntensity:2.4,roughness:.35});
 const teal=new THREE.MeshStandardMaterial({color:0x19e6d2,emissive:0x00c9b7,emissiveIntensity:2.0,roughness:.35});
 const gold=new THREE.MeshStandardMaterial({color:0xffc65c,emissive:0xff9d00,emissiveIntensity:1.6,roughness:.4,metalness:.4});
 function box(parent,w,h,d,x,y,z,mat=hull,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.z=rz;parent.add(m);return m}
 function cyl(parent,r1,r2,h,x,y,z,mat=hull,rx=0,rz=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,14),mat);m.position.set(x,y,z);m.rotation.set(rx,0,rz);parent.add(m);return m}
 // Kitbashed original Soul Runner: asymmetric plushie hauler, cargo pods, crane
 const ship=new THREE.Group(); ship.name='soul-runner-kitbash'; ship.position.set(-218,34,-288); root.add(ship);
 box(ship,16,3.2,4.6,0,0,0); box(ship,5,2.4,3.6,9.5,.3,0); box(ship,3.2,1.6,2.6,13,.8,0,dark);
 cyl(ship,1.15,1.35,5,-7,0,2.7,dark,0,Math.PI/2); cyl(ship,1.15,1.35,5,-7,0,-2.7,dark,0,Math.PI/2);
 box(ship,6,.5,7.5,-1,2.1,0,pink); box(ship,4.5,2.2,2.2,1,-2.5,2.8,teal); box(ship,4.5,2.2,2.2,1,-2.5,-2.8,gold);
 cyl(ship,.18,.18,7,4,4.2,0,dark,0,.7); box(ship,1.4,1.4,1.4,6.2,6.6,0,pink);
 // Procedural greebles: instanced panels/pipes/vents on ship + hero gantry
 const greebleGeo=new THREE.BoxGeometry(1,1,1);
 const greebles=new THREE.InstancedMesh(greebleGeo,hull,220); greebles.name='procedural-greebles';
 const dummy=new THREE.Object3D(); let gi=0;
 for(let i=0;i<220;i++){dummy.position.set(-8+rand()*18,-1.8+rand()*3.8,(rand()<.5?-1:1)*(2.35+rand()*.25));dummy.scale.set(.25+rand()*1.4,.12+rand()*.55,.12+rand()*.5);dummy.rotation.set(0,0,(rand()-.5)*.12);dummy.updateMatrix();greebles.setMatrixAt(gi++,dummy.matrix)}
 ship.add(greebles);
 // Hero-block gantry / dock arch near Soul & Steel (21,33), proportioned 3.2m stories
 const gantry=new THREE.Group(); gantry.position.set(21,0,18); gantry.name='hero-greeble-gantry'; root.add(gantry);
 box(gantry,1.2,12.8,1.2,-6,6.4,0);box(gantry,1.2,12.8,1.2,6,6.4,0);box(gantry,14,1.4,1.6,0,13.2,0);box(gantry,10,.35,.35,0,11.4,.9,pink);box(gantry,10,.35,.35,0,11.4,-.9,teal);
 const gantryGreebles=new THREE.InstancedMesh(greebleGeo,hull,200);gantry.add(gantryGreebles);
 for(let i=0;i<200;i++){dummy.position.set(-6.8+rand()*13.6,rand()*13.8,(rand()<.5?-1:1)*(.75+rand()*.3));dummy.scale.set(.2+rand()*1.1,.12+rand()*.7,.12+rand()*.45);dummy.rotation.set(0,0,0);dummy.updateMatrix();gantryGreebles.setMatrixAt(i,dummy.matrix);gi++}
 gantryGreebles.instanceMatrix.needsUpdate=true; greebles.instanceMatrix.needsUpdate=true;
 // Procedural planets: shader bands/noise + ring, distant void sky (additive, sky untouched)
 const planetMat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:`varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vP;varying vec3 vN;uniform float uTime;float h(vec3 p){return fract(sin(dot(p,vec3(12.989,78.233,37.719)))*43758.545);}void main(){float bands=.5+.5*sin(vP.y*.22+h(floor(vP*.7))*2.);vec3 col=mix(vec3(.95,.55,.72),vec3(.35,.85,.82),bands);col=mix(col,vec3(1.,.82,.55),smoothstep(.65,.95,h(floor(vP*1.7))));float fres=pow(1.-abs(vN.z),2.);gl_FragColor=vec4(col+fres*vec3(.35,.65,.8),1.);}`});
 const planet=new THREE.Mesh(new THREE.SphereGeometry(90,40,28),planetMat); planet.position.set(-520,260,-760); root.add(planet);
 const ring=new THREE.Mesh(new THREE.RingGeometry(118,185,72),new THREE.MeshBasicMaterial({color:0xffc7dd,transparent:true,opacity:.38,side:THREE.DoubleSide,depthWrite:false}));
 ring.position.copy(planet.position); ring.rotation.set(1.15,0,.35); root.add(ring);
 const moon=new THREE.Mesh(new THREE.SphereGeometry(34,28,20),planetMat); moon.position.set(420,210,-680); root.add(moon);
 // HDR bloom + anamorphic flare sprites (additive; no composer swap)
 function glowTex(){return canvasTex(g=>{const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,180,220,.75)');r.addColorStop(1,'rgba(255,80,170,0)');g.fillStyle=r;g.fillRect(0,0,256,256)})}
 const glow=glowTex(); const flares=[];
 function addGlow(parent,x,y,z,sx,sy,color=0xffffff){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);sp.scale.set(sx,sy,1);parent.add(sp);flares.push(sp);return sp}
 addGlow(ship,-10,0,2.7,7,2.2,0x9ffcf2);addGlow(ship,-10,0,-2.7,7,2.2,0xffb7d5);addGlow(ship,13,.8,0,18,1.1,0x7dd7ff); // anamorphic streak
 addGlow(gantry,0,13.2,0,20,1.4,0xff8fc0);addGlow(root,-520,260,-700,260,18,0x9fdcff);
 // Volumetric puffs + shafts
 const puffs=[];
 const puffMat=new THREE.MeshBasicMaterial({color:0xffd7e8,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending});
 for(let i=0;i<36;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(1.2+rand()*2.6,12,10),puffMat);p.position.set(-230+rand()*28,28+rand()*14,-300+rand()*28);p.userData.ph=rand()*9;root.add(p);puffs.push(p)}
 for(let i=0;i<8;i++){const shaft=new THREE.Mesh(new THREE.ConeGeometry(2.2,16,18,1,true),new THREE.MeshBasicMaterial({color:i%2?0x66ffe9:0xff7ab8,transparent:true,opacity:.10,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));shaft.position.set(15+i*1.7,7,18);shaft.rotation.z=.18;root.add(shaft);puffs.push(shaft)}
 // Boids: soul drones, instanced, separation/alignment/cohesion around ship
 const N=48,boids=new THREE.InstancedMesh(new THREE.ConeGeometry(.32,1.15,7),teal,N);boids.name='soul-drone-boids';root.add(boids);
 const B=Array.from({length:N},()=>({p:new THREE.Vector3(-218+(rand()-.5)*70,34+(rand()-.5)*24,-288+(rand()-.5)*70),v:new THREE.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize().multiplyScalar(7)}));
 const center=new THREE.Vector3(-218,34,-288),tmp=new THREE.Vector3(),avg=new THREE.Vector3(),coh=new THREE.Vector3(),sep=new THREE.Vector3();
 let enabled=true,intensity=1,last=performance.now(),frames=0;
 function tick(now){requestAnimationFrame(tick);if(!enabled)return;const dt=Math.min(.05,(now-last)/1000);last=now;frames++;
  ship.position.y=34+Math.sin(now*.00045)*1.4;ship.rotation.y=Math.sin(now*.00018)*.16;planetMat.uniforms.uTime.value=now/1000;planet.rotation.y+=dt*.01;moon.rotation.y-=dt*.015;
  for(const p of puffs){p.position.y+=Math.sin(now*.001+p.userData.ph)*dt*.35;p.material.opacity=.10+.06*Math.sin(now*.0013+p.userData.ph)}
  for(let i=0;i<N;i++){const b=B[i];avg.set(0,0,0);coh.set(0,0,0);sep.set(0,0,0);let n=0;
   for(let j=0;j<N;j++){if(i===j)continue;const d=b.p.distanceTo(B[j].p);if(d<16){avg.add(B[j].v);coh.add(B[j].p);n++;if(d<4)sep.add(tmp.copy(b.p).sub(B[j].p).divideScalar(Math.max(d,.1)))}}
   if(n){avg.divideScalar(n);coh.divideScalar(n);b.v.add(tmp.copy(avg).sub(b.v).multiplyScalar(dt*.55));b.v.add(tmp.copy(coh).sub(b.p).multiplyScalar(dt*.025));b.v.add(sep.multiplyScalar(dt*2.2))}
   b.v.add(tmp.copy(center).sub(b.p).multiplyScalar(dt*.018));b.v.clampLength(5,11);b.p.addScaledVector(b.v,dt);
   dummy.position.copy(b.p);dummy.lookAt(tmp.copy(b.p).add(b.v));dummy.rotateX(Math.PI/2);dummy.scale.setScalar(1);dummy.updateMatrix();boids.setMatrixAt(i,dummy.matrix)}
  boids.instanceMatrix.needsUpdate=true;
  const pp=player&&player.position; if(pp){const nearHero=Math.hypot(pp.x-21,pp.z-18)<260,nearVoid=Math.hypot(pp.x+218,pp.z+288)<420;gantry.visible=nearHero;ship.visible=boids.visible=nearVoid;planet.visible=ring.visible=moon.visible=true}
 }
 requestAnimationFrame(tick);
 addEventListener('keydown',e=>{if(e.code==='F8'){enabled=!enabled;root.visible=enabled;window.__pinkNotify&&window.__pinkNotify('Graphics keywords '+(enabled?'ON':'OFF'))}});
 const api={group:root,ship,gantry,boids,planet,audit:()=>({enabled,greebles:gi,boids:N,puffs:puffs.length,flares:flares.length,planets:2,drawCallsApprox:28,keys:'F8 toggle',note:'original Soul Runner/gantry; no Star Wars/Roblox IP; HDR via emissive+additive sprites, no composer swap'}),dispose(){scene.remove(root)}};
 window.__graphicsKeywords=api; return api;
}
