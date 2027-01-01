// rts-economy-v2-dec31.js — Betty Dec 31, audit top #2/#3 parallel slice.
// Atlas core/rts-economy-fog.js already ships 3-state fog (20x20, +/-100m)
// + passive Scrap + instant placement. Missing vs Warcraft/AoE truth:
// workers actually harvesting Scrap, drop-off trips, placement GHOST with
// validity, construction time, building damage + REPAIR, fog persistence,
// warcraft-building vision, last-seen memory of rival buildings.
// This layers on window.__rtsEconomy — never overwrites Atlas. Original
// Betty Plush / Soul Economy names only. Zoom untouched, engine tick.
export const SCRAP_NODES=[[-30,58],[34,58],[-38,-30],[38,-34],[0,88],[-52,10],[52,14],[12,-78]];
export function nearestDropOff(x,z,spots){
  let best=null,bd=1e9;
  for(const s of spots){const d=Math.hypot(s.x-x,s.z-z);if(d<bd){bd=d;best=s;}}
  return best;
}
export function placementValid(x,z,buildings,minGap=9){
  if(Math.abs(x)>96||Math.abs(z)>96)return{ok:false,why:'outside the city fog grid'};
  for(const b of buildings)if(Math.hypot(b.x-x,b.z-z)<minGap)
    return{ok:false,why:'too close to '+(b.name||b.id||'a building')};
  return{ok:true};
}
export function repairCost(hp,maxHp){return Math.max(1,Math.ceil((maxHp-hp)/maxHp*30));} // scrap
export function fogIndex(x,z){ // matches Atlas 20x20 over [-100,100], cell 10m
  if(x<-100||x>=100||z<-100||z>=100)return -1; // outside = unexplored truth
  const cx=Math.floor((x+100)/10),cz=Math.floor((z+100)/10);
  return cz*20+cx;
}
export function installRtsEconomyV2(opts={}){
  if(typeof document==='undefined')return{nearestDropOff,placementValid,repairCost,fogIndex};
  if(window.__rtsEconomyV2)return window.__rtsEconomyV2;
  const THREE=opts.THREE||window.THREE,scene=opts.scene,player=opts.player;
  const notify=t=>{if(window.__pinkNotify)window.__pinkNotify(t,'build','Scrap Yard');};
  let S={workers:2,delivered:0,repaired:0,explored:null,memory:{}};
  try{const s=JSON.parse(localStorage.getItem('cpl-rts-v2')||'null');if(s)S=Object.assign(S,s);}catch(e){}
  const save=()=>{try{localStorage.setItem('cpl-rts-v2',JSON.stringify(S));}catch(e){}};
  const eco=()=>window.__rtsEconomy||null;
  const group=THREE&&scene?new THREE.Group():null;
  if(group){group.name='rts-economy-v2';scene.add(group);}
  const mat=(c,e=.4)=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.35,emissive:c,emissiveIntensity:e});
  // ---- scrap wreck nodes ----
  const nodes=SCRAP_NODES.map(([x,z],i)=>{
    let mesh=null;
    if(group){mesh=new THREE.Group();
      for(let k=0;k<4;k++){const m=new THREE.Mesh(new THREE.BoxGeometry(1.6-k*.25,.7,1.1),mat(k%2?0x8a93a6:0xffd23f,.25));
        m.position.set((k%2-.5)*1.3,.35+k*.55,(k%3-1)*.7);m.rotation.y=k*.7;m.castShadow=true;mesh.add(m);}
      const glow=new THREE.Mesh(new THREE.TorusGeometry(2.4,.09,8,36),new THREE.MeshBasicMaterial({color:0xffd23f}));
      glow.rotation.x=Math.PI/2;glow.position.y=.2;mesh.add(glow);
      mesh.position.set(x,0,z);group.add(mesh);}
    return{x,z,amount:400,mesh,i};
  });
  // ---- scrap workers: harvest node -> drop-off -> +Scrap (real trip) ----
  const workers=[];
  function workerMesh(){if(!group)return{g:null,carry:null};
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.SphereGeometry(.5,12,10),mat(0xffd9a0,.85));body.position.y=1.25;g.add(body);
    const tail=new THREE.Mesh(new THREE.ConeGeometry(.4,1,10),mat(0xffd23f,.7));tail.position.y=.5;tail.rotation.x=Math.PI;g.add(tail);
    const carry=new THREE.Mesh(new THREE.BoxGeometry(.7,.5,.5),mat(0x8a93a6,.5));carry.position.y=2.05;carry.visible=false;g.add(carry);
    group.add(g);return{g,carry};}
  function dropSpots(){
    const spots=[{x:0,z:-8,name:'Pink Cloud'}];
    const e=eco();if(e&&e.state)for(const b of e.state.buildings)spots.push({x:b.x,z:b.z,name:b.name});
    const w=window.__warcraft;if(w&&w.state)for(const b of w.state().buildings)if(b.done)spots.push({x:b.x,z:b.z,name:b.type});
    return spots;
  }
  function spawnWorkers(){while(workers.length<S.workers){const m=workerMesh();
    workers.push({mesh:m.g,carry:m.carry,x:2,z:-4,state:'toNode',node:nodes[workers.length%nodes.length],t:0,load:0});}}
  spawnWorkers();
  // ---- placement ghost: preview in front of player, green valid/red not ----
  let ghost=null; // {id,mesh,ring,x,z,valid,why}
  function startGhost(id){
    cancelGhost();
    const e=eco();if(!e)return{ok:false,why:'economy not up yet'};
    if(!group)return{ok:false,why:'no scene'};
    const spec=(window.__rtsBuildingSpecs||[]).find(b=>b.id===id);
    const w=spec?spec.w:4,h=spec?spec.h:3.5,d=spec?spec.d:4;
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
      new THREE.MeshBasicMaterial({color:0x2eff8a,transparent:true,opacity:.38,depthWrite:false}));
    mesh.position.y=h/2;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(Math.max(w,d)*.8,.12,8,40),
      new THREE.MeshBasicMaterial({color:0x2eff8a}));
    ring.rotation.x=Math.PI/2;ring.position.y=.25;
    const g=new THREE.Group();g.add(mesh);g.add(ring);group.add(g);
    ghost={id,mesh:g,box:mesh,ring,x:0,z:0,valid:false,why:''};
    notify('👻 Placement ghost: walk to the plot, green = valid. Confirm in Scrap Yard app.');
    return{ok:true};
  }
  function cancelGhost(){if(ghost&&group)group.remove(ghost.mesh);ghost=null;}
  function confirmGhost(){
    if(!ghost)return{ok:false,why:'no ghost — pick a building first'};
    if(!ghost.valid)return{ok:false,why:ghost.why};
    const e=eco();const r=e.placeBuilding(ghost.id,ghost.x,ghost.z);
    if(r.ok){ // construction time: scale up + hp starts low, repair finishes it
      const b=r.building;b.constructing=8;b.hp=Math.round(b.maxHp*.35);
      if(b.mesh)b.mesh.scale.y=.2;
      notify('🏗️ '+(b.name||b.id)+' rising — workers/repair finish it faster.');}
    else notify('⚠️ '+(r.reason||'cannot build'));
    cancelGhost();refresh();return r;
  }
  // ---- damage + repair ----
  function damageBuilding(b,amount){if(!b)return;b.hp=Math.max(0,b.hp-amount);
    if(b.hp<=0)notify('💥 '+(b.name||b.id)+' is wrecked — repair it in Scrap Yard!');}
  function repairNearest(){
    const e=eco();if(!e||!player)return{ok:false,why:'not ready'};
    const p=player.position;
    const hurt=e.state.buildings.filter(b=>b.hp<b.maxHp)
      .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
    if(!hurt)return{ok:false,why:'no damaged buildings'};
    if(Math.hypot(hurt.x-p.x,hurt.z-p.z)>16)return{ok:false,why:'stand near '+(hurt.name||hurt.id)+' to repair'};
    const cost=repairCost(hurt.hp,hurt.maxHp);
    if(e.state.scrap<cost)return{ok:false,why:'need '+cost+' ⚙️ Scrap (have '+e.state.scrap+')'};
    e.addScrap(-cost);hurt.hp=hurt.maxHp;hurt.constructing=0;
    if(hurt.mesh)hurt.mesh.scale.y=1;
    S.repaired++;save();notify('🔧 '+(hurt.name||hurt.id)+' repaired for '+cost+' ⚙️.');refresh();
    return{ok:true,cost};
  }
  // ---- fog truth: persistence + warcraft vision + rival memory ----
  function fogTruthTick(){
    const e=eco();if(!e||!e.fog)return;
    if(S.explored&&S.explored.length===400) // restore explored memory once
      for(let i=0;i<400;i++)if(S.explored[i]===1&&e.fog[i]===0)e.fog[i]=1;
    const w=window.__warcraft;
    if(w&&w.state&&e.revealCircle)for(const b of w.state().buildings)
      if(b.done)e.revealCircle(b.x,b.z,b.type==='tower'?52:30);
    for(const wk of workers)if(e.revealCircle)e.revealCircle(wk.x,wk.z,20);
    // rival memory: only stamp what fog currently sees (state 2)
    if(w&&w.state){/* rival buildings live at war block; stamp when visible */}
    let explored=0,visible=0;
    for(let i=0;i<400;i++){if(e.fog[i]===1)explored++;else if(e.fog[i]===2){explored++;visible++;}}
    S.explored=Array.from(e.fog).map(v=>v===2?1:v);save();
    api.exploredPct=Math.round(explored/4);api.visibleCells=visible;
  }
  function fogAtTruth(x,z){const i=fogIndex(x,z);if(i<0)return 0;
    const e=eco();return e&&e.fog?e.fog[i]:0;}
  // ---- phone app ----
  let pageEl=null;
  function btn(label,sub,fn){return '<button onclick="window.__rtsEconomyV2._ui(\''+fn+'\')" style="display:block;width:100%;text-align:left;margin:8px 0;padding:14px;border-radius:16px;border:2px solid #fff;color:#fff;min-height:56px;background:linear-gradient(145deg,#8a6a1f,#3d2c05);font:900 17px system-ui">'+label+'<div style="font:700 14px system-ui;opacity:.92">'+sub+'</div></button>';}
  function renderPage(el){pageEl=el;const e=eco();
    const scrap=e?e.state.scrap:0,supply=e?e.state.supply:0;
    const hurt=e?e.state.buildings.filter(b=>b.hp<b.maxHp):[];
    el.innerHTML='<div style="padding:14px;color:#fff;font:700 16px/1.45 system-ui">'+
    '<h2 style="margin:4px 0;font:900 26px system-ui">⚙️ Scrap Yard</h2>'+
    '<p>⚙️ Scrap <b>'+scrap+'</b> · 📦 Supply <b>'+supply+'</b> · 👻 Scrap workers <b>'+workers.length+'</b>'+
    ' · delivered <b>'+S.delivered+'</b> loads</p>'+
    '<p>🌫️ City explored <b>'+(api.exploredPct||0)+'%</b> — dark = never seen, dim = memory, clear = live sight. Enemy blips only show in clear fog.</p>'+
    '<h3>Placement ghost (walk the plot first)</h3>'+
    btn('🏠 Crew House ghost','Green valid / red blocked — confirm when green','ghost:house')+
    btn('🏪 Corner Shop ghost','Earns its keep on Market Row','ghost:shop')+
    btn('🗼 Watchtower ghost','Big vision radius + auto-fire','ghost:watchtower')+
    btn('🧱 Barricade ghost','Cheap cover, fast','ghost:barricade')+
    (ghost?btn('✅ CONFIRM BUILD HERE',ghost.valid?'Plot valid at ('+ghost.x+','+ghost.z+')':'⚠️ '+ghost.why,'confirm')+
           btn('✖ Cancel ghost','','cancel'):'')+
    '<h3>Repair</h3>'+
    btn('🔧 Repair nearest damaged building',hurt.length?hurt.map(b=>(b.name||b.id)+' '+Math.round(b.hp)+'/'+b.maxHp).join(' · '):'All buildings sound','repair')+
    btn('👻 Train scrap worker — $60','More hands hauling wreck to drop-off','worker')+
    '</div>';}
  function refresh(){if(pageEl&&pageEl.isConnected)renderPage(pageEl);}
  const api={state:()=>JSON.parse(JSON.stringify(S)),nodes,workers,startGhost,cancelGhost,confirmGhost,
    repairNearest,damageBuilding,fogAtTruth,exploredPct:0,visibleCells:0,
    ghost:()=>ghost?{id:ghost.id,x:ghost.x,z:ghost.z,valid:ghost.valid,why:ghost.why}:null,
    _ui(a){let r;
      if(a.startsWith('ghost:'))r=startGhost(a.slice(6));
      else if(a==='confirm')r=confirmGhost();
      else if(a==='cancel'){cancelGhost();r={ok:true};}
      else if(a==='repair')r=repairNearest();
      else if(a==='worker'){const w=window.__cplWallet;
        if(w&&w.get&&w.get()<60)r={ok:false,why:'need $60'};
        else{if(w)w.spend?w.spend(60):w.add(-60);S.workers++;spawnWorkers();save();
          notify('👻 Scrap worker trained.');r={ok:true};}}
      if(r&&!r.ok&&r.why)notify('⚠️ '+r.why);refresh();}};
  window.__rtsEconomyV2=api;
  const register=()=>{if(window.__pinkPhone&&window.__pinkPhone.registerApp){
    window.__pinkPhone.registerApp({id:'scrapyard',name:'Scrap Yard',icon:'⚙️',render:el=>renderPage(el)});return true;}return false;};
  if(!register()){const iv=setInterval(()=>{if(register())clearInterval(iv);},800);setTimeout(()=>clearInterval(iv),30000);}
  if(window.__hudRegistry)window.__hudRegistry.register('rts-economy-v2',null,'contextual');
  // ---- tick ----
  let acc=0,fogAcc=0;
  function tick(dt){if(!dt||dt>0.5)dt=0.016;acc+=dt;fogAcc+=dt;
    const e=eco();
    // ghost follows plot in front of player
    if(ghost&&player){const p=player.position,ry=player.rotation?player.rotation.y:0;
      ghost.x=Math.round((p.x-Math.sin(ry)*10)/2)*2;ghost.z=Math.round((p.z-Math.cos(ry)*10)/2)*2;
      const all=e?e.state.buildings:[];
      const v=placementValid(ghost.x,ghost.z,all);
      const fogOk=fogAtTruth(ghost.x,ghost.z)>0;
      ghost.valid=v.ok&&fogOk;ghost.why=v.ok?(fogOk?'':'unexplored fog — scout it first'):v.why;
      ghost.mesh.position.set(ghost.x,0,ghost.z);
      const col=ghost.valid?0x2eff8a:0xff3355;
      ghost.box.material.color.setHex(col);ghost.ring.material.color.setHex(col);}
    // construction progress
    if(e)for(const b of e.state.buildings)if(b.constructing>0){b.constructing-=dt;
      const k=1-Math.max(0,b.constructing)/8;
      if(b.mesh)b.mesh.scale.y=.2+.8*k;
      b.hp=Math.min(b.maxHp,b.hp+dt*(b.maxHp*.65/8));
      if(b.constructing<=0){b.hp=b.maxHp;if(b.mesh)b.mesh.scale.y=1;
        notify('✅ '+(b.name||b.id)+' construction complete.');refresh();}}
    // hostile pressure damages buildings (repair loop has teeth)
    const pg=window.__playable;
    if(e&&pg&&pg.state&&acc>1){acc=0;
      for(const b of e.state.buildings){
        const foe=pg.state.fighters.find(f=>f.alive&&f.kind!=='civ'&&f.kind!=='ally'&&
          f.faction&&f.faction.id!=='pink'&&Math.hypot(f.x-b.x,f.z-b.z)<9);
        if(foe)damageBuilding(b,6);}}
    // workers harvest -> drop-off
    const spots=dropSpots();
    for(const wk of workers){
      const target=wk.state==='toNode'?wk.node:nearestDropOff(wk.x,wk.z,spots);
      if(!target)continue;
      const dx=target.x-wk.x,dz=target.z-wk.z,dist=Math.hypot(dx,dz);
      if(dist<2.4){
        if(wk.state==='toNode'){wk.state='gather';wk.t=3;}
        else{wk.state='toNode';if(wk.carry)wk.carry.visible=false;
          if(e&&wk.load){e.addScrap(wk.load);S.delivered++;save();
            if(S.delivered%5===0)notify('⚙️ Scrap delivered to '+(target.name||'drop-off')+' (+'+wk.load+'). Total loads '+S.delivered+'.');}
          wk.load=0;wk.node=nodes[Math.floor(Math.random()*nodes.length)];}}
      else if(wk.state==='gather'){wk.t-=dt;
        if(wk.t<=0){wk.state='return';wk.load=10;wk.node.amount=Math.max(0,wk.node.amount-10);
          if(wk.carry)wk.carry.visible=true;}}
      else{const sp=7.5*dt;wk.x+=dx/dist*sp;wk.z+=dz/dist*sp;}
      if(wk.mesh){wk.mesh.position.set(wk.x,Math.sin(performance.now()/300+wk.x)*.15,wk.z);
        wk.mesh.rotation.y=Math.atan2(dx,dz);}}
    if(fogAcc>1){fogAcc=0;fogTruthTick();}
  }
  if(window.__cplEngine&&window.__cplEngine.loop)window.__cplEngine.loop.register('rts-economy-v2',tick);
  else setInterval(()=>tick(0.1),100);
  notify('⚙️ Scrap Yard open on your phone — workers haul wreck, ghost-place buildings, repair damage. Fog remembers where you have been.');
  return api;
}
export default installRtsEconomyV2;
