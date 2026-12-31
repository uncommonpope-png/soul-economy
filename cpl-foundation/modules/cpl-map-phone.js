// modules/cpl-map-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Everything Building CPL module map into CPL foundation
// phone. Pope: "CPL good, no surgeon CPL" — CPL itself is locked and
// perfect; this app changes nothing in CPL or the world. It is the record
// of what the foundation took from CPL, piece by piece, so Pope can say
// want / don't-want on every piece in the phone.
// TRUTH: manifest claimed 204 modules; real scan of surgeon/CPL-MODULE-MAP.md
// verdict tables = 110 pieces (40 KEEP, 13 KEEP-SWIPED, 51 STRIP, 6 OPT
// Pope-call). App shows the scanned truth. Tap a piece to record Pope's
// own want/don't-want pick (localStorage); surgeon verdict stays visible.
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LABEL={'KEEP':'✓ WANT — kept','KEEP-SWIPED':'✓ WANT — foundation kept, buildings swiped',
  'STRIP':"✕ DON'T WANT — stripped",'OPT':'? POPE CALL — optional'};
const COLOR={'KEEP':'#2ee66b','KEEP-SWIPED':'#2ee6c8','STRIP':'#ff5470','OPT':'#ffd23f'};
export function installCplMapPhone(){
  let page=null,rows=null,filter='ALL',msg='Loading the 110 pieces…';
  let picks={};
  try{picks=JSON.parse(localStorage.getItem('cpl-map-picks')||'{}')}catch(e){}
  const counts=()=>rows?Object.fromEntries(['KEEP','KEEP-SWIPED','STRIP','OPT']
    .map(v=>[v,rows.filter(r=>r.verdict===v).length])):{};
  const api={ audit:()=>({pieces:rows?rows.length:0,counts:counts(),
    popePicks:Object.keys(picks).length,filter}) };
  window.__cplMap=api;
  function shown(){
    if(!rows) return [];
    if(filter==='WANT') return rows.filter(r=>r.verdict.startsWith('KEEP'));
    if(filter==='DONT') return rows.filter(r=>r.verdict==='STRIP');
    if(filter==='CALL') return rows.filter(r=>r.verdict==='OPT');
    return rows;
  }
  function render(){
    if(!page) return;
    const c=counts(), list=shown();
    const btn=(f,label)=>'<button data-cplf="'+f+'" style="flex:1;min-height:48px;border-radius:12px;cursor:pointer;'+
      'border:3px solid '+(filter===f?'#ffd23f':'#555')+';background:rgba(255,255,255,.08);color:#fff;'+
      'font:900 13px system-ui">'+label+'</button>';
    page.innerHTML=
    '<div class="pce-ph-sec">🗺️ CPL MAP — every piece, want / don\'t-want</div>'+
    '<div style="font:700 14px system-ui;color:#ffd7ea;margin:6px 0">'+
    'CPL is perfect and locked — nothing here changes CPL. This is what the foundation took, piece by piece. '+
    (rows?rows.length+' pieces scanned from the real map (manifest said 204; scan says '+rows.length+'): '+
      c['KEEP']+' kept · '+c['KEEP-SWIPED']+' foundation-kept/buildings-swiped · '+
      c['STRIP']+' stripped · '+c['OPT']+' your call.':'')+
    ' Tap any piece to record your own want / don\'t-want.</div>'+
    '<div style="display:flex;gap:6px;margin:8px 0">'+
    btn('ALL','All')+btn('WANT','✓ Want')+btn('DONT',"✕ Don't")+btn('CALL','? Your call')+'</div>'+
    '<div style="font:900 14px system-ui;color:#ffd23f;margin:4px 0">'+esc(msg)+'</div>'+
    list.map(r=>{const i=rows.indexOf(r),pick=picks[i];
      return '<button data-cplp="'+i+'" style="display:block;width:100%;text-align:left;margin:6px 0;padding:10px;'+
      'border-radius:14px;cursor:pointer;border:3px solid '+(pick?'#ffd23f':COLOR[r.verdict])+
      ';background:rgba(255,255,255,.06);color:#fff;font:700 14px system-ui">'+
      '<span style="color:'+COLOR[r.verdict]+';font-weight:900">'+LABEL[r.verdict]+'</span>'+
      (pick?' <span style="color:#ffd23f;font-weight:900">· POPE: '+(pick==='want'?'✓ WANT':"✕ DON'T WANT")+'</span>':'')+
      '<br><b>'+esc(r.what)+'</b>'+
      '<br><span style="color:#bbb">lines '+esc(r.lines)+' · '+esc(r.section)+'</span>'+
      (r.note?'<br><span style="color:#ddd">'+esc(r.note)+'</span>':'')+'</button>';}).join('');
    page.querySelectorAll('[data-cplf]').forEach(b=>b.onclick=()=>{
      filter=b.dataset.cplf; msg=shown().length+' pieces shown.'; render(); });
    page.querySelectorAll('[data-cplp]').forEach(b=>b.onclick=()=>{
      const i=b.dataset.cplp;
      picks[i]=picks[i]==='want'?'dont':(picks[i]==='dont'?undefined:'want');
      if(!picks[i]) delete picks[i];
      try{localStorage.setItem('cpl-map-picks',JSON.stringify(picks))}catch(e){}
      msg=picks[i]?('Recorded: Pope '+(picks[i]==='want'?'✓ WANTS':"✕ DON'T WANT")+' — '+rows[i].what)
                  :'Pick cleared — surgeon verdict stands.';
      render(); });
  }
  fetch(new URL('./cpl-map-data.json', import.meta.url).href).then(r=>r.json()).then(d=>{
    rows=d; msg=d.length+' pieces loaded. Tap one to record your pick.'; render();
  }).catch(e=>{ msg='Map data failed to load: '+e.message; render(); });
  let tries=0;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="cplmap"]')) return;
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='cplmap';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#2ee6c8,#1450b4)">🗺️</i>CPL Map';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='cplmap';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    render();
  };
  attach();
  return api;
}
