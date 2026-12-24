import test from 'node:test';
import assert from 'node:assert/strict';
import { Ledger, MAX } from '../src/matter.js';
import { FORMS, formOf } from '../src/forms.js';
import { fits, pushOut, sees } from '../src/walls.js';
import { GAP, ROOMS, SPOTS, makeWalls } from '../src/level.js';
import { Game, R } from '../src/game.js';
import { makeEnemy } from '../src/enemies.js';
import { play } from './bot.js';

const at = { x: 0, z: 0 }, idle = { x: 0, z: 0 }, run = (g, s, input = idle) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60, typeof input === 'function' ? input(g) : input); };
const inRoom = (n, mass) => { const g = new Game(); g.ledger = new Ledger(mass ?? 5); Object.assign(g.p, ROOMS[n].spawn); if (n > 2) g.pip = { state: 'with', free: 1, x: 0, z: g.p.z + 2 }; else if (n) g.pip = { state: 'caged', free: 0 }; g.enter(n); g.shape(); return g; };

test('matter only moves, it never appears or vanishes', () => {
  const L = new Ledger(2), same = () => assert.equal(L.total, L.minted);
  const c = L.mint('a', 3, at); same(); assert.equal(L.mint('a', 3, at), null); same();
  assert.equal(L.absorb(c), 3); assert.equal(L.absorb(c), 0); assert.equal(L.body, 5); same();
  L.detach(at); L.addSocket('s', 2); assert.ok(L.deposit('s') && L.deposit('s')); assert.ok(!L.deposit('s')); same();
  assert.equal(L.eject('s', 5, at).length, 2); assert.equal(L.eject('s', 5, at).length, 0); same(); L.leave(); same(); assert.equal(L.body, 5);
});
test('the core can never leave, and the body never overfills', () => {
  const L = new Ledger(2); assert.ok(L.detach(at)); assert.equal(L.detach(at), null); assert.equal(L.body, 1); L.addSocket('s', 2); assert.ok(!L.deposit('s')); assert.ok(!L.give(1)); assert.ok(!L.give(0));
  const c = L.mint('big', 30, at); assert.equal(L.absorb(c), 9); assert.equal(L.body, MAX); assert.equal(c.units, 21); assert.equal(L.total, L.minted);
});
test('a saved ledger is a separate copy', () => { const L = new Ledger(4), s = L.save(); L.detach(at); L.mint('x', 2, at); const b = Ledger.load(s); assert.equal(b.body, 4); assert.equal(b.pieces.length, 0); assert.ok(b.mint('x', 2, at)); });
test('three forms, split where the document says', () => { assert.deepEqual([1, 3, 4, 7, 8, 10].map(formOf), ['light', 'light', 'balanced', 'balanced', 'heavy', 'heavy']); });
test('only a light body fits the gap', () => {
  const { boxes } = makeWalls(), mid = { x: GAP.x, z: (GAP.z0 + GAP.z1) / 2 };
  assert.ok(fits(mid, FORMS.light.radius, boxes)); assert.ok(!fits(mid, FORMS.balanced.radius, boxes)); assert.ok(!fits(mid, FORMS.heavy.radius, boxes));
});
test('walls push out, and block sight', () => {
  const b = [{ x0: -1, x1: 1, z0: -1, z1: 1, h: 2 }]; for (const q of [{ x: .2, z: .1 }, { x: 1.2, z: 0 }, { x: 1.1, z: 1.1 }]) { pushOut(q, .4, b); assert.ok(fits(q, .4, b)); }
  assert.ok(!sees({ x: -3, z: 0 }, { x: 3, z: 0 }, b)); assert.ok(sees({ x: -3, z: 2 }, { x: 3, z: 2 }, b));
});
test('growing inside the gap waits until there is space', () => {
  const g = inRoom(1, 3); g.enemies = []; Object.assign(g.p, { x: GAP.x, z: -17.8 }); g.ledger.mint('t', 4, g.p); run(g, 1); assert.equal(g.mass, 7); assert.equal(g.p.form, 'light');
  run(g, 1.5, { x: 0, z: -1 }); assert.equal(g.p.form, 'balanced'); assert.ok(fits(g.p, g.form.radius, g.boxes));
});
test('shed, slip through, call your body back through the wall', () => {
  const g = inRoom(1, 6); g.enemies = []; Object.assign(g.p, { x: GAP.x, z: -15.8, yaw: 0 }); run(g, 1.2, { ...idle, shed: true }); while (g.mass > 3) g.step(1 / 60, { ...idle, shed: true });
  run(g, 1.4, { x: 0, z: -1 }); assert.ok(g.p.z < GAP.z0 - .3); g.step(1 / 60, { ...idle, call: true }); run(g, 2); assert.equal(g.mass, 6); assert.equal(g.p.form, 'balanced');
});
test('heavy breaks the block in 2 blows, balanced in 6', () => {
  for (const [mass, blows] of [[9, 2], [5, 6]]) { const g = inRoom(1, mass); g.enemies = []; Object.assign(g.p, { x: 3.5, z: -16.2, yaw: Math.PI }); let n = 0; while (!g.jam.open && n < 20) { g.step(1 / 60, { ...idle, attack: true }); n++; run(g, .7); } assert.equal(n, blows); }
});
test('a heavy blow stops a Crusher mid-attack; a lighter one does not', () => {
  for (const [power, state] of [[2, 'stagger'], [1, 'windup']]) { const e = makeEnemy('crusher', at); e.go('windup'); e.t = .6; e.hurt(1, { x: 0, z: 1 }, power); assert.equal(e.state, state); }
});
test('hits to beat a Sweeper: 4 light, 3 balanced, 2 heavy', () => { for (const [f, n] of [['light', 4], ['balanced', 3], ['heavy', 2]]) assert.equal(Math.ceil(2.6 / FORMS[f].damage - 1e-9), n); });
test('a Magnet drags the heavy far more, and cover breaks the pull', () => {
  const pull = mass => { const g = inRoom(2, mass); g.enemies = g.enemies.filter(e => e.kind === 'magnet'); const m = g.enemies[0]; m.pos = { x: 0, z: -34 }; Object.assign(g.p, { x: 0, z: -29 }); m.sight = true; m.go('pull'); const z = g.p.z; run(g, .8); return z - g.p.z; };
  assert.ok(pull(9) > pull(2) * 2.4);
  const g = inRoom(2, 9), m = g.enemies.find(e => e.kind === 'magnet'); g.enemies = [m]; m.pos = { x: -3.2, z: -36 }; Object.assign(g.p, { x: -3.2, z: -31.5 }); m.go('pull'); run(g, 1.5); assert.equal(g.mass, 9);
});
test('throwing a piece into a pulling Magnet jams it', () => { const g = inRoom(2, 6), m = g.enemies.find(e => e.kind === 'magnet'); g.enemies = [m]; m.pos = { x: 0, z: -33 }; Object.assign(g.p, { x: 0, z: -28.4 }); m.go('pull'); m.sight = true; g.step(1 / 60, { ...idle, shed: true }); run(g, .5); assert.equal(m.state, 'jam'); });
test('a Magnet takes at most one unit per pull and never the core', () => { for (const mass of [1, 5]) { const g = inRoom(2, mass), m = g.enemies.find(e => e.kind === 'magnet'); g.enemies = [m]; g.vitals.max = g.vitals.hp = 1e6; g.ledger.pieces = []; g.ledger.minted = mass; m.pos = { x: 0, z: -34 }; Object.assign(g.p, { x: 0, z: -28 }); m.go('pull'); run(g, 1.3); assert.equal(g.mass, Math.max(mass - 1, 1)); assert.equal(g.ledger.total, g.ledger.minted); } });
test('lent pieces come back when Pip is free', () => {
  const g = inRoom(2, 6); g.enemies = []; Object.assign(g.p, { x: 3.6, z: -32.8 }); run(g, 1, { ...idle, act: true }); assert.equal(g.mass, 4); g.enemies = []; run(g, R.release + 2); assert.equal(g.pip.state, 'with'); assert.equal(g.mass, 6); assert.ok(g.doors[2].open);
});
test('a Sweeper can knock a lent piece out, and it can be lent again', () => {
  const g = inRoom(2, 6); g.enemies = []; Object.assign(g.p, { x: 3.6, z: -32.8 }); run(g, .8, { ...idle, act: true }); Object.assign(g.p, { x: -6, z: -27.5 }); run(g, 9); assert.ok(g.ledger.sockets.cage.held < 2); assert.equal(g.pip.state, 'caged'); assert.equal(g.ledger.total, g.ledger.minted);
});
test('giving to Dot is permanent, needs 3 to spare, and brings the lift sooner', () => {
  const poor = inRoom(3, 3); Object.assign(poor.p, { x: -2, z: -48.5 }); run(poor, 3, { ...idle, act: true }); assert.equal(poor.dot.state, 'weak'); assert.equal(poor.mass, 3);
  const g = inRoom(3, 7); Object.assign(g.p, { x: -2, z: -48.5 }); run(g, 2, { ...idle, act: true }); assert.equal(g.dot.state, 'with'); assert.equal(g.mass, 4); assert.equal(g.ledger.given, 3); assert.ok(R.liftFast < R.liftSlow);
});
test('a retry puts the room back exactly, without copying matter', () => {
  const g = inRoom(1, 5), before = JSON.stringify(g.ledger.save()); run(g, 6, q => ({ x: 1, z: -.2, attack: q.t % 1 < .05, shed: q.t > 4 })); g.retry(); assert.equal(JSON.stringify(g.ledger.save()).length, before.length); assert.equal(g.mass, 5); assert.equal(g.ledger.total, g.ledger.minted); assert.equal(g.enemies.length, 1);
  const first = JSON.stringify(g.enemies[0].pos); run(g, 3); const a = JSON.stringify(g.enemies[0].pos); g.retry(); assert.equal(JSON.stringify(g.enemies[0].pos), first); run(g, 3); assert.equal(JSON.stringify(g.enemies[0].pos), a);
});
for (const o of [{ plan: 'smash', give: true }, { plan: 'smash', give: false }, { plan: 'gap', give: true }, { plan: 'gap', give: false }, { plan: 'smash', give: true, throws: true }])
  test(`the level can be finished: ${JSON.stringify(o)}`, () => { const g = new Game(); play(g, o); assert.ok(g.done, `stuck in room ${g.room}, goal "${g.goal}", at ${g.p.x.toFixed(1)}, ${g.p.z.toFixed(1)}, retries ${g.stats.retries}`); assert.equal(g.dot.state, o.give ? 'with' : 'weak'); if (o.plan === 'gap') assert.ok(g.stats.squeezed); assert.equal(g.ledger.total, g.ledger.minted); });
test('random keys never lose matter, leave the walls or break a number', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let r = seed * 7919; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = inRoom(seed % 5, 3 + seed % 7); let input = { ...idle };
    for (let i = 0; i < 60 * 60; i++) {
      if (i % 20 === 0) input = { x: Math.round(rnd() * 2 - 1), z: Math.round(rnd() * 2 - 1.3), attack: rnd() < .4, dash: rnd() < .3, call: rnd() < .3, shed: rnd() < .3, act: rnd() < .5 };
      if (g.dead) g.retry(); g.step(1 / 60, input); g.events.length = 0;
      assert.equal(g.ledger.total, g.ledger.minted); assert.ok(g.mass >= 1 && g.mass <= MAX); assert.ok(Number.isFinite(g.p.x + g.p.z + g.vitals.hp)); assert.ok(fits(g.p, g.form.radius - .02, g.boxes), `in a wall at ${g.p.x}, ${g.p.z}`); assert.ok(Math.abs(g.p.x) < 8 && g.p.z < 9 && g.p.z > -71);
      for (const e of g.alive) assert.ok(Math.abs(e.pos.x) < 8.1 && e.pos.z < 9.1 && e.pos.z > -71.1);
    }
  }
});
