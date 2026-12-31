// modules/story-missions-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Story bible 24 missions + first mission into the exact
// blueprint phone. Mission titles extracted verbatim from story/MISSIONS.md;
// first-mission logic is modules/story-first-mission.js, a byte-for-byte copy
// of story/first-mission.js (32/32 tests). Screen stays clean: Missions is a
// phone app only. Game cash is game cash, never real money.
import './story-first-mission.js';
export const MISSIONS = [["M01", "Wake Up on Pink Cloud"], ["M02", "First Sale"], ["M03", "The Next Block Over"], ["M04", "A Place of Your Own"], ["M05", "Stock the Shelves"], ["M06", "Dress Like You Mean It"], ["M07", "First Receipt"], ["M08A", "Good Standing"], ["M08B", "No Tax on Pink"], ["M09", "Soul & Steel"], ["M10", "Two Hands"], ["M11", "Corner Store"], ["M12", "Bullets Ain't Free"], ["M13", "Static on the Line"], ["M14", "Take the Relay"], ["M15", "Three-Way"], ["M16", "Factory Floor"], ["M17", "Dress the Empire"], ["M18", "Big Ledger"], ["M19", "Second Block"], ["M20", "The Receipts"], ["M21", "Heat Wave"], ["M22", "Vera's Table"], ["M23", "Block by Block"], ["M24", "Pink Cloud Empire"]];
// M02-M24 playable-lite (Dec 31 audit fix: were static titles only).
// Each mission = a real objective check against live game state
// (kills / wallet money / Pink turf zones / visit a zone) with a wallet
// reward on claim, persisted. Sequential: claim in order.
export const LITE_MISSIONS = [
  // [id, type, need, reward, objective text, zone{x,z,r,name}?]
  ['M02','money',300,75,'Hold $300 in your wallet — sell, loot, Market Row'],
  ['M03','visit',0,75,'Walk north out of Pink into the war block (0,-60)',{x:0,z:-60,r:18,name:'North war block'}],
  ['M04','visit',0,100,'Come home to Pink Cloud safe zone (0,6)',{x:0,z:6,r:14,name:'Pink Cloud'}],
  ['M05','visit',0,100,'Visit Market Row, south of Pink (0,49)',{x:0,z:49,r:16,name:'Market Row'}],
  ['M06','money',500,125,'Dress like you mean it — hold $500'],
  ['M07','kills',1,125,'First receipt — confirm 1 kill'],
  ['M08A','turf',2,150,'Good standing — Pink holds 2 turf zones (Systems app)'],
  ['M08B','kills',3,150,'No tax on Pink — 3 kills total'],
  ['M09','visit',0,175,'Soul & Steel — visit the gun counter (21,33)',{x:21,z:33,r:12,name:'Soul & Steel'}],
  ['M10','kills',5,200,'Two hands — 5 kills total'],
  ['M11','money',800,200,'Corner store money — hold $800'],
  ['M12','money',1000,225,"Bullets ain't free — hold $1,000"],
  ['M13','visit',0,225,'Static on the line — visit CPL Library (42,28)',{x:42,z:28,r:14,name:'CPL Library'}],
  ['M14','turf',3,250,'Take the relay — Pink holds 3 turf zones'],
  ['M15','kills',8,275,'Three-way — 8 kills total'],
  ['M16','visit',0,275,'Factory floor — visit CPL Middle (0,70)',{x:0,z:70,r:16,name:'CPL Middle'}],
  ['M17','money',1500,300,'Dress the empire — hold $1,500'],
  ['M18','money',2000,350,'Big ledger — hold $2,000'],
  ['M19','turf',4,400,'Second block — Pink holds 4 turf zones'],
  ['M20','kills',12,400,'The receipts — 12 kills total'],
  ['M21','kills',16,450,'Heat wave — 16 kills total'],
  ['M22','visit',0,450,"Vera's table — visit East Boulevard (56,-10)",{x:56,z:-10,r:16,name:'East Boulevard'}],
  ['M23','turf',5,600,'Block by block — Pink holds 5 turf zones'],
  ['M24','money',5000,1000,'Pink Cloud Empire — hold $5,000'],
];
const LITE_KEY='cpl-story-lite-v1';
function liteStats(){
  let kills=0, pos=null;
  try{ const p=window.__playable;
    if(p&&p.state&&typeof p.state.kills==='number') kills=p.state.kills;
    if(p&&p.getState) pos=p.getState().pos; }catch(e){}
  if(!pos){ try{ const a=window.__playableApp;
    if(a&&a.state){ if(typeof a.state.kills==='number') kills=a.state.kills;
      pos=a.state.pos; } }catch(e){} }
  if(!kills){ try{ const s=JSON.parse(localStorage.getItem('cpl-progress-v1')||'{}');
    if(typeof s.kills==='number') kills=s.kills; }catch(e){} }
  let turf=0;
  try{ const t=window.__turfApp||window.__turf;
    if(t&&t.audit){ const z=t.audit().zones||[];
      turf=z.filter(x=>x.owner==='pink').length; } }catch(e){}
  const money=window.__cplWallet?window.__cplWallet.get():0;
  return { kills, money, turf, pos };
}
function liteProgress(m, st){
  const [id,type,need,reward,text,zone]=m;
  if(type==='visit'){
    if(!st.pos) return { cur:0, need:1, met:false, label:'position unknown — pick a character first' };
    const d=Math.round(Math.hypot(st.pos.x-zone.x, st.pos.z-zone.z));
    return { cur:d<=zone.r?1:0, need:1, met:d<=zone.r,
      label:d+'m from '+zone.name+' (get within '+zone.r+'m)' };
  }
  const cur=type==='kills'?st.kills:type==='money'?st.money:st.turf;
  return { cur, need, met:cur>=need,
    label:(type==='money'?'$'+cur+' / $'+need:cur+' / '+need) };
}
export function installStoryMissionsPhone(){
  const api = (typeof window!=='undefined') ? window.PinkCloudFirstMission : null;
  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="missions"]')) return;
    const apps=phone.querySelector('#pce-ph-apps');
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='missions';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#ffd23f)">📖</i>Missions';
    apps.appendChild(btn);
    const page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='missions';
    page.innerHTML='<div class="pce-ph-sec">📖 STORY — 24 MISSIONS</div>'+
      '<div id="cpl-mission-now" style="font:800 15px/1.45 system-ui;background:rgba(255,255,255,.08);border:1.5px solid #ff2e9a;border-radius:14px;padding:10px 12px;margin-bottom:8px"></div>'+
      '<div id="cpl-mission-btns" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px"></div>'+
      '<div id="cpl-mission-list"></div>';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    const now=page.querySelector('#cpl-mission-now');
    const btns=page.querySelector('#cpl-mission-btns');
    const list=page.querySelector('#cpl-mission-list');
    // ---- M02-M24 playable-lite state (persisted claims) ----
    let lite={ claimed:{}, rewardsPaid:0 };
    try{ const s=JSON.parse(localStorage.getItem(LITE_KEY)||'null');
      if(s&&s.claimed) lite={ claimed:s.claimed, rewardsPaid:s.rewardsPaid||0 }; }catch(e){}
    const saveLite=()=>{ try{ localStorage.setItem(LITE_KEY,
      JSON.stringify(lite)); }catch(e){} };
    let liteMsg='';
    const titleOf=id=>(MISSIONS.find(m=>m[0]===id)||[])[1]||'';
    function claimLite(id){
      const idx=LITE_MISSIONS.findIndex(m=>m[0]===id); if(idx<0) return;
      if(lite.claimed[id]){ liteMsg=id+' already claimed.'; renderLite(); return; }
      if(LITE_MISSIONS.slice(0,idx).some(m=>!lite.claimed[m[0]])){
        liteMsg='🔒 Claim the earlier mission first.'; renderLite(); return; }
      const m=LITE_MISSIONS[idx], p=liteProgress(m, liteStats());
      if(!p.met){ liteMsg='🎯 '+id+' not done yet: '+p.label; renderLite(); return; }
      if(!window.__cplWallet){ liteMsg='Wallet not ready — reward not paid, not claimed.'; renderLite(); return; }
      window.__cplWallet.add(m[3],'story-'+id);
      lite.claimed[id]=Date.now(); lite.rewardsPaid+=m[3]; saveLite();
      liteMsg='✅ '+id+' '+titleOf(id)+' complete — +$'+m[3]+
        ' paid to wallet ($'+window.__cplWallet.get()+')';
      try{ dispatchEvent(new CustomEvent('cpl:mission-claimed',
        { detail:{ id, reward:m[3] } })); }catch(e){}
      if(window.__toast) window.__toast(liteMsg);
      renderLite();
    }
    function renderLite(){
      const st=liteStats();
      const nextIdx=LITE_MISSIONS.findIndex(m=>!lite.claimed[m[0]]);
      list.innerHTML=
        '<div style="font:900 14px system-ui;color:#ffd23f;margin:8px 0 4px">'+
        'M02–M24 PLAYABLE — real objectives, wallet rewards · claimed '+
        Object.keys(lite.claimed).length+'/'+LITE_MISSIONS.length+
        ' · rewards paid $'+lite.rewardsPaid+'</div>'+
        (liteMsg?'<div style="font:900 14px system-ui;color:#2ee6c8;margin:6px 0">'+liteMsg+'</div>':'')+
        '<div style="font:700 14px/1.4 system-ui;padding:7px 10px;margin:5px 0;border-radius:10px;background:rgba(255,255,255,.16);border-left:4px solid #ffd23f">'+
        'M01 · Wake Up on Pink Cloud <small style="color:#ffd7ea">— playable above</small></div>'+
        LITE_MISSIONS.map((m,i)=>{
          const [id,type,need,reward,text]=m, p=liteProgress(m,st);
          const done=!!lite.claimed[id], isNext=i===nextIdx, locked=i>nextIdx&&nextIdx>=0;
          return '<div style="font:700 14px/1.4 system-ui;padding:8px 10px;margin:5px 0;border-radius:10px;'+
            'background:rgba(255,255,255,'+(isNext?'.16':'.06')+');border-left:4px solid '+
            (done?'#2ee6c8':isNext?'#ffd23f':'#7b2eff')+'">'+
            id+' · '+titleOf(id)+(done?' ✅ claimed':locked?' 🔒':' 🎯')+
            '<br><small style="color:#ffd7ea">'+text+' · progress '+p.label+
            ' · reward $'+reward+'</small>'+
            (isNext?'<button data-claim="'+id+'" style="display:block;width:100%;min-height:52px;margin-top:8px;'+
              'border-radius:12px;border:2px solid '+(p.met?'#2ee6c8':'#7b2eff')+';background:rgba(46,230,200,'+
              (p.met?'.25':'.08')+');color:#fff;font:900 15px system-ui;cursor:pointer">'+
              (p.met?'✅ CLAIM $'+reward:'🎯 Objective not met yet — '+p.label)+'</button>':'')+
            '</div>';
        }).join('')+
        (nextIdx<0?'<div style="font:900 15px system-ui;color:#ffd23f;margin:10px 0">👑 All 24 missions complete — Pink Cloud Empire.</div>':'');
      list.querySelectorAll('[data-claim]').forEach(b=>
        b.onclick=()=>claimLite(b.dataset.claim));
    }
    renderLite();
    setInterval(()=>{ if(page.classList.contains('pce-on')) renderLite(); },1500);
    let M = api ? api.create() : null;
    const NEXT={wake_home:['wake','▶ Wake up'],papa_agm_plt:['talk_papa','💬 Talk to Papa AGM'],
      sell_plushie:['sell_plushie','🧸 Sell the plushie (+$60)'],buy_bullets:['buy_bullets','🔫 Buy bullets ($40 / 24)'],
      rival_receipt:['meet_receipt','🧾 Meet Receipt']};
    let lastCash=null,lastBullets=null;
    function render(effects){
      if(!M){now.textContent='Story engine failed to load.';return;}
      const o=M.objective(), s=M.state();
      // ONE wallet: mission cash deltas (sell +$60, bullets -$40, tax...)
      // move the real wallet; bought bullets feed the real reserve.
      const curCash=s.cash??0, curBullets=s.bullets??s.ammo??0;
      if(effects&&effects.length&&lastCash!==null&&curCash!==lastCash&&window.__cplWallet)
        window.__cplWallet.add(curCash-lastCash,'story-mission');
      if(effects&&effects.length&&lastBullets!==null&&curBullets>lastBullets){
        try{ const gs=window.__gunStore&&window.__gunStore.G;
          if(gs&&typeof gs.state.reserve==='number') gs.state.reserve+=curBullets-lastBullets;
        }catch(e){}
      }
      lastCash=curCash; lastBullets=curBullets;
      now.innerHTML='🎯 <b>'+o.text+'</b><br><small style="color:#ffd7ea">Beat: '+o.beat+
        ' · Mission cash $'+(s.cash??0)+' · Wallet $'+(window.__cplWallet?window.__cplWallet.get():'—')+' · Bullets '+(s.bullets??s.ammo??0)+'</small>'+
        (effects&&effects.length?'<br>'+effects.filter(e=>e.type==='dialogue').map(e=>'<small>'+(e.speaker?'<b>'+e.speaker+':</b> ':'')+'“'+e.text+'”</small>').join('<br>'):'');
      btns.innerHTML='';
      const mk=(label,fn)=>{const b=document.createElement('button');b.textContent=label;
        b.style.cssText='flex:1;min-height:52px;border-radius:14px;border:2px solid #ffd23f;background:rgba(255,46,154,.25);color:#fff;font:900 15px system-ui;cursor:pointer';
        b.onclick=fn;btns.appendChild(b);};
      if(M.isComplete()){ mk('↺ Replay Mission 1',()=>{M=api.create();lastCash=null;lastBullets=null;render();}); return; }
      if(o.beat==='choice'){
        mk('💸 Pay tax',()=>render(M.send('choose','pay_tax').effects));
        mk('✊ Stand ground',()=>render(M.send('choose','stand_ground').effects));
        mk('☮ Talk PLT',()=>render(M.send('choose','talk_plt').effects));
      } else if(NEXT[o.beat]){
        const [ev,label]=NEXT[o.beat]; mk(label,()=>render(M.send(ev).effects));
      }
    }
    render();
    btn.addEventListener('click',()=>{
      phone.querySelector('#pce-ph-home').style.display='none';
      phone.querySelector('#pce-ph-appview').style.display='block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg=>pg.classList.toggle('pce-on',pg.dataset.page==='missions'));
      phone.querySelector('#pce-ph-pagetitle').textContent='📖 Missions — Story';
      render(); renderLite();
    });
    window.__storyMissions={missions:MISSIONS,mission:()=>M,render,
      lite:LITE_MISSIONS, liteState:()=>({ claimed:{ ...lite.claimed },
        rewardsPaid:lite.rewardsPaid }), claimLite, renderLite, liteStats};
  };
  attach();
  return {missions:MISSIONS};
}
