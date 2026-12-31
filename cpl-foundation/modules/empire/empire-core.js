// modules/empire/empire-core.js — Empire layer, build-order steps 1–4.
// Pure logic (no THREE / DOM) so it can be unit-tested headless.
// Mechanics: businesses as objects (owner, staff, stock, till, 4 upgrade tracks),
// plushie supply chain with quality tiers + district taste, district prosperity,
// building ownership states + capture verbs. Original names only.
//
// Loop: produce -> supply -> sell -> earn -> upgrade/recruit -> take turf -> repeat.
// One game-day = DAY_SECONDS real seconds, driven from the single engine tick.

export const TIERS = ['entry', 'flagship', 'crown'];
export const TIER_PRICE = { entry: 10, flagship: 26, crown: 70 };
export const TIER_LABEL = { entry: 'Entry', flagship: 'Flagship', crown: 'God Crown' };
export const SIZES = ['Small-time', 'Medium', 'High-Roller'];
export const SIZE_MULT = [1, 2.2, 4.5];
export const TRACKS = ['guards', 'cover', 'shine', 'buzz'];
export const TRACK_LABEL = { guards: 'Guards', cover: 'Cover', shine: 'Shine', buzz: 'Buzz' };
export const DAY_SECONDS = 12;
export const TYPES = {
  factory: { label: 'Plushie Factory', icon: '🏭', base: 400, wage: 8 },
  shop:    { label: 'Market Stall',    icon: '🧸', base: 200, wage: 6 },
  casino:  { label: 'Soul Casino',     icon: '🎰', base: 800, wage: 10 },
  theater: { label: 'Theater / VIP',   icon: '🎭', base: 600, wage: 9 },
  houses:  { label: 'Soul Houses',     icon: '🏠', base: 300, wage: 4 },
  hq:      { label: 'Safehouse HQ',    icon: '🏛', base: 0,   wage: 0 },
};
export const BUILDABLE = ['shop', 'factory', 'casino', 'theater', 'houses'];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function fallbackWallet() {
  let bal = 2000;
  return {
    get: () => bal,
    add: n => { bal = Math.max(0, bal + n); return bal; },
    spend: n => { if (bal < n) return false; bal -= n; return true; },
    canAfford: n => bal >= n,
  };
}

export function newBiz(type, size = 0) {
  return { type, size, level: { guards: 1, cover: 1, shine: 1, buzz: 1 }, staff: 0, till: 0, unpaid: 0 };
}
export const staffSlots = biz => (biz ? biz.size + 1 : 0);
export const tillCap = biz => 400 * SIZE_MULT[biz.size];

export function createEmpire(opts = {}) {
  const wallet = opts.wallet || fallbackWallet();
  const crewTotal = opts.crewTotal || (() => 0);
  const rng = opts.rng || mulberry32(opts.seed || 222);
  const districts = new Map();
  const sites = new Map();
  const st = { day: 0, stock: { entry: 0, flagship: 0, crown: 0 }, fame: 0, heat: 0, chronicle: [] };
  const listeners = new Set();
  let acc = 0;

  const emit = ev => { for (const fn of listeners) { try { fn(ev); } catch (e) { if (opts.onError) opts.onError(e); } } };
  function log(type, text, data = {}) {
    st.chronicle.unshift({ day: st.day, type, text, ...data });
    if (st.chronicle.length > 80) st.chronicle.pop();
    emit({ type, text, ...data });
  }

  // ---------- world construction ----------
  function addDistrict(spec) {
    const d = {
      id: spec.id, name: spec.name, center: spec.center, basePop: spec.pop || 80,
      taste: spec.taste || 'entry', faction: spec.faction || null,
      prosperity: spec.prosperity ?? 55, violence: 0, danger: spec.danger ?? 1,
      void: !!spec.void, siteIds: [],
    };
    districts.set(d.id, d);
    (spec.sites || []).forEach((s, i) => {
      const id = d.id + ':' + i;
      const site = {
        id, district: d.id, name: s.name || (TYPES[s.type] ? TYPES[s.type].label : 'Site ' + (i + 1)),
        state: s.state || 'vacant', owner: s.owner || null, defenders: s.defenders || 0,
        ruined: false, smashedDays: 0, pos: s.pos || null,
        biz: s.type ? newBiz(s.type, s.size || 0) : null,
      };
      sites.set(id, site);
      d.siteIds.push(id);
    });
    return d;
  }

  const siteList = d => d.siteIds.map(id => sites.get(id));
  const isOpenYours = s => s.state === 'yours' && s.biz && s.smashedDays === 0;

  // ---------- derived stats ----------
  function districtPop(d) {
    let pop = d.basePop;
    for (const s of siteList(d)) {
      if (isOpenYours(s) && s.biz.type === 'houses') pop += 14 * SIZE_MULT[s.biz.size];
    }
    return Math.round(pop);
  }
  function synergy(d, site) {
    const mine = siteList(d).filter(isOpenYours);
    const types = new Set(mine.map(s => s.biz.type));
    let bonus = 0;
    if (types.size >= 3) bonus += 0.15;                                     // variety
    if (mine.filter(s => s.biz.type === site.biz.type).length >= 3) bonus += 0.10; // cluster
    if (types.has('factory') && types.has('shop') && types.has('houses')) bonus += 0.15; // wholesale district
    return bonus;
  }
  const isWholesale = d => {
    const t = new Set(siteList(d).filter(isOpenYours).map(s => s.biz.type));
    return t.has('factory') && t.has('shop') && t.has('houses');
  };

  // ---------- quotes ----------
  function buyCost(type, size, site) {
    const base = TYPES[type] ? TYPES[type].base : 0;
    return Math.round(base * SIZE_MULT[size] * (site && site.ruined ? 1.25 : 1));
  }
  function upgradeCost(site, track) {
    const lvl = site.biz.level[track];
    return Math.round(50 * lvl * (1 + site.biz.size * 0.6));
  }

  // ---------- verbs ----------
  const fail = (why, extra = {}) => ({ ok: false, why, ...extra });

  function buy(siteId, type, size = 0) {
    const s = sites.get(siteId);
    if (!s) return fail('no-site');
    if (s.state !== 'vacant') return fail('not-vacant', { state: s.state });
    if (!BUILDABLE.includes(type)) return fail('bad-type');
    if (!(size >= 0 && size <= 2)) return fail('bad-size');
    const cost = buyCost(type, size, s);
    if (!wallet.spend(cost, 'empire-buy:' + type)) return fail('cannot-afford', { cost, cash: wallet.get() });
    s.state = 'yours'; s.owner = 'pink'; s.biz = newBiz(type, size); s.ruined = false; s.smashedDays = 0;
    s.name = TYPES[type].label;
    log('buy', 'Bought a ' + SIZES[size] + ' ' + TYPES[type].label + ' in ' + districts.get(s.district).name, { siteId });
    return { ok: true, cost, site: s };
  }

  function upgrade(siteId, track) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'yours' || !s.biz) return fail('not-yours');
    if (!TRACKS.includes(track)) return fail('bad-track');
    if (s.biz.level[track] >= 5) return fail('max-level');
    const cost = upgradeCost(s, track);
    if (!wallet.spend(cost, 'empire-upgrade:' + track)) return fail('cannot-afford', { cost, cash: wallet.get() });
    s.biz.level[track]++;
    emit({ type: 'upgrade', siteId, track });
    return { ok: true, cost, level: s.biz.level[track] };
  }

  const assignedCrew = () => { let n = 0; for (const s of sites.values()) if (s.state === 'yours' && s.biz) n += s.biz.staff; return n; };
  const freeCrew = () => Math.max(0, crewTotal() - assignedCrew());

  function staff(siteId, delta) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'yours' || !s.biz || s.biz.type === 'hq') return fail('not-staffable');
    if (delta > 0) {
      if (s.biz.staff >= staffSlots(s.biz)) return fail('no-slots');
      if (freeCrew() <= 0) return fail('no-free-crew');
      s.biz.staff++;
    } else {
      if (s.biz.staff <= 0) return fail('nobody-staffed');
      s.biz.staff--;
    }
    emit({ type: 'staff', siteId });
    return { ok: true, staff: s.biz.staff, freeCrew: freeCrew() };
  }

  function collect(siteId) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'yours' || !s.biz) return fail('not-yours');
    const amt = Math.floor(s.biz.till);
    if (amt <= 0) return fail('till-empty');
    s.biz.till -= amt;
    wallet.add(amt, 'till:' + siteId);
    emit({ type: 'collect', siteId, amount: amt });
    return { ok: true, amount: amt };
  }
  function collectAll() {
    let total = 0, n = 0;
    for (const s of sites.values()) {
      if (s.state === 'yours' && s.biz) { const r = collect(s.id); if (r.ok) { total += r.amount; n++; } }
    }
    return { ok: total > 0, amount: total, sites: n };
  }

  function clearCamp(siteId) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'neutral') return fail('not-neutral');
    if (s.defenders > 0) return fail('defended', { defenders: s.defenders });
    s.state = 'vacant'; s.owner = null; s.biz = null;
    log('clear', 'Camp cleared in ' + districts.get(s.district).name, { siteId });
    return { ok: true };
  }

  function capture(siteId) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'rival') return fail('not-rival');
    if (s.defenders > 0) return fail('defended', { defenders: s.defenders });
    const d = districts.get(s.district);
    const from = s.owner;
    s.state = 'yours'; s.owner = 'pink';
    if (s.biz) { s.biz.staff = 0; s.biz.till = 0; s.biz.unpaid = 0; }
    d.violence += 2;
    st.fame += 1;
    let flipped = 1;
    if (s.biz && s.biz.type === 'hq') {
      // taking a rival HQ takes their whole operation in this district
      for (const o of siteList(d)) {
        if (o !== s && o.state === 'rival' && o.owner === from) {
          o.state = 'yours'; o.owner = 'pink'; flipped++;
          if (o.biz) { o.biz.staff = 0; o.biz.till = 0; }
        }
      }
      d.faction = { id: 'pink', name: 'Pink Cloud', color: 0xff2e88 };
      st.fame += 5;
      log('hq-captured', 'HQ taken in ' + d.name + ' — the whole operation (' + flipped + ' sites) is yours!', { siteId, districtId: d.id });
    } else {
      log('capture', 'Captured ' + s.name + ' in ' + d.name, { siteId });
    }
    return { ok: true, flipped };
  }

  function smash(siteId) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'rival') return fail('not-rival');
    s.state = 'smashed'; s.smashedDays = 4;
    districts.get(s.district).violence += 3;
    log('smash', 'Smashed ' + s.name + ' in ' + districts.get(s.district).name, { siteId });
    return { ok: true };
  }
  function raze(siteId) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'smashed') return fail('not-smashed');
    s.state = 'vacant'; s.owner = null; s.biz = null; s.ruined = true; s.smashedDays = 0;
    log('raze', 'Razed a building in ' + districts.get(s.district).name + ' — the lot is yours to rebuild', { siteId });
    return { ok: true };
  }
  function repair(siteId) {
    const s = sites.get(siteId);
    if (!s || s.state !== 'yours' || !s.biz || s.smashedDays <= 0) return fail('not-damaged');
    const cost = Math.round(40 * SIZE_MULT[s.biz.size]);
    if (!wallet.spend(cost, 'empire-repair')) return fail('cannot-afford', { cost });
    s.smashedDays = 0;
    return { ok: true, cost };
  }

  // ---------- events from the world ----------
  function resolveDistrict(ref, pos) {
    if (ref && districts.has(ref)) return districts.get(ref);
    if (ref) { for (const d of districts.values()) if (d.name === ref) return d; }
    if (pos) return nearestDistrict(pos.x, pos.z, 70);
    return null;
  }
  function nearestDistrict(x, z, maxDist = Infinity) {
    let best = null, bd = maxDist;
    for (const d of districts.values()) {
      const dist = Math.hypot(d.center.x - x, d.center.z - z);
      if (dist < bd) { bd = dist; best = d; }
    }
    return best;
  }
  function onKill(ref, pos) {
    const d = resolveDistrict(ref, pos);
    if (!d) return null;
    d.violence += 3;
    st.heat = Math.min(100, st.heat + 1);
    const target = siteList(d).find(s => (s.state === 'neutral' || s.state === 'rival') && s.defenders > 0);
    if (target) {
      target.defenders--;
      if (target.defenders === 0) {
        if (target.state === 'neutral') clearCamp(target.id);
        else log('guards-down', 'Guards down at ' + target.name + ' in ' + d.name + ' — it can be captured or smashed', { siteId: target.id });
      }
    }
    return { district: d.id, target: target ? target.id : null };
  }

  // ---------- economy: one game-day ----------
  function sellStock(site, d, want) {
    const order = [d.taste, ...TIERS.filter(t => t !== d.taste)];
    let revenue = 0, sold = 0;
    for (const t of order) {
      if (want <= 0) break;
      const take = Math.min(want, st.stock[t]);
      if (take <= 0) continue;
      st.stock[t] -= take; want -= take; sold += take;
      const mult = t === d.taste ? 1.25 : 0.72;
      revenue += take * TIER_PRICE[t] * mult * (1 + 0.06 * (site.biz.level.shine - 1));
    }
    return { sold, revenue };
  }
  const addTill = (biz, amt) => { biz.till = clamp(biz.till + amt, 0, tillCap(biz)); };

  function dayTick() {
    st.day++;
    const report = { produced: 0, sold: 0, revenue: 0, starved: 0 };
    // 1. factories produce
    for (const d of districts.values()) {
      for (const s of siteList(d)) {
        if (!isOpenYours(s) || s.biz.type !== 'factory' || s.biz.staff <= 0) continue;
        const sh = s.biz.level.shine;
        let units = Math.round(s.biz.staff * (3 + 2 * s.biz.size) * (0.8 + 0.05 * sh));
        const tier = (sh >= 5 && s.biz.size >= 2) ? 'crown' : (sh >= 3 ? 'flagship' : 'entry');
        const matCost = units * 3;
        if (!wallet.spend(matCost, 'cloth-stuffing')) {
          emit({ type: 'factory-stalled', siteId: s.id, need: matCost });
          continue;
        }
        st.stock[tier] += units; report.produced += units;
      }
    }
    // 2. shops sell to foot traffic; other businesses earn
    for (const d of districts.values()) {
      const pop = districtPop(d);
      for (const s of siteList(d)) {
        if (!isOpenYours(s)) continue;
        const b = s.biz;
        if (b.type === 'shop') {
          const staffed = b.staff > 0 ? 1 : 0.35;
          const traffic = pop * (d.prosperity / 100) * 0.045 * (1 + 0.2 * (b.level.buzz - 1)) *
            Math.sqrt(SIZE_MULT[b.size]) * staffed * (1 + synergy(d, s));
          const want = Math.floor(traffic + rng());
          const r = sellStock(s, d, want);
          if (r.sold === 0 && want > 0) report.starved++;
          addTill(b, r.revenue); report.sold += r.sold; report.revenue += r.revenue;
        } else if (b.type === 'casino') {
          const base = 60 * SIZE_MULT[b.size] * (1 + 0.15 * b.level.shine) * (0.5 + 0.1 * b.level.buzz);
          const roll = rng();
          if (roll < 0.18) {
            addTill(b, -base * 1.5);
            emit({ type: 'casino-payout', siteId: s.id });
          } else {
            addTill(b, base * (0.6 + roll * 1.4));
          }
          st.heat = Math.min(100, st.heat + 0.5);
        } else if (b.type === 'theater') {
          addTill(b, 40 * SIZE_MULT[b.size] * (1 + 0.18 * (b.level.buzz - 1)) * (d.prosperity / 100) * 1.2);
          st.fame += 0.3 * SIZE_MULT[b.size] * 0.2;
        } else if (b.type === 'houses') {
          addTill(b, 10 * SIZE_MULT[b.size] * (d.prosperity / 100));
        }
        // wages come out of the till; a dry till means unpaid days
        const wage = b.staff * TYPES[b.type].wage;
        if (wage > 0) {
          if (b.till >= wage) { b.till -= wage; b.unpaid = 0; } else { b.till = 0; b.unpaid++; }
        }
      }
    }
    // 3. smashed countdown, prosperity, decay
    for (const d of districts.values()) {
      for (const s of siteList(d)) {
        if (s.smashedDays > 0) s.smashedDays--;
      }
      const open = siteList(d).filter(s => isOpenYours(s) && s.biz.type !== 'hq').length;
      const target = clamp(35 + 7 * open - d.violence * 1.5, 10, 100);
      d.prosperity += clamp(target - d.prosperity, -2, 1.5);
      d.violence = Math.max(0, d.violence - 2.5); // peace heals ~1 kill per day
    }
    st.heat = Math.max(0, st.heat - 0.8);
    emit({ type: 'day', day: st.day, report });
    return report;
  }

  function tick(dt) {
    acc += dt;
    let days = 0;
    while (acc >= DAY_SECONDS && days < 5) { acc -= DAY_SECONDS; dayTick(); days++; }
    if (acc > DAY_SECONDS * 5) acc = 0;
  }

  // ---------- persistence ----------
  function serialize() {
    return {
      v: 1, day: st.day, stock: { ...st.stock }, fame: st.fame, heat: st.heat,
      districts: [...districts.values()].map(d => ({ id: d.id, prosperity: d.prosperity, violence: d.violence, faction: d.faction })),
      sites: [...sites.values()].map(s => ({ id: s.id, state: s.state, owner: s.owner, defenders: s.defenders, ruined: s.ruined, smashedDays: s.smashedDays, biz: s.biz, name: s.name })),
      chronicle: st.chronicle.slice(0, 40),
    };
  }
  function load(data) {
    if (!data || data.v !== 1) return false;
    st.day = data.day || 0; st.fame = data.fame || 0; st.heat = data.heat || 0;
    st.stock = { entry: 0, flagship: 0, crown: 0, ...(data.stock || {}) };
    for (const dd of data.districts || []) {
      const d = districts.get(dd.id); if (!d) continue;
      d.prosperity = dd.prosperity; d.violence = dd.violence; if (dd.faction !== undefined) d.faction = dd.faction;
    }
    for (const ss of data.sites || []) {
      const s = sites.get(ss.id); if (!s) continue;
      Object.assign(s, { state: ss.state, owner: ss.owner, defenders: ss.defenders, ruined: ss.ruined, smashedDays: ss.smashedDays, biz: ss.biz, name: ss.name || s.name });
    }
    st.chronicle = data.chronicle || [];
    return true;
  }

  function audit() {
    const mine = [...sites.values()].filter(s => s.state === 'yours');
    const owned = [...districts.values()].filter(d => siteList(d).some(s => s.state === 'yours' && s.biz && s.biz.type === 'hq'));
    return {
      day: st.day, stock: { ...st.stock }, fame: Math.round(st.fame * 10) / 10, heat: Math.round(st.heat),
      sitesOwned: mine.length, businesses: mine.filter(s => s.biz && s.biz.type !== 'hq').length,
      hqs: owned.map(d => d.id), districts: districts.size, sites: sites.size,
      till: Math.floor(mine.reduce((a, s) => a + (s.biz ? s.biz.till : 0), 0)),
      crew: { total: crewTotal(), assigned: assignedCrew(), free: freeCrew() },
      wholesale: [...districts.values()].filter(isWholesale).map(d => d.id),
    };
  }

  return {
    state: st, districts, sites, wallet,
    addDistrict, buy, upgrade, staff, collect, collectAll, clearCamp, capture, smash, raze, repair,
    onKill, tick, dayTick, serialize, load, audit,
    buyCost, upgradeCost, districtPop, isWholesale, synergy, freeCrew, assignedCrew,
    siteList, nearestDistrict, resolveDistrict,
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

// ---------- default world: Pink, Market Row, War Row, district crews, Library, void cities ----------
export function buildWorld(empire, { voidCities = [], factionOf = () => null } = {}) {
  const R = { id: 'receipts', name: 'Receipts', color: 0xe01f2e };
  const T = { id: 'teal', name: 'Teal Kings', color: 0x0fbfae };
  const C = (cx, cz, y = 0) => ({ x: cx, y, z: cz });
  empire.addDistrict({ id: 'pink', name: 'Pink Cloud', center: C(0, -9), pop: 140, taste: 'flagship', prosperity: 65,
    faction: { id: 'pink', name: 'Pink Cloud', color: 0xff2e88 },
    sites: [
      { name: 'Pink Cloud HQ', type: 'hq', state: 'yours', owner: 'pink' },
      { state: 'vacant' }, { state: 'vacant' }, { state: 'vacant' }] });
  empire.addDistrict({ id: 'market', name: 'Market Row', center: C(0, 49), pop: 180, taste: 'entry', prosperity: 60,
    sites: [
      { state: 'vacant' }, { state: 'vacant' }, { state: 'vacant' },
      { state: 'rival', owner: 'receipts', type: 'shop', defenders: 1, name: 'Receipts Stall' },
      { state: 'rival', owner: 'teal', type: 'shop', defenders: 1, name: 'Teal Stall' }] });
  empire.addDistrict({ id: 'war-row', name: 'War Row', center: C(38, -32), pop: 90, taste: 'entry', prosperity: 40, danger: 3,
    faction: R,
    sites: [
      { state: 'neutral', defenders: 2, name: 'Squatter Camp' }, { state: 'neutral', defenders: 2, name: 'Scrap Camp' },
      { state: 'rival', owner: 'receipts', type: 'factory', defenders: 2, name: 'Receipts Works' }] });
  const crews = [
    ['rust', 'Rust Colony', -78, -72, 'entry', { id: 'rust', name: 'Rust Colony Crew', color: 0xff5a1f }],
    ['crystal', 'Crystal Bazaar', 78, -72, 'crown', { id: 'crystal', name: 'Crystal Bazaar Crew', color: 0x19c8ff }],
    ['garden', 'Garden Dome', -78, 72, 'flagship', { id: 'garden', name: 'Garden Dome Crew', color: 0x33ff73 }],
    ['matrix', 'Pink Matrix Quarter', 78, 72, 'flagship', { id: 'matrix', name: 'Pink Matrix Crew', color: 0xff1493 }],
  ];
  for (const [id, name, x, z, taste, f] of crews) {
    empire.addDistrict({ id, name, center: C(x, z), pop: 110, taste, prosperity: 50, danger: 2, faction: f,
      sites: [
        { state: 'rival', owner: id, type: 'shop', size: 1, defenders: 2, name: f.name + ' Stall' },
        { state: 'rival', owner: id, type: 'factory', defenders: 2, name: f.name + ' Works' },
        { state: 'neutral', defenders: 2, name: 'Neutral Camp' }] });
  }
  empire.addDistrict({ id: 'library', name: 'Cosmic Pyramid Library', center: C(42, -9), pop: 70, taste: 'crown', prosperity: 70,
    sites: [{ state: 'vacant' }, { state: 'neutral', defenders: 1, name: 'Scholar Squat' }] });
  for (const vc of voidCities) {
    const [name, x, y, z, color] = vc;
    const known = factionOf(name);
    const fac = known || { id: 'void-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: name + ' Crew', color };
    const mine = known && known.id === 'pink';
    empire.addDistrict({ id: 'void-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, void: true, center: C(x, z, y),
      pop: 60, taste: ['entry', 'flagship', 'crown'][Math.abs(Math.round(x + z)) % 3], prosperity: 45, danger: 2, faction: fac,
      sites: mine ? [
        { name: 'Soul Home HQ', type: 'hq', state: 'yours', owner: 'pink' }, { state: 'vacant' }, { state: 'vacant' }
      ] : [
        { name: fac.name + ' HQ', type: 'hq', state: 'rival', owner: fac.id, defenders: 3 },
        { state: 'rival', owner: fac.id, type: 'shop', defenders: 1, name: fac.name + ' Stall' },
        { state: 'neutral', defenders: 1, name: 'Neutral Camp' }] });
  }
  return empire;
}
