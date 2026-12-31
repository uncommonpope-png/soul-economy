// modules/eye-brains.js — Surgeon tick 2026-12-30 (foundation only, CPL
// untouched): Eye brains into CPL foundation. All 24 brain modules ship
// byte-exact in modules/eye/ (copied from eye-watch/modules, cmp-verified).
// This adapter actually RUNS them: one fixed-step Eye loop, kill chain
// wired (loot burst + faction heat + bark), faction economy ticking in
// the economy phase, loot ticking in world phase. Pauses inside the
// blueprint void city (same gate as mechanics-street). Phone "Eye" app
// shows the live audit and can fire a SIM test kill through the chain
// (dispatches cpl:eye-test-kill; no world NPC dies).
import { createEyeLoop, wireKillChain, PHASES } from './eye/eye-loop-brain.js';
import { createFactionBrain } from './eye/faction-brain.js';
import { createLoot } from './eye/plushie-loot-brain.js';
import { BarkDirector } from './eye/gangster-bark-brain.js';

// Dec 31 audit fix: only these 4 actually run in this adapter (eye loop +
// faction economy + loot tick + bark via the kill chain). The other 20
// ship exact in modules/eye/ but are NOT wired/running yet — the phone
// used to overclaim "24 RUNNING".
export const EYE_RUNNING = ['eye-loop', 'faction', 'plushie-loot', 'gangster-bark'];
export const EYE_BRAINS = [
  'adaptive-quality-governor','auto-aim','chill-moment','chunk-window',
  'creator-ledger','creator-session','dialogue-map','draw-call-census',
  'economy','eye-loop','faction','fire-control','gangster-bark',
  'god-mode','kill-confirm','movement-run','phone-hud','plushie-loot',
  'population','recruit','shop-customer','soundboard','traffic-lane',
  'voice-variation',
];

// The 5 gangs at their own void cities (faction-void-cities.js homes).
const GANGS = [
  ['pink','Soul Home'],['receipts','Arena Core'],['teal','New City'],
  ['police','Neon Citadel'],['facets222','Soul Arena'],
];

export function installEyeBrains(){
  const loop = createEyeLoop({});
  const faction = createFactionBrain({});
  for (const [id, home] of GANGS) faction.addFaction(id, [home]);
  const loot = createLoot({});
  const bark = new BarkDirector({});
  wireKillChain(loop, { loot, faction, bark });

  const feed = [];
  for (const t of ['loot-drop','loot-collect','bark-play','bark-refused','kill-duplicate-refused'])
    loop.on(t, ev => feed.unshift({ t, at: +loop.simTime.toFixed(1) }));
  loop.on('kill', ev => feed.unshift({ t:'kill '+ev.shooterFaction+'→'+ev.victimFaction, at:+loop.simTime.toFixed(1) }));

  // Real systems in named phases: faction turf economy + loot physics.
  if (typeof faction.tick === 'function')
    loop.addSystem('economy','faction', dt => faction.tick(dt));
  else if (typeof faction.tickEconomy === 'function')
    loop.addSystem('economy','faction-economy', dt => faction.tickEconomy(dt));
  if (typeof loot.tick === 'function')
    loop.addSystem('world','loot', dt => loot.tick(dt));

  let testKills = 0;
  function testKill(){
    testKills++;
    const a = GANGS[testKills % GANGS.length][0];
    const b = GANGS[(testKills + 1) % GANGS.length][0];
    loop.emit('kill', { victimId:'eye-test-'+testKills, shooterId:'player',
      shooterFaction:a, victimFaction:b, x:0, z:0, lootCount:10 });
    // real cpl event for listeners — labeled sim: no world NPC dies
    try { dispatchEvent(new CustomEvent('cpl:eye-test-kill',
      { detail: { sim: true, shooterFaction: a, victimFaction: b,
                  n: testKills } })); } catch (e) {}
    return { shooter:a, victim:b, sim:true };
  }

  // Drive the fixed-step loop via unified engine tick (fallback to rAF standalone).
  const _eyeStep = (dt) => {
    const _dt = Math.min(dt, 0.1);
    if (window.__bp && window.__bp.active) return;
    loop.frame(_dt);
  };
  if (window.__cplRegisterTick) {
    window.__cplRegisterTick('eye-brains', _eyeStep);
  } else {
    let last = performance.now();
    (function raf(now){
      requestAnimationFrame(raf);
      const dt = (now - last) / 1000; last = now;
      _eyeStep(dt);
    })(performance.now());
  }
  const running = true;

  const api = { loop, faction, loot, bark, brains: EYE_BRAINS, phases: PHASES,
    runningBrains: EYE_RUNNING, feed, testKill, get running(){ return running; },
    audit: () => ({ runningCount: EYE_RUNNING.length,
      shippedCount: EYE_BRAINS.length, runningBrains: [...EYE_RUNNING],
      steps: loop.audit.steps, simTime: +loop.simTime.toFixed(1),
      events: loop.audit.events, errors: loop.audit.errors.length,
      kills: loop.blackboard.kills || 0, supply: loop.blackboard.supply || 0,
      phaseRuns: { ...loop.audit.phaseRuns } }) };
  window.__eye = api;

  // Phone app: live audit + brain roster + real test-kill button.
  let tries = 0;
  const attach = () => {
    const phone = document.getElementById('pce-phone');
    if (!phone) { if (++tries < 40) setTimeout(attach, 500); return; }
    if (phone.querySelector('[data-app="eye"]')) return;
    const btn = document.createElement('button');
    btn.className = 'pce-app'; btn.dataset.app = 'eye';
    btn.innerHTML = '<i style="background:linear-gradient(145deg,#00e5ff,#7b2eff)">👁</i>Eye';
    phone.querySelector('#pce-ph-apps').appendChild(btn);
    const page = document.createElement('div');
    page.className = 'pce-ph-page'; page.dataset.page = 'eye';
    page.innerHTML =
      '<div class="pce-ph-sec">👁 EYE BRAINS — ' + EYE_RUNNING.length + ' RUNNING · ' +
        EYE_BRAINS.length + ' SHIPPED (' + (EYE_BRAINS.length - EYE_RUNNING.length) + ' not wired yet)</div>' +
      '<div data-eye-audit style="font:700 14px system-ui;color:#c8f7ff;line-height:1.5">starting…</div>' +
      '<button data-eye-kill style="width:100%;min-height:52px;margin:12px 0;border-radius:14px;border:2px solid #ff2e9a;background:rgba(255,46,154,.25);color:#fff;font:900 15px system-ui;cursor:pointer">⚔ SIM test kill chain (Eye sim — loot + heat + bark, no world NPC dies)</button>' +
      '<div data-eye-feed style="font:700 13px system-ui;color:#ffd7ea;line-height:1.5"></div>' +
      '<div style="font:900 14px system-ui;margin:12px 0 6px;color:#ffd7ea">BRAINS (modules/eye/) — ▶ running · ○ shipped, not wired</div>' +
      EYE_BRAINS.map(b => '<div style="font:700 13px system-ui;color:' +
        (EYE_RUNNING.includes(b) ? '#2ee6c8' : '#9a8fb0') + ';padding:3px 0">' +
        (EYE_RUNNING.includes(b) ? '▶ ' : '○ ') + b + '</div>').join('');
    phone.querySelector('#pce-ph-appview').appendChild(page);
    const render = () => {
      const a = api.audit();
      page.querySelector('[data-eye-audit]').innerHTML =
        'steps ' + a.steps + ' · sim ' + a.simTime + 's · events ' + a.events +
        ' · errors ' + a.errors + '<br>kills ' + a.kills + ' · plushie supply ' + a.supply +
        '<br>phases: ' + PHASES.join(' → ');
      page.querySelector('[data-eye-feed]').innerHTML =
        feed.slice(0, 8).map(f => f.at + 's — ' + f.t).join('<br>');
    };
    page.querySelector('[data-eye-kill]').addEventListener('click', () => { testKill(); setTimeout(render, 120); });
    btn.addEventListener('click', () => {
      phone.querySelector('#pce-ph-home').style.display = 'none';
      phone.querySelector('#pce-ph-appview').style.display = 'block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg => pg.classList.toggle('pce-on', pg.dataset.page === 'eye'));
      phone.querySelector('#pce-ph-pagetitle').textContent = '👁 Eye Brains';
      render();
    });
    setInterval(() => { if (page.classList.contains('pce-on')) render(); }, 1000);
  };
  attach();
  return api;
}
