// modules/clothes-wardrobe-phone.js — Surgeon tick 2026-12-30 (foundation
// only, CPL untouched): Everything Building clothes redo into CPL foundation
// phone as Wardrobe. Real data scanned from market/clothes-redo/*/REPORT.md
// (4 sculpted outfits, 5 refs/piece, 20 sculpt points each, wearing renders
// on main-8 characters). Pope graded old clothes horrible; redo grade owed.
// Outfit GLB bodies stay lazy (never bulk-pushed). Screen clean.
export function installClothesWardrobePhone(){
  let data=null,page=null,picked=null,msg='Loading Wardrobe…';
  try{picked=localStorage.getItem('wardrobe-pick')||null}catch(e){}
  const api={ audit:()=>({outfits:data?data.outfits.length:0,
    slugs:data?data.outfits.map(o=>o.slug):[],picked,
    totalRefs:data?data.outfits.reduce((a,o)=>a+o.refImages,0):0}) };
  window.__wardrobePhone=api; if(!window.__wardrobe) window.__wardrobe=api; // wardrobe-foundation owns __wardrobe
  const esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function render(){
    if(!page) return;
    if(!data){ page.innerHTML='<div class="pce-ph-sec">👗 WARDROBE</div>'+
      '<div style="font:700 14px system-ui;color:#ffd7ea">'+esc(msg)+'</div>'; return; }
    const sel=data.outfits.find(o=>o.slug===picked);
    page.innerHTML=
    '<div class="pce-ph-sec">👗 WARDROBE — clothes redo, fit the main 8</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">'+data.outfits.length+
    ' sculpted outfits · '+api.audit().totalRefs+' ref images total ('+
    data.outfits.map(o=>o.refImages).join('/')+' per outfit) · '+
    (data.outfits[0]?data.outfits[0].points.length:0)+' sculpt points each · Pope grade owed (old clothes: horrible) · catalog picks are saved — body swap not wired yet</div>'+
    data.outfits.map(o=>'<button data-outfit="'+esc(o.slug)+'" style="display:block;width:100%;min-height:56px;'+
      'margin:6px 0;border-radius:12px;border:2px solid '+(picked===o.slug?'#ffd23f':'#ff2e9a')+
      ';background:rgba(255,46,154,.14);color:#fff;font:900 14px system-ui;cursor:pointer;text-align:left;padding:8px 12px">'+
      esc(o.title)+(picked===o.slug?' ✓ PICKED (saved)':'')+
      '<br><span style="font:700 12px system-ui;color:#ffd7ea">'+o.match+' MATCH / '+o.partial+
      ' PARTIAL of 20 · '+o.refImages+' ref images · '+(o.glbBytes/1048576).toFixed(1)+' MB GLB (lazy) · '+
      o.wearing.length+' wearing renders</span></button>').join('')+
    (sel?'<div style="border:2px solid #ffd23f;border-radius:12px;padding:10px;margin:8px 0;'+
      'background:rgba(255,210,63,.12);color:#fff;font:700 13px system-ui"><b style="font-size:15px">'+
      esc(sel.title)+'</b><br>'+esc(sel.grade)+'<br>Worn on: '+esc(sel.wearing.join(', ')||'—')+
      '<br><br>'+sel.points.map((p,i)=>(i+1)+'. '+esc(p)).join('<br>')+'</div>':'')+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin-top:10px">'+esc(msg)+'</div>';
    page.querySelectorAll('[data-outfit]').forEach(b=>b.onclick=()=>{
      picked=b.dataset.outfit;
      msg='Picked '+picked+' — saved catalog pick. Your body does not change yet; GLB swap still owed.';
      try{localStorage.setItem('wardrobe-pick',picked)}catch(e){}
      render(); });
  }
  fetch(new URL('./clothes-wardrobe-data.json', import.meta.url).href)
    .then(r=>r.json()).then(d=>{ data=d; msg='Tap an outfit to pick it (saved).'; render(); })
    .catch(e=>{ msg='Wardrobe failed: '+e.message; render(); });
  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="wardrobe"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='wardrobe';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#ff2e9a,#ffd23f)">👗</i>Wardrobe';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='wardrobe';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
