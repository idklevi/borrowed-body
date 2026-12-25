import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMS } from '../../src/forms.js';
import { BIN, CAGE, CLAMP, JAWS, KIT_RAIL, NICHE, STORES, WEDGES } from '../../src/chapters/ch5.js';
import { at, balanced, finish, fuzz, idle, inBox, put, run } from '../help.js';

const act = { ...idle, act: true }, lines = g => g.events.filter(e => e.type === 'line').map(e => e.text), clear = g => { g.enemies = []; };
/** A scene with its waves marked as sent, so one mechanic can be looked at alone. */
const calm = (id, body, ...skip) => { const g = at(id, body); for (const k of skip) g.told[k] = 1; g.ledger.pieces = []; g.ledger.minted = g.ledger.total; run(g, 1 / 60); clear(g); return g; };
const quietKit = (body = 5) => calm('S14', body, 'thief', 'second', 'again', 'loose', 'lent', 'rolls', 'past'), quietStock = (body = 5) => calm('S15', body, 'foe', 'lent', 'block');
const unclamp = g => { g.clamp.open = true; g.hitTarget(g.clamp, 9, 1, 'hit'); };
const freeSmall = g => { put(g, CAGE.x + 1.6, CAGE.z + 1); run(g, 1.6, act); clear(g); };

for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 5, greedy: false }, { body: 2, greedy: false }, { body: 1 }, { body: 5, throws: true }, { body: 5, plan: 'skip' }, { body: 5, plan: 'give' }, { body: 5, plan: 'bin' }])
  test(`Chapter 5 can be finished: ${JSON.stringify(o)}`, t => {
    const { g, s } = finish(5, o); assert.deepEqual([...g.story.rescued].sort(), ['Dot', 'Kit', 'Loop', 'Nim', 'Pip', 'Tick']); assert.ok(g.story.kit); assert.equal(g.ledger.reserve, { skip: 2, give: 7 }[o.plan] ?? 6);
    t.diagnostic(`${s.toFixed(0)} s, ${g.stats.hits} hits, ${g.stats.retries} retries, body ${g.mass}`);
  });
test('finishing works with nothing saved up from earlier chapters', () => { const { g } = finish(5, { all: false, plan: 'skip' }); assert.equal(g.ledger.reserve, 0); assert.ok(g.story.kit); });
test('random keys in all three scenes', () => fuzz(['S13', 'S14', 'S15']));

test('S13: the cart waits at each block, and the metal is banked once without touching your body', () => {
  const g = calm('S13', 5, 'foe', 'second', 'third'); run(g, 8); assert.equal(g.cart.stuck, 'wedge'); assert.ok(g.cart.at.x < WEDGES[0].x); for (const w of g.wedges) { g.hitTarget(w, 9, 1, 'hit'); run(g, 8); } assert.ok(g.told.docked);
  put(g, 4.4, -1.4); run(g, 1.2, act); assert.equal(g.ledger.reserve, 4); assert.equal(g.mass, 5); const e = g.events.find(e => e.type === 'banked'); assert.deepEqual([e.have, e.need], [4, 6]); run(g, 3, act); assert.equal(g.ledger.reserve, 4); balanced(g);
  g.retry(); assert.equal(g.ledger.reserve, 2); assert.ok(!g.wedges[0].broken); assert.ok(!g.boxes.find(b => b.kind === WEDGES[0].id).open);
});
test('S13: a robot on the track stops the cart, and the way out opens without the metal', () => {
  const g = calm('S13', 5, 'second', 'third'); put(g, 9, 9); const e = g.spawn('sweeper', { x: -12.6, z: -3 }, 'q'); e.go('idle'); for (let i = 0; i < 120; i++) { e.pos = { x: -12.4, z: -3 }; run(g, 1 / 60); } assert.equal(g.cart.stuck, 'foe'); clear(g); run(g, 4); clear(g); run(g, 2); assert.ok(g.doors[0].open); assert.ok(!g.ledger.sources.RC02);
});
test('giving a piece of yourself is labelled permanent, never comes back, and never takes the core', () => {
  const g = calm('S13', 3, 'foe', 'second', 'third'); put(g, STORES.S13.x - 1.2, STORES.S13.z); run(g, .1); assert.match(g.near.text, /PERMANENT/); run(g, 1, act); assert.equal(g.mass, 3); run(g, .8, act); assert.equal(g.mass, 2); assert.equal(g.ledger.reserve, 3);
  g.step(1 / 60, { ...idle, call: true }); run(g, 2); assert.equal(g.mass, 2); run(g, 9, act); assert.equal(g.mass, 1); assert.equal(g.ledger.reserve, 4); balanced(g); g.retry(); assert.equal(g.mass, 3); assert.equal(g.ledger.reserve, 2);
});
test('S14: the plate turns a light blow aside, but not a heavy one or one from behind', () => {
  for (const [body, z, broke] of [[5, CLAMP.z + 1.4, false], [9, CLAMP.z + 1.5, true], [5, CLAMP.z - 1.4, true], [2, CLAMP.z - 1.3, true]]) { const g = quietKit(body); put(g, CLAMP.x, z); g.p.yaw = z > CLAMP.z ? Math.PI : 0; run(g, 5, q => ({ ...idle, attack: q.t % .8 < .02 })); assert.equal(g.clamp.broken, broke, `body ${body} at ${z}, ${FORMS[g.p.form].name}`); }
});
test('S14: two pieces hold the jaws open, and come home once the cart is through', () => {
  const g = quietKit(5); delete g.told.past; put(g, 8, -30); unclamp(g); run(g, 16); assert.equal(g.cart.stuck, 'jaws'); g.ledger.deposit('S14_clamp'); run(g, 2); assert.equal(g.cart.stuck, 'jaws'); g.ledger.deposit('S14_clamp'); run(g, 3.5); assert.ok(g.cart.passed); clear(g); run(g, 2); assert.equal(g.mass, 5); assert.ok(!g.story.kit);
  run(g, 14); assert.ok(g.story.kit); assert.ok(g.doors[1].open); assert.equal(g.events.filter(e => e.type === 'kitsafe').length, 1); assert.ok(Math.abs(g.captive.at.x - KIT_RAIL.pts.at(-1).x) < .2); balanced(g); g.retry(); assert.ok(!g.story.kit);
});
test('S14: a Collector drags the cart, hits loosen it, and losing it restarts the scene', () => {
  const g = quietKit(5), before = JSON.stringify(g.saved.ledger), x = g.cart.at.x; put(g, -10, -31); const e = g.spawn('collector', { x: 8, z: -20 }, 'c'); run(g, 6); assert.ok(e.latched); assert.ok(g.cart.at.x > x + 1); const had = g.captive.grab; g.strike(e, 1.5, g.p, 1, 'hit'); assert.ok(g.captive.grab < had);
  for (let i = 0; i < 1800 && !g.stats.retries; i++) run(g, 1 / 60); assert.equal(g.stats.retries, 1); assert.equal(g.stats.taken, 1); assert.ok(g.t < 1); assert.equal(g.captive.grab, 0); assert.equal(g.cart.at.x, x); assert.ok(!g.story.kit); assert.equal(JSON.stringify(g.saved.ledger), before); balanced(g);
});
test('S14: a machine on the rail or a pulling Magnet stops the cart', () => {
  const g = quietKit(5); put(g, 8, -30); unclamp(g); run(g, 1); const e = g.spawn('sweeper', { x: 0, z: 0 }, 'q'); for (let i = 0; i < 60; i++) { e.pos = { x: g.cart.at.x - 1.2, z: -19 }; run(g, 1 / 60); } assert.equal(g.cart.stuck, 'foe'); clear(g); const s = g.cart.s; run(g, 1); assert.ok(g.cart.s > s + .8);
  const m = g.spawn('magnet', { x: g.cart.at.x, z: -23 }, 'm'); m.go('pull'); run(g, .1); assert.equal(g.cart.stuck, 'magnet'); assert.ok(JAWS.s > g.cart.s);
});
test('S15: the hatch and the store open while the tray is full, and never shut you in', () => {
  const g = quietStock(5), grille = g.boxes.find(b => b.kind === 'grille'); assert.ok(!grille.open && !g.doors[2].open); g.ledger.deposit('S15_door'); run(g, .1); assert.ok(grille.open && g.doors[2].open); put(g, BIN.x - 1.2, BIN.z); run(g, 1.2, act); assert.equal(g.ledger.reserve, 6);
  g.sendBack('S15_door'); run(g, 1); assert.ok(grille.open); assert.ok(inBox(g.p, NICHE)); put(g, 8, -47.6); run(g, .1); assert.ok(!grille.open && !g.doors[2].open); balanced(g);
});
test('S15: Kit and Loop wait at a shut hatch, and count once, when they are out', () => {
  const g = quietStock(5); freeSmall(g); run(g, 4); assert.ok(g.friends.Kit.z > -52); assert.ok(!g.story.rescued.includes('Kit')); g.ledger.deposit('S15_door'); run(g, 1); g.sendBack('S15_door'); run(g, 2); assert.ok(!g.told.through); g.ledger.deposit('S15_door'); run(g, 14); assert.ok(g.told.through); assert.equal(g.mass, 5); assert.ok(g.doors[2].open);
  assert.equal(g.events.filter(e => e.type === 'rescued').length, 2); assert.equal(g.story.rescued.length, 6); g.retry(); assert.equal(g.story.rescued.length, 4); assert.equal(g.friends.Kit.state, 'caged');
});
test('S15: Mara’s last words fit what you have, and giving a piece late still counts', () => {
  for (const [bank, line, say] of [[true, true, /enough to try the alternative, if/], [false, true, /still need more spare matter/], [true, false, /workers’ line is still down/]]) {
    const g = quietStock(5); g.story.line = line; if (bank) g.ledger.bank('RC03', 2); freeSmall(g); g.ledger.deposit('S15_door'); run(g, 14); g.events = []; put(g, 0, -61); run(g, 5); assert.ok(lines(g).some(s => say.test(s)), lines(g).join('|')); assert.equal(g.alive.length, 0); run(g, 3); assert.ok(g.doors[3].open);
    if (!bank) { put(g, STORES.S15.x - 1.2, STORES.S15.z); run(g, 4, act); assert.equal(g.ledger.reserve, 6); assert.ok(lines(g).some(s => /That’s six/.test(s))); } put(g, 0, -69); run(g, 3, { x: 0, z: -1 }); assert.ok(g.done); balanced(g);
  }
});
