// living-workers-dec31.js — Pope Dec 31 ~8:09 PM: "way more rigging...
// plastic and fake... characters actually moving... no peasants and peons
// collecting resources. You don't see nobody building nothing."
// Truth before: warcraft workers were floating wisp spheres; crowd GLBs
// strolled a sine lane with no task. This: 12 RIGGED GLB people (CC0
// kayquer low-poly, 19 joints, Mao_D/Mao_E hand bones) with visible jobs:
//  HARVESTERS walk to plushie node -> chop (empurrar push clip + axe in
//    hand bone swinging) -> carry pink bundle in hands -> Soul Home drop
//    (+2 floater) -> repeat. Warcraft peasant loop, original names.
//  BUILDERS hammer a scaffold frame that visibly rises plank by plank;
//    when a real __warcraft building is under construction they relocate
//    and hammer THAT. One carries planks from Soul Home to the site.
//  MARKET hands carry crates stall-to-stall on Market Row; a vendor
//    points/waves (apontar/acenar clips) behind the row.
// Clips in pack: andar walk, correr run, empurrar push, apontar point,
// acenar wave, parado idle. NO chop/hammer clip exists — tool-in-hand
// swing over empurrar is labeled procedural, not sold as a clip.
// Every body normalized exactly 1.78m, feet grounded. Lazy stagger load
// after playable, never upfront. Engine tick; zoom untouched.
export function installLivingWorkers({THREE,scene,player}={}){
  if(!THREE||!scene||window.__livingWorkers) return window.__livingWorkers||{audit:()=>({error:'no scene'})};
  const TARGET=1.78;
  const HOME={x:0,z:14};
  const NODES=[[-16,20],[16,22],[-20,44],[20,46],[-14,-8],[18,-14],[0,64],[-26,32]];
  const CREW=[
    {id:'farmer_bento',role:'harvest',node:0},
    {id:'crowd_worker_man_light_blue_shirt',role:'harvest',node:1},
    {id:'crowd_marshal_man_orange_vest',role:'harvest',node:6},
    {id:'rally_driver_man_03',role:'harvest',node:3},
    {id:'crowd_mechanic_man_navy_overalls',role:'build'},
    {id:'crowd_mechanic_woman_orange_overalls',role:'build'},
    {id:'head_mechanic_dito',role:'planks'},
    {id:'crowd_spectator_man_red_shirt_cap',role:'market',stall:-24},
    {id:'crowd_spectator_woman_pink_tshirt',role:'market',stall:8},
    {id:'crowd_spectator_man_white_tshirt_beard',role:'market',stall:32},
    {id:'team_boss_rosa',role:'vendor',stall:-8},
    {id:'mentor_zelia',role:'vendor',stall:20},
    {id:'rival_driver_breno',role:'rival-harvest',node:4},
    {id:'rival_team_owner_augusto',role:'rival-harvest',node:5},
    {id:'crowd_spectator_man_gray_jacket',role:'rival-build'},
    {id:'crowd_spectator_old_man_straw_hat',role:'rival-market',stall:-14},
  ];
  const RIVAL_HOME={x:0,z:-60};
  const SOURCE={pack:'kayquer/low-poly-characters-rigged-animated',license:'CC0-1.0',sketchfab:false,
    joints:19,clips:['andar','correr','empurrar','apontar','acenar','parado'],hands:['Mao_D','Mao_E']};
  const assetBase=new URL('../assets/',import.meta.url).href;
  const group=new THREE.Group();group.name='living-workers';scene.add(group);
  const workers=[];let loaded=0,failed=0,delivered=0,rivalDelivered=0,builtCycles=0,framePaid=false;
  const economy={plushCredited:0,rivalPlushCredited:0,cashEarned:0,cashSpent:0,plushSpent:0,marketSales:0,prosperity:{pink:0,market:0,'war-row':0}};
  function prosperity(id,amt){try{const E=window.__cplEmpire&&window.__cplEmpire.core;const d=E&&E.districts&&E.districts.get(id);if(d){d.prosperity=Math.max(0,Math.min(100,d.prosperity+amt));economy.prosperity[id]=+(economy.prosperity[id]+amt).toFixed(3);}}catch(e){}}
  function earn(n){try{const w=window.__cplWallet;if(w&&w.add){w.add(n);economy.cashEarned+=n;}}catch(e){}}
  function payFrame(){if(framePaid)return true;const wc=window.__warcraft,w=window.__cplWallet;if(!wc||!w||w.get()<30||!wc.spendPlush||!wc.spendPlush(5))return false;w.spend?w.spend(30):w.add(-30);economy.cashSpent+=30;economy.plushSpent+=5;framePaid=true;if(window.__pinkNotify)window.__pinkNotify('🔨 Crew frame paid: $30 + 5🧸 from Soul Home stock.','build','Crew');return true;}
  const box=new THREE.Box3(),size=new THREE.Vector3();
  const mat=(c,e=.3)=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.15,emissive:c,emissiveIntensity:e});

  // --- scaffold construction site (builders' default job) ---
  const site={x:12,z:6,progress:0};
  const scaffold=new THREE.Group();scaffold.position.set(site.x,0,site.z);group.add(scaffold);
  const planks=[];
  { // corner posts + rising plank walls, contract scale: 7.2m house, 3.2m story
    const postG=new THREE.BoxGeometry(.18,3.2,.18),postM=mat(0x8a5a33,.05);
    [[-3.6,-3.6],[3.6,-3.6],[-3.6,3.6],[3.6,3.6]].forEach(([x,z])=>{
      const p=new THREE.Mesh(postG,postM);p.position.set(x,1.6,z);p.castShadow=true;scaffold.add(p);});
    const plankG=new THREE.BoxGeometry(7.2,.32,.12);
    for(let lvl=0;lvl<9;lvl++)for(let side=0;side<4;side++){
      const m=new THREE.Mesh(plankG,mat(side%2?0xff9fd0:0xffd23f,.25));
      const y=.35+lvl*.34;
      if(side===0)m.position.set(0,y,-3.6);else if(side===1)m.position.set(0,y,3.6);
      else if(side===2){m.position.set(-3.6,y,0);m.rotation.y=Math.PI/2;}
      else{m.position.set(3.6,y,0);m.rotation.y=Math.PI/2;}
      m.castShadow=true;m.visible=false;scaffold.add(m);planks.push(m);}
    const cv=document.createElement('canvas');cv.width=512;cv.height=80;
    const g=cv.getContext('2d');g.fillStyle='rgba(10,4,18,.85)';g.fillRect(0,0,512,80);
    g.font='900 40px system-ui';g.textAlign='center';g.fillStyle='#ffd23f';
    g.fillText('🔨 BUILDING — CREW AT WORK',256,54);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));
    sp.scale.set(7,1.1,1);sp.position.y=4.6;scaffold.add(sp);
  }
  function drawScaffold(){
    const n=Math.floor(site.progress*planks.length);
    planks.forEach((p,i)=>p.visible=i<n);
  }

  function label(text,color){
    const cv=document.createElement('canvas');cv.width=384;cv.height=72;
    const g=cv.getContext('2d');g.fillStyle='rgba(10,4,18,.78)';
    g.beginPath();g.roundRect(6,6,372,60,28);g.fill();
    g.font='900 34px system-ui';g.textAlign='center';g.fillStyle=color;
    g.fillText(text,192,50);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));
    sp.scale.set(2.6,.49,1);sp.position.y=2.25;return sp;
  }
  function tool(kind){
    const g=new THREE.Group();
    if(kind==='axe'||kind==='hammer'){
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.75,7),mat(0x8a5a33,.05));
      handle.position.y=.3;g.add(handle);
      const head=new THREE.Mesh(new THREE.BoxGeometry(kind==='axe'?.34:.26,.16,.07),mat(0xb8c4d4,.35));
      head.position.set(.13,.62,0);g.add(head);
    }else if(kind==='bundle'){
      const b=new THREE.Mesh(new THREE.SphereGeometry(.34,11,9),mat(0xff7ac2,.7));
      b.scale.y=.8;g.add(b);
      const ear=new THREE.Mesh(new THREE.ConeGeometry(.12,.3,7),mat(0xff3df0,.7));
      ear.position.set(.18,.32,0);g.add(ear);
    }else if(kind==='crate'||kind==='plank'){
      const c=new THREE.Mesh(new THREE.BoxGeometry(.62,.44,.44),mat(kind==='crate'?0xc98a4b:0xa8743c,.12));
      g.add(c);
      const band=new THREE.Mesh(new THREE.BoxGeometry(.64,.1,.46),mat(0xff3df0,.45));
      g.add(band);
    }
    g.traverse(o=>{o.castShadow=true;});
    return g;
  }
  function normalize(root,id){
    box.setFromObject(root);box.getSize(size);
    const h=size.y;if(!isFinite(h)||h<=0)return;
    root.scale.multiplyScalar(TARGET/h);
    box.setFromObject(root);root.position.y-=box.min.y;
    root.userData.__rigNormalized={from:+h.toFixed(2),to:TARGET,rigId:id};
  }
  const CLIP={walk:/andar/i,run:/correr/i,idle:/parado/i,push:/empurrar/i,point:/apontar/i,wave:/acenar/i};
  function play(w,name){
    if(w.current===name)return;w.current=name;
    const clip=w.clips[name]||w.clips.idle;if(!clip)return;
    const a=w.mixer.clipAction(clip);
    w.mixer.stopAllAction();a.reset().fadeIn(.18).play();
  }
  async function loadOne(i){
    const spec=CREW[i];
    try{
      const m=await import('three/addons/loaders/GLTFLoader.js');
      const gltf=await new m.GLTFLoader().loadAsync(assetBase+'rigs/'+spec.id+'.glb');
      const root=gltf.scene;root.name='living-worker-'+spec.id;
      const start=spec.role.startsWith('rival')?[RIVAL_HOME.x+(i%3-1)*3,RIVAL_HOME.z+4]
        :spec.role==='harvest'?[HOME.x+(i-2)*2,HOME.z+3]
        :spec.role==='market'||spec.role==='vendor'?[spec.stall,41]
        :[site.x-5+i,site.z+5];
      root.position.set(start[0],0,start[1]);
      normalize(root,spec.id);group.add(root);
      const mixer=new THREE.AnimationMixer(root);
      const clips={};
      for(const[k,re]of Object.entries(CLIP))clips[k]=gltf.animations.find(a=>re.test(a.name));
      // tools + carry in the real hand bones
      let handR=null,handL=null;
      root.traverse(o=>{if(o.name==='Mao_D')handR=o;if(o.name==='Mao_E')handL=o;});
      const inv=1/(root.scale.x||1);
      const axe=tool('axe'),hammer=tool('hammer'),bundle=tool('bundle'),crate=tool('crate');
      [axe,hammer,bundle,crate].forEach(t=>{t.scale.setScalar(inv);t.visible=false;});
      if(handR){handR.add(axe);handR.add(hammer);}
      if(handL){handL.add(bundle);handL.add(crate);bundle.position.set(.1,0,0);crate.position.set(.1,0,0);}
      const tag=spec.role==='harvest'?'🧸 HARVEST':spec.role==='build'?'🔨 BUILDER'
        :spec.role==='planks'?'🪵 PLANKS':spec.role==='market'?'📦 MARKET':spec.role==='vendor'?'🛍️ VENDOR'
        :spec.role==='rival-harvest'?'🧾 RECEIPTS HARVEST':spec.role==='rival-build'?'🧾 RECEIPTS BUILDER':'🧾 RECEIPTS MARKET';
      root.add(label(tag,spec.role==='harvest'?'#ffb3e6':'#ffd23f'));
      const w={...spec,root,mixer,clips,current:'',state:'init',t:Math.random()*2,
        x:start[0],z:start[1],tx:start[0],tz:start[1],speed:2.6+(i%4)*.35,
        axe,hammer,bundle,crate,phase:i*1.37,deliveries:0};
      workers.push(w);loaded++;
      play(w,'idle');
    }catch(e){failed++;console.warn('living-workers',spec.id,e&&e.message);}
  }
  function start(){
    let i=0;
    const next=()=>{if(i>=CREW.length)return;loadOne(i++).then(()=>setTimeout(next,650));};
    const wait=setInterval(()=>{if(window.__playableApp){clearInterval(wait);
      if(window.requestIdleCallback)requestIdleCallback(next,{timeout:4000});else setTimeout(next,1200);}},700);
    setTimeout(()=>{clearInterval(wait);next();},20000);
  }
  // builders relocate to a real warcraft building under construction
  function buildTarget(){
    try{
      const s=window.__warcraft&&window.__warcraft.state&&window.__warcraft.state();
      const b=s&&s.buildings&&s.buildings.find(b=>!b.done);
      if(b)return{x:b.x,z:b.z,real:true};
    }catch(e){}
    return{x:site.x,z:site.z,real:false};
  }
  function goTo(w,x,z,clip='walk'){w.tx=x;w.tz=z;play(w,clip);}
  function arrived(w,r=1.6){return Math.hypot(w.tx-w.x,w.tz-w.z)<r;}
  let time=0;
  function step(dt){
    if(!dt||dt>0.5)dt=0.016;time+=dt;
    const bt=buildTarget();
    let hammering=0;
    for(const w of workers){
      w.mixer.update(dt);
      // --- task state machines (visible jobs, not sine strolls) ---
      if(w.role==='harvest'||w.role==='rival-harvest'){
        const node=NODES[w.node%NODES.length];
        if(w.state==='init'||w.state==='toNode'){w.state='toNode';goTo(w,node[0]+1.8,node[1]+1.2);
          if(arrived(w)){w.state='chop';w.t=3;}}
        else if(w.state==='chop'){play(w,'push');w.axe.visible=true;
          w.axe.rotation.z=Math.sin(time*7+w.phase)*1.15-.4; // procedural swing, honest
          w.root.rotation.y=Math.atan2(node[0]-w.x,node[1]-w.z);
          w.t-=dt;if(w.t<=0){w.state='return';w.axe.visible=false;w.bundle.visible=true;}}
        else if(w.state==='return'){const h=w.role==='rival-harvest'?RIVAL_HOME:HOME;goTo(w,h.x+(w.node%3-1)*2.4,h.z+2.5);
          if(arrived(w,2)){w.state='drop';w.t=.8;play(w,'idle');}}
        else if(w.state==='drop'){w.t-=dt;
          if(w.t<=0){w.bundle.visible=false;w.deliveries++;
            const rival=w.role==='rival-harvest',wc=window.__warcraft;
            const amt=rival?2:2*((wc&&wc.harvestRate&&wc.harvestRate())||1);
            if(wc&&wc.addPlush)wc.addPlush(amt,rival);
            if(rival){rivalDelivered++;economy.rivalPlushCredited+=amt;prosperity('war-row',.05);}
            else{delivered++;economy.plushCredited+=amt;prosperity('pink',.04);
              if(delivered%6===0){earn(12);prosperity('market',.12);}}
            w.node=(w.node+3)%NODES.length;w.state='toNode';
            if(!rival&&delivered%6===0&&window.__pinkNotify)
              window.__pinkNotify('🧸 Crew delivered '+delivered+' bundles: +'+economy.plushCredited+'🧸 stock, workshop sale +$12, Pink prosperity up.','build','Crew');}}
      }else if(w.role==='build'||w.role==='rival-build'){
        const side=w.id.includes('woman')?1:-1;const myBt=w.role==='rival-build'?{x:RIVAL_HOME.x+8,z:RIVAL_HOME.z,real:true}:bt;
        if(w.state!=='hammer'){w.state='toSite';goTo(w,myBt.x+side*4.4,myBt.z+2.2);
          if(arrived(w))w.state='hammer';}
        else{play(w,'push');w.hammer.visible=true;if(w.role==='build')hammering++;
          w.hammer.rotation.z=Math.sin(time*8+w.phase)*1.25-.5;
          w.root.rotation.y=Math.atan2(myBt.x-w.x,myBt.z-w.z);
          if(Math.hypot(myBt.x-w.x,myBt.z-w.z)>7)w.state='toSite';}
      }else if(w.role==='planks'){
        if(w.state==='init'||w.state==='toHome'){w.state='toHome';goTo(w,HOME.x-3,HOME.z+3);
          if(arrived(w)){w.state='load';w.t=1;play(w,'push');}}
        else if(w.state==='load'){w.t-=dt;if(w.t<=0){w.crate.visible=true;w.state='toSite';}}
        else if(w.state==='toSite'){goTo(w,bt.x-4.6,bt.z-2);
          if(arrived(w)){w.state='unload';w.t=1;play(w,'push');}}
        else if(w.state==='unload'){w.t-=dt;if(w.t<=0){w.crate.visible=false;w.state='toHome';}}
      }else if(w.role==='market'||w.role==='rival-market'){
        const a=w.stall,b=w.stall>0?w.stall-26:w.stall+26;
        if(w.state==='init'||w.state==='toA'){w.state='toA';goTo(w,a,41.5);
          if(arrived(w)){w.state='load';w.t=1.2;play(w,'push');}}
        else if(w.state==='load'){w.t-=dt;if(w.t<=0){w.crate.visible=true;w.state='toB';}}
        else if(w.state==='toB'){goTo(w,b,41.5);
          if(arrived(w)){w.state='unload';w.t=1.2;play(w,'push');}}
        else if(w.state==='unload'){w.t-=dt;if(w.t<=0){w.crate.visible=false;w.state='toA';if(w.role==='market'){earn(6);economy.marketSales++;prosperity('market',.06);}else prosperity('war-row',.04);}}
      }else if(w.role==='vendor'){
        w.root.position.set(w.stall,0,39.6);
        w.root.rotation.y=Math.PI; // face Market Row shoppers
        w.t-=dt;
        if(w.t<=0){w.t=3.5+Math.random()*3;
          play(w,Math.random()<.6?'point':'wave');}
        continue;
      }
      // --- locomotion toward target (walk clip, feet on ground) ---
      const dx=w.tx-w.x,dz=w.tz-w.z,dist=Math.hypot(dx,dz);
      const moving=dist>0.25&&['toNode','return','toSite','toHome','toA','toB'].includes(w.state);
      if(moving){
        const sp=w.speed*dt;
        w.x+=dx/dist*Math.min(sp,dist);w.z+=dz/dist*Math.min(sp,dist);
        w.root.rotation.y=Math.atan2(dx,dz);
        if(w.current!=='walk')play(w,'walk');
      }
      w.root.position.set(w.x,0,w.z);
    }
    // scaffold rises only while builders actually hammer it
    if(hammering&&!bt.real&&payFrame()){
      site.progress+=dt*hammering/55;
      if(site.progress>=1){site.progress=0;builtCycles++;framePaid=false;prosperity('pink',1.5);prosperity('market',.5);
        if(window.__pinkNotify)window.__pinkNotify('🏠 Crew finished a frame — starting the next one. Place a real building with B and they will hammer that instead.','build','Crew');}
      drawScaffold();
    }
  }
  drawScaffold();
  if(window.__cplEngine&&window.__cplEngine.loop&&window.__cplEngine.loop.register)
    window.__cplEngine.loop.register('living-workers',step);
  else{let last=performance.now();
    (function loop(now){requestAnimationFrame(loop);
      const dt=Math.min(.05,(now-last)/1000);last=now;try{step(dt);}catch(e){}})(performance.now());}
  start();
  const api={crew:CREW,source:SOURCE,economy:()=>JSON.parse(JSON.stringify(economy)),audit:()=>({roster:CREW.length,loaded,failed,delivered,rivalDelivered,builtCycles,economy,source:SOURCE,
    scaffold:+site.progress.toFixed(2),
    workers:workers.map(w=>({id:w.id,role:w.role,state:w.state,clip:w.current,
      h:w.root.userData.__rigNormalized,deliveries:w.deliveries,
      at:[+w.x.toFixed(1),+w.z.toFixed(1)]}))})};
  window.__livingWorkers=api;return api;
}
export default installLivingWorkers;
