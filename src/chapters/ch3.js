// Chapter 3, The Magnetic Floor: learn the pull, take the gantry apart bolt by bolt, and find the people behind the wall.
import { block, clamp, flat, over, wall } from '../kit.js';
import { pushOut, sees } from '../walls.js';

/** The two coils of the pull test. Each drags whatever is in its channel toward `at`, a while after it lights up. dir is the way it pulls. */
export const COILS = [{ id: 'A', x0: -11, x1: 6.6, z0: 1, z1: 6, dir: -1, at: { x: -11.4, z: 3.5 }, late: 0 }, { id: 'B', x0: -6.6, x1: 11, z0: -11.5, z1: -6.5, dir: 1, at: { x: 11.4, z: -9 }, late: 2.7 }];
export const COIL = { every: 5.4, rest: 2.5, warn: 1.2, force: 4.4, robots: 4.4, hurt: 14 };
/** A lock box beside each coil holds the gate shut. You can only stand there while the coil rests. */
export const BOXES = [{ id: 'A', x: -9.2, z: 3.5 }, { id: 'B', x: 9.2, z: -9 }];
/** The gantry's floor: three bands it can sweep, and the ring in the middle that catches what its magnet pulls loose. */
export const ARENA = { x0: -12, x1: 12, z0: -44, z1: -22 }, BANDS = [-25.7, -33, -40.3], CATCH = { x: 0, z: -33 };
export const GANTRY = { bolts: 6, turn: 3, bolt: 4, deep: 2.7, thick: .7, press: 1.8, warn: 1.15, sweep: 1.9, open: 3.6, light: 4.8, pulse: 2.3, pull: 4.4, reach: 13, park: { x: 0, z: -40 } };
export const GAP = { x0: -9, x1: 9, z0: -65, z1: -62 }, STAND = { x: -5.4, z: -70.4, y: .5 }, SEAT = { x: 2.6, z: -87.2 }, STOVE = { x: 5.4, z: -89.6 }, BENCH = { x: -6, z: -90 };
export const LEDGE = { x: 15.2, y: 1.1, z0: -48.6 };   // where the small ones watch from. It is only drawn, so none of your pieces can land there
const SMALL = ['Tick', 'Nim', 'Dot'];

// ───────── the small ones ─────────
const seat = (i, z) => ({ x: LEDGE.x + (i % 2 ? .55 : -.45), z: clamp(z - .6 + i * 1.25, LEDGE.z0, 10.4) });
const height = f => f.x > 12 && f.z > -53 ? LEDGE.y : f.z > -53 && f.z < -46 ? LEDGE.y * clamp((f.x - 3) / 9, 0, 1) : f.z < GAP.z1 && f.z > GAP.z0 ? Math.sin((GAP.z1 - f.z) / (GAP.z1 - GAP.z0) * Math.PI) * .7 : 0;
const settle = g => { for (const f of g.party) f.y = height(f); };

// ───────── S07: the pull test ─────────
/** 'rest', 'warn' or 'pull', and how far through it is. */
export function coilAt(g, c) { const t = (g.t + c.late) % COIL.every, a = COIL.rest, b = a + COIL.warn; return g.told.dark || g.locks?.[c.id]?.broken ? ['off', 0] : t < a ? ['rest', t / a] : t < b ? ['warn', (t - a) / COIL.warn] : ['pull', (t - b) / (COIL.every - b)]; }
const caught = (g, c, q) => over(q, c) && sees(q, { x: c.at.x, z: q.z }, g.boxes);
function coils(g, dt) {
  const p = g.p; g.zones = [];
  for (const c of COILS) {
    const [state, k] = coilAt(g, c), was = g.coil[c.id]; g.coil[c.id] = state; if (state === 'off') continue;
    g.zones.push({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, w: c.z1 - c.z0, l: c.x1 - c.x0, yaw: Math.PI / 2, k: state === 'rest' ? -1 : state === 'warn' ? k : 1, color: 0xa796de, glow: state === 'pull' ? 1.3 : .8 });
    if (state !== was) { if (state === 'warn' && Math.abs(p.z - c.at.z) < 11) g.say('coilWarn', { at: c.at }); if (state === 'pull') { g.bitten[c.id] = false; g.say('coilPull', { at: c.at, near: Math.abs(p.z - c.at.z) < 11 }); } }
    if (state !== 'pull') continue; const end = q => (c.at.x - q.x) * c.dir;
    if (!g.bitten[c.id] && over(p, c) && end(p) < 1.5 + g.form.radius && !g.dash.untouchable) { g.bitten[c.id] = true; const heavy = p.form === 'heavy'; if (g.hurt(COIL.hurt, { x: c.at.x, z: p.z }) && !heavy) loosen(g, { x: p.x - c.dir * 2.6, z: p.z }); }
    for (const e of g.alive) if (e.state !== 'form' && caught(g, c, e.pos)) { e.pos.x += c.dir * COIL.robots * dt; pushOut(e.pos, e.radius, g.boxes);
      if (end(e.pos) < 1.3 + e.radius && (g.batted[e.key] ?? -9) < g.t - 3) { g.batted[e.key] = g.t; g.strike(e, 2, { x: c.at.x, z: e.pos.z }, 2, 'machine'); g.say('crash', { at: { ...e.pos } }); } }
    for (const q of g.ledger.pieces) if (q.state === 'rest' && caught(g, c, q) && end(q) > 2) { q.x += c.dir * 3.4 * dt; pushOut(q, .16, g.solid); }
  }
}
/** The pull takes one piece off you and drops it at a place you can see. It stays yours. */
function loosen(g, home) { const at = pushOut({ ...home }, .3, g.boxes), q = g.ledger.detach({ x: g.p.x, y: .9, z: g.p.z }, { state: 'home', home: at, struck: [] }); if (q) { g.say('stolen', { at: { ...g.p } }); if (!g.toldLoose) { g.toldLoose = true; g.line('Pip', 'Break the line, or interrupt it!'); } } }

// ───────── S08: the gantry ─────────
// A pattern is a list of moves, always in the same order. The latch shows only at the end of one, and one bolt at most can go each time.
const sweep = (band, dir) => ({ do: 'sweep', band, dir }), slam = { do: 'slam' }, open = at => ({ do: 'open', at });
export const PATTERNS = {
  A: [[sweep(1, 1), { do: 'peek' }, sweep(0, -1), open({ x: -4.5, z: -39.6 })], [slam, slam, slam, open()], [sweep(2, -1), sweep(1, 1), sweep(0, -1), open({ x: 4.5, z: -39.6 })], [slam, sweep(1, 1), slam, open()]],
  B: [[{ do: 'pulse' }, open()], [{ do: 'drag', dir: 1 }, open()], [{ do: 'pulse' }, slam, slam, open()], [{ do: 'drag', dir: -1 }, open()]],
};
const make = () => ({ on: false, left: GANTRY.bolts, phase: 'A', round: 0, i: 0, step: null, t: 0, x: 0, z: GANTRY.park.z, y: 2.6, spread: 1, latch: null, struck: [], open: false, pull: false, warn: 0, dead: 0, hit: 0, rest: 1 });
const toward = (a, b, v) => a + clamp(b - a, -v, v);
/** A new bolt behind the latch. Breaking one makes the machine jerk away. */
function bolt(g) {
  const G = g.gantry, n = G.left; G.latch = g.target({ id: `bolt${n}`, x: 999, z: 999, radius: .85, hp: GANTRY.bolt, open: false, down() {
    G.left--; G.open = G.pull = false; G.hit = 1; G.step = null; G.i = 0; G.round++; G.rest = 1.1; if (!g.dead) g.vitals.hp = Math.min(g.vitals.hp + 15, g.vitals.max); g.say('bolt', { at: { x: G.x, z: G.z }, left: G.left });
    if (!G.left) return fall(g); if (G.left === GANTRY.turn) { G.phase = 'B'; G.round = 0; G.rest = 3.4; g.told.turned = g.t; g.say('turned', { at: { x: G.x, z: G.z } }); } bolt(g); } });
}
function fall(g) { const G = g.gantry; G.on = false; G.dead = 1e-3; g.zones = []; for (const e of g.alive) e.go('dead'); g.say('felled', { at: { x: G.x, z: G.z } }); }
/** Does the magnet have hold of this place? A pillar in between breaks the pull. */
export const held = (g, q) => { const G = g.gantry; return !!G?.pull && flat(q, G) < GANTRY.reach && sees(q, G, g.boxes); };
function crane(g, dt) {
  const G = g.gantry, p = g.p, K = GANTRY; g.zones = []; G.hit = Math.max(G.hit - dt * 2, 0); if (G.dead) { G.dead += dt; return; } if (!G.on) return;
  const latch = on => { G.open = on; G.latch.open = on; G.latch.x = on ? G.x : 999; G.latch.z = on ? G.z : 999; }, next = () => { G.step = null; G.i++; G.pull = false; };
  if (G.rest > 0) { G.rest -= dt; latch(false); G.y = toward(G.y, 2.6, 7 * dt); return; }
  const P = PATTERNS[G.phase], list = P[G.round % P.length]; if (G.i >= list.length) { G.i = 0; G.round++; return; }
  if (!G.step) { G.step = list[G.i]; G.t = 0; G.struck = []; G.said = false; if (G.step.do === 'slam') { const q = pushOut({ x: clamp(p.x, ARENA.x0 + 2, ARENA.x1 - 2), z: clamp(p.z, ARENA.z0 + 2, ARENA.z1 - 2) }, 1.1, g.boxes); G.to = q; } }
  const s = G.step, t = G.t += dt, once = f => { if (!G.said) { G.said = true; f(); } }, fly = (to, v) => { G.x = toward(G.x, to.x, v * dt); G.z = toward(G.z, to.z, v * dt); };
  const batter = (inside, damage, from) => { if (!G.struck.includes('you') && inside(p, g.form.radius * .7)) { if (g.hurt(damage, from(p))) G.struck.push('you'); } for (const e of g.alive) if (e.state !== 'form' && !G.struck.includes(e.key) && inside(e.pos, e.radius)) { G.struck.push(e.key); g.strike(e, 2, from(e.pos), 2, 'machine'); } };
  if (s.do === 'sweep') {
    const z = BANDS[s.band], W = K.warn + .25, from = -s.dir * 11.2; G.spread = toward(G.spread, 1, 4 * dt); G.warn = Math.min(t / W, 1); once(() => g.say('gantryWarn', { at: { x: from, z } }));
    if (t < W) { fly({ x: from, z }, 34); G.y = toward(G.y, t > W * .55 ? 0 : 2.6, 9 * dt); } else { if (t - dt < W) g.say('gantrySweep', { at: { x: G.x, z } }); G.z = z; G.y = 0; G.x = from + s.dir * 22.4 * clamp((t - W) / K.sweep, 0, 1); batter((q, r) => Math.abs(q.x - G.x) < K.thick + r && Math.abs(q.z - z) < K.deep + r * .5, 17, q => ({ x: G.x - s.dir * 2, z: q.z })); }
    g.zones.push({ x: 0, z, w: K.deep * 2, l: 24, yaw: Math.PI / 2, k: G.warn }); if (t > W + K.sweep) { G.warn = 0; next(); }
  } else if (s.do === 'slam') {
    const W = K.warn; G.spread = toward(G.spread, 0, 5 * dt); G.warn = Math.min(t / W, 1); once(() => g.say('gantryWarn', { at: G.to, short: true }));
    if (t < W) { fly(G.to, 40); G.y = toward(G.y, 2.8, 8 * dt); } else if (t - dt < W) { G.x = G.to.x; G.z = G.to.z; G.y = 0; g.say('gantrySlam', { at: { ...G.to } }); batter((q, r) => Math.abs(q.x - G.x) < K.press + r * .5 && Math.abs(q.z - G.z) < K.press + r * .5, 20, () => ({ x: G.x, z: G.z })); }
    if (t < W + .12) g.zones.push({ ...G.to, w: K.press * 2, l: K.press * 2, k: G.warn }); else G.warn = 0; if (t > W + .45) next();
  } else if (s.do === 'open' || s.do === 'peek') {
    if (s.do === 'peek' && !G.open && p.form !== 'light') return next();                                       // a light body hits softly, so it gets one more chance
    const late = s.do === 'peek' ? 2.4 : p.form === 'light' ? K.light : K.open, to = s.at ?? (s.do === 'peek' ? { x: 4.5, z: -39.6 } : { x: G.x, z: G.z }), there = flat(G, to) < .1;
    G.spread = toward(G.spread, 0, 5 * dt); if (!G.open) { fly(to, 22); if (!there || t < .3) return; G.y = toward(G.y, 0, 14 * dt); if (G.y > .01) return; latch(true); G.t = 0; g.say('gantryOpen', { at: to, peek: s.do === 'peek' }); }
    else { G.y = 0; if (t > late) { latch(false); G.rest = .7; next(); g.say('gantryShut', { at: { x: G.x, z: G.z } }); } }
  } else {                                                                                                     // pulse and drag: the magnet
    const drag = s.do === 'drag', W = 1.35, from = drag ? { x: -s.dir * 8, z: CATCH.z } : CATCH, len = drag ? 3.4 : K.pulse; G.spread = toward(G.spread, 0, 4 * dt); G.warn = Math.min(t / W, 1); once(() => g.say('coilWarn', { at: from }));
    if (t < W) { fly(from, 26); G.y = toward(G.y, 1.6, 6 * dt); } else { if (t - dt < W) g.say('coilPull', { at: from, near: true }); G.pull = true; G.y = 1.6; if (drag) G.x = from.x + s.dir * 16 * clamp((t - W) / len, 0, 1); }
    g.zones.push(drag ? { x: 0, z: CATCH.z, w: 3.4, l: 19, yaw: Math.PI / 2, k: G.warn, color: 0xa796de } : { ...CATCH, w: 3.4, l: 3.4, k: G.warn, color: 0xa796de });
    if (G.pull) { if (!G.struck.includes('you') && flat(p, G) < 1.35 + g.form.radius && !g.dash.untouchable) { G.struck.push('you'); const heavy = p.form === 'heavy'; if (g.hurt(14, G) && !heavy) loosen(g, { x: CATCH.x + .9, z: CATCH.z + .6 }); }
      for (const q of g.ledger.pieces) if (q.state === 'rest' && flat(q, CATCH) > 1.1 && over(q, ARENA) && sees(q, CATCH, g.boxes)) { const d = flat(q, CATCH); q.x += (CATCH.x - q.x) / d * 5 * dt; q.z += (CATCH.z - q.z) / d * 5 * dt; pushOut(q, .16, g.solid); }
      for (const e of g.alive) if (e.state !== 'form' && held(g, e.pos) && flat(e.pos, G) > 1) { const d = flat(e.pos, G); e.pos.x += (G.x - e.pos.x) / d * 2 * dt; e.pos.z += (G.z - e.pos.z) / d * 2 * dt; pushOut(e.pos, e.radius, g.boxes); } }
    if (t > W + len) { G.pull = false; G.warn = 0; next(); }
  }
}

// ───────── S09: behind the wall ─────────
/** The gap is only there to be leapt. A dash opens it, and momentum carries you the rest of the way, however heavy you are. */
function leap(g) {
  const s = g.spans.gap, p = g.p, in_ = over(p, s); s.open = g.dash.active || (s.open && over(p, s, g.form.radius + .02));
  if (in_ && !g.leapt) { const d = g.dash.dir.z; g.leapt = Math.abs(d) > .3 ? Math.sign(d) : p.z > (s.z0 + s.z1) / 2 ? 1 : -1; g.say('leap'); } if (!in_) { if (g.leapt) g.say('landed', { at: { x: p.x, z: p.z } }); g.leapt = 0; }
  g.ride = in_ ? Math.sin((s.z1 - p.z) / (s.z1 - s.z0) * Math.PI) * .6 + .01 : 0;
}

/** Everyone has said what they came in to say, so sitting down will not talk over them. */
const rested = g => !!g.told.sorted && g.t > g.told.sorted + 5.5;
export default {
  chapter: 3, ready: true,
  rooms: [{ id: 'S07', chapter: 3, from: 14, spawn: { x: 0, z: 9.6 } }, { id: 'S08', chapter: 3, from: -21, spawn: { x: 0, z: -23.4 } }, { id: 'S09', chapter: 3, from: -52, spawn: { x: 0, z: -54.4 } }],
  trays: { S09_hatch: { x: 3.6, z: -72.2 } },
  scenes: { S07: { caches: { S07_cache: 2 }, drops: { S07_magnet: 1, S07_crusher: 1 } }, S09: { caches: { S09_cache: 2 }, goal: 'Find out who is behind the wall' } },
  plan: {
    decks: [{ scene: 0, x0: -11, x1: 11, z0: -16, z1: 12 }, { scene: 0, x0: -2, x1: 2, z0: -22, z1: -16, way: true },
      { scene: 1, ...ARENA }, { scene: 1, x0: -2.5, x1: 2.5, z0: -53, z1: -44, way: true },
      { scene: 2, x0: -9, x1: 9, z0: -62, z1: -53 }, { scene: 2, x0: -9, x1: 9, z0: -74, z1: -65 }, { scene: 2, x0: -2, x1: 2, z0: -78, z1: -74, way: true }, { scene: 2, x0: -12, x1: 12, z0: -96, z1: -78 }],
    spans: { gap: { ...GAP } },
    build: () => ({ doors: [wall(-2, 2, -17, -16.5, 1.7, 'shutter'), wall(-2.5, 2.5, -45, -44.5, 1.7, 'shutter'), wall(-2, 2, -75, -74.5, 1.7, 'shutter')], boxes: [
      block(1, 2.6, .7, 2, 1.5, 'pillar'), block(-1.6, -9.9, .7, 2, 1.5, 'pillar'), block(-6, -2.6, 3.2, .7, 1.5, 'pillar'), block(5.6, -2.6, 3.2, .7, 1.5, 'pillar'), block(-8.6, 9.6, 2, 2, 1.2, 'crate'),
      block(-5.5, -29.35, 1.9, 1.2, 1.5, 'pillar'), block(5.5, -29.35, 1.9, 1.2, 1.5, 'pillar'), block(0, -36.65, 1.9, 1.2, 1.5, 'pillar'),
      block(-7.4, -55, 1.8, 1.8, 1.2, 'crate'), block(STAND.x, STAND.z, 3.6, 2.6, .5, 'stand'), block(7.4, -67, 1.6, 2.4, 1.2, 'crate'),
      block(BENCH.x, BENCH.z, 5.4, 1.5, 1.1, 'bench'), block(STOVE.x, STOVE.z, 1.9, 1.7, 1.5, 'stove'), block(9.4, -84, 1.8, 1.8, 1.2, 'crate'), block(-10.2, -83, 1.4, 4, 1.3, 'cabinet')] }),
  },
  setup(g) {
    const L = g.ledger, c = g.scene.caches, r = g.room - 6, p = g.p; g.coil = {}; g.bitten = {}; g.gantry = r === 1 ? make() : null; g.locks = null; g.leapt = 0; g.toldLoose = false; g.inside = false;
    SMALL.forEach((who, i) => g.addFriend(who, { x: p.x - .9 + i * .3, z: p.z + 1.5 + i * .8 })); if (r < 2) g.party.forEach((f, i) => Object.assign(f, seat(i, p.z), { yaw: -Math.PI / 2, goals: [] })); settle(g);
    if (r === 0) { L.mint('S07_cache', c.S07_cache, { x: 8.8, z: 3.4 }); g.locks = {}; for (const b of BOXES) g.locks[b.id] = g.target({ ...b, radius: .7, hp: 3, open: false, down: () => g.say('power', { at: b }) }); }
    if (r === 1) { L.mint('S08_cache', c.S08_cache, { x: 10, z: -23.6 }); bolt(g); }
    if (r === 2) { L.mint('S09_cache', c.S09_cache, { x: 7, z: -55.4 }); g.closed.S09_hatch = true; g.actor('Mara', { x: STAND.x, z: STAND.z, y: STAND.y, look: 2.6, pose: 'work', speed: 2.6 });
      g.actor('WorkerA', { x: -15.6, z: -60, y: -3.4, look: 1.4, pose: 'work' }); g.actor('WorkerB', { x: -13.4, z: -56.4, y: -3.4, look: -1.9, pose: 'work' }); g.actor('WorkerC', { x: 14.4, z: -67.4, y: -3.4, look: -2.4, pose: 'work' }); }
  },
  machines(g, dt) { if (g.room === 6) coils(g, dt); if (g.room === 7) crane(g, dt); if (g.room === 8) leap(g); },
  drift(g, q) {
    const f = g.form.pull; if (g.room === 6) { let x = 0; for (const c of COILS) if (g.coil[c.id] === 'pull' && caught(g, c, q)) x += c.dir * COIL.force * f; return x ? { x, z: 0 } : null; }
    if (g.room === 7 && held(g, q)) { const G = g.gantry, d = flat(q, G); if (d < .8) return null; const v = GANTRY.pull * f * (1 - d / (GANTRY.reach + 4)); return { x: (G.x - q.x) / d * v, z: (G.z - q.z) / d * v }; }
    return g.leapt ? { x: 0, z: g.leapt * 5.5 } : null;
  },
  script(g, once, first) {
    const t = g.t, p = g.p, r = g.room - 6, told = g.told, all = g.party, extra = (id, x, z) => { if (p.form !== 'heavy') return; g.spawn('sweeper', { x, z }, id); if (first) g.line('Pip', 'They send more when you’re that big!'); };
    if (r < 2 && !told.join) all.forEach((f, i) => { f.goals = [seat(i, p.z)]; });
    if (r === 0) {
      once('see', t > .8 && first, () => g.line('Pip', 'If it wants your bits, don’t stand in front of it.'));
      once('scrap', t > 5 && first, () => g.line('Tick', 'Watch the scrap. It goes, then it rests. Go when it rests.'));
      once('magnet', p.z < 1 || t > 24, () => { g.spawn('magnet', { x: 0, z: -5.6 }, 'S07_magnet'); if (first) g.line('Nim', 'That one walks about. Get the metal between you.'); });
      once('crusher', told.magnet && !g.alive.length, () => { g.spawn('crusher', { x: 0, z: -13.4 }, 'S07_crusher'); extra('S07_x', -9, -13.4); if (first) g.line('Pip', 'Big one! It’s made of metal too, you know.'); });
      once('fuse', told.crusher && !g.alive.length, () => { for (const b of BOXES) { g.locks[b.id].open = true; g.say('fuse', { at: b }); } if (first) { g.line('Dot', 'There’s a box by each coil. They hum. I think they hold the gate.'); g.line('Tick', 'Run in when it rests! In, hit it, out!'); } });
      once('one', BOXES.some(b => g.locks[b.id].broken), () => { g.spawn('sweeper', { x: p.x > 0 ? -8 : 8, z: -14 }, 'S07_y'); extra('S07_z', p.x > 0 ? -9 : 9, -3); });
      once('dark', BOXES.every(b => g.locks[b.id].broken), () => { g.doors[0].open = true; g.say('door', { at: { x: 0, z: -16.7 } }); if (first) g.line('Pip', 'Oh, that’s better. My teeth were buzzing. Do I have teeth?'); });
    }
    if (r === 1) {
      const G = g.gantry; once('wake', t > .6, () => { g.say('gantryWake', { at: { x: 0, z: -46 } }); g.line('Notice', 'IRREGULAR OUTPUT DETECTED.'); });
      once('begin', t > 2.6, () => { G.on = true; if (first) g.line('Tick', 'It stops to catch its breath! Hit the shiny bit!'); });
      once('sweeper', told.turned && t > told.turned + 1.6, () => g.spawn('sweeper', { x: p.x > 0 ? -10 : 10, z: -24 }, 'S08_a'));
      once('stand', told.turned, () => { g.line('Pip', 'It doesn’t get to decide what we are.'); if (first) g.line('Nim', 'It’s a magnet now. The pillars! Hide behind the pillars!'); });
      once('gate', G.dead > 2, () => { g.doors[1].open = true; g.cue = 'M05'; g.say('gate', { at: { x: 0, z: -50 } }); g.say('door', { at: { x: 0, z: -44.7 } }); g.line('Pip', 'That is a very big door.'); g.line('Notice', 'SUPERVISOR GAUGE REMINDS ALL STAFF: SCHEDULED OUTPUT WILL BE MAINTAINED.'); });
      once('join', told.gate, () => { all.forEach((f, i) => { f.goals = [{ x: LEDGE.x, z: LEDGE.z0 }, { x: 3, z: LEDGE.z0 }, { x: .9 - i * .7, z: -49.8 + (i % 2) * .7 }]; }); });
      if (told.join && all.every(f => f.goals && !f.goals.length && f.x < 3)) for (const f of all) f.goals = null;
    }
    settle(g); if (r === 1 && told.join && all.some(f => f.goals || flat(f, p) > 9)) return true;                             // nobody is left on the ledge
    if (r === 2) {
      const M = g.cast.Mara, door = g.doors[2], full = g.full('S09_hatch'), across = p.z < GAP.z0; M.y += ((over(M, { x0: STAND.x - 1.8, x1: STAND.x + 1.8, z0: STAND.z - 1.3, z1: STAND.z + 1.3 }) ? STAND.y : 0) - M.y) * Math.min(g.dt * 9, 1);
      once('quiet', t > .9 && first, () => g.line('Dot', 'Listen. Somebody’s hammering. Not at us.'));
      once('hop', across, () => { all.forEach((f, i) => { f.goals = [{ x: clamp(p.x + (i - 1.5) * 1.3, -4, 5), z: -66.6 - (i % 2) * .7 }]; }); });
      once('meet', told.hop && all.every(f => f.z < GAP.z0), () => { M.pose = null; M.look = 'you'; for (const f of all) f.goals = null; g.say('hush', { at: M }); g.line('Mara', 'You ran through sorting alive? That’s a new problem.'); });
      once('answer', told.meet && t > told.meet + 4, () => { Object.assign(g.pip, { goals: [{ x: STAND.x + 2.6, z: STAND.z + 1.1 }] }); g.line('Pip', 'We are not a problem.'); });
      once('kneel', told.answer && t > told.answer + 2.8, () => { M.pose = 'bow'; M.look = Math.atan2(g.pip.x - M.x, g.pip.z - M.z); g.say('tool', { at: { x: M.x + .8, z: M.z } }); g.line('Mara', 'No. You’re not. Come in.'); });
      once('ask', told.kneel && t > told.kneel + 3, () => { M.pose = null; M.look = 'you'; M.goals = [{ x: 1.4, z: -69.6 }, { x: 1.6, z: -72.6 }]; g.pip.goals = null; g.closed.S09_hatch = false; g.line('Mara', 'The hatch sticks. Lend me one piece to hold it. You’ll have it straight back.'); });
      if (!told.in) door.open = full || (door.open && over(p, door, .7));
      once('hatch', full, () => { g.say('hatch', { at: { x: 0, z: -74.7 } }); g.line('Mara', 'There. Mind the step. It’s warm inside.'); M.goals = [{ x: 0, z: -73.6 }, { x: 0, z: -79.4 }, { x: -1.6, z: -86 }, { x: .6, z: -88.6 }]; });
      once('in', p.z < -78.4, () => { door.open = true; all.forEach((f, i) => { const to = [{ x: 1.4, z: -85.6 }, { x: -3.6, z: -87.8 }, { x: 7.4, z: -84 }, { x: 3.7, z: -88.9 }][i]; f.goals = [...(f.z > -73 ? [{ x: 0, z: -73.4 }] : []), { x: 0, z: -79.6 }, to]; }); });
      once('back', told.in && t > told.in + 2.6, () => { g.shut = true; g.sendBack('S09_hatch'); g.say('returned'); g.line('Mara', 'One piece, as lent. I don’t keep what isn’t mine.'); });
      once('home', told.back && t > told.back + 3.4 && p.z < -78.4 && all.every(f => f.z < -79) && M.z < -79, () => { door.open = false; g.inside = true; g.say('slowdoor', { at: { x: 0, z: -74.7 } }); g.line('Dot', 'It’s warm. Is it allowed to be warm?'); });
      once('sorted', told.home && t > told.home + 3.2, () => { g.line('Nim', 'Do we have to be sorted here?'); g.line('Mara', 'Nothing in here gets sorted. Sit down before you fall down.'); });
      once('tools', told.home && flat(p, g.friends.Tick) < 2.2, () => g.line('Tick', 'Forty-one spanners. All different. I love every one.'));
      once('pip', told.home && flat(p, g.pip) < 1.7, () => { g.pip.wave = true; g.line('Pip', 'She said come in. To us. Nobody ever says that to us.'); }); if (told.pip && t > told.pip + 3) g.pip.wave = false;
      return true;
    }
  },
  near(g) { return g.room === 8 && rested(g) && !g.done && flat(g.p, SEAT) < 1.7 ? { id: 'sit', free: true, time: .7, at: SEAT, text: 'Hold E to sit down with everyone' } : null; },
  use(g, id) { if (id !== 'sit' || g.done) return; g.party.forEach((f, i) => { f.y = 0; f.wave = false; f.calm = i > 0; f.goals = [[{ x: 1, z: -85.7 }], [{ x: -.5, z: -86.9 }], [{ x: 4.5, z: -86 }], [{ x: 3.9, z: -88.3 }]][i]; }); g.cast.Mara.pose = 'bow'; g.line('Mara', 'Take what you need. Leave enough to keep moving.'); g.ledger.leave(); g.p.yaw = .35; g.done = true; g.say('won', { wait: 8 }); },
  goal(g) {
    const T = g.told, r = g.room - 6;
    if (r === 0) return T.dark ? 'Go through the gate' : T.fuse ? `Break the lock box by each coil: ${BOXES.filter(b => g.locks[b.id].broken).length} of 2` : T.crusher ? 'Break the Crusher' : T.magnet ? 'Break the Magnet' : 'Cross while the coil rests';
    if (r === 1) { const G = g.gantry; return G.dead ? T.gate ? 'Go through the big door' : 'It’s coming down' : !G.on ? 'Get ready' : G.open ? 'Hit the latch' : G.phase === 'B' && (G.pull || G.warn) ? 'Get behind a pillar' : G.step?.do === 'sweep' ? 'Get off the marked lane' : G.step?.do === 'slam' ? 'Move out of the square' : 'Watch for the latch'; }
    return T.back && !T.home && g.p.z > -78.4 ? 'Come back in, out of the cold' : rested(g) ? 'Sit down by the stove' : T.in ? 'Look round the workshop' : g.full('S09_hatch') ? 'Go through the hatch' : T.ask ? 'Lend the tray 1 piece' : T.meet ? 'Meet the worker' : g.p.z > GAP.z1 ? 'Dash across the conveyor' : 'Wait for the others';
  },
  hint(g) {
    const p = g.p, T = g.told, loose = g.ledger.pieces.some(q => q.mine && q.state === 'rest' && q.age > .6);
    if (g.room === 6) { if (T.fuse && !T.dark && Object.values(g.locks).some(q => !q.broken && flat(q, p) < 5)) return 'Go in as the pull ends. You have about 3 seconds'; if (g.pulled || COILS.some(c => g.coil[c.id] === 'pull' && caught(g, c, p))) return 'Get behind a metal wall. It breaks the pull'; if (g.alive.some(e => e.kind === 'magnet' && e.state === 'warn')) return 'Step behind metal, hit it, or throw a piece at it with Q'; if (T.crusher && g.alive.some(e => e.kind === 'crusher') && g.t < T.crusher + 14) return 'Lead it into a lit channel. The coil will drag it off'; }
    if (g.room === 7 && g.gantry.on && !loose) { const G = g.gantry; if (G.pull) return 'A pillar breaks the pull. So does a dash'; }
    if (g.room === 8 && p.z > GAP.z1 && p.z < GAP.z1 + 2.6) return 'Space to dash across'; return '';
  },
  task(g) { const G = g.gantry; return G && !G.dead ? [`The gantry: ${G.left} of ${GANTRY.bolts} bolts hold`, (G.left - 1 + Math.max(G.latch.hp, 0) / GANTRY.bolt) / GANTRY.bolts, 1] : null; },
  end: { title: 'Somebody opened a door', text: 'All five of you made it across the magnetic floor. Mara has a stove, a long bench and forty-one spanners. Outside, the shift is still running, and Mara wants to show you who it runs for.' },
};
