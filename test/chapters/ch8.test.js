import test from 'node:test';
import assert from 'node:assert/strict';
import { finish } from '../help.js';
for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 5, greedy: false }])
  test(`Chapter 8 can be finished: ${JSON.stringify(o)}`, t => { const { g, s } = finish(8, o); assert.equal(g.story.ending, 'A'); t.diagnostic(`${s.toFixed(0)} s, ${g.stats.retries} retries, ${g.stats.hits} hits, body ${g.mass}`); });
