import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/game.js';
import { valid } from '../../src/saves.js';
import { REJECTS } from '../../src/story.js';
import { fits } from '../../src/walls.js';
import { BAYS, BEATS, CLAMP, FLOOR, HATCH, LATCH, PORCH, SLOT, STATION, T, lasts, rectOf } from '../../src/chapters/ch8.js';
import { at, balanced, finish, fuzz, idle, inBox, put, roomOf, run } from '../help.js';

const until = (g, ok, input = idle, limit = 60) => { let n = 0; while (!ok(g)) { assert.ok(n++ < limit * 60, `waited too long in ${g.scene.id}, phase ${g.boss.phase}`); g.vitals.hp = 1e4; g.step(1 / 60, typeof input === 'function' ? input(g) : input); } };
const said = g => g.events.filter(e => e.type === 'line').map(e => e.text), title = g => g.C.end.title(g), after = g => g.C.end.text(g);
const again = g => { g.done = false; g.restore(g.saved); };
/** Walk into the last scene with a given story. */
const choice = ({ body = 5, all = true, rescued = REJECTS } = {}) => { const g = new Game(); g.startAt(23, body, all); g.story.rescued = [...rescued]; g.saved = g.snapshot(); return g; };
/** Stand at a station and hold E until the choice is made. */
const pick = (g, id) => { put(g, 0, 2); g.start = { x: 0, z: 9 }; run(g, .2); put(g, STATION[id].x, STATION[id].z + 1.4); run(g, .2); const text = g.near?.text; run(g, 1.3, { ...idle, act: true }); return text; };
const press = body => { const g = at('S23', body); g.boss.n = 2; return g; };
const lastStage = body => { const g = at('S23', body); for (const q of g.targets) q.broken = true; until(g, () => g.boss.phase === 'reclaim'); return g; };

for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 5, greedy: false }])
  test(`Chapter 8 can be finished: ${JSON.stringify(o)}`, t => { const { g, s } = finish(8, o); assert.equal(g.story.ending, 'A'); t.diagnostic(`${s.toFixed(0)} s, ${g.stats.retries} retries, ${g.stats.hits} hits, body ${g.mass}`); });
for (const plan of ['B', 'C']) test(`the scripted player can reach ending ${plan}`, () => { assert.equal(finish(8, { body: 5, plan }).g.story.ending, plan); });
test('Chapter 8 can be finished with nothing set aside', () => { const { g } = finish(8, { body: 5, all: false }); assert.equal(g.story.ending, 'A'); });
test('Chapter 8 survives random keys', () => fuzz(['S22', 'S23', 'S24']));

test('S22: a sweep is announced, hurts only its lane, and leaves its latch open', () => {
  const g = at('S22'); until(g, () => g.boss.act); const a = g.boss.act; assert.equal(a.kind, 'sweep'); assert.ok(a.warn >= .65 && a.warn <= 1); assert.equal(g.targets.some(q => q.open), false);
  put(g, -Math.sign(a.at) * 6, 0); const hp = g.vitals.hp; run(g, a.warn + 3 / 60); assert.equal(a.step, 'run'); while (a.step === 'run') run(g, 1 / 60); assert.equal(g.vitals.hp, hp, 'safe outside the lane');
  while (a.step !== 'open') run(g, 1 / 60); assert.equal(a.opens.open, true); let s = 0; while (a.opens.open) { run(g, 1 / 60); s += 1 / 60; } assert.ok(s >= 2.5 && s <= 3.1, `open for ${s}`);
  const h = at('S22'); until(h, () => h.boss.act); const b = h.boss.act, full = h.vitals.hp = h.vitals.max ?? 100; put(h, b.at, 0); while (b.step === 'warn' || (b.step === 'run' && h.vitals.hp === full)) { put(h, b.at, 0); run(h, 1 / 60); } assert.ok(h.vitals.hp < full, 'the arm hurts inside the lane');
});
test('S22: never more than one Sweeper, and S23 never more than one robot', () => {
  for (const seed of [1, 2]) finish(8, { body: 5, seed, each: g => { if (g.room < 23) assert.ok(g.alive.length <= 1, `${g.alive.length} robots in ${g.scene.id}`); if (g.room === 21) assert.ok(g.alive.every(e => e.kind === 'sweeper')); } });
});
test('S23: the slam warns, then jams with a node open on your side', () => {
  const g = press(5); until(g, () => g.boss.act); const a = g.boss.act; assert.equal(a.kind, 'slam'); assert.ok(a.warn >= .65); put(g, a.x > 0 ? a.x - 6 : a.x + 6, a.z); until(g, () => a.step === 'down'); const node = g.targets.find(q => q.open);
  assert.ok(node); assert.equal(Math.sign(node.x - a.x), Math.sign(g.p.x - a.x)); assert.ok(!inBox(node, rectOf(a)));
});
test('S23: the full press spares both bays and the step, and only a light body fits the left gap', () => {
  const places = [{ x: (BAYS[1].x0 + BAYS[1].x1) / 2, z: 0 }, { x: 0, z: (PORCH.z0 + PORCH.z1) / 2 + .4 }, { x: -15, z: 0 }, { x: 0, z: 3 }];
  places.forEach((q, i) => {
    const g = at('S23', i === 2 ? 2 : 5); g.targets[0].broken = true; until(g, () => g.boss.act?.kind === 'full'); const a = g.boss.act; assert.ok(a.warn >= 6); put(g, q.x, q.z); run(g, 1); assert.equal(fits({ x: SLOT.x, z: 0 }, .3, g.boxes), true);
    const wide = new Game(); wide.startAt(22, 5); assert.equal(fits({ x: SLOT.x, z: 0 }, wide.form.radius, g.boxes), false, 'a balanced body is too wide for the gap'); const thin = new Game(); thin.startAt(22, 2); assert.equal(fits({ x: SLOT.x, z: 0 }, thin.form.radius, g.boxes), true);
    g.vitals.hp = 100; const n = g.stats.hits; while (a.step === 'warn') { put(g, q.x, q.z); run(g, 1 / 60); } run(g, .5); assert.equal(g.stats.hits > n, i === 3, `place ${i}`);
  });
});
test('S23: two lent pieces close the reclaimer, come back, and leave a clamp and a console', () => {
  const g = lastStage(5), body = g.mass; assert.equal(g.targets[0].open, false); until(g, () => g.boss.force > .9, () => { put(g, 0, 9); return idle; }); const before = g.boss.force;
  for (const s of ['left', 'right']) { const id = `S23_${s}`; g.ledger.deposit(id); until(g, () => g.closed[id], () => { put(g, 0, 11.5); return idle; }); }
  assert.ok(g.boss.sealed && before > .9); assert.ok(said(g).includes('INTAKE LOST. CLAMP ENGAGED.')); assert.equal(g.targets[0].open, true); run(g, 1.5); assert.equal(g.boss.force, 0);
  until(g, () => g.mass + g.ledger.pieces.filter(q => q.mine).length >= body, () => { put(g, 0, 11.5); return idle; }); balanced(g);
  g.targets[0].broken = true; until(g, () => g.boss.phase === 'console'); assert.equal(g.alive.length, 0); put(g, CLAMP.x, CLAMP.z + 1.6); run(g, .2); assert.equal(g.near.id, 'stop'); run(g, 1.4, { ...idle, act: true }); assert.equal(g.boss.phase, 'still'); assert.equal(g.cue, '');
  g.events = []; run(g, .9); assert.deepEqual(said(g), [], 'a held silence first'); run(g, 1.4); assert.equal(g.cue, 'M15'); assert.ok(said(g).includes('RECLAMATION HALTED. MANUAL ROUTING REQUIRED.')); until(g, () => g.room === 23);
});
test('S23: the pull drags a heavy body harder and a shield stops it', () => {
  const speed = body => { const g = lastStage(body); g.boss.force = 1; const v = g.C.drift(g, { x: 3, z: 3 }); return Math.hypot(v.x, v.z); }; assert.ok(speed(9) > speed(2)); const g = lastStage(5); run(g, .5, { ...idle }); g.boss.force = 1; assert.ok(g.boxes.some(b => b.kind === 'shield' && !b.open)); assert.equal(g.C.drift(g, { x: 6.4, z: 4.8 }), null); assert.ok(Math.hypot(HATCH.x, HATCH.z) < FLOOR.x1);
});
test('S23: a retry goes back to the last stage reached, exactly, and makes no matter', () => {
  const g = lastStage(5); assert.equal(g.saved.story.pressed, true); const minted = g.ledger.minted, body = g.mass, pieces = g.ledger.pieces.length;
  for (let i = 0; i < 3; i++) { g.ledger.deposit('S23_left'); run(g, 2); g.boss.charge[0] = .7; g.retry(); assert.equal(g.boss.phase, 'reclaim'); assert.deepEqual(g.boss.charge, [0, 0]); assert.equal(g.mass, body); assert.equal(g.ledger.minted, minted); assert.equal(g.ledger.pieces.length, pieces); balanced(g); }
  const h = at('S23'), was = structuredClone(h.story); Object.assign(h.story, { kit: 'changed', pressed: true, rescued: [] }); h.retry(); assert.deepEqual(h.story, was); assert.equal(h.boss.phase, 'press');
});
test('every checkpoint can be saved and loaded', () => {
  const rooms = []; finish(8, { body: 5, each: g => { if (rooms.at(-1) !== g.saved) { rooms.push(g.saved); assert.ok(valid({ ...g.saved, version: 1 }), `bad save in room ${g.saved.room}`); const h = new Game(); h.resume(structuredClone(g.saved)); assert.equal(h.room, g.saved.room); balanced(h); } } });
  assert.deepEqual(rooms.map(s => s.room), [21, 22, 22, 23]);
});

test('S24: all three endings work one after another from one choice', () => {
  const g = choice(), titles = { A: 'THE DOOR IS OPEN.', B: 'THE MACHINES ARE QUIET.', C: 'NOTHING HERE IS WASTE.' }, reserve = g.ledger.reserve;
  for (const id of ['A', 'C', 'B', 'C', 'A']) {
    g.events = []; pick(g, id); assert.equal(g.story.ending, id); assert.equal(g.cue, `M16${id}`); assert.equal(g.mass, id === 'C' ? 3 : 5); assert.equal(g.ledger.reserve, reserve + (id === 'C' ? 2 : 0));
    const started = g.stats.time; while (!g.done && g.epi.t < 70) run(g, 1 / 60); assert.ok(g.done && g.epi.t >= 30 && g.epi.t <= 60, `${id} lasts ${g.epi.t}`); assert.ok(started >= 0); assert.equal(title(g), titles[id]); assert.ok(g.events.some(e => e.type === 'won' && e.quiet)); balanced(g);
    assert.equal(g.saved.story.ending, null); again(g); assert.equal(g.story.ending, null); assert.equal(g.epi, null); assert.equal(g.mass, 5); assert.equal(g.ledger.reserve, reserve);
  }
  for (const id of 'ABC') { assert.ok(lasts(id) >= 30 && lasts(id) <= 60); assert.ok(BEATS[id].length >= 3 && BEATS[id].length <= 5); }
});
test('S24: C is refused while something is missing, and A and B still work', () => {
  const g = new Game(); g.startAt(21, 5, false); g.enter(23); const text = pick(g, 'C'); for (const s of ['closed', '6 more spare matter', 'the repair kit', 'the workers’ line']) assert.ok(text.includes(s), text);
  run(g, 3, { ...idle, act: true }); assert.equal(g.story.ending, null); assert.equal(g.epi, null); g.C.use(g, 'C'); assert.equal(g.story.ending, null, 'the rule holds even if the button is forced');
  for (const id of ['A', 'B']) { pick(g, id); assert.equal(g.story.ending, id); until(g, () => g.done); assert.match(after(g), /third way/); again(g); }
  for (const [key, words] of [['kit', 'the repair kit'], ['line', 'the workers’ line']]) { const h = choice(); h.story[key] = false; h.saved = h.snapshot(); const only = pick(h, 'C'); assert.ok(only.endsWith(`missing: ${words}`), only); assert.equal(h.story.ending, null); }
});
test('S24: C takes two from the body, or from the spare metal when you are small', () => {
  for (const body of [1, 2, 3, 9]) { const g = choice({ body }), { reserve, given, minted } = g.ledger, text = pick(g, 'C'), small = body < 3; assert.equal(g.story.ending, 'C'); assert.match(text, small ? /spare metal/ : /2 pieces of your body/); assert.equal(g.mass, small ? body : body - 2); assert.equal(g.ledger.reserve, small ? reserve - 2 : reserve + 2); assert.equal(g.ledger.given, small ? given + 2 : given); assert.equal(g.ledger.minted, minted); balanced(g); until(g, () => g.done); assert.match(after(g), small ? /spare metal paid/ : /two pieces smaller/); }
});
test('S24: every ending shows and names only the rejects you freed', () => {
  for (const rescued of [['Pip'], ['Pip', 'Dot'], ['Pip', 'Tick', 'Nim', 'Loop']]) { const g = choice({ rescued }); for (const id of 'ABC') { pick(g, id); const seen = new Set(); while (!g.done) { run(g, 1 / 60); Object.keys(g.friends).forEach(f => seen.add(f)); } assert.deepEqual([...seen].sort(), rescued.slice(1).sort(), id); const [out, left = ''] = after(g).split('You never found'); for (const w of REJECTS) assert.equal((rescued.includes(w) ? out : left.split('.')[0]).includes(w), true, `${w}: ${after(g)}`); again(g); } }
});
test('S24: an ending can be skipped after two seconds, but not by the key that chose it', () => {
  const g = choice(); pick(g, 'B'); run(g, 6, { ...idle, act: true }); assert.equal(g.done, false); run(g, .3); run(g, .3, { ...idle, act: true }); assert.equal(g.done, true); assert.equal(g.story.ending, 'B');
  again(g); pick(g, 'A'); run(g, .4, { ...idle, attack: true }); assert.equal(g.done, false, 'not in the first two seconds'); run(g, 2); run(g, .3, { ...idle, attack: true }); assert.equal(g.done, true); balanced(g); assert.ok(T.still >= 1 && T.still <= 2 && LATCH.length === 2);
});
test('S23: the Blocker comes after a tray is part full, and its charge crosses the floor', () => {
  let far = 0, from = null, met = false;
  for (const seed of [1, 2, 3]) finish(8, { body: 5, seed, miss: .35, react: .35, each: g => { const e = g.alive.find(q => q.kind === 'blocker'); if (!e) { from = null; return; } if (!met) assert.ok(g.boss.charge[0] + g.boss.charge[1] > .25); met = true; if (e.state !== 'charge') { from = null; return; } from ??= { ...e.pos }; far = Math.max(far, Math.hypot(e.pos.x - from.x, e.pos.z - from.z)); } });
  assert.ok(met && far > 1, `it went ${far.toFixed(2)}`);
});
