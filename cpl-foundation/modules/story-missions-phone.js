// modules/story-missions-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Story bible 24 missions + first mission into the exact
// blueprint phone. Mission titles extracted verbatim from story/MISSIONS.md;
// first-mission logic is modules/story-first-mission.js, a byte-for-byte copy
// of story/first-mission.js (32/32 tests). Screen stays clean: Missions is a
// phone app only. Game cash is game cash, never real money.
import './story-first-mission.js';
export const MISSIONS = [["M01", "Wake Up on Pink Cloud"], ["M02", "First Sale"], ["M03", "The Next Block Over"], ["M04", "A Place of Your Own"], ["M05", "Stock the Shelves"], ["M06", "Dress Like You Mean It"], ["M07", "First Receipt"], ["M08A", "Good Standing"], ["M08B", "No Tax on Pink"], ["M09", "Soul & Steel"], ["M10", "Two Hands"], ["M11", "Corner Store"], ["M12", "Bullets Ain't Free"], ["M13", "Static on the Line"], ["M14", "Take the Relay"], ["M15", "Three-Way"], ["M16", "Factory Floor"], ["M17", "Dress the Empire"], ["M18", "Big Ledger"], ["M19", "Second Block"], ["M20", "The Receipts"], ["M21", "Heat Wave"], ["M22", "Vera's Table"], ["M23", "Block by Block"], ["M24", "Pink Cloud Empire"]];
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
    list.innerHTML=MISSIONS.map(([id,t],i)=>
      '<div style="font:700 14px/1.4 system-ui;padding:7px 10px;margin:5px 0;border-radius:10px;background:rgba(255,255,255,'+(i===0?'.16':'.06')+');border-left:4px solid '+(i===0?'#ffd23f':'#7b2eff')+'">'+
      id+' · '+t+(i===0?' <small style="color:#ffd7ea">— playable now, below</small>':'')+'</div>').join('');
    let M = api ? api.create() : null;
    const NEXT={wake_home:['wake','▶ Wake up'],papa_agm_plt:['talk_papa','💬 Talk to Papa AGM'],
      sell_plushie:['sell_plushie','🧸 Sell the plushie (+$60)'],buy_bullets:['buy_bullets','🔫 Buy bullets ($40 / 24)'],
      rival_receipt:['meet_receipt','🧾 Meet Receipt']};
    function render(effects){
      if(!M){now.textContent='Story engine failed to load.';return;}
      const o=M.objective(), s=M.state();
      now.innerHTML='🎯 <b>'+o.text+'</b><br><small style="color:#ffd7ea">Beat: '+o.beat+
        ' · Cash $'+(s.cash??0)+' · Bullets '+(s.bullets??s.ammo??0)+'</small>'+
        (effects&&effects.length?'<br>'+effects.filter(e=>e.type==='dialogue').map(e=>'<small>'+(e.speaker?'<b>'+e.speaker+':</b> ':'')+'“'+e.text+'”</small>').join('<br>'):'');
      btns.innerHTML='';
      const mk=(label,fn)=>{const b=document.createElement('button');b.textContent=label;
        b.style.cssText='flex:1;min-height:52px;border-radius:14px;border:2px solid #ffd23f;background:rgba(255,46,154,.25);color:#fff;font:900 15px system-ui;cursor:pointer';
        b.onclick=fn;btns.appendChild(b);};
      if(M.isComplete()){ mk('↺ Replay Mission 1',()=>{M=api.create();render();}); return; }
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
    });
    window.__storyMissions={missions:MISSIONS,mission:()=>M,render};
  };
  attach();
  return {missions:MISSIONS};
}
