// The cast as data: enough room in the block field, and nothing that creature.js cannot draw. How they look is checked by eye.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAST, FRIENDS, TINT, extras } from '../src/cast.js';

const everyone = Object.entries({ ...FRIENDS, ...CAST }), creature = readFileSync(new URL('../src/creature.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const PER = +creature.match(/PER = (\d+)/)[1], LETTERS = creature.match(/LETTERS = '(\w+)'/)[1], FIELD = +main.match(/blockField\((\d+)\)/)[1], blocks = o => o.mass * PER + extras(o.wear), hex = c => [c >> 16, c >> 8 & 255, c & 255];

test('a full scene fits in the block field with room for loose pieces', () => {
  const all = everyone.reduce((n, [, o]) => n + blocks(o), 0) + 10 * PER + 3 * PER;      // plus a heavy Loose, and Pip
  assert.ok(all < FIELD * .6, `${all} of ${FIELD}`);
  for (const [who, o] of everyone) assert.ok(extras(o.wear) < o.mass * PER * .6, `${who} wears ${extras(o.wear)} blocks`);
});
test('extras counts rings, words, layers and holes', () => {
  assert.equal(extras([{ ring: [7, 1] }, { word: 'WORK' }, { art: ['X.X', ' X '], deep: 2 }, { paint: [0, 1, -4, 4] }, { limb: ['foR'] }]), 7 + 4 + 6); assert.equal(extras(), 0);
});
test('every shape, pose, part and letter exists', () => {
  const block = name => creature.slice(creature.indexOf(`const ${name} = {`), creature.indexOf('\n};', creature.indexOf(`const ${name} = {`))), parts = ['trunk', 'stem', 'haL', 'haR', 'staff', 'foL', 'foR', 'upL', 'upR', 'ftL', 'ftR'];
  for (const [who, o] of everyone) {
    assert.match(block('SHAPE'), new RegExp(`\\b${o.kind}:`), who); assert.match(block('WORK'), new RegExp(`\\b${o.work ?? 'pull'}\\(`), who); assert.match(block('BOW'), new RegExp(`\\b${o.bow ?? 'curl'}:`), who);
    for (const w of o.wear) {
      assert.equal(['paint', 'limb', 'ring', 'art', 'word'].filter(k => w[k]).length, 1, `${who}: one kind of thing each`); assert.ok(w.ink !== undefined || w.inks, `${who}: a colour`);
      for (const p of [w.part ?? 'trunk', ...(w.limb ?? [])]) assert.ok(parts.includes(p), `${who}: ${p}`); for (const c of w.word ?? '') assert.ok(LETTERS.includes(c), `${who}: ${c} is not in the atlas`);
    }
  }
});
test('the letters match the atlas row', () => assert.ok(readFileSync(new URL('../src/glyph.js', import.meta.url), 'utf8').includes(`type:  '${LETTERS}'`)));
test('no two friends share a shape or a colour, and everyone has words in a colour', () => {
  const list = Object.entries(FRIENDS); for (const [a, p] of list) for (const [b, q] of list) if (a < b) { assert.notEqual(p.kind, q.kind); assert.ok(Math.hypot(...hex(p.color).map((v, i) => v - hex(q.color)[i])) > 40, `${a} and ${b}`); }
  assert.equal(new Set(Object.values(CAST).map(o => o.kind)).size, 5); for (const who of ['Pip', 'Mara', 'Gauge', ...Object.keys(FRIENDS)]) assert.ok(TINT[who], who);
});
