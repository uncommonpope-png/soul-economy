// modules/radio-phone.js — Surgeon tick 2026-12-30 (foundation only,
// CPL untouched): Larry June radio into the exact blueprint phone.
// Exact station data = modules/radio-tracks.json (byte-copy of
// pink-cloud-game/radio/tracks.json: 8 verified tracks). Playback is the
// OFFICIAL Spotify embed, unaltered, exactly as radio/radio-embed.html
// ships it — no download/cache/extract, no mixing. Legal truth from
// radio/REPORT.md, labeled in-app: prototype/non-commercial only;
// commercial game needs sync+master licenses or Spotify written approval.
export function installRadioPhone(){
  let tries=0, data=null;
  const attach=()=>{
    const phone=document.getElementById('pce-phone');
    if(!phone){ if(++tries<40) setTimeout(attach,500); return; }
    if(phone.querySelector('[data-app="radio"]')) return;
    const apps=phone.querySelector('#pce-ph-apps');
    const btn=document.createElement('button');btn.className='pce-app';btn.dataset.app='radio';
    btn.innerHTML='<i style="background:linear-gradient(145deg,#1db954,#120a18)">📻</i>Radio';
    apps.appendChild(btn);
    const page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='radio';
    page.innerHTML='<div class="pce-ph-sec">📻 LARRY JUNE RADIO — REAL SONGS</div>'+
      '<p style="font:700 13px system-ui;color:#ffd7ea;margin:8px 0">Real songs via official Spotify embed, unaltered. Full playback with your Spotify account. Prototype / non-commercial only — commercial game needs sync+master license or Spotify written approval.</p>'+
      '<div data-radio-embed></div>'+
      '<div data-radio-tracks style="margin-top:10px;display:grid;gap:8px"></div>';
    phone.querySelector('#pce-ph-appview').appendChild(page);
    let loaded=false;
    const load=async()=>{
      if(loaded) return; loaded=true;
      // Official embed, byte-same src/allow as radio/radio-embed.html.
      page.querySelector('[data-radio-embed]').innerHTML=
        '<iframe src="https://open.spotify.com/embed/artist/1grN0519h2zYqpRtYbDZAl?utm_source=generator" '+
        'allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" '+
        'style="width:100%;height:352px;border:0;border-radius:12px"></iframe>';
      try{
        data=await (await fetch('modules/radio-tracks.json')).json();
        const box=page.querySelector('[data-radio-tracks]');
        box.innerHTML=data.tracks.map(t=>
          '<a href="'+t.url+'" target="_blank" rel="noopener" style="display:block;padding:12px;border-radius:14px;'+
          'border:2px solid #1db954;background:rgba(29,185,84,.16);color:#fff;font:900 14px system-ui;text-decoration:none">'+
          '▶ '+t.title+(t.explicit?' [E]':'')+' — '+t.artist+'<br><span style="font:700 12px system-ui;color:#9fe8bb">Listen on Spotify</span></a>'
        ).join('');
        window.__radio={tracks:data.tracks,artist:data.artist};
      }catch(e){ loaded=false; console.warn('radio tracks',e); }
    };
    btn.addEventListener('click',()=>{
      phone.querySelector('#pce-ph-home').style.display='none';
      phone.querySelector('#pce-ph-appview').style.display='block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg=>pg.classList.toggle('pce-on',pg.dataset.page==='radio'));
      phone.querySelector('#pce-ph-pagetitle').textContent='📻 Radio';
      load();
    });
  };
  attach();
  return {get tracks(){return data?data.tracks:[]}};
}
