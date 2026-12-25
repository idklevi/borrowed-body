import * as THREE from 'three';
import { G, blockField } from './glyph.js';
import { drift, groundMark, laneMark, letterBurst } from './fx.js';
import { makePost } from './post.js';
import { loadSound } from './sound.js';
import { failed, stage } from './loading.js';
import { MAX } from './matter.js';
import { FORMS, formOf } from './forms.js';
import { Game, R } from './game.js';
import { NOOK, ROOMS, SPOTS } from './level.js';
import { RESERVE } from './story.js';
import { CAST, FRIENDS, TINT } from './cast.js';
import { makeMusic } from './music.js';
import { makeSaves } from './saves.js';
import { makeArena } from './arena.js';
import { makeRobots } from './robots.js';
import { Creature, clump } from './creature.js';
import { makeNotes } from './notes.js';
import { bigText, clock, makeMenus, ticket } from './menus.js';
import { CHAPTERS, SCENES } from './campaign.js';

const lines = [], learnt = {}, $ = id => document.getElementById(id), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.domElement.className = 'stage'; document.body.prepend(renderer.domElement);
G.uAir.value.setRGB(.009, .014, .019); G.uAmbient.value = .24; G.uMoon.value.set(-.35, .78, .52).normalize(); G.uGlow.value = 1.25;
const scene = new THREE.Scene(); scene.background = G.uAir.value; const camera = new THREE.PerspectiveCamera(46, 1, .1, 220), { composer } = makePost(renderer, scene, camera);
function resize() { renderer.setSize(innerWidth, innerHeight); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); G.uCell.value = renderer.getPixelRatio(); G.uPx.value = innerHeight / 2 / Math.tan(camera.fov * Math.PI / 360); }
addEventListener('resize', resize); resize();

await stage(.35, 'Tuning the machines');
const sound = await loadSound().catch(e => { failed(e); throw e; }); await stage(.6, 'Laying the floor');
const game = new Game(), arena = makeArena(), robots = makeRobots(scene), field = blockField(4200);
const loose = new Creature({ color: 0x2f9d96, pale: 0xe9e2c8, core: 0x9dfbe4, size: .165 }), pip = new Creature({ color: 0xe0a24a, pale: 0xf6e6bd, core: 0xffe08a, size: .105, kind: 'pip' });
const music = makeMusic(sound), friends = Object.fromEntries(Object.entries(FRIENDS).map(([who, o]) => [who, new Creature(o)])), cast = Object.fromEntries(Object.entries(CAST).map(([who, o]) => [who, new Creature(o)])), lanes = Array.from({ length: 12 }, () => laneMark());
const bursts = { type: letterBurst(1500, 'type'), steel: letterBurst(3000, 'ink') }, slamMark = groundMark(0x8ff0dd), askMark = groundMark(0x8ff0dd), grabMark = groundMark(0xb48cff), dust = drift({ count: 150, color: 0xd8c8a0, size: .07, fall: .16, box: [24, 5, 24] });
scene.add(arena.root, field, loose.group, pip.group, ...Object.values(friends).map(f => f.group), ...Object.values(cast).map(f => f.group), ...lanes, ...Object.values(bursts), slamMark, askMark, grabMark, dust);
const GOLD = new THREE.Color(0xf0c96a), MINE = new THREE.Color(0x58c4b8), notes = makeNotes(game);

// ───────── controls ─────────
const keys = {}, want = { attack: false, dash: false, call: false, shed: false }; let mode = 'title', shaking = !calmQuery.matches, cardFor = 0;
const show = (id, on) => { $(id).classList.toggle('off', !on); $(id).inert = !on; };
const saves = makeSaves(() => localStorage), saved = saves.read(), prefs = { shake: !calmQuery.matches, sound: true, gentle: false, music: 70, effects: 100, detail: 'normal', ...saves.settings() }, DETAIL = { low: .75, normal: 1.5, high: 2 };
function keep() { saves.keep(prefs); }
function detail(d) { prefs.detail = d in DETAIL ? d : 'normal'; renderer.setPixelRatio(Math.min(devicePixelRatio, DETAIL[prefs.detail])); dust.visible = prefs.detail !== 'low'; resize(); }
/** Carry on from the save, if there is one. */
function carryOn() { if (mode !== 'title') return; if (saved) { game.resume(saved); learnt.move = 1; views(); } begin(); }
/** Straight to a later scene. Friends, spare metal and tools from the chapters before come with you. */
function skip(room = 3, body = 5) { if (mode !== 'title') return; if (room) game.startAt(room, body); learnt.move = 1; views(); begin(); }
function onward() { if (mode !== 'end') return; if (game.more) game.advance(); else if (game.story.ending) { game.done = false; game.restore(game.saved); } else return; views(); show('end', false); mode = 'play'; lines.length = 0; hushFor = 0; endIn = -1; document.activeElement?.blur(); }
function begin() { if (mode !== 'title') return; mode = 'play'; sound.unlock(); show('title', false); boot.fall(); document.activeElement?.blur(); if (!game.room) card(1); }
function pause(on) { if (on ? mode !== 'play' : mode !== 'pause') return; mode = on ? 'pause' : 'play'; if (on) $('ticket').innerHTML = ticket(game); show('pause', on); renderer.domElement.classList.toggle('back', on); for (const k in keys) keys[k] = 0; if (on) $('resume').focus(); else { while (menus.back()); document.activeElement?.blur(); } }
function again() { saves.clear(); game.reset(); views(); show('end', false); pause(false); mode = 'play'; lines.length = 0; hushFor = 0; endIn = -1; document.activeElement?.blur(); card(1); }
function back() { game.retry(); lines.length = 0; hushFor = 0; if (mode === 'pause') pause(false); }
function views() { for (const c of [loose, pip, ...Object.values(friends), ...Object.values(cast)]) c.clear(); shot.x = game.p.x * .9; shot.z = game.p.z - 2.2; }
/** The name of the chapter, for a few seconds as it begins. */
function card(n) { $('cardnum').textContent = `Chapter ${n}`; $('cardname').textContent = bigText(CHAPTERS[n - 1], 22); $('cardname').setAttribute('aria-label', CHAPTERS[n - 1]); cardFor = 3.6; sound.play('stamp'); }
const menus = makeMenus({ play: n => sound.play(n), saved: !!saved, chapter: i => i ? skip(i * 3) : (saves.clear(), begin()) }), title = () => { location.href = location.pathname; };
$('resume').onclick = () => pause(false); $('room').onclick = back; $('more').onclick = again; $('next').onclick = onward; $('quit').onclick = $('home').onclick = title;
menus.sure('all', 'Erase the save and start over?', again); menus.sure('new', 'Erase the save and start over?', () => { saves.clear(); begin(); });
$('go').onclick = saved ? carryOn : begin; $('new').hidden = !saved; if (saved) { const S = SCENES[saved.room], where = document.createElement('small'); $('go').textContent = 'Continue'; where.textContent = `${S.chapter}. ${S.name}`; $('go').append(where); }
shaking = !!prefs.shake; game.gentle = !!prefs.gentle; if (!prefs.sound !== sound.muted) sound.toggleMute(); detail(prefs.detail); $('gentle').checked = game.gentle; $('shake').checked = shaking; $('sound').checked = !sound.muted;
for (const k of ['music', 'effects']) { $(k).value = prefs[k]; sound.level(k, prefs[k] / 100); if (k === 'music') sound.level('air', prefs[k] / 110); $(k).oninput = e => { prefs[k] = +e.target.value; sound.level(k, prefs[k] / 100); if (k === 'music') sound.level('air', prefs[k] / 110); keep(); }; }
$('gentle').onchange = e => { prefs.gentle = game.gentle = e.target.checked; keep(); }; $('shake').onchange = e => { prefs.shake = shaking = e.target.checked; keep(); }; $('sound').onchange = () => { sound.toggleMute(); prefs.sound = !sound.muted; keep(); }; for (const i of $('detail').querySelectorAll('input')) { i.checked = i.value === prefs.detail; i.onchange = () => { detail(i.value); keep(); }; }
menus.paint(); $('copy').onclick = async () => { try { await navigator.clipboard.writeText(notes.text()); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy failed. Select the text instead'; } };
const PLAY = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (mode !== 'play' && menus.key(e)) return; if (e.code === 'Escape') { if (!e.repeat) pause(mode === 'play'); return; }
  if (mode === 'title' && !menus.open && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return; e.preventDefault(); $('go').click(); return; }
  if (mode !== 'play') return; if (PLAY.includes(e.code)) e.preventDefault(); if (e.repeat) return; sound.unlock(); keys[e.code] = 1;
  if (game.dead) { if (deadFor > .35) back(); return; }
  if (e.code === 'Space' || e.key === 'Shift') want.dash = true; if (e.code === 'KeyJ') want.attack = true; if (e.code === 'KeyR') want.call = true; if (e.code === 'KeyQ') want.shed = true; if (e.code === 'KeyM') { sound.toggleMute(); $('sound').checked = prefs.sound = !sound.muted; menus.paint(); keep(); }
});
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; pause(true); }); addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => { sound.unlock(); if (mode !== 'play') return; if (game.dead) { if (deadFor > .35) back(); return; } if (e.button === 2) want.dash = true; else if (e.button === 0) { want.attack = true; keys.mouse = 1; } }); addEventListener('pointerup', () => { keys.mouse = 0; });
document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

// ───────── words on screen ─────────
let hushFor = 0, noteFor = 0, last = {}, endIn = -1, deadFor = 0; const set = (id, s) => { if (last[id] !== s) $(id).textContent = last[id] = s; };
const tell = (text, time = 3) => { set('note', text); noteFor = time; };
function speech(dt) {
  hushFor -= dt * (lines.length > 2 ? 1.6 : 1); if (hushFor <= 0) { const l = lines.shift(); if (l) { $('line').style.color = TINT[l.who] ?? '#f0ede1'; set('line', `${l.who}: ${l.text}`); hushFor = 1.6 + l.text.length * .045; } else set('line', ''); }
  noteFor -= dt; if (noteFor <= 0) set('note', '');
}
/** A bar made of characters. */
const bar = (k, n = 24) => { const full = Math.round(Math.min(Math.max(k, 0), 1) * n); return `[${'#'.repeat(full)}${'.'.repeat(n - full)}]`; };
const cells = $('cells'); for (let i = 0; i < MAX; i++) { const c = document.createElement('i'); c.textContent = '[ ]'; if (i === FORMS.balanced.from - 1 || i === FORMS.heavy.from - 1) c.className = 'step'; cells.append(c); }
/** Hints appear only while they are useful, and stop once you have done the thing. */
function hint() {
  const g = game, p = g.p, s = g.stats; if (g.dead || g.done) return ''; if (g.near) return g.near.text;
  if (!learnt.move) { if (p.speed > 1.5 && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight)) learnt.moved = (learnt.moved ?? 0) + 1; if (learnt.moved > 50) learnt.move = 1; return 'WASD to move'; }
  if (g.C?.hint) { const own = g.C.hint(g); if (own) return own; }
  if (g.room === 0 && g.alive.length) return !learnt.hit ? 'Click or J to strike' : !learnt.dash ? 'Space to dash. Nothing can hit you while you dash' : '';
  if (g.room === 1 && p.z > -26 && !g.bridge.open) return g.ledger.pieces.some(q => q.mine && q.state === 'rest') ? 'R calls your pieces back' : 'Face the far tray and tap Q to throw a piece of yourself';
  if (g.room === 1 && p.z < -31 && g.tray('S02_catcher').held && !g.alive.some(e => Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 4)) return 'R calls your piece back from the tray';
  if (g.room === 1 && p.z > -43.6 && p.form !== 'light' && Math.hypot(p.x + 8, p.z + 42.8) < 2.4) return 'Too wide. Tap or hold Q to throw off pieces';
  if (g.alive.some(e => e.latched)) return 'Strike the Collector to loosen its grip, or throw a piece at it';
  if (g.room === 5 && !g.ledger.sources.RC01 && p.form !== 'light' && Math.hypot(p.x - NOOK.x, p.z - NOOK.z0) < 1.5) return 'Too wide. Tap Q until you are light, then slip in';
  if (g.ledger.pieces.some(q => q.mine && q.state === 'rest' && q.age > .6) && (s.calls < 3 || g.told.past) && !(g.room === 1 && p.z > -45.2 && Math.abs(p.x + 8) < 2.6)) return 'R calls your pieces back';
  return '';
}

// ───────── what each event looks and sounds like ─────────
let shake = 0, freeze = 0, slamFor = 0, swingCut = 0, flash = 0; const at = new THREE.Vector3(), slamAt = { x: 0, z: 0 };
const spray = (set_, p, o) => bursts[set_].emit({ point: v => v.set(p.x + (Math.random() - .5) * (o.wide ?? .5), (p.y ?? .5) + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * (o.wide ?? .5)), ...o }), away = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / d, z: (b.z - a.z) / d }; };
const ON = {
  line: e => lines.push(e), enter: e => { if (e.room && e.room % 3 === 0) card(e.room / 3 + 1); if (e.room) { sound.play('restart'); tell(e.lost ? 'Saved. You could not carry everything' : 'Saved', 2); saves.write(game.saved); } }, retry: () => { sound.play('restart'); views(); lines.length = 0; hushFor = 0; },
  slammed: e => { sound.play('slam', e.at); shake = Math.max(shake, .4); }, press: e => { sound.play('slam', e.at); if (Math.hypot(e.at.x - game.p.x, e.at.z - game.p.z) < 7) shake = Math.max(shake, .35); spray('steel', { ...e.at, y: .2 }, { n: 40, color: 0xc9b98f, wide: 2.6, up: 2, spread: 2 }); }, bridge: e => { sound.play(e.out ? 'bossWarn' : 'bossSwing', e.at); }, caught: e => { sound.play('stagger', e.at); sound.play('ready'); spray('type', { ...e.at, y: .6 }, { n: 40, color: 0x8ff0dd, up: 4 }); }, spawn: e => sound.play('form', e.at), door: e => sound.play('stagger', e.at),
  dash: () => { sound.play('dash'); learnt.dash = 1; }, swing: e => { sound.play(e.heavy ? 'bossSwing' : 'swing'); },
  hit: e => { learnt.hit = 1; if (e.blocked && e.power < 2) { sound.play('stagger', e.at); spray('steel', e.at, { n: 10, color: 0xf0d090, up: 2 }); tell('Its front plate turns blows aside. Get behind it, or let it crash', 2.4); return; } const k = e.power === 2 && e.how === 'hit'; sound.play('hit', e.at); freeze = k ? .065 : e.how === 'hit' ? .035 : .015; shake = Math.max(shake, k ? .5 : .22); spray('steel', e.at, { n: k ? 60 : 26, color: 0xffa860, dir: away(e.from, e.at), push: 5, up: 3 }); for (const [q, b] of seenBots()) if (q.key === e.key) b.hit(); },
  kill: e => { learnt.hit = 1; sound.play('kill', e.at); freeze = .06; shake = .6; spray('steel', e.at, { n: e.kind === 'crusher' ? 320 : 190, color: 0x9fb4c4, wide: .9, dir: away(e.from, e.at), push: 5, spread: 2.4, up: 5, life: 1.6 }); spray('steel', e.at, { n: 40, color: 0xff9040, up: 4 }); },
  slam: e => { sound.play('slam', e.at); shake = Math.max(shake, e.mine ? .6 : .9); Object.assign(slamAt, e.at); slamFor = .28; spray('steel', { ...e.at, y: .15 }, { n: e.mine ? 50 : 110, color: e.mine ? 0x8fe8d8 : 0xffa070, wide: 1.8, up: 3, spread: 2.6, life: .8 }); },
  warn: e => sound.play(e.kind === 'crusher' || e.kind === 'blocker' ? 'bossWarn' : 'warn', e.at), strike: e => sound.play(e.kind === 'crusher' || e.kind === 'blocker' ? 'bossSwing' : 'strike', e.at), hum: e => sound.play('bossWarn', e.at), pull: e => sound.play('roar', e.at), choke: e => { sound.play('stagger', e.at); tell('Jammed!', 1.2); spray('steel', { ...e.at, y: 1 }, { n: 70, color: 0xb79cff, up: 4 }); },
  throw: () => { sound.play('swing'); loose.bump(.10); }, land: e => { sound.play('stepStone', e.at); }, call: () => sound.play('dash'), stolen: () => { sound.play('hurt'); tell('A piece of you came off. R calls it back', 2.5); }, empty: () => { sound.play('ready'); tell('Only your core is left', 1.4); }, full: () => { sound.play('ready'); tell('You cannot hold any more', 1.6); },
  absorb: e => { sound.play('hit'); sound.play('ready'); loose.feed(e.at, e.n); flash = .5; }, form: e => { sound.play(e.form === 'heavy' ? 'stepBoss' : 'ready'); if (e.grow) loose.bump(-.14); pop = 1; },
  chip: e => { sound.play(e.heavy ? 'slam' : 'hit', e.at); freeze = .04; shake = .4; arena.chip(); spray('steel', { ...e.at, y: .9 }, { n: 50, color: 0xffb060, up: 3 }); }, broke: e => { sound.play('kill', e.at); shake = 1; spray('steel', { ...e.at, y: .8 }, { n: 420, color: 0xc89a68, wide: 2.6, up: 5, spread: 3.4, life: 1.8 }); },
  squeezed: () => tell('Through. Now call yourself back together', 3), lend: e => { sound.play('stagger', e.at); gifts.push({ from: { ...e.from, y: .8 }, to: { ...e.at, y: .6 }, t: 0, n: 1 }); }, knocked: e => { sound.play('hurt', e.at); tell('They knocked a piece out of the tray!', 2.4); shake = .4; }, lift: () => sound.play('toll'),
  hurt: e => { sound.play('hurt'); shake = .7; freeze = .06; flash = 1; spray('type', { ...e.at, y: .7 }, { n: 34, color: 0x6fd8cb, up: 3, push: 3 }); }, died: e => { sound.play('death'); shake = .9; freeze = .1; spray('type', { ...e.at, y: .7 }, { n: 260, color: 0x6fd8cb, up: 4, wide: .8, spread: 2.6, life: 2 }); }, grabbing: e => { sound.play('bossWarn', e.at); tell(`The Collector has ${e.what ?? 'the cage'}!`, 1.8); }, taken: e => { sound.play('death'); shake = .5; tell(`It took ${e.what ?? 'the cage'}. Try again`, 2); }, freed: e => { sound.play('stagger', e.at); sound.play('ready'); spray('type', { ...e.at, y: 1 }, { n: 70, color: 0xffd88a, up: 4, wide: 1.2 }); },
  rescued: e => { sound.play('ready'); tell(`${e.who} is safe`, 2.2); spray('type', { ...e.at, y: .6 }, { n: 40, color: 0x7be0b0, up: 4 }); }, banked: e => { sound.play('toll'); tell(`Set aside for repairs: ${e.have} of ${e.need}`, 3); spray('type', { ...e.at, y: .8 }, { n: 40, color: 0xd9cc9c, up: 4 }); },
  crash: e => { sound.play('slam', e.at); shake = Math.max(shake, .5); spray('steel', { ...e.at, y: .6 }, { n: 60, color: 0xf0c070, up: 3, spread: 2.4 }); },
  clang: e => { sound.play('stagger', e.at); spray('steel', { ...e.at, y: .9 }, { n: 12, color: 0xb0c0cc, up: 2 }); }, chip2: e => { sound.play(e.heavy ? 'slam' : 'hit', e.at); freeze = e.heavy ? .06 : .03; shake = Math.max(shake, e.heavy ? .5 : .28); spray('steel', { ...e.at, y: .9 }, { n: 46, color: 0xffb060, up: 3 }); }, broken: e => { sound.play('kill', e.at); shake = 1; freeze = .08; spray('steel', { ...e.at, y: .9 }, { n: 300, color: 0xc8b090, wide: 1.6, up: 5, spread: 3, life: 1.8 }); },
  tell: e => tell(e.text, e.time ?? 2.4),
  won: e => { if (!e.quiet) sound.play('win'); endIn = e.wait ?? 6; },
};
const FX = { sound, spray, tell, say: (who, text) => lines.push({ who, text }), shake: k => { shake = Math.max(shake, k); }, freeze: s => { freeze = s; }, gift: (from, to) => gifts.push({ from, to, t: 0 }) };
const gifts = [], shot = { x: game.p.x + 1.7, z: game.p.z - .6, back: 4.6, high: 1.9, aim: .35 }; let pop = 0; const bots = new Map(); const seenBots = () => bots;

// ───────── every frame ─────────
const ss = THREE.MathUtils.smoothstep, lean = { x: 0, z: 0 }, eyeTo = new THREE.Vector3(), fromAt = new THREE.Vector3(), toAt = new THREE.Vector3(); let strode = 0, wide = 1, tall = 1, scripted = 0; const hand = { x: 0, y: 0 }; addEventListener('pointermove', e => { hand.x = e.clientX / innerWidth * 2 - 1; hand.y = e.clientY / innerHeight * 2 - 1; });
/** On the title, Loose grows and sheds, so you see what the game is about before you play it. */
const SHOW = [3, 6, 9, 5], demo = { t: 0, i: 0 };
function showing(real, p) {
  if (boot.waiting) return SHOW[0]; demo.t += real; if (demo.t < 4.2) return SHOW[demo.i]; demo.t = 0; const was = SHOW[demo.i], now = SHOW[demo.i = (demo.i + 1) % SHOW.length];
  if (now > was) loose.feed({ x: p.x + 1.4, y: 2.6, z: p.z + .4 }, now - was); else { loose.bump(.14); spray('type', { x: p.x, y: .9, z: p.z }, { n: 90, color: 0x6fd8cb, up: 3.4, wide: .9, spread: 2.2, life: 1.6 }); } return now;
}
function step(real) {
  const live = mode === 'play' || mode === 'end', dt = !live ? 0 : freeze > 0 ? 0 : real; freeze = Math.max(freeze - real, 0); const t = G.uTime.value += live ? dt : real * (mode === 'title' ? 1 : 0), p = game.p, k = c => keys[c] || 0, seen = (mode === 'title' ? real : dt) || 1e-4;
  if (live && dt > 0) {
    const input = { x: (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')), z: (k('KeyS') || k('ArrowDown')) - (k('KeyW') || k('ArrowUp')), attack: want.attack, dash: want.dash, call: want.call, shed: !!k('KeyQ') || want.shed, act: !!k('KeyE') }; want.attack = want.dash = want.call = want.shed = false;
    for (let left = dt; left > 1e-6;) { const h = Math.min(left, 1 / 60); game.step(h, input); input.attack = input.dash = input.call = false; left -= h; } if (game.done) game.wonFor = (game.wonFor ?? 0) + dt; else game.wonFor = 0; speech(dt); notes.watch();
  }
  bots.clear(); for (const e of game.enemies) { const b = robots.of(e); if (b) bots.set(e, b); } for (const e of game.events.splice(0)) { ON[e.type]?.(e); arena.on(e, FX); }
  if (game.dead) { deadFor += dt; if (deadFor > 2.2 && mode === 'play') back(); } else deadFor = 0;

  arena.update(game, dt, t); robots.update(game.enemies, dt, t); field.begin(); const ride = game.done ? Math.max(arena.liftY, 0) : game.ride; flash = damp(flash, 0, 10, dt);
  strode += p.speed * dt || 0; if (strode > 1.25 && !game.dash.active) { strode = 0; sound.play(p.form === 'heavy' ? 'stepBoss' : 'stepStone'); }
  const T = mode === 'title', body = T ? showing(real, p) : game.mass, form = T ? formOf(body) : p.form, facing = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); loose.update(seen, field, { x: p.x, z: p.z, y: ride, yaw: T ? facing + .1 : p.yaw, mass: body, form, speed: p.speed ?? 0, swing: p.swing >= 0 ? p.swing / p.dur : -1, cut: p.cut, dash: game.dash.active, dead: game.dead, gone: game.dead && deadFor > .5, dim: game.dead ? .3 : 1, flash: flash * .8 + (game.vitals.safe > 0 && !game.dead ? .25 + .25 * Math.sin(t * 40) : 0) });
  const P = game.pip, near0 = P.state === 'near', onLift = game.chapter === 1 && P.z < -76 && (game.dock.open || game.done), pp = T ? { x: p.x - 1.75, z: p.z + .35, y: 0 } : near0 ? { ...SPOTS.pip, y: 0 } : { x: P.x, z: P.z, y: onLift ? ride : P.y ?? 0 };
  if (P.state === 'away') pip.group.visible = false; else pip.update(seen, field, { ...pp, yaw: T ? facing + .5 : near0 ? Math.atan2(p.x - pp.x, p.z - pp.z) : P.yaw ?? 0, mass: 3, form: 'light', speed: P.moving ? 3 : 0, wave: P.wave || (game.done && !P.calm) || (near0 && t % 6 < 1.4), pull: P.pull, curl: P.curl });
  for (const who in friends) {
    const f = game.friends[who], c = friends[who], MASS = FRIENDS; if (!f) { c.group.visible = false; continue; }
    if (f.state === 'caged') { const K = game.captive, i = K.who.indexOf(who), x = K.at.x + (K.who.length > 1 ? (i ? .34 : -.34) : 0), scared = K.grab > .02; c.update(seen, field, { x: x + (scared ? Math.sin(t * 34 + i) * .02 : 0), z: K.at.z + .1, y: arena.cage(K.id) + .12, yaw: Math.atan2(p.x - x, p.z - K.at.z), mass: MASS[who].mass, form: 'light', speed: 0, wave: !scared && (t + i) % 5 < 1.6, curl: scared ? .8 : 0 }); }
    else c.update(seen, field, { x: f.x, z: f.z, y: f.y ?? 0, yaw: f.yaw ?? 0, mass: MASS[who].mass, form: 'light', speed: f.moving ? 3 : 0, wave: f.wave || (game.done && !f.calm), pull: f.pull, curl: f.curl });
  }
  for (const who in cast) { const a = game.cast[who], c = cast[who]; if (!a) { c.group.visible = false; continue; } c.update(seen, field, { x: a.x, z: a.z, y: a.y, yaw: a.yaw, mass: CAST[who].mass, form: 'light', speed: a.moving ? a.speed : 0, wave: a.pose === 'wave', pull: a.pose === 'work', curl: a.pose === 'bow' ? .7 : 0 }); }
  lanes.forEach((m, i) => { const z = game.zones[i]; m.show(z && !z.off ? z : null); });
  for (const q of game.ledger.pieces) clump(field, { ...q, color: q.mine ? MINE : GOLD,  spin: q.state === 'rest' ? (q.mine ? 0 : t * .5) : t * 14, glow: q.mine ? .10 : .22 + Math.sin(t * 4) * .1, seed: q.id, flat: q.state === 'rest' ? 1 : 0 });
  for (const s of game.trays) for (let i = 0; i < s.held; i++) clump(field, { x: s.x + (s.need > 1 ? (i ? .22 : -.22) : 0), y: .45, z: s.z, color: MINE, size: .16, spin: i, glow: .4, flat: 1, seed: i });
  for (const g of [...gifts]) { g.t += dt * 2.6; if (g.t < 0) continue; const u = Math.min(g.t, 1); clump(field, { x: g.from.x + (g.to.x - g.from.x) * u, y: g.from.y + (g.to.y - g.from.y) * u + Math.sin(u * Math.PI) * 1.1, z: g.from.z + (g.to.z - g.from.z) * u, color: MINE, spin: t * 10, glow: .5 }); if (u === 1) gifts.splice(gifts.indexOf(g), 1); }
  field.end(); slamFor -= dt; const cap = game.captive; grabMark.show(cap && !cap.open && cap.grab > .02 && !cap.gone ? { x: cap.at.x, z: cap.at.z, r: 1.7, fill: cap.grab } : null);
  const ask = game.near?.id === 'lever' ? null : game.trays.filter(s => s.held < s.need).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; askMark.show(ask ? { x: ask.x, z: ask.z, r: (ask.far ? 1.1 : 1.9) + Math.sin(t * 3) * .05, fill: game.near ? game.hold / game.near.time : -1 } : null); slamMark.show(slamFor > 0 ? { ...slamAt, r: 1.5 * (1 - slamFor / .28) + .3, fill: -1 } : null);

  G.uFire.value.copy(loose.heart); G.uPlayer.value.set(p.x, 0, p.z); sound.ear.x = p.x; sound.ear.z = p.z;
  // The camera looks out across the hall, not down into a box. It leans toward where the way goes on
  const D = game.done ? ss(game.wonFor, .4, 5) : 0, grow = p.form === 'heavy' ? 1.08 : p.form === 'balanced' ? 1.03 : 1; if (T) { const w = Math.min(Math.max(camera.aspect * .85, .6), 1.25), far = boot.waiting ? 1 : 0, k = boot.waiting ? 99 : 1.5; shot.x = damp(shot.x, p.x - 1.5 * w + Math.sin(t * .23) * .22 + hand.x * .16, k, real); shot.z = damp(shot.z, p.z - .6, k, real); shot.back = damp(shot.back, 5.0 + Math.max(1.3 - camera.aspect, 0) * 3.4 + far * 3.4, k, real); shot.high = damp(shot.high, 1.55 + far * 1.5 + Math.sin(t * .17) * .1 - hand.y * .12, k, real); shot.aim = damp(shot.aim, 1.0, k, real); }
  else { shot.x = damp(shot.x, p.x * .9, 5, real); shot.z = damp(shot.z, p.z - 2 - D * .5, 6, real); shot.back = damp(shot.back, 10.6 * grow + D * 3, 2.6, real); shot.high = damp(shot.high, 6.3 * grow - D * 2, 2.6, real); shot.aim = damp(shot.aim, 1.0 + D * 1.1, 3, real); }
  camera.position.set(shot.x, shot.high + ride, shot.z + shot.back);  const own = !T && arena.shot(game, t); wide = damp(wide, own?.back ?? 1, 2.2, real); tall = damp(tall, own?.high ?? 1, 2.2, real); lean.x = damp(lean.x, own?.dx ?? 0, 2.2, real); lean.z = damp(lean.z, own?.dz ?? 0, 2.2, real);
  camera.position.x += lean.x; camera.position.y += shot.high * (tall - 1); camera.position.z += lean.z + shot.back * (wide - 1); eyeTo.set(shot.x + lean.x, shot.aim + ride, shot.z + lean.z);
  if (own?.from) { if (scripted < .01 || own.cut) { fromAt.fromArray(own.from); toAt.fromArray(own.to); } fromAt.lerp(at.fromArray(own.from), 1 - Math.exp(-(own.rate ?? 2) * real)); toAt.lerp(at.fromArray(own.to), 1 - Math.exp(-(own.rate ?? 2) * real)); } scripted = own?.cut ? 1 : damp(scripted, own?.from ? 1 : 0, 2.6, real);
  if (scripted > .005) { const k = ss(scripted, 0, 1); camera.position.lerp(fromAt, k); eyeTo.lerp(toAt, k); } shake = damp(shake, 0, 8, real); if (shaking) { camera.position.x += Math.sin(t * 91) * shake * .16; camera.position.y += Math.cos(t * 77) * shake * .16; } camera.lookAt(eyeTo);
  { const S = game.scene; music.update({ cue: T ? 'M00' : game.cue ?? S.music, air: game.air ?? S.air ?? null, low: game.dead, fight: game.alive.length > 0, talk: hushFor > 0, mode, chapter: game.chapter }, real); }
  hudStep(real);
  if (endIn > 0 && (endIn -= dt) <= 0) finish();
}
function hudStep(real) {
  const g = game, on = mode !== 'title'; $('hud').classList.toggle('off', !on || mode === 'end' || mode === 'pause'); if (!on) return; const hp = Math.max(g.vitals.hp / g.vitals.max, 0);
  set('hp', bar(hp, 25));  $('hp').classList.toggle('low', hp < .35); if (last.hpv !== g.vitals.hp) { last.hpv = g.vitals.hp; $('health').setAttribute('aria-valuenow', Math.round(hp * 100)); }
  if (last.mass !== g.mass) { last.mass = g.mass; [...cells.children].forEach((c, i) => { c.classList.toggle('on', i < g.mass); c.textContent = i < g.mass ? `[${'BORROWEDIT'[i]}]` : '[ ]'; }); cells.setAttribute('aria-label', `Body ${g.mass} of ${MAX}`); } set('shape', FORMS[g.p.form].name); pop = damp(pop, 0, 4, real); $('shape').style.transform = `scale(${1 + pop * .5})`; $('body').dataset.form = g.p.form;
  set('goal', g.goal); set('hint', mode === 'play' ? hint() : ''); set('hold', bar(g.near ? g.hold / g.near.time : 0, 18)); $('holdbar').classList.toggle('off', !g.near || g.hold === 0);
  const both = g.full('S03_left') && g.full('S03_right'), cage = g.captive, job = g.C?.task ? g.C.task(g) : cage && !cage.open && cage.grab > .02 ? ['The Collector is taking the cage', cage.grab, 1] : g.room === 4 && !g.told.locked && g.crank > 0 ? [g.full('S05_bridge') ? 'The bridge is coming out' : 'Slipping back: the tray needs 2 pieces', g.crank] : g.room === 5 && cage.up > 0 && (cage.up < 1 || g.full('S06_shelf')) ? [g.full('S06_shelf') ? 'The shelf is coming down' : 'Stopped: the tray is empty', 1 - cage.up] : g.room === 2 && !g.done && g.lift < 1 && (g.lift > 0 || both) ? [both ? 'The lift is coming down' : 'Stopped: a tray is empty', g.lift] : null; $('task').classList.toggle('off', !job); if (job) { set('taskname', job[0]); set('taskbar', bar(job[1], 28)); $('taskbar').classList.toggle('bad', !!job[2]); }
  $('body').style.opacity = g.epi ? 0 : 1;
  $('needs').classList.toggle('off', g.chapter < 4); if (g.chapter > 3) set('needs', `SPARE [${'#'.repeat(Math.min(g.ledger.reserve, RESERVE))}${'.'.repeat(Math.max(RESERVE - g.ledger.reserve, 0))}]  KIT [${g.story.kit ? '#' : ' '}]  LINE [${g.story.line ? '#' : ' '}]`);
  cardFor -= mode === 'pause' ? 0 : real; $('card').classList.toggle('off', cardFor <= 0 || g.dead);
  set('over', g.dead ? 'You came apart' : ''); set('oversmall', g.dead ? 'Any key to pull yourself together' : '');
}
const tally = () => { $('score').textContent = `Time     ${clock(game.stats.time)}\nRetries  ${game.stats.retries}\nFreed    ${bar(game.story.rescued.length / 6, 6)} ${game.story.rescued.length} of 6\nBody     ${bar(game.mass / MAX, MAX)} ${game.mass} of ${MAX}`; };
function finish() {
  const C = game.C?.end, last = !game.more; if (!C) return finishEarly(); const of = v => typeof v === 'function' ? v(game) : v; mode = 'end';
  if (game.more) saves.write({ ...game.snapshot(), room: game.room + 1 });                                     // after the last chapter the save stays at the choice, so the other endings can be seen
  $('endtitle').textContent = of(C.title); $('endtext').textContent = of(C.text); $('next').hidden = last && !game.story.ending; $('next').textContent = last ? 'Go back to the choice' : `Go on to Chapter ${game.chapter + 1}`; $('more').textContent = 'Play from the start'; $('thanks').hidden = !last;
  tally(); $('copy').textContent = 'Copy play notes'; $('notes').value = notes.text(); show('end', true); $($('next').hidden ? 'more' : 'next').focus();
}
function finishEarly() {
  const two = game.chapter === 2; mode = 'end';
  if (game.more) saves.write({ ...game.snapshot(), room: game.room + 1 }); else saves.clear();                   // closing the page here must not lose the next chapter
  $('endtitle').textContent = two ? 'Tick, Nim and Dot are out' : 'You got Pip out of the reject bin';
  $('endtext').textContent = two ? `Four of the six rejects are free. ${game.ledger.reserve ? 'You also set metal aside for repairs.' : 'There was spare metal in the stockroom. You will get another chance at it later.'} The old repair route goes down to the magnetic floor. That is Chapter 3.` : 'The lift stops at the cabinets, where more rejects like Pip are locked up.';
  $('next').hidden = !game.more; $('next').textContent = `Go on to Chapter ${game.chapter + 1}`; $('thanks').hidden = true;
  tally(); $('copy').textContent = 'Copy play notes'; $('notes').value = notes.text(); show('end', true); $(game.more ? 'next' : 'more').focus();
}
let then = performance.now(), held = false; const frame = now => { const dt = Math.min((now - then) / 1000, .05); then = now; if (!held) { step(dt); if (!boot.waiting) composer.render(); } requestAnimationFrame(frame); };
await stage(.8, 'Inking the letters');
robots.warm(true); step(1 / 60); robots.warm(true); for (const m of lanes) m.visible = true; slamMark.visible = askMark.visible = grabMark.visible = true; composer.render(); robots.warm(false); slamMark.visible = askMark.visible = grabMark.visible = false; step(1 / 60); composer.render(); boot.ready(() => { sound.unlock(); sound.play('stamp'); show('title', true); $('go').focus({ preventScroll: true }); }); { const id = new URLSearchParams(location.search), n = ROOMS.findIndex(q => q.id === id.get('scene')); if (n >= 0) skip(n, +id.get('body') || 5); }                     // ?scene=S08&body=5 opens one scene
requestAnimationFrame(frame);

// For testing: __dbg.hold(), __dbg.step(1/60), __dbg.bench()
window.__dbg = { game, friends, cast, music, lanes, skip, onward, arena, keys, want, step, begin, again, back, notes, sound, renderer, camera, robots, loose, field, get mode() { return mode; }, hold: (v = true) => { held = v; then = performance.now(); }, render: () => composer.render(),
  bench(n = 40) { const gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; } };
