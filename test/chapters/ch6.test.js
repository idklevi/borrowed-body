import test from 'node:test';
import assert from 'node:assert/strict';
import { at, balanced, finish, fuzz, idle, put, run } from '../help.js';
import { AT, STOP, along } from '../../src/chapters/ch6.js';

const quiet = (id, body, told) => { const g = at(id, body); Object.assign(g.told, told); return g; };
const S16 = { in: 1, out: 1, foe: 1, status: 1, lent: 1, more: 1, last: 1 }, S17 = { one: 1, offer: 1, plough: 1, thief: 1, two: 1, lent: 1, again: 1, end: 1 };

test('Chapter 6 can be finished light, balanced and heavy', () => { for (const body of [2, 5, 9]) finish(6, { body }); finish(6, { greedy: false }); finish(6, { body: 2, greedy: false, all: false }); });
test('random keys never break Chapter 6', () => fuzz(['S16', 'S17', 'S18']));
test('the gate needs the guards beaten, two pieces and time, and gives the pieces back', () => {
  const g = at('S16', 5); run(g, .2); assert.equal(g.trays.length, 0); Object.assign(g.told, S16); run(g, .1); assert.equal(g.trays.length, 1);
  g.ledger.deposit('S16_gate'); run(g, 3); assert.equal(g.crank, 0); g.ledger.deposit('S16_gate'); run(g, 5); assert.ok(g.crank > .4 && !g.doors[0].open); run(g, 6); assert.ok(g.doors[0].open); assert.equal(g.mass, 5); balanced(g);
});
test('the smallest body can always open the gate and carry the cart over', () => { for (const id of ['S16', 'S17']) { const g = at(id, 2); const c = g.ledger.pieces[0]; put(g, c.x, c.z); run(g, 1.4); assert.ok(g.ledger.spare >= 2, id); } });
test('the cart waits for you, for a machine, and for the switch', () => {
  const g = quiet('S17', 5, S17); put(g, 5, -21.5); run(g, 6); assert.equal(g.cart.why, 'you'); assert.equal(g.stats.hits, 0); const s = g.cart.s; run(g, 2); assert.equal(g.cart.s, s);
  put(g, 0, -34); g.spawn('crusher', { x: 5.4, z: -21.5 }, 'c'); for (const e of g.enemies) { e.hp = 99; e.update = () => null; e.state = 'chase'; } run(g, 1); assert.equal(g.cart.why, 'them'); g.enemies = [];
  run(g, 8); assert.equal(g.cart.why, 'points'); assert.equal(g.cart.s, STOP.points); put(g, AT.points.x, AT.points.z - .6); run(g, 1, { ...idle, act: true }); assert.ok(g.turned); run(g, 1); assert.ok(g.cart.s > STOP.points);
});
test('the platform carries the cart only while two pieces are lent, and never drops it', () => {
  const g = quiet('S17', 5, S17); g.turned = true; put(g, 6, -37); g.cart.s = STOP.ferry; run(g, 3); assert.equal(g.ferry, 0); g.ledger.deposit('S17_platform'); g.ledger.deposit('S17_platform'); run(g, 5); const k = g.ferry; assert.ok(k > .2);
  g.sendBack('S17_platform'); run(g, 2); assert.ok(g.ferry < k && g.ferry > 0); assert.equal(g.cart.why, 'tray'); g.ledger.deposit('S17_platform'); g.ledger.deposit('S17_platform'); run(g, 22); assert.ok(g.told.landed && g.bridge.open); assert.equal(g.mass, 5); assert.deepEqual(along(g.cart.s), along(STOP.end)); balanced(g);
});
test('a Collector takes the cart slowly, hits free it, and losing it restarts the scene exactly', () => {
  const g = quiet('S17', 5, S17), saved = JSON.stringify(g.ledger.save()); put(g, -10, -37); g.spawn('collector', { x: 2, z: -24.4 }, 'c'); run(g, 6); assert.ok(g.captive.held || g.cart.why === 'held'); const grab = g.captive.grab, s = g.cart.s; assert.ok(grab > .1 && grab < .7); run(g, 1); assert.equal(g.cart.s, s);
  const e = g.alive[0]; g.strike(e, 1.5, { x: 9, z: -9 }, 1, 'hit'); assert.ok(g.captive.grab < grab + .1); for (let i = 0; i < 1200 && !g.stats.retries; i++) g.step(1 / 60, idle); assert.equal(g.stats.retries, 1); assert.equal(g.cart.s, 0); assert.equal(g.captive.grab, 0); assert.equal(JSON.stringify(g.ledger.save()), saved); balanced(g);
});
test('a Blocker knocks the cart back but cannot destroy it', () => { const g = quiet('S17', 5, S17); g.turned = true; put(g, -10.5, -37.5); g.cart.s = STOP.corner; g.t = 3; run(g, .1); const e = g.spawn('blocker', { x: 2.4, z: -30, wants: 'cart' }, 'b'); run(g, .8); e.go('charge'); Object.assign(e, { yaw: Math.PI / 2, gone: 0, landed: false, at: 'cart' }); let hit = false; for (let i = 0; i < 480 && !hit; i++) { g.step(1 / 60, idle); hit = g.cart.why === 'jam'; } assert.ok(hit); const s = g.cart.s; run(g, .4); assert.ok(g.cart.s < s); assert.equal(g.stats.retries, 0); });
test('a gust moves a light body more than a heavy one', () => { const push = body => { const g = quiet('S16', body, S16); put(g, 0, 7); g.t = 8.7; run(g, 2); return g.p.x; }; assert.ok(push(2) > push(9) * 3); });
test('the exit gets ready with one piece, stays sealed, and you leave alone with that piece', () => {
  const g = at('S18', 5); run(g, 1); assert.ok(!g.doors[1].open); g.ledger.deposit('S18_release'); run(g, 4); assert.ok(g.told.ready); assert.ok(g.goal.includes('R')); assert.ok(!g.done);
  put(g, 8.4, -53.8); g.step(1 / 60, { ...idle, call: true }); run(g, 10); assert.equal(g.mass, 5); assert.ok(g.doors[1].open); put(g, 0, -78.4); run(g, 1, { x: 0, z: -1 }); assert.ok(g.done); assert.ok(g.pip.z > -60); balanced(g);
});
test('the story flags are untouched, and a retry restores them', () => { const g = at('S17', 5), s = JSON.stringify(g.story); run(g, 5); g.retry(); assert.equal(JSON.stringify(g.story), s); assert.equal(g.pip.state, 'ride'); g.retry(); assert.equal(g.enemies.length, 0); });
