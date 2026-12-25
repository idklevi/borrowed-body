// The whole game in one go, the way a player gets it: every chapter leads into the next with the same body and story.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { valid } from '../src/saves.js';
import { play } from './bot.js';
import { at, balanced, idle, run } from './help.js';

for (const o of [{ bin: true, max: 7 }, { max: 3, seed: 3 }, { max: 10, seed: 5, react: .32, miss: .35 }]) test(`from the belt to an ending: ${JSON.stringify(o)}`, t => {
  const g = new Game(), times = [];
  for (let c = 1; c <= 8; c++) {
    assert.equal(g.chapter, c); const s = play(g, { limit: 900, ...o }); times.push(Math.round(s)); assert.ok(g.done, `stuck in ${g.scene.id}: ${g.goal}, body ${g.mass}, retries ${g.stats.retries}`); balanced(g);
    if (c < 8) { assert.ok(g.more); assert.ok(valid({ ...JSON.parse(JSON.stringify(g.snapshot())), room: g.room + 1, version: 1 }), `no save after chapter ${c}`); g.advance(); }
  }
  assert.ok(!g.more); assert.ok(['A', 'B', 'C'].includes(g.story.ending)); assert.deepEqual([...g.story.rescued].sort(), ['Dot', 'Kit', 'Loop', 'Nim', 'Pip', 'Tick']);
  t.diagnostic(`ending ${g.story.ending}, reserve ${g.ledger.reserve}, line ${g.story.line}, ${g.stats.hits} hits, ${g.stats.retries} retries, seconds per chapter ${times}`);
});
test('a Sweeper sent at a mark goes for the mark, not for you', () => { const g = at('S07', 5); g.script = () => {}; g.enemies = []; let hits = 0; g.marks = { post: { x: g.p.x + 5, z: g.p.z - 3, r: .8, hit: () => { hits++; } } }; g.spawn('sweeper', { x: g.p.x + 5, z: g.p.z - .5, wants: 'post' }, 'm'); run(g, 5, idle); assert.ok(hits > 0); });
test('every scene can be started on its own and finished', () => { for (let r = 0; r < 24; r++) { const g = new Game(); g.startAt(r, 5); play(g, { limit: 900 }); assert.ok(g.done, `stuck in ${g.scene.id} after starting at S${r + 1}: ${g.goal}`); balanced(g); } });
