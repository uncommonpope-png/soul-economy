// modules/core/engine-services.js — Shared foundation core services
// Provides:
//   1. Unified persistent wallet (window.__cplWallet)
//   2. Unified requestAnimationFrame tick registry (window.__cplRegisterTick)
//   3. Rate-limited structured error log (window.__cplLogError / window.__cplErrors)
//   4. Small XSS-safe DOM/HTML escape helpers (escapeHtml)

const WALLET_KEY = 'cpl-wallet-v1';
// Pope's game money starts at $222 (playable state.money). Helium Round 2
// shipped a $2,000 wallet default that no store/kill/loot pool agreed with;
// Dec 31 fix: ONE wallet, default $222, every cash pool bindProperty'd to it.
const DEFAULT_BALANCE = 222;
const LEGACY_DEFAULT_BALANCE = 2000; // Helium default, migrated below
const MAX_ERRORS = 60;

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createErrorLogger() {
  const entries = [];
  const counts = new Map();
  function log(scope, err, extra) {
    const msg = err && err.message ? String(err.message) : String(err);
    const key = scope + '::' + msg;
    const c = (counts.get(key) || 0) + 1;
    counts.set(key, c);
    if (c <= 3) {
      console.warn('[CPL:' + scope + ']', msg, extra || '');
    }
    const existing = entries.find(e => e.key === key);
    if (existing) {
      existing.count = c;
      existing.lastAt = Date.now();
    } else {
      if (entries.length >= MAX_ERRORS) entries.shift();
      entries.push({ key, scope, message: msg, count: c, lastAt: Date.now() });
    }
  }
  return {
    log,
    list: () => entries.slice().sort((a, b) => b.lastAt - a.lastAt),
    count: () => entries.reduce((sum, e) => sum + e.count, 0),
    clear: () => { entries.length = 0; counts.clear(); },
  };
}

function createWallet(logger) {
  let balance = DEFAULT_BALANCE;
  let touched = false; // any real earn/spend ever recorded in storage
  let migratedFromLegacyDefault = false;
  const listeners = new Set();
  const history = [];
  try {
    const saved = JSON.parse(localStorage.getItem(WALLET_KEY) || 'null');
    if (saved && typeof saved.balance === 'number' && Number.isFinite(saved.balance)) {
      balance = Math.max(0, Math.round(saved.balance));
      touched = !!saved.touched;
      // Migration: a saved balance of EXACTLY the old $2,000 default with no
      // earn/spend history is the untouched Helium default, not Pope's money
      // -> reset to the $222 game start. Any other balance (or a touched
      // $2,000) is real progress and is kept untouched.
      if (balance === LEGACY_DEFAULT_BALANCE && !touched && saved.v !== 2) {
        balance = DEFAULT_BALANCE;
        migratedFromLegacyDefault = true;
      }
    }
  } catch (e) {
    logger.log('wallet.load', e);
  }
  function persist() {
    try {
      localStorage.setItem(WALLET_KEY, JSON.stringify(
        { balance, touched, v: 2, updatedAt: Date.now() }));
    } catch (e) {
      logger.log('wallet.save', e);
    }
  }
  if (migratedFromLegacyDefault) persist();
  function notify(delta, reason) {
    if (delta !== 0) {
      history.unshift({ delta, balance, reason: reason || 'update', at: Date.now() });
      if (history.length > 40) history.pop();
    }
    for (const fn of listeners) {
      try { fn(balance, delta, reason); } catch (e) { logger.log('wallet.listener', e); }
    }
  }
  function set(next, reason) {
    const clean = Math.max(0, Math.round(Number(next) || 0));
    const delta = clean - balance;
    balance = clean;
    if (delta !== 0) touched = true;
    persist();
    notify(delta, reason);
    return balance;
  }
  function add(delta, reason) {
    const n = Number(delta);
    if (!Number.isFinite(n)) return balance;
    return set(balance + n, reason);
  }
  function spend(amount, reason) {
    const n = Math.round(Number(amount) || 0);
    if (n <= 0) return true;
    if (balance < n) return false;
    set(balance - n, reason);
    return true;
  }
  function reset() {
    return set(DEFAULT_BALANCE, 'reset');
  }
  return {
    get: () => balance,
    defaultBalance: DEFAULT_BALANCE,
    migratedFromLegacyDefault,
    set,
    add,
    spend,
    canAfford: amount => balance >= Math.round(Number(amount) || 0),
    reset,
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    history: () => history.slice(),
    // Bind a legacy object's numeric property (e.g. G.state.cash) to this single wallet
    bindProperty(obj, prop, reasonPrefix = 'legacy') {
      if (!obj || typeof obj !== 'object') return;
      try {
        Object.defineProperty(obj, prop, {
          configurable: true,
          enumerable: true,
          get: () => balance,
          set: v => set(v, reasonPrefix + '.set'),
        });
      } catch (e) {
        logger.log('wallet.bind', e, prop);
      }
    },
  };
}

function createLoopScheduler(logger) {
  const ticks = new Map();
  let paused = false;
  function register(name, fn) {
    if (typeof fn !== 'function') return () => {};
    ticks.set(name, fn);
    return () => ticks.delete(name);
  }
  function step(dt, time, now) {
    if (paused) return;
    for (const [name, fn] of ticks) {
      try {
        fn(dt, time, now);
      } catch (e) {
        logger.log('tick:' + name, e);
      }
    }
  }
  return {
    register,
    step,
    unregister: name => ticks.delete(name),
    list: () => Array.from(ticks.keys()),
    count: () => ticks.size,
    setPaused: v => { paused = !!v; },
  };
}

export function initEngineServices() {
  if (window.__cplEngine) return window.__cplEngine;
  const errors = createErrorLogger();
  const wallet = createWallet(errors);
  const loop = createLoopScheduler(errors);
  const engine = {
    version: '1.0.0',
    errors,
    wallet,
    loop,
    escapeHtml,
    health: () => ({
      wallet: wallet.get(),
      tickCount: loop.count(),
      ticks: loop.list(),
      errorCount: errors.count(),
      errors: errors.list().slice(0, 12),
      colliders: Array.isArray(window.__colliders) ? window.__colliders.length : 0,
    }),
  };
  window.__cplEngine = engine;
  window.__cplWallet = wallet;
  window.__cplErrors = errors;
  window.__cplLogError = (scope, err, extra) => errors.log(scope, err, extra);
  window.__cplRegisterTick = (name, fn) => loop.register(name, fn);
  window.__cplEscapeHtml = escapeHtml;
  return engine;
}
