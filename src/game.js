// Every rule of the test level, with no rendering, so it runs under `node --test`.
import { Dash, DASH } from './dash.js';
import { Vitals, inArc, wrap } from './enemyBrain.js';
import { FORMS, formOf } from './forms.js';
import { Ledger } from './matter.js';
import { fits, pushOut, sees, step } from './walls.js';
import { KINDS, MAGNET, makeEnemy } from './enemies.js';
import { GAP, ROOMS, SPOTS, makeWalls } from './level.js';

// Matter in the whole level: 2 to start, then 2 + 1, 3 + 2 and 1 + 1. It is scarce on purpose, so giving 3 away costs you a size.
export const R = {
  speed: 4.2, accel: 12, turn: 14, health: 100, safe: .8,
  swing: .40, hitFrom: .36, hitTo: .66, buffer: .18, arc: 1.15,
  throwSpeed: 17, throwRange: 7, throwRest: .26, throwHurt: .45, call: 14, callSpeed: 17, callHurt: .35,
  lend: .3, giveTime: 1.1, giveUnits: 3, dotNeeds: 3,
  jam: 6, release: 11, liftSlow: 44, liftFast: 24, attackers: 2, wake: 1.7,
};
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const WAVES = [[1.5, 'sweeper', -5, -68], [2.5, 'sweeper', 5, -68], [7, 'crusher', 0, -69], [11, 'sweeper', 6, -58], [14, 'magnet', -5.5, -58.5], [19, 'sweeper', -6, -68], [20, 'sweeper', 6, -68], [25, 'crusher', 5, -68.5], [29, 'sweeper', -6, -58], [33, 'magnet', 5.5, -58.5], [37, 'sweeper', 6, -68], [39, 'sweeper', -6, -68]];

export class Game {
  constructor(seed = 7) { this.seed = seed; this.gentle = false; this.reset(); }
  random() { this.rng = (this.rng * 16807) % 2147483647; return this.rng / 2147483647; }
  reset() {
    this.rng = this.seed; this.events = []; Object.assign(this, makeWalls()); this.ledger = new Ledger(2); this.vitals = new Vitals(R.health, R.safe); this.dash = new Dash({ ...DASH });
    this.pip = { state: 'near', free: 0 }; this.dot = { state: 'weak', units: 0 }; this.done = false; this.enemies = []; this.jamLeft = R.jam;
    this.stats = { time: 0, retries: 0, throws: 0, pressured: 0, calls: 0, breaks: 0, squeezed: false, firstLend: 0, firstThrow: 0, hits: 0, forms: { light: 0, balanced: 0, heavy: 0 } };
    this.p = { ...ROOMS[0].spawn, vx: 0, vz: 0, kx: 0, kz: 0, yaw: Math.PI, form: 'light', swing: -1, dur: 1, cut: 0, want: 0, rest: 0 };
    this.enter(0);
  }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  line(who, text) { this.say('line', { who, text }); }
  get form() { return FORMS[this.p.form]; }
  get mass() { return this.ledger.body; }
  get dead() { return this.vitals.dead; }
  get alive() { return this.enemies.filter(e => !e.dead); }

  // ───────── rooms ─────────
  enter(i) {
    const had = this.ledger.lost; this.ledger.leave(); this.room = i; this.vitals.reset(); this.enemies = [];
    this.saved = { room: i, ledger: this.ledger.save(), pip: { ...this.pip }, dot: { ...this.dot }, jamLeft: this.jamLeft, jam: this.jam.open }; this.setup(); this.say('enter', { room: i, lost: this.ledger.lost - had });
  }
  /** Put the room back exactly as it was when you walked in. */
  retry() {
    if (this.done) return; const s = this.saved; this.stats.retries++; this.room = s.room; this.ledger = Ledger.load(s.ledger); this.pip = { ...s.pip }; this.dot = { ...s.dot }; this.jamLeft = s.jamLeft; this.jam.open = s.jam;
    this.vitals.reset(); this.dash.reset(); this.enemies = []; Object.assign(this.p, ROOMS[s.room].spawn, { vx: 0, vz: 0, kx: 0, kz: 0, yaw: Math.PI, swing: -1, form: formOf(this.ledger.body) }); this.setup(); this.say('retry');
  }
  setup() {
    this.t = 0; this.near = null; this.hold = 0; this.lift = 0; this.waves = 0; this.woken = false; this.fullFor = 0; this.trail = []; this.told = {};
    this.rng = this.seed + this.room * 101; this.doors.forEach((d, i) => { d.open = i >= this.room && i === 3; });
    const L = this.ledger;
    if (this.room === 0) L.mint('cache-line', 2, { x: 2.4, z: .4 });
    if (this.room === 1) { L.mint('cache-jam', 3, { x: 5.6, z: -11 }); this.spawn('crusher', { x: 2, z: -14.6, drop: 2 }, 'crusher-jam'); }
    if (this.room === 2) { L.mint('cache-cage', 1, { x: -5.6, z: -28.6 }); L.addSocket('cage', 2); this.spawn('sweeper', { x: -3.5, z: -36 }, 'sweeper-cage'); this.spawn('magnet', { x: 4.6, z: -38.4, drop: 1 }, 'magnet-cage'); }
  }
  spawn(kind, at, id) { const e = makeEnemy(kind, at, id); this.enemies.push(e); this.say('spawn', { at: { ...e.pos }, kind }); return e; }
  script() {
    const t = this.t, once = (k, when, f) => { if (when && !this.told[k]) { this.told[k] = 1; f(); } }, r = this.room, seen = this.stats.retries === 0 || this.saved.room !== r;
    if (r === 0) {
      once('hi', t > .6, () => this.line('Pip', 'Oh. Good. You’re alive too.'));
      once('grab', t > 3, () => { this.pip.state = 'taken'; this.pip.t = 0; this.say('grab'); this.line('Pip', 'Wait. No. Not the cage, not the c—'); });
      once('foe', t > 4.6, () => this.spawn('sweeper', { x: 0, z: -4.2, drop: 1 }, 'sweeper-line'));
      this.doors[0].open = this.told.foe && !this.alive.length;
      once('open', this.doors[0].open, () => { this.say('door', { at: { x: 0, z: -7 } }); });
    }
    if (r === 1) {
      const past = this.p.z < GAP.z0 - .3; this.doors[1].open = past;
      once('past', past, () => { this.say('door', { at: { x: 0, z: -25 } }); if (!this.jam.open) { this.stats.squeezed = true; this.say('squeezed'); } });
    }
    if (r === 2) {
      once('see', t > .8 && seen, () => this.line('Pip', 'You came back for me? The cage only opens if something heavy sits in that tray.'));
      const s = this.ledger.sockets.cage;
      once('full', s.held >= s.need, () => { this.line('Pip', 'It’s moving! Keep them off the tray!'); this.spawn('sweeper', { x: -6.6, z: -41.4, wants: 'socket' }, 'sweeper-tray-1'); this.spawn('sweeper', { x: 6.6, z: -41.4, wants: 'socket' }, 'sweeper-tray-2'); });
    }
    if (r === 3) {
      once('dot', t > .5 && seen, () => this.line('Pip', 'That’s Dot. They took nearly everything off her. She can’t walk like that.'));
      once('dot2', t > 5 && seen && this.dot.state === 'weak', () => this.line('Dot', 'It’s all right. You need yours for the way out.'));
    }
    if (r === 4) {
      once('levers', t > .6 && seen, () => this.dot.state === 'with' ? this.line('Pip', 'Two levers! Dot, take that one. Keep them busy!') : this.line('Pip', 'Two levers and one of me. This will take a while. Keep them busy!'));
      for (; this.waves < WAVES.length && t > WAVES[this.waves][0] && this.lift < 1; this.waves++) { if (this.alive.length >= 6) break; const [, kind, x, z] = WAVES[this.waves]; this.spawn(kind, { x, z }, `lift-${this.waves}`); }
      if (t > 1) this.lift = Math.min(this.lift + this.dt / (this.dot.state === 'with' ? R.liftFast : R.liftSlow), 1);
      once('ready', this.lift === 1, () => { this.say('lift'); this.line('Pip', 'It’s here! Get on, get on!'); });
      if (this.lift === 1 && flat(this.p, SPOTS.lift) < 1.9) { this.done = true; this.enemies.forEach(e => { if (!e.dead) e.go('dead'); }); this.say('won'); }
    }
    const next = ROOMS[r + 1]; if (next && this.p.z < next.from - .7) this.enter(r + 1);
  }
  get goal() {
    const r = this.room, light = this.p.form === 'light'; if (this.done || this.dead) return '';
    if (r === 0) return this.pip.state === 'near' ? 'Step off the belt' : !this.told.foe ? 'Eat the loose type to grow' : this.alive.length ? 'Break the Sweeper' : 'Go after Pip';
    if (r === 1) return this.p.z < GAP.z0 ? 'Go after Pip' : this.jam.open ? 'Through the hole' : light ? 'Slip through the narrow gap, or grow and smash the cracked block' : 'Too wide for the gap. Smash the cracked block, or shed some body';
    if (r === 2) { const s = this.ledger.sockets.cage; return this.pip.state === 'with' ? 'Take Pip out' : s.held < s.need ? `Lend the tray ${s.need - s.held} piece${s.need - s.held > 1 ? 's' : ''} of yourself` : 'Keep the Sweepers off the tray'; }
    if (r === 3) return this.dot.state === 'weak' ? 'Help Dot walk, or go on without her' : 'Get them both to the lift';
    return this.lift < 1 ? 'Stay alive until the lift comes' : 'Get on the lift';
  }

  // ───────── one step ─────────
  /** input: x, z (direction), attack, dash, call (pressed), shed (held), act (held) */
  step(dt, input) {
    if (dt <= 0) return; this.dt = dt; this.vitals.update(dt); if (this.dead) { this.robots(dt); this.pieces(dt); return; }
    if (!this.done) { this.t += dt; this.stats.time += dt; this.stats.forms[this.p.form] += dt; }
    this.move(dt, this.done ? { x: 0, z: 0 } : input); if (!this.done) { this.shed(dt, input); this.act(dt, input); }
    this.pieces(dt); this.shape(); if (!this.done) this.robots(dt); this.people(dt); if (!this.done && !this.dead) this.script();
  }
  aim(range) {                                         // turn toward whoever you most likely meant
    const p = this.p; let best = null, score = Infinity;
    for (const e of this.alive) { const d = flat(e.pos, p) - e.radius, off = Math.abs(wrap(Math.atan2(e.pos.x - p.x, e.pos.z - p.z) - p.yaw)); if (d > range || (off > 1.3 && d > 1.3) || !sees(p, e.pos, this.boxes)) continue; const s = d + off * 2; if (s < score) { score = s; best = e; } }
    if (best) p.yaw = Math.atan2(best.pos.x - p.x, best.pos.z - p.z); return best;
  }
  move(dt, i) {
    const p = this.p, f = this.form, n = Math.hypot(i.x, i.z), ix = n > .1 ? i.x / Math.max(n, 1) : 0, iz = n > .1 ? i.z / Math.max(n, 1) : 0;
    if (i.dash && this.dash.wait === 0) { this.dash.rules = { ...DASH, cooldown: 1.1, distance: DASH.distance * f.dash }; if (this.dash.start({ x: ix, z: iz }, p.yaw)) { p.yaw = Math.atan2(this.dash.dir.x, this.dash.dir.z); p.swing = -1; this.say('dash'); } }
    p.want = i.attack ? R.buffer : Math.max(p.want - dt, 0);
    if (p.want > 0 && p.swing < 0 && !this.dash.active) { p.want = 0; this.aim(2.2); p.swing = 0; p.dur = R.swing * f.swing; p.hitAs = p.form; p.cut = 1 - p.cut; p.struck = []; p.whoosh = false; }
    if (n > .1 && !this.dash.active && p.swing < 0) p.yaw = wrap(p.yaw + wrap(Math.atan2(ix, iz) - p.yaw) * (1 - Math.exp(-R.turn * dt)));
    const dashing = this.dash.active, leap = this.dash.update(dt), slow = p.swing >= 0 ? .55 : 1, k = 1 - Math.exp(-R.accel * dt);
    p.vx += (ix * R.speed * f.speed * slow - p.vx) * k; p.vz += (iz * R.speed * f.speed * slow - p.vz) * k;
    let dx = (p.vx + p.kx) * dt, dz = (p.vz + p.kz) * dt; const e = Math.exp(-8 * dt); p.kx *= e; p.kz *= e;
    this.pulled = null;
    if (dashing) { dx = this.dash.dir.x * leap; dz = this.dash.dir.z * leap; p.vx = this.dash.dir.x * R.speed * f.speed; p.vz = this.dash.dir.z * R.speed * f.speed; }
    else for (const m of this.enemies) if (m.pulling && m.sight && !m.dead) { const d = flat(m.pos, p) || 1, v = MAGNET.force * f.pull; this.pulled = m; if (d > 1) { dx += (m.pos.x - p.x) / d * v * dt; dz += (m.pos.z - p.z) / d * v * dt; } }
    if (p.swing >= 0) { const q = p.swing / p.dur; if (q < .5) { dx += Math.sin(p.yaw) * 1.5 * dt; dz += Math.cos(p.yaw) * 1.5 * dt; } }
    const steps = Math.ceil(Math.max(Math.hypot(dx, dz) / .12, 1)), wasX = p.x, wasZ = p.z;
    for (let s = 0; s < steps; s++) step(p, dx / steps, dz / steps, f.radius, this.boxes);
    if (!dashing) for (const m of this.alive) { if (m.state === 'form') continue; const d = flat(m.pos, p), r = m.radius + f.radius * .8; if (d < r && d > 1e-4) { const q = m.kind === 'crusher' ? 1 : .5; step(p, (p.x - m.pos.x) / d * (r - d) * q, (p.z - m.pos.z) / d * (r - d) * q, f.radius, this.boxes); m.pos.x -= (p.x - m.pos.x) / d * (r - d) * (1 - q); m.pos.z -= (p.z - m.pos.z) / d * (r - d) * (1 - q); } }
    p.speed = Math.hypot(p.x - wasX, p.z - wasZ) / dt; this.swing(dt);
  }
  swing(dt) {
    const p = this.p; if (p.swing < 0) return; p.swing += dt; const q = p.swing / p.dur, f = FORMS[p.hitAs], heavy = p.hitAs === 'heavy';
    if (q > .2 && !p.whoosh) { p.whoosh = true; this.say('swing', { heavy }); }
    if (q >= R.hitFrom && q - dt / p.dur <= R.hitTo) {
      for (const e of this.alive) if (!p.struck.includes(e.key) && inArc(p, p.yaw, e.pos, f.reach, heavy ? 1.45 : R.arc, e.radius)) { p.struck.push(e.key); this.strike(e, f.damage, p, f.power, 'hit'); }
      const j = this.jam; if (!j.open && !p.struck.includes('jam')) { const at = { x: clamp(p.x, j.x0, j.x1), z: clamp(p.z, j.z0, j.z1) };
        if (flat(at, p) < f.reach && inArc(p, p.yaw, at, f.reach, 1.3)) { p.struck.push('jam'); this.jamLeft -= heavy ? 3 : f.damage; this.say('chip', { at, heavy }); if (this.jamLeft <= 1e-6) { j.open = true; this.stats.breaks++; this.say('broke', { at: { x: 3.5, z: -17.8 } }); } } }
      if (heavy && !p.struck.includes('slam')) { p.struck.push('slam'); this.say('slam', { at: { x: p.x + Math.sin(p.yaw) * 1.3, z: p.z + Math.cos(p.yaw) * 1.3 }, mine: true }); }
    }
    if (p.swing >= p.dur) p.swing = -1;
  }
  strike(e, damage, from, power, how) {
    if (!e.hurt(damage, from, power)) return false; this.say(e.dead ? 'kill' : 'hit', { at: { ...e.pos }, from: { x: from.x, z: from.z }, kind: e.kind, how, power, key: e.key });
    if (e.dead && e.drop) this.ledger.mint(`drop-${this.room}-${e.key}`, e.drop, e.pos); return true;
  }

  // ───────── matter ─────────
  shed(dt, i) {
    const p = this.p, L = this.ledger; p.rest = Math.max(p.rest - dt, 0);
    if (i.shed && p.rest === 0) {
      if (L.spare < 1) { if (!p.empty) this.say('empty'); p.empty = true; }
      else { this.aim(9); const s = Math.sin(p.yaw), c = Math.cos(p.yaw); p.rest = R.throwRest;
        L.detach({ x: p.x, y: .8, z: p.z }, { state: 'fly', dx: s, dz: c, gone: 0, struck: [] }); this.stats.throws++; this.stats.firstThrow ||= this.stats.time; if (this.alive.length) this.stats.pressured++; this.say('throw', { at: { ...p } }); }
    } else if (!i.shed) p.empty = false;
    if (i.call) { let room = L.room, n = 0; for (const q of L.pieces) if (q.mine && room > 0 && q.state !== 'back' && flat(q, p) < R.call) { q.state = 'back'; q.struck = []; q.v = 5; room -= q.units; n++; } if (n) { this.stats.calls++; this.say('call'); } }
  }
  pieces(dt) {
    const p = this.p, L = this.ledger; this.fullFor = Math.max(this.fullFor - dt, 0);
    for (const q of [...L.pieces]) {
      q.age += dt; const before = { x: q.x, z: q.z };
      if (q.state === 'fly') {
        const pull = this.enemies.find(m => m.pulling && !m.dead && flat(m.pos, q) < 6) ?? (q.to && !q.to.dead ? q.to : null);
        if (pull) { const d = flat(pull.pos, q) || 1, k = 1 - Math.exp(-14 * dt); q.dx += ((pull.pos.x - q.x) / d - q.dx) * k; q.dz += ((pull.pos.z - q.z) / d - q.dz) * k; }
        const go = (q.to ? 9 : R.throwSpeed) * dt; q.gone += go;
        for (let s = 0, n = Math.ceil(go / .12); s < n; s++) { q.x += q.dx * go / n; q.z += q.dz * go / n; const x = q.x, z = q.z; pushOut(q, .16, this.boxes); if (Math.hypot(q.x - x, q.z - z) > 1e-4) { this.land(q); break; } }
        if (q.state === 'fly' && !q.to) for (const e of this.alive) if (!q.struck.includes(e.key) && flat(e.pos, q) < e.radius + .35) {
          q.struck.push(e.key); const jam = e.pulling; this.strike(e, R.throwHurt, before, 1, 'throw'); if (jam && !e.dead) { e.choke(); this.say('choke', { at: { ...e.pos } }); } this.land(q); break; }
        if (q.state === 'fly' && (q.gone > (q.to ? 14 : R.throwRange) || (q.to && flat(q.to.pos, q) < .7))) this.land(q);
      } else if (q.state === 'back' || q.state === 'come') {
        if (!L.room) { q.state = 'rest'; continue; }
        const d = flat(q, p) || 1e-3; q.v = Math.min((q.v ?? 3) + 45 * dt, R.callSpeed); const go = Math.min(q.v * dt, d); q.x += (p.x - q.x) / d * go; q.z += (p.z - q.z) / d * go; q.y += (.8 - q.y) * (1 - Math.exp(-10 * dt));
        if (q.state === 'back') for (const e of this.alive) if (!q.struck.includes(e.key) && flat(e.pos, q) < e.radius + .3) { q.struck.push(e.key); this.strike(e, R.callHurt, before, 1, 'call'); }
        if (d < this.form.radius + .2 && !this.dead) { const at = { x: q.x, y: q.y, z: q.z }, n = L.absorb(q); if (n) this.say('absorb', { at, n }); if (L.pieces.includes(q)) q.state = 'rest'; }
      } else { q.y += (.12 - q.y) * (1 - Math.exp(-12 * dt)); if (!q.mine && q.age > .4 && flat(q, p) < 1.25 + this.form.radius && !this.dead) { if (L.room) q.state = 'come'; else if (this.fullFor === 0) { this.fullFor = 3; this.say('full'); } } }
    }
  }
  land(q) { q.state = 'rest'; q.age = 0; q.to = null; this.say('land', { at: { x: q.x, z: q.z } }); }
  /** Shrinking is instant. Growing waits until there is space, so nobody ends up inside a wall. */
  shape() {
    const p = this.p, want = formOf(this.mass); if (want === p.form) return; const grow = FORMS[want].radius > this.form.radius;
    if (grow && !fits(p, FORMS[want].radius, this.boxes)) { const q = pushOut({ x: p.x, z: p.z }, FORMS[want].radius, this.boxes); if (flat(p, q) > .32 || !fits(q, FORMS[want].radius, this.boxes)) return; p.x = q.x; p.z = q.z; }
    p.form = want; this.say('form', { form: want, grow });
  }
  act(dt, i) {
    const p = this.p, L = this.ledger; let near = null;
    if (this.room === 2 && this.pip.state === 'caged' && L.sockets.cage.held < L.sockets.cage.need && flat(p, SPOTS.socket) < 1.9) near = { id: 'socket', time: R.lend, at: SPOTS.socket, text: L.spare ? 'Hold E to lend 1 piece. You get it back' : 'You have nothing to spare. Find loose type, or press R' };
    if (this.room === 3 && this.dot.state === 'weak' && flat(p, SPOTS.dot) < 1.9) near = { id: 'dot', time: R.giveTime, at: SPOTS.dot, text: L.spare >= R.dotNeeds ? `Hold E to give Dot ${R.dotNeeds} pieces. You will not get them back` : `Dot needs ${R.dotNeeds} pieces, and you must keep your core. You have ${L.spare} to spare` };
    if (near?.id !== this.near?.id) this.hold = 0; this.near = near; if (!near) return;
    const can = near.id === 'socket' ? L.spare > 0 : L.spare >= R.dotNeeds;
    if (!i.act || !can) { this.hold = Math.max(this.hold - dt * 3, 0); return; }
    this.hold += dt; if (this.hold < near.time) return; this.hold = 0;
    if (near.id === 'socket' && L.deposit('cage')) { this.stats.firstLend ||= this.stats.time; this.say('lend', { from: { ...p }, at: near.at, n: 1 }); }
    if (near.id === 'dot' && L.give(R.dotNeeds)) { this.dot = { state: 'with', units: R.dotNeeds, x: SPOTS.dot.x, z: SPOTS.dot.z }; this.say('gave', { from: { ...p }, at: near.at }); this.line('Dot', 'Oh. Oh, I have feet.'); }
  }

  // ───────── everyone else ─────────
  hurt(damage, from) {
    if (this.dash.untouchable || this.done || !this.vitals.hurt(damage * (this.gentle ? .5 : 1))) return false; const p = this.p, d = flat(p, from) || 1, k = this.p.form === 'heavy' ? 2.5 : 6; p.kx = (p.x - from.x) / d * k; p.kz = (p.z - from.z) / d * k; this.stats.hits++; this.say(this.dead ? 'died' : 'hurt', { at: { ...p } }); return true;
  }
  robots(dt) {
    const p = this.p, s = this.ledger.sockets.cage, tray = { ...SPOTS.socket }; let busy = this.alive.filter(e => e.state === 'windup' || e.state === 'strike').length;
    for (const e of this.enemies) {
      if (e.dead) { e.t += dt; continue; } const was = { ...e.pos }, collide = q => pushOut(q, e.radius, this.boxes);
      if (e.kind === 'magnet') {
        const ev = e.update(dt, p, { alive: !this.dead, boxes: this.boxes, collide }); if (ev === 'warn' || ev === 'pull') this.say(ev === 'warn' ? 'hum' : 'pull', { at: { ...e.pos } });
        if (ev === 'take') this.steal(e); if (e.pulling && e.sight && flat(e.pos, p) < e.radius + this.form.radius + .35 && this.hurt(KINDS.magnet.damage, e.pos)) this.steal(e);
      } else {
        const tries = e.wants === 'socket' && this.room === 2 && s.held > 0 && this.pip.state === 'caged' && flat(e.pos, p) > 1.8, target = tries ? tray : p, state = e.state;
        const free = busy < (this.room === 4 ? 3 : R.attackers) || state !== 'chase', ev = e.update(dt, target, { targetAlive: !this.dead || tries, mayAttack: free, collide, obstacles: this.around });
        if (state !== 'windup' && e.state === 'windup') { busy++; e.at = tries ? 'tray' : 'you'; this.say('warn', { at: { ...e.pos }, kind: e.kind }); }
        if (state === 'windup' && e.state === 'strike') this.say('strike', { at: { ...e.pos }, kind: e.kind });
        if (state === 'strike' && e.state === 'recover' && e.kind === 'crusher') this.say('slam', { at: { x: e.pos.x + Math.sin(e.yaw) * 1.5, z: e.pos.z + Math.cos(e.yaw) * 1.5 } });
        if (ev === 'strike') { if (e.at === 'tray') { if (this.ledger.eject('cage', 1, { ...tray, y: .7 }, { state: 'fly', dx: Math.sin(e.yaw + .5), dz: Math.cos(e.yaw + .5), gone: 4.5, struck: [e.key] }).length) this.say('knocked', { at: tray }); } else this.hurt(KINDS[e.kind].damage, e.pos); }
      }
      e.moved += (flat(was, e.pos) / dt - e.moved) * (1 - Math.exp(-10 * dt));
    }
    const live = this.alive; for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) { const A = live[a], B = live[b], d = flat(A.pos, B.pos) || 1e-3, r = A.radius + B.radius + .1; if (d < r) { const k = (r - d) / d / 2, x = (B.pos.x - A.pos.x) * k, z = (B.pos.z - A.pos.z) * k; A.pos.x -= x; A.pos.z -= z; B.pos.x += x; B.pos.z += z; pushOut(A.pos, A.radius, this.boxes); pushOut(B.pos, B.radius, this.boxes); } }
    for (const e of live) { if (fits(e.pos, e.radius - .02, this.boxes)) e.safe = { ...e.pos }; else if (e.safe) e.pos = { ...e.safe }; }
    this.enemies = this.enemies.filter(e => !e.dead || e.t < 1.2);
  }
  get around() { return this.posts ??= this.boxes.filter(b => b.kind === 'pillar' || b.kind === 'crate').map(b => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, r: 1.35 })); }
  steal(m) { const q = this.ledger.detach({ x: this.p.x, y: .9, z: this.p.z }, { state: 'fly', dx: 0, dz: 0, gone: 0, struck: [], to: m }); if (q) this.say('stolen', { at: { ...this.p } }); }
  people(dt) {
    const p = this.p, pip = this.pip, dot = this.dot, L = this.ledger, last = this.trail[0];
    if (!last || flat(last, p) > .15) { this.trail.unshift({ x: p.x, z: p.z }); this.trail.length = Math.min(this.trail.length, 40); }
    if (pip.state === 'taken') { pip.t += dt; if (pip.t > 3) pip.state = 'caged'; }
    if (pip.state === 'caged' && this.room === 2) {
      const s = L.sockets.cage; if (s.held >= s.need) pip.free = Math.min(pip.free + dt / R.release, 1);
      if (pip.free === 1) { Object.assign(pip, { state: 'with', x: SPOTS.cage.x, z: SPOTS.cage.z }); this.doors[2].open = true; for (const q of L.eject('cage', 9, { ...SPOTS.socket, y: .7 }, { state: 'back', struck: [], v: 4 })) q.v = 4; this.say('freed', { at: SPOTS.cage }); this.line('Pip', 'You could have left me there. ...Thank you.'); }
    }
    const walk = (who, slot) => { if (who.state !== 'with') return; const lever = this.room === 4 && this.t > .4 ? SPOTS.levers[slot] : null, to = this.done ? { x: SPOTS.lift.x + (slot ? .9 : -.9), z: SPOTS.lift.z + .5 } : lever ? { x: lever.x, z: lever.z + .8 } : this.trail[Math.min(8 + slot * 6, this.trail.length - 1)] ?? p;
      const d = flat(who, to); who.moving = d > .15; if (who.moving) { const v = Math.min(Math.max(d * 2.5, 2.4), 6.5) * dt, k = Math.min(v / d, 1); who.yaw = Math.atan2(to.x - who.x, to.z - who.z); who.x += (to.x - who.x) * k; who.z += (to.z - who.z) * k; } else who.yaw = lever ? Math.PI : Math.atan2(p.x - who.x, p.z - who.z); who.pulling = !!lever && d < .3 && this.lift < 1; };
    walk(pip, 0); walk(dot, 1);
    if (this.room === 4 && this.t < .1) for (const w of [pip, dot]) if (w.state === 'with') { w.x = clamp(w.x, -1.2, 1.2); }
  }
}
