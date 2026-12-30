// The Eye — shop customer brain (pure logic, no renderer, node-testable).
// Learned from: virtual-showroom's AllocatedPaintings claim registry (no clumping),
// Grocery/Supermarket Simulator's real-stock + queue + patience rules,
// three-pathfinding's separation of path query from movement.
// Better than our Dec 29 mall draft: state is provable headlessly — a claim,
// a pull-out, and a receipt are three distinct, testable events. Nothing here
// claims "seen/working"; callers must render + phone-verify (Pope's law).
//
// States: enter -> toShelf -> pullOut -> toQueue -> queued -> checkout -> leave
//         (patience expiry at shelf/queue -> leaveAngry, stock/claim released)

export class ShopBrain {
  constructor({ products = [], queueSlots = [], patienceSec = 45, checkoutSec = 6 } = {}) {
    // products: [{id, stock, shelfPoint:{x,z}, viewPoint:{x,z}}]
    this.products = new Map(products.map(p => [p.id, { ...p, claimedBy: null }]));
    this.queueSlots = queueSlots;           // [{x,z}, ...] front first
    this.patienceSec = patienceSec;
    this.checkoutSec = checkoutSec;
    this.customers = new Map();             // id -> customer
    this.queue = [];                        // customer ids, front first
    this.events = [];                       // audit trail: every real transition
    this.receipts = [];                     // ONLY written on completed checkout
    this.t = 0;
  }

  _log(type, id, extra = {}) { this.events.push({ t: this.t, type, id, ...extra }); }

  spawn(id) {
    if (this.customers.has(id)) throw new Error(`duplicate customer ${id}`);
    const c = { id, state: 'enter', targetId: null, cart: [], waited: 0, checkoutLeft: 0 };
    this.customers.set(id, c); this._log('enter', id); return c;
  }

  /** Claim an unclaimed, in-stock product. Returns viewPoint to path to, or null.
      The claim is the anti-clump rule: two NPCs never target the same picture box. */
  chooseProduct(id, rng = Math.random) {
    const c = this._get(id);
    const free = [...this.products.values()].filter(p => p.stock > 0 && !p.claimedBy);
    if (!free.length) { c.state = 'leave'; this._log('leave-no-stock', id); return null; }
    const p = free[Math.floor(rng() * free.length)];
    p.claimedBy = id; c.targetId = p.id; c.state = 'toShelf'; c.waited = 0;
    this._log('claim', id, { productId: p.id });
    return p.viewPoint;
  }

  /** Arrived at picture box: pull the matching plushie out. Stock drops HERE,
      not at claim time — a claim is intent, a pull-out is real stock movement. */
  pullOut(id) {
    const c = this._get(id), p = this.products.get(c.targetId);
    if (c.state !== 'toShelf' || !p || p.claimedBy !== id) return false;
    if (p.stock <= 0) { this._release(c); c.state = 'leave'; this._log('leave-empty', id); return false; }
    p.stock--; p.claimedBy = null; c.cart.push(p.id); c.targetId = null;
    c.state = 'toQueue'; this._log('pull-out', id, { productId: p.id, stockLeft: p.stock });
    return true;
  }

  /** Join register queue (visitor joins the same queue — same slots, no shortcut).
      Returns assigned slot point, or null if queue is full (customer keeps browsing). */
  joinQueue(id) {
    const c = this._get(id);
    if (this.queue.length >= this.queueSlots.length) return null;
    this.queue.push(id); c.state = 'queued'; c.waited = 0;
    const slot = this.queueSlots[this.queue.length - 1];
    this._log('queue-join', id, { position: this.queue.length - 1 });
    return slot;
  }

  slotFor(id) { const i = this.queue.indexOf(id); return i < 0 ? null : this.queueSlots[i]; }

  /** Advance time in <=0.5s substeps, so a coarse frame can't make a customer
      abandon in the same tick the queue ahead of them clears (found by test 4). */
  tick(dt) {
    while (dt > 0) { const step = Math.min(dt, 0.5); this._tickOnce(step); dt -= step; }
  }
  _tickOnce(dt) {
    this.t += dt;
    for (const c of this.customers.values()) {
      if (c.state === 'queued' && this.queue[0] !== c.id) {
        c.waited += dt;
        if (c.waited > this.patienceSec) this._abandon(c, 'queue-patience');
      } else if (c.state === 'toShelf') {
        c.waited += dt;
        if (c.waited > this.patienceSec) this._abandon(c, 'shelf-patience');
      }
    }
    const front = this.customers.get(this.queue[0]);
    if (front && front.state === 'queued') {
      front.state = 'checkout'; front.checkoutLeft = this.checkoutSec;
      this._log('checkout-start', front.id, { items: [...front.cart] });
    }
    if (front && front.state === 'checkout') {
      front.checkoutLeft -= dt;
      if (front.checkoutLeft <= 0) {
        this.queue.shift();
        front.state = 'leave';
        // Receipt exists only now — never at claim, pull-out, or queue-join.
        this.receipts.push({ t: this.t, customerId: front.id, items: [...front.cart] });
        this._log('receipt', front.id, { items: [...front.cart] });
        front.cart = [];
      }
    }
  }

  _abandon(c, why) {
    this._release(c);
    // Cart items go back on the shelf — real stock, both directions.
    for (const pid of c.cart) this.products.get(pid).stock++;
    c.cart = [];
    this.queue = this.queue.filter(q => q !== c.id);
    c.state = 'leave'; this._log('leave-angry', c.id, { why });
  }
  _release(c) {
    const p = this.products.get(c.targetId);
    if (p && p.claimedBy === c.id) p.claimedBy = null;
    c.targetId = null;
  }
  _get(id) { const c = this.customers.get(id); if (!c) throw new Error(`unknown customer ${id}`); return c; }

  snapshot() {
    return {
      t: this.t,
      queue: [...this.queue],
      receipts: this.receipts.length,
      stock: Object.fromEntries([...this.products.values()].map(p => [p.id, p.stock])),
      states: Object.fromEntries([...this.customers.values()].map(c => [c.id, c.state])),
    };
  }
}
