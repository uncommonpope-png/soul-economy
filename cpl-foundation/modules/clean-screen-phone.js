// modules/clean-screen-phone.js — Pope Dec 30 law, 3 hours child cards:
// SCREEN = better mousepad/move pad + FIRE only (+ tiny crosshair + phone opener).
// EVERYTHING else inside the EXACT blueprint phone below (clearview.js, the
// blueprint phone source, unchanged) — god, creator/marker, rifles, mechanics,
// links, dpad, jump, live chip, spawn sign, blueprint HUDs. Teleport towns/
// cities is a phone app. Blueprint is NOT preloaded (preload leaked its HUD
// cards over CPL + trapped Pope in character-select cards with no exit).
// modules/clearview.js — CLEAR VIEW + IN-GAME PHONE (Pope phone grade v2)
// Law: screen clear. ALL popups/messages/controls live in the in-game phone
// pull-out (📱 right edge, badge = unread). Only thumb essentials stay out:
// joystick, FIRE, AIM, tiny cash/health + ammo, tiny contextual prompt.
// Toasts never paint text on screen — they land in the phone message list.
function initClearView(G) {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.getElementById('pce-phone-btn')) return;

  var css = document.createElement('style');
  css.id = 'pce-clearview-style';
  css.textContent = [
    /* pre-start: nothing bleeds over character select */
    'body:not(.pce-started) #hud,body:not(.pce-started) #minimap,',
    'body:not(.pce-started) #pce-controls,body:not(.pce-started) #pce2,',
    'body:not(.pce-started) #pce-creator-root,body:not(.pce-started) #pce-builder-root,',
    'body:not(.pce-started) #pce-phone-btn,body:not(.pce-started) #territory-hud,',
    'body:not(.pce-started) #faction-war-ui{display:none!important}',
    /* tiny top HUD: cash/health + ammo only */
    '#hud{display:none!important}',
    '#hud .pill{background:rgba(20,8,26,.55)!important;border:1px solid rgba(255,95,162,.6)!important;',
    'border-radius:10px!important;padding:2px 8px!important;font-size:13px!important;line-height:1.2!important}',
    '#hud .pill>div:nth-child(2){display:none!important}',
    '#healthwrap{width:84px!important;height:8px!important;border-width:1px!important}',
    '#stars{font-size:11px!important;letter-spacing:1px!important}',
    '#ammo{font-size:16px!important}#weapon{font-size:9px!important}',
    /* no text popups, ever */
    '#toast{display:none!important}',
    '#err{display:none!important}',
    '#pce2-tut,#safestart-tutorial,#perf-overlay,#perf2-overlay,',
    '#pinkcloud-original-door{display:none!important}',
    /* loading = small pill, game stays visible */
    '#loading{inset:auto!important;left:50%!important;bottom:calc(16px + env(safe-area-inset-bottom))!important;',
    'transform:translateX(-50%)!important;background:rgba(20,8,26,.8)!important;border-radius:999px!important;',
    'font-size:14px!important;padding:8px 16px!important;z-index:40!important;pointer-events:none!important}',
    /* FIRE guarantee: controls above hud2/builder/creator roots (10000/10001),
       below the phone itself (10003); closed phone never eats touches */
    '#pce-controls{z-index:10002!important}',
    '#pce-fire{pointer-events:auto!important;touch-action:none!important}',
    '#pce-phone{pointer-events:none}',
    '#pce-phone.pce-open{pointer-events:auto}',
    '#pce-hitmark{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);',
    'z-index:10001;pointer-events:none;color:#ffd23f;font-size:34px;font-weight:900;',
    'text-shadow:0 0 7px #f00;display:none}',
    /* contextual prompt: one tiny pill, low, translucent */
    '#prompt{display:none!important}',
    /* thumb essentials slightly smaller / translucent */
    '#pce-joy{display:none!important}',
    '#pce-aim{display:none!important}',
    '#pce-movezone{position:fixed;left:0;bottom:0;width:46vw;height:72vh;z-index:9998;touch-action:none}',
    '#pce-fire{width:84px!important;height:84px!important;opacity:.92}',
    '#pce-aim{width:58px!important;height:58px!important;right:calc(112px + env(safe-area-inset-right))!important;opacity:.85}',
    '#pce-hint{display:none!important}',
    /* ---- the phone ---- */
    '#pce-phone-btn{position:fixed;right:calc(8px + env(safe-area-inset-right));top:42%;z-index:10025;pointer-events:auto!important;',
    'width:52px;height:52px;border-radius:16px;border:2px solid rgba(255,255,255,.8);cursor:pointer;',
    'background:rgba(20,8,26,.78);color:#fff;font-size:24px;line-height:1;padding:0;',
    'box-shadow:0 4px 16px rgba(0,0,0,.5)}',
    '#pce-phone-badge{position:absolute;top:-7px;right:-7px;min-width:22px;height:22px;border-radius:999px;',
    'background:#ff2e88;color:#fff;font:900 12px/22px system-ui;text-align:center;padding:0 5px;display:none}',
    '#pce-phone-btn.pce-pulse{animation:pcePulse .5s ease 2}',
    '@keyframes pcePulse{50%{transform:scale(1.18);background:rgba(255,47,140,.9)}}',
    '#pce-phone{position:fixed;top:0;right:0;bottom:0;z-index:10003;width:min(340px,86vw);',
    'transform:translateX(105%);transition:transform .28s ease;pointer-events:auto;',
    'background:linear-gradient(180deg,rgba(42,10,42,.97),rgba(20,8,26,.98));color:#fff;',
    'border-left:3px solid #ff5fa2;box-shadow:-12px 0 34px rgba(0,0,0,.6);',
    'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow-y:auto;',
    'padding:calc(10px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom))}',
    '#pce-phone.pce-open{transform:translateX(0)!important;pointer-events:auto!important;display:flex!important}',
    '#pce-phone h2{margin:0;font-size:20px;color:#ff8fbf}',
    '#pce-phone .pce-ph-sub{font-size:12px;color:#ffd7ea;font-weight:700;margin:2px 0 8px}',
    '#pce-phone-close{position:absolute;top:calc(8px + env(safe-area-inset-top));right:10px;width:44px;height:44px;',
    'border-radius:50%;border:2px solid #2ee6c8;background:rgba(255,95,162,.35);color:#fff;',
    'font-size:18px;font-weight:900;cursor:pointer}',
    '.pce-ph-sec{margin:14px 0 6px;font:900 11px system-ui;letter-spacing:.16em;color:#2ee6c8}',
    '#pce-ph-status{font:800 15px/1.5 system-ui;background:rgba(255,255,255,.07);',
    'border:1.5px solid rgba(255,95,162,.55);border-radius:14px;padding:8px 12px}',
    '#pce-ph-msgs{display:flex;flex-direction:column;gap:6px}',
    '.pce-ph-msg{background:rgba(255,255,255,.08);border-left:4px solid #ff5fa2;border-radius:10px;',
    'padding:7px 10px;font:700 14px/1.35 system-ui}',
    '.pce-ph-msg small{display:block;color:#ffd7ea;font-size:11px;font-weight:700}',
    '.pce-ph-empty{color:#ffd7ea;font:700 13px system-ui;opacity:.8}',
    /* moved-in controls lay out inside the phone, not fixed on screen */
    '#pce-phone #pce2-dock{position:static!important;transform:none!important;flex-direction:row!important;',
    'flex-wrap:wrap!important;gap:8px!important}',
    '#pce-phone .pce2-big{width:70px!important;height:56px!important}',
    '#pce-phone #pce-row{position:static!important;display:flex!important;gap:8px!important;margin-top:8px}',
    '#pce-phone #pce-row .pce-btn{height:52px!important;flex:1}',
    '#pce-phone #pce-sprint,#pce-phone #pce-reload{position:static!important;width:auto!important;',
    'height:52px!important;flex:1;padding:0 10px!important;font-size:13px!important}',
    '#pce-ph-btnrow{display:flex;gap:8px;margin-top:8px}',
    '#pce-phone #pce-roster-btn,#pce-phone #pce-gang-btn,#pce-phone #pce-build-btn{position:static!important;',
    'display:block!important;flex:1;min-height:52px}',
    '#pce-phone #pce-creator-root{position:static!important}',
    '#pce-phone #pce-creator-root>button{position:static!important;width:100%!important;margin-top:8px;min-height:52px}',
    '#pce-phone #pce2-obj{position:static!important;transform:none!important;width:100%!important}',
    '#pce-phone #pce2-legend{position:static!important;transform:none!important;max-width:100%!important;',
    'justify-content:flex-start!important;margin-top:8px}',
    '#pce-phone #territory-hud,#pce-phone #faction-war-ui{position:static!important;transform:none!important;',
    'margin-top:8px;max-width:100%!important}',
    '#pce-phone #minimap{position:static!important;display:block!important;margin:4px auto 0;',
    'width:138px!important;height:192px!important}',
    '#pce-phone #pce-home-guns{position:static!important;transform:none!important;margin-top:8px}',
    '#pce-phone{border:3px solid #111;border-radius:36px 0 0 36px;',
    'background:linear-gradient(160deg,#3b0f3f,#14081a 55%,#062a2a)}',
    '#pce-ph-notch{width:110px;height:22px;background:#000;border-radius:0 0 14px 14px;margin:-10px auto 4px}',
    '#pce-ph-bar{display:flex;justify-content:space-between;font:800 12px system-ui;color:#ffd7ea;padding:0 4px}',
    '#pce-ph-apps{display:grid;grid-template-columns:repeat(4,1fr);gap:12px 8px;margin:14px 2px}',
    '.pce-app{background:none;border:none;color:#fff;cursor:pointer;padding:0;font:800 11px system-ui}',
    '.pce-app i{display:flex;align-items:center;justify-content:center;width:56px;height:56px;margin:0 auto 4px;',
    'border-radius:16px;font-size:28px;font-style:normal;box-shadow:0 5px 14px rgba(0,0,0,.5);position:relative}',
    '.pce-app .pce-app-badge{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:999px;',
    'background:#ff2e88;color:#fff;font:900 11px/20px system-ui;padding:0 4px;display:none}',
    '.pce-ph-page{display:none}.pce-ph-page.pce-on{display:block}',
    '#pce-ph-back{background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.4);color:#fff;',
    'border-radius:999px;padding:7px 14px;font:900 13px system-ui;cursor:pointer;margin-bottom:8px}',
    '#pce-ph-pagetitle{font:900 19px system-ui;color:#ff8fbf;margin:2px 0 8px}',
    '#pce-lockring{position:fixed;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;',
    'border:3px solid #ff3344;border-radius:50%;z-index:10001;pointer-events:none;display:none;',
    'box-shadow:0 0 14px rgba(255,51,68,.8)}',
    'body.pce-cross-dot #pce2-cross::before,body.pce-cross-dot #pce2-cross::after{display:none}',
    'body.pce-cross-dot #pce2-cross i{width:8px;height:8px}',
    'body.pce-cross-circle #pce2-cross{border:3px solid #fff;border-radius:50%}',
    'body.pce-cross-circle #pce2-cross::before,body.pce-cross-circle #pce2-cross::after{display:none}',
    'body.pce-cross-diamond #pce2-cross{transform:translate(-50%,-50%) rotate(45deg) scale(.8);',
    'border:3px solid #2ee6c8}',
    'body.pce-cross-diamond #pce2-cross::before,body.pce-cross-diamond #pce2-cross::after{display:none}',
    'body.pce-cross-pinkx #pce2-cross{transform:translate(-50%,-50%) rotate(45deg)}',
    'body.pce-cross-pinkx #pce2-cross::before,body.pce-cross-pinkx #pce2-cross::after{background:#ff5fa2}',
    '.pce-store-item{display:flex;justify-content:space-between;align-items:center;gap:8px;',
    'background:rgba(255,255,255,.08);border:1.5px solid rgba(255,95,162,.5);border-radius:14px;',
    'padding:9px 11px;margin:7px 0;font:800 14px system-ui}',
    '.pce-store-item small{display:block;color:#ffd7ea;font-weight:700;font-size:12px}',
    '.pce-buy{background:linear-gradient(145deg,#ff5fa2,#b5179e);color:#fff;border:2px solid #fff;',
    'border-radius:12px;padding:10px 12px;font:900 13px system-ui;cursor:pointer;white-space:nowrap}',
    '.pce-buy:disabled{opacity:.45}',
    '.pce-swatch{width:44px;height:44px;border-radius:50%;border:3px solid #fff;cursor:pointer;margin:4px}',
    '@media (max-height:520px){#pce-phone-btn{top:34%}}'
  ].join('\n');
  document.head.appendChild(css);

  // ---- phone DOM ----
  var btn = document.createElement('button');
  btn.id = 'pce-phone-btn'; btn.type = 'button';
  btn.setAttribute('aria-label', 'Pull out your phone: messages and controls');
  btn.innerHTML = '📱<span id="pce-phone-badge">0</span>';
  document.body.appendChild(btn);
  var badge = btn.querySelector('#pce-phone-badge');

  var phone = document.createElement('div');
  phone.id = 'pce-phone';
  phone.innerHTML =
    '<div id="pce-ph-notch"></div>' +
    '<div id="pce-ph-bar"><span id="pce-ph-clock">9:41</span><span>🌸 Pink Cloud · 5G ▂▄▆ 🔋</span></div>' +
    '<h2>📱 Pink Phone</h2><div class="pce-ph-sub">Tap an app. Screen stays clear — see the fight.</div>' +
    '<button id="pce-phone-close" type="button" aria-label="Put phone away">✕</button>' +
    '<div id="pce-ph-home">' +
    '<div id="pce-ph-status">—</div>' +
    '<div id="pce-ph-apps">' +
    '<button class="pce-app" data-app="msgs"><i style="background:linear-gradient(145deg,#2ee6c8,#0e8f7d)">💬<span class="pce-app-badge" id="pce-app-badge">0</span></i>Messages</button>' +
    '<button class="pce-app" data-app="obj"><i style="background:linear-gradient(145deg,#ffd23f,#ff8c42)">🎯</i>Objective</button>' +
    '<button class="pce-app" data-app="controls"><i style="background:linear-gradient(145deg,#ff5fa2,#b5179e)">🎮</i>Controls</button>' +
    '<button class="pce-app" data-app="map"><i style="background:linear-gradient(145deg,#4488ff,#2ee6c8)">🗺️</i>Map</button>' +
    '<button class="pce-app" data-app="build"><i style="background:linear-gradient(145deg,#aa77ff,#5a189a)">🏗️</i>Build</button>' +
    '<button class="pce-app" data-app="crew"><i style="background:linear-gradient(145deg,#ff8866,#d90429)">🪖</i>Crew</button>' +
    '<button class="pce-app" data-app="crews"><i style="background:linear-gradient(145deg,#ff3344,#7f1d1d)">🚩</i>Crews</button>' +
    '<button class="pce-app" data-app="creator"><i style="background:linear-gradient(145deg,#ffd7ea,#ff5fa2)">🎨</i>Creator</button>' +
    '<button class="pce-app" data-app="help"><i style="background:linear-gradient(145deg,#2ee6c8,#1450b4)">⌨️</i>Help</button>' +
    '<button class="pce-app" data-app="cross"><i style="background:linear-gradient(145deg,#111,#ff3344)">⊕</i>Crosshair</button>' +
    '<button class="pce-app" data-app="store"><i style="background:linear-gradient(145deg,#ffd23f,#ff5fa2)">🛍️</i>Store</button>' +
    '</div></div>' +
    '<div id="pce-ph-appview" style="display:none">' +
    '<button id="pce-ph-back" type="button">‹ Apps</button><div id="pce-ph-pagetitle"></div>' +
    '<div class="pce-ph-page" data-page="msgs"><div id="pce-ph-msgs">' +
    '<div class="pce-ph-empty">No messages yet. Play — news lands here, not on your screen.</div></div></div>' +
    '<div class="pce-ph-page" data-page="obj"><div id="cpl-objective-flow"></div><div id="pce-ph-obj"></div></div>' +
    '<div class="pce-ph-page" data-page="controls"><div id="cpl-controls-help"></div><div id="pce-ph-controls"></div></div>' +
    '<div class="pce-ph-page" data-page="map"><div id="cpl-map-zones"></div><div id="pce-ph-map"></div></div>' +
    '<div class="pce-ph-page" data-page="build"><div id="cpl-build-page"></div></div>' +
    '<div class="pce-ph-page" data-page="crew"><div id="cpl-crew-page"></div></div>' +
    '<div class="pce-ph-page" data-page="crews"><div id="cpl-crews-page"></div></div>' +
    '<div class="pce-ph-page" data-page="creator"><div id="cpl-creator-page"></div></div>' +
    '<div class="pce-ph-page" data-page="help"><div id="cpl-help-page"></div></div>' +
    '<div class="pce-ph-page" data-page="cross"><div id="pce-ph-cross"></div></div>' +
    '<div class="pce-ph-page" data-page="store"><div id="pce-ph-store"></div></div>' +
    '</div>';
  document.body.appendChild(phone);
  var msgsEl = phone.querySelector('#pce-ph-msgs');
  var statusEl = phone.querySelector('#pce-ph-status');

  var open = false, unread = 0;
  function setOpen(v) {
    open = !!v;
    phone.classList.toggle('pce-open', open);
    document.querySelectorAll('body button').forEach(function (b) {
      if (phone.contains(b) || b.id === 'pce-fire' || b.id === 'pce-phone-btn') return;
      var t = (b.textContent || '').trim();
      if (/^(ENTER|EXIT|🛋 CUSTOMIZE|USE|Talk|E — Talk)/.test(t)) {
        var slot = phone.querySelector('#pce-ph-controls');
        if (b.parentNode !== slot) { b.style.position = 'static'; b.style.marginTop = '8px'; slot.appendChild(b); }
      }
    });
    if (open) refreshStatus();
  }
  var TITLES = { msgs: '💬 Messages', obj: '🎯 Objective', controls: '🎮 Controls',
    map: '🗺️ Map', build: '🏗️ Build / God', crew: '🪖 Crew', crews: '🚩 Crews / Turf',
    creator: '🎨 Creator', help: '⌨️ Help — Controls', cross: '⊕ Crosshair',
    store: '🛍️ Market Store', teleport: '🌀 Teleport — Towns + Cities' };
  function pageFor(name) {
    return phone.querySelector('.pce-ph-page[data-page="' + name + '"]');
  }
  function showApp(name, btn) {
    // Creator opens the real Soul Studio page when that module has loaded.
    if (name === 'creator' && pageFor('soulstudio')) name = 'soulstudio';
    phone.querySelector('#pce-ph-home').style.display = name ? 'none' : 'block';
    phone.querySelector('#pce-ph-appview').style.display = name ? 'block' : 'none';
    phone.querySelectorAll('.pce-ph-page').forEach(function (pg) {
      pg.classList.toggle('pce-on', pg.getAttribute('data-page') === name);
    });
    if (name) {
      var label = btn && btn.getAttribute('data-title');
      if (!label && btn) label = (btn.textContent || '').trim();
      phone.querySelector('#pce-ph-pagetitle').textContent =
        TITLES[name] || label || name;
    }
    if (name === 'msgs') { unread = 0; badge.style.display = 'none';
      var ab = phone.querySelector('#pce-app-badge'); if (ab) ab.style.display = 'none'; }
    if (name === 'obj') renderObjective();
    if (name === 'map') renderMapZones();
    if (name === 'build') renderBuildPage();
    if (name === 'crew') renderCrewPage();
    if (name === 'crews') renderCrewsPage();
    if (name === 'creator') renderCreatorPage();
    if (name === 'help' || name === 'controls') renderHelpPages();
    if (name === 'store') renderStore();
    refreshStatus();
  }
  /* Event delegation (Dec 31 fix for the 12 dead icons): modules append
     their .pce-app icon + .pce-ph-page AFTER this shell installs, so binding
     only icons present at install left Gun Store / Wave-2 / Mechanisms /
     Cars / Market / Avatar / Wardrobe / GLB Board / Ice Box / Rigs / Soul
     Studio / CPL Map as dead clicks. One delegated listener on the phone
     opens ANY present-or-future icon's page by data-app -> data-page.
     Guard: icons with their own handler (Teleport, Systems, Radio,
     Soundboard, Soul Notes, Missions, Debug) run first (button phase);
     when their page is already on, delegation skips — no double-open. */
  phone.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('.pce-app') : null;
    if (!a || !phone.contains(a)) return;
    var name = a.getAttribute('data-app');
    if (!name) return;
    var target = (name === 'creator' && pageFor('soulstudio')) ? 'soulstudio' : name;
    var pg = pageFor(target);
    var home = phone.querySelector('#pce-ph-home');
    if (pg && pg.classList.contains('pce-on') && home.style.display === 'none') return;
    showApp(name, a);
    if (G.playClick) G.playClick();
  });
  phone.querySelector('#pce-ph-back').addEventListener('click', function () { showApp(null); });
  setInterval(function () {
    var c = phone.querySelector('#pce-ph-clock');
    if (c) c.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }, 5000);
  btn.addEventListener('click', function () {
    setOpen(!phone.classList.contains('pce-open'));
    if (G.playClick) G.playClick();
  });
  addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.code === 'KeyP' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
      e.preventDefault();
      setOpen(!phone.classList.contains('pce-open'));
    }
  });
  phone.querySelector('#pce-phone-close').addEventListener('click', function () { setOpen(false); });
  // tapping a control that opens a panel: put phone away so panel is visible
  phone.querySelector('#pce-ph-controls').addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('button'))
      setTimeout(function () { setOpen(false); }, 60);
  });

  // ---- messages: every toast lands here, never on screen ----
  var seen = {}, msgCount = 0;
  function addMessage(text) {
    text = String(text || '').trim();
    if (!text) return false;
    var now = Date.now();
    if (seen[text] && now - seen[text] < 4000) return false;
    seen[text] = now;
    var empty = msgsEl.querySelector('.pce-ph-empty');
    if (empty) empty.remove();
    var d = document.createElement('div');
    d.className = 'pce-ph-msg';
    var time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    d.innerHTML = '<small>' + time + '</small>';
    d.appendChild(document.createTextNode(text));
    msgsEl.insertBefore(d, msgsEl.firstChild);
    while (msgsEl.children.length > 60) msgsEl.lastChild.remove();
    msgCount++;
    if (!open) {
      unread++;
      badge.textContent = unread > 99 ? '99+' : String(unread);
      badge.style.display = 'block';
      var ab2 = phone.querySelector('#pce-app-badge');
      if (ab2) { ab2.textContent = badge.textContent; ab2.style.display = 'block'; }
      btn.classList.remove('pce-pulse'); void btn.offsetWidth; btn.classList.add('pce-pulse');
    }
    return true;
  }
  var phoneToast = function (msg) { return addMessage(msg); };
  phoneToast.__clearView = true;
  G.toast = phoneToast; G.showToast = phoneToast; G.popup = phoneToast; G.notify = phoneToast;
  if (G.popupManager) { G.popupManager.show = phoneToast; G.popupManager.toast = phoneToast; }
  G.phone = { open: function () { setOpen(true); }, close: function () { setOpen(false); },
              message: addMessage, unread: function () { return unread; },
              showApp: showApp };
  window.__pceShowApp = showApp;

  /* ---- REAL state (Dec 31): money = unified wallet (start $222), health /
     kills / gun / supply = playable game, ammo = ammo gate loadout. The old
     stub line forever read $0/100/30/0/0/0/0. Fake respect/heat dropped. */
  function realState() {
    var w = window.__cplWallet;
    var play = window.__playable || window.__playableApp || null;
    var ps = (play && play.state) || {};
    var ammoApp = window.__ammoApp || window.__ammo || null;
    var lo = ammoApp && ammoApp.loadout;
    var supply = null;
    if (play && typeof play.supply === 'number') supply = play.supply;
    else if (window.__market && window.__market.stock &&
             typeof window.__market.stock.plushie === 'number')
      supply = window.__market.stock.plushie;
    return {
      cash: w ? w.get() : (typeof ps.money === 'number' ? ps.money : (G.state.cash || 0)),
      health: typeof ps.health === 'number' ? ps.health : null,
      kills: typeof ps.kills === 'number' ? ps.kills : null,
      gun: ps.gun || null,
      picked: typeof ps.picked === 'number' ? ps.picked : -1,
      mag: lo ? lo.mag : null,
      reserve: lo ? lo.reserve : null,
      supply: supply,
      play: play
    };
  }
  function refreshStatus() {
    var r = realState();
    // keep the legacy stub fields honest for anything still reading G.state
    if (G.state.cash !== r.cash) G.state.cash = r.cash; // bound setter: avoid notify loop
    if (r.health !== null) G.state.health = r.health;
    if (r.kills !== null) G.state.kills = r.kills;
    if (r.mag !== null) G.state.ammo = r.mag;
    if (r.supply !== null) G.state.stock = r.supply;
    var parts = ['💵 $' + r.cash];
    parts.push(r.health !== null ? '❤️ ' + Math.round(r.health) : '❤️ —');
    parts.push('🔫 ' + (r.gun || 'glock') +
      (r.mag !== null ? ' ' + r.mag + '/' + r.reserve : ''));
    if (r.supply !== null) parts.push('🧸 supply ' + Math.floor(r.supply));
    parts.push('💀 kills ' + (r.kills !== null ? r.kills : 0));
    if (!r.play) parts.push('pick your character to start');
    statusEl.textContent = parts.join(' · ');
  }
  setInterval(function () { if (open) refreshStatus(); }, 1000);

  /* ---- messages feed: kill/loot actually land here ----
     Wallet income (kill +$35, loot +$25/+$120, merch, collect) arrives via
     subscribe; kill count is polled from playable state; other modules can
     dispatch cpl:kill / cpl:loot / cpl:message CustomEvents. */
  var lastKills = null;
  setInterval(function () {
    var r = realState();
    if (r.kills === null) return;
    if (lastKills !== null && r.kills > lastKills)
      addMessage('💀 Kill confirmed — ' + r.kills + ' total · 💵 $' + r.cash);
    lastKills = r.kills;
  }, 800);
  (function wireWalletFeed() {
    var w = window.__cplWallet;
    if (!w || !w.subscribe) { setTimeout(wireWalletFeed, 700); return; }
    if (w.__cleanPhoneFeed) return;
    w.__cleanPhoneFeed = true;
    w.subscribe(function (balance, delta, reason) {
      if (delta > 0)
        addMessage('💵 +$' + delta + ' — balance $' + balance +
          (reason && reason !== 'playable.set' ? ' (' + reason + ')' : ''));
      if (open && delta !== 0) refreshStatus();
    });
  })();
  ['cpl:kill', 'cpl:loot', 'cpl:message'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      var d = e && e.detail;
      addMessage(typeof d === 'string' ? d :
        (d && d.text) || (ev === 'cpl:kill' ? '💀 Kill confirmed' : '💰 Loot'));
    });
  });

  /* ---- Objective / Map / Build / Crew / Crews / Creator / Help pages ---- */
  function escHtml(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function stepRow(done, title, hint) {
    return '<div style="display:flex;gap:10px;align-items:flex-start;margin:8px 0;' +
      'padding:10px 12px;border-radius:14px;border:2px solid ' +
      (done ? '#2ee66b' : 'rgba(255,255,255,.3)') + ';background:rgba(255,255,255,.07)">' +
      '<span style="font-size:22px">' + (done ? '✅' : '⬜') + '</span><span>' +
      '<b style="font:900 16px system-ui">' + escHtml(title) + '</b>' +
      '<small style="display:block;color:#ffd7ea;font:700 13px system-ui">' +
      escHtml(hint) + '</small></span></div>';
  }
  function gunOwnedBeyondStarter() {
    var r = realState();
    if (r.gun && r.gun !== 'glock') return true;
    try {
      var gs = window.__gunStore && window.__gunStore.audit && window.__gunStore.audit();
      if (gs && gs.owned && gs.owned.length > 1) return true;
      var w2 = window.__gunsWave2 && window.__gunsWave2.audit && window.__gunsWave2.audit();
      if (w2 && w2.owned && w2.owned.length > 0) return true;
    } catch (e) {}
    return false;
  }
  function renderObjective() {
    var el = phone.querySelector('#cpl-objective-flow');
    if (!el) return;
    var r = realState();
    var pos = null;
    try { pos = G.playerPos && G.playerPos(); } catch (e) {}
    var inPink = !!(pos && Math.abs(pos.x) < 16 && pos.z > -38 && pos.z < 20);
    var cargo = 0;
    try {
      var mr = window.__marketRow && window.__marketRow.audit && window.__marketRow.audit();
      if (mr) cargo = mr.cargoLoads || 0;
    } catch (e) {}
    var earned = r.cash > 222 || cargo > 0 || (r.supply || 0) > 0;
    el.innerHTML =
      '<div class="pce-ph-sec">🎯 THE FLOW — PINK CLOUD EMPIRE</div>' +
      stepRow(inPink || r.picked >= 0, '1. Start safe on Pink Cloud',
        inPink ? 'You are on the safe block. Nobody shoots here.'
               : 'Teleport app → Pink Cloud Safe Zone. Pick your character first.') +
      stepRow(earned, '2. Earn at Market Row (south of Pink, z=49)',
        'Cash $' + r.cash + ' · cargo loads ' + cargo + ' · supply ' +
        (r.supply === null ? '—' : r.supply) +
        '. Buy low in the Market app, deliver cargo, sell merch.') +
      stepRow(gunOwnedBeyondStarter(), '3. Buy a gun + ammo',
        'Gun Store / Wave-2 apps. Buying equips it in your hand. ' +
        'In hand now: ' + (r.gun || 'glock') + '.') +
      stepRow((r.kills || 0) > 0, '4. Fight for turf — next block over is war',
        'Kills ' + (r.kills || 0) + '. Kill +$35, loot bags +$120. ' +
        'Claim zones in Systems / Crews. Dying costs $60.') +
      '<div style="font:700 13px system-ui;color:#ffd7ea;margin-top:6px">' +
      'Money is one wallet everywhere: kills, loot, Market, Gun Store, Cars. ' +
      'Start $222.</div>';
  }
  function renderMapZones() {
    var el = phone.querySelector('#cpl-map-zones');
    if (!el) return;
    var cities = G.voidCities || [];
    var zones = [
      ['🏠 Pink Cloud Safe Zone', 'home street · theater · houses · (0, 6) — safe'],
      ['🏬 Market Row', '5 stores south of Pink · z=49 · buy / cargo / deliver'],
      ['🔫 Soul & Steel (Gun Store)', 'phone app — buy guns + ammo, equips in hand'],
      ['🔺 CPL Library', 'Cosmic Pyramid Library · (42, 28)'],
      ['⌂ CPL Middle', 'foundation grid · 198 plots · (0, 70)'],
      ['🌆 Blueprint Void City', 'war block — factions fight, enter from Teleport app'],
      ['🪽 Faction void cities', cities.length + ' cities — Teleport app flies you there']
    ];
    el.innerHTML = '<div class="pce-ph-sec">🗺️ MAP — ZONES</div>' +
      zones.map(function (z) {
        return '<div class="pce-ph-msg"><b>' + escHtml(z[0]) + '</b><small>' +
          escHtml(z[1]) + '</small></div>';
      }).join('') +
      '<div style="font:800 14px system-ui;color:#ffd23f;margin-top:8px">' +
      '🌀 Fast travel: Teleport app (first icon). Walk north out of Pink = war.</div>';
  }
  function renderBuildPage() {
    var el = phone.querySelector('#cpl-build-page');
    if (!el) return;
    el.innerHTML =
      '<div class="pce-ph-sec">🏗️ BUILD / GOD</div>' +
      '<div class="pce-ph-msg"><b>God mode is on the desktop keys</b><small>' +
      'G = god fly on/off · F = fly · scroll = zoom. Full list in ⌨️ Help.</small></div>' +
      '<div class="pce-ph-msg"><b>Place / mark</b><small>' +
      'God HUD buttons place a block / drop a marker in front of you. ' +
      'They live in 🎮 Controls when swept into the phone.</small></div>' +
      '<div class="pce-ph-msg"><b>Pick what gets built</b><small>' +
      '🧊 GLB Board: pick any of 325 GLBs + where it goes (saved pick). ' +
      '🗺️ CPL Map: want / do-not-want on 110 pieces. 🐞 Debug: live constants.</small></div>' +
      '<button class="pce-buy" data-goto="glbboard" style="display:block;width:100%;margin:8px 0;padding:14px">🧊 Open GLB Board</button>' +
      '<button class="pce-buy" data-goto="help" style="display:block;width:100%;margin:8px 0;padding:14px">⌨️ Open Help — all controls</button>';
    wireGoto(el);
  }
  function renderCrewPage() {
    var el = phone.querySelector('#cpl-crew-page');
    if (!el) return;
    var lines = 'Make money first, then recruit. Crew wages come out of the ' +
      'same $ wallet — keep runway before you hire.';
    try {
      var a = window.__crew && window.__crew.audit && window.__crew.audit();
      if (a) lines = 'Roster cap ' + a.cap + ' · wage due $' + a.wageDue +
        ' · cash $' + a.cash + ' · ranks: ' + (a.ranks || []).join(' → ') + '. ' + lines;
    } catch (e) {}
    el.innerHTML =
      '<div class="pce-ph-sec">🪖 CREW — RECRUIT / TRAIN</div>' +
      '<div class="pce-ph-msg">' + escHtml(lines) + '</div>' +
      '<div class="pce-ph-msg"><b>How recruiting works</b><small>' +
      'Earn at Market Row → claim turf (Systems app) to raise your roster cap ' +
      '→ crew collects money home and skims their cut. Live roster/wages are ' +
      'in 🌐 Systems.</small></div>' +
      '<button class="pce-buy" data-goto="systems" style="display:block;width:100%;margin:8px 0;padding:14px">🌐 Open Systems — turf + crew</button>';
    wireGoto(el);
  }
  function renderCrewsPage() {
    var el = phone.querySelector('#cpl-crews-page');
    if (!el) return;
    var body = 'Claim neutral turf to grow Pink. Zones pay hourly into the wallet.';
    try {
      var t = window.__turf && window.__turf.audit && window.__turf.audit();
      if (t && t.zones) {
        var pink = t.zones.filter(function (z) { return z.owner === 'pink'; }).length;
        body = t.zones.length + ' zones · Pink owns ' + pink +
          ' · hourly net $' + ((t.income && t.income.pink) || 0) + '. ' + body;
      }
    } catch (e) {}
    el.innerHTML =
      '<div class="pce-ph-sec">🚩 CREWS / TURF</div>' +
      '<div class="pce-ph-msg">' + escHtml(body) + '</div>' +
      '<button class="pce-buy" data-goto="systems" style="display:block;width:100%;margin:8px 0;padding:14px">🌐 Open Systems — claim turf</button>' +
      '<button class="pce-buy" data-goto="map" style="display:block;width:100%;margin:8px 0;padding:14px">🗺️ Open Map — zones</button>';
    wireGoto(el);
  }
  function renderCreatorPage() {
    var el = phone.querySelector('#cpl-creator-page');
    if (!el) return;
    el.innerHTML =
      '<div class="pce-ph-sec">🎨 CREATOR</div>' +
      '<div class="pce-ph-msg">Soul Studio is still loading. When it lands, ' +
      'this icon opens it directly — mix the main 8, assemble, play as your soul.</div>' +
      '<button class="pce-buy" data-goto="avatar" style="display:block;width:100%;margin:8px 0;padding:14px">🖼️ Avatar picks</button>' +
      '<button class="pce-buy" data-goto="wardrobe" style="display:block;width:100%;margin:8px 0;padding:14px">👗 Wardrobe catalog</button>';
    wireGoto(el);
  }
  function wireGoto(el) {
    el.querySelectorAll('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-goto');
        if (pageFor(name)) showApp(name, b);
        else addMessage('📱 That app is still loading — try again in a second.');
      });
    });
  }
  var HELP_ROWS = [
    ['🖱️ Click ground', 'walk there'],
    ['🖱️ Click enemy', 'attack / shoot them'],
    ['W A S D / ← ↑ ↓ →', 'move'],
    ['Space', 'jump'],
    ['Shift', 'run'],
    ['E', 'interact / buy / talk'],
    ['R', 'reload'],
    ['1–9', 'weapons'],
    ['G', 'god fly on/off'],
    ['P', 'phone open/close'],
    ['Esc', 'close phone / panel'],
    ['Scroll wheel', 'zoom in / out'],
    ['📱 Phone', 'left pad = move · FIRE = shoot · 📱 button = this phone']
  ];
  function helpHtml() {
    return '<div class="pce-ph-sec">⌨️ CONTROLS — DESKTOP + PHONE</div>' +
      HELP_ROWS.map(function (r) {
        return '<div class="pce-ph-msg" style="display:flex;justify-content:space-between;gap:10px">' +
          '<b>' + escHtml(r[0]) + '</b><span style="text-align:right">' +
          escHtml(r[1]) + '</span></div>';
      }).join('');
  }
  function renderHelpPages() {
    var a = phone.querySelector('#cpl-help-page');
    if (a) a.innerHTML = helpHtml();
    var b = phone.querySelector('#cpl-controls-help');
    if (b) b.innerHTML = helpHtml();
  }
  renderHelpPages();

  // ---- invisible finger-walk: drag anywhere left side, no joystick shown ----
  var zone = document.createElement('div');
  zone.id = 'pce-movezone';
  zone.setAttribute('aria-label', 'Drag to walk, push far or double-tap hold to run');
  var lastTap=0,runLock=false;
  document.body.appendChild(zone);
  var drag = null;
  zone.addEventListener('pointerdown', function (e) {
    if (!G.started || open || drag) return; // one walk finger; FIRE finger is separate
    var nowT=Date.now(); runLock=(nowT-lastTap<380); lastTap=nowT;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { zone.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault(); e.stopPropagation();
  });
  zone.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = (e.clientX - drag.x) / 55, dy = (e.clientY - drag.y) / 55;
    var mag = Math.hypot(dx, dy);
    if (mag > 1) { dx /= mag; dy /= mag; }
    if (mag < 0.12) { dx = 0; dy = 0; }
    G.input.mx = dx; G.input.mz = -dy;
    G.input.sprint = runLock || mag > 1.02; // push past rim = RUN (was 1.6=88px, unreachable)
    e.preventDefault(); e.stopPropagation();
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null; runLock=false; G.input.mx = 0; G.input.mz = 0; G.input.sprint = false;
  }
  zone.addEventListener('pointerup', endDrag);
  zone.addEventListener('pointercancel', endDrag);
  // contextual prompts -> phone messages (deduped, change-only)
  var lastPrompt = '';
  var origSetPrompt = G.setPrompt;
  G.setPrompt = function (txt) {
    if (origSetPrompt) origSetPrompt(''); // never paint it
    txt = String(txt || '').trim();
    if (txt && txt !== lastPrompt) addMessage(txt);
    lastPrompt = txt;
  };


  // ---- crosshair picker (phone app, saved) ----
  var crossEl = phone.querySelector('#pce-ph-cross');
  var CROSS = [['classic','✚ Classic'],['dot','• Dot'],['circle','◎ Circle'],
               ['diamond','◇ Diamond'],['pinkx','✕ Pink X']];
  /* Real crosshair element: foundation index creates a fixed centre '+'
     div with NO id (the old picker styled #pce2-cross, which only exists
     inside the blueprint — so styles changed nothing on screen). Find that
     element (or #bp-cross/#pce2-cross if present), tag it #cpl-crosshair,
     and style IT. Create one only if none exists yet. */
  function findCrosshair() {
    var el = document.getElementById('cpl-crosshair') ||
             document.getElementById('pce2-cross') ||
             document.getElementById('bp-cross');
    if (!el) {
      var cands = document.querySelectorAll('body > div');
      for (var i = 0; i < cands.length; i++) {
        var t = (cands[i].textContent || '').trim();
        if ((t === '+' || t === '✚' || t === '⊕') &&
            cands[i].style && cands[i].style.position === 'fixed') {
          el = cands[i]; break;
        }
      }
    }
    if (!el) {
      el = document.createElement('div');
      document.body.appendChild(el);
    }
    if (!el.id) el.id = 'cpl-crosshair';
    el.style.position = 'fixed';
    el.style.left = '50%'; el.style.top = '50%';
    el.style.transform = 'translate(-50%,-50%)';
    el.style.zIndex = '10001';
    el.style.pointerEvents = 'none';
    el.style.display = 'block';
    return el;
  }
  var CROSS_STYLES = {
    classic: { ch: '✚', color: '#00ffcc', size: '34px', shadow: '0 0 8px #000' },
    dot:     { ch: '•', color: '#ffffff', size: '30px', shadow: '0 0 6px #000' },
    circle:  { ch: '◎', color: '#ffffff', size: '42px', shadow: '0 0 8px #000' },
    diamond: { ch: '◇', color: '#2ee6c8', size: '40px', shadow: '0 0 8px #000' },
    pinkx:   { ch: '✕', color: '#ff5fa2', size: '36px', shadow: '0 0 10px #ff2e88' }
  };
  function setCross(name, quiet) {
    if (!CROSS_STYLES[name]) name = 'classic';
    document.body.className = document.body.className.replace(/\bpce-cross-\w+/g, '').trim();
    document.body.classList.add('pce-cross-' + name);
    var el = findCrosshair();
    var st = CROSS_STYLES[name];
    el.textContent = st.ch;
    el.style.color = st.color;
    el.style.font = '900 ' + st.size + ' system-ui';
    el.style.textShadow = st.shadow;
    window.__cplCrosshair = el;
    try { localStorage.setItem('pce-crosshair', name); } catch (e) {}
    if (!quiet) addMessage('⊕ Crosshair: ' + name);
  }
  window.__setCrosshair = setCross;
  CROSS.forEach(function (c) {
    var b = document.createElement('button');
    b.className = 'pce-buy'; b.style.cssText = 'display:block;width:100%;margin:7px 0;padding:14px';
    b.textContent = c[1];
    b.addEventListener('click', function () { setCross(c[0]); });
    crossEl.appendChild(b);
  });
  var lockBtn = document.createElement('button');
  lockBtn.className = 'pce-buy';
  lockBtn.style.cssText = 'display:block;width:100%;margin:12px 0;padding:14px;background:linear-gradient(145deg,#ff3344,#7f1d1d)';
  var lockOn = true;
  try { lockOn = localStorage.getItem('pce-lockon') !== '0'; } catch (e) {}
  function paintLock() { lockBtn.textContent = '🎯 Lock-on aim: ' + (lockOn ? 'ON' : 'OFF') + ' (blueprint war block only — foundation aim is manual)'; }
  lockBtn.addEventListener('click', function () {
    lockOn = !lockOn; paintLock();
    try { localStorage.setItem('pce-lockon', lockOn ? '1' : '0'); } catch (e) {}
  });
  paintLock(); crossEl.appendChild(lockBtn);
  try { setCross(localStorage.getItem('pce-crosshair') || 'classic', true); } catch (e) { setCross('classic', true); }

  // lock ring + soft lock-on while firing/aiming (stays on target)
  var ring = document.createElement('div'); ring.id = 'pce-lockring';
  document.body.appendChild(ring);
  var hitmark = document.createElement('div'); hitmark.id = 'pce-hitmark';
  hitmark.textContent = '✕';
  document.body.appendChild(hitmark);
  G.tickers.push(function (dt) {
    /* started class every frame: sweep's 1s poll left FIRE hidden up to
       a second after picking a character */
    document.body.classList.toggle('pce-started', !!G.started);
    hitmark.style.display =
      (G.hitmarkerT && performance.now() - G.hitmarkerT < 180) ? 'block' : 'none';
    var locked = null;
    if (lockOn && G.started && (G.firing || (G.player && G.player.aiming)) && G.enemies) {
      var pos = G.playerPos(), best = 0.42;
      G.enemies.forEach(function (e) {
        if (!e.alive || !e.group) return;
        var dx = e.group.position.x - pos.x, dz = e.group.position.z - pos.z;
        var dist = Math.hypot(dx, dz);
        if (dist < 2 || dist > 48) return;
        var want = Math.atan2(-dx, -dz);
        var d = want - G.player.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        if (Math.abs(d) < best) { best = Math.abs(d); locked = { d: d, dist: dist }; }
      });
      if (locked) G.player.yaw += locked.d * Math.min(1, dt * 14);
    }
    ring.style.display = locked ? 'block' : 'none';
    G.lockedOn = !!locked;
  });

  // simple reload: double-tap FIRE (empty-mag auto-reload already in gunfx)
  var lastFireTap = 0;
  document.addEventListener('pointerdown', function (e) {
    if (G.started && !open && e.target &&
        (e.target.id === 'fireBtn' || e.target.id === 'pce-fire')) {
      var now = Date.now();
      if (now - lastFireTap < 380) {
        if (G.reloadGun) G.reloadGun();
        else document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }));
        addMessage('🔫 Reloading…');
      }
      lastFireTap = now;
    }
  }, true);

  // ---- market store app: phones / clothes / merch / supply / jewelry ----
  var storeEl = phone.querySelector('#pce-ph-store');
  var carried = 0; // $ value of merchandise on your body = rob risk
  try { carried = +localStorage.getItem('pce-carried') || 0; } catch (e) {}
  var ownedPhones = ['bapple'], equippedPhone = 'bapple';
  try {
    ownedPhones = JSON.parse(localStorage.getItem('pce-phones') || '["bapple"]');
    equippedPhone = localStorage.getItem('pce-phone-equipped') || 'bapple';
  } catch (e) {}
  var PHONES = [
    { id: 'bapple', name: '🍎 Bapple Phone', desc: 'Starter. Pink Cloud edition.', price: 0, frame: '#ff5fa2' },
    { id: 'bapple-plus', name: '🍎 Bapple Phone Plus', desc: 'Bigger screen, gold trim.', price: 500, frame: '#ffd23f' },
    { id: 'bapple-boy', name: '🎮 Bapple Boy', desc: 'Game-boy shell, teal buttons.', price: 750, frame: '#2ee6c8' },
    { id: 'bapple-max', name: '👑 Bapple Phone Max', desc: 'Empire flagship. Diamond pink.', price: 1500, frame: '#ff2e88' }
  ];
  var GOODS = [
    { sec: '👕 CLOTHES', id: 'fit-pink', name: 'Pink Poison Fit', desc: 'Catalog pick — saved, body swap in Wardrobe', price: 300, kind: 'clothes' },
    { sec: '👕 CLOTHES', id: 'fit-teal', name: 'Teal King Fit', desc: 'Catalog pick — saved, body swap in Wardrobe', price: 300, kind: 'clothes' },
    { sec: '🧸 MERCH', id: 'merch-box', name: 'Betty Plush Merch Box', desc: 'Carry it, sell it for profit', price: 200, kind: 'merch', value: 220 },
    { sec: '🏭 SUPPLY WAREHOUSE', id: 'supply-10', name: 'Plushie Supply ×10', desc: '+10 real plushie supply stock', price: 150, kind: 'supply', stock: 10 },
    { sec: '🏭 SUPPLY WAREHOUSE', id: 'supply-50', name: 'Plushie Supply ×50', desc: '+50 real plushie supply stock', price: 600, kind: 'supply', stock: 50 },
    { sec: '💎 JEWELRY', id: 'chain', name: '222 Gold Chain', desc: 'Catalog pick — saved, see Ice Box', price: 800, kind: 'jewelry' },
    { sec: '💎 JEWELRY', id: 'ring', name: 'Soul Collection Ring', desc: 'Catalog pick — saved, see Ice Box', price: 650, kind: 'jewelry' }
  ];
  function saveStore() {
    try {
      localStorage.setItem('pce-carried', String(carried));
      localStorage.setItem('pce-phones', JSON.stringify(ownedPhones));
      localStorage.setItem('pce-phone-equipped', equippedPhone);
    } catch (e) {}
  }
  function applyPhoneFrame() {
    var ph = PHONES.filter(function (x) { return x.id === equippedPhone; })[0] || PHONES[0];
    phone.style.borderLeftColor = ph.frame;
    btn.style.borderColor = ph.frame;
  }
  function renderStore() {
    var s = G.state || {};
    var html = '<div class="pce-ph-msg">💵 Wallet $' + (s.cash || 0) + ' (same money as kills/loot/Market)' +
      ' · 🎒 Carried merch $' + carried +
      (carried >= 200 ? '<small>⚠️ Rob risk: crews can smell carried merchandise. Sell it or stash it home.</small>' : '') +
      '</div>' +
      '<button class="pce-buy" id="pce-sell-carried" style="display:block;width:100%;margin:8px 0;padding:14px"' +
      (carried > 0 ? '' : ' disabled') + '>💰 Sell carried merch ($' + carried + ')</button>' +
      '<div class="pce-ph-sec">📱 CHARACTER PHONES — buy + swap</div>';
    PHONES.forEach(function (ph) {
      var owned = ownedPhones.indexOf(ph.id) >= 0;
      html += '<div class="pce-store-item"><span>' + ph.name + '<small>' + ph.desc + '</small></span>' +
        '<button class="pce-buy" data-phone="' + ph.id + '">' +
        (equippedPhone === ph.id ? 'EQUIPPED' : owned ? 'SWAP' : 'BUY $' + ph.price) + '</button></div>';
    });
    var lastSec = '';
    GOODS.forEach(function (g) {
      if (g.sec !== lastSec) { html += '<div class="pce-ph-sec">' + g.sec + '</div>'; lastSec = g.sec; }
      html += '<div class="pce-store-item"><span>' + g.name + '<small>' + g.desc + '</small></span>' +
        '<button class="pce-buy" data-good="' + g.id + '">BUY $' + g.price + '</button></div>';
    });
    storeEl.innerHTML = html;
    var sell = storeEl.querySelector('#pce-sell-carried');
    if (sell) sell.addEventListener('click', function () {
      if (carried <= 0) return;
      var payout = Math.round(carried * 0.85); // audit S: 15% fence fee kills buy->sell arbitrage
      if (G.addCash) G.addCash(payout, 'merch sold'); else s.cash += payout;
      addMessage('💰 Sold carried merch +$' + payout + ' (15% fence fee)');
      carried = 0; saveStore(); renderStore(); refreshStatus();
    });
    storeEl.querySelectorAll('[data-phone]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ph = PHONES.filter(function (x) { return x.id === b.getAttribute('data-phone'); })[0];
        if (ownedPhones.indexOf(ph.id) < 0) {
          if ((s.cash || 0) < ph.price) { addMessage('💵 Need $' + ph.price + ' for ' + ph.name); return; }
          s.cash -= ph.price; ownedPhones.push(ph.id);
          addMessage('📱 Bought ' + ph.name);
        }
        equippedPhone = ph.id; saveStore(); applyPhoneFrame(); renderStore(); refreshStatus();
        addMessage('📱 Now using ' + ph.name);
      });
    });
    storeEl.querySelectorAll('[data-good]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = GOODS.filter(function (x) { return x.id === b.getAttribute('data-good'); })[0];
        if ((s.cash || 0) < g.price) { addMessage('💵 Need $' + g.price + ' for ' + g.name); return; }
        s.cash -= g.price; // s.cash is bindProperty'd to the unified wallet
        if (g.kind === 'supply') {
          var stocked = false;
          try {
            if (window.__plushieDrop && window.__plushieDrop.addSupply)
              stocked = window.__plushieDrop.addSupply(g.stock);
            if (!stocked && window.__market && window.__market.stock &&
                typeof window.__market.stock.plushie === 'number') {
              window.__market.stock.plushie += g.stock; stocked = true;
            }
          } catch (e2) {}
          if (!stocked) s.stock = (s.stock || 0) + g.stock;
          carried += Math.round(g.price * 0.6);
        }
        if (g.kind === 'merch') carried += g.value;
        if (g.kind === 'clothes' || g.kind === 'jewelry') {
          // honest catalog pick: saved locally, no fake respect/body swap
          try {
            var owned = JSON.parse(localStorage.getItem('pce-goods-owned') || '[]');
            if (owned.indexOf(g.id) < 0) owned.push(g.id);
            localStorage.setItem('pce-goods-owned', JSON.stringify(owned));
          } catch (e3) {}
          carried += Math.round(g.price * 0.5);
        }
        addMessage('🛍️ Bought ' + g.name + ' — carried merch $' + carried + (carried >= 200 ? ' ⚠️ rob risk' : ''));
        saveStore(); renderStore(); refreshStatus();
      });
    });
  }
  renderStore(); applyPhoneFrame();
  // rob risk: carrying merch through the war block can get you stuck up
  setInterval(function () {
    if (!G.started || carried < 200 || G.inSafeZone) return;
    var pos = G.playerPos ? G.playerPos() : { z: 0 };
    if (pos.z > 24) return; // home block safe
    if (Math.random() < 0.06 + carried / 20000) {
      var lost = Math.round(carried * (0.3 + Math.random() * 0.4));
      carried -= lost; saveStore(); renderStore();
      addMessage('🚨 ROBBED leaving supply! Lost $' + lost + ' of carried merch. Carried now $' + carried);
      if (G.shake) G.shake(0.3);
    }
  }, 8000);

  // ---- sweep: pull every overlay/control into the phone, hide the rest ----
  function moveInto(sel, slotSel) {
    var slot = phone.querySelector(slotSel);
    document.querySelectorAll(sel).forEach(function (n) {
      if (n.parentNode !== slot) slot.appendChild(n);
    });
  }
  function sweep() {
    document.body.classList.toggle('pce-started', !!G.started);
    moveInto('#pce2-obj', '#pce-ph-obj');
    moveInto('#pce2-dock', '#pce-ph-controls');
    moveInto('#pce-row', '#pce-ph-controls');
    moveInto('#minimap', '#pce-ph-map');
    moveInto('#pce2-legend', '#pce-ph-map');
    moveInto('#territory-hud', '#pce-ph-map');
    moveInto('#faction-war-ui', '#pce-ph-map');
    moveInto('#pce-home-guns', '#pce-ph-controls');
    // sprint + reload into a phone row (auto-reload on empty still covers fights)
    var row = phone.querySelector('#pce-ph-btnrow');
    if (!row) {
      row = document.createElement('div'); row.id = 'pce-ph-btnrow';
      phone.querySelector('#pce-ph-controls').appendChild(row);
    }
    ['#pce-sprint', '#pce-reload', '#pce-roster-btn'].forEach(function (sel) {
      var n = document.querySelector(sel);
      if (n && n.parentNode !== row) row.appendChild(n);
    });
    // creator toggle (its chrome stays full-screen when creator is ON)
    var cr = document.getElementById('pce-creator-root');
    var crBtn = cr && cr.querySelector(':scope > button');
    if (crBtn && crBtn.parentNode !== phone.querySelector('#pce-ph-controls'))
      phone.querySelector('#pce-ph-controls').appendChild(crBtn);
    // interactions module: unnamed objective/toast/prompt divs
    document.querySelectorAll('body > div').forEach(function (n) {
      if (n.id) return;
      var t = (n.textContent || '').trim();
      if (n.getAttribute('aria-live') === 'polite') { n.style.display = 'none'; return; } // its toast
      if (/^Objective:/.test(t)) { // its objective -> phone
        var slot = phone.querySelector('#pce-ph-obj');
        if (n.parentNode !== slot) {
          n.style.cssText = 'background:rgba(255,255,255,.07);color:#fff;font:700 14px/1.4 system-ui;' +
            'padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);margin-top:8px';
          slot.appendChild(n);
        }
      }
    });
    document.querySelectorAll('body button').forEach(function (b) {
      if (phone.contains(b) || b.id === 'pce-fire' || b.id === 'pce-phone-btn') return;
      var t = (b.textContent || '').trim();
      if (/^(ENTER|EXIT|🛋 CUSTOMIZE|USE|Talk|E — Talk)/.test(t)) {
        var slot = phone.querySelector('#pce-ph-controls');
        if (b.parentNode !== slot) { b.style.position = 'static'; b.style.marginTop = '8px'; slot.appendChild(b); }
      }
    });
    if (open) refreshStatus();
  }
  sweep();
  setInterval(sweep, 250);
  addMessage('📱 Your phone holds messages + controls now. Screen clear — go run the block.');
}


export function initCleanScreenPhone(ctx){
  // Dec 31: shell delegation opens late-appended apps; status/objective/map
  // read real wallet+playable state; crosshair styles the real centre div.
  const player=ctx.player, voidCities=ctx.voidCities||[];
  const G={started:true,state:{cash:window.__cplWallet?window.__cplWallet.get():0,health:100,ammo:30,stock:0,respect:0,heat:0,kills:0},
    weapon:{name:'FIRE'},input:{mx:0,mz:0,sprint:false},tickers:[],enemies:[],
    voidCities,
    player:{yaw:0,aiming:false},playerPos:()=>player.position,setPrompt:()=>{}};
  if(window.__cplWallet) window.__cplWallet.bindProperty(G.state,'cash','cleanPhone');
  initClearView(G);
  const phone=document.getElementById('pce-phone');
  const css=document.createElement('style');css.id='cpl-clean-screen';
  css.textContent=
   '#hud,#pce-movezone,#pce-joy,#pce-aim,#pce-hint{display:none!important}'+
   '#mousepad{width:172px!important;height:172px!important;left:18px!important;bottom:22px!important;z-index:10002!important;background:radial-gradient(circle at 50% 50%,rgba(255,119,204,.32),rgba(20,8,40,.55) 68%)!important;border:3px solid rgba(255,119,204,.9)!important;box-shadow:0 0 26px rgba(255,47,140,.5),inset 0 0 0 14px rgba(255,255,255,.06);backdrop-filter:blur(2px)}'+
   '#mousepad::after{content:"MOVE";position:absolute;left:0;right:0;bottom:13px;text-align:center;color:#ffd7ea;font:900 13px system-ui;letter-spacing:.24em;pointer-events:none}'+
   '#fireBtn{right:22px!important;bottom:28px!important;width:116px!important;height:116px!important;font-size:20px!important;z-index:10002!important;box-shadow:0 0 28px rgba(255,51,85,.65)}'+
   '#pce-phone-btn{display:block!important;z-index:10004!important}'+
   '#pce-phone{z-index:10005!important}'+
   '#pce-ph-controls>*{position:static!important;transform:none!important;width:100%!important;max-width:100%!important;margin:10px 0!important;box-sizing:border-box!important}'+
   '#pce-ph-controls button{min-height:48px;font-size:16px}'+
   '.cpl-tp{display:block;width:100%;margin:8px 0;padding:15px;border-radius:14px;border:2px solid #2ee6c8;background:rgba(46,230,200,.14);color:#fff;font:900 17px system-ui;text-align:left;cursor:pointer}'+
   '.cpl-tp small{display:block;font:700 12px system-ui;color:#ffd7ea;margin-top:2px}'+
   '@media (max-width:520px){#mousepad{width:126px!important;height:126px!important;left:12px!important;bottom:16px!important}'+
   '#mousepad::after{bottom:9px!important;font-size:11px!important}'+
   '#fireBtn{width:92px!important;height:92px!important;right:12px!important;bottom:24px!important;font-size:15px!important}}';
  document.head.appendChild(css);
  document.body.classList.add('pce-started');
  // ---- Teleport app inside the exact blueprint phone ----
  const apps=phone.querySelector('#pce-ph-apps');
  const tpBtn=document.createElement('button');tpBtn.className='pce-app';tpBtn.dataset.app='teleport';
  tpBtn.innerHTML='<i style="background:linear-gradient(145deg,#2ee6c8,#7b2eff)">🌀</i>Teleport';
  apps.insertBefore(tpBtn,apps.firstChild);
  const page=document.createElement('div');page.className='pce-ph-page';page.dataset.page='teleport';
  page.innerHTML='<div class="pce-ph-sec">🌀 TELEPORT — TOWNS + CITIES</div><div id="cpl-tp-list"></div>';
  phone.querySelector('#pce-ph-appview').appendChild(page);
  const list=page.querySelector('#cpl-tp-list');
  const closePhone=()=>phone.classList.remove('pce-open');
  function tp(label,sub,fn){const b=document.createElement('button');b.className='cpl-tp';
    b.innerHTML=label+'<small>'+sub+'</small>';b.onclick=()=>{fn();closePhone();
    if(G.phone)G.phone.message('🌀 Teleported: '+label)};list.appendChild(b)}
  const go=(x,y,z)=>()=>{if(window.__bp&&window.__bp.active&&ctx.exit)ctx.exit();
    player.position.set(x,y,z)};
  tp('🏠 Pink Cloud Safe Zone','home street · theater · houses',go(0,2,6));
  tp('🔺 CPL Library','Cosmic Pyramid Library · books · planets',go(42,18,28));
  tp('⌂ CPL Middle','foundation grid · 198 plots',go(0,30,70));
  tp('🌆 Blueprint Void City — New City','FIGHTING + SHOOTING · factions · enter blueprint',()=>{if(ctx.enter)ctx.enter()});
  tp('⬅ Exit Blueprint to CPL City','leave void city, back to foundation',()=>{if(ctx.exit)ctx.exit();player.position.set(313,2,196)});
  voidCities.forEach(c=>tp('🪽 '+c[0],'void city · ('+c[1]+','+c[3]+')',go(c[1],(c[2]||0)+24,c[3]+70)));
  tpBtn.addEventListener('click',()=>{
    phone.querySelector('#pce-ph-home').style.display='none';
    phone.querySelector('#pce-ph-appview').style.display='block';
    phone.querySelectorAll('.pce-ph-page').forEach(pg=>pg.classList.toggle('pce-on',pg.dataset.page==='teleport'));
    phone.querySelector('#pce-ph-pagetitle').textContent='🌀 Teleport — Towns + Cities';});
  // ---- sweep: nothing card-shaped on screen, everything into phone ----
  const keep=new Set(['mousepad','fireBtn','pce-phone-btn','pce-phone','bp-root']);
  function sweep(){
    const slot=phone.querySelector('#pce-ph-controls');if(!slot)return;
    document.querySelectorAll('body>*').forEach(el=>{
      if(keep.has(el.id)||el.tagName==='CANVAS'||el.tagName==='STYLE'||el.tagName==='SCRIPT')return;
      const t=(el.textContent||'').trim();
      if(el.id==='cpl-crosshair'||t==='+'||t==='✚'||t==='◎'||t==='◇'||t==='✕'||t==='•'){
        el.style.setProperty('display','block','important');return}
      if(el.id==='bpExitBtn'){ // never trapped in blueprint
        el.style.setProperty('display',(window.__bp&&window.__bp.active)?'block':'none','important');return}
      if(el.id==='hud'||el.id==='pce-movezone'){el.style.setProperty('display','none','important');return}
      if(el.parentNode!==slot)slot.appendChild(el);
      el.style.position='static';el.style.transform='none';
      el.style.removeProperty('display');
    });
  }
  sweep();
  new MutationObserver(()=>sweep()).observe(document.body,{childList:true});
  setInterval(sweep,600);
  window.__cleanScreenPhone={sweep,phone,G};
  return window.__cleanScreenPhone;
}
