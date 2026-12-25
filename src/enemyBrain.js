// Fight rules with no rendering in them, so they run under `node --test`.
// Positions are {x, z}. Yaw 0 faces +z.

export const RULES = {
  hp: 3,
  speed: 2.0,                                   // matches RUN_SPEED in tools/make_blot.py
  turn: 6,
  notice: 10,                                   // starts chasing inside this distance
  form: .7,                                     // takes shape first, and cannot be hit yet
  hold: 2.7,                                    // waits here until it is its turn to attack
  attackFrom: 1.75,                             // starts a windup inside this distance
  reach: 1.55, halfArc: Math.PI / 3,            // where the strike lands
  windup: .50, strike: .14, recover: .60,       // match tools/make_blot.py
  lunge: 3.2,
  maxChain: 2, chainGap: 1.4,                   // after this many quick hits it stops flinching, so mashing is punished
  commit: .22,                                  // this far into the warning, hits no longer interrupt it
  stagger: .36, knock: 6.5, knockDecay: 9,
  radius: .42,
};
export const SLASH = { from: .19, to: .30, reach: 1.8, halfArc: 1.05, damage: 1 };

/** The player's health: a short safe time after each hit stops one mistake costing two hearts. */
export class Vitals {
  constructor(max = 5, safeTime = .8) { this.max = max; this.safeTime = safeTime; this.reset(); }
  reset() { this.hp = this.max; this.safe = 0; this.deadFor = 0; }
  get dead() { return this.hp <= 0; }
  update(dt) { this.safe = Math.max(this.safe - dt, 0); if (this.dead) this.deadFor += dt; }
  hurt(damage) {
    if (this.dead || this.safe > 0) return false;
    this.hp = Math.max(this.hp - damage, 0); this.safe = this.safeTime; return true;
  }
}

export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** True if a target of the given radius is inside a reach/arc in front of `from`. */
export function inArc(from, yaw, target, reach, halfArc, radius = 0) {
  const dx = target.x - from.x, dz = target.z - from.z, d = Math.hypot(dx, dz);
  if (d > reach + radius) return false;
  if (d < radius) return true;                  // overlapping: direction means nothing
  return Math.abs(wrap(Math.atan2(dx, dz) - yaw)) <= halfArc + Math.asin(Math.min(radius / d, 1));
}

/** Direction from a to b that bends around the nearest circular obstacle lying in between. */
export function steer(a, b, obstacles = []) {
  let dx = b.x - a.x, dz = b.z - a.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  let best = null, bestD = Infinity;
  for (const o of obstacles) {
    const ox = o.x - a.x, oz = o.z - a.z, along = ox * dx + oz * dz, od = Math.hypot(ox, oz);
    const side = ox * dz - oz * dx;             // signed distance from the path to the centre
    if (along <= 0 || along >= d || Math.abs(side) >= o.r || od >= bestD) continue;
    const angle = Math.atan2(ox, oz) + Math.asin(Math.min(o.r / od, 1)) * (side >= 0 ? -1 : 1);
    bestD = od; best = { x: Math.sin(angle), z: Math.cos(angle) };
  }
  return best ?? { x: dx, z: dz };
}

let nextId = 1;
export class EnemyBrain {
  constructor(x, z, rules = RULES) {
    this.id = nextId++; this.rules = rules; this.pos = { x, z }; this.knock = { x: 0, z: 0 };
    this.yaw = 0; this.hp = rules.hp; this.state = 'idle'; this.t = 0; this.landed = false; this.speed = 0;
    this.chain = 0; this.sinceFlinch = Infinity;
  }
  get dead() { return this.state === 'dead'; }
  go(state) { this.state = state; this.t = 0; }

  /** Returns true if the hit counted. */
  hurt(damage, from, power = 1) {
    if (this.dead || this.state === 'form') return false;
    const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    this.hp -= damage;
    if (this.sinceFlinch > this.rules.chainGap) this.chain = 0;
    const committed = (power < 2 || this.rules.steady) && (this.state === 'strike' || (this.state === 'windup' && this.t >= this.rules.commit));          // a heavy blow stops anything that is not steady
    const flinch = this.hp <= 0 || (power >= (this.rules.poise ?? 0) && this.chain < this.rules.maxChain && !committed), k = this.rules.knock * (flinch ? 1 : .25);
    this.knock.x = dx / d * k; this.knock.z = dz / d * k;
    if (flinch) { this.chain++; this.sinceFlinch = 0; this.go(this.hp <= 0 ? 'dead' : 'stagger'); }
    return true;
  }

  /** Advance dt seconds. Returns 'strike' on the one frame its attack lands, else null. */
  update(dt, target, { targetAlive = true, obstacles = [], mayAttack = true, collide = null } = {}) {
    const R = this.rules, p = this.pos; let event = null, vx = 0, vz = 0;
    const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
    const face = (a, rate) => { this.yaw = wrap(this.yaw + wrap(a - this.yaw) * (1 - Math.exp(-rate * dt))); };
    this.t += dt; this.sinceFlinch += dt; this.speed = 0;

    if (this.state === 'form') {
      if (this.t >= R.form) this.go('idle');
    } else if (this.state === 'idle') {
      if (targetAlive && dist < R.notice) this.go('chase');
    } else if (this.state === 'chase') {
      if (!targetAlive) this.go('idle');
      else {
        const dir = steer(p, target, obstacles); face(Math.atan2(dir.x, dir.z), R.turn);
        if (!mayAttack && dist < R.hold) {
          if (dist < R.hold - .5) { vx = -dx / (dist || 1); vz = -dz / (dist || 1); }   // back off, to leave room
        }
        else if (dist < R.attackFrom && inArc(p, this.yaw, target, R.reach, .5)) { this.landed = false; this.go('windup'); }
        else if (dist > R.radius * 2) { vx = Math.sin(this.yaw) * R.speed; vz = Math.cos(this.yaw) * R.speed; this.speed = R.speed; }
      }
    } else if (this.state === 'windup') {
      face(Math.atan2(dx, dz), 3 * Math.max(1 - this.t / R.windup, 0));    // commits near the end, so it can be dodged
      if (this.t >= R.windup) this.go('strike');
    } else if (this.state === 'strike') {
      vx = Math.sin(this.yaw) * R.lunge; vz = Math.cos(this.yaw) * R.lunge;
      if (!this.landed && targetAlive && inArc(p, this.yaw, target, R.reach, R.halfArc)) { this.landed = true; event = 'strike'; }
      if (this.t >= R.strike) this.go('recover');
    } else if (this.state === 'recover') {
      if (this.t >= R.recover) this.go('chase');
    } else if (this.state === 'stagger') {
      if (this.t >= R.stagger) this.go('chase');
    }

    p.x += (vx + this.knock.x) * dt; p.z += (vz + this.knock.z) * dt;
    const k = Math.exp(-R.knockDecay * dt); this.knock.x *= k; this.knock.z *= k;
    if (collide) collide(p);
    return event;
  }
}
