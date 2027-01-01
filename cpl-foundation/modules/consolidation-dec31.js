// consolidation-dec31.js — Pope go Dec 31: sky dispatcher + global owners.
// SKY STAYS: every sky layer/position/enhance untouched. Only the clock
// changes: 37 sky wrappers each registered their own tick callback; now
// their step functions are collected and ONE dispatcher tick runs them in
// registration order with the same (dt, t) arguments. Same sky, one clock.
export function installConsolidation() {
  if (typeof window === 'undefined') return null;
  if (window.__consolidation) return window.__consolidation;
  const skySteps = []; // [{name, step}] in registration order
  const origRegister = window.__cplRegisterTick;
  let dispatcherRegistered = false;
  function dispatchSky(dt, t) {
    for (let i = 0; i < skySteps.length; i++) {
      try { skySteps[i].step(dt, t); }
      catch (e) { if (window.__cplLogError) window.__cplLogError('sky-dispatcher:' + skySteps[i].name, e); }
    }
  }
  if (typeof origRegister === 'function') {
    window.__cplRegisterTick = function (name, fn) {
      if (typeof name === 'string' && name.indexOf('sky-') === 0 && typeof fn === 'function') {
        if (!skySteps.some(s => s.name === name)) skySteps.push({ name, step: fn });
        if (!dispatcherRegistered) { dispatcherRegistered = true; origRegister('sky-dispatcher', dispatchSky); }
        return;
      }
      return origRegister(name, fn);
    };
  }
  // Global owners — one writer each (duplicates lane B collisions):
  //  __popeSpeed  : movement-god/index hook (playable only seeds if unset)
  //  __safeZone   : index.html pinkHud interval (playable/world-life use
  //                 __safeZonePlayable / __safeZoneWorldLife for their own)
  //  __shoulder   : playable-game (shooting-feel + index camera read only)
  //  __wardrobe   : wardrobe-foundation (clothes phone = __wardrobePhone)
  window.__globalOwners = {
    __popeSpeed: 'movement-god-dec31/index',
    __safeZone: 'index.html',
    __shoulder: 'playable-game',
    __wardrobe: 'wardrobe-foundation',
    __pinkNotify: 'phone-shell-dec31 (one toast truth)',
  };
  const api = {
    skyCount: () => skySteps.length,
    skyNames: () => skySteps.map(s => s.name),
    dispatchSky,
    owners: window.__globalOwners,
  };
  window.__consolidation = api;
  return api;
}
