// rts-command-v2-dec31.js — Lane 5/6 FOG+MINIMAP+COMMAND, Dec 31 2026.
// Pope: dissect Warcraft every bit. Existed already (NOT duplicated):
// Atlas __rtsEconomy 3-state fog 20x20 + rts-economy-v2 fog truth/persist,
// warcraft-build (Barracks/train counts), rts-build-bar (placement),
// playable ally AI (chase <32m / follow player). Missing = all command:
// box-select, control groups, attack-move, patrol, hold, rally flag,
// idle-worker key, minimap + attack ping. This fills exactly that.
// Key law: plain A/P/S/1-5 already mean strafe/phone/back/guns, so command
// keys arm ONLY while a selection exists (capture+stopPropagation); Esc
// clears selection and hands every key back. Zoom untouched. Engine tick.
// Original Soul names only. Bible: wc-sc-lane5-fog-command.md
export const SELECT_CAP=12; // StarCraft cap (WC1=4, WC2=9, SC=12)
export const VISION={worker:20,ally:28,building:30,tower:52}; // metres; SC sight tiles 7/7/9/10 -> scaled
export function boxSelect(units,rect){ // rect in screen px {x0,y0,x1,y1}, units carry _sx,_sy
  const x0=Math.min(rect.x0,rect.x1),x1=Math.max(rect.x0,rect.x1);
  const y0=Math.min(rect.y0,rect.y1),y1=Math.max(rect.y0,rect.y1);
  return units.filter(u=>u.alive!==false&&u._sx>=x0&&u._sx<=x1&&u._sy>=y0&&u._sy<=y1)
    .slice(0,SELECT_CAP);
}
export function makeOrder(type,x,z,from){ // from = unit pos for patrol anchor A
  return{type,x,z,ax:from?from.x:x,az:from?from.z:z,leg:1,done:false};
}
export function orderStep(u,dt,speed=9){ // pure steering; returns true if order finished
  const o=u.rtsOrder;if(!o)return true;
  const tx=o.type==='patrol'?(o.leg>0?o.x:o.ax):o.x;
  const tz=o.type==='patrol'?(o.leg>0?o.z:o.az):o.z;
  const dx=tx-u.x,dz=tz-u.z,d=Math.hypot(dx,dz);
  if(d<1.6){
    if(o.type==='patrol'){o.leg*=-1;return false;}
    if(o.type==='hold')return false; // hold never finishes; anchor pull below
    o.done=true;return true;
  }
  const pull=o.type==='hold'?Math.min(d,speed*dt):speed*dt;
  u.x+=dx/d*pull;u.z+=dz/d*pull;
  if(u.home){u.home[0]=tx;u.home[2]=tz;} // ally AI fallback agrees with order
  return false;
}
export function fogVisible(fog,x,z){ // Atlas 20x20 over [-100,100]; 2=live sight
  if(!fog||x<-100||x>=100||z<-100||z>=100)return false;
  return fog[Math.floor((z+100)/10)*20+Math.floor((x+100)/10)]===2;
}
export function installRtsCommandV2(opts={}){
  if(typeof document==='undefined')return{boxSelect,makeOrder,orderStep,fogVisible,SELECT_CAP,VISION};
  if(window.__rtsCommand)return window.__rtsCommand;
  const THREE=opts.THREE||window.THREE,scene=opts.scene||window.__scene,
        camera=opts.camera||window.__camera,player=opts.player;
  const notify=t=>{if(window.__pinkNotify)window.__pinkNotify(t,'build','Command');};
  const allies=()=>{const p=window.__playable;
    return p&&p.state?p.state.fighters.filter(f=>f.alive&&f.kind==='ally'):[];};
  const enemies=()=>{const p=window.__playable;
    return p&&p.state?p.state.fighters.filter(f=>f.alive&&f.kind!=='civ'&&f.kind!=='ally'&&
      f.faction&&f.faction.id!=='pink'):[];};
  let selection=[],armed=null,rally=null,idleIdx=0,lastCrew=null;
  const groups={1:[],2:[],3:[],4:[],5:[]};
  const pings=[]; // {x,z,t,kind}
  const ping=(x,z,kind='attack')=>{pings.push({x,z,t:0,kind});if(pings.length>8)pings.shift();};
  // ---- selection rings ----
  const ringGroup=THREE&&scene?new THREE.Group():null;
  if(ringGroup){ringGroup.name='rts-command-rings';scene.add(ringGroup);}
  const rings=new Map();
  function syncRings(){
    if(!ringGroup)return;
    const want=new Set(selection);
    for(const[u,r]of rings)if(!want.has(u)||!u.alive){ringGroup.remove(r);rings.delete(u);}
    for(const u of selection)if(!rings.has(u)){
      const r=new THREE.Mesh(new THREE.TorusGeometry(1.15,.09,8,32),
        new THREE.MeshBasicMaterial({color:0x2eff8a}));
      r.rotation.x=Math.PI/2;r.position.y=.25;ringGroup.add(r);rings.set(u,r);}
    for(const[u,r]of rings)r.position.set(u.x,.25,u.z);
  }
  // ---- rally flag mesh ----
  let flag=null;
  function drawFlag(){
    if(!THREE||!scene)return;
    if(flag){scene.remove(flag);flag=null;}
    if(!rally)return;
    flag=new THREE.Group();
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,4.4,6),
      new THREE.MeshBasicMaterial({color:0xffffff}));pole.position.y=2.2;flag.add(pole);
    const cloth=new THREE.Mesh(new THREE.PlaneGeometry(2.1,1.25),
      new THREE.MeshBasicMaterial({color:0xff3df0,side:THREE.DoubleSide}));
    cloth.position.set(1.05,3.7,0);flag.add(cloth);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.7,.1,8,36),
      new THREE.MeshBasicMaterial({color:0xff3df0}));
    ring.rotation.x=Math.PI/2;ring.position.y=.25;flag.add(ring);
    flag.position.set(rally.x,0,rally.z);scene.add(flag);
  }
  // ---- orders ----
  function issue(type,x,z){
    const live=selection.filter(u=>u.alive);
    if(!live.length)return{ok:false,why:'nothing selected — Shift+drag a box over your crew'};
    live.forEach((u,i)=>{ // formation offsets, SC-style loose grid
      const ox=(i%4-1.5)*2.4,oz=(Math.floor(i/4)-1)*2.4;
      u.rtsOrder=makeOrder(type,x+ox,z+oz,u);
      u.followerUntil=0;});
    const label={move:'🏃 Move',attack:'⚔️ Attack-move',patrol:'🔁 Patrol',hold:'🛡️ Hold'}[type]||type;
    notify(label+' → ('+Math.round(x)+','+Math.round(z)+') · '+live.length+' crew');
    armed=null;renderCard();return{ok:true,n:live.length};
  }
  function stop(){selection.forEach(u=>{u.rtsOrder=null;});armed=null;notify('✋ Stopped.');renderCard();}
  function setRally(x,z){
    const w=window.__warcraft;
    const has=w&&w.state&&w.state().buildings.some(b=>b.type==='barracks'&&b.done);
    rally={x,z};drawFlag();armed=null;
    notify('🚩 Rally flag at ('+Math.round(x)+','+Math.round(z)+')'+
      (has?' — new Barracks crew march here.':' — build Soul & Steel Barracks and new crew march here.'));
    renderCard();return{ok:true};
  }
  function idleWorker(){
    const ev=window.__rtsEconomyV2;
    const ws=ev&&ev.workers?ev.workers:[];
    if(!ws.length){notify('👻 No scrap workers yet — train one in Scrap Yard.');return{ok:false};}
    const idle=ws.filter(w=>w.state==='idle');
    const pool=idle.length?idle:ws; // harvest loop rarely idles; cycle all, say so
    const w=pool[idleIdx++%pool.length];
    ping(w.x,w.z,'worker');
    notify('👻 '+(idle.length?'Idle worker':'Scrap worker (all busy hauling)')+
      ' at ('+Math.round(w.x)+','+Math.round(w.z)+') — pinged on minimap. '+
      'Press . again for next ('+pool.length+').');
    return{ok:true,x:w.x,z:w.z,idle:idle.length};
  }
  // ---- command card (3x3 SC grid, only while selection/rally armed) ----
  const css=document.createElement('style');css.textContent=
   'body.pink-prestart #rts-cmd-card,body.pink-prestart #rts-minimap{display:none!important}'+
   '#rts-cmd-card{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:73;display:none;'+
   'background:rgba(14,3,22,.94);border:2px solid #2eff8a;border-radius:18px;padding:10px;color:#fff;'+
   'font:800 14px system-ui;box-shadow:0 10px 36px rgba(0,0,0,.6)}'+
   '#rts-cmd-card .grid{display:grid;grid-template-columns:repeat(3,118px);gap:7px}'+
   '#rts-cmd-card button{min-height:58px;border-radius:13px;border:2px solid #fff;cursor:pointer;color:#fff;'+
   'background:linear-gradient(145deg,#06351f,#02170d);font:900 15px/1.25 system-ui}'+
   '#rts-cmd-card button.armed{background:linear-gradient(145deg,#2eff8a,#0a6b35);outline:3px solid #ffd23f}'+
   '#rts-cmd-card .head{text-align:center;margin-bottom:8px;font:900 15px system-ui}'+
   '#rts-minimap{position:fixed;left:12px;bottom:12px;z-index:71;width:148px;height:148px;border:2px solid #2eff8a;'+
   'border-radius:14px;background:#050208;cursor:pointer}';
  document.head.appendChild(css);
  const card=document.createElement('div');card.id='rts-cmd-card';document.body.appendChild(card);
  const CARD=[['move','🏃 Move','M'],['attack','⚔️ Attack','A'],['hold','🛡️ Hold','H'],
              ['patrol','🔁 Patrol','P'],['stop','✋ Stop','S'],['rally','🚩 Rally','Y'],
              ['idle','👻 Idle wk','.'],['group','👥 Groups','Ctrl+1-5'],['clear','✖ Clear','Esc']];
  function renderCard(){
    const show=selection.length>0||armed==='rally';
    card.style.display=show?'block':'none';
    if(!show)return;
    const g=Object.entries(groups).filter(([,v])=>v.length)
      .map(([k,v])=>k+':'+v.filter(u=>u.alive).length).join(' ');
    card.innerHTML='<div class="head">🎖️ COMMAND · '+selection.length+' selected'+
      (armed?' · click map: '+armed.toUpperCase():' · right-click map = move')+
      (g?' · groups '+g:'')+(rally?' · 🚩('+Math.round(rally.x)+','+Math.round(rally.z)+')':'')+'</div>'+
      '<div class="grid">'+CARD.map(([id,label,key])=>
        '<button data-cmd="'+id+'" class="'+(armed===id?'armed':'')+'">'+label+
        '<br><small>'+key+'</small></button>').join('')+'</div>';
    card.querySelectorAll('[data-cmd]').forEach(el=>el.onclick=()=>command(el.dataset.cmd));
  }
  function command(id){
    if(id==='stop')return stop();
    if(id==='hold'){const c=centroid();return c?issue('hold',c.x,c.z):null;}
    if(id==='idle')return idleWorker();
    if(id==='clear'){selection=[];armed=null;renderCard();return;}
    if(id==='group'){notify('👥 Ctrl+1…5 saves this selection · 1…5 recalls it (while selected).');return;}
    armed=armed===id?null:id; // move/attack/patrol/rally wait for map click
    if(armed)notify('🎯 '+id.toUpperCase()+' armed — click the map'+(id==='rally'?' for the flag.':'.'));
    renderCard();
  }
  function centroid(){const l=selection.filter(u=>u.alive);if(!l.length)return null;
    return{x:l.reduce((a,u)=>a+u.x,0)/l.length,z:l.reduce((a,u)=>a+u.z,0)/l.length};}
  // ---- minimap: fog cells + blips + attack ping ----
  const mm=document.createElement('canvas');mm.id='rts-minimap';mm.width=148;mm.height=148;
  mm.title='Minimap — click: move order · Alt+click: ping';
  document.body.appendChild(mm);
  const mg=mm.getContext('2d');
  const mmXY=(x,z)=>[(x+100)/200*148,(z+100)/200*148];
  function drawMinimap(){
    mg.fillStyle='#050208';mg.fillRect(0,0,148,148);
    const e=window.__rtsEconomy,fog=e&&e.fog;
    for(let cz=0;cz<20;cz++)for(let cx=0;cx<20;cx++){
      const s=fog?fog[cz*20+cx]:0;
      mg.fillStyle=s===2?'#3a1450':s===1?'#1c0b2c':'#000';
      mg.fillRect(cx*7.4,cz*7.4,7.4,7.4);}
    const dot=(x,z,c,r=2.6)=>{const[a,b]=mmXY(x,z);mg.fillStyle=c;
      mg.beginPath();mg.arc(a,b,r,0,7);mg.fill();};
    const w=window.__warcraft;
    if(w&&w.state)for(const b of w.state().buildings)if(b.done)dot(b.x,b.z,'#ff3df0',3.4);
    for(const u of allies())dot(u.x,u.z,selection.includes(u)?'#2eff8a':'#ff7ac2');
    for(const f of enemies()) // enemy blips ONLY in live fog sight (WC2/SC truth)
      if(fogVisible(fog,f.x,f.z))dot(f.x,f.z,'#ff2233');
    if(player)dot(player.position.x,player.position.z,'#ffffff',3.2);
    if(rally)dot(rally.x,rally.z,'#ffd23f',3.6);
    for(const p of pings){const[a,b]=mmXY(p.x,p.z);
      mg.strokeStyle=p.kind==='attack'?'#ff2233':'#ffd23f';mg.lineWidth=2;
      mg.beginPath();mg.arc(a,b,3+p.t*14,0,7);mg.stroke();}
  }
  mm.addEventListener('pointerdown',ev=>{
    ev.stopPropagation();
    const r=mm.getBoundingClientRect();
    const x=(ev.clientX-r.left)/r.width*200-100,z=(ev.clientY-r.top)/r.height*200-100;
    if(ev.altKey){ping(x,z,'mark');notify('📍 Ping ('+Math.round(x)+','+Math.round(z)+')');return;}
    if(armed==='rally')return setRally(x,z);
    if(selection.length)issue(armed&&armed!=='rally'?armed:'move',x,z);
  });
  // ---- box select: Shift+drag (plain drag = look/fire, untouched) ----
  let drag=null;
  const box=document.createElement('div');
  box.style.cssText='position:fixed;z-index:74;border:2px solid #2eff8a;background:rgba(46,255,138,.14);'+
    'display:none;pointer-events:none';
  document.body.appendChild(box);
  const ray=THREE?new THREE.Raycaster():null;
  function groundAt(ev){
    if(!ray||!camera)return null;
    ray.setFromCamera(new THREE.Vector2((ev.clientX/innerWidth)*2-1,
      -(ev.clientY/innerHeight)*2+1),camera);
    const o=ray.ray.origin,d=ray.ray.direction;
    if(Math.abs(d.y)<1e-5)return null;
    const t=-o.y/d.y;if(t<0)return null;
    return{x:o.x+d.x*t,z:o.z+d.z*t};
  }
  function project(u){
    if(!camera||!THREE)return{_sx:-999,_sy:-999};
    const v=new THREE.Vector3(u.x,1.2,u.z).project(camera);
    return{_sx:(v.x+1)/2*innerWidth,_sy:(1-v.y)/2*innerHeight,_behind:v.z>1};
  }
  addEventListener('pointerdown',ev=>{
    if(ev.target.closest&&ev.target.closest('#rts-cmd-card,#rts-minimap,#rts-build-bar,#rts-build-btn'))return;
    if(window.__rtsBuildBar&&window.__rtsBuildBar.state().ghostType)return; // placement owns clicks
    if(ev.shiftKey&&ev.button===0){drag={x0:ev.clientX,y0:ev.clientY};return;}
    if(armed&&ev.button===0){
      const p=groundAt(ev);if(!p)return;
      ev.preventDefault();ev.stopPropagation();
      if(armed==='rally')setRally(p.x,p.z);else issue(armed,p.x,p.z);
      return;}
    if(selection.length&&ev.button===2){ // WC2 right-click smart move
      const p=groundAt(ev);if(!p)return;
      ev.preventDefault();ev.stopPropagation();issue('move',p.x,p.z);}
  },true);
  addEventListener('pointermove',ev=>{
    if(!drag)return;
    box.style.display='block';
    box.style.left=Math.min(drag.x0,ev.clientX)+'px';
    box.style.top=Math.min(drag.y0,ev.clientY)+'px';
    box.style.width=Math.abs(ev.clientX-drag.x0)+'px';
    box.style.height=Math.abs(ev.clientY-drag.y0)+'px';
  },{passive:true});
  addEventListener('pointerup',ev=>{
    if(!drag)return;
    const rect={x0:drag.x0,y0:drag.y0,x1:ev.clientX,y1:ev.clientY};
    drag=null;box.style.display='none';
    const pool=allies().map(u=>Object.assign(u,project(u))).filter(u=>!u._behind);
    const picked=boxSelect(pool,rect);
    if(picked.length){selection=picked;
      notify('🎖️ '+picked.length+' crew selected — A+click attack-move · P patrol · H hold · '+
        'right-click move · Ctrl+1-5 group · Esc release keys.');}
    else if(Math.abs(rect.x1-rect.x0)<6){ // shift+click: nearest ally to cursor
      const near=pool.sort((a,b)=>Math.hypot(a._sx-ev.clientX,a._sy-ev.clientY)-
        Math.hypot(b._sx-ev.clientX,b._sy-ev.clientY))[0];
      if(near&&Math.hypot(near._sx-ev.clientX,near._sy-ev.clientY)<90)
        selection=selection.includes(near)?selection.filter(u=>u!==near)
          :[...selection,near].slice(0,SELECT_CAP);
    }
    renderCard();
  },true);
  addEventListener('contextmenu',ev=>{if(selection.length)ev.preventDefault();});
  // ---- keys: command mode only while selection exists ----
  addEventListener('keydown',ev=>{
    const tag=(ev.target&&ev.target.tagName)||'';
    if(tag==='INPUT'||tag==='TEXTAREA'||ev.target.isContentEditable)return;
    if(ev.code==='Period'&&!ev.ctrlKey&&!ev.metaKey){idleWorker();return;}
    if(!selection.length&&armed!=='rally')return; // keys belong to the game
    const digit=/^Digit([1-5])$/.exec(ev.code);
    if(digit&&ev.ctrlKey){ev.preventDefault();ev.stopPropagation();
      groups[digit[1]]=selection.filter(u=>u.alive);
      notify('👥 Group '+digit[1]+' saved ('+groups[digit[1]].length+' crew).');renderCard();return;}
    if(digit&&!ev.ctrlKey&&groups[digit[1]].length){ev.preventDefault();ev.stopPropagation();
      selection=groups[digit[1]].filter(u=>u.alive);
      notify('👥 Group '+digit[1]+' recalled ('+selection.length+').');renderCard();return;}
    const map={KeyA:'attack',KeyP:'patrol',KeyM:'move',KeyY:'rally'};
    if(map[ev.code]){ev.preventDefault();ev.stopPropagation();command(map[ev.code]);}
    else if(ev.code==='KeyH'){ev.preventDefault();ev.stopPropagation();command('hold');}
    else if(ev.code==='KeyS'){ev.preventDefault();ev.stopPropagation();stop();}
    else if(ev.code==='Escape'){selection=[];armed=null;renderCard();}
  },true);
  // ---- tick: steer orders, rally spawns, attack pings, minimap ----
  const hpSeen=new Map();let mmAcc=0;
  function tick(dt){
    if(!dt||dt>0.5)dt=0.016;
    for(const u of allies())if(u.rtsOrder){
      if(orderStep(u,dt))u.rtsOrder=null;
      if(u.group)u.group.position.set(u.x,u.y||0,u.z);}
    // rally: Barracks training count rises -> real body marches to flag
    const w=window.__warcraft;
    if(w&&w.state){
      const s=w.state(),crew=s.units.runner+s.units.soldier+s.units.capo;
      if(lastCrew===null)lastCrew=crew;
      else if(crew>lastCrew){
        const bar=s.buildings.find(b=>b.type==='barracks'&&b.done);
        for(let i=0;i<Math.min(3,crew-lastCrew);i++){
          const p=window.__playable;
          if(p&&p.spawnAlly){const f=p.spawnAlly('Barracks crew');
            if(bar){f.x=bar.x+4;f.z=bar.z+4;f.home=[f.x,0,f.z];}
            if(rally)f.rtsOrder=makeOrder('move',rally.x,rally.z,f);}}
        if(rally)notify('🚩 New crew marching to rally flag.');
      }
      lastCrew=crew;
    }
    // attack ping: own crew/building taking damage (SC minimap alert)
    for(const u of allies()){
      const prev=hpSeen.get(u);
      if(prev!==undefined&&u.hp<prev-0.5)ping(u.x,u.z,'attack');
      hpSeen.set(u,u.hp);}
    for(let i=pings.length-1;i>=0;i--){pings[i].t+=dt;if(pings[i].t>2.2)pings.splice(i,1);}
    selection=selection.filter(u=>u.alive);
    syncRings();
    mmAcc+=dt;if(mmAcc>0.25){mmAcc=0;drawMinimap();if(selection.length)renderCard();}
  }
  if(window.__cplEngine&&window.__cplEngine.loop)window.__cplEngine.loop.register('rts-command-v2',tick);
  else setInterval(()=>tick(0.1),100);
  drawMinimap();
  const api={state:()=>({selected:selection.length,armed,rally,
      groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.filter(u=>u.alive).length])),
      pings:pings.length}),
    select:units=>{selection=(units||allies()).slice(0,SELECT_CAP);renderCard();return selection.length;},
    clear:()=>{selection=[];armed=null;renderCard();},
    issue,stop,setRally,idleWorker,ping,command,allies};
  window.__rtsCommand=api;
  notify('🎖️ Command ready — Shift+drag a box over your crew. Minimap bottom-left, . finds a worker.');
  return api;
}
export default installRtsCommandV2;
