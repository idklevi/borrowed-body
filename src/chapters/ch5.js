// Chapter 5, The Spare Matter: free a cart of spare metal, win back the repair kit, and bring Kit and Loop out of the last stockroom.
import { R, block, clamp, flat, over, wall } from '../kit.js';
import { RESERVE, rescue } from '../story.js';

// ───────── rails ─────────
const line = pts => { let len = 0; const legs = pts.slice(1).map((b, i) => { const a = pts[i], l = flat(a, b), leg = { a, b, l, from: len }; len += l; return leg; }); return { pts, legs, len }; };
/** The place s metres along a rail, and which way it runs there. */
export const along = (rail, s) => { const q = clamp(s, 0, rail.len), g = rail.legs.find(g => q <= g.from + g.l) ?? rail.legs.at(-1), k = (q - g.from) / g.l; return { x: g.a.x + (g.b.x - g.a.x) * k, z: g.a.z + (g.b.z - g.a.z) * k, yaw: Math.atan2(g.b.x - g.a.x, g.b.z - g.a.z) }; };
export const SPARE_RAIL = line([{ x: -14.4, z: -3 }, { x: 4.4, z: -3 }]), KIT_RAIL = line([{ x: 12.6, z: -19 }, { x: -7, z: -19 }, { x: -7, z: -27 }, { x: -14.6, z: -27 }]);
export const WEDGES = [{ id: 'S13_near', x: -8, z: -3, s: 6.4 }, { id: 'S13_far', x: -1.4, z: -3, s: 13 }];
export const CLAMP = { x: 1.5, z: -17.5, s: 11.1 }, JAWS = { x: -7, z: -22.6, s: 23.2 }, KIT = { from: 6.6, speed: 1.15, spare: 1.5 };
export const STORES = { S13: { x: 9.2, z: 5.4 }, S15: { x: 6, z: -62.4 } };                    // where you can give a piece of yourself, for good
export const HOPPER = { x: 6.4, z: -3 }, CAGE = { x: -6.5, z: -47 }, BIN = { x: 14.4, z: -45.5 }, HATCH = { x0: -2.5, x1: 2.5, z0: -53, z1: -52.5 }, NICHE = { x0: 11, x1: 16, z0: -49, z1: -42 };
export const HOMES = { Tick: { x: -5.6, z: -65 }, Nim: { x: -4.2, z: -66.8 }, Dot: { x: -6.4, z: -66.9 } };
const WAIT = { Kit: { x: -.9, z: -50.6 }, Loop: { x: .9, z: -50.4 } }, SAFE = { Kit: { x: -1.8, z: -63.2 }, Loop: { x: 1.6, z: -63.8 } }, SMALL = ['Kit', 'Loop'];

/** The factory sends one more after a heavy body. */
const extra = (g, id, at) => { if (g.p.form === 'heavy') g.spawn('sweeper', at, id); };
const box = (g, kind) => g.boxes.find(b => b.kind === kind), ahead = (g, rail, s) => { const q = along(rail, s + 1.2); return g.alive.find(e => e.state !== 'form' && !e.latched && flat(e.pos, q) < e.radius + .75); };
/** Robots walk round the usual furniture by themselves. This tells them about the solid things only this chapter has. */
const mind = g => { g.posts = null; g.posts = [...g.around, ...g.boxes.filter(b => !b.open && [...WEDGES.map(w => w.id), 'jaw', 'hopper', 'bench'].includes(b.kind)).map(b => ({ x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, r: Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + .7 }))]; };
/** Short steps, so small feet do not rush. */
const steps = (a, b) => { const n = Math.ceil(flat(a, b) / .8); return Array.from({ length: n }, (_, i) => ({ x: a.x + (b.x - a.x) * (i + 1) / n, z: a.z + (b.z - a.z) * (i + 1) / n })); };
const enough = g => g.ledger.reserve >= RESERVE;

function setup(g) {
  const L = g.ledger, c = g.scene.caches, r = g.room;
  for (const w of WEDGES) box(g, w.id).open = false; box(g, 'grille').open = false; g.cart = null; mind(g);
  if (r === 12) {
    g.actor('Mara', { x: 11.6, z: 3, pose: 'work' }); g.cart = { s: 0, at: along(SPARE_RAIL, 0), stuck: null };
    g.wedges = WEDGES.map(w => g.target({ ...w, hp: 3, radius: .65, down: g => { box(g, w.id).open = true; mind(g); } }));
  }
  if (r === 13) {
    L.mint('S14_cache', c.S14_cache, { x: -2.4, z: -29 }); g.actor('Mara', { x: -14.8, z: -29.4, pose: 'wave' });
    g.cart = { s: KIT.from, now: KIT.from, at: along(KIT_RAIL, KIT.from), stuck: null, passed: false }; g.captive = { id: 'S14', name: 'the kit', who: [], at: { ...g.cart.at }, grab: 0, held: false, gone: 0, open: false };
    g.clamp = g.target({ id: 'S14_plate', x: CLAMP.x, z: CLAMP.z, hp: 3, radius: .7, open: false });
    g.marks.kit = { ...g.cart.at, r: 1, off: true, hit(e) { g.cart.s = Math.max(g.cart.s - 1.6, 2); g.say('crash', { at: { ...g.cart.at } }); } };
  }
  if (r === 14) {
    L.mint('S15_cache', c.S15_cache, { x: 7.6, z: -40.4 }); g.actor('Mara', { x: 3.6, z: -65.4, pose: 'work' });
    g.captive = { id: 'S15', name: 'the cage', who: SMALL, at: CAGE, grab: 0, held: false, gone: 0, open: false }; for (const w of SMALL) g.friends[w] = { state: 'caged' };
    for (const w in HOMES) if (g.story.rescued.includes(w)) g.friends[w] = { state: 'with', ...HOMES[w], yaw: 0, goals: [], wave: true };
  }
}

// ───────── S13: the workshop ─────────
function workshop(g, once, first) {
  const t = g.t, k = g.cart, told = g.told, mara = g.cast.Mara, stop = WEDGES.find((w, i) => !g.wedges[i].broken);
  once('hi', t > .6, () => { if (!first) return; g.line('Mara', 'This is unused metal. It doesn’t have a core. That’s what the old line should have been using.'); g.line('Pip', 'So we just need the machine to stop being so picky.'); });
  once('foe', t > 2.6, () => { g.spawn('sweeper', { x: -5, z: -6 }, 'S13_a'); extra(g, 'S13_x', { x: -8, z: 7 }); });
  once('more', told.foe && first && t > 10, () => g.line('Mara', 'Six pieces will rebuild it. You don’t need them to leave. We need them to stop this.'));
  once('second', g.wedges[0].broken, () => { g.spawn('sweeper', { x: -9, z: 7.6 }, 'S13_b'); extra(g, 'S13_y', { x: 8.6, z: -6.6 }); });
  once('third', g.wedges[1].broken, () => g.spawn('sweeper', { x: 3.4, z: -6.6 }, 'S13_c'));
  const end = SPARE_RAIL.len, limit = stop ? stop.s - 1.5 : end, foe = ahead(g, SPARE_RAIL, k.s), was = k.s; k.stuck = k.s >= end ? null : foe && k.s < limit ? 'foe' : stop && k.s >= limit - .02 ? 'wedge' : null;
  if (!foe) k.s = Math.min(k.s + 1.7 * g.dt, limit); k.speed = (k.s - was) / g.dt; k.at = along(SPARE_RAIL, k.s);
  once('docked', k.s >= end, () => { g.say('crash', { at: { ...k.at } }); if (first) g.line('Pip', 'It rolls! Tip it in, tip it in!'); });
  once('exit', told.foe && t > told.foe + 1 && !g.alive.length, () => { g.doors[0].open = true; g.say('door', { at: { x: 6, z: -8.7 } }); if (!g.ledger.sources.RC02) g.line('Mara', 'The way out is open whenever you want it. The metal is still on its track.'); });
  mara.pose = t < 9 ? null : 'work';
}

// ───────── S14: the repair kit ─────────
function kitLine(g, once, first) {
  const t = g.t, k = g.cart, c = g.captive, p = g.p, told = g.told, held = c.held, full = g.full('S14_clamp');
  g.clamp.open = p.form === 'heavy' || p.z < CLAMP.z - .3;                                    // its plate faces the way you come in
  c.time = (7 + k.s) * (g.gentle ? 1.5 : 1); if (g.guard(g.dt)) { k.now = Math.max(k.now - 5 * g.dt, 0); if (g.cart === k) { k.at = along(KIT_RAIL, k.now); Object.assign(c.at, k.at); } return true; }
  if (!c.open) {
    const loose = g.clamp.broken; if (loose && !held && c.grab > 0) { k.s *= 1 - c.grab; c.grab = 0; }          // a cart that is dragged back stays where it was dragged to
    if (k.s > JAWS.s + .9) k.passed = true; const shut = !k.passed && !full && k.s <= JAWS.s, limit = shut ? JAWS.s - 1.4 : KIT_RAIL.len, foe = ahead(g, KIT_RAIL, k.s), pull = g.alive.find(e => e.pulling && flat(e.pos, k.at) < 7);
    k.stuck = held ? 'dragged' : !loose ? 'plate' : foe ? 'foe' : pull ? 'magnet' : shut && k.s >= limit - .02 ? 'jaws' : null; if (!k.stuck) k.s = Math.min(k.s + KIT.speed * g.dt, Math.max(limit, k.s));
    const to = k.s * (1 - c.grab), was = k.now; k.now += clamp(to - k.now, -4 * g.dt, 4 * g.dt); k.speed = (k.now - was) / g.dt; k.at = along(KIT_RAIL, k.now); Object.assign(c.at, { x: k.at.x, z: k.at.z }); Object.assign(g.marks.kit, { x: k.at.x, z: k.at.z, off: !loose });
  }
  once('thief', t > .4, () => g.spawn('collector', { x: 9.6, z: -20.6 }, 'S14_a'));
  once('see', t > .8 && first, () => { g.line('Mara', 'Get the cart to that marked bay. Don’t let it go into the scrap channel.'); g.line('Pip', 'You’d think they would put wheels on the right things.'); });
  once('second', t > 7, () => { g.spawn('sweeper', { x: -5, z: -15.4 }, 'S14_b'); extra(g, 'S14_x', { x: -10, z: -15.4 }); });
  const thieves = g.alive.filter(e => e.kind === 'collector').length;
  once('again', !g.clamp.broken && t > 22 && !thieves, () => g.spawn('collector', { x: 10, z: -16 }, 'S14_c'));
  once('loose', g.clamp.broken, () => { g.spawn('magnet', { x: 9.4, z: -28.6 }, 'S14_d'); if (first) g.line('Mara', 'That’s one clamp. The other needs two pieces to hold it open.'); });
  once('lent', g.tray('S14_clamp').held > 0, () => g.spawn('sweeper', { x: 2, z: -30.6, wants: 'tray' }, 'S14_e'));
  once('rolls', g.clamp.broken && k.s > 15, () => g.spawn('sweeper', { x: -10.6, z: -16, wants: 'kit' }, 'S14_f'));
  once('past', k.passed, () => { g.shut = true; g.sendBack('S14_clamp'); g.say('bridge', { out: true, at: JAWS }); if (thieves < 2) g.spawn('collector', { x: -1, z: -30.8 }, 'S14_g'); g.spawn('sweeper', { x: -10.8, z: -22, wants: 'kit' }, 'S14_h'); extra(g, 'S14_y', { x: 0, z: -24 }); if (first) g.line('Mara', 'It’s through! Stay with it!'); });
  once('safe', k.now >= KIT_RAIL.len - .05 && !c.held, () => { c.open = true; c.grab = 0; k.speed = 0; k.stuck = null; g.marks.kit.off = true; g.story.kit = true; g.cast.Mara.pose = 'work'; g.say('kitsafe', { at: { ...k.at } }); g.line('Mara', 'It fits the old press. That’s our chance.'); });
  once('exit', told.safe && !g.alive.length, () => { g.doors[1].open = true; g.say('door', { at: { x: 4, z: -32.7 } }); if (first) g.line('Mara', 'There’s one stockroom left. I’ll take the kit round and meet you behind it.'); });
}

// ───────── S15: the last stockroom ─────────
function stockroom(g, once, first) {
  const t = g.t, p = g.p, c = g.captive, told = g.told, held = g.full('S15_door'), door = g.doors[2], grille = box(g, 'grille'), beyond = p.z < -51.6 && Math.abs(p.x) < 3.6, was = door.open;
  // One piece in the tray holds up both the hatch and the store's grille. Neither ever comes down on you, or shuts you in
  door.open = told.through ? !g.alive.length || beyond || (door.open && p.z < -51) : held || beyond; grille.open = held || !!told.through || over(p, NICHE, .9);
  if (door.open !== was) g.say(door.open ? 'door' : 'slammed', { at: { x: 0, z: -52.7 } });
  once('see', t > .7 && first, () => g.line('Kit', 'That’s not one of theirs. Loop, look. It’s round.'));
  once('foe', t > 1.6, () => { g.spawn('sweeper', { x: 8.6, z: -50 }, 'S15_a'); extra(g, 'S15_x', { x: -9.6, z: -40 }); });
  once('lent', held, () => { g.spawn('sweeper', { x: 9.6, z: -41, wants: 'tray' }, 'S15_b'); if (!told.block) { told.block = t; g.spawn('blocker', { x: -9.4, z: -50.4 }, 'S15_c'); } });
  once('out', c.open, () => { g.line('Kit', 'You’re actually taking us out?'); g.line('Loop', 'Even the small ones?'); g.line('Pip', 'Especially the small ones.'); g.spawn('sweeper', { x: -9.8, z: -39.6 }, 'S15_d'); if (!told.block) { told.block = t; g.spawn('blocker', { x: 9.4, z: -50.4 }, 'S15_c'); } });
  if (c.open) for (const who of SMALL) {
    const f = g.friends[who]; if (!f.go) { if (!f.goals.length && door.open && (who === 'Kit' || g.friends.Kit.z < -53.6)) { f.go = true; f.goals = [...steps(f, { x: 0, z: -52 }), ...steps({ x: 0, z: -52 }, { x: 0, z: -60.4 }), SAFE[who]].map(q => ({ ...q })); } }
    else if (!door.open && f.z > -52.4) { f.go = false; f.goals = [{ ...WAIT[who] }]; }
    else if (!f.goals.length && rescue(g.story, who)) g.say('rescued', { who, at: { x: f.x, z: f.z } });
  }
  once('through', c.open && SMALL.every(w => g.friends[w].go && g.friends[w].z < -53.6), () => { g.shut = true; g.sendBack('S15_door'); g.line('Loop', 'We’ve got the hatch! You can let go now!'); });
  const all = SMALL.every(w => g.story.rescued.includes(w));
  once('quiet', all && !g.alive.length && p.z < -59.6, () => { g.cue = 'M05'; g.cast.Mara.pose = null; g.say('quiet'); for (const w of SMALL) g.friends[w].wave = true; if (g.friends.Dot) g.line('Dot', 'Pip! Pip, there’s six of us!'); g.line('Pip', 'Six. I counted twice.'); });
  once('verdict', told.quiet && t > told.quiet + 4, () => { g.metal = enough(g); g.line('Mara', enough(g) ? (g.story.line ? 'We’ve got enough to try the alternative, if we’ve kept the line alive.' : 'We’ve got the metal, but the workers’ line is still down. There’s a last chance before the main press.') : 'We still need more spare matter; there’s a last chance before the main press.'); });
  once('enough', told.verdict && !g.metal && enough(g), () => g.line('Mara', g.story.line ? 'That’s six. We’ve got enough to try the alternative.' : 'That’s six. Now it only needs the workers’ line.'));
  once('exit', told.quiet && t > told.quiet + 6, () => { g.doors[3].open = true; g.say('door', { at: { x: 0, z: -70.7 } }); });
  if (told.exit && p.z < -72.4 && !g.done) { g.ledger.leave(); g.done = true; g.say('won'); }
}
const script = (g, once, first) => (g.room === 12 ? workshop : g.room === 13 ? kitLine : stockroom)(g, once, first);

function near(g) {
  const p = g.p, L = g.ledger, S = STORES[g.scene.id], c = g.captive;
  if (g.room === 12 && g.told.docked && !L.sources.RC02 && flat(p, g.cart.at) < 2.3) return { id: 'tip', free: true, time: R.bin, at: HOPPER, text: 'Hold E to tip this spare metal into the store. Your body stays the same' };
  if (g.room === 14 && !c.open && flat(p, CAGE) < 2.1) return { id: 'latch', free: true, time: R.latch, at: CAGE, text: 'Hold E to open the latch' };
  if (g.room === 14 && !L.sources.RC03 && flat(p, BIN) < 1.9) return { id: 'bin', free: true, time: R.bin, at: BIN, text: 'Hold E to set this spare metal aside for repairs. Your body stays the same' };
  if (S && !enough(g) && flat(p, S) < 1.6) return L.spare < 1 ? { id: 'give', free: true, time: Infinity, at: S, text: 'Only your core is left. You have nothing to give, and nobody minds' }
    : { id: 'give', free: true, time: 1.6, at: S, text: `PERMANENT: hold E to give 1 piece of your own body for good. R will not bring it back. You would have ${g.mass - 1} left` };
  return null;
}
function use(g, id) {
  const L = g.ledger, put = (key, at) => { if (!L.bank(key, g.scene.spare[key])) return false; g.say('banked', { at, have: L.reserve, need: RESERVE }); return true; };
  if (id === 'tip' && put('RC02', HOPPER)) g.line('Mara', 'Good. That’s for the machine. What you’re made of is still yours.');
  if (id === 'bin' && put('RC03', BIN)) g.line('Pip', 'Lots of metal. No cores. I checked.');
  if (id === 'give' && L.commit(1)) { const at = STORES[g.scene.id]; g.say('banked', { at, have: L.reserve, need: RESERVE }); g.say('gave', { from: { x: g.p.x, z: g.p.z }, at, have: L.reserve }); if (!g.told.gave) { g.told.gave = g.t || 1; g.line('Mara', 'Take what you need. Leave enough to keep moving.'); } }
  if (id === 'latch') { g.captive.open = true; for (const [i, who] of SMALL.entries()) g.addFriend(who, { x: CAGE.x + (i ? .4 : -.4), z: CAGE.z + 1.1 }).goals = [{ x: CAGE.x + 1.8, z: CAGE.z + 1 }, { ...WAIT[who] }]; g.say('freed', { at: CAGE }); }
}

const lend = s => `Lend the tray ${s.need - s.held} piece${s.need - s.held > 1 ? 's' : ''}`;
function goal(g) {
  const c = g.captive, t = g.told, foes = g.alive.length; if (c?.grab >= 1) return '';
  if (g.room === 12) return g.ledger.sources.RC02 ? (t.exit ? 'Go and find the repair kit' : 'Break the last machines') : t.docked ? 'Tip the spare metal into the store' : g.cart.stuck === 'foe' ? 'Clear the machine off the track' : g.cart.stuck === 'wedge' ? 'Smash the block that jams the cart' : 'Let the cart roll to the store';
  if (g.room === 13) {
    if (c.open) return t.exit ? 'Go on to the last stockroom' : 'Break the last machines'; const s = g.tray('S14_clamp'), k = g.cart;
    if (k.stuck === 'dragged') return 'Hit the Collector before it drags the kit away'; if (!g.clamp.broken) return 'Break the plated clamp on the rail'; if (k.stuck === 'foe') return 'Clear the machine off the rail'; if (k.stuck === 'magnet') return 'The Magnet is holding the cart. Jam it or break it';
    return !k.passed && !g.full('S14_clamp') ? `${lend(s)} to open the second clamp` : 'Bring the cart to Mara’s bay';
  }
  if (!c.open) return 'Open Kit and Loop’s cage'; if (!t.through) return g.full('S15_door') ? 'Keep them off the tray while Kit and Loop get out' : 'Lend the tray 1 piece to hold the hatch up';
  if (t.exit) return 'Go out to the docks'; if (t.quiet) return 'Take a moment'; if (foes) return 'Break the last machines'; return g.ledger.sources.RC03 ? 'Follow Kit and Loop' : 'Set the spare metal aside, or follow Kit and Loop';
}
function hint(g) {
  const p = g.p, k = g.cart, L = g.ledger, mine = L.pieces.some(q => q.mine && q.state === 'rest' && q.age > .6);
  if (g.room === 12 && g.told.exit && !L.sources.RC02 && p.z < -5 && p.x > 3) return 'You can leave this metal. There is one more chance later';
  if (g.room === 12 && k.stuck === 'wedge' && !g.alive.length) return 'Click or J to strike the block on the track';
  if (g.room === 13 && !g.captive.open) {
    if (g.alive.some(e => e.latched)) return 'Strike the Collector to loosen its grip, or throw a piece at it';
    if (!g.clamp.broken && flat(p, CLAMP) < 3.4) return g.clamp.open ? 'Strike it!' : 'Its front is plated. Go round and strike it from the rail side, or hit it with a heavy body';
    if (k.stuck === 'jaws' && L.spare + g.tray('S14_clamp').held < 2) return mine ? 'R calls your pieces back' : 'Too small to lend 2? There is loose type on the far side of the deck';
  }
  if (g.room === 14 && g.alive.some(e => e.kind === 'blocker')) return 'A Blocker charges in a straight line. Step aside, then hit it while it is stuck';
  return mine ? 'R calls your pieces back' : '';
}
function task(g) {
  const k = g.cart, c = g.captive;
  if (g.room === 12) return g.told.docked || k.s < .1 ? null : [{ foe: 'The cart is stuck: a machine is in the way', wedge: 'The cart is stuck: the track is jammed' }[k.stuck] ?? 'The spare metal is rolling', k.s / SPARE_RAIL.len, !!k.stuck];
  if (g.room === 13) return c.open ? null : c.grab > .02 ? ['The Collector is dragging the kit to the scrap chute', c.grab, true] : !g.clamp.broken ? null : [{ foe: 'The cart is stuck: a machine is in the way', magnet: 'The cart is stuck: the Magnet has it', jaws: 'The cart is stuck: the second clamp is shut' }[k.stuck] ?? 'The kit is on its way to Mara', k.s / KIT_RAIL.len, !!k.stuck];
  if (!c.open || g.told.through) return null; const n = SMALL.reduce((n, w) => n + clamp((-50 - g.friends[w].z) / 3.6, 0, 1), 0) / 2; return n > 0 || g.full('S15_door') ? [g.doors[2].open ? 'Kit and Loop are getting out' : 'Stopped: the hatch is down', n, !g.doors[2].open] : null;
}
/** The carts nudge you off their rails. They never hurt. */
function drift(g, q) { const k = g.cart; if (!k || k.gone) return null; const d = flat(q, k.at) || 1e-3; return d < 1.25 ? { x: (q.x - k.at.x) / d * 4, z: (q.z - k.at.z) / d * 4 } : null; }

const cab = (x, z, w, l) => block(x, z, w, l, 1.3, 'cabinet');
export default {
  chapter: 5, ready: true,
  rooms: [{ id: 'S13', chapter: 5, from: 14, spawn: { x: 2, z: 7.6 } }, { id: 'S14', chapter: 5, from: -14, spawn: { x: 6, z: -15.4 } }, { id: 'S15', chapter: 5, from: -38, spawn: { x: 4, z: -39.4 } }],
  trays: { S14_clamp: { x: -3.2, z: -23.4 }, S15_door: { x: 5, z: -49.4 } }, scenes: {},
  plan: {
    decks: [
      { scene: 0, x0: -10, x1: 10, z0: -8, z1: 10 }, { scene: 0, x0: -16, x1: -10, z0: -6, z1: 1 }, { scene: 0, x0: 10, x1: 14, z0: -1, z1: 8 }, { scene: 0, x0: 4, x1: 8, z0: -14, z1: -8, way: true },
      { scene: 1, x0: -12, x1: 12, z0: -32, z1: -14 }, { scene: 1, x0: -17, x1: -12, z0: -31, z1: -23 }, { scene: 1, x0: 2, x1: 6, z0: -38, z1: -32, way: true },
      { scene: 2, x0: -11, x1: 11, z0: -52, z1: -38 }, { scene: 2, ...NICHE }, { scene: 2, x0: -2.5, x1: 2.5, z0: -60, z1: -52, way: true }, { scene: 2, x0: -8, x1: 8, z0: -70, z1: -60 }, { scene: 2, x0: -2.5, x1: 2.5, z0: -76, z1: -70, way: true },
    ],
    build: () => ({
      doors: [wall(4, 8, -9, -8.5, 1.7, 'shutter'), wall(2, 6, -33, -32.5, 1.7, 'shutter'), wall(HATCH.x0, HATCH.x1, HATCH.z0, HATCH.z1, 1.7, 'shutter'), wall(-2.5, 2.5, -71, -70.5, 1.7, 'shutter')],
      boxes: [
        ...WEDGES.map(w => block(w.x, w.z, 1.2, 1.3, 1.1, w.id)), block(HOPPER.x, HOPPER.z, 1.6, 2, 1.1, 'hopper'), block(12.9, 5.2, 1.4, 4.4, .95, 'bench'), cab(-7, 4.6, 3.4, 1.3), cab(-1.6, 3.2, 1.3, 2.6), block(-14.6, -.2, 1.5, 1.3),
        block(CLAMP.x, CLAMP.z, 1.5, 1.1, 1.2, 'crate'), block(JAWS.x - 1.75, JAWS.z, .8, 1.5, 1.2, 'jaw'), block(JAWS.x + 1.75, JAWS.z, .8, 1.5, 1.2, 'jaw'), cab(7.2, -24.4, 4.4, 1.2), block(2.6, -26.6, 1.4, 1.4, 1.5, 'pillar'), block(-10.6, -19.4, 1.3, 1.3),
        block(CAGE.x, CAGE.z, 1.5, 1.5, 1.4, 'cage'), wall(11, 11.3, NICHE.z0, NICHE.z1, 1.5, 'grille'), cab(1.2, -45, 3.4, 1.2), cab(-3, -41.2, 1.3, 2.6), block(8.2, -45.8, 1.3, 1.3), block(-9.8, -44, 1.3, 1.3),
      ],
    }),
  },
  setup, script, goal, near, use, hint, task, drift, machines() {},
  end: { title: 'Kit and Loop are out', text: g => `All six rejects are free. The repair kit is safe with Mara${g.ledger.reserve >= RESERVE ? ', and there is enough spare metal to rebuild the line' : `. ${g.ledger.reserve} of ${RESERVE} pieces of spare metal are set aside, and there is one more chance to find the rest`}. The way out leads to the loading docks. That is Chapter 6.` },
};
