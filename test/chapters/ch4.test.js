import test from 'node:test';
import assert from 'node:assert/strict';
import { CART, FULL, HOLD, HOME, LINE, MEND, SIDES, SWITCH, TRACK, WAVES, route } from '../../src/chapters/ch4.js';
import { TRAYS } from '../../src/level.js';
import { at, balanced, finish, fuzz, idle, put, run } from '../help.js';
const act = { ...idle, act: true }, until = (g, when, s, input) => { for (let i = 0; i < s * 60 && !when(g); i++) g.step(1 / 60, input ?? idle); assert.ok(when(g), `still waiting in ${g.scene.id}: ${g.goal}`); };
/** The line with no machines coming, so one thing can be tried at a time. */
const quiet = (body = 5) => { const g = at('S11', body); g.wave = WAVES.length; run(g, 5); return g; };
const throwTo = (g, want) => { for (const k in want) if (g.sw[k] !== want[k]) { put(g, SWITCH[k].x, SWITCH[k].z + 1.2); until(g, q => q.sw[k] === want[k], 3, act); } };

for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 5, greedy: false }, { body: 2, greedy: false }, { body: 5, lamps: true, brace: true }, { body: 5, all: false }])
  test(`Chapter 4 can be finished: ${JSON.stringify(o)}`, t => { const { g, s } = finish(4, o); assert.equal(g.ledger.reserve, o.all === false ? 0 : 2); assert.equal(g.story.kit, false); t.diagnostic(`${s.toFixed(0)} s, ${g.stats.hits} hits, ${g.stats.retries} retries, line ${g.story.line}, body ${g.mass}`); });
test('Chapter 4: random keys break nothing', () => fuzz(['S10', 'S11', 'S12'], 6, 60));

test('the lift carries the workers up on one lent piece, and the piece comes back', () => {
  const g = at('S10', 5); put(g, HOME.crank.x - 1.2, HOME.crank.z); run(g, 1.1, act); assert.ok(g.told.wound); run(g, 7); assert.equal(g.up, 0);
  put(g, TRAYS.S10_lift.x - 1, TRAYS.S10_lift.z); run(g, .5, act); assert.equal(g.mass, 4); until(g, q => q.told.home, 9); assert.equal(g.cast.WorkerA.y, HOME.high); assert.ok(!g.doors[0].open);
  g.step(1 / 60, { ...idle, call: true }); run(g, 2.5); assert.equal(g.mass, 5); assert.ok(g.doors[0].open); balanced(g);
});
test('a piece forgotten in the lift tray comes home by itself', () => { const g = at('S10', 3); g.told.wound = 1; run(g, 8); g.ledger.deposit('S10_lift'); until(g, q => q.doors[0].open, 30); run(g, 1); assert.equal(g.tray('S10_lift').held, 0); balanced(g); });
test('winding all three lamps is worth one piece, once', () => { const g = at('S10', 3); for (const q of HOME.lamps) { put(g, q.x, q.z + .8); run(g, .8, act); } assert.deepEqual([...g.lit].sort(), [0, 1, 2]); run(g, 2); assert.equal(g.mass, 4); run(g, 2, act); assert.equal(g.mass, 4); balanced(g); });

test('the supports stand 8 apart, and the work takes 60 to 75 seconds', () => { assert.equal(LINE.right.x - LINE.left.x, 8); assert.ok(HOLD >= 60 && HOLD <= 75); assert.ok(WAVES.every((w, i) => !i || w[0] >= WAVES[i - 1][0]) && WAVES.at(-1)[0] < HOLD); });
test('both supports up: the line is saved, once, and a retry forgets it', () => {
  const g = quiet(); assert.equal(g.story.line, false); run(g, HOLD - 6); assert.ok(!g.told.clear); assert.equal(g.story.line, false); run(g, 8); assert.ok(g.told.clear); assert.equal(g.story.line, true); assert.equal(g.captive.open, true); run(g, 3); assert.ok(g.doors[1].open);
  g.retry(); assert.equal(g.story.line, false); assert.equal(g.work, 0); assert.ok(SIDES.every(k => g.sup[k].hp === FULL && !g.sup[k].down && !g.marks[k].off)); balanced(g);
});
test('a lost support does not stop the scene, but the line is not saved', () => {
  const g = quiet(); g.sup.left.hp = 1; g.marks.left.hit({ kind: 'blocker' }, 26); assert.ok(g.sup.left.down && g.marks.left.off); run(g, HOLD + 4); assert.ok(g.told.clear); assert.equal(g.story.line, false); assert.equal(g.stats.retries, 0); assert.ok(g.doors[1].open); put(g, 0, -47); run(g, 1.5, { x: 0, z: -1 }); assert.equal(g.scene.id, 'S12'); assert.equal(g.story.line, false);
});
test('losing both supports ends the fight early', () => { const g = quiet(); for (const k of SIDES) { g.sup[k].hp = 1; g.marks[k].hit({ kind: 'sweeper' }); } run(g, 7); assert.ok(g.told.clear && g.doors[1].open); assert.equal(g.story.line, false); });
test('two lent pieces brace the weaker support, and it takes less than half the damage', () => {
  const g = quiet(); g.sup.right.hp = 80; g.ledger.deposit('S11_brace'); run(g, .1); assert.equal(g.brace, null); g.ledger.deposit('S11_brace'); run(g, .1); assert.equal(g.brace, 'right');
  for (const k of SIDES) g.marks[k].hit({ kind: 'blocker' }); const lost = { left: FULL - g.sup.left.hp, right: 80 - g.sup.right.hp }; assert.ok(lost.right > 0 && lost.right < lost.left / 2); g.sendBack('S11_brace'); run(g, 1); assert.equal(g.brace, null); balanced(g);
});
test('holding E wedges a damaged support back up, but never a fallen one', () => { const g = quiet(); g.sup.left.hp = 40; put(g, LINE.left.x, LINE.left.z + 1.6); run(g, 1.2, act); assert.equal(g.sup.left.hp, 40 + MEND); g.sup.left.hp = 1; g.marks.left.hit({ kind: 'blocker' }); assert.equal(g.C.near(g), null); });
test('every machine is announced a second and a half before it comes, from a hatch in front', () => {
  const g = at('S11', 5); let said = -9, n = 0; g.vitals.max = 1e9; for (let i = 0; i < 40 * 60; i++) { g.vitals.hp = 1e9; g.captive.grab = 0; g.step(1 / 60, idle); for (const e of g.events.splice(0)) { if (e.type === 'hatch') said = g.t; if (e.type === 'spawn') { n++; assert.ok(g.t - said >= 1.4, `${e.kind} after ${g.t - said}`); assert.ok(e.at.z < -38); } } } assert.ok(n >= 4);
});
test('a Blocker left alone charges a support and damages it', () => { const g = quiet(); put(g, 9, -21); g.spawn('blocker', { x: -9, z: -38.4, wants: 'left' }, 'b'); run(g, 9); assert.ok(g.sup.left.hp < FULL); assert.equal(g.sup.right.hp, FULL); });
test('a Collector that gets the parts restarts the scene exactly', () => { const g = at('S11', 5), before = JSON.stringify(g.ledger.save()); run(g, 5); g.captive.grab = 1; until(g, q => q.stats.retries === 1, 4); assert.equal(g.work, 0); assert.equal(g.captive.grab, 0); assert.equal(JSON.stringify(g.ledger.save()), before); });

test('the switches: one setting reaches each place, and the start leads to the press', () => {
  const ends = {}; for (let i = 0; i < 8; i++) { const s = { a: i & 1, b: i >> 1 & 1, c: i >> 2 & 1 }, p = route(s); assert.ok(p.every(n => TRACK[n])); (ends[p.at(-1)] ??= []).push(s); }
  assert.deepEqual(ends.L, [{ a: 1, b: 1, c: 1 }]); assert.deepEqual(ends.H, [{ a: 1, b: 1, c: 0 }]); assert.equal(at('S12').C && route(at('S12').sw).at(-1), 'P');
});
test('the cart needs two pieces, shows the old way first, then two good loads open the gate', () => {
  const g = at('S12', 5); run(g, 4); assert.equal(g.cart.state, 'dock'); g.ledger.deposit('S12_cart'); run(g, 3); assert.equal(g.cart.state, 'dock'); g.ledger.deposit('S12_cart'); put(g, 0, -50); until(g, q => q.told.pressed, 20); assert.equal(g.runs, 0);
  throwTo(g, { a: 1, b: 1, c: 1 }); put(g, 0, -50); until(g, q => q.runs === 1, 40); until(g, q => q.told.reset, 20); assert.equal(g.sw.a + g.sw.b, 0); throwTo(g, { a: 1, b: 1, c: 0 }); put(g, 0, -50); until(g, q => q.runs === 2, 50); until(g, q => q.doors[2].open, 8); assert.equal(g.mass, 5); assert.equal(g.tray('S12_cart').held, 0); balanced(g);
});
test('calling the pieces back stops the cart, and standing in its way never jams it for good', () => {
  const g = at('S12', 5); g.ledger.deposit('S12_cart'); g.ledger.deposit('S12_cart'); put(g, 0, -50); until(g, q => q.cart.state === 'go' && q.cart.t > CART.wait + .4, 5); g.sendBack('S12_cart'); run(g, .2); const x = g.cart.x; run(g, 1.5); assert.equal(g.cart.x, x);
  g.ledger.deposit('S12_cart'); g.ledger.deposit('S12_cart'); put(g, TRACK.A.x + .4, TRACK.A.z + .4); until(g, q => q.told.pressed, 30); assert.equal(g.stats.hits, 0);
});
test('a saved line is worth a present in S12, and nothing needs it', () => { for (const line of [true, false]) { const g = at('S11', 2); g.story.line = line; g.enter(11); assert.equal(!!g.ledger.sources.S12_thanks, line); assert.ok(g.ledger.spare + g.scene.caches.S12_cache >= g.scene.trays.S12_cart); } });
