import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKER, BlockerBrain } from '../src/enemies.js';
const go = (b, target, s, collide = () => {}) => { const seen = []; for (let i = 0; i < s * 60; i++) { const e = b.update(1 / 60, target, { collide }); if (e) seen.push(e); } return seen; };
test('a Blocker charges its full distance when nothing is in the way, and is not stunned', () => { const b = new BlockerBrain(0, 0); const seen = go(b, { x: 0, z: 5 }, 3.4); assert.ok(seen.includes('charge')); assert.ok(b.gone > BLOCKER.far - .2, `went ${b.gone}`); assert.notEqual(seen[1], 'crash'); });
test('it is stunned and open after running into something', () => { const b = new BlockerBrain(0, 0), wall = p => { if (p.z > 3) p.z = 3; }; const seen = []; for (let i = 0; i < 300 && !b.open; i++) { const e = b.update(1 / 60, { x: 0, z: 5 }, { collide: wall }); if (e) seen.push(e); } assert.ok(b.open); assert.deepEqual(seen, ['charge', 'crash']); });
test('the front plate turns light blows aside, the back does not', () => { const front = new BlockerBrain(0, 0), back = new BlockerBrain(0, 0); for (const b of [front, back]) { b.go('chase'); b.yaw = 0; } front.hurt(1, { x: 0, z: 1 }, 1); back.hurt(1, { x: 0, z: -1 }, 1); assert.ok(front.blocked && !back.blocked); assert.ok(front.hp > back.hp); });
