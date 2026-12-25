import test from 'node:test';
import assert from 'node:assert/strict';
import { at, balanced, finish, fuzz, idle, put, run } from '../help.js';
import { BANDS, BOXES, CATCH, COIL, COILS, GANTRY, GAP, coilAt, held } from '../../src/chapters/ch3.js';
import { check } from '../../src/campaign.js';

const until = (g, f, s = 20, input = idle) => { for (let i = 0; i < s * 60; i++) { if (f(g)) return true; g.step(1 / 60, typeof input === 'function' ? input(g) : input); } return f(g); };
const tough = g => { g.vitals.max = g.vitals.hp = 1e6; return g; };
/** The gantry, awake and about to begin one pattern, with nothing else in the room. */
const crane = (body, phase = 'A', round = 0) => { const g = tough(at('S08', body)); run(g, 2.7); g.enemies = []; g.told.sweeper = 1; Object.assign(g.gantry, { phase, round, i: 0, step: null, rest: 0 }); if (phase === 'B') g.told.turned = g.told.stand = g.t; return g; };

test('the campaign still holds together with this chapter’s own numbers', () => assert.deepEqual(check(), []));
test('a coil warns for long enough, then drags a heavy body furthest', () => {
  assert.ok(COIL.warn >= .65); const gone = [2, 5, 9].map(body => { const g = tough(at('S07', body)); until(g, q => coilAt(q, COILS[0])[0] === 'pull'); put(g, 5.8, 5.2); run(g, .8); return 5.8 - g.p.x; }); assert.ok(gone[0] < gone[1] && gone[1] < gone[2], `${gone}`); assert.ok(gone[0] > .5);
});
test('a metal wall breaks the coil’s pull, and the right-hand side is out of reach', () => { for (const x of [2, 9]) { const g = tough(at('S07', 5)); until(g, q => coilAt(q, COILS[0])[0] === 'pull'); put(g, x, 2.6); g.ledger.pieces = g.ledger.pieces.filter(() => false); g.ledger.minted -= 2; run(g, 1.4); assert.ok(Math.abs(g.p.x - x) < .1, `moved to ${g.p.x}`); } });
test('a coil takes one piece at most, never the core, and R brings it home', () => {
  for (const [body, left] of [[1, 1], [2, 1], [5, 4], [9, 8]]) { const g = tough(at('S07', body)); until(g, q => coilAt(q, COILS[0])[0] === 'pull'); put(g, -9.8, 2.2); run(g, 1.4); assert.equal(g.stats.hits, 1); assert.equal(g.mass, left); balanced(g); g.step(1 / 60, { ...idle, call: true }); run(g, 1.6); assert.equal(g.mass, body); }
});
test('the coils drag robots off as well', () => { const g = tough(at('S07', 5)); until(g, q => coilAt(q, COILS[1])[0] === 'warn'); put(g, 0, 11); const e = g.spawn('crusher', { x: 7.5, z: -9 }, 'c'); e.go('chase'); const hp = e.hp; run(g, 2.6); assert.ok(e.hp < hp); });
test('the Crusher comes only after the Magnet, and the lock boxes only after both', () => {
  const g = tough(at('S07', 5)); put(g, 0, .4); run(g, .2); assert.deepEqual(g.alive.map(e => e.kind), ['magnet']); assert.ok(!g.locks.A.open); g.enemies = []; run(g, .1); assert.deepEqual(g.alive.map(e => e.kind), ['crusher']); assert.ok(!g.locks.A.open); g.enemies = []; run(g, .1); assert.ok(g.locks.A.open && g.locks.B.open);
  g.hitTarget(g.locks.A, 9, 1, 'hit'); run(g, .1); assert.equal(coilAt(g, COILS[0])[0], 'off'); assert.notEqual(coilAt(g, COILS[1])[0], 'off'); assert.ok(!g.doors[0].open); g.hitTarget(g.locks.B, 9, 1, 'hit'); run(g, .1); assert.ok(g.doors[0].open);
});
test('there is time to break a lock box between two pulls, at every weight', () => {
  for (const body of [2, 5, 9]) { const g = at('S07', body); g.told = { see: 1, scrap: 1, magnet: 1, crusher: 1, fuse: 1, one: 1 }; g.locks.A.open = true; put(g, BOXES[0].x + 1, 7); until(g, q => coilAt(q, COILS[0])[0] === 'rest'); run(g, 3.7, q => Math.hypot(q.p.x - BOXES[0].x, q.p.z - BOXES[0].z) > 1.7 ? { x: 0, z: -1 } : { ...idle, attack: true }); assert.ok(g.locks.A.broken, `body ${body}`); assert.equal(g.stats.hits, 0); }
});
test('the gantry warns for 0.7 seconds or more before anything can hurt', () => {
  for (const [phase, round, z] of [['A', 0, BANDS[1]], ['A', 1, -26], ['B', 0, CATCH.z]]) { const g = crane(5, phase, round); put(g, 3, z); const t0 = g.t; until(g, q => q.stats.hits > 0 || q.gantry.pull); assert.ok(g.stats.hits || g.gantry.pull); assert.ok(g.t - t0 >= .7, `${phase}${round}: ${g.t - t0}`); }
});
test('standing off the lane is safe, standing on it is not, and a dash goes through', () => {
  const hits = (z, dash) => { const g = crane(5); put(g, 3, z); until(g, q => q.gantry.i > 0, 6, q => ({ ...idle, dash: dash && Math.abs(q.p.x - q.gantry.x) < 1.9 && q.gantry.t > 1.3, x: dash ? -.01 : 0 })); return g.stats.hits; }; assert.equal(hits(-29.2 + 1.5), 0); assert.equal(hits(BANDS[1]), 1); assert.equal(hits(BANDS[1], true), 0);
});
test('every body can walk out of a press square in time', () => { for (const body of [2, 5, 9]) { const g = crane(body, 'A', 1); put(g, 3, -33); until(g, q => q.gantry.i > 0, 6, q => q.gantry.t > .3 ? { x: 1, z: 0 } : idle); assert.equal(g.stats.hits, 0, `body ${body}`); } });
test('a pillar breaks the magnet’s pull', () => { const g = crane(9, 'B'); put(g, 0, -39); until(g, q => q.gantry.pull); assert.ok(!held(g, g.p)); run(g, 1.5); assert.equal(g.stats.hits, 0); put(g, 6, -34); g.gantry.pull = true; assert.ok(held(g, g.p)); });
test('what the magnet pulls off you waits on the catch ring', () => { const g = crane(5, 'B'); g.ledger.pieces = []; g.ledger.minted -= 2; put(g, 2, -33); until(g, q => q.stats.hits > 0, 6); assert.equal(g.mass, 4); balanced(g); put(g, 9, -24); run(g, 2); assert.ok(Math.hypot(g.ledger.pieces[0].x - CATCH.x, g.ledger.pieces[0].z - CATCH.z) < 1.6); });
test('hits for one bolt: heavy needs fewest, and light gets a longer and an extra opening', () => {
  const blows = body => { const g = crane(body, 'A', 1); g.vitals.safe = 99; until(g, q => q.gantry.open); const n = g.gantry.left; let k = 0; while (g.gantry.left === n && k < 20) { g.hitTarget(g.gantry.latch, g.form.damage, g.form.power, 'hit'); k++; } return k; }; assert.deepEqual([9, 5, 2].map(blows), [3, 4, 7]);
  const openings = body => { const g = crane(body); g.vitals.safe = 99; let n = 0, was = false, time = 0; for (let i = 0; i < 60 * 14 && g.gantry.round === 0; i++) { put(g, 11, -29.4); g.step(1 / 60, idle); if (g.gantry.open && !was) n++; was = g.gantry.open; time += was / 60; } return [n, time]; }, [a, s] = openings(2), [b, u] = openings(5); assert.equal(a, 2); assert.equal(b, 1); assert.ok(s > u + 2);
});
test('three bolts turn it, one Sweeper comes, and the last bolt opens the gate', () => {
  const g = tough(at('S08', 5)); put(g, 11, -29.4); let most = 0; for (let n = GANTRY.bolts; n > 0; n--) { assert.ok(until(g, q => { most = Math.max(most, q.alive.length); return q.gantry.open; }, 40)); assert.equal(g.gantry.left, n); assert.equal(g.gantry.phase, n > GANTRY.turn ? 'A' : 'B'); g.hitTarget(g.gantry.latch, 99, 1, 'hit'); } assert.equal(most, 1);
  assert.equal(g.alive.length, 0); run(g, 2.5); assert.ok(g.doors[1].open); assert.equal(g.C.task(g), null);
});
test('a retry puts the gantry back to its first pattern', () => { const g = tough(at('S08', 6)), before = JSON.stringify(g.ledger.save()); until(g, q => q.gantry.open); g.hitTarget(g.gantry.latch, 99, 1, 'hit'); run(g, 4); const story = JSON.stringify(g.story); g.retry(); assert.equal(g.gantry.left, 6); assert.equal(g.gantry.on, false); assert.equal(g.targets.length, 1); assert.equal(JSON.stringify(g.ledger.save()), before); assert.equal(JSON.stringify(g.story), story); assert.deepEqual([...g.story.rescued].sort(), ['Dot', 'Nim', 'Pip', 'Tick']); });
test('the same fight at half the frame rate goes the same way', () => { const go = n => { const g = tough(at('S08', 5)); put(g, 11, -29.4); for (let i = 0; i < 20 * n; i++) g.step(1 / n, idle); return [g.gantry.left, g.gantry.round, g.stats.hits]; }; assert.deepEqual(go(60), go(30)); });
test('walking stops at the conveyor; a dash clears it at every weight, both ways', () => {
  for (const body of [2, 5, 10]) { const g = at('S09', body); put(g, 0, GAP.z1 + 1); run(g, 1.5, { x: 0, z: -1 }); assert.ok(g.p.z > GAP.z1, `walked on: ${g.p.z}`); g.step(1 / 60, { x: 0, z: -1, dash: true }); run(g, 1.2); assert.ok(g.p.z < GAP.z0, `body ${body} at ${g.p.z}`); assert.equal(g.ride, 0); run(g, .8); put(g, 0, GAP.z0 - .8); g.step(1 / 60, { x: 0, z: 1, dash: true }); run(g, 1.2); assert.ok(g.p.z > GAP.z1); }
});
test('the hatch wants one piece, gives it back, and shuts behind everyone', () => {
  const g = at('S09', 2); g.ledger.pieces = []; g.ledger.minted -= 2; put(g, 0, -67); g.party.forEach(f => { f.z = -66; }); run(g, 1); assert.equal(g.trays.length, 0); run(g, 11); assert.equal(g.trays.length, 1); put(g, 3.6, -70.6); run(g, .6, { ...idle, act: true }); assert.equal(g.mass, 1); assert.ok(g.doors[2].open);
  g.step(1 / 60, { ...idle, call: true }); run(g, 1); assert.equal(g.mass, 2); assert.ok(!g.doors[2].open, 'taking it back shuts the hatch'); run(g, .6, { ...idle, act: true }); put(g, 0, -73.4); until(g, q => q.p.z < -80, 5, { x: 0, z: -1 }); run(g, 12); assert.equal(g.mass, 2); balanced(g); assert.ok(g.inside); assert.ok(!g.doors[2].open); for (const f of [...g.party, g.cast.Mara]) assert.ok(f.z < -78, `left outside at ${f.z}`);
});
test('the hatch never shuts on you while you are outside', () => { const g = at('S09', 5); put(g, 0, -67); run(g, 13); g.ledger.deposit('S09_hatch'); run(g, .1); put(g, 0, -79); run(g, .1); put(g, 0, -70); run(g, 12); assert.ok(g.doors[2].open); assert.ok(!g.inside); put(g, 0, -73.4); run(g, 3, { x: 0, z: -1 }); run(g, 1); assert.ok(g.inside); });
for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 2, greedy: false }, { body: 5, greedy: false }, { body: 9, greedy: false }, { body: 5, throws: true }]) test(`Chapter 3 can be finished: ${JSON.stringify(o)}`, t => { const { g, s } = finish(3, o); assert.equal(g.party.length, 4); assert.deepEqual([...g.story.rescued].sort(), ['Dot', 'Nim', 'Pip', 'Tick']); t.diagnostic(`${s.toFixed(0)} s, ${g.stats.retries} retries, ${g.stats.hits} hits, body ${g.mass}`); });
test('random keys break nothing', () => fuzz(['S07', 'S08', 'S09']));
