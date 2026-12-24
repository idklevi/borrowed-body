import * as THREE from 'three';
import { G, blockField } from './glyph.js';
import { drift, groundMark, letterBurst } from './fx.js';
import { makePost } from './post.js';
import { loadSound } from './sound.js';
import { failed, loaded } from './loading.js';
import { MAX } from './matter.js';
import { FORMS } from './forms.js';
import { Game, R } from './game.js';
import { SPOTS } from './level.js';
import { makeArena } from './arena.js';
import { makeRobots } from './robots.js';
import { Creature, clump } from './creature.js';
import { makeNotes } from './notes.js';

const $ = id => document.getElementById(id), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), calmQuery = matchMedia('(prefers-reduced-motion: reduce)');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); document.body.prepend(renderer.domElement);
G.uAir.value.setRGB(.020, .026, .036); G.uAmbient.value = .19; G.uMoon.value.set(-.35, .78, .52).normalize(); G.uGlow.value = 1.25;
const scene = new THREE.Scene(); scene.background = G.uAir.value; const camera = new THREE.PerspectiveCamera(38, 1, .1, 120), { composer } = makePost(renderer, scene, camera);
function resize() { renderer.setSize(innerWidth, innerHeight); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const game = new Game(), sound = await loadSound().catch(e => { failed(e); throw e; }), arena = makeArena(game), robots = makeRobots(scene), field = blockField(1600);
const loose = new Creature({ color: 0x2f9d96, pale: 0xe9e2c8, core: 0x9dfbe4, size: .165 }), pip = new Creature({ color: 0xe0a24a, pale: 0xf6e6bd, core: 0xffe08a, size: .105, kind: 'pip' }), dot = new Creature({ color: 0xcf7a68, pale: 0xf6d2c0, core: 0xffb9a0, size: .125, kind: 'dot' });
const bursts = { type: letterBurst(1500, 'type'), steel: letterBurst(3000, 'ink') }, slamMark = groundMark(0x8ff0dd), askMark = groundMark(0x8ff0dd), dust = drift({ count: 150, color: 0xd8c8a0, size: .07, fall: .16, box: [24, 5, 24] });
scene.add(arena.root, field, loose.group, pip.group, dot.group, ...Object.values(bursts), slamMark, askMark, dust);
const GOLD = new THREE.Color(0xf0c96a), MINE = new THREE.Color(0x58c4b8), notes = makeNotes(game);

// ───────── controls ─────────
const keys = {}, want = { attack: false, dash: false, call: false, shed: false }; let mode = 'title', shaking = !calmQuery.matches, idleFor = 0;
const show = (id, on) => { $(id).classList.toggle('off', !on); $(id).inert = !on; };
function begin() { if (mode !== 'title') return; mode = 'play'; sound.unlock(); show('title', false); document.activeElement?.blur(); }
function pause(on) { if (on ? mode !== 'play' : mode !== 'pause') return; mode = on ? 'pause' : 'play'; show('pause', on); for (const k in keys) keys[k] = 0; if (on) $('resume').focus(); else document.activeElement?.blur(); }
function again() { game.reset(); views(); show('end', false); show('pause', false); mode = 'play'; lines.length = 0; hushFor = 0; endIn = -1; document.activeElement?.blur(); }
function back() { game.retry(); lines.length = 0; hushFor = 0; if (mode === 'pause') pause(false); }
function views() { for (const c of [loose, pip, dot]) c.clear(); look.set(game.p.x, 0, game.p.z); }
$('go').onclick = begin; $('resume').onclick = () => pause(false); $('room').onclick = back; $('all').onclick = $('more').onclick = again;
$('gentle').onchange = e => { game.gentle = e.target.checked; }; $('shake').checked = shaking; $('shake').onchange = e => { shaking = e.target.checked; }; $('sound').checked = !sound.muted; $('sound').onchange = () => sound.toggleMute();
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(notes.text()); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy failed. Select the text instead'; } };
const PLAY = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape') { if (!e.repeat) pause(mode === 'play'); return; }
  if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); begin(); return; }
  if (mode !== 'play') return; if (PLAY.includes(e.code)) e.preventDefault(); if (e.repeat) return; sound.unlock(); keys[e.code] = 1;
  if (game.dead) { if (deadFor > .35) back(); return; }
  if (e.code === 'Space' || e.key === 'Shift') want.dash = true; if (e.code === 'KeyJ') want.attack = true; if (e.code === 'KeyR') want.call = true; if (e.code === 'KeyQ') want.shed = true; if (e.code === 'KeyM') { sound.toggleMute(); $('sound').checked = !sound.muted; }
});
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; pause(true); }); addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => { sound.unlock(); if (mode !== 'play') return; if (game.dead) { if (deadFor > .35) back(); return; } if (e.button === 2) want.dash = true; else if (e.button === 0) { want.attack = true; keys.mouse = 1; } }); addEventListener('pointerup', () => { keys.mouse = 0; });
document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));

// ───────── words on screen ─────────
const lines = []; let hushFor = 0, noteFor = 0, last = {}, endIn = -1, deadFor = 0; const set = (id, s) => { if (last[id] !== s) $(id).textContent = last[id] = s; };
const tell = (text, time = 3) => { set('note', text); noteFor = time; };
const TINT = { Pip: '#ffd88a', Dot: '#ffb9a0' };
function speech(dt) {
  hushFor -= dt; if (hushFor <= 0) { const l = lines.shift(); if (l) { $('line').style.color = TINT[l.who]; set('line', `${l.who}: ${l.text}`); hushFor = 1.6 + l.text.length * .045; } else set('line', ''); }
  noteFor -= dt; if (noteFor <= 0) set('note', '');
}
const cells = $('cells'); for (let i = 0; i < MAX; i++) { const c = document.createElement('i'); if (i === FORMS.balanced.from - 1 || i === FORMS.heavy.from - 1) c.className = 'step'; cells.append(c); }
/** Hints appear only while they are useful, and stop once you have done the thing. */
const learnt = {}; function hint() {
  const g = game, p = g.p, s = g.stats; if (g.dead || g.done) return ''; if (g.near) return g.near.text;
  if (!learnt.move) { if (p.speed > 1) learnt.moved = (learnt.moved ?? 0) + 1; if (learnt.moved > 50) learnt.move = 1; return 'WASD to move'; }
  if (g.room === 0 && g.alive.length) return !learnt.hit ? 'Click or J to strike' : !learnt.dash ? 'Space to dash. Nothing can hit you while you dash' : '';
  if (g.room === 1 && p.z > -17) { const near = Math.hypot(p.x + 5, p.z + 16.2) < 2.4; if (near && p.form !== 'light') return 'Too wide. Tap or hold Q to throw off pieces'; if (!s.throws && g.alive.length && g.t > 2.5) return 'Q throws a piece of yourself at them'; }
  if (g.ledger.pieces.some(q => q.mine && q.state === 'rest' && q.age > .6) && (s.calls < 2 || (g.room === 1 && p.z < -18.6)) && !(g.room === 1 && p.z > -18.6 && Math.abs(p.x + 5) < 2.6)) return 'R calls your pieces back';
  return '';
}

// ───────── what each event looks and sounds like ─────────
let shake = 0, freeze = 0, slamFor = 0, swingCut = 0, flash = 0; const at = new THREE.Vector3(), slamAt = { x: 0, z: 0 };
const spray = (set_, p, o) => bursts[set_].emit({ point: v => v.set(p.x + (Math.random() - .5) * (o.wide ?? .5), (p.y ?? .5) + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * (o.wide ?? .5)), ...o }), away = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / d, z: (b.z - a.z) / d }; };
const ON = {
  line: e => lines.push(e), enter: e => { if (e.room) { sound.play('restart'); tell(e.lost ? 'Safe here. You could not carry everything' : 'Safe here', 2); } }, retry: () => { sound.play('restart'); views(); },
  grab: () => { sound.play('slam'); shake = .5; }, spawn: e => sound.play('form', e.at), door: e => sound.play('stagger', e.at),
  dash: () => { sound.play('dash'); learnt.dash = 1; }, swing: e => { sound.play(e.heavy ? 'bossSwing' : 'swing'); },
  hit: e => { learnt.hit = 1; const k = e.power === 2 && e.how === 'hit'; sound.play('hit', e.at); freeze = k ? .065 : e.how === 'hit' ? .035 : .015; shake = Math.max(shake, k ? .5 : .22); spray('steel', e.at, { n: k ? 60 : 26, color: 0xffa860, dir: away(e.from, e.at), push: 5, up: 3 }); for (const [q, b] of seenBots()) if (q.key === e.key) b.hit(); },
  kill: e => { learnt.hit = 1; sound.play('kill', e.at); freeze = .06; shake = .6; spray('steel', e.at, { n: e.kind === 'crusher' ? 320 : 190, color: 0x9fb4c4, wide: .9, dir: away(e.from, e.at), push: 5, spread: 2.4, up: 5, life: 1.6 }); spray('steel', e.at, { n: 40, color: 0xff9040, up: 4 }); },
  slam: e => { sound.play('slam', e.at); shake = Math.max(shake, e.mine ? .6 : .9); Object.assign(slamAt, e.at); slamFor = .28; spray('steel', { ...e.at, y: .15 }, { n: e.mine ? 50 : 110, color: e.mine ? 0x8fe8d8 : 0xffa070, wide: 1.8, up: 3, spread: 2.6, life: .8 }); },
  warn: e => sound.play(e.kind === 'crusher' ? 'bossWarn' : 'warn', e.at), strike: e => sound.play(e.kind === 'crusher' ? 'bossSwing' : 'strike', e.at), hum: e => sound.play('bossWarn', e.at), pull: e => sound.play('roar', e.at), choke: e => { sound.play('stagger', e.at); tell('Jammed!', 1.2); spray('steel', { ...e.at, y: 1 }, { n: 70, color: 0xb79cff, up: 4 }); },
  throw: () => { sound.play('swing'); loose.bump(.10); }, land: e => { sound.play('stepStone', e.at); }, call: () => sound.play('dash'), stolen: () => { sound.play('hurt'); tell('The Magnet took a piece of you. R calls it back', 2.5); }, empty: () => { sound.play('ready'); tell('Only your core is left', 1.4); }, full: () => { sound.play('ready'); tell('You cannot hold any more', 1.6); },
  absorb: e => { sound.play('hit'); sound.play('ready'); loose.feed(e.at, e.n); flash = .5; }, form: e => { sound.play(e.form === 'heavy' ? 'stepBoss' : 'ready'); if (e.grow) loose.bump(-.14); pop = 1; },
  chip: e => { sound.play(e.heavy ? 'slam' : 'hit', e.at); freeze = .04; shake = .4; arena.chip(); spray('steel', { ...e.at, y: .9 }, { n: 50, color: 0xffb060, up: 3 }); }, broke: e => { sound.play('kill', e.at); shake = 1; spray('steel', { ...e.at, y: .8 }, { n: 420, color: 0xc89a68, wide: 2.6, up: 5, spread: 3.4, life: 1.8 }); },
  squeezed: () => tell('Through. Now call yourself back together', 3), lend: e => { sound.play('stagger', e.at); gifts.push({ from: { ...e.from, y: .8 }, to: { ...e.at, y: .6 }, t: 0, n: 1 }); }, knocked: e => { sound.play('hurt', e.at); tell('They knocked a piece out of the tray!', 2.4); shake = .4; }, freed: e => { sound.play('win'); spray('type', { ...e.at, y: .6 }, { n: 90, color: 0xffd88a, up: 5, life: 1.8 }); },
  gave: e => { sound.play('win'); for (let i = 0; i < 3; i++) gifts.push({ from: { ...e.from, y: .8 }, to: { ...e.at, y: .4 }, t: -i * .12, n: 1 }); spray('type', { ...e.at, y: .4 }, { n: 60, color: 0xffb9a0, up: 4, life: 1.6 }); }, lift: () => sound.play('toll'),
  hurt: e => { sound.play('hurt'); shake = .7; freeze = .06; flash = 1; spray('type', { ...e.at, y: .7 }, { n: 34, color: 0x6fd8cb, up: 3, push: 3 }); }, died: e => { sound.play('death'); shake = .9; freeze = .1; spray('type', { ...e.at, y: .7 }, { n: 260, color: 0x6fd8cb, up: 4, wide: .8, spread: 2.6, life: 2 }); }, won: () => { sound.play('win'); endIn = 4.2; },
};
const gifts = []; let pop = 0; const bots = new Map(); const seenBots = () => bots;

// ───────── every frame ─────────
const look = new THREE.Vector3(game.p.x, 0, game.p.z); let strode = 0, giftGlow = 0;
function step(real) {
  const live = mode === 'play' || mode === 'end', dt = !live ? 0 : freeze > 0 ? 0 : real; freeze = Math.max(freeze - real, 0); const t = G.uTime.value += live ? dt : real * (mode === 'title' ? 1 : 0), p = game.p, k = c => keys[c] | 0, seen = (mode === 'title' ? real : dt) || 1e-4;
  if (live && dt > 0) {
    const input = { x: (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')), z: (k('KeyS') || k('ArrowDown')) - (k('KeyW') || k('ArrowUp')), attack: want.attack, dash: want.dash, call: want.call, shed: !!k('KeyQ') || want.shed, act: !!k('KeyE') }; want.attack = want.dash = want.call = want.shed = false;
    for (let left = dt; left > 1e-6;) { const h = Math.min(left, 1 / 60); game.step(h, input); input.attack = input.dash = input.call = false; left -= h; } if (game.done) game.wonFor = (game.wonFor ?? 0) + dt; else game.wonFor = 0; speech(dt); notes.watch();
  }
  bots.clear(); for (const e of game.enemies) { const b = robots.of(e); if (b) bots.set(e, b); } for (const e of game.events.splice(0)) ON[e.type]?.(e);
  if (game.dead) { deadFor += dt; if (deadFor > 2.2 && mode === 'play') back(); } else deadFor = 0;

  arena.update(game, dt, t); robots.update(game.enemies, dt, t); field.begin(); const ride = game.done ? Math.max(arena.liftY, 0) + .1 : game.room === 4 && game.lift === 1 && Math.hypot(p.x - SPOTS.lift.x, p.z - SPOTS.lift.z) < 1.9 ? .1 : 0; flash = damp(flash, 0, 10, dt);
  strode += p.speed * dt || 0; if (strode > 1.25 && !game.dash.active) { strode = 0; sound.play(p.form === 'heavy' ? 'stepBoss' : 'stepStone'); }
  loose.update(seen, field, { x: p.x, z: p.z, y: ride, yaw: p.yaw, mass: game.mass, form: p.form, speed: p.speed ?? 0, swing: p.swing >= 0 ? p.swing / p.dur : -1, cut: p.cut, dash: game.dash.active, dead: game.dead, gone: game.dead && deadFor > .5, dim: game.dead ? .3 : 1, flash: flash * .8 + (game.vitals.safe > 0 && !game.dead ? .25 + .25 * Math.sin(t * 40) : 0) });
  const P = game.pip, C = arena.cagePos, caged = P.state === 'taken' || P.state === 'caged', lifted = P.state === 'taken' && P.t > .75, pp = P.state === 'near' || (P.state === 'taken' && !lifted) ? { ...SPOTS.pip, y: 0 } : P.state === 'with' ? { x: P.x, y: game.done ? ride : 0, z: P.z } : { x: C.x, y: C.y > 1 ? C.y : 0, z: C.z };
  if (!(P.state === 'caged' && game.room < 2)) pip.update(seen, field, { ...pp, yaw: P.state === 'with' ? P.yaw ?? 0 : Math.atan2(p.x - pp.x, p.z - pp.z), mass: 3, form: 'light', speed: P.moving ? 3 : 0, wave: caged || game.done, pull: P.pulling }); else pip.group.visible = false;
  const D = game.dot; if (game.room >= 3) dot.update(seen, field, { x: D.x ?? SPOTS.dot.x, z: D.z ?? SPOTS.dot.z, y: game.done && D.state === 'with' ? ride : 0, yaw: D.state === 'with' ? D.yaw ?? 0 : Math.atan2(p.x - SPOTS.dot.x, p.z - SPOTS.dot.z), mass: D.state === 'with' ? 3 : .75, form: 'light', speed: D.moving ? 3 : 0, sleepy: D.state === 'with' ? 1 : .35, dim: D.state === 'with' ? 1 : .55, pull: D.pulling, wave: game.done && D.state === 'with' }); else dot.group.visible = false;
  for (const q of game.ledger.pieces) clump(field, { ...q, color: q.mine ? MINE : GOLD,  spin: q.state === 'rest' ? (q.mine ? 0 : t * .5) : t * 14, glow: q.mine ? .10 : .22 + Math.sin(t * 4) * .1, seed: q.id, flat: q.state === 'rest' ? 1 : 0 });
  const s = game.ledger.sockets.cage; if (s && game.room === 2) for (let i = 0; i < s.held; i++) clump(field, { x: SPOTS.socket.x + (i ? .22 : -.22), y: .45, z: SPOTS.socket.z, color: MINE, size: .16, spin: i, glow: .4, flat: 1, seed: i });
  for (const g of [...gifts]) { g.t += dt * 2.6; if (g.t < 0) continue; const u = Math.min(g.t, 1); clump(field, { x: g.from.x + (g.to.x - g.from.x) * u, y: g.from.y + (g.to.y - g.from.y) * u + Math.sin(u * Math.PI) * 1.1, z: g.from.z + (g.to.z - g.from.z) * u, color: MINE, spin: t * 10, glow: .5 }); if (u === 1) gifts.splice(gifts.indexOf(g), 1); }
  if (!game.done && mode !== 'title') for (const w of [P, D]) if (w.pulling && Math.random() < dt * 6) spray('type', { x: w.x, y: .7, z: w.z - .7 }, { n: 2, color: 0xffd88a, up: 2, life: .6 });
  field.end(); slamFor -= dt; const ask = game.room === 2 && P.state === 'caged' && s?.held < s?.need ? SPOTS.socket : game.room === 3 && D.state === 'weak' ? SPOTS.dot : null; askMark.show(ask ? { x: ask.x, z: ask.z, r: 1.9 + Math.sin(t * 3) * .05, fill: game.near ? game.hold / game.near.time : -1 } : null); slamMark.show(slamFor > 0 ? { ...slamAt, r: 1.5 * (1 - slamFor / .28) + .3, fill: -1 } : null);

  G.uFire.value.copy(loose.heart); G.uPlayer.value.set(p.x, 0, p.z); sound.ear.x = p.x; sound.ear.z = p.z;
  const near = mode === 'title', x = near ? .5 : p.x * .8, z = p.z - (near ? -.9 : 1.3), far = near ? .42 : p.form === 'heavy' ? .96 : .88; look.x = damp(look.x, x, 5, real); look.z = damp(look.z, z, 6, real); zoom = damp(zoom, far, near ? 9 : 2.4, real);
  camera.position.set(look.x, 9.4 * zoom + ride * .5, look.z + 9.6 * zoom); shake = damp(shake, 0, 8, real); if (shaking) { camera.position.x += Math.sin(t * 91) * shake * .16; camera.position.y += Math.cos(t * 77) * shake * .16; } camera.lookAt(look.x, .5 + ride * .7, look.z);
  hudStep(real);
  if (endIn > 0 && (endIn -= dt) <= 0) finish();
}
let zoom = .42;
function hudStep(real) {
  const g = game, on = mode !== 'title'; $('hud').classList.toggle('off', !on || mode === 'end'); if (!on) return; const hp = Math.max(g.vitals.hp / g.vitals.max, 0);
  $('hp').style.width = `${hp * 100}%`; $('hp').classList.toggle('low', hp < .35); if (last.hpv !== g.vitals.hp) { last.hpv = g.vitals.hp; $('health').setAttribute('aria-valuenow', Math.round(hp * 100)); }
  if (last.mass !== g.mass) { last.mass = g.mass; [...cells.children].forEach((c, i) => c.classList.toggle('on', i < g.mass)); cells.setAttribute('aria-label', `Body ${g.mass} of ${MAX}`); } set('shape', FORMS[g.p.form].name); pop = damp(pop, 0, 4, real); $('shape').style.transform = `scale(${1 + pop * .5})`; $('body').dataset.form = g.p.form;
  set('goal', g.goal); set('hint', mode === 'play' ? hint() : ''); $('hold').style.width = g.near ? `${g.hold / g.near.time * 100}%` : '0'; $('holdbar').classList.toggle('off', !g.near || g.hold === 0);
  const bar = g.room === 4 && !g.done ? ['The lift is coming', g.lift] : g.room === 2 && g.pip.state === 'caged' && (g.pip.free > 0 || g.ledger.sockets.cage.held === 2) ? [g.ledger.sockets.cage.held === 2 ? 'The cage is lifting' : 'Stopped: the tray is short', g.pip.free] : null; $('task').classList.toggle('off', !bar); if (bar) { set('taskname', bar[0]); $('taskbar').style.width = `${bar[1] * 100}%`; }
  set('over', g.dead ? 'You came apart' : ''); set('oversmall', g.dead ? 'Any key to pull yourself together' : '');
}
function finish() {
  mode = 'end'; const s = game.stats, m = Math.floor(s.time / 60), sec = String(Math.floor(s.time % 60)).padStart(2, '0'), saved = game.dot.state === 'with';
  $('endtitle').textContent = saved ? 'Everyone got out' : 'You and Pip got out'; $('endtext').textContent = saved ? 'You left smaller than you could have been. Dot walked to the lift on what you gave her.' : 'You left with everything you had. Dot is still down there, waiting for someone with a little to spare.';
  $('score').textContent = `${m}:${sec} · ${s.retries} ${s.retries === 1 ? 'retry' : 'retries'} · left with ${game.mass} of ${MAX}`; $('copy').textContent = 'Copy play notes'; $('notes').value = notes.text(); show('end', true); $('more').focus();
}
let then = performance.now(), held = false; const frame = now => { const dt = Math.min((now - then) / 1000, .05); then = now; if (!held) { step(dt); composer.render(); } requestAnimationFrame(frame); };
robots.warm(true); step(1 / 60); robots.warm(true); slamMark.visible = askMark.visible = true; composer.render(); robots.warm(false); slamMark.visible = askMark.visible = false; step(1 / 60); composer.render(); loaded(); $('go').focus({ preventScroll: true }); requestAnimationFrame(frame);

// For testing: __dbg.hold(), __dbg.step(1/60), __dbg.bench()
window.__dbg = { game, keys, want, step, begin, again, back, notes, sound, renderer, camera, robots, loose, field, get mode() { return mode; }, hold: (v = true) => { held = v; then = performance.now(); }, render: () => composer.render(),
  bench(n = 40) { const gl = renderer.getContext(), px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < n; i++) composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / n; } };
