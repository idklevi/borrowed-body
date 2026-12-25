// Chapter 4, The Useful Ones: a place where people live, the line that feeds it, and a cart that proves there is another way.
import { block, clamp, flat, wall } from '../kit.js';

// S10. Where things stand in the homes
export const HOME = { crank: { x: 8.8, z: 1.4 }, lift: { x0: 11, x1: 14.6, z0: -6.4, z1: -2.4 }, high: 3.4, bench: { x: -14.2, z: -.8 }, bin: { x: 4.4, z: -10.2 },
  lamps: [{ x: -6.8, z: 6.6, by: { x: -5.4, z: 6.2 } }, { x: -13.4, z: 3.6, by: { x: -12.2, z: 2.6 } }, { x: -.6, z: -9.4, by: { x: .8, z: -8.8 } }] };
// S11. Two supports 8 apart, what the Collector wants, and the hatches the machines come out of
export const LINE = { left: { x: -4, z: -31 }, right: { x: 4, z: -31 }, parts: { x: 0, z: -24.4 }, doors: { left: { x: -9, z: -38.4 }, right: { x: 9, z: -38.4 } }, y: 4.3, balcony: { x: 7, z: -43.6, y: 2.2 } };
export const HOLD = 66, FULL = 100, MEND = 35, SIDES = ['left', 'right'];
/** When each machine comes, by seconds of work done on the jam. A heavy body brings the ones marked `big` as well. */
export const WAVES = [
  [0, 'blocker', 'left', 'left'], [3, 'sweeper', 'right', 'you'], [9, 'sweeper', 'right', 'right'], [13, 'collector', 'right', 'parts'], [16, 'sweeper', 'left', 'you'], [18, 'sweeper', 'left', 'you', 'big'], [22, 'blocker', 'right', 'right'], [26, 'sweeper', 'left', 'left'],
  [31, 'sweeper', 'right', 'tray'], [34, 'blocker', 'left', 'left'], [39, 'sweeper', 'right', 'you'], [43, 'collector', 'left', 'parts'], [46, 'sweeper', 'right', 'right'], [49, 'blocker', 'right', 'right'], [54, 'sweeper', 'left', 'you'], [56, 'sweeper', 'right', 'you', 'big'], [60, 'sweeper', 'left', 'left']];
// S12. The track: places on it, and which place comes after which. a, b and c are the three switches
export const TRACK = { S: { x: -8.6, z: -58 }, A: { x: -5.6, z: -58 }, F: { x: -3.6, z: -63 }, B: { x: 0, z: -63 }, X: { x: 4.2, z: -63 }, M: { x: 3, z: -58 }, C: { x: 6, z: -58 }, K: { x: 8, z: -63 }, L: { x: 9.8, z: -63 }, H: { x: 9.8, z: -58 }, N: { x: -3.6, z: -53 }, P: { x: 9.8, z: -53 } };
export const SWITCH = { a: { x: -7.1, z: -59.7, at: 'A' }, b: { x: -1.3, z: -61.3, at: 'B' }, c: { x: 6, z: -56.3, at: 'C' } };
const after = (n, s) => ({ S: 'A', A: s.a ? 'F' : 'N', F: 'B', B: s.b ? 'M' : 'X', M: 'C', C: s.c ? 'K' : 'H', K: 'L', N: 'P' })[n];
/** Every place the cart would pass with the switches as they are now. */
export const route = (s, from = 'S') => { const out = [from]; for (let n = after(from, s); n; n = after(n, s)) out.push(n); return out; };
export const CART = { speed: 4, home: 9, wait: 1.5, stay: 1.5 };

const cab = (x, z, w, l) => block(x, z, w, l, 1.3, 'cabinet'), other = k => k === 'left' ? 'right' : 'left', Name = k => k[0].toUpperCase() + k.slice(1), NEED = 6;
const pieces = n => `${n} piece${n > 1 ? 's' : ''}`, mara = (g, o) => g.actor('Mara', { speed: 3, ...o }), at = (who, o) => ({ state: 'home', yaw: 0, y: 0, ...o });
const send = (a, ...path) => { a.goals = path.map(q => ({ ...q })); };

// ───────── S10, a place with homes ─────────
function home(g, once, first) {
  const { t, dt, p, cast } = g, s = g.tray('S10_lift'), A = cast.WorkerA, B = cast.WorkerB;
  once('meet', t > .4, () => { send(cast.Mara, { x: 3.4, z: 3.4 }, { x: 6.8, z: 2.6 }); if (first) g.line('Mara', 'Most of us are replacement parts. We keep each other going.'); });
  once('why', t > 4.5 && first, () => { g.line('Pip', 'Then why do we go in the chute?'); g.line('Mara', 'Because the sorter never learned the difference.'); });
  for (const [who, text, to] of [['Dot', 'It tickles! They’re putting my corner back on.', HOME.bench], ['Nim', 'It’s quiet here. I like quiet.', g.friends.Nim], ['Tick', 'They have spoons! A spoon for everybody!', g.friends.Tick]]) once(who, first && t > 3 && flat(p, to) < 3.2, () => g.line(who, text));
  once('mended', first && g.told.Dot && t > g.told.Dot + 3, () => g.line('Pip', 'Nobody asked if you were worth mending. They just did it.'));
  if (g.told.wound && g.slide < 1) g.slide = Math.min(g.slide + dt / 2.2, 1);
  once('docked', g.slide === 1, () => { g.say('slammed', { at: { x: 11, z: -4.4 } }); send(A, { x: 12.2, z: -5.3 }); send(B, { x: 10, z: -3.4 }, { x: 13.2, z: -3.5 }); });
  const aboard = g.told.docked && !A.goals.length && !B.goals.length;
  once('up', aboard && g.full('S10_lift'), () => { g.say('lift', { at: { x: 12.8, z: -4.4 } }); if (first) g.line('Worker', 'Up she goes. Hold on to the soup!'); });
  if (aboard && g.up < 1 && g.full('S10_lift')) g.up = Math.min(g.up + dt / 5, 1);
  const y = g.up ** 2 * (3 - 2 * g.up) * HOME.high; if (g.told.docked) for (const a of [A, B]) a.y = a.x > 10.9 ? y : 0;
  once('home', g.up === 1, () => { send(A, { x: 16.2, z: -6 }); send(B, { x: 16, z: -3 }); A.pose = B.pose = 'wave'; g.say('door', { at: { x: 14.6, z: -4.4 } }); g.line('Worker', 'That’s our stop. Thank you!'); });
  once('late', g.told.home && s.held && t > g.told.home + 16, () => g.sendBack('S10_lift'));
  once('mine', g.told.home && !s.held, () => { g.shut = true; });
  once('alarm', g.told.mine && t > g.told.mine + 1.3, () => { g.cue = 'M04'; g.doors[0].open = true; g.say('alarm', { at: { x: -6, z: -12.7 } }); g.line('Notice', 'LINE THREE IS BLOCKED. SENDING CLEARING TOOLS.'); g.line('Mara', 'That line feeds these homes. They’ll tear it down to clear it. Come on!'); send(cast.Mara, { x: 0, z: -7.4 }, { x: -6, z: -10.6 }, { x: -6, z: -18 }); cast.Mara.speed = 4; });
}

// ───────── S11, don't break the line ─────────
/** Machines wait their turn, so a slow fight does not turn into a flood. */
const room = (g, kind) => g.alive.length < (g.p.form === 'heavy' ? 5 : g.p.form === 'light' ? 3 : 4) && g.alive.filter(e => e.kind === kind).length < (kind === 'sweeper' ? 4 : 2);
function hit(g, k, e) {
  const s = g.sup[k]; if (s.down || g.told.clear) return; s.hp = Math.max(s.hp - (e.kind === 'blocker' ? 16 : 5) * (g.brace === k ? .4 : 1), 0); s.hit = g.t;
  if (s.hp > 0) { g.say('dent', { at: LINE[k], braced: g.brace === k }); g.say('tell', { text: `The ${k} support was hit. ${Math.ceil(s.hp)} of ${FULL} left`, time: 1.8 }); return; }
  s.down = true; g.marks[k].off = true; g.say('fell', { at: LINE[k], side: k }); g.line('Mara', g.sup[other(k)].down ? 'Both down. Get clear, they have what they came for!' : `The ${k} side’s gone! Keep the other one up!`);
}
function hold(g, once, first) {
  const { t, dt } = g, both = SIDES.every(k => g.sup[k].down); g.zones.length = 0; if (g.guard(dt)) return true;
  once('gauge', t > .5 && first, () => { g.line('Gauge', 'Step away from the support. That feeds three occupied rooms.'); g.line('Mara', 'Then help us keep it intact!'); });
  once('stay', t > .3, () => { g.pip.goals = [{ x: -1.8, z: -22.2 }]; });
  once('start', t > (first ? 4.5 : 1.5), () => g.say('alarm', { at: LINE.parts }));
  if (g.told.start && !g.told.clear) {
    if (!both) g.work = Math.min(g.work + dt / HOLD, 1);
    // The next machine: its hatch flashes for a second and a half first, and a notice says which side
    const w = WAVES[g.wave]; if (w && w[4] && g.work * HOLD >= w[0] && !g.coming && g.p.form !== 'heavy') g.wave++;
    else if (w && !g.coming && !both && g.work * HOLD >= w[0] && room(g, w[1])) { const [, kind, side, wants] = w; g.coming = { kind, side, wants: g.marks[wants]?.off ? 'you' : wants, t: 0 }; g.say('hatch', { at: LINE.doors[side] });
      g.say('tell', { text: `${Name(side)} hatch: ${kind === 'collector' ? 'a Collector, after the worker’s parts' : `a ${Name(kind)}${wants === 'you' ? '' : `, after the ${wants === 'tray' ? 'brace tray' : `${wants} support`}`}`}`, time: 2.6 }); }
    const c = g.coming; if (c) { c.t += dt; g.zones.push({ ...LINE.doors[c.side], w: 3, l: 2.6, yaw: 0, k: Math.min(c.t / 1.5, 1) }); if (c.t >= 1.5) { g.spawn(c.kind, { ...LINE.doors[c.side], wants: c.wants }, `S11_${c.kind}${g.wave}`); g.coming = null; g.wave++; } }
    for (const e of g.alive) if (g.sup[e.wants] && !g.sup[e.wants].down && g.zones.length < 6) g.zones.push({ ...LINE[e.wants], w: 2.9, l: 2.9, yaw: 0, k: -1, color: 0xffa040, glow: 1 + Math.sin(t * 9) * .6 });
    once('charge', first && g.alive.some(e => e.kind === 'blocker' && e.state === 'windup'), () => g.line('Mara', 'It only turns wide! Let it hit something, then get behind it!'));
    once('thief', first && g.alive.some(e => e.kind === 'collector'), () => g.line('Worker', 'Those are my legs in that crate! Don’t let it have them!'));
  }
  // The brace swings to whichever support is weaker when the tray fills, and stays there
  if (!g.full('S11_brace')) g.brace = null; else if (!g.brace && !both && !g.told.clear) { const k = SIDES.filter(k => !g.sup[k].down).sort((a, b) => g.sup[a].hp - g.sup[b].hp)[0]; g.brace = k; g.say('braced', { at: LINE[k] }); g.say('tell', { text: `The ${k} support is braced. Blows do less than half the damage`, time: 2.4 }); }
  once('gone', both, () => {});
  once('clear', g.work === 1 || g.told.gone && t > g.told.gone + 2.5, () => {
    const kept = SIDES.every(k => !g.sup[k].down); g.story.line = kept; g.captive.open = true; g.shut = true; g.brace = null; g.coming = null; g.zones.length = 0; for (const e of g.alive) e.go('dead'); g.sendBack('S11_brace'); g.say(kept ? 'lineup' : 'linedown', { at: { x: 0, z: -31 } });
    if (kept) { g.line('Worker', 'It’s running! The lights are still on!'); g.line('Gauge', '...You protected it.'); g.cast.WorkerA.pose = g.cast.WorkerB.pose = 'wave'; g.cast.WorkerC.pose = 'wave'; }
    else { g.line('Worker', 'We have candles. We’ve done it before.'); g.line('Mara', 'A line can be mended. We’ll come back to it.'); g.line('Gauge', 'Three rooms are dark. They were not dark this morning.'); }
  });
  once('exit', g.told.clear && t > g.told.clear + 3, () => { g.doors[1].open = true; g.say('door', { at: { x: 0, z: -41 } }); g.pip.goals = null; send(g.cast.Mara, { x: 1, z: -34 }, { x: .6, z: -39 }, { x: .6, z: -47 }); send(g.cast.Gauge, { x: 7, z: -48 }); });
}

// ───────── S12, Gauge's objection ─────────
function arrive(g, end) {
  const good = end === g.want, to = TRACK[end];
  if (end === 'P') { g.say('press', { at: to }); g.say('tell', { text: 'Into the main press. That is where everything goes now', time: 2.6 }); if (!g.told.pressed) g.told.pressed = g.t; }
  else if (end === 'X') { g.say('crash', { at: to }); g.say('tell', { text: 'The rail is broken there. Turn the cart off before it', time: 2.6 }); }
  else if (!good) g.say('tell', { text: g.want === 'L' ? 'That bin went to the homes. Gauge asked for the workers’ line' : 'That bin went to the workers’ line. Now the homes need one', time: 2.6 });
  if (good) { g.runs++; g.say('served', { at: to, end }); g.want = g.runs === 1 ? 'H' : null; }
}
function gallery(g, once, first) {
  const { t, dt, p, cast } = g, c = g.cart, on = g.full('S12_cart');
  { const k = clamp((cast.Gauge.z + 50) / 3, 0, 1); cast.Gauge.y = k * LINE.balcony.y; }
  once('come', t > .3, () => { send(cast.Gauge, { x: 6, z: -50 }, { x: 1.4, z: -55.6 }, { x: -.6, z: -58 }); send(cast.Mara, { x: -2.6, z: -56.4 }); });
  once('talk', t > .8 && first, () => { g.line('Gauge', 'Nobody here is made of anything new. Every part of us once belonged to something else.'); g.line('Mara', 'Then use the steel already sitting in the scrap bins.'); g.line('Gauge', 'Show me a stable route and I’ll open the main control gate.'); g.line('Pip', 'So we’re doing your job now?'); });
  // The cart: it waits, runs where the switches send it, stops there, and comes back for another bin
  c.t += dt; const near = q => flat(p, q) < .95 + g.form.radius;
  if (g.want === null) { if (c.state === 'dock') c.state = 'rest'; }
  else if (c.state === 'dock' && on && c.t > CART.wait) { c.state = 'go'; c.path = ['S']; c.to = 'A'; c.full = true; g.say('rolled', { at: c }); }
  if (c.state === 'go' && on || c.state === 'back') {
    const to = TRACK[c.to], d = flat(c, to), v = (c.state === 'go' ? CART.speed : CART.home) * dt; c.yaw = Math.atan2(to.x - c.x, to.z - c.z) + (c.state === 'back' ? Math.PI : 0); const ux = (to.x - c.x) / (d || 1), uz = (to.z - c.z) / (d || 1);
    c.held = near({ x: c.x + ux * .9, z: c.z + uz * .9 }); c.stuck = c.held ? c.stuck + dt : 0; if (!c.held || c.stuck > 2.5) {      // it stops for anybody on the track, then nudges them off
      if (d > v) { c.x += ux * v; c.z += uz * v; }
      else { c.x = to.x; c.z = to.z; if (c.state === 'go') { c.path.push(c.to); const n = after(c.to, g.sw); if (n) c.to = n; else { c.state = 'end'; c.t = 0; c.full = false; arrive(g, c.to); } } else if (c.path.length) c.to = c.path.pop(); else { c.state = 'dock'; c.t = 0; c.full = true; c.yaw = Math.PI / 2; } }
    }
  } else { c.held = false; c.stuck = 0; }
  if (c.state === 'end' && c.t > CART.stay) { c.state = 'back'; c.path.pop(); c.to = c.path.pop(); }
  once('shown', first && g.told.pressed && t > g.told.pressed + .6, () => g.line('Mara', 'See? Good steel, straight in the press. Throw the switches.'));
  once('one', g.runs === 1, () => { g.line('Gauge', 'Once is luck. Send the next one to the homes.'); cast.Gauge.pose = null; });
  once('reset', g.told.one && c.state === 'dock', () => { g.sw.a = g.sw.b = 0; g.say('thrown', { at: SWITCH.a }); g.say('alarm', { at: SWITCH.a }); g.line('Compositor', 'UNAUTHORIZED MATERIAL REDISTRIBUTION. ROUTE RESET.'); if (first) g.line('Pip', 'It put them back! Quick, throw them again!'); });
  once('two', g.runs === 2, () => { g.shut = true; g.sendBack('S12_cart'); g.line('Gauge', 'Two loads. Nobody was in either of them. And both were enough.'); g.line('Mara', 'So stop the press.'); g.line('Gauge', 'Not without a safe plan. But the gate is yours.'); });
  once('gate', g.told.two && t > g.told.two + 3.5, () => { g.doors[2].open = true; g.say('bridge', { out: true, at: { x: 0, z: -69.7 } }); g.say('tell', { text: `Spare metal: ${g.ledger.reserve} of ${NEED}. Repair kit: ${g.story.kit ? 'found' : 'not found yet'}`, time: 5 }); g.line('Mara', 'Then we make a plan. I need my repair kit, and six loads of spare metal.'); send(cast.Mara, { x: -2.6, z: -60.4 }, { x: -1.2, z: -67 }, { x: -.8, z: -75.6 }); });
  if (p.z < -74.4 && !g.done) { g.ledger.leave(); g.done = true; g.say('won'); }
}

export default {
  chapter: 4, ready: true,
  rooms: [{ id: 'S10', chapter: 4, from: 14, spawn: { x: 0, z: 8 } }, { id: 'S11', chapter: 4, from: -19, spawn: { x: -5, z: -20.8 } }, { id: 'S12', chapter: 4, from: -48, spawn: { x: 0, z: -49.8 } }],
  trays: { S10_lift: { x: 8.6, z: -7.8 }, S11_brace: { x: 0, z: -31 }, S12_cart: { x: -8.6, z: -55.4 } },
  // The two `thanks` are presents, for winding the lamps and for saving the line. No tray ever counts on them
  scenes: { S10: { caches: { S10_cache: 1, S10_thanks: 1 } }, S11: { drops: { S11_collector11: 1 }, robots: ['blocker', 'collector', 'sweeper'] }, S12: { caches: { S12_cache: 1, S12_thanks: 1 } } },
  plan: {
    decks: [{ scene: 0, x0: -11, x1: 11, z0: -12, z1: 11 }, { scene: 0, x0: -17, x1: -11, z0: -4, z1: 5 }, { scene: 0, x0: -8, x1: -4, z0: -19, z1: -12, way: true },
      { scene: 1, x0: -12, x1: 12, z0: -40, z1: -19 }, { scene: 1, x0: -2, x1: 2, z0: -48, z1: -40, way: true },
      { scene: 2, x0: -12, x1: 12, z0: -69, z1: -48 }, { scene: 2, x0: -2, x1: 2, z0: -78, z1: -69, way: true }],
    spans: { lift: HOME.lift },
    build: () => ({
      doors: [wall(-8, -4, -13, -12.5, 1.7, 'shutter'), wall(-2, 2, -41.2, -40.7, 1.7, 'shutter'), wall(-2, 2, -70, -69.5, 1.7, 'shutter')],
      boxes: [block(-4.6, -3.4, 4.4, 1.3, .8, 'table'), block(-4.6, -5, 4, .5, .45, 'bench'), block(-4.6, -1.8, 4, .5, .45, 'bench'), block(HOME.bench.x, HOME.bench.z, 2.8, 1.1, .85, 'table'), cab(6.2, 7.6, 3.4, 1.2), cab(-9.9, 8.6, 1.4, 2.6), cab(-9.9, -9.8, 1.4, 2.8), block(HOME.bin.x, HOME.bin.z, 1.7, 1, .8, 'bin'),
        ...SIDES.map(k => block(LINE[k].x, LINE[k].z, 1.5, 1.5, 1.2, 'pillar')), block(LINE.parts.x, LINE.parts.z, 1, .9, .75, 'parts'), cab(-8.6, -26, 1.4, 3.4), cab(8.6, -26, 1.4, 3.4), block(0, -36.4, 2, 1.3, 1.1),
        ...Object.values(SWITCH).map(s => block(s.x, s.z, .5, .5, 1, 'switch')), block(-10.9, -58, 1.5, 3, 1.1, 'heap'), ...['L', 'H', 'P'].map(k => block(11.1, TRACK[k].z, 1.4, 2.6, 1.3, 'station')), cab(-9.6, -51, 3, 1.2)],
    }),
  },
  setup(g) {
    const L = g.ledger, c = g.scene.caches, r = g.room % 3;
    if (r === 0) {
      g.slide = g.up = 0; g.lit = []; L.mint('S10_cache', c.S10_cache, { x: 5.8, z: -8.8 }); mara(g, { x: 1.8, z: 4.6 });
      g.friends = { Tick: at('Tick', { x: -2, z: -1.1, yaw: -2.6, wave: true }), Nim: at('Nim', { x: -9, z: 3.4, yaw: .9 }), Dot: at('Dot', { x: HOME.bench.x - .3, z: HOME.bench.z + .1, y: .85, yaw: .3 }) };
      g.actor('WorkerA', { x: 9.8, z: -5.4, speed: 1.8 }); g.actor('WorkerB', { x: 9.4, z: -3.6, speed: 1.8 }); g.actor('WorkerC', { x: HOME.bench.x + .1, z: HOME.bench.z - 1.1, look: 0, pose: 'work' });
    }
    if (r === 1) {
      g.work = 0; g.wave = 0; g.coming = g.brace = null; g.sup = {}; for (const k of SIDES) { g.sup[k] = { hp: FULL, down: false, hit: -9 }; g.marks[k] = { ...LINE[k], r: 1.15, off: false, hit: e => hit(g, k, e) }; }
      L.mint('S11_cache', c.S11_cache, { x: 3.4, z: -21.4 }); g.captive = { id: 'S11', name: 'the worker’s parts', who: [], at: LINE.parts, grab: 0, held: false, gone: 0, open: false, time: 11 };
      mara(g, { x: 2, z: -22.6 }); g.actor('Gauge', { ...LINE.balcony }); g.actor('WorkerC', { x: 1.3, z: -23.5, pose: 'bow' }); for (const [who, x, yaw] of [['WorkerA', -1.7, 1.57], ['WorkerB', 1.7, -1.57]]) g.actor(who, { x, z: -31, y: LINE.y + .35, look: yaw, pose: 'work' });
    }
    if (r === 2) {
      g.sw = { a: 0, b: 0, c: 0 }; g.want = 'L'; g.runs = 0; g.cool = 0; g.cart = { ...TRACK.S, yaw: Math.PI / 2, state: 'dock', t: 0, path: [], to: 'A', full: true, held: false, stuck: 0 }; L.mint('S12_cache', c.S12_cache, { x: -8.8, z: -61.6 });
      mara(g, { x: .6, z: -52 }); g.actor('Gauge', { x: 7, z: -48, y: LINE.balcony.y, speed: 2.8 }); if (g.story.line) { L.mint('S12_thanks', c.S12_thanks, { x: 8.2, z: -66.6 }); g.actor('WorkerB', { x: 9.6, z: -67, pose: 'wave' }); }
    }
  },
  script(g, once, first) { return [home, hold, gallery][g.room % 3](g, once, first); },
  /** The cart nudges you off the rails and never hurts. */
  drift(g, q) { const c = g.cart; if (g.room % 3 !== 2 || !c) return null; const d = flat(c, q), r = .75 + g.form.radius; return d < r ? { x: (q.x - c.x) / (d || 1) * 5, z: (q.z - c.z) / (d || 1) * 5 } : null; },
  near(g) {
    const p = g.p, r = g.room % 3;
    if (r === 0) {
      if (!g.told.wound && flat(p, HOME.crank) < 1.8) return { id: 'crank', free: true, time: .9, at: HOME.crank, text: 'Hold E to wind the crank' };
      const i = HOME.lamps.findIndex((q, i) => !g.lit.includes(i) && flat(p, q) < 1.5); if (i >= 0) return { id: `lamp${i}`, free: true, time: .6, at: HOME.lamps[i], text: 'Hold E to wind this lamp up. It lights a home' };
    }
    if (r === 1 && !g.told.clear) { const k = SIDES.find(k => !g.sup[k].down && g.sup[k].hp <= FULL - 20 && flat(p, LINE[k]) < 2.3); if (k) return { id: k, free: true, time: 1.1, at: LINE[k], text: `Hold E to wedge the ${k} support back up` }; }
    if (r === 2 && g.want && g.t > g.cool) { const k = Object.keys(SWITCH).find(k => flat(p, SWITCH[k]) < 1.6); if (k) return { id: k, free: true, time: .25, at: SWITCH[k], text: 'Hold E to throw this switch' }; }
    return null;
  },
  use(g, id) {
    if (id === 'crank') { g.told.wound = g.t; g.say('bridge', { out: true, at: HOME.crank }); return; }
    if (id.startsWith('lamp')) { const i = +id[4], q = HOME.lamps[i]; g.lit.push(i); g.say('wound', { at: q }); if (g.lit.length < 3) g.say('tell', { text: `A home lights up. ${g.lit.length} of 3 lamps wound`, time: 2.2 }); else { g.ledger.mint('S10_thanks', g.scene.caches.S10_thanks, q.by); g.line('Worker', 'All three! Here, we had a bit of type to spare.'); } return; }
    if (g.sup?.[id] && g.room % 3 === 1) { g.sup[id].hp = Math.min(g.sup[id].hp + MEND, FULL); g.say('mended', { at: LINE[id] }); return; }
    if (SWITCH[id]) { g.sw[id] = 1 - g.sw[id]; g.cool = g.t + .7; g.say('thrown', { at: SWITCH[id] }); }
  },
  goal(g) {
    const r = g.room % 3;
    if (r === 0) { const s = g.tray('S10_lift'); return !g.told.wound ? 'Wind the crank to bring the workers’ lift in' : !g.told.home ? (s.held ? 'Watch the lift go up' : g.up > 0 ? 'The lift stopped. Lend it a piece again' : g.ledger.spare ? 'Lend the workers’ lift 1 piece' : 'Pick up loose type by the scrap bin') : !g.told.mine ? 'Stand by the tray and press R to take your piece back' : g.told.alarm ? 'Follow Mara to the workers’ line' : 'Your piece is coming home'; }
    if (r === 1) { if (g.captive.grab >= 1) return ''; if (g.told.clear) return g.told.exit ? 'Go on to the gallery' : g.story.line ? 'The line is running' : 'The machines are leaving'; if (!g.told.start) return 'Get to the two supports'; if (g.alive.some(e => e.latched)) return 'Hit the Collector before it takes the parts'; const d = SIDES.filter(k => g.sup[k].down); return d.length === 2 ? 'Get clear' : d.length ? `Hold the ${other(d[0])} support while they clear the jam` : 'Hold both supports while they clear the jam'; }
    if (g.told.gate) return 'Go with Mara to find the repair kit and spare metal'; if (g.want === null) return 'Gauge is thinking it over'; const s = g.tray('S12_cart');
    return s.held < s.need ? `Lend the test cart ${pieces(s.need - s.held)} to make it run` : g.want === 'L' ? 'Throw the switches: send the cart to the workers’ line' : 'Now send the cart to the homes';
  },
  hint(g) {
    const r = g.room % 3, p = g.p;
    if (r === 0) { if (g.told.home && !g.told.mine) return flat(p, { x: 8.6, z: -7.8 }) < 2.2 ? 'R takes your piece back' : 'Your piece is still in the tray by the lift'; if (g.told.docked && !g.told.home && g.lit.length < 3 && g.tray('S10_lift').held) return 'The dark homes have a lamp to wind up'; }
    if (r === 1 && !g.told.clear) { if (g.alive.some(e => e.latched)) return 'Strike the Collector to loosen its grip, or throw a piece at it'; if (g.told.start && !g.brace && g.work < .3 && g.ledger.spare > 1 && g.told.start && g.t > g.told.start + 4) return 'The middle tray takes 2 pieces and braces the weaker support'; }
    if (r === 2 && g.want) { if (g.cart.held) return 'You are standing in the cart’s way'; if (g.tray('S12_cart').held === 2) return 'The lit rail shows where the cart will go'; }
    return '';
  },
  task(g) {
    const r = g.room % 3, cap = g.captive;
    if (r === 0 && g.up > 0 && g.up < 1) return [g.full('S10_lift') ? 'The lift is going up' : 'Stopped: the tray is empty', g.up];
    if (r === 1 && g.told.start && !g.told.clear) { if (cap.grab > .02) return ['The Collector is taking the parts', cap.grab, 1]; const say = k => `${Name(k)} ${g.sup[k].down ? 'down' : Math.ceil(g.sup[k].hp)}`; return [`${say('left')}  |  ${say('right')}  |  Clearing the jam`, g.work, SIDES.some(k => g.sup[k].hp < 40)]; }
    if (r === 2 && g.want && g.runs) return ['Loads delivered', g.runs / 2];
    return null;
  },
  end: { title: 'The gate is open', text: g => `${g.story.line ? 'The workers’ line still runs, and their windows are lit.' : 'The workers’ line is down. You can come back and mend it later.'} Gauge has seen another way to feed the homes, but the press keeps running until there is a safe plan. For that Mara needs a repair kit and six loads of spare metal. You have ${g.ledger.reserve}.` },
};
