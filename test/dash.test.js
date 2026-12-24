import test from 'node:test';
import assert from 'node:assert/strict';
import { Dash, DASH } from '../src/dash.js';

const still = { x: 0, z: 0 };
test('covers the same distance at any frame rate', () => {
  for (const fps of [24, 60, 144]) {
    const d = new Dash(); d.start({ x: 1, z: 1 }, 0); let sum = 0;
    for (let i = 0; i < fps; i++) sum += d.update(1 / fps);
    assert.ok(Math.abs(sum - DASH.distance) < 1e-6, `${fps} fps: ${sum}`); assert.equal(d.active, false);
  }
});
test('goes where you steer, or the way you face when standing still', () => {
  const d = new Dash(); d.start({ x: -3, z: 0 }, 0); assert.deepEqual(d.dir, { x: -1, z: 0 });
  d.reset(); d.start(still, Math.PI / 2); assert.ok(Math.abs(d.dir.x - 1) < 1e-9);
});
test('cannot be used again until it recharges, and frozen time does not recharge it', () => {
  const d = new Dash(); assert.equal(d.start(still, 0), true); assert.equal(d.charge, 0);
  d.update(DASH.cooldown / 2); assert.equal(d.start(still, 0), false);
  for (let i = 0; i < 99; i++) d.update(0); assert.equal(d.start(still, 0), false);
  d.update(DASH.cooldown / 2 + .01); assert.equal(d.charge, 1); assert.equal(d.start(still, 0), true);
});
test('safe during the dash and just after, then not', () => {
  const d = new Dash(); assert.equal(d.untouchable, false); d.start(still, 0); assert.equal(d.untouchable, true);
  d.update(DASH.time + .01); assert.equal(d.active, false); assert.equal(d.untouchable, true);
  d.update(DASH.grace); assert.equal(d.untouchable, false);
});
