// modules/core/systems-phone.js — Live dashboard for foundation ledgers
// Connects headless *-foundation.js modules (turf, market, property, crew,
// rival, alliance, stickup, clock, cover, bark, perception, ammo, wardrobe,
// npc-death-caller) into an interactive Pink Phone app routed through the
// unified wallet (window.__cplWallet).

export function installSystemsPhone() {
  let installed = false;
  function tryInstall() {
    if (installed) return true;
    const phone = document.getElementById('pce-phone');
    const apps = phone && phone.querySelector('#pce-ph-apps');
    const appview = phone && phone.querySelector('#pce-ph-appview');
    if (!phone || !apps || !appview) return false;
    if (phone.querySelector('[data-app="systems"]')) { installed = true; return true; }
    installed = true;

    const btn = document.createElement('button');
    btn.className = 'pce-app';
    btn.dataset.app = 'systems';
    const icon = document.createElement('i');
    icon.style.background = 'linear-gradient(145deg,#00e5ff,#7b2eff)';
    icon.textContent = '🌐';
    btn.appendChild(icon);
    btn.appendChild(document.createTextNode('Systems'));
    apps.insertBefore(btn, apps.firstChild);

    const page = document.createElement('div');
    page.className = 'pce-ph-page';
    page.dataset.page = 'systems';
    appview.appendChild(page);

    function el(tag, css, text) {
      const node = document.createElement(tag);
      if (css) node.style.cssText = css;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function card(title, lines, actions) {
      const box = el('div', 'margin:8px 0;padding:10px 12px;border-radius:12px;border:1px solid rgba(46,230,200,.45);background:rgba(12,18,40,.85);color:#fff;font:700 13px system-ui');
      const hdr = el('div', 'font:900 14px system-ui;color:#2ee6c8;margin-bottom:4px', title);
      box.appendChild(hdr);
      for (const ln of lines) {
        box.appendChild(el('div', 'color:#e8eefc;line-height:1.4', ln));
      }
      if (actions && actions.length) {
        const row = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px');
        for (const a of actions) {
          const b = el('button', 'padding:8px 10px;border-radius:10px;border:1px solid #ff77cc;background:rgba(70,12,52,.92);color:#fff;font:800 12px system-ui;cursor:pointer', a.label);
          b.onclick = () => {
            try { a.fn(); } catch (e) { if (window.__cplLogError) window.__cplLogError('systems:' + a.label, e); }
            render();
          };
          row.appendChild(b);
        }
        box.appendChild(row);
      }
      return box;
    }

    let note = '';
    function render() {
      page.textContent = '';
      page.appendChild(el('div', 'color:#ffd700;font:900 14px system-ui;letter-spacing:.08em;margin-bottom:6px', '🌐 WORLD SYSTEMS (LIVE)'));

      const eng = window.__cplEngine ? window.__cplEngine.health() : null;
      const w = window.__cplWallet;
      page.appendChild(card('Core Engine & Wallet', [
        'Wallet: $' + (w ? w.get() : 0) + ' — ONE money everywhere (start $222): kills, loot, Gun Store, Market, Cars, Bapple',
        eng ? ('Single rAF ticks: ' + eng.tickCount + ' · Colliders: ' + eng.colliders + ' · Logged errors: ' + eng.errorCount) : 'Engine services unavailable',
      ], [
        { label: '↻ Refresh', fn: () => { note = 'Refreshed.'; } },
        { label: '🧹 Clear error log', fn: () => { if (window.__cplErrors) window.__cplErrors.clear(); note = 'Error log cleared.'; } },
      ]));

      if (note) {
        page.appendChild(el('div', 'margin:4px 0 8px;padding:8px 10px;border-radius:10px;background:rgba(46,230,200,.14);border:1px solid #2ee6c8;color:#fff;font:800 12px system-ui', note));
      }

      // Phase 1 Empire & Core Loop card
      const dir = window.__cplDirector;
      if (dir && dir.audit) {
        const da = dir.audit();
        const pg = window.__playable;
        const sup = pg ? (pg.supply || 0) : 0;
        const q = dir.quoteSupply(sup > 0 ? sup : 1);
        const acts = [
          {
            label: sup > 0 ? ('💵 Sell ' + sup + ' (+$' + q.total + ')') : '💵 Sell Supply (0)',
            fn: () => {
              const r = dir.sellSupply();
              note = r.ok ? ('Sold ' + r.units + ' plushies for $' + r.total + (r.atMarket ? ' (Market +50%!)' : '') + '!') : 'No plushies to sell — defeat enemies & pick up drops!';
            },
          },
          {
            label: '🪖 Hire Crew ($100)',
            fn: () => {
              const r = dir.hireCrew();
              note = r.ok ? ('Crew Ally #' + r.crewHired + ' spawned beside you!') : 'Need $100 to hire crew.';
            },
          },
          {
            label: '♻ Reset Objectives',
            fn: () => { dir.reset(); note = 'Empire objectives reset.'; },
          },
        ];
        page.appendChild(card('Empire Objectives (' + da.step + ')', [
          'Goal: ' + da.objective,
          'Blocks captured: ' + da.captured.length + '/' + dir.blocks.length + ' · Kills: ' + da.kills + ' · Crew allies: ' + da.crewHired,
          'Plushie supply: ' + sup + ' · Live price: $' + q.perUnit + '/ea (demand ' + Math.round(da.demand * 100) + '%' + (da.inMarketRow ? ', Market +50%!' : '') + ')',
        ], acts));
      }

      // Turf ledger
      const turf = window.__turfApp || window.__turf;
      if (turf && turf.audit) {
        const a = turf.audit();
        const zones = Array.isArray(a.zones) ? a.zones : [];
        const neutral = zones.find(z => !z.owner);
        const pinkZones = zones.filter(z => z.owner === 'pink').length;
        const lines = [
          'Zones: ' + zones.length + ' total · Pink owns: ' + pinkZones,
          'Pink hourly net: $' + ((a.income && a.income.pink) || 0),
          neutral ? ('Open neutral zone: ' + neutral.name) : 'No open neutral zones',
        ];
        const acts = [];
        if (neutral && turf.claim) {
          acts.push({
            label: '🏴 Claim ' + neutral.id,
            fn: () => {
              const r = turf.claim(neutral.id, 'pink');
              note = r && r.ok ? ('Claimed ' + neutral.id + '!') : ('Claim blocked: ' + ((r && r.reasons) ? r.reasons.join(', ') : 'unknown'));
            },
          });
        }
        page.appendChild(card('Turf Ledger', lines, acts));
      }

      // Market ledger
      const market = window.__marketApp || window.__market;
      if (market && (market.audit || market.deposit)) {
        const ma = market.audit ? market.audit() : {};
        const banked = typeof ma.banked === 'number' ? ma.banked : 0;
        const acts = [];
        if (market.deposit) {
          acts.push({
            label: '🏦 Deposit $100',
            fn: () => {
              const r = market.deposit(100);
              note = r && r.ok ? 'Deposited $100 from wallet into safe bank.' : ('Deposit failed: ' + (r && r.why || 'need cash'));
            },
          });
        }
        if (market.withdraw) {
          acts.push({
            label: '💵 Withdraw $100',
            fn: () => {
              const r = market.withdraw(100);
              note = r && r.ok ? 'Withdrew $100 from bank to wallet.' : ('Withdraw failed: ' + (r && r.why || 'empty'));
            },
          });
        }
        page.appendChild(card('Market & Bank', [
          'Banked (robbery-safe): $' + banked,
          'Headlines/events logged: ' + (Array.isArray(ma.feed) ? ma.feed.length : 0),
        ], acts));
      }

      // Summary of remaining connected foundation modules
      const probes = [
        ['Clock', window.__clockApp || window.__clock],
        ['Property', window.__propertyApp || window.__property],
        ['Crew', window.__crewApp || window.__crew],
        ['Alliance', window.__allianceApp || window.__alliance],
        ['Rival', window.__rivalApp || window.__rival],
        ['Stickup', window.__stickupApp || window.__stickup],
        ['Cover Brain', window.__coverApp || window.__cover],
        ['Perception', window.__perceptionApp || window.__perception],
        ['Bark Director', window.__barkApp || window.__bark],
        ['Ammo Gate', window.__ammoApp || window.__ammo],
        ['Wardrobe', window.__wardrobeApp || window.__wardrobe],
        ['Responders', window.__respondersApp || window.__responders],
        ['Plushie Drops', window.__plushieDropApp || window.__plushieDrop],
        ['Death Caller', window.__npcDeathCallerApp || window.__npcDeathCaller],
      ];
      const online = probes.filter(([, v]) => !!v).map(([k]) => k);
      const offline = probes.filter(([, v]) => !v).map(([k]) => k);
      page.appendChild(card('Foundation Modules (' + online.length + '/' + probes.length + ' wired)', [
        'Online: ' + (online.join(', ') || 'none'),
        offline.length ? ('Offline: ' + offline.join(', ')) : 'All modules loaded.',
      ]));
    }

    btn.addEventListener('click', () => {
      phone.querySelector('#pce-ph-home').style.display = 'none';
      appview.style.display = 'block';
      phone.querySelectorAll('.pce-ph-page').forEach(pg => pg.classList.toggle('pce-on', pg.dataset.page === 'systems'));
      const title = phone.querySelector('#pce-ph-pagetitle');
      if (title) title.textContent = '🌐 World Systems';
      render();
    });
    return true;
  }

  if (!tryInstall()) {
    const poll = setInterval(() => { if (tryInstall()) clearInterval(poll); }, 600);
  }
}
