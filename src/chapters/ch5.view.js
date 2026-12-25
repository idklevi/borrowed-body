// How Chapter 5 looks: parchment and ink, blue-grey iron, cyan for Mara's work, rust orange for the scrap chute.
import * as THREE from 'three';
import { DEEP, GREEN, box, cyl, damp, glow, mesh, rnd, tint } from '../shapes.js';
import { BIN, CAGE, CLAMP, HOPPER, JAWS, KIT_RAIL, NICHE, SPARE_RAIL, STORES, WEDGES, along } from './ch5.js';

const CYAN = 0x6fd6e6, RUST = 0xe8743a, PAPER = 0xe8dcc0, INK = 0x4a5668, IRON = 0x7d93a6, WOOD = 0x8f6a48, BRASS = 0xd9b36a;
const ring = (r, tube, x, y, z, axis = 'z', n = 28) => { const g = new THREE.TorusGeometry(r, tube, 8, n); if (axis === 'x') g.rotateY(Math.PI / 2); if (axis === 'y') g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
const roll = (r, l, x, y, z, axis = 'x', n = 18) => { const g = new THREE.CylinderGeometry(r, r, l, n); return (axis === 'x' ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2)).translate(x, y, z); };
/** A gear standing on its edge, facing z. */
const gear = (r, w, x, y, z) => { const out = [roll(r, w, x, y, z, 'z', 28)], n = Math.round(r * 7); for (let i = 0; i < n; i++) out.push(box(-.13 * r, .13 * r, r - .05, r + .2 * r, -w / 2, w / 2).rotateZ(i / n * Math.PI * 2).translate(x, y, z)); return out; };
const heap = (n, w, l, y, x = 0, z = 0) => Array.from({ length: n }, () => new THREE.BoxGeometry(.2, .2, .2).rotateY(rnd(0, 3)).rotateX(rnd(-.4, .4)).translate(x + rnd(-w, w), y + rnd(0, .2), z + rnd(-l, l)));

/** Two rails on sleepers, for every line at once. */
function tracks(add, ...rails) {
  const iron = [], ties = []; for (const { a, b, l } of rails.flatMap(r => r.legs)) { const flatways = Math.abs(b.x - a.x) > Math.abs(b.z - a.z), x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z); for (const s of [-.45, .45]) iron.push(flatways ? box(x0 - .45, x1 + .45, 0, .07, a.z + s - .05, a.z + s + .05) : box(a.x + s - .05, a.x + s + .05, 0, .07, z0 - .45, z1 + .45)); for (let k = .3; k < l; k += .8) ties.push(flatways ? box(x0 + k - .13, x0 + k + .13, 0, .03, a.z - .7, a.z + .7) : box(a.x - .7, a.x + .7, 0, .03, z0 + k - .13, z0 + k + .13)); }
  add(mesh(iron, { ramp: 'rim', color: 0xc4d2dc, density: 10, fill: 1, emissive: .25 }), mesh(ties, { ramp: 'wood', color: WOOD, density: 7, fill: .7 }));
}
/** A place to give a piece of yourself for good. Filled chevrons pointing down into a slot: nothing like the open ring of a tray. */
function store(add, S) {
  add(mesh([box(S.x - .8, S.x + .8, 0, .5, S.z - .7, S.z + .7), box(S.x - .8, S.x + .8, .5, 1.15, S.z - .7, S.z - .45)], { ramp: 'ink', color: 0x8a6f58, density: 6 })); const marks = []; for (const y of [.12, .34]) for (const s of [-1, 1]) marks.push(box(-.36, .36, -.07, .07, 0, .05).rotateZ(s * -.5).translate(S.x + s * -.3, y + .06, S.z + .7));
  for (const z of [-.15, .3]) for (const s of [-1, 1]) marks.push(box(-.36, .36, 0, .04, -.08, .08).rotateY(s * .5).translate(S.x + s * -.3, .5, S.z + z)); return add(mesh(marks, { ramp: 'shout', color: RUST, density: 7, emissive: .8, fill: 1.4 }));
}

export default {
  floor: [0x94815f, 0x5f7386, 0xa8966f], light: [0xffd9a0, 0xa9dff0, 0xffe0b0], air: [.015, .014, .015], sky: [[.80, .38, .15], [.36, .43, .52]], bridgeRoom: 9, wood: { wood: 0x6f5a48, front: 0xb99468, top: 0xefe4c8 },
  arrows: [[6, -7], [6, -10.6], [6, -12.8], [4, -31], [4, -34.4], [4, -36.6], [0, -51], [0, -55], [0, -58], [0, -69.4], [0, -73]],
  lamps: [[0, -9.4, 9.4], [0, 4.6, 9.4], [0, 13.4, 7.4], [0, 13.4, -.4], [0, -15.4, .4], [0, -9.4, -7.4], [0, 2, -7.4], [1, 9.4, -14.6], [1, -3, -14.6], [1, -11.4, -14.6], [1, 11.4, -23], [1, 11.4, -31.4], [1, -3.6, -31.4], [1, -16.4, -23.6], [1, -16.4, -30.4], [2, -10.4, -38.6], [2, 10.4, -38.6], [2, -10.4, -48], [2, 15.4, -42.6], [2, 15.4, -48.4], [2, 4.4, -51.4], [2, -7.4, -60.6], [2, 7.4, -60.6], [2, -7.4, -69.4], [2, 7.4, -69.4]],
  glows: [[12.4, 1.9, 4.4], [HOPPER.x, 1.8, HOPPER.z], [13, 1.6, -19], [-14.6, 2, -27], [-3.2, 1.6, -23.4], [CAGE.x, 2.2, -45], [BIN.x, 1.8, BIN.z], [0, 2, -56], [0, 2.4, -66], [0, 2.4, -74]],
  wires: [['S14_clamp', { x: -4.9, z: -22.9 }], ['S15_door', { x: 2.7, z: -52.4 }], ['S15_door', { x: 10.9, z: -48.4 }]],
  on: {
    kitsafe: (e, fx) => { fx.sound.play('toll'); fx.sound.play('ready'); fx.tell('[#] The repair kit is safe', 3.5); fx.shake(.4); fx.spray('type', { ...e.at, y: 1 }, { n: 160, color: CYAN, up: 6, wide: 1.6, spread: 2.4 }); },
    gave: (e, fx) => { fx.gift({ ...e.from, y: .8 }, { ...e.at, y: .6 }); fx.tell(`Given for good. Set aside for repairs: ${e.have} of 6`, 3); },
    quiet: (e, fx) => { fx.sound.play('ready'); },
  },
  decor({ add, by, props }) {
    const group = (...m) => { const g = add(new THREE.Group()); g.add(...m); return g; };
    // ───────── S13: the workshop ─────────
    tracks(add, SPARE_RAIL, KIT_RAIL);
    const wedges = WEDGES.map(w => { const g = group(mesh([box(-.6, .6, 0, 1.1, -.65, .65), box(-.35, .75, .9, 1.35, -.4, .5).rotateZ(.2)], { ramp: 'type', color: 0xb98f62, density: 3, fill: .5 }), mesh([box(-.5, .5, .3, .36, .66, .7).rotateZ(.5), box(-.4, .4, .5, .56, .66, .7).rotateZ(-.7), box(-.66, .66, 0, .1, -.7, .7)], { ramp: 'rim', color: RUST, density: 8, emissive: 1, fill: 1 })); g.position.set(w.x, 0, w.z); return g; });
    const skip = group(mesh([box(-.7, .7, .25, .95, -.5, .5), box(-.78, .78, .9, 1.0, -.58, .58)], { ramp: 'type', color: 0xb99a6a, density: 3, fill: .5 }), mesh([-.42, .42].flatMap(x => [-.5, .5].map(z => roll(.2, .12, x, .24, z, 'z'))), { color: IRON, density: 12 })), load = mesh(heap(26, .5, .32, 1), { ramp: 'type', color: 0xe6d6a0, density: 5, emissive: .4, fill: .6 }); skip.add(load);
    add(mesh([box(HOPPER.x - .8, HOPPER.x + .8, 0, .9, -4, -2), box(HOPPER.x - .95, HOPPER.x + .95, .9, 1.1, -4.15, -1.85)], { color: IRON, density: 7 })); const mouth = add(mesh([box(HOPPER.x - .6, HOPPER.x + .6, 1.1, 1.14, -3.7, -2.3), ...[-1, 1].map(s => box(HOPPER.x - .82, HOPPER.x - .78, .4, .5, -3 + s * .5 - .3, -3 + s * .5 + .3))], { ramp: 'rim', color: CYAN, density: 7, emissive: .6, fill: 1 }));
    // Mara's bench, with a vice, a lamp, tools and half-mended things
    { const b = by('bench')[0], tools = [], legs = [], brass = []; for (const x of [b.x0 + .1, b.x1 - .1]) for (const z of [b.z0 + .1, 5.2, b.z1 - .1]) legs.push(box(x - .1, x + .1, 0, .82, z - .1, z + .1)); legs.push(box(b.x0, b.x1, .82, .95, b.z0, b.z1), box(b.x0 + .1, b.x1 - .1, .25, .32, b.z0, b.z1)); for (let i = 0; i < 9; i++) tools.push(box(-.04, .04, 0, .06, -.28, .28).rotateY(rnd(-1, 1)).translate(12.8 + rnd(-.4, .4), .95, 3.5 + i * .4)); tools.push(box(12.5, 12.9, .95, 1.3, 6.4, 6.8), box(12.4, 13, 1.1, 1.22, 6.5, 6.7), roll(.05, .8, 12.5, 1.15, 6.6), ...gear(.32, .1, 13.1, 1.3, 4.2)); brass.push(cyl(.05, .9, 13.3, 1.4, 5.4), new THREE.ConeGeometry(.28, .3, 14).rotateZ(.5).translate(13.05, 1.85, 5.4));
      add(mesh(legs, { ramp: 'wood', color: WOOD, density: 7 }), mesh(tools, { color: 0xc4d2dc, density: 12, emissive: .15 }), mesh(brass, { color: BRASS, density: 10, emissive: .9, fill: 1.2 })); }
    // Three bins on the far rail say where spare metal comes from, and six bars say how much there is
    const board = [], sign = ['RC01', 'RC02', 'RC03'].map((id, i) => { const x = -7.6 + i * 2; board.push(box(x - .7, x + .7, .3, .75, -8.5, -8.05), box(x - .06, x + .06, -.3, .4, -8.4, -8.2)); return { id, m: add(mesh([box(x - .55, x + .55, .42, .58, -8.05, -8.0), ...heap(9, .45, .14, .8, x, -8.28)], { ramp: 'type', color: CYAN, density: 5, emissive: .3, fill: 1 })) }; });
    const pips = Array.from({ length: 6 }, (_, i) => add(mesh([box(-8.2 + i * .92, -7.6 + i * .92, 1.0, 1.24, -8.4, -8.2)], { ramp: 'type', color: 0xe6d6a0, density: 6, emissive: .1, fill: 1 }))); add(mesh([...board, box(-8.4, -2.9, .92, 1.0, -8.42, -8.2)], { color: IRON, density: 8 }));
    // Composing sticks, a paper line and old presses, hung below and beside the decks where they never cover the fight
    const spin = [], wheel = (x, y, z, r, v, color = BRASS) => { const g = group(mesh([ring(r, r * .09, 0, 0, 0), roll(r * .16, .7, 0, 0, 0, 'z'), ...[0, 1, 2, 3].map(i => box(-r, r, -.09, .09, -.09, .09).rotateZ(i * Math.PI / 4))], { ramp: 'type', color, density: 4, fill: .5 })); g.position.set(x, y, z); spin.push([g, v]); };
    { const press = [], plate = [], hot = [], sheets = []; for (const [x, z] of [[-6, -11], [-17.5, 7], [17.8, -6], [-19, -17], [18.5, -28], [-17.5, -40], [18.5, -56], [-14, -58]]) { press.push(box(x - 2, x - 1.5, -7, .4, z - 1.2, z + 1.2), box(x + 1.5, x + 2, -7, .4, z - 1.2, z + 1.2), box(x - 2.3, x + 2.3, -.2, .5, z - 1.3, z + 1.3), box(x - 2.2, x + 2.2, -7.4, -6.6, z - 1.6, z + 1.6), roll(.7, 3, x, -2.2, z), roll(.45, 3, x, -3.7, z + .3), box(x - .3, x + .3, DEEP, -7, z - .3, z + .3)); plate.push(box(x - 1.3, x + 1.3, -5.2, -4.6, z - 1, z + 1)); hot.push(box(x - 1.3, x + 1.3, -4.6, -4.5, z - .9, z + .9)); if (spin.length < 4) wheel(x + (x < 0 ? 2.6 : -2.6), -2.4, z + 1.5, 1.7, x < 0 ? .7 : -.7); }
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 8 - i * 2.9; sheets.push(box(-.7, .7, -.95, 0, -.02, .02).rotateY(rnd(-.4, .4)).translate(s * (18.6 + rnd(0, 2)), 3 + Math.sin(i) * .4, z)); }
      add(mesh(press, { color: INK, density: 4 }), mesh(plate, { ramp: 'type', color: 0xb99a6a, density: 3, fill: .5 }), mesh(hot, { ramp: 'ink', color: RUST, density: 5, emissive: 1.1, fill: 1.4 }), mesh(sheets, { ramp: 'song', color: PAPER, density: 5, emissive: .35, fill: 1 })); }

    // ───────── S14: the kit line ─────────
    const chute = [box(12.1, 17, -1.2, -.9, -21, -17), box(12.1, 17.4, -.9, 1.3, -21.3, -20.9), box(12.1, 17.4, -.9, 1.3, -17.1, -16.7), box(17, 17.4, -8, 3.2, -21.3, -16.7)], teeth = [0, 1].map(i => { const g = [roll(.5, 3.6, 0, 0, 0, 'z')]; for (let k = 0; k < 8; k++) for (const z of [-1.4, -.5, .4, 1.3]) g.push(box(-.12, .12, .45, .85, z - .16, z + .16).rotateZ(k * Math.PI / 4 + z)); const m = add(mesh(g, { ramp: 'shout', color: RUST, density: 5, emissive: .7, fill: 1 })); m.position.set(14.2 + i * 1.7, -.75, -19); return m; });
    add(mesh(chute, { color: IRON, density: 6 }), mesh([box(12.2, 17, 1.3, 1.45, -21.35, -20.85), box(12.2, 17, 1.3, 1.45, -17.15, -16.65), ...[0, 1, 2].flatMap(i => [-1, 1].map(s => box(-.5, .5, 0, .015, -.12, .12).rotateY(s * .9).translate(8.6 + i * 1.1, 0, -19 + s * 1.15)))], { ramp: 'shout', color: RUST, density: 5, emissive: .9, fill: 1.3 }));
    // Clamp one: a plate to the front, and its workings bare on the rail side
    const plated = group(mesh([box(-.95, .95, .05, 1.45, .56, .74), box(-.95, -.78, .05, 1.45, 0, .7), box(.78, .95, .05, 1.45, 0, .7)], { color: 0xaebfcc, density: 6 }), mesh([box(-.9, .9, .2, .3, .74, .78), box(-.9, .9, 1.2, 1.3, .74, .78)], { ramp: 'rim', color: RUST, density: 8, emissive: .7, fill: 1 })), arm = mesh([box(-.16, .16, .5, .75, -2.1, -.5), box(-.75, .75, .3, .95, -2.2, -1.9), box(-.75, .75, .3, .95, -.95, -.7)], { color: 0xaebfcc, density: 9 }), works = mesh([...gear(.38, .16, -.32, .8, -.62), ...gear(.26, .16, .36, .62, -.62)], { ramp: 'rim', color: CYAN, density: 8, emissive: 1.2, fill: 1 }); plated.add(arm, works); plated.position.set(CLAMP.x, 0, CLAMP.z);
    // Clamp two: jaws that need two pieces in the tray to stay open
    add(mesh(by('jaw').flatMap(b => [box(b.x0, b.x1, 0, 1.2, b.z0, b.z1), box(b.x0 - .08, b.x1 + .08, 1.2, 1.34, b.z0 - .08, b.z1 + .08)]), { color: IRON, density: 7 })); const jaws = [-1, 1].map(s => { const g = group(mesh([box(s > 0 ? .05 : -1.3, s > 0 ? 1.3 : -.05, .35, .85, -.35, .35)], { color: 0xaebfcc, density: 8 }), mesh([-.24, 0, .24].map(z => box(s * .12 - .08, s * .12 + .08, .4, .8, z - .07, z + .07)), { ramp: 'rim', color: RUST, density: 8, emissive: 1, fill: 1 })); g.position.set(JAWS.x, 0, JAWS.z); return { g, s }; });
    // The cart: a tool chest on wheels with the kit on top, and a mark that floats over it so you never lose it
    const cart = group(mesh([box(-.62, .62, .3, .85, -.85, .85), box(-.68, .68, .82, .94, -.92, .92)], { ramp: 'wood', color: 0x5f98a6, density: 7, gain: 1.2 }), mesh([[-.5, -.6], [.5, -.6], [-.5, .6], [.5, .6]].map(([x, z]) => roll(.22, .12, x, .25, z)), { color: BRASS, density: 11 }), mesh([box(-.08, .08, .98, 1.1, -.5, .45), ring(.2, .07, 0, 1.04, .62, 'y', 14), ring(.17, .06, 0, 1.04, -.62, 'y', 14), ...gear(.24, .14, .34, 1.2, .1), box(-.5, -.24, .94, 1.3, -.3, .3)], { color: CYAN, density: 9, emissive: 1.3, fill: 1.2 }));
    const flag = add(mesh([-1, 1].map(s => box(-.3, .3, -.07, .07, -.06, .06).rotateZ(s * -.75).translate(s * .2, 0, 0)), { ramp: 'rim', color: CYAN, density: 8, emissive: 1.8, fill: 1.6 }));
    // Mara's bay
    { const e = KIT_RAIL.pts.at(-1), mark = []; for (const [x0, x1, z0, z1] of [[-16.4, -12.6, -28.6, -28.4], [-16.4, -12.6, -25.6, -25.4], [-16.4, -16.2, -28.6, -25.4]]) mark.push(box(x0, x1, 0, .03, z0, z1)); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) mark.push(box(-.4, .4, 0, .02, -.08, .08).rotateY(s * .75).translate(-10.2 + i * -.8, 0, -27 + s * .25)); add(mesh(mark, { ramp: 'rim', color: CYAN, density: 6, emissive: 1, fill: 1 }), mesh([box(-16.6, -16.3, 0, 2.4, -28.8, -28.5), box(-16.6, -16.3, 0, 2.4, -25.5, -25.2), box(-16.7, -16.2, 2.4, 2.7, -28.9, -25.1), roll(.3, .3, -16.4, 2.1, e.z)], { color: BRASS, density: 7, emissive: .2 })); }

    // ───────── S15: the last stockroom ─────────
    const held = props.cage(add, CAGE), { metal, lid } = props.bin(add, BIN);
    const grille = group(mesh([...Array.from({ length: 15 }, (_, i) => box(11.1, 11.2, 0, 1.5, NICHE.z0 + .2 + i * .47, NICHE.z0 + .28 + i * .47)), box(11.05, 11.25, .1, .2, NICHE.z0, NICHE.z1), box(11.05, 11.25, 1.35, 1.5, NICHE.z0, NICHE.z1)], { color: 0xaebfcc, density: 10, cut: false })); add(mesh([NICHE.z0 - .1, NICHE.z1 + .1].map(z => box(10.95, 11.35, 0, 1.75, z - .15, z + .15)), { color: BRASS, density: 8 }));
    const stores = Object.values(STORES).map(S => store(add, S));
    // Racks of type bins, tall on both sides and well clear of the deck
    { const frame = [], bins = [], full = []; for (const s of [-1, 1]) for (let z = -36; z > -76; z -= 5) { const x = s * 19.5; frame.push(box(x - 1.1, x - .9, -9, 6.5, z - 2.3, z - 2.1), box(x + .9, x + 1.1, -9, 6.5, z - 2.3, z - 2.1)); for (let y = -8; y < 6; y += 2) { frame.push(box(x - 1.1, x + 1.1, y - .12, y, z - 2.3, z + 2.3)); for (let k = -1.6; k < 2; k += 1.1) if (rnd() > .2) (rnd() > .3 ? bins : full).push(box(x - .8, x + .8, y, y + rnd(.7, 1.2), z + k - .45, z + k + .45)); } }
      add(mesh(frame, { ramp: 'wood', color: WOOD, density: 5 }), mesh(bins, { ramp: 'type', color: 0xa88b62, density: 3, fill: .5 }), mesh(full, { ramp: 'type', color: 0xe6d6a0, density: 3.4, fill: .7, emissive: .35 })); }
    // The landing: blankets, a stove, paper lanterns, and daylight past the last door
    { const cloth = [], soft = [], warm = []; for (const [x, z, a] of [[-5.4, -66.2, .3], [5.6, -67.6, -.5]]) { cloth.push(box(-1.5, 1.5, 0, .05, -1.1, 1.1).rotateY(a).translate(x, 0, z)); soft.push(box(-.4, .4, .05, .3, -.3, .3).rotateY(a + .4).translate(x + 1, 0, z - .4)); } for (let i = 0; i < 9; i++) warm.push(new THREE.SphereGeometry(.2, 12, 9).scale(1, 1.25, 1).translate(-7.4 + i * 1.85, 3.1 - Math.sin(i / 8 * Math.PI) * .5, -69.8)); soft.push(...[-7.6, 7.6].map(x => box(x - .07, x + .07, 0, 3.4, -69.9, -69.75)), box(-4.6, -3.8, 0, .5, -68.6, -67.8));
      add(mesh(cloth, { ramp: 'cloth', color: 0x9a6f86, density: 5, fill: 1, emissive: .1 }), mesh(soft, { ramp: 'cloth', color: PAPER, density: 6, fill: .8 }), mesh(warm, { ramp: 'cloth', color: 0xffc878, density: 7, emissive: 1.7, fill: 2 })); }
    const dawn = add(mesh([box(-2.5, 2.5, 0, 3.6, -76.3, -76.2)], { ramp: 'cloth', color: 0xffe2b8, density: 4, emissive: 1.4, fill: 2 })); add(mesh([box(-3.1, -2.5, -.2, 4.2, -76.5, -75.9), box(2.5, 3.1, -.2, 4.2, -76.5, -75.9), box(-3.1, 3.1, 3.6, 4.3, -76.5, -75.9)], { color: IRON, density: 7 }));

    let bite = 1, lift = 0, sunk = 0; const at = o => { cart.position.set(o.x, 0, o.z); cart.rotation.y = o.yaw; };
    return { cage: () => held.y,
      update(g, dt, t) {
        const r = g.room, k = g.cart, L = g.ledger, have = id => !!L.sources[id], near = (a, b, v) => damp(a, b, v, dt); for (const [w, v] of spin) w.rotation.z = t * v; teeth.forEach((m, i) => { m.rotation.z = t * (i ? 1.6 : -1.6); });
        // S13
        wedges.forEach((m, i) => { const w = r === 12 && g.wedges?.[i]; m.visible = !!w && !w.broken; if (w) m.position.x = WEDGES[i].x + (g.t - w.hit < .15 ? Math.sin(t * 90) * .06 : 0); });
        const s = r === 12 ? k.at : along(SPARE_RAIL, SPARE_RAIL.len); skip.position.set(s.x, r === 12 && k.speed > .2 ? Math.abs(Math.sin(t * 16)) * .03 : 0, s.z); load.visible = !have('RC02'); glow(mouth, r === 12 && g.told.docked && !have('RC02') ? 1.4 + Math.sin(t * 6) * .8 : .5);
        for (const o of sign) { tint(o.m, have(o.id) ? CYAN : 0x6c6458); glow(o.m, have(o.id) ? 1.3 : .12); } pips.forEach((m, i) => glow(m, i < L.reserve ? 1.5 : .04)); for (const m of stores) glow(m, L.reserve >= 6 ? .1 : .7 + Math.sin(t * 2.4) * .25);
        // S14
        const C = g.clamp, live = r === 13, broken = r > 13 || live && C.broken; plated.position.x = CLAMP.x + (live && g.t - C.hit < .14 ? Math.sin(t * 90) * .05 : 0); arm.rotation.x = near(arm.rotation.x, broken ? -1.1 : 0, 6); arm.position.y = near(arm.position.y, broken ? -.2 : 0, 6); works.visible = !broken; glow(works, live && C.open ? 1.6 + Math.sin(t * 9) * .9 : .5);
        bite = near(bite, r > 13 || live && (g.full('S14_clamp') || k.passed) ? 0 : 1, 9); for (const j of jaws) j.g.position.x = JAWS.x + j.s * (1 - bite) * 1.15;
        const home = along(KIT_RAIL, KIT_RAIL.len), q = live ? k.at : r > 13 ? home : along(KIT_RAIL, 6.6), lost = live && g.captive.gone > 0; sunk = lost ? sunk + dt * 6 * (k.now < .5 ? 1 : 0) : 0; at(q); cart.position.y = -sunk + (live && Math.abs(k.speed ?? 0) > .2 ? Math.abs(Math.sin(t * 15)) * .03 : 0); if (lost) { cart.position.x += Math.min(sunk, 2.2); cart.rotation.z = -sunk * .3; } else cart.rotation.z = 0; cart.visible = r > 12 && r < 14;
        flag.visible = live && !lost; flag.position.set(q.x, 2.1 + Math.sin(t * 3) * .12, q.z); tint(flag, k?.stuck === 'dragged' ? 0xb48cff : k?.stuck && k.stuck !== 'plate' ? RUST : CYAN);
        // S15
        const c = r === 14 ? g.captive : null; held.a = near(held.a, c?.open ? 2.2 : 0, 7); held.door.rotation.y = -held.a; glow(held.latch, c && !c.open ? 1.6 + Math.sin(t * 5) * .8 : .4); lift = near(lift, g.boxes.find(b => b.kind === 'grille').open ? 1 : 0, 7); grille.position.y = lift * -1.42;
        const took = have('RC03'); metal.visible = !took; glow(lid, took ? .1 : .5 + Math.sin(t * 3) * .3); lid.position.y = took ? 0 : .22; tint(dawn, r === 14 && g.told.exit ? 0xffe2b8 : GREEN); glow(dawn, r === 14 && g.told.exit ? 1.8 + Math.sin(t * 1.4) * .2 : .5);
      },
      shot(g) {
        if (g.done) return null; if (g.room === 13) return g.t < 2.6 ? { back: 1.25, high: 1.05, dx: 2.4, dz: -1.5 } : g.captive.open ? null : { back: 1.14, high: 1.1, dx: Math.max(Math.min((g.cart.at.x - g.p.x) * .18, 2), -2) };
        return g.room === 14 && g.told.quiet && !g.told.exit ? { back: .86, high: .82, dz: -1 } : null;
      } };
  },
};
