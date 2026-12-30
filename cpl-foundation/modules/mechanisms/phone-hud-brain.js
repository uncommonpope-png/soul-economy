// Mechanism hand 9 — Pink Cloud in-game phone HUD brain (pure, node-testable).
// Graft: Eye phone-hud-brain (~/workspace/eye-watch/modules/phone-hud-brain.js)
//   SCREEN_ALLOWED law, notify->badge never popup, crosshair in settings,
//   shoot blocked phone-open, simple/auto reload, summary waits in phone.
// Expanded here: real app set (build/crew/map/store), per-app badges,
//   dedupe+cap inbox, urgent=pulse not popup, pointerId finger roles,
//   floating finger-move vector, double-tap-fire reload, screen audit hook.
// Pope law (Dec 29): everything in phone apps; screen clean —
//   finger move + FIRE + crosshair (+ tiny phone button w/ badge to pull it out).
// GTA lesson kept: phone = hub (contacts/messages/map/bank/store), home/back,
//   status bar. GTA lesson rejected: minimap/health/stars/objective/notifications
//   painted on screen — Pope is stricter than GTA. Mobile-shooter lesson kept:
//   separate fingers for move/look/fire (parallel input); rejected: 20-button HUD.

export const SCREEN_ALLOWED = Object.freeze(['move-zone', 'fire', 'crosshair', 'phone-button']);
// Transient combat feedback, <250ms, no text, no tap target — not HUD furniture.
export const SCREEN_TRANSIENT = Object.freeze(['hitmarker', 'lock-ring', 'damage-vignette']);
export const APPS = Object.freeze([
  'messages', 'objective', 'build', 'crew', 'map', 'store', 'settings', 'summary',
]);
export const CROSSHAIRS = Object.freeze(['classic', 'dot', 'circle', 'diamond', 'pinkx']);

// Where every known on-screen element must live instead. Audit uses this.
export const ROUTE_TO_APP = Object.freeze({
  hud: 'messages', minimap: 'map', toast: 'messages', prompt: 'messages',
  err: 'messages', 'pce2-dock': 'build', 'pce2-obj': 'objective',
  'pce2-legend': 'map', 'pce2-panel': 'crew', 'pce2-tut': 'settings',
  'territory-hud': 'map', 'faction-war-ui': 'map', 'pce-builder-panel': 'build',
  'pce-build-btn': 'build', 'pce-gang': 'crew', 'pce-gang-btn': 'crew',
  'pce-roster': 'crew', 'pce-roster-btn': 'crew', 'pce-creator-root': 'build',
  'pce-home-guns': 'crew', 'pce-row': 'crew', 'pce-sprint': 'settings',
  'pce-reload': 'settings', 'pce-aim': 'settings', 'pce-joy': 'settings',
  'safestart-tutorial': 'settings', 'perf-overlay': 'settings',
  'pinkcloud-orientation': 'settings', 'interactions-prompt': 'messages',
  'interactions-dialog': 'messages', 'interactions-objective': 'objective',
  'interactions-toast': 'messages', stars: 'map', ammo: 'settings',
});

export class PhoneHud {
  constructor(opts = {}) {
    this.phoneOpen = false;
    this.openApp = null;
    this.badges = Object.fromEntries(APPS.map(a => [a, 0]));
    this.inbox = [];                 // {app,text,t,urgent}
    this.crosshair = CROSSHAIRS.includes(opts.crosshair) ? opts.crosshair : 'classic';
    this.lockOn = opts.lockOn !== false;
    this.magSize = opts.magSize ?? 12;
    this.ammo = opts.ammo ?? this.magSize;
    this.reloading = false;
    this._reloadLeft = 0;
    this.reloadTime = opts.reloadTime ?? 1.2;
    this.events = [];
    this.t = 0;
    this._seen = new Map();          // dedupe text -> t
    this._lastFireTap = -Infinity;
    this.fingers = { move: null, look: null, fire: null }; // pointerIds
    this.moveVec = { mx: 0, mz: 0, sprint: false };
    this._moveOrigin = null;
  }
  _log(type, extra = {}) { this.events.push({ t: this.t, type, ...extra }); }
  _app(app) { if (!APPS.includes(app)) throw new Error(`unknown app ${app}`); }

  screenElements() { return [...SCREEN_ALLOWED]; }
  /** elements: ids/names currently painted over the world. Returns violations. */
  auditScreen(elements) {
    return elements
      .filter(e => !SCREEN_ALLOWED.includes(e) && !SCREEN_TRANSIENT.includes(e))
      .map(e => ({ element: e, routeTo: ROUTE_TO_APP[e] || 'messages' }));
  }
  assertScreenClean(elements) {
    const bad = this.auditScreen(elements);
    if (bad.length) throw new Error(
      'HUD law violated, move to phone: ' +
      bad.map(b => `${b.element}->${b.routeTo}`).join(', '));
    return true;
  }

  /** Notifications NEVER pop up — badge (+pulse if urgent) only. Deduped 4s, cap 60. */
  notify(app, text, opts = {}) {
    this._app(app);
    text = String(text || '').trim();
    if (!text) return { popup: false, deduped: true, badge: this.badges[app] };
    const key = app + ':' + text;
    if (this.t - (this._seen.get(key) ?? -Infinity) < 4)
      return { popup: false, deduped: true, badge: this.badges[app] };
    this._seen.set(key, this.t);
    this.inbox.unshift({ app, text, t: this.t, urgent: !!opts.urgent });
    if (this.inbox.length > 60) this.inbox.length = 60;
    const looking = this.phoneOpen && this.openApp === app;
    if (!looking) this.badges[app] = Math.min(99, this.badges[app] + 1);
    this._log('notify-to-phone', { app, urgent: !!opts.urgent });
    return { popup: false, pulse: !!opts.urgent && !looking, badge: this.badges[app] };
  }
  totalBadges() { return APPS.reduce((n, a) => n + this.badges[a], 0); }

  pullOutPhone(app = null) {
    this.phoneOpen = true;
    this._log('phone-open', { app });
    return app ? this.openAppPage(app) : [];
  }
  openAppPage(app) {
    this._app(app);
    this.phoneOpen = true; this.openApp = app; this.badges[app] = 0;
    this._log('app-open', { app });
    return this.inbox.filter(m => m.app === app);
  }
  backToHome() { this.openApp = null; this._log('phone-home'); }
  putAwayPhone() {
    this.phoneOpen = false; this.openApp = null;
    this.fingers = { move: null, look: null, fire: null };
    this.moveVec = { mx: 0, mz: 0, sprint: false };
    this._log('phone-close');
  }

  setCrosshair(style) {
    if (!(this.phoneOpen && this.openApp === 'settings'))
      throw new Error('crosshair is changed in phone settings only');
    if (!CROSSHAIRS.includes(style)) throw new Error(`unknown crosshair ${style}`);
    this.crosshair = style; this._log('crosshair', { style }); return style;
  }
  setLockOn(on) {
    if (!(this.phoneOpen && this.openApp === 'settings'))
      throw new Error('lock-on is changed in phone settings only');
    this.lockOn = !!on; return this.lockOn;
  }

  // ---- fingers: one pointerId per role, roles never steal each other ----
  fingerDown(role, pointerId, x = 0, y = 0) {
    if (this.phoneOpen) return false;               // phone eats touches, world doesn't
    if (!['move', 'look', 'fire'].includes(role)) throw new Error(`unknown finger role ${role}`);
    if (this.fingers[role] !== null) return false;  // role already owned
    if (Object.values(this.fingers).includes(pointerId)) return false;
    this.fingers[role] = pointerId;
    if (role === 'move') this._moveOrigin = { x, y };
    return true;
  }
  /** Floating finger-move: drag from wherever the thumb landed. No joystick drawn. */
  fingerMove(pointerId, x, y) {
    if (this.fingers.move !== pointerId || !this._moveOrigin) return this.moveVec;
    let dx = (x - this._moveOrigin.x) / 55, dy = (y - this._moveOrigin.y) / 55;
    const mag = Math.hypot(dx, dy);
    const sprint = mag > 1.6;
    if (mag > 1) { dx /= mag; dy /= mag; }
    if (mag < 0.12) { dx = 0; dy = 0; }
    this.moveVec = { mx: dx, mz: -dy, sprint };
    return this.moveVec;
  }
  fingerUp(pointerId) {
    for (const role of Object.keys(this.fingers))
      if (this.fingers[role] === pointerId) this.fingers[role] = null;
    if (this.fingers.move === null) {
      this._moveOrigin = null; this.moveVec = { mx: 0, mz: 0, sprint: false };
    }
  }

  shoot() {
    if (this.phoneOpen) return { fired: false, why: 'phone-open' };
    if (this.reloading) return { fired: false, why: 'reloading' };
    if (this.ammo === 0) { this.reload(); return { fired: false, why: 'empty-auto-reload' }; }
    this.ammo--; this._log('shoot', { ammo: this.ammo });
    return { fired: true, ammo: this.ammo };
  }
  /** Simple reload: double-tap FIRE within 380ms, or auto on empty. No reload button. */
  fireTap() {
    const dbl = this.t - this._lastFireTap < 0.38;
    this._lastFireTap = this.t;
    if (dbl && !this.phoneOpen) { this.reload(); return { reload: true }; }
    return { reload: false };
  }
  reload() {
    if (this.reloading || this.ammo === this.magSize) return false;
    this.reloading = true; this._reloadLeft = this.reloadTime;
    this._log('reload-start'); return true;
  }
  tick(dt) {
    this.t += dt;
    if (this.reloading) {
      this._reloadLeft -= dt;
      if (this._reloadLeft <= 0) {
        this.reloading = false; this.ammo = this.magSize; this._log('reload-done');
      }
    }
  }
  snapshot() {
    return {
      phoneOpen: this.phoneOpen, openApp: this.openApp, badges: { ...this.badges },
      totalBadges: this.totalBadges(), crosshair: this.crosshair, lockOn: this.lockOn,
      ammo: this.ammo, reloading: this.reloading, screen: this.screenElements(),
      fingers: { ...this.fingers }, moveVec: { ...this.moveVec },
    };
  }
}
