// modules/jewelry-icebox-phone.js — Surgeon tick 2026-12-30 (foundation
// only, CPL untouched): Everything Building jewelry hero set into CPL
// foundation phone as Ice Box. Real data scanned from
// market/clothes-redo/jewelry-hero/REPORT.md + references.md (8 sculpted
// pieces, 5 refs each = 40, 20 sculpt points, 5 wrong/5 fixes, worn on
// main-8; rings not worn in shots, labeled). Pope: jewelry "not that bad"
// but needs references — refs shown per piece, grade owed. GLB body lazy.
export function installJewelryIceboxPhone(){
  let data=null,page=null,picked=null,msg='Loading Ice Box…';
  try{picked=localStorage.getItem('icebox-pick')||null}catch(e){}
  const api={ audit:()=>({pieces:data?data.pieces.length:0,
    slugs:data?data.pieces.map(p=>p.slug):[],picked,
    totalRefs:data?data.pieces.reduce((a,p)=>a+p.refImages,0):0}) };
  window.__icebox=api;
  const esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function render(){
    if(!page) return;
    if(!data){ page.innerHTML='<div class="pce-ph-sec">💎 ICE BOX</div>'+
      '<div style="font:700 14px system-ui;color:#ffd7ea">'+esc(msg)+'</div>'; return; }
    const sel=data.pieces.find(p=>p.slug===picked);
    page.innerHTML=
    '<div class="pce-ph-sec">💎 ICE BOX — jewelry hero set, worn main 8</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">'+data.pieces.length+
    ' sculpted pieces · 5 refs each ('+api.audit().totalRefs+') · '+data.points.length+' sculpt points · 5 wrong / 5 fixes · catalog picks saved, body swap not wired · '+
    data.objects+' objects · '+(data.glbBytes/1048576).toFixed(1)+' MB GLB (lazy) · Pope grade owed</div>'+
    data.pieces.map(p=>'<button data-piece="'+esc(p.slug)+'" style="display:block;width:100%;min-height:56px;'+
      'margin:6px 0;border-radius:12px;border:2px solid '+(picked===p.slug?'#ffd23f':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;padding:8px 12px">'+
      esc(p.title)+(picked===p.slug?' ✓ PICKED (saved)':'')+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">'+p.refImages+' refs · worn by '+esc(p.wornBy)+'</span></button>').join('')+
    (sel?'<div style="border:2px solid #ffd23f;border-radius:12px;padding:10px;margin:8px 0;'+
      'background:rgba(255,210,63,.12);color:#fff;font:700 13px system-ui"><b style="font-size:15px">'+
      esc(sel.title)+'</b> — worn by '+esc(sel.wornBy)+'<br><br>5 references:<br>'+
      sel.refNotes.map((n,i)=>(i+1)+'. '+esc(n)).join('<br>')+
      '<br><br>Sculpt points:<br>'+data.points.map((p,i)=>(i+1)+'. '+esc(p)).join('<br>')+
      '<br><br>5 wrong / 5 fixes:<br>'+data.wrongFixes.map((p,i)=>(i+1)+'. '+esc(p)).join('<br>')+'</div>':'')+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+esc(msg)+'</div>';
    page.querySelectorAll('[data-piece]').forEach(b=>b.onclick=()=>{
      picked=b.dataset.piece;
      msg='Picked: '+picked+' — saved catalog pick. Nothing is worn on your body yet.';
      try{localStorage.setItem('icebox-pick',picked)}catch(e){}
      render(); });
  }
  fetch(new URL('./jewelry-icebox-data.json', import.meta.url).href)
    .then(r=>r.json()).then(d=>{ data=d; msg='Tap a piece to pick it (saved).'; render(); })
    .catch(e=>{ msg='Ice Box failed: '+e.message; render(); });
  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="icebox"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='icebox';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ffd23f,#00e5ff)">💎</i>Ice Box';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='icebox';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
