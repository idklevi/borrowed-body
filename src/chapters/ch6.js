// Chapter 6, The Loading Docks: the first time outdoors. Open the gate, see the cart across the yard, ready the exit, and go back in alone.
import { block, clamp, flat, over, wall } from '../kit.js';

const GATE = 9, FERRY = 15, READY = 2.6, HALF = .95, PACE = 1.05;       // seconds to open, to cross, to ready the exit; half the cart; its speed
/** The cart's track, corner by corner: the yard, the crossing, then the far side up to the lift. */
export const TRACK = [{ x: 2, z: -21.5 }, { x: 8.5, z: -21.5 }, { x: 8.5, z: -30 }, { x: -5, z: -30 }, { x: -5, z: -60.4 }, { x: 15.4, z: -60.4 }];
const RUNS = TRACK.slice(1).map((q, i) => flat(q, TRACK[i])), END = RUNS.reduce((a, b) => a + b);
/** Where the cart is after s metres. */
export const along = s => { let i = 0; while (i < RUNS.length - 1 && s > RUNS[i]) s -= RUNS[i++]; const a = TRACK[i], b = TRACK[i + 1], k = clamp(s / RUNS[i], 0, 1); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
export const STOP = { points: RUNS[0], corner: RUNS[0] + RUNS[1], ferry: RUNS[0] + RUNS[1] + RUNS[2] + 11.2, over: RUNS[0] + RUNS[1] + RUNS[2] + 15.8, end: END };
export const AT = { points: { x: 10.7, z: -19.6 }, lift: { x: 14.5, z: -60 }, rail: { x: 11, z: -49.6 }, panel: { x: 11, z: -64.2 }, door: { x: 0, z: -77 } };
const SEATS = { Pip: [0, -.62], Tick: [-.58, -.2], Nim: [.58, -.2], Dot: [0, .02], Kit: [-.45, .58], Loop: [.45, .58] };
const STAND = { Tick: [12.65, -57.9], Kit: [13.25, -58.9], Dot: [15, -58.8], Nim: [15.8, -57.9], Loop: [16.45, -58.6] }, HOME = { x: 14.25, z: -57.9 };

const gap = (q, c) => Math.hypot(Math.max(Math.abs(q.x - c.x) - HALF, 0), Math.max(Math.abs(q.z - c.z) - HALF, 0));
const place = (g, s) => { const c = g.cart, q = along(s), b = g.boxes.find(o => o.kind === 'cart'); Object.assign(c, q, { s }); Object.assign(b, { x0: q.x - HALF, x1: q.x + HALF, z0: q.z - HALF, z1: q.z + HALF }); if (g.captive) g.captive.at = { x: q.x, z: q.z }; if (g.marks.cart) Object.assign(g.marks.cart, q); seat(g); };
/** The cart never pushes anyone: if its next step would touch you or a machine, it waits. */
function roll(g, ds) {
  const c = g.cart, n = along(clamp(c.s + ds, 0, END)); for (const [q, r, who] of [[g.p, g.form.radius + .12, 'you'], ...g.alive.map(e => [e.pos, e.radius + .3, 'them'])]) { const d = gap(q, n); if (d < r && d < gap(q, c) - 1e-6) { c.why = who; return false; } }
  place(g, clamp(c.s + ds, 0, END)); return true;
}
/** Everyone on the cart moves with it. */
function seat(g) { if (!g.cart.riders) return; for (const [who, [x, z]] of Object.entries(SEATS)) { const f = who === 'Pip' ? g.pip : g.friends[who]; if (f?.state === 'ride') Object.assign(f, { x: g.cart.x + x, z: g.cart.z + z, y: .62 }); } }
const extra = (g, id, x, z) => { if (g.p.form === 'heavy') g.spawn('sweeper', { x, z }, id); };
const loud = (g, text, who = 'Gauge') => { g.say('speaker'); g.line(who, text); };

export default {
  chapter: 6, ready: true,
  rooms: [{ id: 'S16', chapter: 6, from: 22, spawn: { x: 0, z: 18.4 } }, { id: 'S17', chapter: 6, from: -16, spawn: { x: -6, z: -19.6 } }, { id: 'S18', chapter: 6, from: -48, spawn: { x: 3, z: -49.4 } }],
  trays: { S16_gate: { x: -1.6, z: -9.4 }, S17_platform: { x: -.4, z: -36.8 }, S18_release: { x: 8.4, z: -52.4 } },
  scenes: { S16: { air: 'AM08', drops: { S16_a: 1 } }, S17: { air: 'AM08', drops: { S17_thief: 1 } }, S18: { air: 'AM08', caches: { S18_cache: 1 } } },
  plan: {
    decks: [
      { scene: 0, x0: -5, x1: 5, z0: 10, z1: 20 }, { scene: 0, x0: -12, x1: 12, z0: -12, z1: 10 }, { scene: 0, x0: -8, x1: -4, z0: -18, z1: -12, way: true },
      { scene: 1, x0: -12, x1: 12, z0: -39, z1: -18 },
      { scene: 2, x0: -12, x1: 12, z0: -66, z1: -48 }, { scene: 2, x0: -10, x1: -6, z0: -71, z1: -66, way: true }, { scene: 2, x0: 5, x1: 9, z0: -71, z1: -66, way: true }, { scene: 2, x0: -11, x1: 10, z0: -77, z1: -71 }, { scene: 2, x0: -2.5, x1: 2.5, z0: -83, z1: -77, way: true },
    ],
    bridge: { x0: 1.5, x1: 4.5, z0: -48, z1: -39 },
    spans: { ferry: { x0: -7.2, x1: -2.8, z0: -48, z1: -39 }, lift: { x0: 12, x1: 17, z0: -63, z1: -57 } },     // nobody walks on the ferry: it stays closed
    build: () => ({
      doors: [wall(-8, -4, -13, -12.5, 1.7, 'shutter'), wall(-2.5, 2.5, -78, -77.5, 1.7, 'shutter')],
      boxes: [block(7.4, -2.2, 2.6, 1.6, 1.25), block(-7.6, 2.6, 1.6, 2.8, 1.25), block(9.8, -9, 1.6, 1.6, 1.25),
        block(1.2, -25.8, 2.8, 1.6, 1.25), block(-9.4, -24.6, 1.6, 2.6, 1.25), block(4.4, -34.6, 2.6, 1.4, 1.25), block(10.4, -36.6, 1.6, 2.2, 1.25),
        block(-9.6, -61.6, 2.6, 1.6, 1.25), block(-1, -56, 3, 1, .55, 'bench'), { ...block(TRACK[0].x, TRACK[0].z, HALF * 2, HALF * 2, .8, 'cart') }],
    }),
  },
  setup(g) {
    const L = g.ledger, c = g.scene.caches, r = g.room - 15, wait = (who, x, z, state = 'wait') => { g.friends[who] = { state, x, z, y: 0, yaw: 0, goals: null, calm: true }; };
    Object.assign(g, { air: 'AM08', crank: 0, ferry: 0, gust: 0, turned: false, gaze: 0, cart: { s: 0, x: 0, z: 0, jam: 0, why: null, back: 0, riders: r < 2 } }); g.pip.y = 0;
    if (r === 0) {
      for (const [who, x] of [['Kit', -.9], ['Loop', .1]]) g.addFriend(who, { x: g.p.x + x, z: g.p.z + 1 }); for (const who of ['Tick', 'Nim', 'Dot']) wait(who, 0, 0, 'ride');
      L.mint('S16_cache', c.S16_cache, { x: 8.6, z: 4.4 }); place(g, 0);
    }
    if (r === 1) {
      g.pip.state = 'ride'; for (const who of ['Tick', 'Nim', 'Dot', 'Kit', 'Loop']) wait(who, 0, 0, 'ride'); L.mint('S17_cache', c.S17_cache, { x: -9.6, z: -28.4 });
      g.captive = { id: 'S17', name: 'the cart', who: [], at: {}, grab: 0, held: false, gone: 0, open: false, time: 11 }; g.actor('Mara', { x: 9.4, z: -57.6 });
      g.marks.cart = { x: 0, z: 0, r: 1.25, hit: (e, damage) => { const c = g.cart; if (g.told.landed) return; c.jam = Math.max(c.jam, e.kind === 'blocker' ? 1.6 : 1.1); if (e.kind === 'blocker') c.back = 1.6; g.say('bumped', { at: { x: c.x, z: c.z }, hard: damage > 20 }); } };
      place(g, 0);
    }
    if (r === 2) {
      g.spans.lift.open = true; for (const who in STAND) wait(who, ...STAND[who]); place(g, END); L.mint('S18_cache', c.S18_cache, { x: -8, z: -68.6 });
      g.actor('Mara', { x: 9.4, z: -57.6 }); g.actor('Gauge', { x: 4.2, z: -75.4 });
    }
  },
  /** The gusts, and everything the cart does. */
  machines(g, dt) {
    const k = g.t % 12; g.gust = g.room === 17 ? 0 : clamp(Math.min((k - 8.6) / .5, (11.6 - k) / .5), 0, 1); g.gusting = k > 7.6 && k < 11.6; g.gaze = Math.max(g.gaze - dt, 0);
    const c = g.cart; c.why = null; c.v = 0; if (g.room !== 16 || g.captive?.grab >= 1 || g.t < 2.6) return; const s = c.s; c.jam = Math.max(c.jam - dt, 0);
    if (g.told.landed) { if (c.s < END) place(g, Math.min(c.s + 4.2 * dt, END)); }
    else if (g.alive.some(e => e.latched)) c.why = 'held';
    else if (c.s >= STOP.ferry) {
      const full = g.full('S17_platform'); g.ferry = clamp(g.ferry + (full ? dt / FERRY : -dt / FERRY / 4), 0, 1); if (!full) c.why = 'tray'; place(g, STOP.ferry + (STOP.over - STOP.ferry) * g.ferry);
    }
    else if (c.back > 0) { const d = Math.min(3 * dt, c.back); c.back = roll(g, -d) ? c.back - d : 0; c.why = 'jam'; }
    else if (c.jam > 0) c.why = 'jam';
    else if (!g.turned && c.s >= STOP.points) c.why = 'points';
    else roll(g, Math.min(PACE * dt, (g.turned ? STOP.ferry : STOP.points) - c.s));
    c.v = (c.s - s) / dt;
  },
  /** Wind off the sea. The lighter you are, the more it moves you. */
  drift(g, q) { return g.gust ? { x: g.gust * { light: 1.5, balanced: .8, heavy: .25 }[q.form], z: 0 } : null; },
  script(g, once, first) {
    const t = g.t, p = g.p, dt = g.dt, r = g.room - 15, T = g.told, since = (k, s) => T[k] && t > T[k] + s;
    if (r === 0) {
      const id = 'S16_gate', full = g.full(id); g.closed[id] = !T.beaten;
      once('in', t > .7, () => { if (first) g.line('Pip', 'Is that... outside?'); });
      once('out', p.z < 11.5, () => g.say('reveal'));
      once('loop', since('out', 1) && first, () => { g.line('Loop', 'Where does it stop?'); g.line('Kit', 'I don’t think it does.'); });
      once('foe', since('out', 2.4) || p.z < 2, () => { g.spawn('sweeper', { x: -2, z: -8 }, 'S16_a'); g.spawn('sweeper', { x: 9.6, z: -5.6 }, 'S16_b'); });
      once('status', since('foe', 3.5), () => { if (first) loud(g, 'Dock status. Cargo lift ready. Yard queue not cleared. Gate held shut.'); });
      once('beaten', T.foe && !g.alive.length, () => { if (first) g.line('Kit', 'That tray opens the gate. It wants two of you.'); });
      once('lent', T.beaten && g.tray(id).held > 0, () => { g.spawn('sweeper', { x: 10, z: 7.6, wants: 'tray' }, 'S16_c'); });
      once('more', g.crank > .2, () => { g.spawn('sweeper', { x: -10.4, z: 7.6, wants: 'tray' }, 'S16_d'); extra(g, 'S16_x', 10.4, -4); });
      once('last', g.crank > .6, () => { g.spawn('sweeper', { x: 10.4, z: -6.4, wants: 'tray' }, 'S16_e'); });
      if (T.beaten && !T.open) g.crank = clamp(g.crank + (full ? dt / GATE : -dt / GATE / 3), 0, 1);
      once('open', g.crank === 1, () => { g.shut = true; g.doors[0].open = true; g.say('door', { at: { x: -6, z: -12.7 } }); g.sendBack(id); if (first) g.line('Pip', 'It’s open! There’s Tick! They’ve got a cart!'); });
    }
    if (r === 1) {
      if (g.guard(dt)) return true; const c = g.cart, id = 'S17_platform'; g.closed[id] = c.s < STOP.ferry;
      once('hi', t > .5, () => { if (first) g.line('Tick', 'Everybody on? Good. Keep the way clear!'); });
      once('one', t > 3, () => { g.spawn('sweeper', { x: 10.6, z: -28, wants: 'cart' }, 'S17_a'); g.spawn('sweeper', { x: -10.4, z: -34 }, 'S17_b'); });
      once('offer', t > 6, () => { if (first) loud(g, 'If you open that door now, you can leave. I can hold the next cycle for a little while.'); });
      once('points', c.s >= STOP.points, () => { if (!g.turned && first) g.line('Tick', 'Wrong track! This one goes back to sorting. Pull the switch!'); });
      once('plough', g.turned, () => { g.spawn('blocker', { x: 0, z: -33, wants: 'cart' }, 'S17_plough'); extra(g, 'S17_x', -10.6, -20.4); if (first) g.line('Kit', 'It’s coming for the cart! Get behind it!'); });
      once('thief', c.s > STOP.points + 5.5 && !g.alive.length || c.s > STOP.corner + 1, () => { g.spawn('collector', { x: -10.4, z: -20.4 }, 'S17_thief'); if (first) g.line('Nim', 'The cage one. It’s looking at us.'); });
      once('two', c.s > STOP.corner + 6 && !g.alive.some(e => e.kind === 'collector') || c.s > STOP.ferry - 6, () => { g.spawn('sweeper', { x: 10.6, z: -20.4, wants: 'cart' }, 'S17_c'); });
      once('edge', c.s >= STOP.ferry, () => { g.vitals.reset(); g.say('tell', { text: 'Patched up', time: 1.6 }); if (first) g.line('Dot', 'That’s a long way down. Is it meant to move?'); });
      once('lent', T.edge && g.tray(id).held > 0, () => { g.spawn('sweeper', { x: 10.4, z: -21, wants: 'tray' }, 'S17_d'); g.spawn('sweeper', { x: -10.4, z: -21, wants: 'tray' }, 'S17_e'); });
      once('again', g.ferry > .4, () => { g.spawn('blocker', { x: 7.6, z: -24 }, 'S17_plough2'); extra(g, 'S17_y', -10.6, -33); });
      once('end', g.ferry > .62, () => { g.spawn('sweeper', { x: -10.4, z: -21, wants: 'tray' }, 'S17_f'); });
      once('landed', g.ferry === 1, () => { g.shut = true; g.captive.open = true; g.marks.cart.off = true; g.sendBack(id); g.say('landed', { at: { x: c.x, z: c.z } }); if (first) g.line('Tick', 'We’re over! We’re over!'); });
      once('could', since('landed', 1.5) && !g.alive.length, () => { if (first) { g.line('Pip', 'We could go...'); g.line('Pip', 'But they’re still sorting people.'); g.line('Mara', g.story.kit ? 'The repair kit is ready. We have a choice.' : 'The lift is ready. We have a choice.'); } });
      once('clear', T.landed && !g.alive.length && c.s >= END, () => { g.bridge.open = true; g.say('bridge', { out: true, at: { x: 3, z: -43 } }); });
    }
    if (r === 2) {
      const id = 'S18_release', s = g.tray(id); for (const who in STAND) { const f = g.friends[who], to = Math.atan2(p.x - f.x, p.z - f.z); f.yaw += Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)) * (1 - Math.exp(-4 * dt)); }
      once('ask', t > 1, () => { if (first) { g.line('Pip', 'If we go... what happens to the next ones?'); } });
      if (!T.ready) g.crank = clamp(g.crank + (g.full(id) ? dt / READY : -dt / READY), 0, 1);
      once('ready', g.crank === 1, () => { g.say('seal', { at: AT.lift }); g.line('Notice', 'EXIT READY. FINAL SEAL LOCKED.'); loud(g, 'I can lock the exit route. The old controller still owns its final seal.'); g.line('Mara', 'Let’s get control of it, then decide.'); });
      once('home', T.ready && (!s.held || since('ready', 9)), () => { g.shut = true; g.sendBack(id); g.pip.goals = [{ x: 11, z: -57.6 }, HOME]; g.line('Pip', 'You don’t have to give me every part of yourself.'); });
      once('wing', since('home', 5) && since('ready', 9), () => { g.doors[1].open = true; g.say('door', { at: { x: 0, z: -77.7 } }); });
      once('leave', T.wing && p.z < -71.4, () => { g.say('leave'); g.line('Pip', 'We’ll be right here.'); });
      if (T.wing && p.z < -79) { p.yaw = Math.atan2(AT.lift.x - p.x, AT.lift.z - p.z); g.ledger.leave(); g.done = true; g.say('won', { quiet: true, wait: 8 }); return true; }
    }
  },
  near(g) {
    const p = g.p, r = g.room - 15, T = g.told;
    if (r === 1 && !g.turned && flat(p, AT.points) < 1.9) return { id: 'points', free: true, time: .7, at: AT.points, text: 'Hold E to switch the track to the cargo lift' };
    if (r !== 2) return null;
    if (T.ready && !T.seen && flat(p, AT.panel) < 1.7) return { id: 'panel', free: true, time: .4, at: AT.panel, text: 'Hold E to check the exit' };
    if (T.home && !T.bye && over(p, g.spans.lift, .3)) return { id: 'bye', free: true, time: .5, at: AT.lift, text: 'Hold E to say goodbye' };
    if (!g.gaze && !T.gazed && flat(p, AT.rail) < 1.8) return { id: 'rail', free: true, time: .5, at: AT.rail, text: 'Hold E to look out over the water' };
    return null;
  },
  use(g, id) {
    if (id === 'points') { g.turned = true; g.say('points', { at: AT.points }); }
    if (id === 'panel') { g.told.seen = g.t; g.line('Notice', 'EXIT READY. FINAL SEAL LOCKED. RELEASE FROM THE MAIN CONTROLLER ONLY.'); }
    if (id === 'bye') { g.told.bye = g.t; for (const who in STAND) g.friends[who].wave = true; g.line('Tick', 'Go on. We’ll keep it warm.'); g.line('Nim', 'You can see everything from here.'); g.line('Dot', 'Come back the same shape. Or a different one.'); }
    if (id === 'rail') { g.told.gazed = g.t; g.gaze = 6; }
  },
  goal(g) {
    const r = g.room - 15, T = g.told, c = g.cart, left = id => { const s = g.tray(id); return s.need - s.held; }, n = k => `${k} piece${k > 1 ? 's' : ''}`;
    if (r === 0) return !T.out ? 'Go outside' : !T.beaten ? 'Break the machines at the gate' : T.open ? 'Go through the gate' : left('S16_gate') ? `Lend the gate tray ${n(left('S16_gate'))}` : 'Keep them off the tray';
    if (r === 1) {
      if (g.captive.grab >= 1) return ''; if (T.clear) return 'Cross to the cargo lift'; if (T.landed) return g.alive.length ? 'Break the last machines' : 'Wait for the cart to reach the lift';
      return c.why === 'held' ? 'Hit the Collector off the cart' : c.why === 'points' ? 'Pull the track switch' : c.s >= STOP.ferry ? (left('S17_platform') ? `Lend the platform tray ${n(left('S17_platform'))}` : 'Keep them off the tray') : 'Keep the way clear';
    }
    return !T.ready ? (left('S18_release') ? 'Lend the release 1 piece' : 'The exit is getting ready') : !T.home ? 'Press R to take your piece back' : T.wing ? 'Disable the final reclamation lock' : 'Say goodbye. The wing is opening';
  },
  hint(g) {
    const T = g.told, c = g.cart; if (g.room === 16 && c.why === 'you') return 'You are standing in the cart’s way';
    if (g.room === 16 && c.why === 'them') return 'A machine is blocking the cart'; if (g.room === 17 && T.ready && !T.home) return 'R calls your piece back from the tray';
    if (g.gust && g.p.form === 'light' && !g.alive.length) return 'The wind moves a light body more'; return '';
  },
  task(g) {
    const c = g.cart, T = g.told, r = g.room - 15; if (r === 0) return g.crank > 0 && !T.open ? [g.full('S16_gate') ? 'The gate is opening' : 'Slipping shut: the tray needs 2 pieces', g.crank, !g.full('S16_gate')] : null;
    if (r === 2) return g.crank > 0 && !T.ready ? ['Readying the exit', g.crank] : null; if (T.landed) return null; if (g.captive?.grab > .02) return ['The Collector is taking the cart', g.captive.grab, 1];
    if (c.s >= STOP.ferry) return [c.why ? 'Stopped: the tray needs 2 pieces' : 'The platform is carrying them over', g.ferry, !!c.why];
    return [{ you: 'The cart is waiting for you to move', them: 'The cart is blocked', jam: 'The cart was knocked back', points: 'The cart needs the switch' }[c.why] ?? 'The cart is on its way', c.s / STOP.ferry, !!c.why && c.why !== 'points'];
  },
  end: { title: 'The way out is ready', text: 'Six rejects are waiting at the cargo lift. Its last seal answers only to the old controller. Somebody has to go back in and turn it off.' },
};
