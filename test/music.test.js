import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, readdirSync } from 'node:fs';
import { TRACKS, CUES, FADE, airOf, brightness, mixOf, soon, makeLane, makeMusic } from '../src/music.js';
import { AIRS, SOUNDS } from '../src/sound.js';
import { SCENES } from '../src/campaign.js';

/** Just enough of an audio context to see what would be heard. */
function fakeContext() {
  const c = { state: 'running', currentTime: 0, started: [], decodeAudioData: async () => ({}) };
  c.createGain = () => ({ kind: 'gain', connect: x => x, gain: { value: 1, setValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} } });
  c.createBufferSource = () => { const s = { loop: false, connect: x => x, start(at, from) { s.at = at; s.from = from; c.started.push(s); }, stop(at) { s.stopped = at; } }; return s; };
  return c;
}
const settle = () => new Promise(r => setTimeout(r, 0)), song = async id => ({ buffer: { id }, loop: [2, 92] });

test('every cue in the design document has a recording, and every recording is on disk', () => {
  for (const id of ['M00', ...Array.from({ length: 15 }, (_, i) => `M${String(i + 1).padStart(2, '0')}`), 'M16A', 'M16B', 'M16C', 'M17']) assert.ok(TRACKS[CUES[id]], id);
  for (const s of SCENES) assert.ok(CUES[s.music], `${s.id} asks for ${s.music}`);
  const files = readdirSync(new URL('../audio/', import.meta.url)).filter(f => f.endsWith('.m4a')); let total = 0;
  for (const f of files) total += statSync(new URL(`../audio/${f}`, import.meta.url)).size;
  assert.deepEqual(files.sort(), Object.values(TRACKS).map(t => t.file).sort()); assert.ok(total < 25e6, `${total} bytes`);
  for (const [k, t] of Object.entries(TRACKS)) if (t.loop) assert.ok(t.loop[1] - t.loop[0] > 40, `${k} loops too soon`);
});
test('ambience follows the chapter, the scene, and then the chapter author', () => {
  for (let c = 1; c <= 8; c++) assert.ok(AIRS[airOf({ cue: 'M04', air: null, chapter: c })], `chapter ${c}`);
  assert.equal(airOf({ cue: 'M01', air: null, chapter: 1 }), 'AM01'); assert.equal(airOf({ cue: 'M01', air: 'AM05', chapter: 1 }), 'AM05');
  for (let i = 1; i <= 10; i++) assert.ok(AIRS[`AM${String(i).padStart(2, '0')}`]);
});
test('music gives way to talk, lifts a little in a fight, and is quieter on pause', () => {
  const at = o => mixOf({ mode: 'play', talk: false, fight: false, ...o }).music;
  assert.ok(at({ talk: true }) < at({})); assert.ok(at({ fight: true }) > at({}) && at({ fight: true }) < at({}) * 1.4); assert.ok(at({ mode: 'pause' }) < at({}) && at({}) <= at({ mode: 'title' }), 'the title theme plays at full level');
  for (const talk of [true, false]) for (const fight of [true, false]) assert.ok(at({ talk, fight }) <= 1);
});
test('music is dulled on pause and in defeat, and opens up in a fight', () => {
  const at = o => brightness({ mode: 'play', low: false, fight: false, ...o });
  assert.ok(at({ mode: 'pause' }) < 1000 && at({ low: true, fight: true }) < 1000); assert.ok(at({ fight: true }) > at({}) && at({}) > 5000); assert.equal(at({ mode: 'title' }), at({ fight: true }));
});
test('fetches ahead for the rest of the chapter and the start of the next', () => {
  for (let c = 1; c < 8; c++) assert.ok(soon(c).includes(CUES[SCENES.find(s => s.chapter === c + 1).music])); assert.ok(soon(8).length);
});
test('crossfades between tracks, and the same track never starts again', async () => {
  const c = fakeContext(), lane = makeLane(song), go = (id, wait) => lane.update(c, {}, id, .8, wait);
  await go('a'); assert.equal(lane.playing, 'a'); for (let i = 0; i < 9; i++) await go('a'); assert.equal(c.started.length, 1);
  c.currentTime = 10; await go('b'); assert.equal(lane.playing, 'b'); assert.equal(c.started.length, 2); assert.ok(c.started[0].stopped > 10 + FADE, 'the old one fades, not cut'); assert.ok(c.started[1].loop);
  c.currentTime = 20; await go('a'); assert.equal(c.started[2].from, 10, 'a loop picks up where it left off');
  await go(null); assert.equal(lane.playing, null);
});
test('a position past the loop end is folded back into the loop', async () => {
  const c = fakeContext(), lane = makeLane(song); await lane.update(c, {}, 'a', 1); c.currentTime = 2 + 90 * 3 + 5; await lane.update(c, {}, 'b', 1); await lane.update(c, {}, 'a', 1); assert.ok(Math.abs(c.started[2].from - 7) < 1e-9);
});
test('a quick change of mind while a track loads does not leave the wrong one playing', async () => {
  const c = fakeContext(), waiting = {}, lane = makeLane(id => new Promise(r => { waiting[id] = () => r({ buffer: {}, loop: [2, 92] }); }));
  const a = lane.update(c, {}, 'a', 1); waiting.a(); await a; const b = lane.update(c, {}, 'b', 1); lane.update(c, {}, 'a', 1); waiting.b(); await b; assert.equal(lane.playing, 'a'); assert.equal(c.started.length, 1);
});
test('a missing file is silence, not an error', async () => {
  const c = fakeContext(), lane = makeLane(async id => { if (id === 'gone') throw Error('404'); return song(id); }); await lane.update(c, {}, 'a', 1); await lane.update(c, {}, 'gone', 1); assert.equal(lane.playing, null); await lane.update(c, {}, 'a', 1); assert.equal(lane.playing, 'a');
});
test('an ending plays once and is not repeated', async () => {
  const c = fakeContext(), lane = makeLane(async () => ({ buffer: {}, loop: null })); await lane.update(c, {}, 'end', 1); c.currentTime = 500; await lane.update(c, {}, 'end', 1); assert.equal(c.started.length, 1); assert.equal(c.started[0].loop, false);
});
test('silent before the first click, while asleep, and for a cue with no track', async () => {
  const real = globalThis.fetch; globalThis.fetch = async () => ({ ok: false, status: 404 });
  try {
    const c = fakeContext(), s = { ctx: null, bus: () => ({}) }, m = makeMusic(s), now = { cue: 'M04', air: 'none', fight: false, talk: false, mode: 'play', chapter: 1 };
    m.update(now, .016); s.ctx = c; c.state = 'suspended'; m.update(now, .016); assert.equal(m.music.out, null);
    c.state = 'running'; m.update({ ...now, cue: 'none' }, .016); m.update({ ...now, cue: null }, .016); m.update(now, .016); await settle(); await settle(); assert.equal(c.started.length, 0);
  } finally { globalThis.fetch = real; }
});
test('the sounds the later chapters ask for exist', () => {
  for (const k of ['gate', 'alarm', 'repair', 'moduleStop', 'shutdown', 'stamp', 'reserve', 'tap', 'clack', 'winch', 'powerup', 'swing', 'hit', 'kill', 'win', 'toll', 'stagger', 'slam']) assert.ok(SOUNDS[k]?.make && SOUNDS[k].level < .3, k);
});
