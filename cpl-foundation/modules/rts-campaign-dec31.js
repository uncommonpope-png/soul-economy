// rts-campaign-dec31.js — Betty Dec 31, Lane 6/6 Maps+Campaign.
// Pope: dissect Warcraft I/II + StarCraft campaign structure; playable
// original Pink Cloud slices, original Soul names only (no trademark
// names/assets in game; campaign-structure analogs only).
// Structure analogs distilled (see Bible wc-sc-lane6-maps-campaign.md):
//  WC1: build-X opener, dungeon no-build, hero rescue, destroy-the-base.
//  WC2: naval/expansion pressure -> here: second-block expansion + waves.
//  SC : briefing -> objective HUD -> triggers (conditions/actions),
//       timed defense, installation escort, hero-must-survive, finale.
// This is a 6-mission Soul campaign ladder layered on EXISTING systems:
//  __warcraft (buildings/rival/plush), __playableApp (kills/pos),
//  __cplWallet (ONE wallet rewards), __pinkPhone app, __pinkNotify,
//  __cplEngine.loop tick. Additive only. Zoom untouched. No rAF.
// Persisted: localStorage 'cpl-rts-campaign-v1'. Unlock-next ladder.

export const CAMPAIGN_KEY = 'cpl-rts-campaign-v1';

// Zones use real foundation coordinates already used by story/hits modules:
// Pink Cloud safe (0,6) · War Block (0,-60) · Market Row (0,49) ·
// CPL Library (42,28) · Soul & Steel (21,33) · CPL Middle (0,70) ·
// East Boulevard (56,-10).
export const SOUL_CAMPAIGN = [
  { id:'soul-1', n:1, type:'build', icon:'🏛️', name:'First Foundations',
    giver:'Rosa', reward:200,
    briefing:'Every empire starts as one lit block, baby. Raise the Soul Home, '
      +'a Soul House for your people, and the Soul & Steel Barracks. '
      +'Workers bring plushies home — you bring the buildings.',
    objective:'Build Soul Home + Soul House + Barracks (Build app, stand on the plot)',
    need:{ buildingTypes:['townhall','house','barracks'] } },
  { id:'soul-2', n:2, type:'defend', icon:'🛡️', name:'Hold the Pink Line',
    giver:'Rosa', reward:350, seconds:120, waveEvery:30,
    zone:{x:0,z:6,r:45,label:'Pink Cloud'},
    briefing:'The Receipts are coming in waves to test the new walls. '
      +'Hold Pink Cloud until the clock runs out. If the Soul Home falls, we fall.',
    objective:'Survive 2:00 — defend the Soul Home through every wave',
    loseIf:'townhall-lost' },
  { id:'soul-3', n:3, type:'destroy', icon:'🧾', name:'Raze the War Block',
    giver:'Vex', reward:500,
    zone:{x:0,z:-60,r:55,label:'War Block'},
    briefing:'Enough defense. March north to the War Block and break the '
      +'Receipts crew holding it. Six of theirs down inside the block '
      +'and their base is a memory. Bring ammo — drops feed the fight.',
    objective:'Drop 6 rival crew inside the War Block (0,-60)',
    need:{ zoneKills:6 } },
  { id:'soul-4', n:4, type:'rescue', icon:'🌸', name:'Bring Mira Home',
    giver:'Rosa', reward:450, seconds:240,
    zone:{x:42,z:28,r:16,label:'CPL Library steps'},
    home:{x:0,z:6,r:16,label:'Pink Cloud'},
    briefing:'Mira is pinned at the Library steps and she does not walk '
      +'home alone. Reach her, then escort her back to Pink Cloud. '
      +'She must survive — and so must the clock.',
    objective:'Reach Mira at the Library (42,28), then escort her home to Pink (0,6) in 4:00',
    loseIf:'timer' },
  { id:'soul-5', n:5, type:'dungeon', icon:'🗝️', name:'The Ledger Vault',
    giver:'Saya', reward:600, seconds:300, noBuild:true,
    zone:{x:21,z:33,r:18,label:'Soul & Steel vault'},
    home:{x:0,z:6,r:16,label:'Pink Cloud'},
    briefing:'No building down here, no workers, no second chances — just '
      +'you and what you carry. Clear the vault guard at Soul & Steel, '
      +'take the Ledger, and walk it home to Pink.',
    objective:'NO-BUILD: drop 3 vault guards at Soul & Steel (21,33), then return to Pink in 5:00',
    need:{ zoneKills:3 }, loseIf:'timer' },
  { id:'soul-6', n:6, type:'coalition', icon:'👑', name:'The Pink Coalition',
    giver:'Papa', reward:1000,
    zones:[{x:0,z:49,r:18,label:'Market Row'},
           {x:56,z:-10,r:18,label:'East Boulevard'},
           {x:0,z:70,r:18,label:'CPL Middle'}],
    zone:{x:0,z:-60,r:55,label:'War Block'},
    briefing:'One block is a crew. Every block together is an empire. '
      +'Win Market Row, East Boulevard and CPL Middle to the coalition, '
      +'hold five buildings, then finish the Receipts at the War Block.',
    objective:'Visit 3 coalition blocks + hold 5 buildings + drop 8 rival crew at the War Block',
    need:{ zoneKills:8, buildings:5, visits:3 } },
];

const dist = (a,b)=>Math.hypot((a?.x??1e9)-b.x,(a?.z??1e9)-b.z);
const mmss = s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0');

// ---- pure engine (node-testable, no DOM) ----
// snapshot = { buildings:[{type,done}], kills, pos:{x,z}|null, plush }
// Triggers analog: conditions checked each tick, actions = win/lose/
// wave/phase/unlock/reward. Same shape as an editor trigger list.
export function createCampaignEngine({ storage=null, wallet=null,
    now=()=>Date.now(), onEvent=null }={}){
  let S = { v:1, unlocked:1, completed:{}, active:null, attempts:{}, ledger:[] };
  try{ const raw = storage && storage.getItem(CAMPAIGN_KEY);
       if(raw) S = { ...S, ...JSON.parse(raw) }; }catch(e){}
  const save = ()=>{ try{ storage && storage.setItem(CAMPAIGN_KEY,JSON.stringify(S)); }catch(e){} };
  const emit = (kind,msg,extra={})=>{ if(onEvent) onEvent({kind,msg,...extra}); };
  const mission = id=>SOUL_CAMPAIGN.find(m=>m.id===id)||null;

  function start(id, snap={}){
    const m = mission(id); if(!m) return {ok:false,why:'no such mission'};
    if(m.n > S.unlocked) return {ok:false,why:'locked — finish mission '+(m.n-1)+' first'};
    if(S.active) return {ok:false,why:'finish or abandon '+S.active.id+' first'};
    S.active = { id, startedAt:now(), elapsed:0, phase:0, zoneKills:0,
      waves:0, visited:[], lastKills:snap.kills||0,
      baseBuildings:(snap.buildings||[]).filter(b=>b.done).length };
    S.attempts[id] = (S.attempts[id]||0)+1; save();
    emit('briefing', m.icon+' '+m.name+' — '+m.objective, {mission:m});
    return {ok:true, mission:m};
  }
  function abandon(){
    if(!S.active) return {ok:false};
    const id=S.active.id; S.active=null; save();
    emit('abandon','Mission abandoned: '+id); return {ok:true,id};
  }
  function win(m){
    const first = !S.completed[m.id];
    S.completed[m.id] = now();
    S.unlocked = Math.max(S.unlocked, Math.min(SOUL_CAMPAIGN.length, m.n+1));
    const reward = first ? m.reward : Math.round(m.reward/4); // replay = quarter
    if(wallet && reward>0) wallet.add(reward,'campaign '+m.id);
    S.ledger.unshift({t:now(),id:m.id,result:'win',reward});
    S.active=null; save();
    emit('win','🏆 '+m.name+' complete! +$'+reward+
      (m.n<SOUL_CAMPAIGN.length?' — Mission '+(m.n+1)+' unlocked.':' — Campaign complete, empire.'),
      {mission:m,reward});
    return {ok:true,completed:true,mission:m,reward,unlocked:S.unlocked};
  }
  function lose(m,why){
    S.ledger.unshift({t:now(),id:m.id,result:'lose',why});
    S.active=null; save();
    emit('lose','💀 '+m.name+' failed — '+why+' Retry from the Campaign app.',{mission:m,why});
    return {ok:false,failed:true,mission:m,why};
  }
  // progress label for HUD / phone, from a snapshot
  function progress(snap={}){
    if(!S.active) return null;
    const m=mission(S.active.id), a=S.active;
    const done=(snap.buildings||[]).filter(b=>b.done);
    const left = m.seconds ? mmss(m.seconds-a.elapsed) : null;
    let cur=0, need=1, label='';
    if(m.type==='build'){
      const have=m.need.buildingTypes.filter(t=>done.some(b=>b.type===t));
      cur=have.length; need=m.need.buildingTypes.length;
      label='Built '+cur+'/'+need+' ('+have.join(', ')+')';
    } else if(m.type==='defend'){
      cur=Math.floor(a.elapsed); need=m.seconds;
      label='Hold '+left+' · wave '+a.waves+'/'+Math.floor(m.seconds/m.waveEvery);
    } else if(m.type==='destroy'){
      cur=a.zoneKills; need=m.need.zoneKills;
      label='Rival crew down '+cur+'/'+need+' @ '+m.zone.label;
    } else if(m.type==='rescue'){
      cur=a.phase; need=2;
      label=(a.phase===0?'Reach Mira @ '+m.zone.label:'Escort Mira home to Pink')+' · ⏳ '+left;
    } else if(m.type==='dungeon'){
      cur=a.phase===0?a.zoneKills:1; need=m.need.zoneKills;
      label=(a.phase===0?'Vault guards '+a.zoneKills+'/'+m.need.zoneKills+' @ '+m.zone.label
                        :'Ledger in hand — return to Pink')+' · ⏳ '+left+' · 🚫 no-build';
    } else if(m.type==='coalition'){
      cur=a.visited.length+a.zoneKills; need=m.need.visits+m.need.zoneKills;
      label='Coalition '+a.visited.length+'/'+m.need.visits+' blocks · buildings '+
        done.length+'/'+m.need.buildings+' · War Block kills '+a.zoneKills+'/'+m.need.zoneKills;
    }
    return { mission:m, cur, need, label, elapsed:a.elapsed,
             secondsLeft:m.seconds?Math.max(0,m.seconds-a.elapsed):null,
             phase:a.phase, zoneKills:a.zoneKills, waves:a.waves,
             visited:[...a.visited] };
  }
  // one trigger pass. dt seconds; snap = live snapshot (see header).
  function tick(dt, snap={}){
    if(!S.active || !(dt>0)) return {ok:true,idle:!S.active};
    const m=mission(S.active.id), a=S.active;
    a.elapsed += dt;
    const done=(snap.buildings||[]).filter(b=>b.done);
    // kill-delta inside the mission zone (real gameplay proof, like Hits)
    const kills=snap.kills||0;
    if(kills<a.lastKills) a.lastKills=kills; // counter reset on reload
    if(kills>a.lastKills){
      const inZone = m.zone && snap.pos && dist(snap.pos,m.zone)<=m.zone.r;
      if(inZone && (m.type==='destroy'||m.type==='coalition'||
                    (m.type==='dungeon'&&a.phase===0))){
        a.zoneKills += (kills-a.lastKills);
        emit('progress',m.icon+' '+progress(snap).label,{mission:m});
      }
      a.lastKills=kills;
    }
    // no-build rule (dungeon analog): building during it fails the run
    if(m.noBuild && done.length>a.baseBuildings)
      return lose(m,'you built during a no-build run. The vault seals shut.');
    // lose triggers
    if(m.loseIf==='townhall-lost' && !done.some(b=>b.type==='townhall'))
      return lose(m,'the Soul Home fell.');
    if(m.seconds && m.type!=='defend' && a.elapsed>=m.seconds)
      return lose(m,'the clock ran out.');
    // waves (timed-defense analog)
    if(m.type==='defend'){
      const w=Math.floor(a.elapsed/m.waveEvery);
      if(w>a.waves){ a.waves=w;
        emit('wave','🌊 Wave '+w+' incoming on Pink Cloud — hold the line!',{mission:m,wave:w}); }
      if(a.elapsed>=m.seconds) return win(m);
    }
    // win / phase triggers per objective type
    if(m.type==='build' &&
       m.need.buildingTypes.every(t=>done.some(b=>b.type===t))) return win(m);
    if(m.type==='destroy' && a.zoneKills>=m.need.zoneKills) return win(m);
    if(m.type==='rescue'){
      if(a.phase===0 && snap.pos && dist(snap.pos,m.zone)<=m.zone.r){
        a.phase=1; emit('phase','🌸 Mira found — escort her home to Pink Cloud!',{mission:m});
      } else if(a.phase===1 && snap.pos && dist(snap.pos,m.home)<=m.home.r) return win(m);
    }
    if(m.type==='dungeon'){
      if(a.phase===0 && a.zoneKills>=m.need.zoneKills){
        a.phase=1; emit('phase','🗝️ Ledger taken — walk it home to Pink Cloud.',{mission:m});
      } else if(a.phase===1 && snap.pos && dist(snap.pos,m.home)<=m.home.r) return win(m);
    }
    if(m.type==='coalition'){
      if(snap.pos) for(const z of m.zones)
        if(dist(snap.pos,z)<=z.r && !a.visited.includes(z.label)){
          a.visited.push(z.label);
          emit('phase','👑 '+z.label+' joins the Pink Coalition ('+
            a.visited.length+'/'+m.need.visits+')',{mission:m}); }
      if(a.visited.length>=m.need.visits && done.length>=m.need.buildings &&
         a.zoneKills>=m.need.zoneKills) return win(m);
    }
    save();
    return {ok:true,progress:progress(snap)};
  }
  return { start, abandon, tick, progress,
    missions:()=>SOUL_CAMPAIGN.map(m=>({...m,
      locked:m.n>S.unlocked, done:!!S.completed[m.id],
      active:!!S.active&&S.active.id===m.id})),
    active:()=>S.active?{...S.active,mission:mission(S.active.id)}:null,
    unlocked:()=>S.unlocked,
    state:()=>JSON.parse(JSON.stringify(S)) };
}

// ---- live install (browser) ----
export function installRtsCampaign(){
  if(typeof document==='undefined') return { createCampaignEngine, SOUL_CAMPAIGN };
  if(window.__rtsCampaign) return window.__rtsCampaign;
  const notify=t=>{ if(window.__pinkNotify) window.__pinkNotify(t,'campaign','Campaign'); };
  const wallet={ add:(n,r)=>window.__cplWallet?window.__cplWallet.add(n,r):0 };
  const eng=createCampaignEngine({ storage:window.localStorage, wallet,
    onEvent:e=>notify(e.msg) });
  const esc=s=>String(s??'').replace(/[&<>"]/g,
    c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function snapshot(){
    let buildings=[], kills=0, pos=null;
    try{ const w=window.__warcraft&&window.__warcraft.state();
         if(w) buildings=w.buildings||[]; }catch(e){}
    try{ const s=(window.__playableApp||{}).state||{};
         kills=s.kills||0; pos=s.pos||null; }catch(e){}
    if(!pos){ try{ const p=window.CPL_FOUNDATION&&window.CPL_FOUNDATION.player;
         if(p&&p.position) pos=p.position; }catch(e){} }
    return { buildings, kills, pos };
  }
  // objective HUD chip (tiny, top-center, never blocks play / zoom)
  const hud=document.createElement('div'); hud.id='rts-campaign-hud';
  hud.style.cssText='position:fixed;left:50%;top:52px;transform:translateX(-50%);'+
    'z-index:60;background:rgba(16,4,24,.85);border:1.5px solid #ffd23f;'+
    'border-radius:16px;color:#fff;font:900 15px system-ui;padding:8px 14px;'+
    'pointer-events:none;text-align:center;max-width:92vw;display:none';
  document.body.appendChild(hud);
  function refreshHud(){
    const p=eng.progress(snapshot());
    if(!p){ hud.style.display='none'; return; }
    hud.style.display='block';
    hud.textContent=p.mission.icon+' M'+p.mission.n+' '+p.mission.name+' — '+p.label;
  }
  // phone app: campaign ladder + briefings
  function render(el){
    const a=eng.active(), p=eng.progress(snapshot());
    let h='<div style="padding:14px;color:#fff;font:700 16px/1.45 system-ui">'+
      '<h2 style="margin:4px 0;font:900 26px system-ui">👑 Soul Campaign</h2>'+
      '<p>Six missions. Build, hold, raze, rescue, infiltrate, unite. '+
      'Finish one to unlock the next.</p>';
    if(a&&p) h+='<div style="background:rgba(255,210,63,.16);border:2px solid #ffd23f;'+
      'border-radius:16px;padding:12px;margin:8px 0"><b>▶ ACTIVE: '+
      esc(a.mission.name)+'</b><br>'+esc(p.label)+
      '<button data-abandon="1" style="display:block;width:100%;min-height:52px;'+
      'margin-top:8px;border-radius:14px;border:2px solid #fff;color:#fff;'+
      'font:900 16px system-ui;background:#444">Abandon mission</button></div>';
    for(const m of eng.missions()){
      h+='<div style="background:rgba(255,255,255,.1);border-radius:16px;'+
        'padding:12px;margin:8px 0;opacity:'+(m.locked?.55:1)+'">'+
        '<b>'+m.icon+' Mission '+m.n+': '+esc(m.name)+'</b> '+
        (m.done?'✅':m.locked?'🔒':'')+'<br><small>'+esc(m.giver)+
        ' · reward $'+m.reward+(m.noBuild?' · 🚫 no-build':'')+
        (m.seconds?' · ⏳ '+mmss(m.seconds):'')+'</small>'+
        '<p style="margin:6px 0"><i>“'+esc(m.briefing)+'”</i></p>'+
        '<b>Objective:</b> '+esc(m.objective)+
        (!m.locked&&!a?'<button data-start="'+m.id+'" style="display:block;'+
          'width:100%;min-height:52px;margin-top:8px;border-radius:14px;'+
          'border:2px solid #fff;color:#fff;font:900 16px system-ui;'+
          'background:linear-gradient(145deg,#ff3df0,#7f1d5d)">'+
          (m.done?'Replay':'Start')+' mission '+m.n+'</button>':'')+'</div>';
    }
    el.innerHTML=h+'</div>';
    el.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{
      const r=eng.start(b.dataset.start,snapshot());
      if(!r.ok) notify('⚠️ '+r.why); refreshHud(); render(el); });
    el.querySelectorAll('[data-abandon]').forEach(b=>b.onclick=()=>{
      eng.abandon(); refreshHud(); render(el); });
  }
  const register=()=>{ if(window.__pinkPhone&&window.__pinkPhone.registerApp){
    window.__pinkPhone.registerApp({id:'campaign',name:'Campaign',icon:'👑',
      render}); return true; } return false; };
  if(!register()){ const iv=setInterval(()=>{ if(register())clearInterval(iv); },800);
    setTimeout(()=>clearInterval(iv),30000); }
  // engine tick (no own rAF); 0.5s trigger pass is plenty for objectives
  let acc=0;
  function tick(dt){
    if(!dt||dt>0.5) dt=0.016; acc+=dt; if(acc<0.5) return;
    const step=acc; acc=0;
    const before=eng.active();
    eng.tick(step,snapshot());
    refreshHud();
    if(before&&!eng.active()){ /* win/lose already notified via onEvent */ }
  }
  if(window.__cplEngine&&window.__cplEngine.loop)
    window.__cplEngine.loop.register('rts-campaign',tick);
  else setInterval(()=>tick(0.5),500);
  refreshHud();
  const api={ engine:eng, missions:eng.missions, active:eng.active,
    progress:()=>eng.progress(snapshot()), snapshot, render,
    start:id=>eng.start(id,snapshot()), abandon:eng.abandon,
    state:eng.state };
  window.__rtsCampaign=api;
  return api;
}
export default installRtsCampaign;
