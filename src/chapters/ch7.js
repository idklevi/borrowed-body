// Chapter 7, The Control Wing: make up for anything missed, pass the factory's own exam, and stand before the last door.
import { block, clamp, flat, over, wall } from '../kit.js';
import { RESERVE, endings } from '../story.js';

export const BAY = { x0: -28, x1: -16, z0: -8, z1: 8 }, BRANCH = { x0: 16, x1: 25, z0: -7, z1: 4 }, SPARE = 2;
export const BINS = { RC01: { x: -25.4, z: -6.9 }, RC02: { x: -22, z: -6.9 }, RC03: { x: -18.6, z: -6.9 } };
export const COIL = { x0: -27.2, x1: -16.8, z0: -4.2, z1: -2.4, every: 3, warn: 1, on: .3 };
export const PANEL = { x: -4, z: -9.4 }, SKIP = { x: 7, z: -9.6 }, BELL = { x: 9.6, z: 5.6 }, LATCH = { x: 23.4, z: -3 }, LOCKER = { x: 18.4, z: -6.3 };
/** Floors set like a type case: these rows punch up. The ground between them is always safe. */
export const LANES = [-8, 0, 8].map(x => ({ x0: x - 2, x1: x + 2, z0: -37, z1: -19 })), SLUG = { rest: 3.6, warn: 1.25, up: .7 };
/** The stamps over the right-hand way across. Between them there is room for a heavy body to stand. */
export const STAMPS = [-39.6, -43, -46.4].map((z, i) => ({ x0: 4, x1: 10, z0: z - .85, z1: z + .85, late: i * 1.05 })), STAMP = { every: 3.15, warn: 1.05 };
const ARENA = -38, LANDING = -48, DOORS = { arena: [{ x: 0, z: -36.6 }, { x: -9.6, z: -20 }], landing: [{ x: 10, z: -50 }, { x: -10, z: -58.4 }] };
export const LEVER = { x: 3.4, z: -59 }, MOULDS = [3, 6, 9].map((n, i) => ({ n, name: ['LIGHT', 'BALANCED', 'HEAVY'][i], x: -9.4 + i * 3, z: -73 })), HOPPER = { x: -6.4, z: -76 };
export const DIAGRAM = { x: 14.6, z: -77.4 }, POST = { x: 6.8, z: -74 }, HANDLE = { x: 0, z: -84.6 }, SUPPLY = 8, RAISE = 12;

/** What the panel shows: how much spare metal, the kit, the line, and whether all three are there. */
export const needs = g => { const reserve = Math.min(g.ledger.reserve, RESERVE), { kit, line } = g.story; return { reserve, kit, line, all: reserve >= RESERVE && kit && line }; };
const side = q => q.z > ARENA ? 'arena' : q.z < LANDING ? 'landing' : null, gate = g => g.boxes.find(b => b.kind === 'gate');
const held = g => g.ledger.sockets.S21_supply?.held ?? 0;
/** A machine blow. Robots feel it too, once each time. */
const blow = (g, area, damage, from, robots = 2.5) => {
  if (over(g.p, area, .1)) g.hurt(damage, from(g.p)); for (const e of g.alive) if (over(e.pos, area, .1) && (g.batted[e.key] ?? -9) < g.t - 1) { g.batted[e.key] = g.t; g.strike(e, robots, from(e.pos), 2, 'machine'); }
};
/** Never more than three at once. */
const send = (g, kind, id, at, wants) => { if (g.alive.length > 2) return false; g.spawn(kind, { ...at, wants }, id); return true; };
const far = (g, where) => { const d = DOORS[where]; return flat(d[0], g.p) > 5 ? d[0] : d[1]; };

export default {
  chapter: 7, ready: true,
  rooms: [{ id: 'S19', chapter: 7, from: 16, spawn: { x: 0, z: 8 } }, { id: 'S20', chapter: 7, from: -18, spawn: { x: 7, z: -19.6 } }, { id: 'S21', chapter: 7, from: -66, spawn: { x: 0, z: -67.6 } }],
  trays: { S19_line: { x: 20, z: -2.6 }, S20_passage: { x: -4, z: -35.4 } },
  scenes: {
    S19: { caches: { S19_cache: 1 }, trays: { S19_line: 1 }, robots: ['collector', 'magnet', 'sweeper'], air: 'AM07' },
    S20: { drops: { S20_magnet: 1, S20_crusher: 1, S20_blocker: 1 }, air: 'AM05' },
    S21: { caches: { S21_supply: SUPPLY }, air: 'AM09' },
  },
  plan: {
    decks: [
      { scene: 0, x0: -12, x1: 12, z0: -10, z1: 10 }, { scene: 0, x0: -2, x1: 2, z0: 10, z1: 16, way: true }, { scene: 0, ...BAY }, { scene: 0, ...BRANCH }, { scene: 0, x0: 5, x1: 9, z0: -18, z1: -10, way: true },
      { scene: 1, x0: -12, x1: 12, z0: -38, z1: -18 }, { scene: 1, x0: -10, x1: -6, z0: -48, z1: -38, way: true }, { scene: 1, x0: 4, x1: 10, z0: -48, z1: -38, way: true }, { scene: 1, x0: -12, x1: 12, z0: -60, z1: -48 }, { scene: 1, x0: -2, x1: 2, z0: -66, z1: -60, way: true },
      { scene: 2, x0: -12, x1: 12, z0: -86, z1: -66 }, { scene: 2, x0: -17, x1: -12, z0: -80, z1: -70 }, { scene: 2, x0: 12, x1: 17, z0: -80, z1: -70 }, { scene: 2, x0: -3, x1: 3, z0: -98, z1: -86, way: true },
    ],
    spans: { bay: { x0: -16, x1: -12, z0: -2, z1: 2 }, branch: { x0: 12, x1: 16, z0: -2, z1: 2 } },
    build: () => ({ doors: [wall(5, 9, -11, -10.5, 1.7, 'shutter'), wall(-10, -6, -39, -38.5, 1.7, 'shutter'), wall(-2, 2, -61, -60.5, 1.7, 'shutter')], boxes: [
      wall(-8.4, .4, -9.95, -9, 1.1, 'panel'), block(-6.4, 2.6, 3.4, 1.3, 1.2, 'cabinet'), block(5.4, -2.4, 1.4, 3.2, 1.2, 'cabinet'), block(BELL.x, BELL.z, .5, .5, 1.4, 'bell'),
      ...Object.values(BINS).map(b => block(b.x, b.z, 1.6, .9, .8, 'bin')), block(-27.6, -3.3, .8, 2, 1.5, 'coil'), block(-16.4, -3.3, .8, 2, 1.5, 'coil'), block(-20.4, 3.6, 3, 1.3, 1.2, 'cabinet'),
      block(24.4, -3, .7, 2.4, 1.3, 'branch'), block(LOCKER.x, -6.6, 1.6, .7, 1.3, 'locker'),
      block(-4, -24.4, 1.5, 3.4, 1.2, 'cabinet'), block(4, -30.6, 1.5, 4, 1.2, 'cabinet'), block(4.4, -53.6, 1.4, 2.6, 1.2, 'cabinet'), block(-4.6, -55.4, 3, 1.3, 1.2, 'cabinet'),
      block(HOPPER.x, HOPPER.z, 5, 1.2, 1.3, 'hopper'), block(POST.x, POST.z, .5, .5, 1.5, 'post'), block(DIAGRAM.x, DIAGRAM.z, 4, 1.4, .9, 'diagram'), wall(-3, 3, -86.8, -86, 3, 'gate')] }),
  },

  setup(g) {
    const r = g.room % 3, L = g.ledger; Object.assign(g.pip, { state: 'away', x: 9990, z: 9990 });                    // far off as well, because a body that is away is still drawn
    gate(g).open = false; g.slug = null; g.slugWait = 0; g.raised = 0;
    if (r === 0) {
      const n = needs(g); g.lack = { bins: n.reserve < RESERVE ? Object.keys(BINS).filter(id => !L.sources[id]) : [], kit: !n.kit, line: !n.line }; g.closed.S19_line = n.line;
      if (!n.line) L.mint('S19_cache', g.scene.caches.S19_cache, { x: 18, z: 1.6 });
      g.actor('Mara', { x: 1.9, z: -8 }); g.actor('Gauge', { x: 4.6, z: 6.4, goals: [{ x: 9.6, z: 0 }, { x: 10.6, z: -7.8 }] });
    }
    if (r === 1) { L.mint('S20_cache', g.scene.caches.S20_cache, { x: 11, z: -23 }); g.actor('Gauge', { x: 9.4, z: -58.6 }); }
    if (r === 2) {
      const n = g.scene.caches.S21_supply, q = L.mint('S21_supply', n, HOPPER); L.addSocket('S21_supply', 99); if (q) { L.pieces.splice(L.pieces.indexOf(q), 1); L.sockets.S21_supply.held = n; }       // the supply sits in the hopper, not on the floor
      g.target({ id: 'S21_post', x: POST.x, z: POST.z, radius: .55, hp: 1e9 }); g.study = 0;
      g.actor('Mara', { x: -7.8, z: -86.3, y: 2.6, pose: 'work' }); g.actor('Gauge', { x: 7.8, z: -86.3, y: 2.6 });
    }
  },

  script(g, once, first) {
    const r = g.room % 3, t = g.t, p = g.p, say = (who, text) => { if (first) g.line(who, text); };
    if (r === 0) {
      const n = needs(g), lack = g.lack, any = lack.bins.length || lack.kit || lack.line, door = g.doors[0];
      once('hi', t > .6, () => { say('Gauge', 'You have shown me another route.'); say('Mara', 'Reserve, tool kit, the worker line. If all three are ready, we can rebuild instead of shutting it all down.'); say(any ? 'Gauge' : 'Mara', any ? 'There is one last maintenance bay. Or we can still leave.' : 'And look at that board. All three.'); });
      if (lack.bins.length) g.spans.bay.open = true; if (lack.kit || lack.line) g.spans.branch.open = true;
      once('spans', t > 1 && any, () => g.say('bridge', { out: true, at: { x: lack.bins.length ? -14 : 14, z: 0 } }));
      once('guard', p.x < BAY.x1 - .6, () => g.spawn('collector', { x: -22, z: .4 }, 'S19_collector'));
      once('done', n.all && any, () => { g.line('Mara', 'That’s everything. We can build with this.'); });
      once('door', n.all && t > .8, () => { door.open = true; g.say('door', { at: SKIP }); });
      if (g.told.bell && !g.alive.length && g.told.bell < t - 1) { delete g.told.bell; g.line('Gauge', 'Adequate. That is my highest mark.'); }
    }
    if (r === 1) {
      const at = side(p), s = g.tray('S20_passage'), door = g.doors[1], was = door.open;
      const full = g.full('S20_passage'); if (at !== 'landing') g.raised = full ? Math.min(g.raised + g.dt / RAISE, 1) : Math.max(g.raised - g.dt / RAISE / 3, 0); else if (!full && !over(p, door, .8)) g.raised = 0;      // slow and safe, or quick past the stamps
      door.open = full && g.raised === 1 || was && over(p, door, .8); if (was !== door.open) g.say(door.open ? 'door' : 'slammed', { at: { x: -8, z: -38.7 } });
      if (at === 'landing' && s.held) g.sendBack('S20_passage');                    // you always get the pieces back before the last gate
      once('one', t > .8, () => say('Compositor', 'UNAUTHORIZED MATERIAL REDISTRIBUTION.'));
      once('two', t > 2, () => { say('Gauge', 'It doesn’t distinguish a living core from a blank casting.'); say('Mara', 'Then let’s give it a new instruction through the control route.'); });
      const come = (key, when, kind, wants) => { if (when && !g.told[key] && at && send(g, kind, `S20_${key}`, far(g, at), wants)) g.told[key] = t; };
      come('magnet', t > 2.2, 'magnet'); const T = g.told, gone = id => T[id] && !g.alive.some(e => e.key === `S20_${id}`);
      come('crusher', T.magnet && t > T.magnet + (gone('magnet') ? 1.5 : 9), 'crusher', 'tray'); once('reclaim', T.crusher, () => g.line('Compositor', 'RECLAMATION IN PROGRESS.'));
      come('keen', T.crusher && s.held, 'sweeper', 'tray'); come('late', g.raised > .45 && at === 'arena', 'sweeper', 'tray');
      once('over', at === 'landing', () => { say('Pip', 'We’ll be here.'); if (g.vitals.hp < g.vitals.max) { g.vitals.hp = Math.min(g.vitals.hp + 45, g.vitals.max); g.say('absorb7', { at: { x: p.x, z: p.z } }); } });
      come('blocker', T.over && T.crusher && t > T.over + .6, 'blocker'); once('error', T.blocker, () => g.line('Compositor', 'SORTING ERROR.'));
      come('again', T.blocker && t > T.blocker + (gone('blocker') ? 1 : 7), 'magnet'); come('last', T.again && t > T.again + 2.5, 'crusher');
      for (const e of g.alive) { e.apart = at && side(e.pos) !== at ? (e.apart ?? 0) + g.dt : 0; if (e.apart > 3) { Object.assign(e.pos, far(g, at)); e.safe = { ...e.pos }; e.apart = 0; e.go('form'); g.say('spawn', { at: { ...e.pos }, kind: e.kind }); } }       // they take the service way round, so none is left where you cannot reach it
      once('helps', T.last && !g.alive.length && at === 'landing', () => { g.line('Gauge', 'Stop. That is enough.'); g.line('Gauge', 'I didn’t know the sorting record was that wrong.'); g.cast.Gauge.goals = [LEVER]; });
      once('gauge', T.helps && t > T.helps + 3.2, () => { g.story.gauge = true; g.cast.Gauge.pose = 'work'; g.doors[2].open = true; g.say('door', { at: { x: 0, z: -60.7 } }); g.say('bell7', { at: LEVER }); g.line('Gauge', 'I can delay the next cycle. I cannot stop it alone.'); });
    }
    if (r === 2) {
      once('seal', t > 1, () => { say('Gauge', 'The last seal is tied to that machine. Turn off its control, and the exit is yours.'); say('Mara', 'Hit the exposed parts. Don’t fight the whole factory.'); });
      if (g.study) g.study += g.dt;
      const T = g.told.turn; once('open', T && t > T + 4.2, () => { gate(g).open = true; });
      if (g.told.open && p.z < -93 && !g.done) { const s = g.ledger.sockets.S21_supply; g.ledger.lost += s.held; s.held = 0; g.ledger.leave(); g.done = true; g.say('won', { quiet: true, wait: 3 }); }       // what you left in the hopper stays there
    }
  },

  machines(g, dt) {
    const r = g.room % 3, p = g.p; g.zones = [];
    if (r === 0 && g.spans.bay.open) {
      const k = g.t % COIL.every, w = COIL.every - COIL.on - COIL.warn, warn = (k - w) / COIL.warn; g.arc = warn > 1 ? 1 : 0; const fires = warn > 1 && (k - dt - w) / COIL.warn <= 1;
      if (fires) g.say('zap', { at: { x: clamp(p.x, COIL.x0, COIL.x1), z: -3.3 } }); if (g.arc) blow(g, COIL, 16, q => ({ x: q.x, z: q.z < -3.3 ? -2.4 : -4.2 }), 1);
      g.zones.push({ x: -22, z: -3.3, w: COIL.x1 - COIL.x0, l: COIL.z1 - COIL.z0, k: warn > 0 ? Math.min(warn, 1) : -1, color: 0xffc46a });
    }
    if (r !== 1) return;
    g.stamps = STAMPS.map((s, i) => { const k = (g.t + s.late) % STAMP.every, u = k / STAMP.warn, down = k >= STAMP.warn && k - dt < STAMP.warn;
      if (down) { if (flat(p, { x: 7, z: s.z0 }) < 14) g.say('stamp7', { at: { x: 7, z: (s.z0 + s.z1) / 2 } }); blow(g, s, 22, q => ({ x: q.x, z: q.z < (s.z0 + s.z1) / 2 ? s.z1 : s.z0 }), 3); }
      g.zones.push({ x: 7, z: (s.z0 + s.z1) / 2, w: 6, l: 1.7, k: u < 1 ? u : -1, color: 0xffb060 }); return u < 1 ? u : -(k - STAMP.warn); });
    const S = g.slug; if (S) {
      S.t += dt; const u = S.t / SLUG.warn, a = LANES[S.i]; if (u < 1) g.zones.push({ x: (a.x0 + a.x1) / 2, z: -28, w: 4, l: 18, k: u, color: 0xffd9a0 });
      if (u >= 1 && !S.hit) { S.hit = true; const x = (a.x0 + a.x1) / 2; g.say('slug7', { at: { x, z: p.z } }); blow(g, a, 20, q => ({ x: q.x < x ? x + 1 : x - 1, z: q.z }), 2); } if (S.t > SLUG.warn + SLUG.up) g.slug = null;
    } else if (g.told.crusher && p.z > ARENA && g.alive.length) { g.slugWait += dt; if (g.slugWait > SLUG.rest) { g.slugWait = 0; const i = LANES.findIndex(a => p.x > a.x0 - 1 && p.x < a.x1 + 1); g.slug = { i: i < 0 ? Math.floor(g.random() * 3) : i, t: 0, hit: false }; } }
  },

  near(g) {
    const r = g.room % 3, p = g.p, spot = (id, at, reach, time, text) => flat(p, at) < reach && { id, free: true, time, at, text };
    if (r === 0) {
      const n = needs(g); for (const id of g.lack.bins) if (!g.ledger.sources[id] && flat(p, BINS[id]) < 1.8) return g.told.guard && !g.alive.length ? { id, free: true, time: .8, at: BINS[id], text: `Hold E to set aside this spare metal (${n.reserve} of ${RESERVE} so far). Your body stays the same` } : null;
      return (!n.kit && spot('kit', LOCKER, 1.9, 1, 'Hold E to take the old repair kit out of the locker')) || (!n.line && g.full('S19_line') && spot('line', LATCH, 1.7, 1.2, 'Hold E to fit the spare latch. The kit is not used up'))
        || (!g.doors[0].open && spot('skip', SKIP, 1.8, .8, 'Hold E to go on without the rest. You can still leave, or shut the machine down')) || (n.all && !g.alive.length && spot('bell', BELL, 1.7, .5, 'Hold E for a practice fight. There is no reward')) || null;
    }
    if (r === 2) {
      for (const m of MOULDS) if (flat(p, m) < 1.15) { if (g.mass === m.n) return null; const d = m.n - g.mass; return { id: `mould${m.n}`, free: true, time: .5, at: m, text: `Hold E to be ${m.name}, ${m.n} pieces: ${d > 0 ? `take ${d}` : `leave ${-d}`}. The hopper has ${held(g)}` }; }
      return (!g.study && spot('study', { x: 14.6, z: -76 }, 1.9, .3, 'Hold E to look at the three parts of the machine')) || (!g.told.turn && spot('gate', HANDLE, 2, 1.4, 'Hold E to open the last door')) || null;
    }
    return null;
  },
  use(g, id) {
    const L = g.ledger, p = g.p;
    if (BINS[id] && L.bank(id, SPARE)) g.say('banked', { at: BINS[id], have: L.reserve, need: RESERVE });
    if (id === 'kit') { g.story.kit = true; g.say('freed', { at: LOCKER }); g.line('Gauge', 'That kit was written off years ago. Nobody checked.'); }
    if (id === 'line') { g.story.line = true; g.sendBack('S19_line'); g.closed.S19_line = true; g.say('mend7', { at: LATCH }); g.line('Mara', 'Line’s running. That socket needed matter. Not a martyr.'); }
    if (id === 'skip') { g.doors[0].open = true; g.told.door = g.t; g.say('door', { at: SKIP }); }
    if (id === 'bell') { g.told.bell = g.t; g.say('bell7', { at: BELL }); g.spawn('magnet', { x: -9.6, z: 7 }); g.spawn('sweeper', { x: -9.6, z: -3 }); }
    if (id.startsWith('mould')) {
      const n = +id.slice(5), s = L.sockets.S21_supply, d = n - g.mass, up = d > 0; let moved = 0; if (up) { moved = Math.min(d, s.held); s.held -= moved; L.body += moved; } else while (g.mass > n && L.deposit('S21_supply')) moved++;
      if (moved) { const at = { x: p.x, z: p.z }; g.say('lend', { from: up ? HOPPER : at, at: up ? at : HOPPER, n: moved }); g.say('cast7', { at }); }
    }
    if (id === 'study') { g.study = 1e-3; g.line('Mara', 'Three parts. The sorter, the press, and the reclaim route. Each one has to open up to work.'); }
    if (id === 'gate') { g.told.turn = g.t; g.cue = g.air = ''; g.say('turn7', { at: HANDLE }); g.line('Pip', 'Come back in whatever shape you like.'); }       // an empty name is silence. null would bring the scene's own music back
  },

  hint(g) {
    const r = g.room % 3, p = g.p;
    if (r === 0) {
      if (Math.abs(p.x - PANEL.x) < 5 && p.z < -5.6) { const n = needs(g); return `Spare metal: ${n.reserve} of ${RESERVE}. Repair kit: ${n.kit ? 'ready' : 'missing'}. Workers’ line: ${n.line ? 'running' : 'broken'}`; }
      if (g.told.guard && g.alive.length) return 'Break the Collector, then open the bins behind the coil'; if (p.x < BAY.x1 && g.lack.bins.some(id => !g.ledger.sources[id])) return 'Cross the coil just after it fires';
      if (!g.story.line && p.x > BRANCH.x0) return g.full('S19_line') ? 'The gap is held. Fit the latch at the end of the line' : 'Lend the tray 1 piece to hold the gap in the line';
    }
    if (r === 1 && side(p) === 'arena' && p.z < -31) return 'Left: lend 2 pieces to open the passage. Right: run past the stamps';
    if (r === 1 && g.slug && !g.slug.hit) return 'The floor is about to rise. Step off the lit row'; if (r === 1 && side(p) === null && p.x > 3) return 'Stand between the stamps, then run just after one falls';
    if (r === 2 && !g.told.turn && flat(p, HOPPER) < 6) return 'Stand in a mould to choose the size you start with'; if (r === 2 && flat(p, POST) < 2.6) return 'Try your blows, your throw (Q) and your call (R) on this post';
    return '';
  },
  task(g) { if (g.room % 3 === 1 && side(g.p) !== 'landing' && g.raised > 0 && g.raised < 1) return [g.full('S20_passage') ? 'The passage is opening' : 'Slipping shut: the tray needs 2 pieces', g.raised, !g.full('S20_passage')]; return g.room % 3 === 1 && g.told.helps && !g.told.gauge ? ['Gauge is opening the gate', (g.t - g.told.helps) / 3.2] : null; },
  goal(g) {
    const r = g.room % 3, n = needs(g);
    if (r === 0) { if (g.told.bell) return 'Practice: break both machines, or just leave'; if (n.all) return 'All ready. Go through the door, or ring the bell to practise';
      if (g.doors[0].open) return 'Go through the forward door, or fetch what is missing first'; const left = g.lack.bins.some(id => !g.ledger.sources[id]), right = [!n.kit && 'the kit', !n.line && 'the line'].filter(Boolean).join(' and '); return `Fetch ${[left && 'spare metal (left)', right && `${right} (right)`].filter(Boolean).join(', ')}, or go on without`; }
    if (r === 1) { const T = g.told; if (T.gauge) return 'Go through the last gate'; if (T.helps) return 'Wait for Gauge'; if (T.over) return g.alive.length || !T.last ? 'Break the last machines' : 'Get to the far side'; return g.doors[1].open ? 'The passage is open. Go through on the left' : g.full('S20_passage') ? 'Keep them off the tray' : g.tray('S20_passage').held ? 'The tray needs 1 more piece' : g.raised > 0 ? 'Fill the tray again' : 'Get across: hold the passage open, or run past the stamps'; }
    return g.told.open ? 'Go in' : g.told.turn ? 'The last door is opening' : 'Choose your size, then open the last door';
  },
  end: { title: 'The last door is open', text: g => { const e = endings(g.story, g.ledger.reserve); return `Gauge is on your side now. ${e.C ? 'The spare metal, the repair kit and the workers’ line are all ready, so there is a third way to end this.' : `You can leave, or shut the machine down. Rebuilding it would have needed ${e.missing.join(' and ')}.`} The Compositor is waiting. That is Chapter 8.`; } },
};
