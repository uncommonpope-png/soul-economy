// The Eye — in-game phone HUD brain (pure logic, renderer-free, node-testable).
// Pope's Dec 29 phone grade of Pink Cloud game V2: too many pop-ups/buttons
// over the screen; he cannot see the world/fight/build. Law: everything —
// train, messages, all controls — goes inside a pull-out in-game cell phone
// with apps. Game screen keeps ONLY finger-move walking (no walk button),
// a gun/shoot button, and crosshairs (changeable in the phone). Reload simple.
// Learned from: pocket-arcade-3d (created Dec 27) rules/UI split + pointerId
// joystick; gamecrew touch pattern (floating stick, pointerId roles, latched
// edges); Market Empire/Shelforia end-of-day summaries instead of live pop-ups.
// Better version: the HUD law is enforced by code — a notification CANNOT
// become a screen pop-up; it can only badge a phone app. Provable headlessly.

export const SCREEN_ALLOWED = Object.freeze(['move-zone', 'shoot', 'crosshair']);
export const APPS = Object.freeze(['messages','train','build','shop','settings','summary']);

export class PhoneHud {
  constructor() {
    this.phoneOpen = false;
    this.openApp = null;
    this.badges = Object.fromEntries(APPS.map(a => [a, 0]));
    this.inbox = [];            // {app, text, t}
    this.crosshair = 'dot';     // changeable only via phone settings
    this.ammo = 12; this.magSize = 12; this.reloading = false;
    this.events = []; this.t = 0;
  }
  _log(type, extra={}) { this.events.push({t:this.t,type,...extra}); }

  /** The only things allowed drawn over the world. Anything else is a bug. */
  screenElements() { return [...SCREEN_ALLOWED]; }
  assertScreenClean(elements) {
    const bad = elements.filter(e => !SCREEN_ALLOWED.includes(e));
    if (bad.length) throw new Error(`HUD law violated, move to phone: ${bad.join(',')}`);
    return true;
  }

  /** Notifications NEVER pop up. They badge an app; summary waits for phone. */
  notify(app, text) {
    if (!APPS.includes(app)) throw new Error(`unknown app ${app}`);
    this.inbox.push({app, text, t:this.t});
    if (!(this.phoneOpen && this.openApp === app)) this.badges[app]++;
    this._log('notify-to-phone', {app});   // deliberately no 'popup' event type
    return { popup: false, badge: this.badges[app] };
  }

  pullOutPhone(app = 'messages') {
    if (!APPS.includes(app)) throw new Error(`unknown app ${app}`);
    this.phoneOpen = true; this.openApp = app; this.badges[app] = 0;
    this._log('phone-open', {app});
    return this.inbox.filter(m => m.app === app);
  }
  putAwayPhone() { this.phoneOpen = false; this.openApp = null; this._log('phone-close'); }

  /** Crosshair changes live in phone settings, not a screen button. */
  setCrosshair(style) {
    if (!(this.phoneOpen && this.openApp === 'settings'))
      throw new Error('crosshair is changed in phone settings only');
    this.crosshair = style; this._log('crosshair', {style}); return style;
  }

  /** Simple reload: one action, auto when empty on shoot attempt, fixed time. */
  shoot() {
    if (this.phoneOpen) return { fired:false, why:'phone-open' };
    if (this.reloading) return { fired:false, why:'reloading' };
    if (this.ammo === 0) { this.reload(); return { fired:false, why:'empty-auto-reload' }; }
    this.ammo--; this._log('shoot', {ammo:this.ammo});
    return { fired:true, ammo:this.ammo };
  }
  reload() {
    if (this.reloading || this.ammo === this.magSize) return false;
    this.reloading = true; this._reloadLeft = 1.2; this._log('reload-start'); return true;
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
    return { phoneOpen:this.phoneOpen, openApp:this.openApp, badges:{...this.badges},
             crosshair:this.crosshair, ammo:this.ammo, reloading:this.reloading,
             screen:this.screenElements() };
  }
}
