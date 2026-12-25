// The factory's tools. Sweeper, Crusher and Collector use EnemyBrain; the Magnet has its own rules.
import { EnemyBrain, RULES, steer, wrap } from './enemyBrain.js';
import { sees } from './walls.js';

export const KINDS = {
  sweeper: { rules: { ...RULES, hp: 2.6, speed: 2.3, notice: 99, windup: .55, recover: .7, radius: .45, hold: 3, poise: 0 }, damage: 18 },
  crusher: { rules: { ...RULES, hp: 7, speed: 1.35, notice: 99, turn: 3.5, windup: .85, strike: .12, recover: 1.15, attackFrom: 2, reach: 2.3, halfArc: .62, lunge: 0, commit: 9, maxChain: 2, stagger: .6, knock: 2.5, radius: .6, hold: 3.6, poise: 2 }, damage: 34 },
  collector: { rules: { ...RULES, hp: 4.5, speed: 2.0, notice: 99, turn: 4, windup: .65, strike: .14, recover: .9, attackFrom: 1.6, reach: 1.7, halfArc: .7, lunge: 2, commit: .3, stagger: .55, knock: 5, radius: .6, hold: 3, poise: 1 }, damage: 14 },
  blocker: { hp: 6, radius: .72, damage: 26 },
  magnet:  { hp: 4, radius: .5, damage: 14 },
};
// From Chapter 2 on, constant hitting no longer holds them still: after one flinch they carry through, even against a heavy blow.
const TOUGH = { sweeper: { hp: 3.1, maxChain: 1, steady: true }, crusher: { maxChain: 1 }, collector: { hp: 5, speed: 2.2 } };
export const rulesFor = (kind, tough) => tough ? { ...KINDS[kind].rules, ...TOUGH[kind] } : KINDS[kind].rules;
export const MAGNET = { near: 4, far: 6, speed: 1.7, range: 8.5, warn: .9, pull: 2.0, take: 1.1, recover: 1.5, jam: 1.8, force: 3.1 };

export class MagnetBrain {
  constructor(x, z) { this.pos = { x, z }; this.knock = { x: 0, z: 0 }; this.yaw = 0; this.hp = KINDS.magnet.hp; this.state = 'form'; this.t = 0; this.held = 0; this.wait = 1.4; this.taken = false; this.side = x > 0 ? -1 : 1; }
  get dead() { return this.state === 'dead'; }
  go(s) { this.state = s; this.t = 0; }
  get pulling() { return this.state === 'pull'; }
  hurt(damage, from, power = 1) {
    if (this.dead || this.state === 'form') return false; const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    this.hp -= damage; this.knock.x = dx / d * (2 + power); this.knock.z = dz / d * (2 + power);
    if (this.hp <= 0) this.go('dead'); else if (this.state !== 'jam') this.go('stagger'); return true;
  }
  /** A piece of you flew into it while it was pulling. */
  choke() { if (!this.dead) this.go('jam'); }
  /** Returns 'warn', 'pull', 'take' or null. */
  update(dt, target, { alive, boxes, collide }) {
    const M = MAGNET, p = this.pos, dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz) || 1; let event = null, vx = 0, vz = 0; this.t += dt;
    this.sight = alive && d < M.range && sees(p, target, boxes);
    if (this.state !== 'dead' && this.state !== 'jam') this.yaw = wrap(this.yaw + wrap(Math.atan2(dx, dz) - this.yaw) * (1 - Math.exp(-(this.pulling ? 2.2 : 5) * dt)));
    if (this.state === 'form') { if (this.t > .7) this.go('drift'); }
    else if (this.state === 'drift') {
      this.wait -= dt; const k = d < M.near ? -1 : d > M.far || !this.sight ? 1 : 0;
      vx = dx / d * k - dz / d * .55 * this.side; vz = dz / d * k + dx / d * .55 * this.side;
      if (this.wait <= 0 && this.sight) { this.go('warn'); event = 'warn'; }
    } else if (this.state === 'warn') { if (this.t > M.warn) { this.go('pull'); this.held = 0; this.taken = false; event = 'pull'; } }
    else if (this.pulling) {
      this.held = this.sight ? this.held + dt : 0;
      if (this.held > M.take && !this.taken) { this.taken = true; event = 'take'; }
      if (this.t > M.pull) { this.go('recover'); this.wait = 1.8; }
    } else if (this.state === 'recover') { if (this.t > M.recover) this.go('drift'); }
    else if (this.state === 'stagger') { if (this.t > .45) { this.go('drift'); this.wait = Math.max(this.wait, 1); } }
    else if (this.state === 'jam') { if (this.t > M.jam) { this.go('drift'); this.wait = 1.6; } }
    const n = Math.hypot(vx, vz) || 1; p.x += (vx / n * M.speed * (vx || vz ? 1 : 0) + this.knock.x) * dt; p.z += (vz / n * M.speed * (vx || vz ? 1 : 0) + this.knock.z) * dt;
    const f = Math.exp(-8 * dt); this.knock.x *= f; this.knock.z *= f; collide(p); return event;
  }
}

export const BLOCKER = { speed: 1.7, from: 6, warn: .8, dash: 8.5, far: 7, stun: 1.9, recover: .9, stagger: .5, half: .85, front: 1.15 };
/** A plough on tracks. Its front plate turns blows aside. It charges in a straight line, and is open for a while after it hits something. */
export class BlockerBrain {
  constructor(x, z) { this.pos = { x, z }; this.knock = { x: 0, z: 0 }; this.yaw = 0; this.hp = KINDS.blocker.hp; this.state = 'form'; this.t = 0; this.wait = .8; this.gone = 0; this.landed = false; this.blocked = false; }
  get dead() { return this.state === 'dead'; }
  get open() { return this.state === 'stun'; }
  go(s) { this.state = s; this.t = 0; }
  crash() { if (!this.dead) this.go('stun'); }
  hurt(damage, from, power = 1) {
    if (this.dead || this.state === 'form') return false; const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1, front = Math.abs(wrap(Math.atan2(-dx, -dz) - this.yaw)) < BLOCKER.front;
    this.blocked = front && !this.open; this.hp -= damage * (this.open ? 1.4 : !this.blocked ? 1 : power > 1 ? .5 : .15); const k = this.blocked && power < 2 ? .3 : 1.5 + power; this.knock.x = dx / d * k; this.knock.z = dz / d * k;
    if (this.hp <= 0) this.go('dead'); else if ((power > 1 || !this.blocked) && this.state !== 'charge' && this.state !== 'stun') { this.go('stagger'); this.wait = .5; } return true;
  }
  /** Returns 'charge' as it sets off, 'crash' when it runs into something, or null. */
  update(dt, target, { alive = true, mayAttack = true, collide, obstacles = [] }) {
    const B = BLOCKER, p = this.pos, dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz) || 1; let event = null, vx = 0, vz = 0; this.t += dt; this.wait -= dt;
    const face = (a, rate) => { this.yaw = wrap(this.yaw + wrap(a - this.yaw) * (1 - Math.exp(-rate * dt))); };
    if (this.state === 'form') { if (this.t > .7) this.go('chase'); }
    else if (this.state === 'chase' && alive) { const dir = steer(p, target, obstacles); face(Math.atan2(dir.x, dir.z), 3.2); const lined = Math.abs(wrap(Math.atan2(dx, dz) - this.yaw)) < .3; if (d < B.from && lined && mayAttack && this.wait <= 0) this.go('windup'); else if (d > (mayAttack ? 2.2 : 4)) { vx = Math.sin(this.yaw) * B.speed; vz = Math.cos(this.yaw) * B.speed; } }
    else if (this.state === 'windup') { face(Math.atan2(dx, dz), 2.6 * Math.max(1 - this.t / B.warn * 1.4, 0)); if (this.t >= B.warn) { this.go('charge'); this.gone = 0; this.landed = false; event = 'charge'; } }
    else if (this.state === 'charge') { vx = Math.sin(this.yaw) * B.dash; vz = Math.cos(this.yaw) * B.dash; }
    else if (this.state === 'recover') { if (this.t > B.recover) { this.go('chase'); this.wait = .7; } }
    else if (this.state === 'stun') { if (this.t > B.stun) { this.go('chase'); this.wait = .9; } }
    else if (this.state === 'stagger') { if (this.t > B.stagger) this.go('chase'); }
    const was = { ...p }; p.x += (vx + this.knock.x) * dt; p.z += (vz + this.knock.z) * dt; const f = Math.exp(-8 * dt); this.knock.x *= f; this.knock.z *= f; collide(p);
    if (this.state === 'charge' && this.t > 0) { const went = (p.x - was.x) * Math.sin(this.yaw) + (p.z - was.z) * Math.cos(this.yaw); this.gone += Math.max(went, 0); if (went < B.dash * dt * .45) { this.crash(); event = 'crash'; } else if (this.gone > B.far) this.go('recover'); }
    return event;
  }
}
let next = 1;
export function makeEnemy(kind, at, id) {
  const K = KINDS[kind], own = kind === 'magnet' || kind === 'blocker', b = kind === 'magnet' ? new MagnetBrain(at.x, at.z) : kind === 'blocker' ? new BlockerBrain(at.x, at.z) : new EnemyBrain(at.x, at.z, rulesFor(kind, at.tough));
  if (!own) b.go('form'); b.kind = kind; b.radius = K.rules?.radius ?? K.radius; b.maxHp = b.hp; b.key = id ?? `x${next++}`; b.wants = at.wants ?? 'you'; b.drop = at.drop ?? 0; b.yaw = 0; b.moved = 0; return b;
}
