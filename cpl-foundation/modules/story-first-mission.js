// =====================================================================
// PINK CLOUD — story/first-mission.js
// First mission + opening cutscene: script/data + playable logic.
//
// ISOLATED PROTOTYPE. Pure logic, no THREE, no DOM, no imports.
// Does NOT touch prototype/index.html or any live module. Host wires it
// in later by feeding events and rendering the returned effects.
//
// Beats (Pope, Dec 29: peaceful start, make money FIRST, bullets bought,
// shooting caused by interactions/economy — nobody shoots on arrival):
//   1. wake_home          opening cutscene, wake in your house, home block
//   2. papa_agm_plt       Papa AGM teaches PLT (Profit + Love - Tax)
//   3. sell_plushie       make your first money: sell one plushie
//   4. buy_bullets        spend it: bullets are bought, never free
//   5. rival_receipt      Receipt, the rival, introduces himself
//   6. choice             pay his tax / stand your ground / talk PLT
//   7. complete           mission done, next-block gate unlocked
//
// Geography matches prototype/modules/safestart.js + home.js:
//   home street z>31 safe, gate z=31, spawn (0,45), Papa (9.6,44.8),
//   gun rack (-8,39.5), plushie house front (-16.8,11) [war side],
//   houses 240/244 west, 248/254 east. First sale happens on the HOME
//   side (porch customer) so the peaceful start is never broken.
//
// Game cash is game cash. It is never real Stripe money.
//
// Usage (browser):  var M = PinkCloudFirstMission.create();
// Usage (node):     var M = require('./first-mission.js').create();
//   M.state()                 -> snapshot
//   M.objective()             -> {beat, text, marker} for the phone UI
//   M.cutscene()              -> opening shots (data only)
//   M.send('wake')            -> {ok, beat, effects:[...]}  (see EVENTS)
// Effects are instructions for the host: {type:'dialogue'|'toast'|
//   'marker'|'sfx'|'camera'|'unlock'|'plt', ...}. Logic never renders.
// =====================================================================
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PinkCloudFirstMission = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  // ---- tuning (one place, host may override via create(opts)) --------
  var DEFAULTS = {
    startCash: 0,
    startStock: 1,          // one plushie on your shelf when you wake
    plushiePrice: 60,       // first sale, game cash
    bulletBoxPrice: 40,     // one box…
    bulletsPerBox: 24,      // …24 rounds. Sale covers it, $20 left over.
    receiptTax: 20,         // exactly what you have left. That is the point.
    customerName: 'Miss Pearl'
  };

  var BEATS = ['wake_home', 'papa_agm_plt', 'sell_plushie', 'buy_bullets',
               'rival_receipt', 'choice', 'complete'];

  // ---- opening cutscene script (data; host plays/skips it) -----------
  // dur = seconds. camera = host hint, not a hard transform.
  // Every shot is skippable; skipping never skips the objective.
  var CUTSCENE = [
    { id: 'black', dur: 1.2, camera: 'black', sfx: 'birds_morning',
      text: 'Pink Cloud. Morning. The block is quiet — this side of the gate always is.' },
    { id: 'wake', dur: 3.0, camera: 'slow_push_bed', sfx: 'alarm_soft',
      speaker: 'You', text: 'Another day. Rent, respect, and a shelf with one plushie left on it.' },
    { id: 'shelf', dur: 2.5, camera: 'pan_shelf_plushie', sfx: null,
      text: 'One plushie. That is the whole empire right now. Sell it right and it becomes more.' },
    { id: 'porch', dur: 3.0, camera: 'door_open_street', sfx: 'street_ambience',
      text: 'Houses 240 to 254. Your people. Nobody shoots here. Home is home.' },
    { id: 'papa_far', dur: 3.0, camera: 'crane_to_papa', sfx: 'papa_hum',
      speaker: 'Papa AGM', text: 'There you are. Come here, let me put you on game before the block does.' },
    { id: 'title', dur: 2.0, camera: 'title_card', sfx: 'title_sting',
      text: 'PINK CLOUD — Mission 1: First Money' }
  ];

  // ---- dialogue script per beat (host shows in phone/subtitle) -------
  var SCRIPT = {
    papa_agm_plt: [
      { speaker: 'Papa AGM', text: 'Everything out here runs on PLT. Profit, plus Love, minus Tax.' },
      { speaker: 'Papa AGM', text: 'Profit is what you make. Love is who stands with you. Tax is what the block takes back — money, heat, trouble.' },
      { speaker: 'Papa AGM', text: 'Make money first. Always. A gun with no bullets is just jewelry, and bullets cost cash.' },
      { speaker: 'Papa AGM', text: 'You got one plushie on that shelf. Sell it. Then we talk about the next block.' }
    ],
    sell_plushie: [
      { speaker: 'Miss Pearl', text: 'Morning, baby. I heard you had one left. Let me see it up close.' },
      { speaker: 'You', text: 'Hand-stitched. One of one. Sixty and it is yours.' },
      { speaker: 'Miss Pearl', text: 'Worth it. Here. Do not spend it all in one place now.' }
    ],
    buy_bullets: [
      { speaker: 'Papa AGM', text: 'Good. Now the rack. One box, forty dollars, twenty-four rounds.' },
      { speaker: 'Papa AGM', text: 'Feel that? That is Profit turning into protection. Keep the twenty. You will need it.' }
    ],
    rival_receipt: [
      { speaker: 'Receipt', text: 'So you are the new seller on Pink Cloud. I am Receipt. I keep the books for this side of the gate.' },
      { speaker: 'Receipt', text: 'Every sale over here gets written down. Yours just did. Sixty in, forty out — that leaves twenty.' },
      { speaker: 'Receipt', text: 'Twenty is my tax for letting you sell on my corner. Pay it, and we are friendly. Do not… and we are still going to talk.' },
      { speaker: 'Papa AGM', text: 'Your call. I taught you the math. Now use it.' }
    ],
    choice: {
      pay_tax: [
        { speaker: 'You', text: 'Twenty. We are square.' },
        { speaker: 'Receipt', text: 'Smart. Receipt paid, no trouble. I will remember you pay your debts.' }
      ],
      stand_ground: [
        { speaker: 'You', text: 'I sold it on my own porch. I do not owe you a thing.' },
        { speaker: 'Receipt', text: 'Bold. I respect bold… and I write it down too. See you on the next block.' }
      ],
      talk_plt: [
        { speaker: 'You', text: 'Profit plus Love minus Tax, right? Tax me today, you get twenty once. Let me grow, you eat every week.' },
        { speaker: 'Receipt', text: '…Papa taught you well. Ten today, and I am watching your numbers. Do not make me regret arithmetic.' }
      ]
    },
    complete: [
      { speaker: 'Papa AGM', text: 'First money made, first bullets bought, first rival met — and home is still peaceful.' },
      { speaker: 'Papa AGM', text: 'Gate is open when you are ready. Next block is where the empire starts.' }
    ]
  };

  var MARKERS = {
    wake_home:     { x: 0,     z: 45,   label: 'Wake up' },
    papa_agm_plt:  { x: 9.6,   z: 44.8, label: 'Talk to Papa AGM' },
    sell_plushie:  { x: -14,   z: 44,   label: 'Sell your plushie' },   // home-side porch
    buy_bullets:   { x: -8,    z: 39.5, label: 'Buy bullets at the rack' },
    rival_receipt: { x: 0,     z: 33,   label: 'Receipt is waiting' },  // just inside the gate
    choice:        { x: 0,     z: 33,   label: 'Make your choice' },
    complete:      { x: 0,     z: 31,   label: 'Gate to the next block' }
  };

  var OBJECTIVES = {
    wake_home: 'Wake up at home',
    papa_agm_plt: 'Talk to Papa AGM — learn PLT',
    sell_plushie: 'Make your first money: sell your plushie ($60)',
    buy_bullets: 'Buy bullets at the gun rack ($40)',
    rival_receipt: 'Meet Receipt at the gate',
    choice: 'Receipt wants his tax. Choose.',
    complete: 'Mission complete — the next block is open'
  };

  // Events the host sends. Anything else / out of order is rejected
  // with a reason, never silently swallowed.
  var EVENTS = ['wake', 'skip_cutscene', 'talk_papa', 'sell_plushie',
                'buy_bullets', 'meet_receipt', 'choose'];

  function create(opts) {
    var cfg = {};
    Object.keys(DEFAULTS).forEach(function (k) { cfg[k] = DEFAULTS[k]; });
    if (opts) Object.keys(opts).forEach(function (k) { cfg[k] = opts[k]; });

    var s = {
      beat: 'wake_home',
      cash: cfg.startCash,
      stock: cfg.startStock,
      bullets: 0,
      plt: { profit: 0, love: 0, tax: 0 },
      heat: 0,                    // police/rival attention, 0..5
      cutsceneSeen: false,
      cutsceneSkipped: false,
      choiceMade: null,           // 'pay_tax' | 'stand_ground' | 'talk_plt'
      rival: { name: 'Receipt', met: false, disposition: 'unknown', memory: [] },
      gateUnlocked: false,
      log: []                     // every accepted event, for save/debug
    };

    function fx(type, data) {
      var e = { type: type };
      if (data) Object.keys(data).forEach(function (k) { e[k] = data[k]; });
      return e;
    }
    function dialogue(lines) {
      return lines.map(function (l) {
        return fx('dialogue', { speaker: l.speaker, text: l.text });
      });
    }
    function pltFx() {
      return fx('plt', { profit: s.plt.profit, love: s.plt.love, tax: s.plt.tax,
                         net: s.plt.profit + s.plt.love - s.plt.tax });
    }
    function fail(reason) { return { ok: false, beat: s.beat, reason: reason, effects: [] }; }
    function done(effects) {
      effects.push(fx('marker', MARKERS[s.beat]));
      effects.push(fx('objective', { beat: s.beat, text: OBJECTIVES[s.beat] }));
      return { ok: true, beat: s.beat, effects: effects };
    }
    function need(beat, event) {
      return s.beat === beat ? null
        : fail('"' + event + '" needs beat "' + beat + '", currently "' + s.beat + '"');
    }

    var handlers = {
      wake: function () {
        var bad = need('wake_home', 'wake'); if (bad) return bad;
        s.cutsceneSeen = true;
        s.beat = 'papa_agm_plt';
        return done([fx('cutscene', { shots: CUTSCENE }),
                     fx('toast', { text: 'Home block. Safe side of the gate.' })]);
      },
      skip_cutscene: function () {
        // Skipping the film never skips the mission.
        if (s.cutsceneSeen) return fail('cutscene already played');
        s.cutsceneSeen = true; s.cutsceneSkipped = true;
        if (s.beat === 'wake_home') s.beat = 'papa_agm_plt';
        return done([fx('toast', { text: 'Skipped. Papa AGM is waiting.' })]);
      },
      talk_papa: function () {
        var bad = need('papa_agm_plt', 'talk_papa'); if (bad) return bad;
        s.plt.love += 1;                       // Papa stands with you
        s.beat = 'sell_plushie';
        return done(dialogue(SCRIPT.papa_agm_plt).concat([pltFx()]));
      },
      sell_plushie: function () {
        var bad = need('sell_plushie', 'sell_plushie'); if (bad) return bad;
        if (s.stock < 1) return fail('no plushie in stock to sell');
        s.stock -= 1;
        s.cash += cfg.plushiePrice;
        s.plt.profit += cfg.plushiePrice;
        s.plt.love += 1;                       // a happy customer on your block
        s.beat = 'buy_bullets';
        return done(dialogue(SCRIPT.sell_plushie).concat([
          fx('sfx', { name: 'cash_register' }),
          fx('toast', { text: 'First money: +$' + cfg.plushiePrice + ' (game cash)' }),
          pltFx()]));
      },
      buy_bullets: function () {
        var bad = need('buy_bullets', 'buy_bullets'); if (bad) return bad;
        if (s.cash < cfg.bulletBoxPrice) {
          return fail('need $' + cfg.bulletBoxPrice + ' for bullets, have $' + s.cash +
                      ' — make money first');
        }
        s.cash -= cfg.bulletBoxPrice;
        s.bullets += cfg.bulletsPerBox;
        s.plt.tax += cfg.bulletBoxPrice;       // cost of staying ready
        s.beat = 'rival_receipt';
        return done(dialogue(SCRIPT.buy_bullets).concat([
          fx('sfx', { name: 'ammo_box' }),
          fx('toast', { text: '+' + cfg.bulletsPerBox + ' bullets. $' + s.cash + ' left.' }),
          pltFx()]));
      },
      meet_receipt: function () {
        var bad = need('rival_receipt', 'meet_receipt'); if (bad) return bad;
        s.rival.met = true;
        s.rival.disposition = 'testing_you';
        s.rival.memory.push('watched_first_sale');
        s.beat = 'choice';
        // No shooting on arrival: Receipt talks, the player decides.
        return done(dialogue(SCRIPT.rival_receipt).concat([
          fx('camera', { shot: 'receipt_intro_push_in' }),
          fx('choice', { options: [
            { id: 'pay_tax',      label: 'Pay the $' + cfg.receiptTax + ' tax' },
            { id: 'stand_ground', label: 'Stand your ground — pay nothing' },
            { id: 'talk_plt',     label: 'Talk PLT — offer $' + (cfg.receiptTax / 2) + ' and a future cut' }
          ] })]));
      },
      choose: function (arg) {
        var bad = need('choice', 'choose'); if (bad) return bad;
        if (!SCRIPT.choice[arg]) {
          return fail('unknown choice "' + arg + '" (pay_tax|stand_ground|talk_plt)');
        }
        if (arg === 'pay_tax') {
          if (s.cash < cfg.receiptTax) return fail('cannot pay $' + cfg.receiptTax + ', have $' + s.cash);
          s.cash -= cfg.receiptTax;
          s.plt.tax += cfg.receiptTax;
          s.rival.disposition = 'friendly';
          s.rival.memory.push('paid_tax_in_full');
        } else if (arg === 'talk_plt') {
          var half = cfg.receiptTax / 2;
          if (s.cash < half) return fail('cannot offer $' + half + ', have $' + s.cash);
          s.cash -= half;
          s.plt.tax += half;
          s.plt.love += 1;                     // respect earned, not bought
          s.rival.disposition = 'watching';
          s.rival.memory.push('negotiated_half_tax');
        } else { // stand_ground
          s.heat = Math.min(5, s.heat + 1);
          s.plt.love += 1;                     // your block saw you stand
          s.rival.disposition = 'grudge';
          s.rival.memory.push('refused_tax');
        }
        s.choiceMade = arg;
        s.beat = 'complete';
        s.gateUnlocked = true;
        return done(dialogue(SCRIPT.choice[arg])
          .concat(dialogue(SCRIPT.complete))
          .concat([pltFx(),
                   fx('unlock', { what: 'next_block_gate' }),
                   fx('toast', { text: 'Mission 1 complete: First Money' })]));
      }
    };

    return {
      send: function (event, arg) {
        if (EVENTS.indexOf(event) === -1) return fail('unknown event "' + event + '"');
        var r = handlers[event](arg);
        if (r.ok) s.log.push({ event: event, arg: arg || null, beat: s.beat });
        return r;
      },
      state: function () { return JSON.parse(JSON.stringify(s)); },
      objective: function () {
        return { beat: s.beat, text: OBJECTIVES[s.beat], marker: MARKERS[s.beat] };
      },
      cutscene: function () { return JSON.parse(JSON.stringify(CUTSCENE)); },
      isComplete: function () { return s.beat === 'complete'; }
    };
  }

  return { create: create, BEATS: BEATS, EVENTS: EVENTS, CUTSCENE: CUTSCENE,
           SCRIPT: SCRIPT, MARKERS: MARKERS, OBJECTIVES: OBJECTIVES,
           DEFAULTS: DEFAULTS };
});
