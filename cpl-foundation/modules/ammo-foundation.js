// modules/ammo-foundation.js — Surgeon tick 2026-12-30 11:48 CST
// (foundation only, CPL untouched): Eye ammo-supply into CPL foundation.
// Exact module byte-copied modules/eye/ammo-supply.js (cmp-verified,
// own suite 15/15 PASS). Pope law: bullets must be BOUGHT, carrying
// supplies risks robbery, make money first — firing was free/infinite
// (shoot() auto-refilled 30 at 0). Now: rifle loadout (mag 30 matches
// foundation gun) gates every FIRE pull via window.__ammoGate; empty
// mag + reserve = that pull reloads (tactical chamber round kept);
// dry = no shot, FIRE label says buy ammo in phone, bark 'dry'.
// R key reloads anytime. Phone gun-store Buy Ammo feeds reserve:
// adapter polls __gunStore.G.state.reserve and folds increases in as
// matching-caliber loot. buyBoxes() charges gun-store cash at rifle
// box price/tier. carryRisk/sustain exposed for robbery/economy seams.
// Gangs/void cities/colors/outfits untouched. Pope grade owed.
import { CALIBERS, makeLoadout, fire, reload, stateOf, buyAmmo,
         lootAmmo, carryRisk, sustain, barkFor, quoteAmmo }
  from './eye/ammo-supply.js';

export function installAmmoFoundation(opts = {}) {
  const loadout = makeLoadout('rifle');      // mag 30, reserveCap 300
  loadout.reserve = 60;                      // two bought boxes to start
  const feed = [];
  const label = () => {
    const s = stateOf(loadout);
    if (s === 'dry') return '🔥 DRY — buy ammo 📱';
    if (s === 'empty-reload-now') return '🔥 RELOAD (tap FIRE)';
    return '🔥 FIRE ' + loadout.mag + '/' + loadout.reserve;
  };
  const setBtn = () => { const b = document.getElementById('fireBtn');
    if (b) b.textContent = label(); };

  // Gate called by index shoot() before any tracer/muzzle/hit work.
  window.__ammoGate = () => {
    if (window.__bp && window.__bp.active)
      return { ok: true, mag: loadout.mag, label: label(), bypass: 'blueprint' };
    if (loadout.mag === 0 && loadout.reserve > 0) {
      const r = reload(loadout);
      feed.push({ t: 'reload-on-empty', taken: r.taken, mag: loadout.mag });
      setBtn();
      return { ok: false, mag: loadout.mag, label: label(), reloaded: true };
    }
    const f = fire(loadout, 1);
    if (f.fired === 0) {
      feed.push({ t: 'dry-click', bark: barkFor(loadout) });
      setBtn();
      return { ok: false, mag: 0, label: label(), dry: true, bark: 'dry' };
    }
    if (stateOf(loadout) === 'low-mag' || stateOf(loadout) === 'last-mag')
      feed.push({ t: 'warn', state: stateOf(loadout), bark: barkFor(loadout) });
    return { ok: true, mag: loadout.mag, label: label(), state: stateOf(loadout) };
  };

  addEventListener('keydown', e => {
    if (e.code !== 'KeyR') return;
    const r = reload(loadout);
    feed.push({ t: 'reload-key', ok: r.ok, reason: r.reason || null,
                taken: r.taken || 0, mag: loadout.mag, reserve: loadout.reserve });
    setBtn();
  });

  // Phone gun-store purchases feed the foundation reserve.
  let lastStoreReserve = null;
  const poll = setInterval(() => {
    try {
      const G = window.__gunStore && window.__gunStore.G;
      if (!G || typeof G.state.reserve !== 'number') return;
      if (lastStoreReserve === null) { lastStoreReserve = G.state.reserve; return; }
      const delta = G.state.reserve - lastStoreReserve;
      lastStoreReserve = G.state.reserve;
      if (delta > 0) {
        const got = lootAmmo(loadout, { caliber: 'rifle', rounds: delta });
        feed.push({ t: 'gun-store-feed', bought: delta, taken: got.taken,
                    reserve: loadout.reserve });
        setBtn();
      }
    } catch (e) { /* store not up yet */ }
  }, 500);

  const api = {
    loadout, feed, label,
    state: () => stateOf(loadout),
    bark: () => barkFor(loadout),
    quote: () => quoteAmmo('rifle', loadout.reserve, 2),
    buyBoxes: (n = 1) => {
      const G = window.__gunStore && window.__gunStore.G;
      const q = quoteAmmo('rifle', loadout.reserve, 2);
      const unit = CALIBERS.rifle.price;
      if (G && G.state.cash < unit * n)
        return { ok: false, reason: 'cash', cash: G.state.cash, need: unit * n };
      const r = buyAmmo(loadout, n, 2);
      if (r.ok && G) G.addCash(-r.total);
      feed.push({ t: 'buy-boxes', boxes: r.boxes, rounds: r.rounds,
                  total: r.total, reserve: loadout.reserve });
      setBtn();
      return r;
    },
    loot: rounds => lootAmmo(loadout, { caliber: 'rifle', rounds }),
    risk: (carriedValue = 0, turfHeat = 0) =>
      carryRisk(loadout, carriedValue, turfHeat),
    sustain: (roundsPerFight = 30) => sustain(loadout, roundsPerFight),
    stop: () => clearInterval(poll),
  };
  window.__ammo = api;
  setBtn();
  return api;
}
