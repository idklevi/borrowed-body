import test from 'node:test';
import assert from 'node:assert/strict';
import { Ledger, MAX } from '../src/matter.js';
import { FORMS, formOf } from '../src/forms.js';
import { fits, pushOut, sees } from '../src/walls.js';
import { DECKS, GAP, NOOK, PADDLE, ROOMS, SPOTS, TRAYS, deckAt, layout, makeWalls } from '../src/level.js';
import { Game, R } from '../src/game.js';
import { makeEnemy } from '../src/enemies.js';
import { play } from './bot.js';
import { SCENES, check } from '../src/campaign.js';
import { endings, newStory, rescue, retrofitCost } from '../src/story.js';
import { makeSaves, valid } from '../src/saves.js';

const at = { x: 0, z: 0 }, idle = { x: 0, z: 0 }, run = (g, s, input = idle) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60, typeof input === 'function' ? input(g) : input); };
const inRoom = (n, mass) => { const g = new Game(); g.ledger = new Ledger(mass ?? 5); if (n > 2) g.load(2); Object.assign(g.p, ROOMS[n].spawn); g.enter(n); g.shape(); return g; };
const put = (g, x, z) => Object.assign(g.p, { x, z }), bare = (n, mass) => { const g = inRoom(n, mass); g.enemies = []; g.ledger.pieces = []; g.ledger.minted = mass; return g; };
const inBox = (p, b) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1, ground = g => g.layout.deckAt(g.p.x, g.p.z) || (g.bridge.open && inBox(g.p, g.bridge)) || (g.dock.open && inBox(g.p, g.dock));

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
  const g = bare(1, 3); g.told.over = g.told.boss = 1; put(g, GAP.x, -44.4); g.ledger.mint('t', 4, g.p); run(g, 1); assert.equal(g.mass, 7); assert.equal(g.p.form, 'light');
  run(g, 1.5, { x: 0, z: -1 }); assert.equal(g.p.form, 'balanced'); assert.ok(fits(g.p, g.form.radius, g.boxes));
});
test('shed, slip through, call your body back through the wall', () => {
  const g = bare(1, 6); g.told.over = g.told.boss = 1; put(g, GAP.x, -42.4); g.p.yaw = 0; while (g.mass > 3) g.step(1 / 60, { ...idle, shed: true });
  run(g, 1.6, { x: 0, z: -1 }); assert.ok(g.p.z < GAP.z0 - .3); assert.ok(g.stats.squeezed); g.step(1 / 60, { ...idle, call: true }); run(g, 2); assert.equal(g.mass, 6); assert.equal(g.p.form, 'balanced');
});
test('heavy breaks the block in 2 blows, balanced in 6', () => {
  for (const [mass, blows] of [[9, 2], [5, 6]]) { const g = bare(1, mass); g.told.over = g.told.boss = 1; put(g, 4.5, -42.9); g.p.yaw = Math.PI; let n = 0; while (!g.jam.open && n < 20) { g.step(1 / 60, { ...idle, attack: true }); n++; run(g, .7); } assert.equal(n, blows); }
});
test('a heavy blow stops a Crusher mid-attack; a lighter one does not', () => {
  for (const [power, state] of [[2, 'stagger'], [1, 'windup']]) { const e = makeEnemy('crusher', at); e.go('windup'); e.t = .6; e.hurt(1, { x: 0, z: 1 }, power); assert.equal(e.state, state); }
});
test('hits to beat a Sweeper: 4 light, 3 balanced, 2 heavy', () => { for (const [f, n] of [['light', 4], ['balanced', 3], ['heavy', 2]]) assert.equal(Math.ceil(2.6 / FORMS[f].damage - 1e-9), n); });
const withMagnet = (mass, m, p) => { const g = bare(2, mass), e = g.spawn('magnet', m, 'test-magnet'); put(g, p.x, p.z); e.sight = true; e.go('pull'); return [g, e]; };
test('a Magnet drags the heavy far more, and cover breaks the pull', () => {
  const pull = mass => { const [g] = withMagnet(mass, { x: -2, z: -68 }, { x: -2, z: -62 }); run(g, .8); return -62 - g.p.z; }; assert.ok(pull(9) > pull(2) * 2.4);
  const [g] = withMagnet(9, { x: -7.35, z: -73 }, { x: -7.35, z: -67 }); run(g, 1.5); assert.equal(g.mass, 9);
});
test('throwing a piece into a pulling Magnet jams it', () => { const [g, m] = withMagnet(6, { x: -2, z: -67 }, { x: -2, z: -62.4 }); g.step(1 / 60, { ...idle, shed: true }); run(g, .5); assert.equal(m.state, 'jam'); });
test('a Magnet takes at most one unit per pull and never the core', () => { for (const mass of [1, 5]) { const [g] = withMagnet(mass, { x: -2, z: -69 }, { x: -2, z: -63 }); g.vitals.max = g.vitals.hp = 1e6; run(g, 1.3); assert.equal(g.mass, Math.max(mass - 1, 1)); assert.equal(g.ledger.total, g.ledger.minted); } });

test('nobody can walk or dash off a deck', () => {
  for (const d of DECKS) for (let a = 0; a < 8; a++) { const x = d.hole ? d.x0 + 2 : (d.x0 + d.x1) / 2, z = (d.z0 + d.z1) / 2, r = [10, -16, -57].findIndex((f, i, all) => z < f && (i === 2 || z > all[i + 1])), g = bare(r, 2); g.told = { foe: 1, over: 1, boss: 1, see: 1 }; put(g, x, z); run(g, 4, q => ({ x: Math.sin(a * .785), z: Math.cos(a * .785), dash: q.t % 1 < .02 })); assert.ok(ground(g), `fell off at ${g.p.x}, ${g.p.z}`); }
  for (const c of [1, 2]) assert.ok(layout(c).edges.length > 20);
});
test('the belt carries you, and stepping off starts the fight', () => { const g = new Game(), z = g.p.z; run(g, 2); assert.ok(g.p.z < z - 1.5); assert.equal(g.alive.length, 0); run(g, 1, { x: 1, z: 0 }); assert.equal(g.alive.length, 1); });
test('the press hurts but one hit never kills', () => { const g = new Game(); put(g, -7.8, -6.8); run(g, 1.3); assert.equal(g.stats.hits, 1); assert.ok(!g.dead); });
test('one lent piece holds the shutter, and comes home once you are through', () => {
  const g = bare(0, 3); g.told = { foe: 1, fallen: 1, beaten: 1 }; g.pip = { state: 'with', x: 2, z: -6 }; g.doors[0].open = false; put(g, 1.4, -6.8); run(g, .6, { ...idle, act: true }); assert.equal(g.mass, 2); assert.ok(g.doors[0].open);
  put(g, 5, -9); run(g, 1, { x: 0, z: -1 }); run(g, 1.5); assert.equal(g.mass, 3); assert.ok(!g.doors[0].open); assert.equal(g.ledger.total, g.ledger.minted); assert.ok(g.pip.z < -11);
});
test('a throw into the far tray pushes the bridge out, and R pulls it back in', () => {
  const g = bare(1, 2); put(g, -.6, -24.8); g.p.yaw = Math.PI; g.step(1 / 60, { ...idle, shed: true }); run(g, .5); assert.ok(g.bridge.open); assert.equal(g.mass, 1);
  g.step(1 / 60, { ...idle, call: true }); run(g, 1.5); assert.ok(!g.bridge.open); assert.equal(g.mass, 2); assert.equal(g.ledger.total, g.ledger.minted);
});
test('the bridge never drops anyone standing on it', () => { const g = bare(1, 3); g.step(1 / 60, idle); g.ledger.deposit('S02_catcher'); g.step(1 / 60, idle); put(g, -4.5, -28.5); g.step(1 / 60, { ...idle, call: true }); run(g, 2); assert.ok(g.bridge.open); assert.ok(ground(g)); assert.equal(g.mass, 3); });
test('pieces thrown over an edge land back on the deck, and stay off you until you call', () => { const g = bare(1, 5); put(g, 9.5, -21); g.p.yaw = Math.PI / 2; g.step(1 / 60, { ...idle, shed: true }); run(g, 2.5); assert.equal(g.mass, 4); const q = g.ledger.pieces[0]; assert.equal(q.state, 'rest'); assert.ok(deckAt(q.x, q.z)); g.step(1 / 60, { ...idle, call: true }); run(g, 1); assert.equal(g.mass, 5); });
test('the paddle turns past the outer walkways without touching them', () => { for (const x of [-10, 8.6]) { const g = bare(1, 5); g.told.over = g.told.boss = 1; put(g, x, PADDLE.z); run(g, 9); assert.equal(g.stats.hits, 0); } const g = bare(1, 5); g.told.over = g.told.boss = 1; put(g, -5.5, PADDLE.z); run(g, 9); assert.ok(g.stats.hits > 0); });
test('the lift needs both trays, and gives both pieces back', () => {
  const g = bare(2, 5); g.step(1 / 60, idle); g.ledger.deposit('S03_left'); run(g, 2); assert.equal(g.lift, 0); g.ledger.deposit('S03_right'); g.waves = 99; run(g, R.lift + 2.5); assert.equal(g.lift, 1); assert.equal(g.mass, 5); assert.ok(g.dock.open);
  put(g, -2, -78); run(g, 6); run(g, 1, { ...idle, act: true }); assert.ok(g.done);
});
test('a robot can knock a lent piece out, and it can be lent again', () => { const g = bare(2, 5); g.step(1 / 60, idle); g.ledger.deposit('S03_left'); g.spawn('sweeper', { x: -10.4, z: -70, wants: 'tray' }, 'thief'); put(g, 6, -59); run(g, 8); assert.equal(g.tray('S03_left').held, 0); assert.equal(g.ledger.total, g.ledger.minted); assert.ok(g.trays.length); });

test('a retry puts the scene back exactly, without copying matter', () => {
  const g = inRoom(1, 5), before = JSON.stringify(g.ledger.save()); run(g, 6, q => ({ x: 1, z: -.2, attack: q.t % 1 < .05, shed: q.t > 4 })); g.retry(); assert.equal(JSON.stringify(g.ledger.save()), before); assert.equal(g.ledger.total, g.ledger.minted); assert.equal(g.enemies.length, 1);
  const first = JSON.stringify(g.enemies[0].pos); run(g, 3); const a = JSON.stringify(g.enemies[0].pos); g.retry(); assert.equal(JSON.stringify(g.enemies[0].pos), first); run(g, 3); assert.equal(JSON.stringify(g.enemies[0].pos), a);
});
test('the plan for all 24 scenes holds together', () => { assert.equal(SCENES.length, 24); assert.deepEqual(check(), []); const copy = structuredClone(SCENES); copy[3].rescues = ['Pip']; copy[4].trays.S05_bridge = 9; assert.equal(check(copy).length, 2); });
test('ending C needs all three things, A and B need none', () => {
  for (let i = 0; i < 8; i++) { const e = endings({ rescued: [], kit: !!(i & 1), line: !!(i & 2) }, i & 4 ? 6 : 5); assert.ok(e.A && e.B); assert.equal(e.C, i === 7); assert.equal(e.missing.length, 3 - [1, 2, 4].filter(b => i & b).length); }
  assert.deepEqual(retrofitCost(2), { body: 0, reserve: 2 }); assert.deepEqual(retrofitCost(3), { body: 2, reserve: 0 });
});
test('each reject is counted once', () => { const s = newStory(); assert.ok(rescue(s, 'Pip')); assert.ok(!rescue(s, 'Pip')); assert.ok(!rescue(s, 'Nobody')); assert.equal(s.rescued.length, 1); });
test('the reserve fills once per bin and never takes the core', () => { const L = new Ledger(3); assert.ok(L.bank('RC01', 2)); assert.ok(!L.bank('RC01', 2)); assert.ok(!L.commit(3)); assert.ok(L.commit(2)); assert.equal(L.reserve, 4); assert.equal(L.body, 1); assert.equal(L.total, L.minted); });
test('saves survive a reload, and bad or blocked storage never throws', () => {
  const data = {}, saves = makeSaves(() => ({ getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: k => delete data[k] })), g = inRoom(1, 5); run(g, 2, { x: 1, z: 0 }); assert.ok(saves.write(g.saved));
  const s = saves.read(), h = new Game(); h.resume(s); assert.equal(h.room, 1); assert.equal(h.mass, 5); assert.deepEqual(h.story.rescued, ['Pip']); assert.equal(h.ledger.total, h.ledger.minted); play(h); assert.ok(h.done);
  for (const bad of ['', '{', 'null', '{"version":1,"room":1}', JSON.stringify({ ...s, version: 1, room: 99 }), JSON.stringify({ ...s, ledger: { ...s.ledger, body: 10 } })]) { data['borrowed-body'] = bad; assert.equal(saves.read(), null); }
  const blocked = makeSaves(() => { throw new Error('blocked'); }); assert.equal(blocked.read(), null); assert.equal(blocked.write(s), false); assert.deepEqual(blocked.settings(), {}); assert.ok(valid(s));
});
// ───────── Chapter 2 ─────────
const calm = (n, mass) => { const g = bare(n, mass); g.step(1 / 60, idle); g.enemies = []; return g; }, sorters = { foes: 1, thief: 1, lent: 1, more: 1, last: 1 };
test('only a light body fits into the spare-metal store', () => { const { boxes } = makeWalls(2), mid = { x: NOOK.x, z: (NOOK.z0 + NOOK.z1) / 2 }; assert.ok(fits(mid, FORMS.light.radius, boxes)); assert.ok(!fits(mid, FORMS.balanced.radius, boxes)); });
test('a Collector goes for the cage, not for you, and hits loosen its grip', () => {
  const g = calm(3, 5); Object.assign(g.told, sorters); const e = g.spawn('collector', { x: -6, z: -7 }, 'c'); put(g, -9, 8); run(g, 6); assert.ok(e.latched); assert.ok(g.captive.grab > .1); assert.equal(g.stats.hits, 0);
  const had = g.captive.grab; g.strike(e, 1.5, { x: 0, z: 0 }, 1, 'hit'); assert.ok(g.captive.grab < had);
});
test('losing the cage restarts only that scene, and nothing is lost or doubled', () => {
  const g = inRoom(3, 5), before = JSON.stringify(g.ledger.save()); run(g, 1); g.captive.grab = 1; run(g, 1); assert.ok(g.captive.gone > 0); for (let i = 0; i < 90 && !g.stats.retries; i++) g.step(1 / 60, idle); assert.equal(g.stats.retries, 1); assert.equal(g.captive.grab, 0); assert.equal(JSON.stringify(g.ledger.save()), before); assert.deepEqual(g.story.rescued, ['Pip']); assert.equal(g.friends.Tick.state, 'caged');
});
test('Tick and Nim are counted once, when they reach safety and not before', () => {
  const g = calm(3, 5); Object.assign(g.told, sorters); put(g, 0, -1.9); run(g, R.latch + .1, { ...idle, act: true }); assert.ok(g.captive.open); assert.deepEqual(g.story.rescued, ['Pip']); run(g, 7); assert.deepEqual([...g.story.rescued].sort(), ['Nim', 'Pip', 'Tick']); assert.ok(!g.doors[0].open, 'the last wave has to be beaten first'); assert.equal(g.alive.length, 2); g.enemies = []; run(g, .1); assert.ok(g.doors[0].open); assert.equal(g.events.filter(e => e.type === 'rescued').length, 2);
});
test('the splitting line: two pieces push the bridge out, and calling them early only loses progress', () => {
  const g = calm(4, 5); Object.assign(g.told, sorters); put(g, -7, -28.2); g.ledger.deposit('S05_bridge'); run(g, 1); assert.equal(g.crank, 0); g.ledger.deposit('S05_bridge'); run(g, 4); const k = g.crank; assert.ok(k > .15);
  g.step(1 / 60, { ...idle, call: true }); run(g, 2); assert.equal(g.mass, 5); assert.ok(g.crank > 0 && g.crank < k); assert.ok(!g.bridge.open); g.ledger.deposit('S05_bridge'); g.ledger.deposit('S05_bridge'); run(g, R.crank + 3); assert.ok(g.bridge.open); assert.equal(g.mass, 5); run(g, 1, { ...idle, call: true }); assert.ok(g.bridge.open); assert.equal(g.ledger.total, g.ledger.minted);
});
test('the lanes carry you and robots, one each way', () => { for (const [x, s] of [[-10.7, -1], [10.7, 1]]) { const g = calm(4, 5); Object.assign(g.told, sorters); put(g, x, -27); const z = g.p.z; run(g, 1); assert.ok((g.p.z - z) * s > 1); } });
test('setting metal aside works once, leaves your body alone, and is optional', () => {
  const g = calm(5, 3); Object.assign(g.told, sorters); put(g, SPOTS.bin.x, -61); run(g, R.bin + .2, { ...idle, act: true }); assert.equal(g.ledger.reserve, 2); assert.equal(g.mass, 3); run(g, 3, { ...idle, act: true }); assert.equal(g.ledger.reserve, 2); assert.equal(g.ledger.total, g.ledger.minted);
  g.retry(); assert.equal(g.ledger.reserve, 0); assert.ok(!g.ledger.sources.RC01);
});
test('Dot’s cage cannot be opened until the shelf is down', () => {
  const g = calm(5, 4); Object.assign(g.told, sorters); put(g, -2, -69.4); run(g, 2, { ...idle, act: true }); assert.ok(!g.captive.open); g.ledger.deposit('S06_shelf'); run(g, R.shelf + 2); assert.equal(g.captive.up, 0); assert.equal(g.mass, 4); run(g, R.latch + .2, { ...idle, act: true }); assert.ok(g.captive.open); run(g, 6); assert.ok(g.story.rescued.includes('Dot'));
});
test('being heavy when a wave comes brings one more robot, and light or balanced does not', () => {
  for (const [mass, n] of [[3, 2], [6, 2], [9, 3]]) { const g = inRoom(3, mass); g.ledger.pieces = []; g.ledger.minted = mass; put(g, 0, 9); run(g, 1.6); assert.equal(g.alive.length, n, `body ${mass}`); }
});
test('a hit knocks one piece off a heavy body in Chapter 2 only, and R brings it back', () => {
  for (const [room, mass, left] of [[3, 9, 8], [3, 6, 6], [3, 2, 2], [2, 9, 9]]) { const g = calm(room, mass); Object.assign(g.told, sorters, { start: 1 }); put(g, 0, 7); if (room === 2) put(g, -2, -64); g.hurt(5, { x: g.p.x, z: g.p.z + 1 }); assert.equal(g.mass, left); assert.equal(g.ledger.total, g.ledger.minted); run(g, 1); g.step(1 / 60, { ...idle, call: true }); run(g, 1.5); assert.equal(g.mass, mass); }
});
test('more robots attack a bigger body at once', () => {
  const most = mass => { const g = calm(3, mass); Object.assign(g.told, sorters, { again: 1 }); g.vitals.max = g.vitals.hp = 1e6; put(g, 0, 7.5); for (let i = 0; i < 5; i++) g.spawn('sweeper', { x: -4 + i * 2, z: 9 }, `m${i}`); let top = 0; for (let i = 0; i < 480; i++) { g.step(1 / 60, idle); top = Math.max(top, g.alive.filter(e => e.state === 'windup' || e.state === 'strike').length); } return top; };
  assert.equal(most(2), 1); assert.equal(most(5), 2); assert.ok(most(10) > 2);
});
test('a Chapter 2 Sweeper swings through a heavy blow; a Chapter 1 Sweeper does not', () => {
  for (const [tough, state] of [[true, 'windup'], [false, 'stagger']]) { const e = makeEnemy('sweeper', { x: 0, z: 0, tough }, 'q'); e.go('windup'); e.t = .4; e.hurt(1.5, { x: 0, z: 1 }, 2); assert.equal(e.state, state); }
});
test('Chapter 1 leads into Chapter 2, and a reload at the join works', () => {
  const g = new Game(); play(g); assert.ok(g.done && g.more); const s = { ...JSON.parse(JSON.stringify(g.snapshot())), room: 3, version: 1 }; assert.ok(valid(s)); const mass = g.mass; g.advance(); assert.equal(g.chapter, 2); assert.equal(g.scene.id, 'S04'); assert.equal(g.mass, mass); assert.ok(!g.done);
  const h = new Game(); h.resume(s); assert.equal(h.chapter, 2); assert.equal(h.mass, mass); play(h); assert.ok(h.done); assert.ok(!h.more); h.reset(); assert.equal(h.chapter, 1); assert.equal(h.scene.id, 'S01');
});
for (const o of [{ body: 2 }, { body: 5 }, { body: 9 }, { body: 5, greedy: false }, { body: 2, greedy: false }, { body: 5, throws: true }, { body: 6, bin: true }])
  test(`Chapter 2 can be finished: ${JSON.stringify(o)}`, t => {
    const g = new Game(); g.startAt(3, o.body); const s = play(g, { ...o, each: q => assert.ok(ground(q), `off the deck at ${q.p.x}, ${q.p.z}`) }), F = g.stats.forms;
    assert.ok(g.done, `stuck in ${g.scene.id}, goal "${g.goal}", at ${g.p.x.toFixed(1)}, ${g.p.z.toFixed(1)}, body ${g.mass}, retries ${g.stats.retries}, after ${s.toFixed(0)} s`); assert.deepEqual([...g.story.rescued].sort(), ['Dot', 'Nim', 'Pip', 'Tick']); assert.equal(g.ledger.reserve, o.bin ? 2 : 0); assert.equal(g.ledger.total, g.ledger.minted);
    t.diagnostic(`${s.toFixed(0)} s, ${g.stats.retries} retries, ${g.stats.hits} hits, ${g.stats.taken ?? 0} cages lost, light ${F.light.toFixed(0)} balanced ${F.balanced.toFixed(0)} heavy ${F.heavy.toFixed(0)}, body ${g.mass}`);
  });
for (const o of [{ plan: 'smash' }, { plan: 'gap' }, { plan: 'smash', throws: true }, { plan: 'smash', greedy: false }, { plan: 'gap', greedy: false }])
  test(`Chapter 1 can be finished: ${JSON.stringify(o)}`, () => { const g = new Game(), t = play(g, { ...o, each: q => assert.ok(ground(q), `off the deck at ${q.p.x}, ${q.p.z}`) }); assert.ok(g.done, `stuck in ${g.scene.id}, goal "${g.goal}", at ${g.p.x.toFixed(1)}, ${g.p.z.toFixed(1)}, body ${g.mass}, retries ${g.stats.retries}, after ${t.toFixed(0)} s`); if (o.plan === 'gap') assert.ok(g.stats.squeezed); assert.deepEqual(g.story.rescued, ['Pip']); assert.equal(g.ledger.total, g.ledger.minted); });
test('random keys never lose matter, leave the decks or break a number', () => {
  for (let seed = 1; seed <= 18; seed++) {
    let r = seed * 7919; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, g = inRoom(seed % 6, 3 + seed % 7); let input = { ...idle };
    for (let i = 0; i < 60 * 60; i++) {
      if (i % 20 === 0) input = { x: Math.round(rnd() * 2 - 1), z: Math.round(rnd() * 2 - 1.3), attack: rnd() < .4, dash: rnd() < .3, call: rnd() < .3, shed: rnd() < .3, act: rnd() < .5 };
      if (g.dead) g.retry(); g.step(1 / 60, input); g.events.length = 0;
      assert.equal(g.ledger.total, g.ledger.minted); assert.ok(g.mass >= 1 && g.mass <= MAX); assert.ok(Number.isFinite(g.p.x + g.p.z + g.vitals.hp)); assert.ok(fits(g.p, g.form.radius - .02, g.boxes), `in a wall at ${g.p.x}, ${g.p.z}`); assert.ok(ground(g), `off the deck at ${g.p.x}, ${g.p.z}`);
      for (const e of g.alive) assert.ok(g.layout.deckAt(e.pos.x, e.pos.z) || g.bridge.open, `robot off the deck at ${e.pos.x}, ${e.pos.z}`);
      for (const q of g.ledger.pieces) if (q.state === 'rest') assert.ok(g.layout.deckAt(q.x, q.z) || g.bridge.open || g.dock.open, `piece out of reach at ${q.x}, ${q.z}`);
    }
  }
});
