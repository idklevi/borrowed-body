// Dash rules, with no rendering, so they run under `node --test`.
export const DASH = {
  distance: 3.8, time: .20,              // metres, seconds
  cooldown: 1.3,                         // from the start of one dash to the next
  grace: .06,                            // still safe for a moment after landing
  shove: 4, width: .95,                  // enemies this close to the path are knocked aside, unhurt
};

export class Dash {
  constructor(rules = DASH) { this.rules = rules; this.reset(); }
  reset() { this.left = 0; this.wait = 0; this.safe = 0; this.dir = { x: 0, z: 1 }; }
  get active() { return this.left > 0; }
  get untouchable() { return this.active || this.safe > 0; }
  /** 0 just after dashing, 1 when ready again. */
  get charge() { return 1 - this.wait / this.rules.cooldown; }

  /** Dash towards {x, z}, or the way you face if that is zero. Returns false while cooling down. */
  start(want, yaw) {
    if (this.wait > 0) return false;
    const d = Math.hypot(want.x, want.z);
    this.dir = d > 0 ? { x: want.x / d, z: want.z / d } : { x: Math.sin(yaw), z: Math.cos(yaw) };
    this.left = this.rules.time; this.wait = this.rules.cooldown; this.safe = this.rules.time + this.rules.grace;
    return true;
  }
  /** Returns how far to move this frame. The total is the same at any frame rate. */
  update(dt) {
    const used = Math.min(this.left, dt); this.left -= used; if (this.left < 1e-6) this.left = 0;
    this.wait = Math.max(this.wait - dt, 0); this.safe = Math.max(this.safe - dt, 0);
    return used / this.rules.time * this.rules.distance;
  }
}
