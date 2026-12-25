import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/game.js';
import { check } from '../../src/campaign.js';
import { endings } from '../../src/story.js';
import { FORMS } from '../../src/forms.js';
import { BINS, COIL, HANDLE, LANES, LATCH, LOCKER, MOULDS, RAISE, SKIP, SLUG, STAMP, STAMPS, needs } from '../../src/chapters/ch7.js';
import { play } from '../bot.js';
import { at, balanced, finish, fuzz, idle, put, roomOf, run } from '../help.js';

const act = { ...idle, act: true }, bare = (id, body = 5) => { const g = new Game(); g.startAt(roomOf(id), body, false); g.events = []; return g; }, clear = g => { g.enemies = []; };
const said = (g, who) => g.events.filter(e => e.type === 'line' && (!who || e.who === who)).map(e => e.text), exam = { magnet: 1, crusher: 1, keen: 1, late: 1, blocker: 1, again: 1, last: 1 };

test('the plan still holds together with this chapter in it', () => assert.deepEqual(check(), []));
for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 5, greedy: false }, { body: 2, greedy: false }, { body: 5, throws: true }]) for (const all of [true, false])
  test(`Chapter 7 can be finished: ${JSON.stringify({ ...o, all })}`, t => { const { g, s } = finish(7, { ...o, all }); assert.ok(g.story.gauge); assert.equal(g.ledger.reserve, 6); assert.ok(g.story.kit && g.story.line); assert.ok(endings(g.story, g.ledger.reserve).C); t.diagnostic(`${s.toFixed(0)} s, ${g.stats.hits} hits, ${g.stats.retries} retries, body ${g.mass}`); });
test('you can go on without anything that is missing', () => { const g = bare('S19'); g.opt7 = 'skip'; play(g, { limit: 500 }); assert.ok(g.done); assert.equal(g.ledger.reserve, 0); assert.ok(!g.story.kit && !g.story.line && g.story.gauge); const e = endings(g.story, 0); assert.ok(e.A && e.B && !e.C); assert.match(g.C.end.text(g), /6 more spare matter/); });
test('random keys break nothing', () => fuzz(['S19', 'S20', 'S21']));
test('random keys break nothing in S19 with everything missing', () => {
  for (let seed = 1; seed <= 6; seed++) { let r = seed * 7919, input = idle; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, g = bare('S19', 1 + seed * 2 % 10); run(g, .2); put(g, [-20, 20, 0][seed % 3], 1);
    for (let i = 0; i < 3600; i++) { if (i % 20 === 0) input = { x: Math.round(rnd() * 2 - 1), z: Math.round(rnd() * 2 - 1.2), attack: rnd() < .4, dash: rnd() < .3, call: rnd() < .3, shed: rnd() < .3, act: rnd() < .5 }; if (g.dead) g.retry(); g.step(1 / 60, input); balanced(g); assert.ok(g.ledger.reserve <= 6 && g.mass >= 1); assert.equal(g.C.goal(g).length > 0, true); } }
});
// ───────── S19 ─────────
test('with everything ready the door opens by itself, both side decks stay shut, and practice pays nothing', () => {
  const g = at('S19'); run(g, 2); assert.ok(needs(g).all && g.doors[0].open); assert.ok(!g.spans.bay.open && !g.spans.branch.open); assert.equal(g.trays.length, 0); const total = g.ledger.minted;
  put(g, 9.6, 4.6); run(g, .7, act); assert.equal(g.alive.length, 2); for (const e of [...g.alive]) { e.state = 'chase'; g.strike(e, 99, g.p, 1, 'hit'); } run(g, 1.5); assert.equal(g.ledger.minted, total); assert.equal(g.ledger.reserve, 6); assert.ok(g.doors[0].open);
});
test('only the missing metal is offered, once, and only after the Collector is broken', () => {
  const g = bare('S19'); g.ledger.bank('RC02', 2); g.ledger.bank('RC01', 2); g.story.kit = g.story.line = true; g.saved = g.snapshot(); g.setup(); assert.deepEqual(g.lack.bins, ['RC03']); run(g, 1.5); assert.ok(g.spans.bay.open && !g.spans.branch.open && !g.doors[0].open);
  put(g, BINS.RC03.x, -5.6); run(g, .1); assert.equal(g.near, null); assert.equal(g.alive.length, 1); clear(g); run(g, .9, act); assert.equal(g.ledger.reserve, 6); assert.equal(g.mass, 5); run(g, 2, act); assert.equal(g.ledger.reserve, 6); assert.ok(g.doors[0].open); balanced(g);
  put(g, BINS.RC01.x, -5.6); run(g, 1.5, act); assert.equal(g.ledger.reserve, 6); assert.equal(g.alive.length, 0, 'the Collector does not come back'); g.retry(); assert.equal(g.ledger.reserve, 4);
});
test('the kit and the line can both be put right here', () => {
  const g = bare('S19', 1); run(g, 1.2); assert.ok(g.spans.branch.open); put(g, LOCKER.x, -5.2); run(g, 1.1, act); assert.ok(g.story.kit && !g.story.line); put(g, LATCH.x - 1, LATCH.z); run(g, 2, act); assert.ok(!g.story.line, 'the gap must be held first');
  put(g, 18.4, 1.2); run(g, 1); assert.equal(g.mass, 2, 'there is always a piece here to lend'); put(g, 20, -1.4); run(g, .5, act); assert.ok(g.full('S19_line')); put(g, LATCH.x - 1, LATCH.z); run(g, 1.4, act); assert.ok(g.story.line && g.story.kit); run(g, 1.5); assert.equal(g.mass, 2); balanced(g); g.retry(); assert.ok(!g.story.line && !g.story.kit);
});
test('nobody is locked in: the skip lever works from the first second', () => { const g = bare('S19'); put(g, SKIP.x, -8.9); run(g, 1, act); assert.ok(g.doors[0].open); });
test('the coil warns for a second, then hurts, and is safe the rest of the time', () => {
  const g = bare('S19'); put(g, -22, -3.3); let struck = null, warned = null; for (let i = 0; i < 400 && struck === null; i++) { const hp = g.vitals.hp; g.step(1 / 60, idle); clear(g); put(g, -22, -3.3); if (warned === null && g.zones[0]?.k > 0) warned = g.t; if (g.vitals.hp < hp) struck = g.t; }
  assert.ok(struck - warned > .9, `${struck - warned}`); assert.ok((COIL.every - COIL.warn - COIL.on) * FORMS.heavy.speed * 4.2 > COIL.z1 - COIL.z0 + FORMS.heavy.radius * 2, 'a heavy body can walk across');
});
// ───────── S20 ─────────
test('the exam: Magnet, Crusher and Blocker come one after another, never more than three', () => {
  let most = 0; const seen = [], { g } = finish(7, { body: 5, each: q => { most = Math.max(most, q.alive.length); for (const e of q.alive) if (!seen.includes(e.kind)) seen.push(e.kind); } }); assert.ok(most <= 3); assert.deepEqual(seen.filter(k => k !== 'sweeper'), ['magnet', 'crusher', 'blocker']); assert.equal(g.stats.retries, 0);
});
test('two pieces raise the passage in time, and they come back when you are over', () => {
  const g = at('S20', 5); Object.assign(g.told, { magnet: 1, crusher: 1, keen: 1, late: 1 }); g.ledger.deposit('S20_passage'); run(g, 1); assert.equal(g.raised, 0); g.ledger.deposit('S20_passage'); run(g, RAISE / 2); assert.ok(g.raised > .4 && !g.doors[1].open); run(g, RAISE / 2 + .2); assert.ok(g.doors[1].open); assert.equal(g.mass, 3);
  Object.assign(g.told, exam); put(g, -8, -50); run(g, 1.5); assert.equal(g.mass, 5); assert.ok(!g.doors[1].open); balanced(g);
});
test('the stamps leave room to stand for every body, and strike with a warning', () => {
  for (let i = 1; i < 3; i++) assert.ok(STAMPS[i - 1].z0 - STAMPS[i].z1 > FORMS.heavy.radius * 2 + .3); assert.ok(STAMP.warn >= .65 && SLUG.warn >= .65);
  for (const [z, hit] of [[-43, true], [(STAMPS[0].z0 + STAMPS[1].z1) / 2, false]]) { const g = at('S20', 9); Object.assign(g.told, exam); let hits = 0; for (let i = 0; i < 400; i++) { put(g, 7, z); g.step(1 / 60, idle); hits = Math.max(hits, g.stats.hits); } assert.equal(hits > 0, hit); }
});
test('a lit row of floor can be left on foot by the slowest body', () => { const half = (LANES[0].x1 - LANES[0].x0) / 2; assert.ok(half + FORMS.heavy.radius < (SLUG.warn - .25) * 4.2 * FORMS.heavy.speed); });
test('a machine left on the wrong side comes round to you', () => { const g = at('S20', 5); run(g, 3); assert.equal(g.alive.length, 1); Object.assign(g.told, exam); put(g, 0, -52); run(g, 4); assert.ok(g.alive[0].pos.z < -48); });
test('Gauge helps once, at the end, and a retry takes it back', () => {
  const g = at('S20', 5); run(g, 1); Object.assign(g.told, exam); put(g, 0, -52); clear(g); run(g, 1); assert.ok(!g.story.gauge && !g.doors[2].open); run(g, 3); assert.ok(g.story.gauge && g.doors[2].open); assert.ok(said(g, 'Gauge').includes('I didn’t know the sorting record was that wrong.')); assert.ok(said(g, 'Compositor').includes('UNAUTHORIZED MATERIAL REDISTRIBUTION.')); g.retry(); assert.ok(!g.story.gauge && !g.doors[2].open);
});
// ───────── S21 ─────────
test('the moulds cast any body into any size from one finite supply', () => {
  for (const body of [1, 5, 10]) { const g = at('S21', body); balanced(g); for (const i of [2, 0, 1, 2]) { put(g, MOULDS[i].x, MOULDS[i].z); run(g, .8, act); assert.equal(g.mass, MOULDS[i].n); balanced(g); } assert.equal(g.mass + g.ledger.sockets.S21_supply.held, body + 8); g.retry(); assert.equal(g.mass, body); balanced(g); }
});
test('the last door opens slowly, in silence, and you leave with the size you chose', () => {
  const g = at('S21', 9); put(g, MOULDS[0].x, MOULDS[0].z); run(g, .8, act); assert.equal(g.mass, 3); put(g, HANDLE.x, HANDLE.z); const gate = g.boxes.find(b => b.kind === 'gate'); run(g, 1.6, act); assert.equal(g.cue, ''); assert.ok(!gate.open); assert.ok(said(g, 'Pip').includes('Come back in whatever shape you like.')); run(g, 5); assert.ok(gate.open); put(g, 0, -94); run(g, .1); assert.ok(g.done); assert.equal(g.mass, 3); balanced(g);
  const h = at('S21'); h.boxes.find(b => b.kind === 'gate').open = true; h.retry(); assert.ok(!h.boxes.find(b => b.kind === 'gate').open);
});
test('saves carry the three needs through a reload', () => { const g = at('S20'), h = new Game(); h.resume(JSON.parse(JSON.stringify(g.saved))); assert.equal(h.scene.id, 'S20'); assert.ok(needs(h).all); play(h); assert.ok(h.done); });
