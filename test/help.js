// Shared by the chapter tests.
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { ROOMS } from '../src/level.js';
import { MAX } from '../src/matter.js';
import { fits } from '../src/walls.js';
import { play } from './bot.js';
export const idle = { x: 0, z: 0 }, roomOf = id => ROOMS.findIndex(r => r.id === id);
/** Run s seconds. input can be a function of the game. */
export const run = (g, s, input = idle) => { for (let i = 0; i < Math.round(s * 60); i++) g.step(1 / 60, typeof input === 'function' ? input(g) : input); };
/** Walk into one scene by its id, with the story so far. */
export const at = (id, body = 5) => { const g = new Game(); g.startAt(roomOf(id), body); g.events = []; return g; };
export const put = (g, x, z) => Object.assign(g.p, { x, z, vx: 0, vz: 0 });
export const inBox = (p, b) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1;
export const ground = (g, q = g.p) => !!g.layout.deckAt(q.x, q.z) || Object.values(g.spans).some(b => b.open && inBox(q, b));
export const balanced = g => assert.equal(g.ledger.total, g.ledger.minted, 'matter appeared or vanished');
/** Let the scripted player finish the chapter. */
export function finish(chapter, o = {}) {
  const g = new Game(o.seed ? o.seed * 131 : 7); g.startAt((chapter - 1) * 3, o.body ?? 5, o.all ?? true); const s = play(g, { limit: 700, ...o, each: q => { assert.ok(ground(q) || q.ride, `off the deck at ${q.p.x}, ${q.p.z}`); o.each?.(q); } });
  assert.ok(g.done, `stuck in ${g.scene.id}, goal "${g.goal}", at ${g.p.x.toFixed(1)}, ${g.p.z.toFixed(1)}, body ${g.mass}, retries ${g.stats.retries}, after ${s.toFixed(0)} s, foes ${g.alive.map(e => `${e.kind} ${e.state} ${e.pos.x.toFixed(1)},${e.pos.z.toFixed(1)}`)}`); balanced(g); return { g, s };
}
/** Press random keys in each scene. Nothing may break: no lost matter, nobody off the decks or in a wall. */
export function fuzz(ids, seeds = 6, seconds = 60) {
  for (const id of ids) for (let seed = 1; seed <= seeds; seed++) {
    let r = seed * 7919, input = { ...idle }; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = at(id, 2 + seed * 3 % 9), where = () => `${id} seed ${seed} at ${g.p.x.toFixed(2)}, ${g.p.z.toFixed(2)}`;
    for (let i = 0; i < 60 * seconds && !g.done; i++) {
      if (i % 20 === 0) input = { x: Math.round(rnd() * 2 - 1), z: Math.round(rnd() * 2 - 1.3), attack: rnd() < .4, dash: rnd() < .3, call: rnd() < .3, shed: rnd() < .3, act: rnd() < .5 };
      if (g.dead) g.retry(); g.step(1 / 60, input); g.events.length = 0; void g.goal;
      balanced(g); assert.ok(g.mass >= 1 && g.mass <= MAX); assert.ok(Number.isFinite(g.p.x + g.p.z + g.vitals.hp), where()); assert.ok(fits(g.p, g.form.radius - .03, g.boxes), `in a wall: ${where()}`); assert.ok(ground(g) || g.ride, `off the deck: ${where()}`);
    }
  }
}
