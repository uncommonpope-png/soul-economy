// modules/rigs-roster-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building 84 typed rigs into CPL foundation
// phone. Roster data exact field-for-field from
// rigs-way-more/typed-catalog.json (modules/rigs-roster-data.json:
// name/pack/type/weapon/socket/joints/clip_count/relevant clips/license/
// status, no invented rigs). All 84 CC0-1.0. GLB bodies stay lazy on
// demand, never bulk-pushed; Mage/Archer/Skeleton heroes already stand
// at faction void cities via archers-magicians.js. Screen clean.
export function installRigsRosterPhone(){
  let rigs=null,page=null,msg='Loading 84-rig roster…',filter='all',picked=null;
  const api={ get rigs(){return rigs;},
    audit:()=>({count:rigs?rigs.length:0,
      packs:rigs?Object.fromEntries([...new Set(rigs.map(r=>r.pack))]
        .map(p=>[p,rigs.filter(r=>r.pack===p).length])):{},
      licenses:rigs?[...new Set(rigs.map(r=>r.license))]:[],
      picked:picked?picked.name:null,
      names:rigs?rigs.map(r=>r.name):[]}) };
  window.__rigsRoster=api;
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  function render(){
    if(!page) return;
    if(!rigs){ page.innerHTML='<div class="pce-ph-sec">🧍 84 TYPED RIGS</div>'+
      '<div style="font:700 14px system-ui;color:#ffd7ea">'+esc(msg)+'</div>'; return; }
    const packs=[...new Set(rigs.map(r=>r.pack))];
    const shown=filter==='all'?rigs:rigs.filter(r=>r.pack===filter);
    page.innerHTML=
    '<div class="pce-ph-sec">🧍 84 TYPED RIGS</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">'+rigs.length+
    ' rigs · all CC0 · GLB bodies load on demand (lazy) · heroes already at faction cities</div>'+
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">'+
    ['all',...packs].map(p=>'<button data-pack="'+esc(p)+'" style="min-height:40px;border-radius:10px;'+
      'border:2px solid '+(filter===p?'#ffd23f':'#2ee6c8')+';background:rgba(46,230,200,.14);color:#fff;'+
      'font:900 12px system-ui;cursor:pointer;padding:6px 10px">'+esc(p==='all'?'All 84':p)+
      (p==='all'?'':' ('+rigs.filter(r=>r.pack===p).length+')')+'</button>').join('')+'</div>'+
    (picked?'<div style="border:2px solid #ffd23f;border-radius:12px;padding:10px;margin:8px 0;'+
      'background:rgba(255,210,63,.12);color:#fff;font:700 13px system-ui"><b style="font-size:16px">'+
      esc(picked.name)+'</b> · '+esc(picked.type)+'<br>pack '+esc(picked.pack)+' · joints '+picked.joints+
      ' · clips '+picked.clip_count+' · '+esc(picked.license)+
      '<br>weapon: '+esc(picked.weapon||'—')+'<br>socket: '+esc(picked.socket||'—')+
      '<br>verified clips: '+esc((picked.relevant_clips_verified||[]).join(', ')||'—')+
      '<br>'+esc(picked.status||'')+'</div>':'')+
    shown.map(r=>'<button data-rig="'+esc(r.name)+'" style="display:block;width:100%;min-height:48px;'+
      'margin:6px 0;border-radius:12px;border:2px solid '+(picked&&picked.name===r.name?'#ffd23f':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;'+
      'padding:8px 12px">'+esc(r.name.replace(/\.glb$/,''))+' · '+esc(r.type)+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">'+esc(r.pack)+' · joints '+r.joints+
      ' · clips '+r.clip_count+'</span></button>').join('')+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+esc(msg)+'</div>';
    page.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>{ filter=b.dataset.pack; render(); });
    page.querySelectorAll('[data-rig]').forEach(b=>b.onclick=()=>{
      picked=rigs.find(r=>r.name===b.dataset.rig);
      if(window.__spawnRig)window.__spawnRig(picked.name);
      // honest body label: only rigs in playable's shipped lists spawn as
      // themselves; the rest fall back to the default fighter body
      let shipped=null;
      try{ const R=window.__playable&&window.__playable.RIGS;
        const ALIAS={mage:'heroes/mage',skeleton_mage:'heroes/skeleton-mage',rogue_hooded:'heroes/archer-rogue-hooded',skeleton_rogue:'heroes/skeleton-archer'};
        const key=picked.name.replace(/\.glb$/i,'').toLowerCase();
        const mapped=(ALIAS[key]||key).toLowerCase();
        if(R) shipped=[...(R.elite||[]),...(R.hero||[]),...(R.minion||[]),...(R.civ||[])]
          .some(n=>{const s=String(n).toLowerCase(); return s===key || s===mapped;});
      }catch(e){}
      msg='Picked '+picked.name+(shipped===true?' — real rig body spawning in front of you.'
        :shipped===false?' — body not shipped yet, default fighter spawns instead (honest fallback).'
        :' — spawning in front of you.');
      render(); });
  }

  fetch(new URL('./rigs-roster-data.json', import.meta.url).href)
    .then(r=>r.json()).then(d=>{ rigs=d; msg='Tap a rig for weapon, socket and verified clips.'; render(); })
    .catch(e=>{ msg='Rigs roster failed: '+e.message; render(); });

  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="rigs"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='rigs';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#2ee6c8,#ff2e9a)">🧍</i>Rigs 84';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='rigs';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
