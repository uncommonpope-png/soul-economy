// modules/empire/empire-world.js — connects empire-core to the live world.
//  * 3D site markers (pad + pole + banner + label) coloured by ownership state
//  * "Don's View" phone app: every district/site, owner colour, guards, income,
//    buy / staff / upgrade / collect / capture / smash / raze / repair / go-there
//  * walk-up prompt when you stand at a site
//  * real kills (via the director) clear guards; crew + wallet are the shared ones
// Runs on the single engine tick. No trademarks; Betty Plush / Soul Economy names.
import {
  createEmpire, buildWorld, TYPES, SIZES, TRACKS, TRACK_LABEL, TIER_LABEL,
  BUILDABLE, staffSlots, tillCap, DAY_SECONDS,
} from './empire-core.js';
import { createEmpireSocial, CRIME_RINGS, ROLES, TREATIES } from './empire-social.js';
import { installEco30World, TECH_AGES, WONDER_STAGES } from './ecosystem-30.js';
import { factionByVoidCity } from '../faction-void-cities.js';

const SAVE_KEY = 'cpl-empire-sites-v1';
const SOCIAL_KEY = 'cpl-empire-social-v1';
const STATE_COLOR = { vacant: 0x8899bb, neutral: 0xff9933, rival: 0xcc3344, yours: 0xff2e88, smashed: 0x552222 };
const STATE_LABEL = {
  vacant: 'For sale', neutral: 'Neutral camp', rival: 'Rival-owned', yours: 'Yours', smashed: 'Smashed',
};

export function installEmpireWorld({ THREE, scene, player }) {
  if (window.__cplEmpire) return window.__cplEmpire;
  const logErr = (s, e) => { if (window.__cplLogError) window.__cplLogError('empire:' + s, e); else console.warn('[empire:' + s + ']', e); };

  const wallet = window.__cplWallet || undefined;
  const E = createEmpire({
    wallet,
    crewTotal: () => ((window.__cplDirector && window.__cplDirector.state ? window.__cplDirector.state.crewHired || 0 : 0) + (S ? S.state.crew.filter(c => !c.defectedTo).length : 0)),
    onError: e => logErr('listener', e),
  });
  let S = null;
  buildWorld(E, {
    voidCities: window.__voidCities || [],
    factionOf: name => {
      const f = factionByVoidCity(name);
      return f ? { id: f.id === 'facets222' ? 'facets' : f.id, name: f.name, color: f.color } : null;
    },
  });
  S = createEmpireSocial({ empire: E, heroId: 'tag' });
  window.__cplEmpireSocial = S;
  const ECO = installEco30World({ THREE, scene, empire: E, social: S });
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (saved) E.load(saved);
    const sSaved = JSON.parse(localStorage.getItem(SOCIAL_KEY) || 'null');
    if (sSaved) S.load(sSaved);
  } catch (e) { logErr('load', e); }

  let saveT = 0;
  const save = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(E.serialize()));
      localStorage.setItem(SOCIAL_KEY, JSON.stringify(S.serialize()));
    } catch (e) { logErr('save', e); }
  };
  const queueSave = () => { clearTimeout(saveT); saveT = setTimeout(save, 800); };

  // ---------------- 3D markers ----------------
  const root = new THREE.Group();
  root.name = 'empire-sites';
  scene.add(root);
  const padGeo = new THREE.CylinderGeometry(2.4, 2.6, 0.3, 20);
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 7, 8);
  const bannerGeo = new THREE.BoxGeometry(2.4, 1.3, 0.1);
  const matCache = new Map();
  const mat = (hex, emissive) => {
    const k = hex + '|' + emissive;
    if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: emissive, roughness: 0.5 }));
    return matCache.get(k);
  };
  const markers = new Map();

  function sitePos(d, i, n) {
    if (d.id === 'market') {
      const xs = [-56, -28, 0, 28, 56];
      return { x: xs[i % 5], z: 41 };
    }
    const r = d.void ? 9 : 11;
    const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.6;
    return { x: d.center.x + Math.cos(a) * r, z: d.center.z + Math.sin(a) * r };
  }
  function makeLabel() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const tex = new THREE.CanvasTexture(c);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(8, 2, 1);
    spr.position.y = 9.6;
    return { canvas: c, tex, spr };
  }
  function drawLabel(m, site) {
    const g = m.label.canvas.getContext('2d');
    g.clearRect(0, 0, 256, 64);
    g.fillStyle = 'rgba(10,6,26,.85)';
    g.fillRect(0, 8, 256, 48);
    g.strokeStyle = '#' + STATE_COLOR[site.state].toString(16).padStart(6, '0');
    g.lineWidth = 3;
    g.strokeRect(1.5, 9.5, 253, 45);
    g.fillStyle = '#fff';
    g.font = '700 20px system-ui';
    g.textAlign = 'center';
    g.fillText(String(site.name).slice(0, 22), 128, 30);
    g.fillStyle = '#ffd7ea';
    g.font = '600 15px system-ui';
    const guards = site.defenders > 0 ? ' · ' + site.defenders + ' guard' + (site.defenders > 1 ? 's' : '') : '';
    g.fillText(STATE_LABEL[site.state] + guards, 128, 48);
    m.label.tex.needsUpdate = true;
  }
  function siteColor(site, d) {
    if (site.state === 'rival') {
      return (d.faction && d.faction.id === site.owner && d.faction.color) ? d.faction.color : STATE_COLOR.rival;
    }
    return STATE_COLOR[site.state] || 0x8899bb;
  }
  function refreshMarker(site) {
    const m = markers.get(site.id);
    if (!m) return;
    const d = E.districts.get(site.district);
    const col = siteColor(site, d);
    const sig = site.state + '|' + site.defenders + '|' + site.name + '|' + col;
    if (m.sig === sig) return;
    m.sig = sig;
    m.pad.material = mat(col, 0.45);
    m.banner.material = mat(col, 0.7);
    drawLabel(m, site);
  }
  for (const d of E.districts.values()) {
    d.siteIds.forEach((id, i) => {
      const site = E.sites.get(id);
      const p = sitePos(d, i, d.siteIds.length);
      site.pos = p;
      const g = new THREE.Group();
      g.position.set(p.x, d.center.y || 0, p.z);
      const pad = new THREE.Mesh(padGeo, mat(0x8899bb, 0.4));
      pad.position.y = 0.15;
      const pole = new THREE.Mesh(poleGeo, mat(0xdddddd, 0.1));
      pole.position.y = 3.6;
      const banner = new THREE.Mesh(bannerGeo, mat(0x8899bb, 0.6));
      banner.position.set(1.2, 6.3, 0);
      const label = makeLabel();
      g.add(pad, pole, banner, label.spr);
      g.visible = false;
      root.add(g);
      markers.set(id, { group: g, pad, banner, label, sig: '' });
      refreshMarker(site);
    });
  }
  const refreshAllMarkers = () => { for (const s of E.sites.values()) refreshMarker(s); };

  // ---------------- messages ----------------
  let flashEl = null;
  function flash(txt) {
    if (window.__cplDirector && window.__cplDirector.flash) { window.__cplDirector.flash(txt); return; }
    if (!flashEl) {
      flashEl = document.createElement('div');
      flashEl.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:10002;background:rgba(10,6,26,.9);border:2px solid #ff2e88;border-radius:12px;padding:6px 12px;color:#fff;font:800 13px system-ui;pointer-events:none;max-width:92vw;text-align:center;opacity:0;transition:opacity .2s';
      document.body.appendChild(flashEl);
    }
    flashEl.textContent = txt;
    flashEl.style.opacity = 1;
    clearTimeout(flash.t);
    flash.t = setTimeout(() => { flashEl.style.opacity = 0; }, 3800);
  }

  E.subscribe(ev => {
    if (['capture', 'hq-captured', 'smash', 'raze', 'clear', 'buy', 'guards-down'].includes(ev.type)) {
      flash(ev.text);
      refreshAllMarkers();
      queueSave();
    } else if (ev.type === 'day') {
      refreshAllMarkers();
      queueSave();
      if (ev.report && ev.report.revenue > 0 && E.audit().businesses > 0) { /* income lands in tills; collect in Don's View */ }
    } else if (ev.type === 'factory-stalled') {
      flash('🏭 A factory stalled — you need cash for cloth & stuffing');
    } else if (ev.type === 'casino-payout') {
      flash('🎰 A big winner took a chunk of the Soul Casino till!');
    }
    renderSoon();
  });

  // ---------------- hook real kills ----------------
  const dir = window.__cplDirector;
  if (dir && dir.onKill && !dir.__empireHooked) {
    const orig = dir.onKill;
    dir.onKill = function (f, byPlayer) {
      const r = orig.apply(this, arguments);
      try {
        if (byPlayer && f && f.kind !== 'civ' && f.kind !== 'ally') {
          E.onKill(f.district, { x: f.x, z: f.z });
          S.reportCrime(4);
          S.addDirtyCash(25);
        }
      } catch (e) { logErr('onKill', e); }
      return r;
    };
    dir.__empireHooked = true;
  }

  // ---------------- tick: days, marker visibility, walk-up prompt ----------------
  let visT = 0;
  let nearSite = null;
  const prompt = document.createElement('button');
  prompt.style.cssText = 'display:none;position:fixed;left:50%;bottom:214px;transform:translateX(-50%);z-index:10001;padding:9px 14px;border-radius:14px;border:2px solid #ffd700;background:rgba(10,6,26,.92);color:#fff;font:800 13px system-ui;cursor:pointer;max-width:92vw';
  document.body.appendChild(prompt);
  prompt.onclick = () => { if (nearSite) openDonView({ siteId: nearSite.id }); };

  function tick(dt) {
    if (window.__bp && window.__bp.active) { prompt.style.display = 'none'; return; }
    E.tick(dt);
    S.tick(dt);
    visT += dt;
    if (visT < 0.4) return;
    visT = 0;
    const px = player.position.x, pz = player.position.z, py = player.position.y;
    let best = null, bd = 7.5;
    for (const [id, m] of markers) {
      const dx = m.group.position.x - px, dz = m.group.position.z - pz;
      const dist = Math.hypot(dx, dz);
      m.group.visible = dist < 140;
      if (dist < bd && Math.abs(m.group.position.y - py) < 12) { bd = dist; best = E.sites.get(id); }
    }
    nearSite = best;
    if (best) {
      const info = best.state === 'yours' && best.biz ? ' · till $' + Math.floor(best.biz.till) : (best.defenders > 0 ? ' · ' + best.defenders + ' guards' : '');
      prompt.textContent = '📍 ' + best.name + ' — ' + STATE_LABEL[best.state] + info + ' · tap';
      prompt.style.display = 'block';
    } else {
      prompt.style.display = 'none';
    }
  }
  if (window.__cplRegisterTick) window.__cplRegisterTick('empire', tick);

  // ---------------- Don's View phone app ----------------
  let view = { mode: 'home', districtId: null, siteId: null, size: 0 };
  let page = null, phoneEl = null, appBtn = null;
  let note = '';
  let renderQueued = false;
  function renderSoon() {
    if (renderQueued) return;
    renderQueued = true;
    setTimeout(() => { renderQueued = false; render(); }, 60);
  }

  const el = (tag, css, text) => {
    const n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const hex = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
  const money = n => '$' + Math.floor(n).toLocaleString('en-US');
  function btn(label, fn, color = '#ff77cc', disabled = false) {
    const b = el('button', 'padding:9px 11px;margin:3px 3px 3px 0;border-radius:10px;border:2px solid ' + (disabled ? '#555' : color) +
      ';background:' + (disabled ? 'rgba(40,40,50,.8)' : 'rgba(70,12,52,.9)') + ';color:' + (disabled ? '#888' : '#fff') +
      ';font:800 12px system-ui;cursor:' + (disabled ? 'default' : 'pointer'), label);
    if (!disabled) b.onclick = () => { try { fn(); } catch (e) { logErr('ui:' + label, e); } render(); };
    return b;
  }
  function card(borderColor) {
    return el('div', 'margin:7px 0;padding:10px 12px;border-radius:12px;border:2px solid ' + borderColor + ';background:rgba(12,18,40,.88);color:#fff;font:700 13px system-ui;line-height:1.45');
  }
  const note$ = t => { note = t; };
  function res(r, okMsg, failMsgs = {}) {
    if (r.ok) { note$(okMsg); return; }
    const m = {
      'cannot-afford': 'Need ' + money(r.cost || 0) + ' (you have ' + money(r.cash || 0) + ')',
      'no-free-crew': 'No free crew — hire a Crew Ally first (objective pill / Systems)',
      'no-slots': 'No staff slots left — upgrade size',
      defended: 'Guards still alive (' + r.defenders + ') — go there and defeat them!',
      'till-empty': 'Till is empty', 'max-level': 'Already max level', 'not-vacant': 'Not for sale',
      ...failMsgs,
    }[r.why];
    note$(m || ('Cannot: ' + r.why));
  }

  function goTo(d, site) {
    const p = site && site.pos ? site.pos : d.center;
    const y = d.void ? (d.center.y || 0) + 24 : 2;
    const z = d.void ? p.z + 40 : p.z + 8;
    if (window.__cplDirector && window.__godMode) { /* god mode owns movement elsewhere */ }
    player.position.set(p.x, y, z);
    note$('Teleported to ' + (site ? site.name : d.name));
    const ph = document.getElementById('pce-phone');
    if (ph) ph.classList.remove('pce-open');
  }

  function render() {
    if (!page || !page.classList.contains('pce-on')) return;
    const keepScroll = page.parentElement ? page.parentElement.scrollTop : 0;
    page.textContent = '';
    const A = E.audit();
    const w = window.__cplWallet;
    page.appendChild(el('div', 'color:#ffd700;font:900 14px system-ui;letter-spacing:.08em;margin-bottom:4px', "🗺 DON'S VIEW — EMPIRE"));
    const top = card('#2ee6c8');
    top.appendChild(el('div', '', '💵 ' + money(w ? w.get() : 0) + '  ·  Day ' + A.day + '  ·  Fame ' + A.fame + '  ·  Heat ' + A.heat));
    top.appendChild(el('div', '', '🧸 Stock — Entry ' + A.stock.entry + ' · Flagship ' + A.stock.flagship + ' · God Crown ' + A.stock.crown));
    top.appendChild(el('div', '', '🏢 ' + A.businesses + ' businesses · ' + A.hqs.length + ' HQ · 🪖 crew ' + A.crew.assigned + '/' + A.crew.total + ' working (' + A.crew.free + ' free) · 💰 tills ' + money(A.till)));
    if (A.wholesale.length) top.appendChild(el('div', 'color:#ffd700', '🚚 Wholesale district: ' + A.wholesale.map(id => E.districts.get(id).name).join(', ')));
    const row = el('div', 'margin-top:6px');
    row.appendChild(btn('💰 Collect all tills', () => { const r = E.collectAll(); res(r.ok ? { ok: true } : { ok: false, why: 'till-empty' }, 'Collected ' + money(r.amount) + ' from ' + r.sites + ' tills'); }, '#ffd700'));
    row.appendChild(btn('↻', () => { note$('Refreshed.'); }, '#2ee6c8'));
    top.appendChild(row);
    const tabs = el('div', 'margin-top:6px;display:flex;flex-wrap:wrap;gap:4px');
    [['home', '🗺 Map'], ['crew', '🪖 Crew'], ['diplomacy', '🤝 Diplomacy'], ['heat', '🏛 Heat/HQ'], ['eco30', '🌟 30-Phase'], ['victory', '👑 Goals']].forEach(([m, lbl]) => {
      tabs.appendChild(btn(lbl, () => { view = { ...view, mode: m }; }, view.mode === m ? '#ffd700' : '#2ee6c8'));
    });
    top.appendChild(tabs);
    page.appendChild(top);
    if (note) page.appendChild(el('div', 'margin:4px 0 6px;padding:7px 10px;border-radius:10px;background:rgba(46,230,200,.14);border:1px solid #2ee6c8;color:#fff;font:800 12px system-ui', note));

    if (view.mode === 'home') renderHome();
    else if (view.mode === 'district') renderDistrict();
    else if (view.mode === 'crew') renderCrew();
    else if (view.mode === 'diplomacy') renderDiplomacy();
    else if (view.mode === 'heat') renderHeat();
    else if (view.mode === 'eco30') renderEco30();
    else if (view.mode === 'victory') renderVictory();
    else renderSite();

    if (page.parentElement) page.parentElement.scrollTop = keepScroll;
  }

  function renderHome() {
    page.appendChild(el('div', 'color:#ffd7ea;font:700 12px system-ui;margin:6px 0', 'Tap a district. Defeat guards in the world, then capture / smash their sites. Buy vacant lots, staff them with crew, feed shops with factory stock.'));
    const list = [...E.districts.values()].sort((a, b) => (a.void - b.void) || a.name.localeCompare(b.name));
    for (const d of list) {
      const sites = E.siteList(d);
      const mine = sites.filter(s => s.state === 'yours').length;
      const hq = sites.find(s => s.biz && s.biz.type === 'hq');
      const owner = hq && hq.state === 'yours' ? { name: 'Pink Cloud', color: 0xff2e88 } : (d.faction || null);
      const c = card(owner ? hex(owner.color) : '#667');
      c.style.cursor = 'pointer';
      c.onclick = () => { view = { ...view, mode: 'district', districtId: d.id }; render(); };
      c.appendChild(el('div', 'font:900 14px system-ui', (d.void ? '🌌 ' : '🏙 ') + d.name + '  ·  ' + (owner ? owner.name : 'unclaimed')));
      c.appendChild(el('div', 'color:#c8d4ff', 'Sites ' + mine + '/' + sites.length + ' yours · prosperity ' + Math.round(d.prosperity) + ' · pop ' + E.districtPop(d) + ' · taste ' + TIER_LABEL[d.taste] + (E.isWholesale(d) ? ' · 🚚 wholesale' : '')));
      page.appendChild(c);
    }
  }

  function renderCrew() {
    const hero = S.getHero();
    const hb = card('#ff2e88');
    hb.appendChild(el('div', 'font:900 14px system-ui', '⭐ Hero: ' + hero.name + ' · AP ' + S.state.ap + '/' + S.state.maxAp));
    hb.appendChild(el('div', 'color:#ffd7ea', hero.passive + ' · Ability: ' + hero.ability));
    hb.appendChild(btn(S.state.heroCooldown > 0 ? (hero.ability + ' (' + Math.ceil(S.state.heroCooldown) + 's)') : ('⚡ ' + hero.ability + ' (2 AP)'), () => {
      const r = S.useSignatureAbility();
      note$(r.ok ? ('Triggered ' + r.ability + '!') : ('Cannot: ' + r.why));
    }, '#ffd700', S.state.heroCooldown > 0));
    ['follow', 'overwatch', 'guard'].forEach(st => {
      hb.appendChild(btn((S.state.crewStance === st ? '● ' : '') + st.toUpperCase(), () => {
        const r = S.setCrewStance(st);
        note$(r.ok ? ('Squad stance: ' + st) : ('Need 1 AP for overwatch'));
      }, S.state.crewStance === st ? '#ffd700' : '#2ee6c8'));
    });
    page.appendChild(hb);

    const hireBox = card('#2ee6c8');
    hireBox.appendChild(btn('🪖 Hire Named Soul ($100)', () => {
      const r = S.hireCrew({ fee: 100 });
      if (r.ok) {
        if (window.__playable && window.__playable.spawnAlly) window.__playable.spawnAlly(r.member.name);
        note$('Hired ' + r.member.name + ' (' + r.member.profession + ')!');
        queueSave();
      } else note$('Cannot hire: ' + r.why);
    }, '#ff77cc'));
    page.appendChild(hireBox);

    const active = S.state.crew.filter(c => !c.defectedTo);
    if (!active.length) page.appendChild(card('#667')).appendChild(el('div', 'color:#aab', 'No named crew yet. Hire one above!'));
    for (const m of active) {
      const c = card('#ff77cc');
      c.appendChild(el('div', 'font:900 13px system-ui', m.name + ' · ' + m.profession + ' · ' + m.role));
      c.appendChild(el('div', 'color:#c8d4ff', 'Skill ' + m.skill + ' · Loyalty ' + Math.round(m.loyalty) + ' · Mood ' + S.moodOf(m) + ' · Wage $' + m.wage + '/day'));
      const bRow = el('div', '');
      bRow.appendChild(btn('💬 Talk', () => { const b = S.barkFor(m); note$(b || (m.name + ' is busy right now.')); }, '#2ee6c8'));
      bRow.appendChild(btn('🎖 Lieutenant', () => { const r = S.assignRole(m.id, 'lieutenant', 'pink'); note$(r.ok ? (m.name + ' is now Lieutenant!') : ('Need fame ' + (r.need || 5))); }, '#ffd700'));
      if (m.downed || m.fatigue > 40) bRow.appendChild(btn('🏥 Recover ($40)', () => { const r = S.recoverCrew(m.id); note$(r.ok ? (m.name + ' rested & healed.') : r.why); }, '#2ee6c8'));
      c.appendChild(bRow);
      page.appendChild(c);
    }
  }

  function renderDiplomacy() {
    const sa = S.audit();
    const head = card('#2ee6c8');
    head.appendChild(el('div', '', 'Influence: ' + sa.influence + ' · Coalition against: ' + (sa.coalitionAgainst || 'none (40% rule)')));
    head.appendChild(el('div', 'color:#ffd7ea;font:600 11px system-ui', 'Factions deal with each other every 3 days. Entice weak factions to absorb them peacefully!'));
    page.appendChild(head);
    for (const f of Object.values(S.state.factions)) {
      if (f.id === 'pink') continue;
      const c = card(f.absorbed ? '#ff2e88' : '#7b88ff');
      c.appendChild(el('div', 'font:900 13px system-ui', f.name + (f.absorbed ? ' — ABSORBED ✓' : '') + ' · ' + f.personality));
      if (f.absorbed) { page.appendChild(c); continue; }
      const rel = S.relationOf('pink', f.id);
      const tr = S.treatyList('pink', f.id);
      c.appendChild(el('div', 'color:#c8d4ff', 'Relation ' + rel + ' · Hooks ' + f.hooks + ' · Treaties: ' + (tr.join(', ') || 'none')));
      const row = el('div', '');
      row.appendChild(btn('🤝 Sit-down (trade)', () => { const r = S.sitDown(f.id, 'persuade', 'trade'); note$(r.ok ? ('Deal with ' + f.name + '!') : ('Sit-down refused (' + r.why + ')')); queueSave(); }, '#2ee6c8'));
      row.appendChild(btn('🕵 Hook', () => { const r = S.addHook(f.id); note$(r.ok ? ('Gained hook on ' + f.name) : r.why); queueSave(); }, '#7b88ff'));
      row.appendChild(btn('👑 Entice ($350)', () => { const r = S.enticeAbsorb(f.id, 350); note$(r.ok ? (f.name + ' joined Pink Cloud! (' + r.flipped + ' sites)') : ('Not convinced (' + (r.readiness ?? r.why) + '/45)')); queueSave(); refreshAllMarkers(); }, '#ffd700'));
      c.appendChild(row);
      page.appendChild(c);
    }
  }

  function renderHeat() {
    const rep = S.state.reputation;
    const c = card('#ff9933');
    c.appendChild(el('div', 'font:900 14px system-ui', 'Reputation Triad & Dual Economy'));
    c.appendChild(el('div', '', 'Liked ' + Math.round(rep.liked) + ' · Feared ' + Math.round(rep.feared) + ' · Police Heat ' + Math.round(rep.heat) + '/100'));
    c.appendChild(el('div', '', 'Clean (wallet): ' + money(window.__cplWallet ? window.__cplWallet.get() : 0) + ' · Dirty cash: ' + money(S.state.dirtyCash)));
    c.appendChild(btn('💸 Pay Bribe ($150)', () => { const r = S.payBribe(150); note$(r.ok ? ('Heat cooled to ' + Math.round(r.heat)) : ('Need $150')); queueSave(); }, '#ffd700'));
    c.appendChild(btn('🧼 Launder Dirty ($100)', () => { const r = S.launder(100); note$(r.ok ? ('Laundered → +$' + r.gainedClean + ' clean') : 'No dirty cash yet'); queueSave(); }, '#2ee6c8'));
    page.appendChild(c);
    const rb = card('#ff2e88');
    rb.appendChild(el('div', 'font:900 13px system-ui', '💍 Crime Rings (Set-Completion Bonuses)'));
    const active = new Set(S.activeRings().map(r => r.id));
    for (const r of CRIME_RINGS) {
      rb.appendChild(el('div', active.has(r.id) ? 'color:#2ee6c8' : 'color:#9aa', (active.has(r.id) ? '✓ ' : '○ ') + r.name + ' — ' + r.bonus));
    }
    page.appendChild(rb);
  }

  function renderEco30() {
    const c30 = ECO.core;
    const a = c30.audit();
    const age = c30.currentAge();
    const nextAge = TECH_AGES[c30.state.ageIdx + 1];
    const nextW = c30.nextWonderStage();

    const tb = card('#2ee6c8');
    tb.appendChild(el('div', 'font:900 14px system-ui', '🌟 ' + age.name + ' · Soul-stuff ' + a.soulStuff + ' · Favor ' + a.favor));
    tb.appendChild(el('div', 'color:#c8d4ff', 'Event: ' + a.event + ' · Hero Lv ' + a.heroLevel + ' (' + a.heroXp + ' XP) · Legacy #' + a.legacy));
    tb.appendChild(el('div', 'color:#c8d4ff', 'Soul Throne 222: ' + a.wonderStage + ' · Walls: ' + (a.walls.join(', ') || 'none')));
    tb.appendChild(btn(nextAge ? ('⬆ Advance: ' + nextAge.name + ' ($' + nextAge.cost + ' + ' + nextAge.soulCost + ' soul)') : '✓ Empire Age MAX', () => {
      const r = c30.advanceAge(); note$(r.ok ? ('Advanced to ' + r.age.name + '!') : ('Need: ' + (r.cost || r.need || r.why))); ECO.save();
    }, '#ffd700', !nextAge));
    tb.appendChild(btn(nextW ? ('🏛 Build Wonder Stage ' + nextW.stage + ' ($' + nextW.cost + ')') : '👑 Wonder COMPLETE', () => {
      const r = c30.buildWonderStage(); note$(r.ok ? ('Soul Throne Stage ' + r.stage.stage + '/5!' + (r.won ? ' VICTORY!' : '')) : ('Need: ' + (r.cost || r.need || r.why))); ECO.syncWonder(); ECO.save();
    }, '#ff2e88', !nextW));
    tb.appendChild(btn('🧱 Fortify Pink Cloud ($250)', () => {
      const r = c30.buildWall('pink'); note$(r.ok ? 'Pink Cloud fortified!' : r.why); ECO.save();
    }, '#7b88ff'));
    page.appendChild(tb);

    const lb = card('#ff9933');
    lb.appendChild(el('div', 'font:900 13px system-ui', '🚚 Logistics, Events & Living Loop'));
    lb.appendChild(btn('🏃 Intercept Runner (+12 soul)', () => { const r = c30.interceptRunner(); note$(r.ok ? 'Intercepted soul runner!' : '⏳ Runner route cooling down ' + r.waitSec + 's'); ECO.save(); }, '#2ee6c8'));
    lb.appendChild(btn('🛡 Escort Caravan', () => { const r = c30.escortCaravan(); note$(r.ok ? 'Escorted caravan +$' + r.pay : '⏳ Caravan cooling down ' + r.waitSec + 's'); ECO.save(); }, '#ffd700'));
    lb.appendChild(btn('⚔ Raid Caravan (+25 soul)', () => { const r = c30.raidCaravan(); note$(r.ok ? 'Raided caravan +$' + r.loot + ' (storm!)' : '⏳ Raid cooling down ' + r.waitSec + 's'); ECO.save(); }, '#cc3344'));
    lb.appendChild(btn('🌦 Roll Void Event', () => { const e = c30.rollEvent(); note$('Event: ' + e.name); ECO.save(); }, '#7b88ff'));
    lb.appendChild(btn('⏩ Simulate 1 Week (7d)', () => { const r = c30.simulateWeek(); note$(r.ok ? r.summary : '⏳ Simulate cooling down ' + r.waitSec + 's'); ECO.save(); }, '#ff77cc'));
    lb.appendChild(btn('👑 Retire Hero (Legacy)', () => { const r = c30.retireHero(); note$(r.ok ? 'Legacy #' + r.legacyCount + ' (+' + r.legacyBonus + ' bonus)' : '⏳ Retire cooling down ' + r.waitSec + 's'); ECO.save(); }, '#ffd700'));
    page.appendChild(lb);

    const db = card('#667');
    db.appendChild(el('div', 'font:900 13px system-ui', '📰 City News Digest'));
    if (!a.digest.length) db.appendChild(el('div', 'color:#9aa', 'No events yet — play or simulate a week!'));
    for (const ln of a.digest) db.appendChild(el('div', 'color:#c8d4ff;font:600 11px system-ui', ln));
    page.appendChild(db);
  }

  function renderVictory() {
    const v = S.checkVictory();
    const vb = card(v ? '#ffd700' : '#2ee6c8');
    vb.appendChild(el('div', 'font:900 14px system-ui', v ? ('👑 VICTORY: ' + v.title) : 'Victory Paths (Pick Any)'));
    vb.appendChild(el('div', 'color:#c8d4ff', '• Absorb or eliminate all rival factions'));
    vb.appendChild(el('div', 'color:#c8d4ff', '• Own every district HQ'));
    vb.appendChild(el('div', 'color:#c8d4ff', '• Build Soul Throne 222 ($25,000 + 2 wholesale districts + 100 fame)'));
    vb.appendChild(el('div', 'color:#c8d4ff', '• Legendary Fame (200 fame)'));
    page.appendChild(vb);
    const mb = card('#ff77cc');
    mb.appendChild(el('div', 'font:900 13px system-ui', '🎯 Emergent Missions'));
    if (!S.state.missions.length) mb.appendChild(el('div', 'color:#aab', 'No urgent missions right now.'));
    for (const ms of S.state.missions.slice(0, 6)) {
      mb.appendChild(el('div', '', '• [' + ms.kind + '] ' + ms.title + ' (+$' + ms.reward + ')'));
    }
    page.appendChild(mb);
    const ch = card('#667');
    ch.appendChild(el('div', 'font:900 13px system-ui', '📜 Empire Chronicle'));
    for (const it of E.state.chronicle.slice(0, 12)) {
      ch.appendChild(el('div', 'color:#c8d4ff;font:600 11px system-ui', 'Day ' + it.day + ' — ' + it.text));
    }
    page.appendChild(ch);
  }

  function renderDistrict() {
    const d = E.districts.get(view.districtId);
    if (!d) { view.mode = 'home'; return render(); }
    page.appendChild(btn('← All districts', () => { view = { ...view, mode: 'home' }; }, '#2ee6c8'));
    const head = card(d.faction ? hex(d.faction.color) : '#667');
    head.appendChild(el('div', 'font:900 15px system-ui', d.name));
    head.appendChild(el('div', '', 'Controlled by ' + (d.faction ? d.faction.name : 'nobody') + ' · danger ' + d.danger));
    head.appendChild(el('div', '', 'Prosperity ' + Math.round(d.prosperity) + '/100 · population ' + E.districtPop(d) + ' · district taste: ' + TIER_LABEL[d.taste] + ' · violence ' + Math.round(d.violence)));
    head.appendChild(el('div', 'color:#ffd7ea;font:600 11px system-ui', 'Killing sprees lower prosperity (shops earn less). Peace and open businesses raise it.'));
    head.appendChild(btn('📍 Go there', () => goTo(d, null), '#ffd700'));
    page.appendChild(head);
    for (const s of E.siteList(d)) {
      const col = hex(siteColor(s, d));
      const c = card(col);
      c.style.cursor = 'pointer';
      c.onclick = () => { view = { ...view, mode: 'site', siteId: s.id }; render(); };
      const t = s.biz ? TYPES[s.biz.type].icon + ' ' : '';
      c.appendChild(el('div', 'font:900 13px system-ui', t + s.name));
      let line = STATE_LABEL[s.state];
      if (s.defenders > 0) line += ' · ' + s.defenders + ' guards';
      if (s.state === 'yours' && s.biz && s.biz.type !== 'hq') line += ' · ' + SIZES[s.biz.size] + ' · staff ' + s.biz.staff + '/' + staffSlots(s.biz) + ' · till ' + money(s.biz.till);
      if (s.smashedDays > 0) line += ' · ' + s.smashedDays + ' days to recover';
      c.appendChild(el('div', 'color:#c8d4ff', line));
      page.appendChild(c);
    }
  }

  function renderSite() {
    const s = E.sites.get(view.siteId);
    if (!s) { view.mode = 'home'; return render(); }
    const d = E.districts.get(s.district);
    page.appendChild(btn('← ' + d.name, () => { view = { ...view, mode: 'district', districtId: d.id }; }, '#2ee6c8'));
    const c = card(hex(siteColor(s, d)));
    c.appendChild(el('div', 'font:900 15px system-ui', (s.biz ? TYPES[s.biz.type].icon + ' ' : '') + s.name));
    c.appendChild(el('div', '', STATE_LABEL[s.state] + (s.owner ? ' · owner ' + s.owner : '') + (s.ruined ? ' · ruined lot (rebuild costs +25%)' : '') + (s.defenders > 0 ? ' · ' + s.defenders + ' guards' : '')));
    const bar = el('div', '');
    bar.appendChild(btn('📍 Go to site', () => goTo(d, s), '#ffd700'));
    c.appendChild(bar);
    page.appendChild(c);

    if (s.state === 'vacant') {
      const bx = card('#ff77cc');
      bx.appendChild(el('div', 'font:900 13px system-ui', 'Build here'));
      const sizes = el('div', '');
      SIZES.forEach((n, i) => sizes.appendChild(btn((view.size === i ? '● ' : '') + n, () => { view.size = i; }, view.size === i ? '#ffd700' : '#ff77cc')));
      bx.appendChild(sizes);
      for (const type of BUILDABLE) {
        const cost = E.buyCost(type, view.size, s);
        bx.appendChild(btn(TYPES[type].icon + ' ' + TYPES[type].label + ' — ' + money(cost), () => res(E.buy(s.id, type, view.size), 'Built a ' + TYPES[type].label + '!'), '#ff77cc', !(window.__cplWallet && window.__cplWallet.canAfford(cost))));
      }
      bx.appendChild(el('div', 'color:#ffd7ea;font:600 11px system-ui;margin-top:4px', 'Factory makes stock. Stalls sell it to foot traffic (no stock = no income). Houses add population. Staff them with crew.'));
      page.appendChild(bx);
    } else if (s.state === 'neutral') {
      const bx = card('#ff9933');
      bx.appendChild(el('div', '', s.defenders > 0 ? 'Squatters hold this camp. Go there and defeat the ' + s.defenders + ' guards — your kills count.' : 'The camp is empty.'));
      bx.appendChild(btn('🧹 Clear camp', () => res(E.clearCamp(s.id), 'Camp cleared — it is now for sale.'), '#ff9933', s.defenders > 0));
      page.appendChild(bx);
    } else if (s.state === 'rival') {
      const bx = card('#cc3344');
      bx.appendChild(el('div', '', s.defenders > 0 ? s.defenders + ' guards defend this site. Defeat them in the world first.' : 'Undefended! Take it or smash it.'));
      const isHQ = s.biz && s.biz.type === 'hq';
      bx.appendChild(btn(isHQ ? '🏴 Capture HQ (takes the whole operation)' : '🏴 Capture', () => res(E.capture(s.id), 'Captured!'), '#ff2e88', s.defenders > 0));
      bx.appendChild(btn('💥 Smash', () => res(E.smash(s.id), 'Smashed — it is out for now.'), '#cc3344', s.defenders > 0));
      page.appendChild(bx);
    } else if (s.state === 'smashed') {
      const bx = card('#552222');
      bx.appendChild(el('div', '', 'Smashed and dead. Raze it to leave a lot you can rebuild.'));
      bx.appendChild(btn('🚜 Raze', () => res(E.raze(s.id), 'Razed — the lot is yours to rebuild.'), '#ff9933'));
      page.appendChild(bx);
    } else if (s.state === 'yours' && s.biz) {
      const b = s.biz;
      const bx = card('#ff2e88');
      if (b.type === 'hq') {
        bx.appendChild(el('div', '', 'Safehouse HQ. Lose your HQ and you lose the district; take a rival HQ and you take their whole operation.'));
      } else {
        bx.appendChild(el('div', 'font:900 13px system-ui', SIZES[b.size] + ' ' + TYPES[b.type].label));
        bx.appendChild(el('div', '', 'Staff ' + b.staff + '/' + staffSlots(b) + ' · till ' + money(b.till) + ' / ' + money(tillCap(b)) + (b.unpaid ? ' · ⚠ unpaid ' + b.unpaid + ' days' : '') + (s.smashedDays ? ' · ⚠ damaged ' + s.smashedDays + ' days' : '')));
        const r1 = el('div', '');
        r1.appendChild(btn('➕ Staff', () => res(E.staff(s.id, 1), 'Crew assigned.'), '#2ee6c8'));
        r1.appendChild(btn('➖ Staff', () => res(E.staff(s.id, -1), 'Crew released.'), '#2ee6c8'));
        r1.appendChild(btn('💰 Collect ' + money(b.till), () => res(E.collect(s.id), 'Collected the till.'), '#ffd700', b.till < 1));
        if (s.smashedDays > 0) r1.appendChild(btn('🔧 Repair', () => res(E.repair(s.id), 'Repaired.'), '#ff9933'));
        bx.appendChild(r1);
        bx.appendChild(el('div', 'font:900 12px system-ui;margin-top:6px', 'Upgrades (1–5)'));
        for (const t of TRACKS) {
          const lvl = b.level[t];
          const cost = E.upgradeCost(s, t);
          bx.appendChild(btn(TRACK_LABEL[t] + ' ' + '★'.repeat(lvl) + '☆'.repeat(5 - lvl) + (lvl < 5 ? ' → ' + money(cost) : ' MAX'), () => res(E.upgrade(s.id, t), TRACK_LABEL[t] + ' upgraded!'), '#ff77cc', lvl >= 5));
        }
        bx.appendChild(el('div', 'color:#ffd7ea;font:600 11px system-ui;margin-top:4px',
          'Guards: defenders when attacked · Cover: raid resistance · Shine: quality & price · Buzz: foot traffic' +
          (b.type === 'factory' ? ' · Shine 3 = Flagship, Shine 5 + High-Roller = God Crown' : '')));
      }
      page.appendChild(bx);
    }

    const feed = card('#667');
    feed.appendChild(el('div', 'font:900 12px system-ui', '📜 Chronicle'));
    const items = E.state.chronicle.slice(0, 6);
    if (!items.length) feed.appendChild(el('div', 'color:#889', 'Nothing yet — make history.'));
    for (const it of items) feed.appendChild(el('div', 'color:#c8d4ff;font:600 11px system-ui', 'Day ' + it.day + ' — ' + it.text));
    page.appendChild(feed);
  }

  function installApp() {
    const phone = document.getElementById('pce-phone');
    const apps = phone && phone.querySelector('#pce-ph-apps');
    const appview = phone && phone.querySelector('#pce-ph-appview');
    if (!phone || !apps || !appview) return false;
    if (phone.querySelector('[data-app="donview"]')) return true;
    phoneEl = phone;
    appBtn = document.createElement('button');
    appBtn.className = 'pce-app';
    appBtn.dataset.app = 'donview';
    const ic = document.createElement('i');
    ic.style.background = 'linear-gradient(145deg,#ff2e88,#ffd700)';
    ic.textContent = '🗺';
    appBtn.appendChild(ic);
    appBtn.appendChild(document.createTextNode("Don's View"));
    apps.insertBefore(appBtn, apps.firstChild);
    page = document.createElement('div');
    page.className = 'pce-ph-page';
    page.dataset.page = 'donview';
    appview.appendChild(page);
    appBtn.addEventListener('click', () => {
      phone.querySelector('#pce-ph-home').style.display = 'none';
      appview.style.display = 'block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg => pg.classList.toggle('pce-on', pg.dataset.page === 'donview'));
      const title = phone.querySelector('#pce-ph-pagetitle');
      if (title) title.textContent = "🗺 Don's View";
      render();
    });
    setInterval(() => { if (page && page.classList.contains('pce-on')) render(); }, 1500);
    return true;
  }
  if (!installApp()) {
    const poll = setInterval(() => { if (installApp()) clearInterval(poll); }, 600);
  }

  function openDonView(focus) {
    if (focus && focus.siteId) {
      const s = E.sites.get(focus.siteId);
      if (s) view = { ...view, mode: 'site', districtId: s.district, siteId: s.id };
    }
    const ph = document.getElementById('pce-phone');
    if (ph) ph.classList.add('pce-open');
    if (appBtn) appBtn.click();
  }

  function reset() {
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SOCIAL_KEY); } catch (e) { logErr('reset', e); }
    location.reload();
  }

  const api = {
    core: E, social: S, eco30: ECO, markers, openDonView, reset, save, refreshAllMarkers,
    audit: () => ({ ...E.audit(), social: S.audit(), eco30: ECO.audit(), view: view.mode }),
  };
  window.__cplEmpire = api;
  save();
  return api;
}
