// Chapter 8, The Final Impression: break the sorter, survive the press, close the reclaimer, then choose what is left behind.
// All three scenes share one arena, so the script moves from scene to scene itself and nobody walks into one.
import { block, clamp, flat, over, wall } from '../kit.js';
import { REJECTS, endings, retrofitCost } from '../story.js';
import { fits, pushOut, sees } from '../walls.js';

// ───────── places ─────────
export const FLOOR = { x0: -13, x1: 13, z0: -12, z1: 10 }, BAYS = [{ x0: -17, x1: -13, z0: -4, z1: 4 }, { x0: 13, x1: 17, z0: -4, z1: 4 }], PORCH = { x0: -8, x1: 8, z0: 10, z1: 14 };
export const LATCH = [{ x: -5.5, z: -10.2 }, { x: 5.5, z: -10.2 }], CLAMP = { x: 0, z: -9.6 }, HATCH = { x: 0, z: -5, r: 1.6 }, SIDE = ['left', 'right'];
export const HEAD = { w: 7, l: 5.4, h: 1.6 }, LANE = { x: 6.5, w: 10 }, BAND = 7, SLOT = { x: -13.25, z: 0, half: .38 };
export const STATION = { A: { x: -9.5, z: -8 }, B: { x: 0, z: -9.6 }, C: { x: 9.5, z: -8 } };
export const DOCK = { x0: -14, x1: 14, z0: 124, z1: 140 }, SHOP = { x0: 60, x1: 84, z0: 124, z1: 140 };   // where the endings play, far behind the camera
const TRAY = { S23_left: { x: -10, z: -2.6 }, S23_right: { x: 10, z: -2.6 } }, FAR = -9999, ease = k => k * k * (3 - 2 * k);
export const T = { turn: 3.4, still: 1.9, charge: 12, open: 2.8, stay: 3.7, full: 7.5, pull: [2.6, .95, 3.2] };

// ───────── the machine ─────────
const slow = g => g.gentle ? 1.25 : 1;
/** A sorting arm: a comb that runs down a lane (axis z) or across a band (axis x). Its latch stays open for a while after the last run. */
const sweep = (g, axis, s, o = {}) => ({ kind: 'sweep', axis, s, step: 'warn', t: 0, warn: .88 * slow(g), run: 1.1, dir: axis === 'z' ? 1 : -s, legs: 1, at: axis === 'z' ? s * LANE.x : clamp(g.p.z, -7.4, 6.4), w: axis === 'z' ? LANE.w : BAND, lo: axis === 'z' ? -11.2 : -12.4, hi: axis === 'z' ? 10 : 12.4, pos: axis === 'z' ? -11.2 : s * 12.4, bat: [], opens: null, ...o });
/** The press head comes down on a rectangle. If it jams, a node on its side is open until it lifts. */
const slam = (g, o = {}) => ({ kind: 'slam', step: 'warn', t: 0, warn: 1 * slow(g), stay: .45, x: clamp(g.p.x + g.p.vx * .25, -7.8, 7.8), z: clamp(g.p.z + g.p.vz * .25, -5.8, 5.6), node: null, ...o });
const begin = (g, a) => { g.boss.act = a; g.say(a.kind === 'full' ? 'fullwarn' : 'armed', { at: { x: a.x ?? (a.axis === 'z' ? a.at : 0), z: a.z ?? (a.axis === 'z' ? 0 : a.at) }, kind: a.kind }); };
const zoneOf = a => a.kind === 'sweep' ? (a.axis === 'z' ? { x: a.at, z: (a.lo + a.hi) / 2, w: a.w, l: a.hi - a.lo } : { x: 0, z: a.at, w: a.hi - a.lo, l: a.w }) : { x: a.x, z: a.z, w: HEAD.w, l: HEAD.l };
export const rectOf = a => { const z = a.kind === 'full' ? { x: 0, z: -1, w: 26, l: 22 } : zoneOf(a); return { x0: z.x - z.w / 2, x1: z.x + z.w / 2, z0: z.z - z.l / 2, z1: z.z + z.l / 2 }; };
const box = g => g.boxes.find(b => b.kind === 'platen'), leaves = g => g.boxes.filter(b => b.kind === 'leaf'), shields = g => g.boxes.filter(b => b.kind === 'shield');
/** Close a moving box only when that leaves the player somewhere to stand. */
function close(g, b, clear = 0) {
  if (!b.open) return true; const p = g.p, r = g.form.radius; if (clear && over(p, b, r + clear)) return false;
  b.open = false; const q = pushOut({ x: p.x, z: p.z }, r, g.boxes); if (!fits(q, r - .01, g.boxes)) { b.open = true; return false; } p.x = q.x; p.z = q.z; for (const e of g.alive) pushOut(e.pos, e.radius, g.boxes); return true;
}
const finishAct = g => { const b = g.boss, a = b.act; if (a?.opens) a.opens.open = false; if (a?.node) a.node.open = false; box(g).open = true; b.act = null; };
const quiet = g => { finishAct(g); g.boss.rest = 1e9; g.zones = []; for (const e of g.alive) e.go('dead'); };

const ACT = {
  sweep(g, a, dt) {
    const p = g.p, z = zoneOf(a), r = g.form.radius;
    if (a.step === 'warn') { g.zones.push({ ...z, k: a.t / a.warn }); if (a.t >= a.warn) { a.step = 'run'; a.t = 0; a.bat = []; g.say('sweep', { at: { x: z.x, z: z.z } }); } }
    else if (a.step === 'run') {
      const k = Math.min(a.t / a.run, 1), was = a.pos; a.pos = a.dir > 0 ? a.lo + (a.hi - a.lo) * k : a.hi - (a.hi - a.lo) * k; g.zones.push({ ...z, k: -1 });
      const hits = (q, rad) => { const along = a.axis === 'z' ? q.z : q.x, off = a.axis === 'z' ? q.x : q.z; return Math.abs(off - a.at) < a.w / 2 + rad * .4 && along > Math.min(was, a.pos) - .4 - rad * .7 && along < Math.max(was, a.pos) + .4 + rad * .7; };
      const behind = q => a.axis === 'z' ? { x: q.x, z: q.z - a.dir } : { x: q.x - a.dir, z: q.z };
      if (hits(p, r)) g.hurt(17, behind(p)); for (const e of g.alive) if (!a.bat.includes(e.key) && hits(e.pos, e.radius)) { a.bat.push(e.key); g.strike(e, 2, behind(e.pos), 2, 'machine'); }
      if (k === 1) { a.t = 0; if (--a.legs > 0) { a.dir = -a.dir; a.warn = .7 * slow(g); a.step = 'warn'; g.say('armed', { at: { x: z.x, z: z.z }, kind: 'sweep' }); } else if (a.opens) { a.step = 'open'; a.opens.open = true; g.boss.opened++; g.say('opened', { at: { ...a.opens } }); } else a.step = 'back'; }
    } else if (a.step === 'open') { if (a.opens.broken || a.t > T.open * slow(g)) { a.opens.open = false; a.step = 'back'; a.t = 0; } }
    else if (a.t > .4) finishAct(g);
  },
  slam(g, a) {
    const r = rectOf(a);
    if (a.step === 'warn') { g.zones.push({ ...zoneOf(a), k: a.t / a.warn }); if (a.t < a.warn) return;
      a.step = 'down'; a.t = 0; g.say('stamp', { at: { x: a.x, z: a.z }, w: HEAD.w, l: HEAD.l }); if (over(g.p, r, g.form.radius * .3)) g.hurt(18, { x: a.x, z: a.z }); for (const e of g.alive) if (over(e.pos, r)) g.strike(e, 3, { x: a.x, z: a.z }, 2, 'machine');
      Object.assign(box(g), r); close(g, box(g)); if (a.node) { const s = g.p.x < a.x ? -1 : 1; Object.assign(a.node, { x: a.x + s * (HEAD.w / 2 + .25), z: a.z, side: s, open: true }); g.boss.opened++; g.say('opened', { at: { x: a.node.x, z: a.z } }); } }
    else if (a.step === 'down') { if (a.node?.broken) { a.node = null; a.t = Math.max(a.t, a.stay - .5); } if (a.t > a.stay * (a.node ? slow(g) : 1)) { if (a.node) a.node.open = false; box(g).open = true; a.step = 'back'; a.t = 0; g.say('lifted', { at: { x: a.x, z: a.z } }); } }
    else if (a.t > .4) finishAct(g);
  },
  /** The whole ceiling comes down. The side bays and the front step are safe, and only a light body fits the left one. */
  full(g, a) {
    if (a.step === 'warn') { for (const l of leaves(g)) close(g, l, .5); const k = a.t / a.warn; g.zones.push({ x: 0, z: -1, w: 26, l: 22, k }, ...[...BAYS, PORCH].map(b => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, w: b.x1 - b.x0 - .5, l: b.z1 - b.z0 - .5, k: -1, color: 0x7be0c8, glow: 1.6 })));
      if (a.t < a.warn) return; a.step = 'down'; a.t = 0; g.say('stamp', { at: { x: 0, z: 0 }, w: 26, l: 22, full: true }); if (over(g.p, FLOOR, -.1)) g.hurt(34, { x: 0, z: -11 }); else g.boss.dodged = true; }
    else if (a.step === 'down') { if (a.t > .9) { a.step = 'back'; a.t = 0; } }
    else if (a.t > 1) { for (const l of leaves(g)) l.open = true; finishAct(g); }
  },
};
/** What the machine does next. It never does two things at once. */
function next(g) {
  const b = g.boss, n = b.n++, live = g.targets.filter(t => !t.broken), side = g.p.x < 0 ? -1 : 1;
  if (b.phase === 'sorter') {
    const last = live.length === 1, turn = n % 3, latch = last ? live[0] : live[(n - Math.floor(n / 3)) % 2]; b.rest = last ? .8 : 1.1;
    if (turn === 2) begin(g, sweep(g, 'x', n % 2 ? 1 : -1, { legs: last ? 2 : 1 })); else begin(g, sweep(g, 'z', Math.sign(latch.x), { opens: latch, legs: last && turn === 1 ? 2 : 1 }));
  } else if (b.phase === 'press') {
    const node = live[0], second = node.id === 'node1'; if (second && !b.full) { b.full = true; b.n = 0; b.rest = .8; g.line('Compositor', 'FULL IMPRESSION. CLEAR THE BED.'); return begin(g, { kind: 'full', step: 'warn', t: 0, warn: T.full * slow(g) }); }
    const jam = n % 3 === 2; b.rest = jam ? 1.1 : .3; begin(g, slam(g, jam ? { node, stay: T.stay } : { warn: (second && n % 3 ? .85 : 1) * slow(g) }));
  } else if (b.phase === 'reclaim') {
    if (!b.sealed) { b.rest = 5.5; if (b.force > .05) { b.n--; b.rest = .3; return; } return begin(g, slam(g, { warn: 1.15 * slow(g) })); }
    b.rest = 1.25; begin(g, [() => sweep(g, 'z', side), () => slam(g), () => sweep(g, 'x', side), () => slam(g, { warn: .85 * slow(g) })][n % 4]());
  }
}
/** The reclaimer breathes in: rest, warn, pull. Each shutter that is held shut takes a share of it away. */
function pull(g, dt) {
  const b = g.boss, [rest, warn, on] = T.pull, share = 1 - b.done * .45; if (b.sealed) { b.force = Math.max(b.force - dt * 2, 0); return; }
  const was = b.breath; b.breath = (b.breath + dt / slow(g)) % (rest + warn + on); const t = b.breath, pulling = t > rest + warn, k = pulling ? 1 : t > rest ? (t - rest) / warn : -1;
  if (was <= rest && t > rest) g.say('inhale', { at: HATCH }); if (was <= rest + warn && pulling) g.say('reclaim', { at: HATCH });
  b.force = pulling ? Math.min((t - rest - warn) / .4, 1, (rest + warn + on - t) / .3) * share : 0; b.breathing = k; g.zones.push({ x: HATCH.x, z: HATCH.z, w: HATCH.r * 2 + .5, l: HATCH.r * 2 + .5, k, color: 0xb48cff, glow: 1.4 });
  if (pulling && flat(g.p, HATCH) < HATCH.r) g.hurt(14, HATCH);
  if (pulling) for (const q of g.ledger.pieces) if (q.mine && q.state === 'rest' && over(q, FLOOR) && flat(q, HATCH) > 1.8) { const d = flat(q, HATCH), v = 1.5 * b.force * dt; q.x += (HATCH.x - q.x) / d * v; q.z += (HATCH.z - q.z) / d * v; pushOut(q, .16, g.solid); }
}

// ───────── the endings ─────────
const others = g => REJECTS.filter(w => w !== 'Pip' && g.story.rescued.includes(w));
const you = (g, x, z, yaw, ...goals) => { g.epi.you = { x, z, yaw, goals, speed: 2.1 }; };
const pip = (g, x, z, goals = [], more = {}) => { g.pip = { state: 'with', x, z, yaw: 0, goals, ...more }; };
/** Put every rescued reject on the next free spot. go: where they walk, as steps from that spot. */
const pals = (g, spots, go = [], more = {}) => { g.friends = {}; others(g).forEach((who, i) => { const [x, z] = spots[i]; Object.assign(g.addFriend(who, { x, z }), { goals: go.map(([dx, dz]) => ({ x: x + dx, z: z + dz })), ...more }); }); };
const crew = (g, o) => { g.cast = {}; for (const who in o) { const [x, z, look = 'you', more = {}] = o[who]; g.actor(who, { x, z, look, yaw: typeof look === 'number' ? look : 0, ...more }); } };
const LIFT_SPOTS = [[4.4, 142.2], [5.6, 141.4], [7, 142.4], [8.2, 141.5], [6.2, 143.2]], SHOP_SPOTS = [[74.2, 131.4], [77.4, 133.2], [79, 131.2], [66.2, 133.4], [64.4, 131.6]];
/** Each beat places everyone it shows, so any beat can be cut to on its own. Lines go through say, which is silent when the ending is skipped. */
export const BEATS = {
  A: [
    { len: 5.5, run(g, say) { you(g, -8.4, -5.6, -2.7); pip(g, -7.2, -5); pals(g, [[-4.6, -5.4], [-3.6, -4.4], [-5.6, -4], [-2.6, -5.6], [-6.6, -3.4]]); crew(g, { Gauge: [-11.4, -8.6, -2.8, { pose: 'work' }], Mara: [-6.4, -8.4, 'you'] }); say('Compositor', 'EXIT ROUTE OPEN.'); say('Gauge', 'The gate stays open until all of you are through.'); } },
    { len: 8.5, run(g, say) { you(g, 0, 125.6, 0, { x: 0, z: 131.6 }, { x: 1.6, z: 134.6 }); pip(g, 1.4, 125, [{ x: 1.6, z: 130.6 }, { x: 3, z: 134 }]); pals(g, [[-1.6, 127.2], [0, 128.4], [1.8, 127.6], [-.6, 129.8], [1.2, 130]], [[3, 5], [5, 12]]); crew(g, { Gauge: [-3.8, 125.6, .5], Mara: [3.9, 125.8, -.3, { pose: 'wave' }], WorkerA: [5.4, 126, -.2] }); say('Mara', 'Mind the step. The lift takes everybody.'); } },
    { len: 11, run(g, say) { you(g, 2, 134.4, -2.1); pip(g, -1.1, 133.2, [], { calm: true, look: -.75 }); pals(g, LIFT_SPOTS); crew(g, { Gauge: [-2.5, 131.7, .75], Mara: [3.9, 125.8, -.3] }); say('Pip', 'What about the next ones?'); say('Gauge', 'The next ones won’t be ignored if I have anything to say about it.'); } },
    { len: 7, run(g, say) { you(g, 2, 134.4, 1, { x: 3.4, z: 137.6 }); pip(g, -1.1, 133.2, [{ x: 2, z: 137 }, { x: 4.4, z: 139 }]); pals(g, LIFT_SPOTS, [], { wave: true }); crew(g, { Gauge: [-2.5, 131.7, .75], Mara: [3.9, 126.8, 0, { pose: 'wave' }], WorkerA: [5.4, 126, -.2, { pose: 'wave' }] }); say('Mara', 'Go on. I’ll see that nobody shuts it.'); } },
    { len: 5.5, run(g) { you(g, 4, 138.6, .1); pip(g, 5.3, 138.9, [], { calm: true, look: .1 }); pals(g, LIFT_SPOTS, [], { calm: true, look: .15 }); crew(g, { Gauge: [-1.6, 126, 0], Mara: [1.6, 126, 0], WorkerA: [3.4, 125.4, 0] }); } },
  ],
  B: [
    { len: 6, run(g, say) { you(g, 0, -7.6, Math.PI); pip(g, 1.6, -6.4, [], { curl: .4, calm: true }); g.friends = {}; crew(g, { Mara: [5, -6.6, -2.4], Gauge: [-4.6, -6.8, 2.6] }); say('Compositor', 'RECLAMATION LINE DISCONNECTED.'); } },
    { len: 9.5, run(g, say) { you(g, 71.2, 135.6, Math.PI); pip(g, 72.8, 136, [], { calm: true }); pals(g, SHOP_SPOTS, [], { calm: true }); crew(g, { Mara: [70, 129.6, 1.2, { pose: 'work' }], Gauge: [73.4, 129.4, -1.2, { pose: 'work' }], WorkerA: [62.6, 128.4, .4, { goals: [{ x: 67.6, z: 129.6 }], speed: 1.2 }], WorkerB: [81.6, 128.6, -.4, { goals: [{ x: 76.2, z: 129.8 }], speed: 1.2 }], WorkerC: [80.6, 136.4, -1.8, { goals: [{ x: 76, z: 134.8 }], speed: 1 }] }); say('Gauge', 'One crate each. We carry it by hand from here.'); say('Mara', 'Lamps and tools first.'); } },
    { len: 10, run(g, say) { you(g, 71.2, 135.6, 2.6); pip(g, 72.6, 134.4, [], { calm: true, look: 2 }); pals(g, SHOP_SPOTS, [], { calm: true, look: Math.PI }); crew(g, { Mara: [74.2, 133.6, -1.1], Gauge: [73.4, 129.4, 0], WorkerA: [67.6, 129.6, .2], WorkerB: [76.2, 129.8, -.2] }); say('Pip', 'It’s quiet.'); say('Mara', 'We’ll have to learn to make things differently.'); } },
    { len: 5, run(g) { you(g, 70, 137.6, Math.PI); pip(g, 71.6, 137.8, [], { calm: true }); g.friends = {}; g.cast = {}; } },
    { len: 10, run(g) { you(g, -.6, 127, 0, { x: -.6, z: 137.4 }); g.epi.you.speed = 1.05; pip(g, 1, 126.2, [{ x: 1, z: 136.6 }], { calm: true }); pals(g, [[-2.6, 125.8], [2.8, 126], [-4.4, 126.6], [4.6, 126.8], [-6, 125.8]], [[0, 9.6]], { calm: true }); crew(g, { Mara: [-3.4, 128.6, 0, { goals: [{ x: -3.4, z: 138 }], speed: 1 }], Gauge: [3.6, 128.8, 0, { goals: [{ x: 3.6, z: 138.4 }], speed: 1 }], WorkerA: [-6.4, 128.2, 0, { goals: [{ x: -6.4, z: 137 }], speed: 1 }], WorkerB: [6.6, 128, 0, { goals: [{ x: 6.6, z: 137.2 }], speed: 1 }], WorkerC: [8.8, 126.6, 0, { goals: [{ x: 8.8, z: 135.6 }], speed: 1 }] }); } },
  ],
  C: [
    { len: 9.5, run(g, say) { you(g, 7.6, -6.2, 2.5); pip(g, 6.2, -5.4); g.friends = {}; crew(g, { Mara: [11.2, -8.8, -2.6, { pose: 'work' }], Gauge: [5, -8.6, 1.4, { pose: 'work' }] }); say('Mara', 'The kit fits. Let it turn.'); say('Gauge', 'Routing approved. No living shell goes down this line again.'); } },
    { len: 9, run(g) { const who = others(g)[0]; you(g, 71, 136.4, 2.8); pip(g, 66.8, 130.4, [{ x: 69.4, z: 132.2 }, { x: 72.6, z: 132.4 }], { calm: true }); pals(g, [[74, 132.4], ...SHOP_SPOTS.slice(1)]); crew(g, { Mara: [78.6, 129.2, 2.8, { pose: 'work' }], WorkerA: [66, 128.8, .6, { pose: 'work' }], ...(who ? {} : { WorkerB: [74.2, 132.4, -1.57] }) }); } },
    { len: 8.5, run(g, say) { you(g, 71.6, 135.2, 2.6); pip(g, 72.6, 132.4, [], { calm: true }); pals(g, [[74, 132.4], ...SHOP_SPOTS.slice(1)]); crew(g, { Mara: [78.6, 129.2, 2.8, { pose: 'work' }], WorkerA: [66, 128.8, .6, { pose: 'work' }], ...(others(g).length ? {} : { WorkerB: [74.2, 132.4, -1.57] }) }); say('Pip', 'Look. It doesn’t have to match.'); } },
    { len: 8, run(g) { you(g, -1, 131, .2, { x: -1, z: 135 }); pip(g, .4, 130.6, [{ x: .4, z: 134.8 }], { calm: true }); pals(g, [[-6, 134], [5.4, 134.6], [8.4, 131.6], [-8.6, 130.6], [3.4, 129.4]]); crew(g, { Mara: [-5, 128.6, .4, { pose: 'work' }], Gauge: [6.4, 128.4, -.4, { goals: [{ x: 9.6, z: 133.4 }], speed: 1 }], WorkerA: [-9.8, 134.6, 1.4, { pose: 'work' }], WorkerB: [10.4, 136, -1.6], WorkerC: [-10.6, 127.6, .8, { goals: [{ x: -4, z: 126.8 }], speed: 1.1 }] }); } },
    { len: 6.5, run(g) { you(g, -1, 135, Math.PI - .5); pip(g, .5, 135.1, [], { wave: true }); pals(g, [[-6, 132.6], [5.4, 132.6], [8.4, 130.6], [-8.6, 129.6], [3.4, 129.4]]); crew(g, { Mara: [-3.6, 129.6, .4, { pose: 'wave' }], Gauge: [6.6, 128.6, 0], WorkerA: [-9.8, 133.6, 1.4], WorkerB: [10.4, 133.8, -1.4, { pose: 'wave' }], WorkerC: [-1.4, 127.6, 0] }); } },
  ],
};
export const lasts = id => BEATS[id].reduce((n, b) => n + b.len, 0);
function choose(g, id) {
  const L = g.ledger, cost = id === 'C' ? retrofitCost(g.mass) : null; if (g.story.ending || (id === 'C' && !endings(g.story, L.reserve).C)) return;
  if (cost) { if (cost.body) L.commit(cost.body); else { L.reserve -= cost.reserve; L.given += cost.reserve; } }
  L.leave(); g.story.ending = id; g.cue = `M16${id}`; g.air = id === 'A' ? 'AM08' : 'AM10'; g.epi = { id, t: 0, beat: -1, bt: 0, free: false, you: null, cost }; g.say('chosen', { id, at: STATION[id], from: { x: g.p.x, z: g.p.z } });
}
function epilogue(g) {
  const E = g.epi, B = BEATS[E.id], p = g.p, skip = E.t > 2 && (E.skip || p.swing >= 0), say = (who, text) => g.line(who, text); E.t += g.dt; E.bt += g.dt;
  if (g.near?.id === 'wait') { if (g.hold <= (E.held ?? 0)) E.free = true; E.held = g.hold; }   // the key that chose the ending must come up before it can skip it
  if (E.beat < 0 || (!skip && E.bt >= B[E.beat].len && E.beat < B.length - 1)) { E.beat++; E.bt = 0; B[E.beat].run(g, say); }
  if (skip && E.beat < B.length - 1) { E.beat = B.length - 1; E.bt = 0; B[E.beat].run(g, () => {}); }
  const y = E.you, to = y.goals[0]; p.speed = 0; if (to) { const d = flat(y, to), v = Math.min(y.speed * g.dt, d); if (d < .06) y.goals.shift(); else { y.x += (to.x - y.x) / d * v; y.z += (to.z - y.z) / d * v; y.yaw = Math.atan2(to.x - y.x, to.z - y.z); p.speed = y.speed; } }
  for (const f of [g.pip, ...Object.values(g.friends)]) if (f.look !== undefined && !f.moving) f.yaw = f.look;
  Object.assign(p, { x: y.x, z: y.z, yaw: y.yaw, vx: 0, vz: 0, kx: 0, kz: 0, swing: -1, want: 0, rest: 1 }); g.dash.left = 0; g.dash.wait = 1;                   // the keys do nothing here except skip
  if (skip || (E.beat === B.length - 1 && E.bt >= B[E.beat].len)) { E.over = true; g.done = true; g.say('won', { quiet: true, wait: 3 }); }
}
const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

// ───────── the chapter ─────────
export default {
  chapter: 8, ready: true,
  rooms: [{ id: 'S22', chapter: 8, from: 14, spawn: { x: 0, z: 8 } }, { id: 'S23', chapter: 8, from: FAR, spawn: { x: 0, z: 8 } }, { id: 'S24', chapter: 8, from: FAR, spawn: { x: 0, z: 1 } }],
  trays: TRAY,
  scenes: {
    S22: { goal: 'Break both sorter latches', caches: { S22_left: 2, S22_right: 2 }, drops: { S22_a: 1, S22_b: 1 }, air: 'AM09' },
    S23: { caches: { S23_cache: 2, S23_spare: 2 }, drops: { S23_magnet: 1, S23_blocker: 1 }, air: 'AM09' },
    S24: { air: null },
  },
  plan: {
    decks: [{ scene: 0, ...FLOOR }, { scene: 0, ...PORCH }, ...BAYS.map(b => ({ scene: 0, ...b })), { scene: 2, ...DOCK }, { scene: 1, ...SHOP }],
    build: () => ({ doors: [], boxes: [
      ...LATCH.map(l => block(l.x, -11.25, 2.6, 1.5, 1.5, 'housing')), block(0, -11.2, 3.4, 1.7, 1.5, 'housing'),
      wall(SLOT.x - .25, SLOT.x + .25, -4, -SLOT.half, 1.5, 'leaf'), wall(SLOT.x - .25, SLOT.x + .25, SLOT.half, 4, 1.5, 'leaf'),
      block(-5.2, 1.6, 2.6, .8, 1.3, 'shield'), block(5.2, 1.6, 2.6, .8, 1.3, 'shield'), { ...block(0, 0, HEAD.w, HEAD.l, HEAD.h, 'platen'), open: true },
    ] }),
  },
  setup(g) {
    const L = g.ledger, c = g.scene.caches, r = g.room; g.pip = { state: 'away', x: -40, z: 0 }; g.epi = null; g.start = { x: g.p.x, z: g.p.z };
    for (const b of g.boxes) if (['leaf', 'shield', 'platen'].includes(b.kind)) b.open = true;
    const phase = r === 21 ? 'sorter' : r === 22 ? (g.story.pressed ? 'reclaim' : 'press') : 'off';
    g.boss = { phase, t: 0, n: 0, rest: r === 21 ? 2.8 : 2.2, act: null, opened: 0, force: 0, breath: 0, breathing: -1, charge: [0, 0], done: 0, sealed: false, full: false, sent: 0 };
    if (r === 21) { L.mint('S22_left', c.S22_left, { x: -15.4, z: 1 }); L.mint('S22_right', c.S22_right, { x: 15.4, z: 1 }); LATCH.forEach((l, i) => g.target({ id: `latch${i}`, x: l.x, z: l.z, radius: .65, hp: 6, open: false })); }
    if (r === 22) {
      if (phase === 'press') { g.shut = true; L.mint('S23_cache', c.S23_cache, { x: 15.4, z: 1 }); for (const i of [0, 1]) g.target({ id: `node${i}`, x: 0, z: -40, radius: .65, hp: 3.9, open: false, down: () => g.say('modulebroken', { at: { x: g.p.x, z: g.p.z } }) }); }
      else reclaim(g);
    }
    if (r === 23) { g.cue = 'M15'; g.actor('Mara', { x: 12, z: -5.4 }); g.actor('Gauge', { x: -12, z: -5.4 }); }
  },
  machines(g, dt) {
    const b = g.boss; g.zones = []; if (b.phase === 'off') return; b.t += dt; const a = b.act;
    if (a) { a.t += dt; ACT[a.kind](g, a, dt); } else if (['sorter', 'press', 'reclaim'].includes(b.phase) && (b.rest -= dt) <= 0) next(g);
    if (b.phase === 'reclaim') pull(g, dt);
  },
  drift(g, q) {
    const f = g.boss.force; if (!f || !over(q, FLOOR) || !sees(HATCH, q, shields(g).filter(b => !b.open))) return null; const d = flat(q, HATCH); if (d < .5) return null;
    const v = 1.55 * g.form.pull * f; return { x: (HATCH.x - q.x) / d * v, z: (HATCH.z - q.z) / d * v };
  },
  script(g, once, first) {
    const b = g.boss, t = g.t, r = g.room, [t0, t1, t2] = g.targets;
    if (r === 21) {
      b.intro = first && t < 3 && !b.moved; if (g.p.speed > 1 && t > .5) b.moved = true;
      once('hi', t > .3, () => g.line('Compositor', 'OUTPUT VARIANCE. CORRECTING.'));
      once('tip', t > 5 && first && b.opened > 0, () => g.line('Mara', 'That arm leaves its latch open when it stops. Hit it there.'));
      once('one', b.opened > 1 && !g.alive.length, () => g.spawn('sweeper', { x: g.p.x > 0 ? -9.5 : 9.5, z: -10.8 }, 'S22_a'));
      once('half', t0.broken || t1.broken, () => { g.line('Compositor', 'SORTER FAULT. REROUTING.'); g.boss.n = 0; });
      once('two', g.told.half && t > g.told.half + 7 && !g.alive.length && b.phase === 'sorter', () => g.spawn('sweeper', { x: g.p.x > 0 ? -9.5 : 9.5, z: -10.8 }, 'S22_b'));
      once('down', t0.broken && t1.broken, () => { quiet(g); b.phase = 'turn'; b.t = 0; g.say('turning', { at: CLAMP }); g.line('Compositor', 'SORTING ERROR. COMPRESSING.'); });
      if (g.told.down && b.t > T.turn) { g.story.pressed = false; g.enter(22); }
      return true;
    }
    if (r === 22) {
      if (b.phase === 'press') {
        once('tip', b.opened > 0 && first, () => g.line('Gauge', 'It has jammed. There is a node on the side of the head.'));
        once('bays', b.full && first, () => g.line('Gauge', 'Get into a side bay, or back to the front step.'));
        once('jam', t0.broken && t1.broken, () => { quiet(g); b.phase = 'jammed'; b.t = 0; g.say('turning', { at: CLAMP }); g.line('Compositor', 'COMPRESSION FAILED. RECLAMATION IN PROGRESS.'); });
      } else if (b.phase === 'jammed') {
        if (b.t > T.turn) {                                                                        // the third stage has its own checkpoint inside this scene
          const had = g.ledger.lost; g.ledger.leave(); g.vitals.reset(); g.story.pressed = true; g.saved = g.snapshot(); g.say('enter', { room: 22, lost: g.ledger.lost - had }); g.told = {}; g.t = 0; Object.assign(b, { phase: 'reclaim', t: 0, n: 0, rest: 4, opened: 0 }); reclaim(g);
        }
      } else if (b.phase === 'reclaim') bypass(g, once, first);
      else if (b.phase === 'console') { /* it waits for you */ }
      else if (b.phase === 'still') {
        once('halt', b.t > T.still, () => { g.cue = 'M15'; g.line('Compositor', 'RECLAMATION HALTED. MANUAL ROUTING REQUIRED.'); g.line('Mara', 'That’s it. The seal is open.'); g.line('Gauge', 'Your route is now available.'); g.line('Pip', 'Loose? Are you still there?'); });
        if (b.t > T.still + 2.4) g.enter(23);
      }
      return true;
    }
    if (g.epi) { epilogue(g); return true; }
    if (flat(g.p, g.start) > 2.4) b.ready = true;                                                  // you arrive holding E beside one of the stations
    once('pip', t > 9, () => { g.pip = { state: 'with', x: -9.5, z: -10.6, yaw: 0, goals: null }; g.say('door', { at: STATION.A }); g.line('Pip', 'There you are.'); });
    for (const [id, who, text] of [['A', 'Gauge', 'I can hold the next cycle long enough for you to leave. I cannot promise more.'], ['B', 'Gauge', 'That breaker stops the line for good. The workshops run on what it makes.'], ['C', 'Mara', endings(g.story, g.ledger.reserve).C ? 'We can rebuild it to eat scrap and nothing else. It needs a little of you.' : 'I can’t rebuild it with what we have. The other two still work.']]) once(`near${id}`, b.ready && t > 4 && flat(g.p, STATION[id]) < 3.2, () => g.line(who, text));
    return true;
  },
  near(g) {
    const p = g.p, b = g.boss;
    if (g.epi) return g.epi.t > 2 && g.epi.free ? { id: 'skip', free: true, time: .05, at: p, text: 'Press E to skip' } : { id: 'wait', free: true, time: Infinity, at: p, text: '' };
    if (b.phase === 'console' && flat(p, CLAMP) < 2.3) return { id: 'stop', free: true, time: 1.2, at: CLAMP, text: 'Hold E to stop the press' };
    if (g.room !== 23 || !b.ready) return null; const id = Object.keys(STATION).find(k => flat(p, STATION[k]) < 2.2), E = endings(g.story, g.ledger.reserve), at = STATION[id]; if (!id) return null;
    if (id === 'C' && !E.C) return { id: 'closed', free: true, time: Infinity, at, text: `This one is closed. Still missing: ${list(E.missing)}` };
    return { id, free: true, time: 1, at, text: { A: 'Hold E to leave by the dock. Everyone with you gets out. The factory keeps running as it is', B: 'Hold E to stop the old line for good. Nobody is sorted again, and the workers lose their supplies', C: retrofitCost(g.mass).body ? 'Hold E to rebuild the line to run on scrap. It takes 2 pieces of your body for good' : 'Hold E to rebuild the line to run on scrap. You are small, so it takes 2 from the spare metal' }[id] };
  },
  use(g, id) {
    if (id === 'skip') g.epi.skip = true; else if (id in STATION) choose(g, id);
    else if (id === 'stop') { quiet(g); Object.assign(g.boss, { phase: 'still', t: 0, force: 0 }); g.cue = ''; g.air = ''; g.say('halted', { at: CLAMP }); }
  },
  goal(g) {
    const b = g.boss, a = b.act;
    if (g.room === 21) return b.phase === 'turn' ? 'The machine is turning. Get ready' : g.targets.some(q => q.open) ? 'Hit the open latch' : 'Dodge the arm, then hit the latch it opens';
    if (g.room === 22) {
      if (b.phase === 'press') return a?.kind === 'full' ? (a.step === 'warn' ? 'Get off the main floor' : 'Hold on') : g.targets.some(q => q.open) ? 'Hit the node on the side of the press' : 'Dodge the press until it jams';
      if (b.phase === 'jammed') return 'Something else is opening'; if (b.phase === 'console') return 'Stop the press at the console'; if (b.phase === 'still') return ''; if (b.sealed) return 'Break the clamp over the console';
      const empty = SIDE.filter((s, i) => b.charge[i] < 1 && !g.full(`S23_${s}`)); return !empty.length ? 'Keep the trays filled' : `Lend a piece to the ${empty.join(' and ')} tray${empty.length > 1 ? 's' : ''}`;
    }
    return g.epi ? '' : 'Choose what happens now. Walk up to a station';
  },
  task(g) {
    const b = g.boss, a = b.act, part = q => 1 - q.reduce((n, t) => n + Math.max(t.hp, 0), 0) / q.reduce((n, t) => n + t.max, 0);
    if (b.phase === 'sorter') return ['Sorter latches', part(g.targets)]; if (b.phase === 'press') return a?.kind === 'full' ? ['The whole press is coming down', a.step === 'warn' ? a.t / a.warn : 1, 1] : ['Press nodes', part(g.targets)];
    if (b.phase === 'reclaim') { if (b.sealed) return ['Console clamp', part(g.targets)]; return [`Shutters closing: left ${Math.floor(b.charge[0] * 100)}%, right ${Math.floor(b.charge[1] * 100)}%`, (b.charge[0] + b.charge[1]) / 2]; } return null;
  },
  hint(g) {
    const b = g.boss, a = b.act; if (g.room === 21) return g.t < 16 && !g.targets.some(q => q.open) && a ? 'Step out of the marked lane, or dash through the arm with Space' : g.mass < 4 && g.ledger.pieces.some(q => !q.mine) && !a ? 'There is loose type in both side bays' : '';
    if (a?.kind === 'full' && a.step === 'warn') return g.p.form === 'light' ? 'You fit through the gap on the left. The right bay and the front step are safe too' : 'The right bay and the front step are safe. Only a light body fits the gap on the left';
    if (b.phase === 'reclaim' && !b.sealed) return b.force > .1 && flat(g.p, HATCH) < 7 ? 'Get behind a shield, or walk against the pull. It drags a heavy body harder' : g.ledger.spare < 1 ? 'There is loose type on the front step. R calls back your own pieces' : '';
    return g.room === 23 && !g.epi && !b.ready ? 'It is safe now. Step back and look at all three stations' : '';
  },
  end: {
    title: g => ({ A: 'THE DOOR IS OPEN.', B: 'THE MACHINES ARE QUIET.', C: 'NOTHING HERE IS WASTE.' }[g.story.ending] ?? 'THE PRESS HAS STOPPED.'),
    text(g) {
      const id = g.story.ending, out = REJECTS.filter(w => g.story.rescued.includes(w)), left = REJECTS.filter(w => !out.includes(w)), miss = endings(g.saved.story, g.saved.ledger.reserve).missing;
      const who = `${list(out)} got out with you.${left.length ? ` You never found ${left.length > 1 ? `${left.slice(0, -1).join(', ')} or ${left.at(-1)}` : left[0]}.` : ' That is all six.'}`;
      const what = { A: 'The gate behind you is still open, and the factory is still running. Gauge has promised to report the fault. A promise is not a repair.', B: 'Nobody will be sorted again. The workshops are dark, and winter supplies will be short. Gauge and Mara are carrying what they can by hand.', C: `The line runs again, on scrap and on what people choose to give. ${g.epi?.cost?.body ? 'You are two pieces smaller, and still yourself.' : 'The spare metal paid for it, so you kept all of yourself.'} The dock has started to look like a street.` }[id] ?? '';
      return `${who} ${what}${id !== 'C' && miss.length ? ` There was a third way. It needed ${list(miss)}, and Chapter 7 is the last place to get that.` : ''}`;
    },
  },
};
/** The third stage: feed the two bypass trays, then break the clamp. */
function reclaim(g) {
  g.shut = false; g.targets = []; g.target({ id: 'clamp', x: CLAMP.x, z: CLAMP.z, radius: .7, hp: 9, open: false }); g.ledger.mint('S23_spare', g.scene.caches.S23_spare, { x: -5, z: 12 }); g.boss.rest = 4;
  SIDE.forEach((s, i) => { const id = `S23_${s}`; g.marks[s] = { ...TRAY[id], r: .9, off: true, hit(e) { if (g.ledger.eject(id, 1, { ...TRAY[id], y: .7 }, { state: 'fly', dx: Math.sin(e.yaw + .5), dz: Math.cos(e.yaw + .5), gone: 4.5, struck: [e.key], knocked: true }).length) g.say('knocked', { at: TRAY[id] }); } }; });
}
function bypass(g, once, first) {
  const b = g.boss, t = g.t, clamp_ = g.targets[0];
  if (!b.sealed) {
    for (const s of shields(g)) close(g, s, .35);
    SIDE.forEach((s, i) => { const id = `S23_${s}`, full = g.full(id); g.marks[s].off = !full || b.charge[i] >= 1; if (full && b.charge[i] < 1 && (b.charge[i] = Math.min(b.charge[i] + g.dt / T.charge, 1)) === 1) { b.done++; g.closed[id] = true; g.sendBack(id); g.say('shut', { at: TRAY[id], side: s }); if (b.done === 1) g.line('Compositor', 'INTAKE LOW.'); } });
    once('gauge', t > 1.6 && first, () => g.line('Gauge', 'Those two trays shut the intake. They only need a piece each.'));
    once('magnet', t > 3.5, () => g.spawn('magnet', { x: g.p.x > 0 ? -9.5 : 9.5, z: -10.6 }, 'S23_magnet'));
    once('blocker', g.told.magnet && !g.alive.length && t > g.told.magnet + 1 && b.charge[0] + b.charge[1] > .25, () => g.spawn('blocker', { x: g.p.x > 0 ? -9.5 : 9.5, z: -10.6 }, 'S23_blocker'));
    for (const e of g.alive) if (e.kind === 'blocker') { if (e.state === 'chase') e.wants = SIDE.find(s => !g.marks[s].off) ?? 'you'; }
    if (b.done === 2) { b.sealed = true; b.rest = Math.max(b.rest, 1.6); clamp_.open = true; for (const s of shields(g)) s.open = true; for (const s of SIDE) g.marks[s].off = true; for (const e of g.alive) e.wants = 'you'; g.say('opened', { at: { ...CLAMP } }); g.line('Compositor', 'INTAKE LOST. CLAMP ENGAGED.'); }
  } else once('clamp', clamp_.broken, () => { quiet(g); b.phase = 'console'; g.say('turning', { at: CLAMP }); g.line('Mara', 'The console! Shut it down!'); });
}
