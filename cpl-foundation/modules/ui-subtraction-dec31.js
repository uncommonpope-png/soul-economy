// ui-subtraction-dec31.js — Betty, Pope Dec 31 2026 grade: "UI exactly the
// same, nothing ever changed." Subtraction, not addition. WHY nothing changed:
// playable-game + world-life append overlays to <html>, escaping clean-screen's
// body>* sweep; new HUD modules append to <body> and get swept INTO the phone.
// This module loads last, audits html>* + body>*, kills/restyles duplicates,
// and paints ONE persistent HUD: objective / wallet / health / ammo / XP / crosshair (+heat).
// Kept on screen: mousepad, FIRE, ONE crosshair (playable ticks), phone button,
// contextual prompt, NPC subtitle, hit feedback. Everything else: phone/hidden.
// Zoom untouched. No rAF (250ms poll). API: window.__uiSubtraction.audit()
export function installUiSubtraction(){
  if(typeof document==='undefined'||window.__uiSubtraction) return window.__uiSubtraction;
  const html=document.documentElement;
  const killed=[],restyled=[];
  const css=document.createElement('style');css.id='pink-ui-subtraction';
  css.textContent=`
  .pink-killed{display:none!important}
  /* ---- ONE HUD, no boxes/pills ---- */
  #pink-hud{position:fixed;inset:0;z-index:10015;pointer-events:none;
    font-family:system-ui,sans-serif;color:#fff}
  #pink-hud .ph{position:absolute;text-shadow:0 2px 6px #000,0 0 14px rgba(0,0,0,.8);font-weight:900}
  #ph-obj{left:16px;top:12px;max-width:min(430px,58vw);font-size:17px;line-height:1.3}
  #ph-obj small{display:block;font-size:12px;letter-spacing:.18em;color:#ff8fbf}
  #ph-wallet{right:16px;top:10px;text-align:right;font-size:26px;color:#7dffd4}
  #ph-heat{right:16px;top:44px;text-align:right;font-size:16px;color:#ffd700;letter-spacing:2px}
  #ph-health{left:18px;bottom:206px;font-size:19px}
  #ph-health .bar{width:150px;height:9px;border-radius:99px;background:rgba(255,255,255,.22);
    margin-top:4px;overflow:hidden}
  #ph-health .fill{height:100%;background:#ff5fa2;border-radius:99px;transition:width .25s}
  #ph-ammo{right:22px;bottom:158px;text-align:right;font-size:32px;line-height:1}
  #ph-ammo small{display:block;font-size:14px;color:#ffd7ea;margin-top:3px}
  #ph-ammo.low{color:#ff5566}
  #ph-xp{left:50%;bottom:14px;transform:translateX(-50%);width:min(420px,72vw);text-align:center;font-size:15px;color:#ffd23f}
  #ph-xp .bar{height:8px;border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden;margin-top:3px}
  #ph-xp .fill{height:100%;width:0%;background:linear-gradient(90deg,#ff5fa2,#ffd23f);transition:width .4s}
  #ph-cross{left:50%;top:50%;transform:translate(-50%,-50%);font-size:22px;line-height:1;color:#fff}
  #rpg-soul-hud{display:none!important} /* XP mirrored into ONE HUD; gain floater kept via #ph-xp-gain */
  #ph-xp-gain{left:50%;bottom:52px;transform:translateX(-50%);font-size:17px;color:#7dffd4}
  @media (max-width:520px){#ph-health{bottom:152px}#ph-ammo{bottom:124px;font-size:26px}
    #ph-obj{font-size:15px;max-width:52vw}}
  /* ---- phone button: unmistakable ---- */
  #pce-phone-btn{width:66px!important;height:78px!important;right:10px!important;top:38%!important;
    border-radius:18px!important;border:3px solid #fff!important;font-size:27px!important;
    background:linear-gradient(160deg,#ff2e88,#7b2eff)!important;
    box-shadow:0 6px 24px rgba(255,47,140,.65)!important;z-index:10016!important}
  #pce-phone-btn::after{content:"PHONE";display:block;font:900 11px system-ui;letter-spacing:.14em}
  /* ---- NPC talk = subtitle, not a pill ---- */
  .pink-subtitle{background:none!important;border:none!important;box-shadow:none!important;color:#fff!important;
    bottom:196px!important;font-size:18px!important;text-shadow:0 2px 6px #000,0 0 16px #000}
  /* ---- contextual prompt: one clean button ---- */
  .pink-prompt{border-radius:999px!important;background:rgba(10,4,24,.9)!important}
  /* ---- start screen clean: nothing bleeds over character pick ---- */
  body.pink-prestart #mousepad,body.pink-prestart #fireBtn,body.pink-prestart #pce-phone-btn,
  body.pink-prestart #pink-hud,body.pink-prestart #pps-peek,body.pink-prestart #rpg-soul-hud,body.pink-prestart #ammo-low-hud,body.pink-prestart #mp-home-btn{display:none!important}
  .pink-pick{background:linear-gradient(180deg,rgba(10,2,20,.55),rgba(30,2,34,.88))!important}
  .pink-pick>div:first-child{font-size:44px!important;letter-spacing:.04em}
  .pink-pick #pg-pick-grid button{border-radius:18px!important;min-height:64px;
    background:rgba(20,6,32,.92)!important;border:2px solid #ff5fa2!important}
  .pink-pick #pg-pick-grid button:hover{border-color:#fff!important;background:rgba(255,47,140,.85)!important}`;
  document.head.appendChild(css);

  // ---- the ONE HUD (on <html>: clean-screen sweep only eats body>*) ----
  const hud=document.createElement('div');hud.id='pink-hud';
  hud.innerHTML='<div class="ph" id="ph-obj"><small>OBJECTIVE</small><span></span></div>'+
    '<div class="ph" id="ph-wallet">$222</div><div class="ph" id="ph-heat"></div>'+
    '<div class="ph" id="ph-health">❤️ 100<div class="bar"><div class="fill" style="width:100%"></div></div></div>'+
    '<div class="ph" id="ph-ammo">—<small></small></div>'+
    '<div class="ph" id="ph-cross">+</div><div class="ph" id="ph-xp-gain"></div>'+
    '<div class="ph" id="ph-xp"><span>✨ LV 1</span><div class="bar"><div class="fill"></div></div></div>';
  html.appendChild(hud);
  const el=id=>hud.querySelector('#'+id);

  const kill=(node,why)=>{if(node&&!node.classList.contains('pink-killed')){
    node.classList.add('pink-killed');killed.push(why);}};
  const textOf=n=>(n.textContent||'').trim();

  function classify(){
    // html-level overlays (the ones that escaped every prior sweep)
    [...html.children].forEach(n=>{
      if(n===document.body||n===document.head||n.id==='pink-hud')return;
      const s=n.style||{},t=textOf(n);
      if(n.querySelector&&n.querySelector('#pg-pick-grid')){ // start / character pick
        if(!n.classList.contains('pink-pick')){n.classList.add('pink-pick');
          const title=n.children[0],sub=n.children[1];
          if(title)title.textContent='🌸 PINK CLOUD';
          if(sub)sub.textContent='Pick your soul. You start outside the city — walk north into Market Row, then Pink Cloud, the only safe block. Guns + ammo live in your phone 📱';
          restyled.push('start-screen');}
        document.body.classList.toggle('pink-prestart',s.display!=='none');
        return;}
      if(s.top==='22%')return kill(n,'playable-banner');
      if(s.top==='64px')return kill(n,'toast-duplicate');
      if(s.top==='118px'&&s.zIndex==='10025')return kill(n,'worldlife-toast');
      if(/^🏠 SAFE/.test(t))return kill(n,'safe-badge');
      if(n.querySelector&&n.querySelector('#wl-obj-x'))return kill(n,'worldlife-objective-box(mirrored)');
      if(s.bottom==='150px'&&s.zIndex==='10020'){ // NPC bark -> subtitle
        if(!n.classList.contains('pink-subtitle')){n.classList.add('pink-subtitle');restyled.push('bark-subtitle');}return;}
      if(n.tagName==='BUTTON'&&s.bottom==='118px'){n.classList.add('pink-prompt');return;}
      // playable crosshair ticks / hitmark / hurt / dmg numbers: THE feedback, keep
    });
    // body-level duplicates (some already swept into phone: leave those there)
    const byId=id=>document.getElementById(id);
    kill(byId('ui-hud-dec31'),'ui-hud-duplicate-crosshair/cluster');
    kill(byId('wc-chip'),'warcraft-chip(resources in phone Build)');
    kill(byId('mechanics-street-hud'),'mechanics-hud');
    kill(byId('cpl-obj-pill'),'director-objective-pill');
    kill(byId('archerBowBtn'),'bow-button(phone/key 5)');
    kill(byId('hud'),'index-hud');
    kill(byId('ammo-low-hud'),'low-ammo-pill(HUD ammo+phone)');
    kill(byId('toast'),'toast');kill(byId('err'),'err-toast');
    kill(byId('pce-hint'),'hint-pill');kill(byId('safestart-tutorial'),'tutorial-pill');
    kill(byId('mp-home-btn'),'multiplayer-home-pill(phone Crew)');
    kill(byId('cpl-crosshair'),'old-crosshair(one HUD crosshair)');
    // XP: hide RPG pill cluster, mirror into HUD in refresh()
    const rpg=byId('rpg-soul-hud'); if(rpg&&!rpg.classList.contains('pink-killed')){rpg.classList.add('pink-killed');killed.push('rpg-pill(XP in ONE HUD)');}
    document.querySelectorAll('body > div, body > button').forEach(n=>{
      const t=textOf(n),s=n.style||{};
      if(t==='+'&&s.zIndex==='25')return kill(n,'index-crosshair-duplicate');
      if(/^🔫 RIFLES/.test(t)||n.querySelector&&n.querySelector('#rifleStatus'))
        return kill(n,'rifles-hud(phone gun store)');
      if(t==='GOD'&&s.top==='12px')return kill(n,'god-toggle(phone/key G)');
    });
  }

  function objectiveText(){
    const x=document.getElementById('wl-obj-x');
    if(x&&x.parentElement&&x.parentElement.style.display!=='none'){
      const t=textOf(x.parentElement).replace(/✕\s*$/,'').trim();
      if(t)return t;}
    return 'Walk north — Market Row, then Pink Cloud (only safe block)';
  }
  function refresh(){
    classify();
    let s=null;try{s=window.__playableApp&&window.__playableApp.getState();}catch(e){}
    const cash=window.__cplWallet?window.__cplWallet.get():(s?s.money:222);
    el('ph-wallet').textContent='$'+Math.round(cash);
    el('ph-obj').querySelector('span').textContent=objectiveText();
    const hp=Math.max(0,Math.min(100,s?s.health:100));
    el('ph-health').firstChild.textContent='❤️ '+Math.round(hp);
    el('ph-health').querySelector('.fill').style.width=hp+'%';
    const ammo=el('ph-ammo');
    if(s){ammo.firstChild.textContent=s.mag+' / '+s.reserve;
      ammo.querySelector('small').textContent=(s.gunName||s.gun||'')+
        (s.mag<=0&&s.reserve<=0?' · DRY — buy ammo 📱':s.mag<=3?' · R RELOAD':'');
      ammo.classList.toggle('low',s.mag<=3);}
    const fire=document.getElementById('fireBtn'); // ammo lives once, above FIRE
    if(fire&&!/DRY|RELOADING/.test(fire.textContent)&&fire.textContent!=='🔥 FIRE')
      fire.textContent='🔥 FIRE';
    const lv=document.getElementById('rpg-lv'),rf=document.getElementById('rpg-fill'),rg=document.getElementById('rpg-gain');
    if(lv)el('ph-xp').querySelector('span').textContent=lv.textContent;
    if(rf)el('ph-xp').querySelector('.fill').style.width=rf.style.width||'0%';
    el('ph-xp-gain').textContent=rg?rg.textContent:'';
    const heat=s?Math.max(0,Math.min(5,Math.round(s.heat||0))):0;
    el('ph-heat').textContent=heat?'★'.repeat(heat)+'☆'.repeat(5-heat):'';
  }
  refresh();setInterval(refresh,250);
  const api={audit:()=>({killed:[...new Set(killed)],restyled:[...new Set(restyled)],
    prestart:document.body.classList.contains('pink-prestart'),
    hud:{objective:el('ph-obj').textContent,wallet:el('ph-wallet').textContent,
      health:el('ph-health').textContent,ammo:el('ph-ammo').textContent,xp:el('ph-xp').textContent,crosshair:'+'}}),refresh};
  window.__uiSubtraction=api;return api;
}
export default installUiSubtraction;
