// rob-cutscene-dec31.js — Pope Dec31: "Why can't I attack NPCs and rob them?
// Where are the cutscenes?" G = stick up nearest NPC (hands-up, choices,
// cash/plushie to ONE wallet, witness heat, flee). T = talk cutscene.
// Letterbox director: named speaker, large subtitles, choices, skip.
// Camera/zoom untouched. No rAF (250ms interval). Original names only.
export function installRobCutscene(ctx){
  if(window.__robCutscene) return window.__robCutscene;
  const player=(ctx&&ctx.player)||(window.CPL_FOUNDATION&&window.CPL_FOUNDATION.player);
  const notify=t=>{ try{ if(window.__pinkNotify)window.__pinkNotify(t); }catch(e){} };
  const walletAdd=(n,r)=>{ try{ if(window.__cplWallet)return window.__cplWallet.add(n,r); }catch(e){} return 0; };
  let active=false,current=null,choiceCb=null,robs=0;
  try{ robs=+localStorage.getItem('cpl-robs-v1')||0; }catch(e){}

  // ---- letterbox cutscene UI ----
  const bar=document.createElement('div');
  bar.style.cssText='position:fixed;inset:0;z-index:90;pointer-events:none;display:none;font-family:system-ui';
  bar.innerHTML='<div style="position:absolute;top:0;left:0;right:0;height:11vh;background:#000"></div>'
    +'<div style="position:absolute;bottom:0;left:0;right:0;height:11vh;background:#000"></div>'
    +'<div id="rc-sub" style="position:absolute;left:50%;bottom:13vh;transform:translateX(-50%);width:min(860px,94vw);background:rgba(5,5,12,.92);border:2px solid #ff77cc;border-radius:16px;padding:14px 18px;color:#fff;pointer-events:auto">'
    +'<div id="rc-who" style="font:900 15px system-ui;color:#ff9ad5;letter-spacing:.08em"></div>'
    +'<div id="rc-line" style="font:800 22px/1.35 system-ui;margin:4px 0 10px"></div>'
    +'<div id="rc-choices" style="display:flex;gap:10px;flex-wrap:wrap"></div>'
    +'<div style="font:700 13px system-ui;color:#bbb;margin-top:8px">Space / Esc = skip</div></div>';
  document.body.appendChild(bar);
  const who=bar.querySelector('#rc-who'),line=bar.querySelector('#rc-line'),ch=bar.querySelector('#rc-choices');

  function show(whoTxt,lineTxt,choices,cb){
    active=true;choiceCb=cb||null;bar.style.display='block';
    who.textContent=whoTxt;line.textContent=lineTxt;ch.innerHTML='';
    (choices||['Continue']).forEach((c,i)=>{
      const b=document.createElement('button');b.textContent=(i+1)+'. '+c;
      b.style.cssText='min-height:52px;padding:10px 18px;border-radius:12px;border:2px solid #ff77cc;background:#2a0f22;color:#fff;font:900 17px system-ui;cursor:pointer';
      b.onclick=()=>pick(i);ch.appendChild(b);
    });
  }
  function end(){ if(current&&current.group)current.group.rotation.z=0; active=false;current=null;choiceCb=null;bar.style.display='none'; }
  function pick(i){ const cb=choiceCb; if(cb){choiceCb=null;cb(i);} else end(); }

  const SCENES={
    'raid-incoming':[['📡 RADIO','Ships on the horizon. A faction is raiding — get ready.']],
    'market-intro':[['🧸 MARKET ROW','Stalls open, workers hauling plushies. Talk with T, stick somebody up with G — witnesses talk.']],
    'first-money':[['👑 PAPA AGM','First money is the hardest money. Earn it, take it, or trade for it — the city remembers which.']],
  };
  function play(id){
    const s=SCENES[id]; if(!s||active)return false;
    let i=0; const step=()=>{ if(i>=s.length){end();return;} show(s[i][0],s[i][1],['Continue'],()=>{i++;step();}); };
    step(); return true;
  }

  // ---- nearest NPC ----
  function nearest(maxD){
    const st=window.__playable&&window.__playable.state; if(!st||!player)return null;
    let best=null,bd=maxD||4.5;
    for(const f of st.fighters){ if(!f.alive||f.kind==='ally')continue;
      const d=Math.hypot(f.x-player.position.x,f.z-player.position.z);
      if(d<bd){bd=d;best=f;} }
    return best?{f:best,d:bd}:null;
  }
  const nameOf=f=>(f.faction&&f.faction.name?f.faction.name+' ':'')+(f.kind==='civ'?'shopper':'soldier');

  function rob(){
    if(active)return false;
    const n=nearest(4.5);
    if(!n){ notify('🖐️ Nobody close enough to rob — walk up to an NPC, press G'); return false; }
    const f=n.f; current=f;
    const now=Date.now();
    if(f._robbedAt&&now-f._robbedAt<180000){ notify('😤 "You already took everything!" — find somebody else'); return false; }
    // hands-up: freeze + tilt, stop provoking
    f._robbedAt=now; f.provoked=0; if(f.group)f.group.rotation.z=0.12;
    const cash=25+Math.floor(Math.random()*95);
    const witness=(window.__playable.state.fighters||[]).some(o=>o!==f&&o.alive&&o.active&&Math.hypot(o.x-f.x,o.z-f.z)<26);
    show('🖐️ STICK-UP — '+nameOf(f).toUpperCase(),
      '"Whoa — easy! Take it, just don\'t shoot!"'+(witness?'  (witnesses nearby — heat will rise)':'  (nobody watching)'),
      ['Take the cash ($'+cash+')','Take a plushie','Let them go'],
      i=>{
        if(f.group)f.group.rotation.z=0;
        if(i===0){ walletAdd(cash,'rob-npc'); robs++; notify('💵 Robbed '+nameOf(f)+' +$'+cash+(witness?' · witnesses saw you':' · clean getaway')); }
        else if(i===1){ try{window.__playable.addSupply&&window.__playable.addSupply(1);}catch(e){}
          walletAdd(10,'rob-plushie'); robs++; notify('🧸 Took a plushie off '+nameOf(f)+' (+supply, +$10)'); }
        else notify('🕊️ You let '+nameOf(f)+' go. Love +1 in their book.');
        try{localStorage.setItem('cpl-robs-v1',String(robs));}catch(e){}
        try{window.dispatchEvent(new CustomEvent('cpl:rob',{detail:{cash:i===0?cash:0,witness,kind:f.kind}}));}catch(e){}
        // flee: shove them away from player, scared timer the AI already reads
        const dx=f.x-player.position.x,dz=f.z-player.position.z,L=Math.hypot(dx,dz)||1;
        f.x+=dx/L*6; f.z+=dz/L*6; f.scaredUntil=Date.now()+8000;
        end();
      });
    return true;
  }
  function talk(){
    if(active)return false;
    const n=nearest(4.5);
    if(!n){ notify('💬 Nobody close — walk up to an NPC, press T'); return false; }
    const f=n.f, lines=[
      '"Market\'s busy today. Rosa pays fair, Receipts don\'t."',
      '"You hear about the ships? Everybody\'s raiding everybody."',
      '"Pink block\'s the only safe ground. Remember that."',
      '"Buy low on Market Row, sell where the heat is."'];
    show('💬 '+nameOf(f).toUpperCase(),lines[Math.floor(Math.random()*lines.length)],
      ['Any work?','Stay safe'],i=>{ notify(i===0?'📱 Check phone Missions / Hits / Deals':'👋 "You too."'); end(); });
    return true;
  }

  // ---- prompt pill (only near an NPC) ----
  const pill=document.createElement('div');
  pill.style.cssText='position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:65;display:none;background:rgba(8,8,16,.92);border:2px solid #ffd166;border-radius:999px;padding:10px 18px;color:#fff;font:900 16px system-ui;pointer-events:none';
  document.body.appendChild(pill);
  setInterval(()=>{ if(active){pill.style.display='none';return;}
    const n=nearest(4.5);
    pill.style.display=n?'block':'none';
    if(n)pill.textContent='G 🖐️ ROB · T 💬 TALK — '+nameOf(n.f);
  },250);

  addEventListener('keydown',e=>{
    if(active){ if(e.code==='Space'||e.code==='Escape'){e.preventDefault();end();}
      else if(e.code==='Digit1')pick(0); else if(e.code==='Digit2')pick(1); else if(e.code==='Digit3')pick(2);
      return; }
    if(e.code==='KeyG'&&!e.repeat)rob();
    if(e.code==='KeyT'&&!e.repeat)talk();
  });

  const api={rob,talk,play,end,get active(){return active;},get robs(){return robs;},
    audit:()=>({active,robs,near:!!nearest(4.5),scenes:Object.keys(SCENES)})};
  window.__robCutscene=api; window.__cutsceneDirector=api; // playable raid hook
  return api;
}
