// How the useful ones live: homes stacked round the decks, the line overhead that feeds them, and the test track.
import * as THREE from 'three';
import { DEEP, GREEN, RED, TEAL, box, cyl, damp, glow, mesh, rnd, tint } from '../shapes.js';
import { FULL, HOME, LINE, SIDES, SWITCH, TRACK, route } from './ch4.js';

const BRASS = 0xc9a25a, CREAM = 0xe8d9b4, WOOD = 0x8a6a4c, STEEL = 0x6f8a88, WARM = 0xffc878, AMBER = 0xffb050;
const lerp = (a, b, k) => a + (b - a) * k, at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
/** A bar between two places on the floor. */
const strip = (a, b, w, y0, y1) => { const l = Math.hypot(b.x - a.x, b.z - a.z); return box(-w / 2, w / 2, y0, y1, 0, l).rotateY(Math.atan2(b.x - a.x, b.z - a.z)).translate(a.x, 0, a.z); };

export default {
  floor: [0x86775a, 0x5f7c78, 0x7a7460], light: [0xffc070, 0xffca80, 0xffd9a0], air: [.014, .016, .015], sky: [[.85, .46, .16], [.20, .42, .42]],
  wood: { wood: 0x7c5c40, front: 0xb58a5a, top: 0xe8d9b4 },
  arrows: [[-6, -10.6], [-6, -15], [-6, -17.4], [0, -39.3], [0, -43.4], [0, -46], [0, -67.4], [0, -72], [0, -75]],
  lamps: [[0, -10.6, 10.6], [0, 10.6, 10.6], [0, 10.6, 4], [0, 10.6, -11.6], [0, -2, -11.6], [0, -16.6, -3.6], [0, -16.6, 4.6], [0, -10.6, -6.4], [1, -11.6, -19.4], [1, 11.6, -19.4], [1, -11.6, -30.5], [1, 11.6, -30.5], [1, -4.6, -39.6], [1, 4.6, -39.6], [2, -11.6, -48.4], [2, 11.6, -48.4], [2, -11.6, -63], [2, 11.6, -55.5], [2, 11.6, -60.6], [2, 5, -68.6], [2, -5, -68.6]],
  glows: [[-4.6, 2.2, -2.6], [HOME.bench.x, 2, .4], [12.8, 1.8, -4.4], [0, 2.4, -31], [-6.4, 2, -30], [6.4, 2, -30], [0, 1.8, -24], [0, 2.4, -58], [-7.6, 2, -56.6], [9, 2, -53.6], [9, 2, -62.6]],
  wires: [['S10_lift', { x: 10.9, z: -5.6 }], ['S12_cart', { x: -8.6, z: -57.6 }]],
  on: {
    alarm: (e, fx) => { fx.sound.play('toll', e.at); fx.sound.play('bossWarn', e.at); fx.shake(.25); },
    wound: (e, fx) => { fx.sound.play('ready'); fx.sound.play('stagger', e.at); fx.spray('type', { ...e.at, y: 1.6 }, { n: 46, color: WARM, up: 4 }); },
    hatch: (e, fx) => fx.sound.play('warn', e.at),
    dent: (e, fx) => { fx.sound.play(e.braced ? 'stagger' : 'hit', e.at); fx.shake(.2); fx.spray('steel', { ...e.at, y: 1.1 }, { n: 34, color: e.braced ? TEAL : AMBER, up: 3, wide: 1.6 }); },
    fell: (e, fx) => { fx.sound.play('kill', e.at); fx.sound.play('slam', e.at); fx.shake(1); fx.spray('steel', { ...e.at, y: 2 }, { n: 320, color: 0xc8b090, wide: 2.4, up: 4, spread: 3, life: 1.8 }); },
    braced: (e, fx) => { fx.sound.play('ready'); fx.sound.play('slam', e.at); fx.spray('type', { ...e.at, y: .8 }, { n: 40, color: TEAL, up: 3, wide: 1.6 }); },
    mended: (e, fx) => { fx.sound.play('ready'); fx.sound.play('stagger', e.at); fx.spray('type', { ...e.at, y: 1 }, { n: 36, color: GREEN, up: 3, wide: 1.4 }); },
    lineup: (e, fx) => { fx.sound.play('win'); fx.spray('type', { ...e.at, y: 4.6 }, { n: 200, color: WARM, up: 4, wide: 8, spread: 2.4, life: 2 }); },
    linedown: (e, fx) => { fx.sound.play('toll'); },
    thrown: (e, fx) => { fx.sound.play('stagger', e.at); fx.spray('type', { ...e.at, y: 1.2 }, { n: 16, color: TEAL, up: 2 }); },
    rolled: (e, fx) => fx.sound.play('dash', e.at),
    served: (e, fx) => { fx.sound.play('ready'); fx.sound.play('toll'); fx.spray('type', { ...e.at, y: 1.6 }, { n: 120, color: e.end === 'L' ? GREEN : WARM, up: 5, wide: 1.8, life: 1.6 }); },
  },
  decor({ add, props }) {
    // ───────── homes. Every window belongs to a set, so a set can go dark together ─────────
    const body = [], roofs = [], doors = [], shut = [], lit = { left: [], right: [], w0: [], w1: [], w2: [] }, cloth = [], tiles = [], pipes = [], legs = [];
    /** x, z: the middle of the front wall. It faces the camera, and its windows also look in over the deck. */
    const house = (x, z, w, h, o = {}) => {
      const d = o.d ?? 3.4, y = o.y ?? 0, set = o.set ?? (x < 0 ? 'left' : 'right'), top = y + h, s = x < 0 ? 1 : -1, put = (...b) => (o.set || rnd() > .22 ? lit[set] : shut).push(box(...b));
      body.push(box(x - w / 2, x + w / 2, y - .3, top, z - d, z)); roofs.push(box(x - w / 2 - .25, x + w / 2 + .25, top, top + .28, z - d - .25, z + .3), box(x - w * .3, x + w * .3, top + .28, top + .6, z - d * .8, z - d * .2), box(x + w * .28, x + w * .28 + .32, top + .2, top + 1.3, z - d * .6, z - d * .6 + .32));
      for (const k of [-1, 1]) legs.push(box(x + k * w * .38 - .2, x + k * w * .38 + .2, DEEP, y - .3, z - .6, z - .2)); body.push(box(x - w / 2 - .2, x + w / 2 + .2, y - .55, y - .3, z - d - .1, z + 1)); pipes.push(box(x - w / 2 - .2, x + w / 2 + .2, y + .45, y + .52, z + .92, z + 1));
      const n = Math.max(Math.floor((w - .4) / 1.05), 1), rows = Math.max(Math.floor((h - .3) / 1.5), 1); doors.push(box(x - .36, x + .36, y - .28, y + 1.15, z, z + .07));
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * 1.05, Y = y + .45 + r * 1.5; if (!r && Math.abs(X - x) < .7) continue; put(X - .33, X + .33, Y, Y + .75, z, z + .06); }
      for (let r = 0; r < rows; r++) for (let k = .5; k < d - .7; k += 1.15) { const X = x + s * w / 2, Y = y + .45 + r * 1.5; put(Math.min(X, X + s * .06), Math.max(X, X + s * .06), Y, Y + .75, z - k - .7, z - k); }
      tiles.push(box(x + s * (w / 2 - .5) - .3, x + s * (w / 2 - .5) + .3, y + 1.5, y + 2, z + .1, z + .2));
    };
    /** Washing or type tiles on a rope that sags between two places. */
    const rope = (x0, z0, x1, z1, y, into, n, size = .42) => { for (let i = 0; i <= n * 3; i++) { const k = i / (n * 3), sag = Math.sin(k * Math.PI) * .45, x = lerp(x0, x1, k), z = lerp(z0, z1, k); pipes.push(box(x - .11, x + .11, y - sag, y - sag + .03, z - .03, z + .03)); if (i % 3 === 1) into.push(box(x - size / 2, x + size / 2, y - sag - size * (into === cloth ? rnd(1.1, 1.8) : 1), y - sag, z - .02, z + .02)); } };
    // S10: homes left, right and at the back, some with a lamp to wind
    for (const [x, z, w, h, o] of [[-20.6, 9, 4.6, 3.4, {}], [-20.8, 1.6, 4.4, 4.8, { set: 'w1' }], [-19.8, -6.6, 4.8, 3.2, { y: .4 }], [-15.6, -9.4, 4.2, 4.2, { set: 'w0', y: -.2 }], [-13.4, -15.4, 4.6, 3.1, { y: .6 }], [1.6, -15.6, 4.6, 3.2, { set: 'w2', y: -.4 }], [7, -16.6, 4.6, 3.8, { y: -.6 }], [12.8, -14.4, 4.4, 3.4, { y: .2 }], [15.4, 8.6, 4.6, 3.2, {}], [21, 3, 4.6, 5, { y: -.6 }], [17.2, -8.4, 5, 2.9, { y: HOME.high }], [22, -5, 4, 6, { y: -1 }]]) house(x, z, w, h, o);
    // S11: homes on both sides of the line, close enough to see their windows go out. S12: a street beyond the gate
    for (const s of [-1, 1]) for (const [x, z, w, h, y] of [[16.6, -24, 4, 3.4, -.6], [17.4, -31.4, 4.2, 4.6, -1], [15.8, -38.6, 4.2, 3.4, 0], [22.4, -28, 4.6, 6.4, -1], [22, -36, 4.4, 5, .6], [17, -47, 4.4, 3.6, -.8], [17.6, -55, 4.4, 4.8, -.6], [16.6, -63, 4, 3.6, .2], [22.6, -51, 4.4, 6, -.4], [22.4, -60, 4.6, 5.4, .4]]) house(s * x, z + (s > 0 ? rnd(-1, 1) : 0), w, h, { y });
    for (let i = 0; i < 9; i++) { const x = -20 + i * 5; house(x, -82 - (i % 2) * 5 - (Math.abs(x) < 4 ? 5 : 0), 4.4, 3 + (i * 7 % 5) * .9, { y: -2.4 + (i * 5 % 4) * .7 }); }
    rope(-17, 6.4, -11.4, 9.6, 2.9, cloth, 7); rope(-17.6, -4.4, -11, -6.8, 3, cloth, 7); rope(-9.6, -12.6, -2, -12.8, 3.1, tiles, 8, .36); rope(4, -12.8, 11, -12.4, 3, cloth, 7); rope(11.6, 9, 13.4, 4.4, 2.7, cloth, 5); rope(-13.4, -40.8, -6, -42, 3.2, cloth, 7); rope(8.6, -41.6, 14, -39, 3.2, tiles, 6, .36); rope(-12.4, -69.6, -3, -70.4, 3.2, tiles, 9, .36); rope(3, -70.4, 12.4, -69.6, 3.2, cloth, 9);
    for (const [x, z, h] of [[-17, 6.4, 3], [-11.4, 9.6, 3], [-9.6, -12.6, 3.2], [-2, -12.8, 3.2], [4, -12.8, 3.1], [11, -12.4, 3.1], [-12.4, -69.6, 3.3], [12.4, -69.6, 3.3]]) pipes.push(cyl(.05, h + 1, x, h / 2 - .5, z, 6));
    add(mesh(body, { ramp: 'wood', color: WOOD, density: 6 }), mesh(roofs, { ramp: 'steel', color: 0x5c7a78, density: 7 }), mesh(doors, { ramp: 'wood', color: 0x4f8f88, density: 9, fill: .8, emissive: .2 }), mesh(shut, { ramp: 'cloth', color: 0x5f5a50, density: 8, fill: .8 }), mesh(legs, { color: 0x4a5a5a, density: 4 }), mesh(pipes, { color: 0x9a8a6a, density: 14 }));
    const windows = Object.fromEntries(Object.entries(lit).map(([k, v]) => [k, add(mesh(v, { ramp: 'cloth', color: WARM, density: 8, emissive: 1.5, fill: 2 }))])), wash = add(mesh(cloth, { ramp: 'cloth', color: CREAM, density: 9, emissive: .3, fill: 1 })); add(mesh(tiles, { ramp: 'type', color: 0xf0d090, density: 3.2, emissive: .5, fill: .8 }));

    // ───────── S10 on the deck ─────────
    { const wood = [], tops = [], small = [], b = HOME.bench; wood.push(box(-6.6, -2.6, .1, .68, -3.7, -3.1), box(b.x - 1.3, b.x + 1.3, 0, .75, b.z - .45, b.z + .45)); for (const z of [-5, -1.8]) wood.push(box(-6.6, -2.6, .33, .47, z - .26, z + .26), box(-6.3, -6.1, 0, .35, z - .2, z + .2), box(-3.1, -2.9, 0, .35, z - .2, z + .2));
      tops.push(box(-6.9, -2.3, .68, .82, -4.1, -2.7), box(b.x - 1.45, b.x + 1.45, .75, .87, b.z - .58, b.z + .58)); for (let i = 0; i < 5; i++) small.push(cyl(.17, .08, -6.3 + i * .85, .86, -3.1, 10), cyl(.17, .08, -5.9 + i * .85, .86, -3.8, 10)); small.push(cyl(.3, .4, -4.6, 1.02, -3.4, 14), cyl(.1, .3, b.x - .3, 1, b.z, 8), box(b.x - .8, b.x - .5, .87, 1, b.z - .3, b.z + .3), box(b.x - 1.2, b.x - .8, .87, 1.15, b.z - .3, b.z - .1));
      add(mesh(wood, { ramp: 'wood', color: 0x94704c, density: 9 }), mesh(tops, { ramp: 'wood', color: 0xd0a878, density: 8, gain: 1.15 }), mesh(small, { ramp: 'rim', color: BRASS, density: 14, fill: 1, emissive: .4 })); }
    props.bin(add, HOME.bin).lid.visible = false;
    const bulbs = HOME.lamps.map(q => { add(mesh([cyl(.09, 1.7, q.x, .85, q.z, 8), cyl(.34, .16, q.x, .08, q.z, 14), box(q.x - .3, q.x + .3, 1.66, 1.74, q.z - .3, q.z + .3)], { color: BRASS, density: 12 })); return add(mesh([box(q.x - .22, q.x + .22, 1.76, 2.24, q.z - .22, q.z + .22)], { ramp: 'cloth', color: WARM, density: 11, emissive: .1, fill: 1.4 })); });
    const C = HOME.crank, wheel = at(add(mesh([new THREE.TorusGeometry(.5, .07, 8, 22), box(-.5, .5, -.05, .05, -.04, .04), box(-.05, .05, -.5, .5, -.04, .04), box(.38, .5, -.05, .05, 0, .35)], { color: TEAL, density: 12, emissive: .9 })), C.x + .6, 1.1, C.z); add(mesh([box(C.x + .42, C.x + .78, 0, 1.4, C.z - .32, C.z - .08), box(C.x + .2, C.x + 1, 0, .14, C.z - .5, C.z + .2)], { color: STEEL, density: 10 }));
    // The workers' lift: it swings in along the deck, then climbs to the home on the right
    const lift = add(new THREE.Group()), mast = [], Q = HOME.lift, mx = (Q.x0 + Q.x1) / 2, mz = (Q.z0 + Q.z1) / 2; lift.add(mesh([box(Q.x0 - mx + .1, Q.x1 - mx - .1, -.28, 0, Q.z0 - mz + .1, Q.z1 - mz - .1)], { ramp: 'type', color: 0xd8c08a, density: 3.2 }), mesh([box(-1.7, 1.7, 0, .14, -1.9, -1.76), box(-1.7, 1.7, .6, .68, -1.9, -1.82), box(-1.7, 1.7, 0, .14, 1.76, 1.9), box(-1.7, 1.7, .6, .68, 1.82, 1.9), ...[-1.7, 1.62].flatMap(x => [-1.9, 1.82].map(z => box(x, x + .08, 0, 5.4, z, z + .08)))], { color: TEAL, density: 11, emissive: .5 }), mesh([box(.2, 1.2, 0, .7, -.5, .5), cyl(.3, .5, .1, .25, .9, 12)], { ramp: 'type', color: 0xb08d5e, density: 4, fill: .5 }));
    for (const z of [Q.z0 - .3, Q.z1 + 7.6]) mast.push(box(Q.x1 + .1, Q.x1 + .4, DEEP, 6.6, z - .15, z + .15)); mast.push(box(Q.x1 + .1, Q.x1 + .4, 6.3, 6.6, Q.z0 - .4, Q.z1 + 7.8), box(Q.x1, 19.6, HOME.high - .3, HOME.high, -8.2, -1)); for (const z of [-8.2, -1.1]) mast.push(box(Q.x1, 19.6, HOME.high + .55, HOME.high + .62, z, z + .07)); add(mesh(mast, { color: BRASS, density: 7 }));
    const gate = add(mesh([box(10.95, 11.05, .1, .2, Q.z0, Q.z1), box(10.95, 11.05, .55, .65, Q.z0, Q.z1)], { color: TEAL, density: 11, emissive: .6 }));

    // ───────── S11, the line ─────────
    const HALF = 23, Y = LINE.y, halves = {}, belts = [], strips = {}, columns = {}, arms = {};
    for (const k of SIDES) {
      const s = k === 'left' ? -1 : 1, g = halves[k] = add(new THREE.Group()), P = LINE[k]; g.position.set(0, Y, -31);
      // Built along z and turned, because letters on a belt move along z
      const b = mesh([box(-.75, .75, -.06, .04, 0, HALF)], { ramp: 'type', cut: true, color: 0xd9c48e, density: 3.4, fill: .5, gain: 1.3, scroll: s * 1.4 }); b.rotation.y = s * Math.PI / 2; belts.push(b); const ribs = []; for (let i = 1; i < 12; i++) ribs.push(box(s * i * 2 - .1, s * i * 2 + .1, -.4, -.1, -.95, .95));
      g.add(b, mesh([-.9, .8].map(z => box(Math.min(0, s * HALF), Math.max(0, s * HALF), -.3, .2, z, z + .1)), { color: BRASS, density: 8 }), mesh(ribs, { color: STEEL, density: 8 }));
      const col = columns[k] = add(new THREE.Group()); col.position.set(P.x, 1.2, P.z); col.add(mesh([box(-.32, .32, 0, Y - 1.6, -.32, .32), box(-.75, .75, Y - 1.75, Y - 1.5, -.95, .95), ...[-1, 1].map(q => box(-.09, .09, 0, 1.5, -.09, .09).rotateZ(q * .5).translate(q * .62, Y - 3, 0))], { color: STEEL, density: 8 }));
      const bar = strips[k] = mesh([box(-.2, .2, 0, 1, .33, .42)], { ramp: 'type', color: TEAL, density: 9, emissive: 1.8, fill: 2, cut: false }); bar.position.y = .1; col.add(bar);
      const T = { x: 0, z: -31 }; arms[k] = add(mesh([strip({ x: T.x + s * .7, z: T.z + .3 }, { x: P.x - s * .75, z: P.z + .3 }, .22, .3, .55), strip({ x: T.x + s * .7, z: T.z - .3 }, { x: P.x - s * .75, z: P.z - .3 }, .22, .3, .55), strip({ x: T.x + s * .7, z: T.z }, { x: P.x - s * .75, z: P.z }, .12, .8, .95)], { color: TEAL, density: 9, emissive: 1, cut: false }));
    }
    const load = add(new THREE.Group()); { const c = []; for (let i = -5; i < 5; i++) c.push(box(i * 4.6 - .5, i * 4.6 + .5, 0, .8, -.5, .5)); load.add(mesh(c, { ramp: 'type', color: 0xb99a6a, density: 4, fill: .5 })); load.position.set(0, Y + .06, -31); }
    const heap = add(new THREE.Group()), jam = []; for (let i = 0; i < 22; i++) jam.push(new THREE.BoxGeometry(.5, .4, .5).rotateY(rnd(0, 3)).rotateX(rnd(-.5, .5)).translate(rnd(-.9, .9), rnd(.1, .3) + (i % 4) * .28, rnd(-.6, .6))); heap.add(mesh(jam, { ramp: 'ink', color: 0xc9875a, density: 7, emissive: .3 })); heap.position.set(0, Y, -31);
    // Pipes that take what the line carries out to the homes
    { const p = []; for (const s of [-1, 1]) for (const [x, z] of [[14.6, -24.4], [15.2, -31.6], [13.8, -38.8]]) p.push(strip({ x: s * x, z: -31 }, { x: s * (x + 1), z }, .16, Y - .5, Y - .34)); add(mesh(p, { color: BRASS, density: 10, emissive: .2 })); }
    const hatches = {}; for (const k of SIDES) { const { x } = LINE.doors[k], z = -40.6; add(mesh([box(x - 1.9, x - 1.4, -.2, 3, z - .5, z + .3), box(x + 1.4, x + 1.9, -.2, 3, z - .5, z + .3), box(x - 1.9, x + 1.9, 2.6, 3.2, z - .5, z + .3), box(x - 1.9, x + 1.9, -1.2, -.05, z - 2.6, z + .5)], { color: 0x7c6a5c, density: 7 })); hatches[k] = add(mesh([box(x - 1.4, x + 1.4, 0, 2.6, z - .5, z - .4)], { ramp: 'ink', color: RED, density: 5, emissive: .3, fill: 1.4 })); }
    // Gauge's walkway, over the way on
    { const b = LINE.balcony, y = b.y, p = [box(b.x - 2.2, b.x + 1.4, y - .25, y, -44.8, -42.4), box(b.x - 1, b.x + 1, y - .25, y, -49.6, -44.8)], r = [box(b.x - 2.2, b.x + 1.4, y + .6, y + .67, -42.45, -42.38)]; for (let i = 0; i < 5; i++) { p.push(box(b.x - 1 - i * .5, b.x - .55 - i * .5, y - .4 - i * .42, y - .33 - i * .42, -50.6, -49.4)); r.push(box(b.x - 2.2 + i * .9 - .03, b.x - 2.2 + i * .9 + .03, y, y + .65, -42.45, -42.38)); } for (const [x, z] of [[-2, -42.7], [1.2, -42.7], [1.2, -44.5]]) p.push(box(b.x + x - .15, b.x + x + .15, DEEP, y - .2, z - .15, z + .15)); add(mesh(p, { color: 0x6a7888, density: 8 }), mesh(r, { color: AMBER, density: 12, emissive: .4 })); }
    const parts = add(new THREE.Group()); { const P = LINE.parts; parts.position.set(P.x, 0, P.z); parts.add(mesh([box(-.5, .5, 0, .5, -.45, .45)], { ramp: 'type', color: 0xa06a5c, density: 5, fill: .5 }), mesh([cyl(.11, .7, 0, 0, 0, 8).rotateZ(.5).translate(-.2, .75, 0), cyl(.11, .7, 0, 0, 0, 8).rotateZ(-.4).translate(.2, .75, .1), box(-.35, -.05, .95, 1.1, -.12, .2), box(.2, .5, .95, 1.1, -.05, .28)], { color: 0xeed4c8, density: 12, emissive: .6 })); }

    // ───────── S12, the test track ─────────
    const T = TRACK, seg = { SA: ['S', 'A'], AF: ['A', 'F'], FB: ['F', 'B'], AN: ['A', 'N'], NP: ['N', 'P'], BX: ['B', 'X'], BM: ['B', 'M'], MC: ['M', 'C'], CH: ['C', 'H'], CK: ['C', 'K'], KL: ['K', 'L'] }, ties = [], rails = {};
    for (const [id, [a, b]] of Object.entries(seg)) { const A = T[a], E = T[b], l = Math.hypot(E.x - A.x, E.z - A.z), nx = (E.z - A.z) / l * .32, nz = -(E.x - A.x) / l * .32; for (let k = .3; k < l; k += .7) { const x = lerp(A.x, E.x, k / l), z = lerp(A.z, E.z, k / l); ties.push(strip({ x: x - nx * 1.7, z: z - nz * 1.7 }, { x: x + nx * 1.7, z: z + nz * 1.7 }, .16, 0, .035)); } rails[id] = add(mesh([-1, 1].map(s => strip({ x: A.x + nx * s, z: A.z + nz * s }, { x: E.x + nx * s, z: E.z + nz * s }, .13, .02, .1)), { ramp: 'rim', color: TEAL, density: 7, fill: 1, emissive: .1, cut: false })); }
    add(mesh(ties, { ramp: 'wood', color: 0x8a7050, density: 8, cut: false }), mesh([box(4.5, 4.75, 0, .7, -63.7, -62.3), box(4.3, 4.6, .2, .4, -63.5, -62.5)], { color: RED, density: 8, emissive: .8 })); props.stripes(add, 2.4, 4.4, -62.1, RED); props.stripes(add, 2.4, 4.4, -63.9, RED);
    const posts = Object.fromEntries(Object.entries(SWITCH).map(([k, s]) => { add(mesh([box(s.x - .25, s.x + .25, 0, .9, s.z - .25, s.z + .25), box(s.x - .4, s.x + .4, 0, .14, s.z - .4, s.z + .4)], { color: STEEL, density: 10 })); const g = at(add(new THREE.Group()), s.x, .95, s.z), arm = mesh([box(-.07, .07, 0, 1, -.07, .07), box(-.2, .2, .9, 1.2, -.2, .2)], { color: AMBER, density: 10, emissive: 1.1 }), point = at(add(mesh([box(-.12, .12, .1, .17, 0, 1.3), box(-.3, .3, .1, .17, 1, 1.2)], { ramp: 'rim', color: AMBER, density: 9, fill: 1, emissive: 1.3, cut: false })), T[s.at].x, 0, T[s.at].z); g.add(arm); return [k, { g, arm, point, a: null }]; }));
    const way = { a: ['N', 'F'], b: ['X', 'M'], c: ['H', 'K'] }, yawTo = (a, b) => Math.atan2(T[b].x - T[a].x, T[b].z - T[a].z);
    const cart = add(new THREE.Group()), cargo = mesh(Array.from({ length: 14 }, () => new THREE.BoxGeometry(.24, .24, .24).rotateY(rnd(0, 3)).rotateX(rnd(-.4, .4)).translate(rnd(-.3, .3), rnd(.72, .95), rnd(-.4, .4))), { ramp: 'type', color: 0xd9cc9c, density: 6, emissive: .4, fill: .7 }); cart.add(mesh([box(-.42, .42, .24, .72, -.62, .62)], { ramp: 'type', color: BRASS, density: 6, fill: .6, emissive: .2 }), mesh([-.4, .4].flatMap(z => [-.42, .42].map(x => new THREE.CylinderGeometry(.17, .17, .1, 12).rotateZ(Math.PI / 2).translate(x, .2, z))), { color: STEEL, density: 12 }), cargo); const beam = mesh([box(-.3, .3, .4, .55, .62, .68)], { color: WARM, density: 9, emissive: 2, fill: 2 }); cart.add(beam); cart.position.set(T.S.x, 0, T.S.z); cart.rotation.y = Math.PI / 2;
    { const m = []; for (let i = 0; i < 40; i++) m.push(new THREE.BoxGeometry(.4, .3, .4).rotateY(rnd(0, 3)).rotateX(rnd(-.5, .5)).translate(-10.9 + rnd(-.55, .55), .75 + rnd(0, .6), -58 + rnd(-1.2, 1.2))); add(mesh([box(-11.65, -10.15, 0, .75, -59.5, -56.5)], { color: 0x7c6a5c, density: 7 }), mesh(m, { ramp: 'type', color: 0xc9b98f, density: 5, emissive: .15, fill: .6 })); }
    // Where the cart can end up: the workers' line, the homes, or the main press
    const ends = {}; for (const [k, c] of [['L', GREEN], ['H', WARM], ['P', RED]]) { const z = T[k].z; add(mesh([box(10.4, 11.8, 0, 1.15, z - 1.3, z + 1.3)], { color: k === 'P' ? 0x7a5a52 : STEEL, density: 7 })); ends[k] = add(mesh([box(10.34, 11.86, 1.15, 1.3, z - 1.36, z + 1.36), box(10.3, 10.42, .3, .9, z - .8, z + .8)], { ramp: 'type', color: c, density: 6, emissive: .7, fill: 1.4 })); }
    add(mesh([box(10.8, 11.5, 1.3, 2.1, T.H.z - .5, T.H.z + .5), box(10.6, 11.7, 2.1, 2.3, T.H.z - .7, T.H.z + .7), box(10.7, 11.6, 1.45, 1.6, T.L.z - 1.1, T.L.z + 1.1), cyl(.1, .5, 11.1, 1.5, T.L.z - .8, 8), cyl(.1, .5, 11.1, 1.5, T.L.z + .8, 8)], { ramp: 'wood', color: CREAM, density: 9, emissive: .3 }));
    const jaw = add(mesh([box(10.5, 11.7, 0, .7, T.P.z - 1.1, T.P.z + 1.1), box(10.5, 11.7, -.14, 0, T.P.z - 1.15, T.P.z + 1.15)], { ramp: 'ink', color: RED, density: 6, emissive: .5 })); add(mesh([-1.25, 1.25].map(k => box(10.9, 11.3, 1.2, 3.4, T.P.z + k - .1, T.P.z + k + .1)), { color: 0x7a5a52, density: 8 }));
    // Two gauges by the gate, one for each load
    const tubes = [['L', -4.4, GREEN], ['H', 4.4, WARM]].map(([k, x, c]) => { add(mesh([box(x - .7, x + .7, 0, .5, -70.2, -69.4), box(x - .6, x - .45, .5, 4, -69.9, -69.6), box(x + .45, x + .6, .5, 4, -69.9, -69.6), box(x - .7, x + .7, 4, 4.3, -70, -69.5)], { color: BRASS, density: 9 })); const m = at(add(mesh([box(x - .42, x + .42, 0, 1, -69.85, -69.65)], { ramp: 'type', color: c, density: 6, emissive: 1.6, fill: 2 })), 0, .5, 0); return { k, m, y: .02 }; });
    const cogs = [-1, 1].map(s => { const g = [new THREE.CylinderGeometry(1.7, 1.7, .4, 24).rotateX(Math.PI / 2)]; for (let i = 0; i < 12; i++) g.push(box(-.24, .24, 1.6, 2, -.2, .2).rotateZ(i / 12 * Math.PI * 2)); return at(add(mesh(g, { ramp: 'type', color: BRASS, density: 3, fill: .5 })), s * 3.3, 2.2, -71.4); });

    const power = { left: 1, right: 1 }, tilt = { left: 0, right: 0 }, sup = {}; let went = 0, rush = 0, lids = 0;
    return { update(g, dt, t) {
      const r = g.room % 3, S = r === 1 ? g.sup : null, over = r === 1 && g.told.clear, dim = r === 2 && !g.story.line, flicker = r === 0 && g.told.alarm ? (Math.sin(t * 17) > .1 ? .55 : 1) : 1;
      if (r === 0 && !g.told.alarm) power.left = power.right = damp(power.left, 1, 4, dt);
      for (const k of SIDES) { const down = S ? S[k].down : dim, weak = S && !S[k].down ? .55 + .45 * S[k].hp / FULL : 1, shaky = S && t - (sup[k] ?? -9) < .35 ? .4 : 1; power[k] = damp(power[k], down ? .06 : weak, down ? 5 : 4, dt); if (S && S[k].hit !== sup[`${k}At`]) { sup[`${k}At`] = S[k].hit; if (S[k].hit > 0) sup[k] = t; } glow(windows[k], 1.6 * power[k] * shaky * flicker); windows[k].material.uniforms.uGain.value = .35 + .7 * power[k]; }
      ['w0', 'w1', 'w2'].forEach((k, i) => { const on = r > 0 || g.lit?.includes(i); glow(windows[k], on ? 1.6 * flicker : .02); windows[k].material.uniforms.uGain.value = on ? 1.05 : .25; glow(bulbs[i], on ? 2.4 : .1 + (r === 0 && t % 1.6 < .3 ? .7 : 0)); });
      wash.position.x = Math.sin(t * .9) * .05; wash.position.z = Math.sin(t * 1.3) * .06;
      // S10
      const near = r === 0, slide = near ? g.slide : 1, up = near ? g.up : 0, turn = near && g.hold > 0 && g.near?.id === 'crank'; wheel.rotation.z += dt * (turn ? 7 : near && g.told.wound && slide < 1 ? 9 : 0); glow(wheel, near && !g.told.wound ? 1.1 + Math.sin(t * 5) * .7 : .3);
      lift.position.set(mx, up * up * (3 - 2 * up) * HOME.high - (1 - slide) * .8, mz + (1 - slide * slide * (3 - 2 * slide)) * 6.8); glow(gate, near && g.told.docked && !g.told.up ? .15 : .7); gate.position.y = near && g.told.docked && !g.told.up ? -.7 : 0;
      // S11
      for (const k of SIDES) {
        const s = k === 'left' ? -1 : 1, q = S?.[k], hp = q ? q.hp / FULL : dim ? 0 : 1, gone = q ? q.down : dim, hurt = t - (sup[k] ?? -9) < .3 ? Math.sin(t * 60) * .05 : 0, on = g.brace === k && r === 1;
        tilt[k] = damp(tilt[k], gone ? 1 : 0, gone ? 5 : 9, dt); halves[k].rotation.z = -s * tilt[k] * .15 + hurt * .2; halves[k].position.y = LINE.y - tilt[k] * .2; columns[k].rotation.z = s * tilt[k] * .5 + hurt; columns[k].scale.y = 1 - tilt[k] * .45; strips[k].scale.y = Math.max(hp * 2.2, .02); tint(strips[k], hp > .6 ? TEAL : hp > .35 ? AMBER : RED); glow(strips[k], hp < .4 ? 1.6 + Math.sin(t * 10) : 1.7);
        const a = arms[k]; a.visible = r === 1; glow(a, on ? 1.8 : .05); a.position.y = damp(a.position.y, on ? 0 : -.24, 9, dt); hatches[k].material.uniforms.uEmissive.value = r === 1 && g.coming?.side === k ? 1.6 + Math.sin(t * 22) * 1.2 : r === 1 && !over ? .45 : .12;
      }
      const runs = r === 2 ? g.story.line : r === 1 && over && g.story.line; rush = damp(rush, runs ? 1 : 0, 2, dt); went += rush * dt * 1.4; load.position.x = went % 4.6; load.visible = tilt.left < .05 && tilt.right < .05; for (const b of belts) b.material.uniforms.uScroll.value = runs ? (b === belts[0] ? -1.4 : 1.4) : 0;
      const left = r === 1 ? 1 - g.work : 0; heap.visible = left > .01 && !over; heap.scale.setScalar(.35 + left * .65); heap.rotation.z = Math.sin(t * 13) * .012;
      parts.visible = !(r === 1 && g.captive?.gone > 0); parts.position.x = LINE.parts.x + (r === 1 && g.captive?.grab > .02 && !g.captive.open ? Math.sin(t * 38) * .04 : 0);
      // S12
      if (r === 2) {
        const c = g.cart, path = route(g.sw), end = path[path.length - 1], ok = end === g.want, live = g.full('S12_cart'), color = g.want === null ? GREEN : ok ? GREEN : end === 'P' || end === 'X' ? RED : AMBER;
        for (const id in rails) { const [a, b] = seg[id], i = path.indexOf(a), used = i >= 0 && path[i + 1] === b; tint(rails[id], used ? color : 0x8a9a98); glow(rails[id], used ? (live ? 1.5 : .8) + Math.sin(t * 6 - i * .9) * .5 : .05); }
        for (const k in posts) { const o = posts[k], to = way[k][g.sw[k]], y = yawTo(SWITCH[k].at, to), n = g.near?.id === k; o.a = o.a === null ? g.sw[k] : damp(o.a, g.sw[k], 14, dt); o.arm.rotation.z = lerp(.6, -.6, o.a); o.point.rotation.y = o.point.rotation.y + Math.atan2(Math.sin(y - o.point.rotation.y), Math.cos(y - o.point.rotation.y)) * (1 - Math.exp(-14 * dt)); glow(o.arm, n ? 2.4 : 1.1 + Math.sin(t * 3) * .3); }
        cart.position.set(c.x, c.state === 'go' && live && !c.held ? Math.abs(Math.sin(t * 22)) * .02 : 0, c.z); cart.rotation.y = c.yaw; cargo.visible = c.full; glow(beam, live ? 2 : .2);
        lids = damp(lids, c.state === 'end' && c.to === 'P' && c.t < .7 ? 1 : 0, 20, dt); for (const k in ends) glow(ends[k], k === g.want ? 1.6 + Math.sin(t * 5) : k === 'L' && g.runs || k === 'H' && g.runs > 1 ? 1.5 : .3);
        for (const o of tubes) { o.y = damp(o.y, (o.k === 'L' ? g.runs > 0 : g.runs > 1) ? 3.4 : .3, 3, dt); o.m.scale.y = o.y; } for (const [i, w] of cogs.entries()) w.rotation.z += dt * (g.told.gate && g.t < g.told.gate + 3 ? 1.6 : .12) * (i ? -1 : 1);
      }
      jaw.position.y = 2.5 - lids * 1.2 + (lids < .1 ? Math.sin(t * 1.2) * .1 : 0);
    }, shot(g) {
      const r = g.room % 3, p = g.p; if (g.done) return null;
      if (r === 0) return g.told.docked && !g.told.mine && p.x > 2 ? { back: 1.2, high: 1.12, dx: 1.9, dz: .5 } : { back: 1.12, high: 1.06, dx: 0, dz: 0 };
      if (r === 1) return { back: 1.28, high: 1.2, dx: -p.x * .25, dz: 0 };
      return g.told.gate ? { back: 1.1, high: 1.05, dx: 0, dz: 0 } : { back: 1.42, high: 1.5, dx: 1 - p.x * .6, dz: -(p.z + 57) * .4 };
    } };
  },
};
