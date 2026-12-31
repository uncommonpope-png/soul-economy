// modules/soul-notes-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building Soul Notes into the exact blueprint
// phone. Data = modules/soul-notes-data.json, exact entries from
// soul-notes/all-soul-notes.json (136) + market packs (67) = 203 notes,
// lazy-fetched on first open (never at game start). Pope approved all
// yes + Add to Build Dec 29; Gemini 6 still to merge, not faked here.
export function installSoulNotesPhone(){
  let tries=0, notes=null, loading=null;
  // ADD TO BUILD queue (Dec 31 audit fix): used to build/queue nothing.
  // Persisted build queue — toggle per note, count shown, survives reload.
  const QUEUE_KEY='cpl-soul-notes-build-queue-v1';
  let buildQueue=[];
  try{ const s=JSON.parse(localStorage.getItem(QUEUE_KEY)||'[]');
    if(Array.isArray(s)) buildQueue=s.filter(x=>x&&x.id); }catch(e){}
  const saveQueue=()=>{ try{ localStorage.setItem(QUEUE_KEY,
    JSON.stringify(buildQueue)); }catch(e){} };
  const isQueued=id=>buildQueue.some(x=>x.id===id);
  function toggleQueue(n){
    if(isQueued(n.id)) buildQueue=buildQueue.filter(x=>x.id!==n.id);
    else buildQueue.push({ id:n.id, title:n.title, category:n.category,
      pack:n.pack, queuedAt:Date.now() });
    saveQueue();
    try{ dispatchEvent(new CustomEvent('cpl:soul-note-build-queue',
      { detail:{ id:n.id, queued:isQueued(n.id), count:buildQueue.length } })); }catch(e){}
    return isQueued(n.id);
  }
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function load(){
    if(notes) return notes;
    if(!loading) loading=fetch('modules/soul-notes-data.json').then(r=>{
      if(!r.ok) throw new Error('soul-notes-data '+r.status); return r.json();
    }).then(packs=>{
      notes=Object.entries(packs).flatMap(([pack,list])=>list.map(n=>({...n,pack})));
      return notes;
    });
    return loading;
  }
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="soulnotes"]')) return;
    const apps=phone.querySelector('#pce-ph-apps');
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='soulnotes';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#ffd23f)">📓</i>Soul Notes';
    apps.appendChild(btn);
    const page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='soulnotes';
    page.innerHTML='<div class="pce-ph-sec">📓 SOUL NOTES — 203 NOTES · BUILD QUEUE: <span data-sn-qcount>'+buildQueue.length+'</span> QUEUED</div>'+
      '<input data-sn-q placeholder="Search notes, categories…" style="width:100%;box-sizing:border-box;min-height:48px;border-radius:12px;border:2px solid #00e5ff;background:rgba(0,0,0,.45);color:#fff;font:700 15px system-ui;padding:0 12px;margin-bottom:8px">'+
      '<div data-sn-count style="font:800 13px system-ui;color:#ffd7ea;margin-bottom:8px">Tap a note for what / graft how / license / source.</div>'+
      '<div data-sn-list></div><div data-sn-detail style="display:none"></div>';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    const listEl=page.querySelector('[data-sn-list]'), detailEl=page.querySelector('[data-sn-detail]'),
          countEl=page.querySelector('[data-sn-count]'), qEl=page.querySelector('[data-sn-q]');
    function render(q=''){
      if(!notes){ listEl.innerHTML='<div style="color:#fff;font:800 15px system-ui">Loading 203 notes…</div>'; return; }
      const needle=q.trim().toLowerCase();
      const hits=notes.filter(n=>!needle||(n.title+' '+n.category+' '+n.pack+' '+n.what).toLowerCase().includes(needle));
      countEl.textContent=hits.length+' of '+notes.length+' notes · 🏗️ build queue: '+
        buildQueue.length+' queued (saved — tap a note, ADD TO BUILD toggles it)';
      const qc=page.querySelector('[data-sn-qcount]'); if(qc) qc.textContent=buildQueue.length;
      listEl.innerHTML=hits.slice(0,80).map(n=>
        '<button data-sn-id="'+esc(n.id)+'" style="display:block;width:100%;text-align:left;min-height:56px;margin-bottom:8px;border-radius:14px;border:2px solid '+(isQueued(n.id)?'#2ee6c8':'#ff2e9a')+';background:rgba(255,46,154,.18);color:#fff;font:800 14px system-ui;cursor:pointer;padding:8px 10px">'+
        esc(n.title)+'<br><span style="color:#ffd23f;font-size:12px">'+
        (isQueued(n.id)?'✓ QUEUED FOR BUILD':'＋ ADD TO BUILD')+' · '+esc(n.category)+' · '+esc(n.pack)+'</span></button>').join('')+
        (hits.length>80?'<div style="color:#ffd7ea;font:800 13px system-ui">Showing first 80 — search to narrow.</div>':'');
      listEl.querySelectorAll('[data-sn-id]').forEach(b=>b.addEventListener('click',()=>detail(b.dataset.snId)));
    }
    function detail(id){
      const n=notes.find(x=>x.id===id); if(!n) return;
      listEl.style.display='none'; qEl.style.display='none'; detailEl.style.display='block';
      detailEl.innerHTML='<button data-sn-back style="min-height:48px;border-radius:12px;border:2px solid #00e5ff;background:rgba(0,229,255,.2);color:#fff;font:900 15px system-ui;cursor:pointer;padding:0 16px">← All notes</button>'+
        '<div style="color:#fff;font:900 18px system-ui;margin:12px 0 6px">'+esc(n.title)+'</div>'+
        '<div style="color:#ffd23f;font:900 13px system-ui;margin-bottom:10px">'+
        (isQueued(n.id)?'✓ QUEUED FOR BUILD':'Not queued yet')+' · '+esc(n.category)+' · '+esc(n.pack)+
        ' · queue: '+buildQueue.length+'</div>'+
        '<button data-sn-queue style="display:block;width:100%;min-height:52px;margin-bottom:10px;border-radius:14px;border:2px solid '+
        (isQueued(n.id)?'#2ee6c8':'#ffd23f')+';background:rgba(255,210,63,.18);color:#fff;font:900 15px system-ui;cursor:pointer">'+
        (isQueued(n.id)?'✓ QUEUED — tap to remove from build queue':'🏗️ ADD TO BUILD')+'</button>'+
        [['WHAT',n.what],['GRAFT HOW',n.graft_how],['IMPACT',n.impact],['EFFORT',n.effort],['LICENSE',n.license]].map(([k,v])=>
          '<div style="color:#ffd7ea;font:900 13px system-ui;margin-top:10px">'+k+'</div><div style="color:#fff;font:600 14px/1.45 system-ui">'+esc(v)+'</div>').join('')+
        (n.source_url?'<a href="'+esc(n.source_url)+'" target="_blank" rel="noopener" style="display:block;margin-top:14px;color:#00e5ff;font:900 14px system-ui;word-break:break-all">Source: '+esc(n.source_url)+'</a>':'');
      detailEl.querySelector('[data-sn-queue]').addEventListener('click',()=>{
        toggleQueue(n); detail(id); render(qEl.value); });
      detailEl.querySelector('[data-sn-back]').addEventListener('click',()=>{
        detailEl.style.display='none'; listEl.style.display='block'; qEl.style.display='block';
        render(qEl.value); });
      page.scrollTop=0;
    }
    qEl.addEventListener('input',()=>render(qEl.value));
    btn.addEventListener('click',()=>{
      phone.querySelector('#pce-ph-home').style.display='none';
      phone.querySelector('#pce-ph-appview').style.display='block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg=>pg.classList.toggle('pce-on',pg.dataset.page==='soulnotes'));
      phone.querySelector('#pce-ph-pagetitle').textContent='📓 Soul Notes';
      render(qEl.value);
      load().then(()=>render(qEl.value)).catch(e=>{countEl.textContent='Notes failed to load: '+e.message;});
    });
    window.__soulNotes={load,get notes(){return notes;},render,detail,
      buildQueue:()=>buildQueue.map(x=>({ ...x })),toggleQueue,isQueued};
  };
  attach();
  return {load,get notes(){return notes;},
    buildQueue:()=>buildQueue.map(x=>({ ...x }))};
}
