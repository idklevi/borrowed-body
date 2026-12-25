// Every rule of the game, with no rendering, so it runs under `node --test`.
import { Dash, DASH } from './dash.js';
import { Vitals, inArc, wrap } from './enemyBrain.js';
import { FORMS, formOf } from './forms.js';
import { Ledger } from './matter.js';
import { fits, pushOut, sees, step } from './walls.js';
import { KINDS, MAGNET, makeEnemy } from './enemies.js';
import { BELT, GAP, PADDLE, PRESS, ROOMS, SPOTS, TRAYS, makeWalls } from './level.js';
import { goal2, near2, script2, setup2, use2 } from './chapter2.js';
import { SCENES } from './campaign.js';
import { LATER } from './chapters/index.js';
import { R, clamp, flat, over } from './kit.js';
import { newStory, rescue } from './story.js';

export { R, flat, clamp, over };
const CHAPTER2 = { setup: setup2, script: script2, near: near2, use: use2, goal: goal2 };
// What arrives while the lift comes down: how far down it is, what, where from, and whether it goes for a tray
const WAVES = [[.03, 'sweeper', -11.5, -74.5, 'tray'], [.06, 'sweeper', 7.5, -74.5, 'tray'], [.38, 'crusher', -2, -74.5], [.55, 'sweeper', -11.5, -74.5, 'tray'], [.72, 'sweeper', 7.5, -74.5]];

export class Game {
  constructor(seed = 7) { this.seed = seed; this.gentle = false; this.reset(); }
  random() { this.rng = (this.rng * 16807) % 2147483647; return this.rng / 2147483647; }
  reset() {
    this.rng = this.seed; this.events = []; this.load(1); this.met = {}; this.ledger = new Ledger(2); this.vitals = new Vitals(R.health, R.safe); this.dash = new Dash({ ...DASH });
    this.pip = { state: 'near' }; this.friends = {}; this.story = newStory(); this.done = false; this.gate = false; this.enemies = []; this.jamLeft = R.jam; this.warned = this.chippedOnce = false;
    this.stats = { time: 0, retries: 0, throws: 0, pressured: 0, calls: 0, breaks: 0, squeezed: false, firstLend: 0, firstThrow: 0, hits: 0, forms: { light: 0, balanced: 0, heavy: 0 } };
    this.p = { ...ROOMS[0].spawn, vx: 0, vz: 0, kx: 0, kz: 0, yaw: Math.PI, form: 'light', swing: -1, dur: 1, cut: 0, want: 0, rest: 0 };
    this.enter(0);
  }
  load(chapter) { Object.assign(this, makeWalls(chapter)); this.chapter = chapter; this.C = chapter === 2 ? CHAPTER2 : LATER[chapter] ?? null; this.flight = this.posts = null; }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  line(who, text) { this.say('line', { who, text }); }
  get form() { return FORMS[this.p.form]; }
  get mass() { return this.ledger.body; }
  get dead() { return this.vitals.dead; }
  get alive() { return this.enemies.filter(e => !e.dead); }

  // ───────── scenes ─────────
  get scene() { return SCENES[this.room]; }
  enter(i) {
    const had = this.ledger.lost; this.ledger.leave(); this.room = i; this.vitals.reset(); this.enemies = []; if (i > 0) rescue(this.story, 'Pip');
    this.saved = this.snapshot(); this.setup(); this.say('enter', { room: i, lost: this.ledger.lost - had });
  }
  snapshot() { return structuredClone({ room: this.room, ledger: this.ledger.save(), story: this.story, stats: this.stats, jamLeft: this.jamLeft, jam: this.jam.open ?? false }); }
  restore(s) {
    this.room = s.room; if (this.chapter !== ROOMS[s.room].chapter) this.load(ROOMS[s.room].chapter); this.ledger = Ledger.load(s.ledger); this.story = { ...newStory(), ...structuredClone(s.story) }; this.jamLeft = s.jamLeft; if (this.jam.kind) this.jam.open = s.jam; this.pip = { state: s.room ? 'with' : 'near' };
    this.vitals.reset(); this.dash.reset(); this.enemies = []; this.place(); this.setup();
  }
  place() { Object.assign(this.p, ROOMS[this.room].spawn, { vx: 0, vz: 0, kx: 0, kz: 0, yaw: Math.PI, swing: -1, form: formOf(this.ledger.body) }); }
  /** Is there another chapter to walk into? */
  get more() { return !!SCENES[this.room + 1]?.built; }
  /** Go on to the next chapter with the body and the friends you have. */
  advance() { const i = this.room + 1; this.load(ROOMS[i].chapter); this.done = false; this.jamLeft = R.jam; this.ledger.leave(); this.room = i; this.place(); this.enter(i); }
  /** Begin at a later scene, with an ordinary body. */
  startAt(i, body = 5, all = true) {
    this.reset(); this.ledger = new Ledger(body); for (const s of SCENES.slice(0, i)) { for (const who of s.rescues) rescue(this.story, who); if (all) { for (const k of s.sets) this.story[k] = true; for (const id in s.spare) this.ledger.bank(id, s.spare[id]); } }
    if (i < 6) this.ledger = new Ledger(body);                    // Chapter 2 on its own starts with nothing set aside
    this.room = i - 1; this.events = []; this.advance(); }
  /** Put the scene back exactly as it was when you walked in. */
  retry() { if (this.done) return; this.stats.retries++; this.restore(this.saved); this.say('retry'); }
  /** Carry on from a save. */
  resume(s) { this.reset(); this.stats = structuredClone(s.stats); this.restore(s); this.saved = this.snapshot(); this.events = []; this.say('enter', { room: s.room, lost: 0 }); }
  setup() {
    this.t = 0; this.near = null; this.hold = 0; this.lift = 0; this.waves = 0; this.fullFor = 0; this.trail = []; this.told = {}; this.rng = this.seed + this.room * 101; this.batted = {}; this.captive = null; this.shut = false; this.closed = {}; this.targets = []; this.marks = {}; this.zones = []; this.cast = {}; this.ride = 0; this.cue = this.air = this.shot = null; this.friends = {}; this.gate = false; for (const id in this.spans) this.spans[id].open = false;
    this.doors.forEach((d, i) => { d.open = i === 0 && this.room === 0; });
    const L = this.ledger, c = this.scene.caches, r = this.room; for (const id in this.scene.trays) L.addSocket(id, this.scene.trays[id]);
    if (r === 0) L.mint('S01_cache', c.S01_cache, { x: 6.6, z: -6 });
    if (r === 1) { L.mint('S02_cache', c.S02_cache, { x: 7.8, z: -35 }); this.spawn('sweeper', { x: -5.5, z: -21.5 }, 'S02_first'); }
    if (r === 2) L.mint('S03_cache', c.S03_cache, { x: 7, z: -60.4 });
    if (r) Object.assign(this.pip, { state: 'with', x: this.p.x + .9, z: this.p.z + .9, goals: null });
    this.C?.setup(this);
  }
  spawn(kind, at, id) { const e = makeEnemy(kind, { ...at, drop: this.scene.drops[id] ?? 0, tough: this.chapter > 1 }, id); this.enemies.push(e); this.say('spawn', { at: { ...e.pos }, kind }); return e; }
  tray(id) { return this.ledger.sockets[id]; }
  full(id) { const s = this.tray(id); return !!s && s.held >= s.need; }
  /** Trays of this scene that can be used right now. */
  get trays() { return this.done || this.shut || (this.room === 0 && !this.told.fallen) || this.room === 2 && this.lift === 1 ? [] : Object.keys(this.scene.trays).filter(id => !this.closed[id]).map(id => ({ id, ...TRAYS[id], ...this.tray(id) })); }
  script() {
    const t = this.t, p = this.p, r = this.room, once = (k, when, f) => { if (when && !this.told[k]) { this.told[k] = t || 1e-3; f(); } }, first = this.stats.retries === 0 || !this.met?.[r]; if (t > 6) (this.met ??= {})[r] = true;
    if (r === 0) {
      const door = this.doors[0]; once('hi', t > .5, () => this.line('Pip', 'Oh. Good. You’re alive too.'));
      once('foe', (!over(p, BELT) && t > 1.5) || p.z < 0 || t > 14, () => { this.pip = { state: 'with', ...SPOTS.pip }; this.spawn('sweeper', { x: 4, z: -4.5 }, 'S01_sweeper'); });
      once('fallen', this.told.foe, () => { door.open = false; this.say('slammed', { at: { x: 5, z: -10.7 } }); });
      once('new', p.form !== 'light', () => this.line('Pip', 'That’s new.'));
      const held = this.full('S01_shutter'), past = p.z < -11.6; if (this.told.fallen && !this.told.past) door.open = held || (door.open && over(p, door, .7));
      once('beaten', this.told.foe && !this.alive.length, () => this.line('Pip', 'The shutter only stays up while something heavy sits in that tray.'));
      once('held', held, () => { this.say('door', { at: { x: 5, z: -10.7 } }); this.pip.goals = [{ x: 5, z: -8.8 }, { x: 5.6, z: -13.6 }]; });
      once('past', past, () => { this.sendBack('S01_shutter'); door.open = false; this.say('slammed', { at: { x: 5, z: -10.7 } }); this.line('Pip', 'You could have left me there.'); this.pip.goals = null; if (this.pip.z > -11.6) Object.assign(this.pip, { x: 5.6, z: -13 }); });
    }
    if (r === 1) {
      const on = q => over(q, this.bridge, .5), held = this.full('S02_catcher'), was = this.bridge.open; this.bridge.open = held || (this.bridge.open && (on(p) || on(this.pip) || this.enemies.some(e => on(e.pos)) || (p.z < this.bridge.z0 && this.pip.z > this.bridge.z0)));
      if (was !== this.bridge.open) this.say('bridge', { out: this.bridge.open, at: { x: -4.5, z: -28.5 } });
      once('chute', t > 1 && first, () => this.line('Pip', 'They put us in the reject chute because we don’t match the mould.'));
      once('mould', this.told.over && first, () => this.line('Pip', 'I’m not planning to match it.'));
      once('over', p.z < -31.6, () => { this.spawn('sweeper', { x: -9.5, z: -40 }, 'S02_sweeper'); this.spawn('sweeper', { x: 7, z: -41 }, 'S02_last'); });
      once('boss', this.told.over && (p.z < -41.4 || this.alive.length === 0) && !this.jam.open, () => this.spawn('crusher', { x: 4.5, z: -41.8 }, 'S02_crusher'));
      const past = p.z < GAP.z0 - .35; this.doors[1].open = past || !!this.told.past; once('past', past, () => { this.say('door', { at: { x: -5, z: -50.7 } }); if (!this.jam.open) { this.stats.squeezed = true; this.say('squeezed'); } });
    }
    if (r === 2) {
      const ids = ['S03_left', 'S03_right'], both = ids.every(id => this.full(id));
      once('see', t > .8, () => { this.pip.goals = [SPOTS.ledge]; if (first) this.line('Pip', 'The lift’s stuck. Don’t tell me you can fix that too.'); });
      once('start', ids.some(id => this.tray(id).held), () => { if (first) this.line('Pip', 'It moved! It wants both trays.'); });
      if (both && this.lift < 1) this.lift = Math.min(this.lift + this.dt / R.lift, 1);
      for (; this.waves < WAVES.length && this.lift > WAVES[this.waves][0] && this.lift < 1; this.waves++) { const [, kind, x, z, wants] = WAVES[this.waves]; this.spawn(kind, { x, z, wants }, `S03_${this.waves}`); }
      once('ready', this.lift === 1, () => { this.dock.open = true; this.say('lift', { at: SPOTS.lift }); this.enemies.forEach(e => { if (!e.dead) e.go('dead'); }); this.line('Pip', 'It’s here! Get on, get on!'); this.pip.goals = [{ x: -2, z: -75 }, { x: -3.2, z: -77.6 }]; ids.forEach(id => this.sendBack(id)); });
      if (this.gate && !this.done) { this.ledger.leave(); this.done = true; this.say('won'); this.line('Pip', 'So... which way is out?'); }
    }
    if (this.C) return this.C.script(this, once, first) ?? this.walkOn();
    this.walkOn();
  }
  walkOn() {
    const r = this.room, p = this.p, next = ROOMS[r + 1]; if (next?.chapter === this.chapter && p.z < next.from - .5 && !this.ledger.pieces.some(q => q.state === 'back')) this.enter(r + 1);
  }
  /** Lent pieces fly home. */
  sendBack(id) { for (const q of this.ledger.eject(id, 9, { ...TRAYS[id], y: .7 }, { state: 'back', struck: [], v: 4 })) q.v = 4; }
  get goal() {
    const r = this.room, p = this.p; if (this.done || this.dead) return '';
    if (r === 0) return !this.told.foe ? 'Step off the belt' : this.alive.length ? 'Break the Sweeper' : this.ledger.spare < 1 ? 'Eat the loose type to grow' : !this.full('S01_shutter') && !this.told.past ? 'Lend the tray 1 piece to hold the shutter up' : 'Get Pip to the service lift';
    if (r === 1) return p.z > this.bridge.z0 ? (this.bridge.open ? 'Cross the bridge' : 'Throw a piece into the far tray to push the bridge out') : p.z < GAP.z0 ? 'Get Pip to the service lift' : this.jam.open ? 'Through the hole' : p.form === 'light' ? 'Slip through the narrow gap, or smash the cracked block' : 'Smash the cracked block, or shed pieces and take the narrow gap';
    if (this.C) return this.C.goal(this);
    if (this.lift === 1) return 'Get on the lift with Pip'; const n = 2 - this.tray('S03_left').held - this.tray('S03_right').held; return n === 2 ? 'Lend a piece to both trays to bring the lift down' : n ? 'The lift stopped. Fill the empty tray' : 'Keep them off the trays';
  }

  // ───────── one step ─────────
  /** input: x, z (direction), attack, dash, call (pressed), shed (held), act (held) */
  step(dt, input) {
    if (dt <= 0) return; this.dt = dt; this.vitals.update(dt); if (this.dead) { this.robots(dt); this.pieces(dt); return; } if (!this.done) this.machines(dt);
    if (!this.done) { this.t += dt; this.stats.time += dt; this.stats.forms[this.p.form] += dt; }
    this.move(dt, this.done ? { x: 0, z: 0 } : input); if (!this.done) { this.shed(dt, input); this.act(dt, input); }
    this.pieces(dt); this.shape(); if (!this.done) this.robots(dt); this.people(dt); if (!this.done && !this.dead) this.script();
  }
  aim(range) {                                         // turn toward whoever you most likely meant
    const p = this.p; let best = null, score = Infinity;
    for (const e of this.alive) { const d = flat(e.pos, p) - e.radius, off = Math.abs(wrap(Math.atan2(e.pos.x - p.x, e.pos.z - p.z) - p.yaw)); if (d > range || (off > 1.3 && d > 1.3) || !sees(p, e.pos, this.boxes)) continue; const s = d + off * 2; if (s < score) { score = s; best = e; } }
    if (!best) for (const t of this.targets) { const d = flat(t, p) - t.radius, off = Math.abs(wrap(Math.atan2(t.x - p.x, t.z - p.z) - p.yaw)); if (!t.broken && t.open && d < range && off < 1.3 && d + off * 2 < score) { score = d + off * 2; best = { pos: t }; } }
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
    if (!dashing && !this.done) { dz += this.carried(p) * dt; const w = this.C?.drift?.(this, p); if (w) { dx += w.x * dt; dz += w.z * dt; } }
    if (p.swing >= 0) { const q = p.swing / p.dur; if (q < .5) { dx += Math.sin(p.yaw) * 1.5 * dt; dz += Math.cos(p.yaw) * 1.5 * dt; } }
    const steps = Math.ceil(Math.max(Math.hypot(dx, dz) / .12, 1)), wasX = p.x, wasZ = p.z;
    for (let s = 0; s < steps; s++) step(p, dx / steps, dz / steps, f.radius, this.boxes);
    if (!dashing) for (const m of this.alive) { if (m.state === 'form') continue; const d = flat(m.pos, p), r = m.radius + f.radius * .8; if (d < r && d > 1e-4) { const q = m.kind === 'crusher' ? 1 : .5; step(p, (p.x - m.pos.x) / d * (r - d) * q, (p.z - m.pos.z) / d * (r - d) * q, f.radius, this.boxes); m.pos.x -= (p.x - m.pos.x) / d * (r - d) * (1 - q); m.pos.z -= (p.z - m.pos.z) / d * (r - d) * (1 - q); } }
    p.speed = Math.hypot(p.x - wasX, p.z - wasZ) / dt; this.swing(dt);
  }
  // ───────── parts any chapter can use ─────────
  /** Something that can be struck: a latch, a clamp, a node. at: id, x, z, radius, hp, open (false means armoured), down(g) runs once when it breaks. */
  target(o) { const t = { radius: .6, hp: 3, open: true, broken: false, hit: -9, ...o }; t.max = t.hp; this.targets.push(t); return t; }
  hitTarget(t, damage, power, how) {
    if (t.broken) return false; t.hit = this.t; if (!t.open) { this.say('clang', { at: { x: t.x, z: t.z }, id: t.id }); return false; }
    t.hp -= damage; t.broken = t.hp <= 1e-6; this.say(t.broken ? 'broken' : 'chip2', { at: { x: t.x, z: t.z }, id: t.id, left: Math.max(t.hp / t.max, 0), heavy: power > 1, how }); if (t.broken) t.down?.(this, t); return true;
  }
  /** Someone small who follows you. */
  addFriend(who, at) { return this.friends[who] = { state: 'with', x: at.x, z: at.z, yaw: 0, goals: null }; }
  get party() { return [this.pip, ...Object.values(this.friends)].filter(f => f.state === 'with'); }
  /** Walk everyone who follows you along a path, spread out. They wait at the end until goals is set to null. */
  send(...path) { this.party.forEach((f, i) => { f.goals = path.map(q => ({ x: q.x + (i - 1) * .9, z: q.z + (i % 2) * .8 })); }); }
  /** Someone who does not follow you: Mara, Gauge, a worker. Give goals to make them walk. look: 'you', or a yaw. */
  actor(who, o) { return this.cast[who] = { x: 0, z: 0, y: 0, yaw: 0, goals: [], look: 'you', pose: null, moving: false, speed: 2.4, ...o }; }
  /** Run the tug of war for this.captive. Returns true while it is being lost. Every hit on a latched Collector loosens it. */
  guard(dt) {
    const c = this.captive; if (!c || c.open) return false;
    if (c.grab < 1) c.grab = c.held ? Math.min(c.grab + dt / (c.time ?? R.grab), 1) : Math.max(c.grab - dt * .06, 0); c.held = false; if (c.grab < 1) return false;
    if (!c.gone) { this.stats.taken = (this.stats.taken ?? 0) + 1; this.say('taken', { at: c.at, what: c.name }); } c.gone += dt; if (c.gone > 1.6) this.retry(); return true;
  }
  /** How fast the belt under a place is moving. */
  carried(q) { for (const b of this.layout.belts) if (b.room === this.room && over(q, b)) return b.v; return 0; }
  swing(dt) {
    const p = this.p; if (p.swing < 0) return; p.swing += dt; const q = p.swing / p.dur, f = FORMS[p.hitAs], heavy = p.hitAs === 'heavy';
    if (q > .2 && !p.whoosh) { p.whoosh = true; this.say('swing', { heavy }); }
    if (q >= R.hitFrom && q - dt / p.dur <= R.hitTo) {
      for (const e of this.alive) if (!p.struck.includes(e.key) && inArc(p, p.yaw, e.pos, f.reach, heavy ? 1.45 : R.arc, e.radius)) { p.struck.push(e.key); this.strike(e, f.damage, p, f.power, 'hit'); }
      for (const t of this.targets) if (!t.broken && !p.struck.includes(t.id) && inArc(p, p.yaw, t, f.reach, heavy ? 1.45 : R.arc, t.radius)) { p.struck.push(t.id); this.hitTarget(t, f.damage, f.power, 'hit'); }
      const j = this.jam; if (!j.open && !p.struck.includes('jam')) { const at = { x: clamp(p.x, j.x0, j.x1), z: clamp(p.z, j.z0, j.z1) };
        if (flat(at, p) < f.reach && inArc(p, p.yaw, at, f.reach, 1.3)) { p.struck.push('jam'); this.jamLeft -= heavy ? 3 : f.damage; this.say('chip', { at, heavy }); if (this.jamLeft <= 1e-6) { j.open = true; this.stats.breaks++; this.say('broke', { at: SPOTS.jam }); } } }
      if (heavy && !p.struck.includes('slam')) { p.struck.push('slam'); this.say('slam', { at: { x: p.x + Math.sin(p.yaw) * 1.3, z: p.z + Math.cos(p.yaw) * 1.3 }, mine: true }); }
    }
    if (p.swing >= p.dur) p.swing = -1;
  }
  /** The press over the belt, and the sorting paddle that turns round the chute. Both hit robots too. */
  machines(dt) {
    if (this.C) return this.C.machines?.(this, dt);
    const p = this.p, foes = this.alive, bat = (e, hurt, from) => { if ((this.batted[e.key] ?? -9) > this.t - 1) return; this.batted[e.key] = this.t; this.strike(e, hurt, from, 2, 'machine'); };
    if (this.room === 0) { const k = this.t % PRESS.every, down = k >= PRESS.warn && k - dt < PRESS.warn; this.press = k < PRESS.warn ? k / PRESS.warn : -(k - PRESS.warn); if (down) { this.say('press', { at: { x: -7.8, z: -6.8 } }); if (over(p, PRESS, .2)) this.hurt(R.press, { x: -9.4, z: p.z }); for (const e of foes) if (over(e.pos, PRESS, .2)) bat(e, 3, { x: -9.4, z: e.pos.z }); } }
    if (this.room === 1) {
      this.arm = this.t * PADDLE.turn; const s = Math.sin(this.arm), c = Math.cos(this.arm), touch = (q, r) => { const x = q.x - PADDLE.x, z = q.z - PADDLE.z, along = x * s + z * c, off = x * c - z * s; return Math.abs(along) < PADDLE.long + r && Math.abs(off) < PADDLE.half + r ? { x: q.x - c * Math.sign(along) , z: q.z + s * Math.sign(along) } : null; };
      const hit = touch(p, this.form.radius * .8); if (hit) this.hurt(R.paddle, hit); for (const e of foes) { const h = touch(e.pos, e.radius * .7); if (h) bat(e, 1, h); }
    }
  }
  strike(e, damage, from, power, how) {
    if (!e.hurt(damage, from, power)) return false; if (e.latched && this.captive) this.captive.grab = Math.max(this.captive.grab - damage * .12, 0); this.say(e.dead ? 'kill' : 'hit', { at: { ...e.pos }, from: { x: from.x, z: from.z }, kind: e.kind, how, power, key: e.key, blocked: !!e.blocked });
    if (e.dead && e.drop) this.ledger.mint(e.key, e.drop, e.pos); return true;
  }

  // ───────── matter ─────────
  /** Turn toward an empty far tray that a throw would reach. */
  aimTray() { const p = this.p, s = this.trays.find(s => s.far && s.held < s.need && flat(s, p) < R.throwRange && Math.abs(wrap(Math.atan2(s.x - p.x, s.z - p.z) - p.yaw)) < 1.5 && !this.alive.some(e => flat(e.pos, p) < 3)); if (s) p.yaw = Math.atan2(s.x - p.x, s.z - p.z); return !!s; }
  shed(dt, i) {
    const p = this.p, L = this.ledger; p.rest = Math.max(p.rest - dt, 0);
    if (i.shed && p.rest === 0) {
      if (L.spare < 1) { if (!p.empty) this.say('empty'); p.empty = true; }
      else { if (!this.aimTray()) this.aim(9); const s = Math.sin(p.yaw), c = Math.cos(p.yaw); p.rest = R.throwRest;
        L.detach({ x: p.x, y: .8, z: p.z }, { state: 'fly', dx: s, dz: c, gone: 0, struck: [] }); this.stats.throws++; this.stats.firstThrow ||= this.stats.time; if (this.alive.length) this.stats.pressured++; this.say('throw', { at: { ...p } }); }
    } else if (!i.shed) p.empty = false;
    if (i.call) { let room = L.room, n = 0; for (const q of L.pieces) if (q.mine && room > 0 && q.state !== 'back' && flat(q, p) < R.call) { q.state = 'back'; q.struck = []; q.v = 5; room -= q.units; n++; }
      if (!n) for (const s of this.trays) if (s.held && room > 0 && (s.far || flat(s, p) < 2.2)) { this.sendBack(s.id); n++; } if (n) { this.stats.calls++; this.say('call'); } }
  }
  pieces(dt) {
    const p = this.p, L = this.ledger; this.fullFor = Math.max(this.fullFor - dt, 0);
    for (const q of [...L.pieces]) {
      q.age += dt; const before = { x: q.x, z: q.z };
      if (q.state === 'fly') {
        const pull = this.enemies.find(m => m.pulling && !m.dead && flat(m.pos, q) < 6) ?? (q.to && !q.to.dead ? q.to : null);
        if (pull) { const d = flat(pull.pos, q) || 1, k = 1 - Math.exp(-14 * dt); q.dx += ((pull.pos.x - q.x) / d - q.dx) * k; q.dz += ((pull.pos.z - q.z) / d - q.dz) * k; }
        const go = (q.to ? 9 : R.throwSpeed) * dt; q.gone += go;
        for (let s = 0, n = Math.ceil(go / .12); s < n; s++) { q.x += q.dx * go / n; q.z += q.dz * go / n; const x = q.x, z = q.z; pushOut(q, .16, this.solid); if (Math.hypot(q.x - x, q.z - z) > 1e-4) { this.land(q); break; } }
        const s = q.state === 'fly' && !q.to && q.mine && !q.knocked && this.trays.find(s => s.held < s.need && flat(s, q) < .85); if (s && L.catch(s.id, q)) { this.stats.firstLend ||= this.stats.time; this.say('caught', { at: { x: s.x, z: s.z } }); continue; }
        if (q.state === 'fly' && !q.to) for (const e of this.alive) if (!q.struck.includes(e.key) && flat(e.pos, q) < e.radius + .35) {
          q.struck.push(e.key); const jam = e.pulling; this.strike(e, R.throwHurt, before, 1, 'throw'); if (jam && !e.dead) { e.choke(); this.say('choke', { at: { ...e.pos } }); } this.land(q); break; }
        if (q.state === 'fly' && !q.to && !q.knocked) { const t = this.targets.find(t => !t.broken && flat(t, q) < t.radius + .25); if (t) { this.hitTarget(t, R.throwHurt, 0, 'throw'); this.land(q); } }
        if (q.state === 'fly' && (q.gone > (q.to ? 14 : R.throwRange) || (q.to && flat(q.to.pos, q) < .7))) this.land(q);
      } else if (q.state === 'home') {
        const d = flat(q, q.home), go = 11 * dt; q.y += (.9 - q.y) * (1 - Math.exp(-6 * dt)); if (d <= go) { Object.assign(q, { x: q.home.x, z: q.home.z, state: 'rest', age: 0 }); this.say('land', { at: { x: q.x, z: q.z } }); } else { q.x += (q.home.x - q.x) / d * go; q.z += (q.home.z - q.z) / d * go; }
      } else if (q.state === 'back' || q.state === 'come') {
        if (!L.room) { this.land(q); continue; }
        const d = flat(q, p) || 1e-3; q.v = Math.min((q.v ?? 3) + 45 * dt, R.callSpeed); const go = Math.min(q.v * dt, d); q.x += (p.x - q.x) / d * go; q.z += (p.z - q.z) / d * go; q.y += (.8 - q.y) * (1 - Math.exp(-10 * dt));
        if (q.state === 'back') for (const e of this.alive) if (!q.struck.includes(e.key) && flat(e.pos, q) < e.radius + .3) { q.struck.push(e.key); this.strike(e, R.callHurt, before, 1, 'call'); }
        if (d < this.form.radius + .2 && !this.dead) { const at = { x: q.x, y: q.y, z: q.z }, n = L.absorb(q); if (n) this.say('absorb', { at, n }); if (L.pieces.includes(q)) this.land(q); }
      } else { q.y += (.12 - q.y) * (1 - Math.exp(-12 * dt)); if (!q.mine && q.age > .4 && flat(q, p) < 1.25 + this.form.radius && !this.dead) { if (L.room) q.state = 'come'; else if (this.fullFor === 0) { this.fullFor = 3; this.say('full'); } } }
    }
  }
  land(q) {
    q.age = 0; q.to = null; const drop = !this.layout.deckAt(q.x, q.z) && !Object.values(this.spans).some(b => b.open && over(q, b));
    if (drop && q.mine) { q.state = 'home'; q.home = this.ashore(q); return; }         // nothing is ever lost over the edge: it swings back onto the nearest deck
    q.state = 'rest'; if (drop) Object.assign(q, this.ashore(q)); this.say('land', { at: { x: q.x, z: q.z } }); }
  /** The nearest free place on a deck. */
  ashore(q) {
    let best = null; for (const d of this.layout.decks) { const c = { x: clamp(q.x, d.x0 + .6, d.x1 - .6), z: clamp(q.z, d.z0 + .6, d.z1 - .6) }; pushOut(c, .45, this.boxes); if (this.layout.deckAt(c.x, c.z) && (!best || flat(c, q) < flat(best, q))) best = c; }
    return best ?? { x: this.p.x, z: this.p.z };
  }
  /** Shrinking is instant. Growing waits until there is space, so nobody ends up inside a wall. */
  shape() {
    const p = this.p, want = formOf(this.mass); if (want === p.form) return; const grow = FORMS[want].radius > this.form.radius;
    if (grow && !fits(p, FORMS[want].radius, this.boxes)) { const q = pushOut({ x: p.x, z: p.z }, FORMS[want].radius, this.boxes); if (flat(p, q) > .32 || !fits(q, FORMS[want].radius, this.boxes)) return; p.x = q.x; p.z = q.z; }
    p.form = want; this.say('form', { form: want, grow });
  }
  act(dt, i) {
    const p = this.p, L = this.ledger; let near = null;
    for (const s of this.trays) if (!s.far && s.held < s.need && flat(p, s) < 1.9) near = { id: s.id, time: R.lend, at: TRAYS[s.id], text: L.spare ? 'Hold E to lend 1 piece. You get it back' : 'You have nothing to spare. Eat loose type, or press R' };
    if (this.room === 2 && this.lift === 1 && over(p, this.dock, -.3) && this.pip.z < -76.6) near = { id: 'lever', time: R.lever, at: SPOTS.lift, text: 'Hold E to send the lift up' };
    if (this.C) near = this.C.near?.(this) ?? near;
    if (near?.id !== this.near?.id) this.hold = 0; this.near = near; if (!near) return;
    const can = near.free || near.id === 'lever' || L.spare > 0;
    if (!i.act || !can) { this.hold = Math.max(this.hold - dt * 3, 0); return; }
    this.hold += dt; if (this.hold < near.time) return; this.hold = 0;
    if (near.id === 'lever') this.gate = true; else if (near.free) this.C.use(this, near.id); else if (L.deposit(near.id)) { this.stats.firstLend ||= this.stats.time; this.say('lend', { from: { ...p }, at: near.at, n: 1 }); }
  }

  // ───────── everyone else ─────────
  hurt(damage, from) {
    if (this.dash.untouchable || this.done || !this.vitals.hurt(damage * (this.gentle ? .5 : 1))) return false; const p = this.p, d = flat(p, from) || 1, k = this.p.form === 'heavy' ? 2.5 : 6; p.kx = (p.x - from.x) / d * k; p.kz = (p.z - from.z) / d * k; this.stats.hits++; this.say(this.dead ? 'died' : 'hurt', { at: { ...p } }); if (this.chapter > 1 && p.form === 'heavy' && !this.dead) this.chipped(d, from); return true;
  }
  /** A hit on a heavy body knocks a piece off it. It stays yours: R brings it back. */
  chipped(d, from) {
    const p = this.p, a = Math.atan2(p.x - from.x, p.z - from.z) + (this.random() - .5) * 1.6, q = this.ledger.detach({ x: p.x, y: .9, z: p.z }, { state: 'fly', dx: Math.sin(a), dz: Math.cos(a), gone: 4.2, struck: [], knocked: true });
    if (q) { this.say('stolen', { at: { ...p } }); if (!this.chippedOnce) { this.chippedOnce = true; this.line('Pip', 'Bits of you are coming off! Call them back!'); } }
  }
  robots(dt) {
    const p = this.p, lent = this.room >= 2 ? this.trays.filter(s => s.held) : []; let busy = this.alive.filter(e => e.state === 'windup' || e.state === 'strike').length; const crowd = this.chapter > 1 ? R.crowd[p.form] : R.attackers;   // the bigger you are, the more of them come at once
    for (const e of this.enemies) {
      if (e.dead) { e.t += dt; continue; } const was = { ...e.pos }, collide = q => pushOut(q, e.radius, this.boxes);
      if (e.kind === 'magnet') {
        const ev = e.update(dt, p, { alive: !this.dead, boxes: this.boxes, collide }); if (ev === 'warn' || ev === 'pull') this.say(ev === 'warn' ? 'hum' : 'pull', { at: { ...e.pos } });
        if (ev === 'take') this.steal(e); if (e.pulling && e.sight && flat(e.pos, p) < e.radius + this.form.radius + .35 && this.hurt(KINDS.magnet.damage, e.pos)) this.steal(e);
      } else if (e.kind === 'blocker') {
        const mark = this.marks[e.wants], tries = !!mark && !mark.off && (flat(e.pos, p) > 2.6 || e.at === e.wants && e.state !== 'chase'), target = tries ? mark : p, state = e.state;
        const ev = e.update(dt, target, { alive: !this.dead || tries, mayAttack: busy < crowd || state !== 'chase', collide, obstacles: this.around.filter(o => !mark || flat(o, mark) > .6) });
        if (state === 'chase' && e.state === 'windup') { busy++; e.at = tries ? e.wants : 'you'; this.say('warn', { at: { ...e.pos }, kind: e.kind }); } if (ev === 'charge') this.say('strike', { at: { ...e.pos }, kind: e.kind }); if (ev === 'crash') this.say('crash', { at: { ...e.pos } });
        if (e.state === 'charge') { if (e.at !== 'you' && mark && !e.landed && flat(e.pos, mark) < e.radius + (mark.r ?? .8)) { e.landed = true; mark.hit?.(e, KINDS.blocker.damage); e.crash(); this.say('crash', { at: { ...e.pos } }); } else if (!e.landed && !this.dead && inArc(e.pos, e.yaw, p, e.radius + this.form.radius + .3, 1.1)) { if (this.hurt(KINDS.blocker.damage, e.pos)) e.landed = true; } }
      } else {
        if (e.kind === 'collector' && this.collect(e, dt, collide)) { e.moved += (flat(was, e.pos) / dt - e.moved) * (1 - Math.exp(-10 * dt)); continue; }
        const tray = e.wants === 'tray' ? lent.reduce((a, b) => !a || flat(b, e.pos) < flat(a, e.pos) ? b : a, null) : null, mark = !tray && this.marks[e.wants] && !this.marks[e.wants].off ? this.marks[e.wants] : null, tries = !!(tray ?? mark) && flat(e.pos, p) > 1.8, target = tries ? tray ?? mark : p, state = e.state;
        const free = busy < crowd || state !== 'chase', ev = e.update(dt, target, { targetAlive: !this.dead || tries, mayAttack: free, collide, obstacles: mark ? this.around.filter(o => flat(o, mark) > .6) : this.around });
        if (state !== 'windup' && e.state === 'windup') { busy++; e.at = tries ? tray?.id ?? 'mark' : 'you'; this.say('warn', { at: { ...e.pos }, kind: e.kind }); }
        if (state === 'windup' && e.state === 'strike') this.say('strike', { at: { ...e.pos }, kind: e.kind });
        if (state === 'strike' && e.state === 'recover' && e.kind === 'crusher') this.say('slam', { at: { x: e.pos.x + Math.sin(e.yaw) * 1.5, z: e.pos.z + Math.cos(e.yaw) * 1.5 } });
        if (ev === 'strike') { if (e.at === 'mark') this.marks[e.wants]?.hit?.(e, KINDS[e.kind].damage); else if (e.at !== 'you') { const at = TRAYS[e.at]; if (this.ledger.eject(e.at, 1, { ...at, y: .7 }, { state: 'fly', dx: Math.sin(e.yaw + .5), dz: Math.cos(e.yaw + .5), gone: 4.5, struck: [e.key], knocked: true }).length) this.say('knocked', { at }); } else this.hurt(KINDS[e.kind].damage, e.pos); }
      }
      const belt = this.carried(e.pos); if (belt) { e.pos.z += belt * dt; collide(e.pos); }
      e.moved += (flat(was, e.pos) / dt - e.moved) * (1 - Math.exp(-10 * dt));
    }
    const live = this.alive; for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) { const A = live[a], B = live[b], d = flat(A.pos, B.pos) || 1e-3, r = A.radius + B.radius + .1; if (d < r) { const k = (r - d) / d / 2, x = (B.pos.x - A.pos.x) * k, z = (B.pos.z - A.pos.z) * k; A.pos.x -= x; A.pos.z -= z; B.pos.x += x; B.pos.z += z; pushOut(A.pos, A.radius, this.boxes); pushOut(B.pos, B.radius, this.boxes); } }
    for (const e of live) { if (fits(e.pos, e.radius - .02, this.boxes)) e.safe = { ...e.pos }; else if (e.safe) e.pos = { ...e.safe }; }
    this.enemies = this.enemies.filter(e => !e.dead || e.t < 1.2);
  }
  /** A Collector goes for the cage while there is anyone in it. Hit it to loosen its grip. Returns false when it is after you instead. */
  collect(e, dt, collide) {
    const c = this.captive; if (!c || c.open || c.grab >= 1) return !!c && c.grab >= 1; const holding = flat(e.pos, c.at) < 1.75 && e.state !== 'stagger' && e.state !== 'form';
    if (holding) { if (!e.latched) this.say('grabbing', { at: c.at, what: c.name }); e.latched = true; e.state = 'chase'; e.t += dt; e.sinceFlinch += dt; e.yaw = Math.atan2(c.at.x - e.pos.x, c.at.z - e.pos.z); e.pos.x += e.knock.x * dt; e.pos.z += e.knock.z * dt; const k = Math.exp(-9 * dt); e.knock.x *= k; e.knock.z *= k; collide(e.pos); c.held = true; }
    else { e.latched = false; e.update(dt, c.at, { mayAttack: true, collide, obstacles: this.around.filter(o => flat(o, c.at) > .5) }); if (e.state === 'windup' || e.state === 'strike') e.go('chase'); }
    return true;
  }
  get solid() { return this.flight ??= this.boxes.filter(b => b.h > 0); }
  get around() { return this.posts ??= [...(this.chapter === 1 ? [{ x: PADDLE.x, z: PADDLE.z, r: 4.6 }] : []), ...this.boxes.filter(b => ['pillar', 'crate', 'cabinet', 'cage'].includes(b.kind)).map(b => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, r: Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + .7 }))]; }
  steal(m) { const q = this.ledger.detach({ x: this.p.x, y: .9, z: this.p.z }, { state: 'fly', dx: 0, dz: 0, gone: 0, struck: [], to: m }); if (q) this.say('stolen', { at: { ...this.p } }); }
  people(dt) {
    const p = this.p, last = this.trail[0]; if (!last || flat(last, p) > .15) { this.trail.unshift({ x: p.x, z: p.z }); this.trail.length = Math.min(this.trail.length, 60); }
    if (this.pip.state === 'with') this.walk(this.pip, 9, dt); Object.values(this.friends).forEach((f, i) => { if (f.state === 'with') this.walk(f, 17 + i * 8, dt); });
    for (const a of Object.values(this.cast)) {
      const to = a.goals?.[0], d = to ? flat(a, to) : 0; a.moving = d > .08; let yaw = a.yaw;
      if (a.moving) { const k = Math.min(a.speed * dt / d, 1); yaw = Math.atan2(to.x - a.x, to.z - a.z); a.x += (to.x - a.x) * k; a.z += (to.z - a.z) * k; } else { a.goals?.shift(); yaw = a.look === 'you' ? Math.atan2(p.x - a.x, p.z - a.z) : a.look ?? a.yaw; }
      a.yaw = wrap(a.yaw + wrap(yaw - a.yaw) * (1 - Math.exp(-7 * dt)));
    }
  }
  /** Follow the trail you leave, or walk a set path. Reaching the end of a path means staying there. */
  walk(who, back, dt) {
    const p = this.p, to = who.goals?.[0] ?? (who.goals ? who : this.trail[Math.min(back, this.trail.length - 1)] ?? p), d = flat(who, to); who.moving = d > .15;
    if (who.moving) { const v = Math.min(Math.max(d * 2.5, 2.6), 6.5) * dt, k = Math.min(v / d, 1); who.yaw = Math.atan2(to.x - who.x, to.z - who.z); who.x += (to.x - who.x) * k; who.z += (to.z - who.z) * k; } else { who.goals?.shift(); who.yaw = Math.atan2(p.x - who.x, p.z - who.z); }
  }
}
