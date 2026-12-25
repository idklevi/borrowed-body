// Open decks hung inside a deep factory hall. Each chapter has its own layout in the same hall. x is right, and the way forward is -z.
// Decks are rectangles. Everything between them is a drop, and nobody can walk off an edge.
import { NOWHERE, wall } from './kit.js';
import { LATER_LIST } from './chapters/index.js';
export const DECKS = [
  { scene: 0, x0: -10, x1: 10, z0: -10, z1: 10 }, { scene: 0, x0: 3, x1: 7, z0: -16, z1: -10, way: true },
  { scene: 1, x0: -9, x1: 11, z0: -26, z1: -16 }, { scene: 1, x0: -12, x1: 10, z0: -50, z1: -31, hole: { x0: -3.5, x1: 2.5, z0: -41, z1: -36 } }, { scene: 1, x0: -7, x1: -3, z0: -57, z1: -50, way: true },
  { scene: 2, x0: -13, x1: 9, z0: -76, z1: -57 },
];
export const BRIDGE = { x0: -6.2, x1: -2.8, z0: -31, z1: -26 }, LIFT = { x0: -4.2, x1: .2, z0: -80.4, z1: -76 };
export const BELT = { x0: -9.4, x1: -6.2, z0: -8.6, z1: 9.4, v: -1 }, PRESS = { x0: -9.4, x1: -6.2, z0: -8.2, z1: -5.4, every: 3.4, warn: 1.1 };
export const PADDLE = { x: -.5, z: -38.5, long: 6.6, turn: .75, half: .28 };
export const GAP = { x: -8, half: .37, z0: -45.2, z1: -43.6 };   // only a light body fits through
export const ROOMS = [
  { id: 'S01', chapter: 1, from: 10, spawn: { x: -7.8, z: 6.6 } },
  { id: 'S02', chapter: 1, from: -16, spawn: { x: 5, z: -17.4 } },
  { id: 'S03', chapter: 1, from: -57, spawn: { x: -5, z: -58.6 } },
  { id: 'S04', chapter: 2, from: 14, spawn: { x: 0, z: 8 } },
  { id: 'S05', chapter: 2, from: -18, spawn: { x: 8, z: -19.6 } },
  { id: 'S06', chapter: 2, from: -58, spawn: { x: -8, z: -59.6 } },
  ...LATER_LIST.flatMap(c => c.rooms),
];
export const SPOTS = { pip: { x: -4.4, z: 5.2 }, lift: { x: -2, z: -78.2 }, ledge: { x: -2, z: -60 }, jam: { x: 4.5, z: -44.4 },
  cages: { S04: { x: 0, z: -3.5 }, S06: { x: -2, z: -71 } }, bin: { x: 7.2, z: -59.6 }, vent: { x: -9, z: -82 } };
/** Trays: where you lend a piece. `far` ones can only be reached by a throw. */
export const TRAYS = { S01_shutter: { x: 1.4, z: -8.2 }, S02_catcher: { x: -.4, z: -28.5, far: true }, S03_left: { x: -10.4, z: -66 }, S03_right: { x: 6.4, z: -66 }, S05_bridge: { x: -7, z: -30 }, S06_shelf: { x: 3, z: -65 }, ...Object.assign({}, ...LATER_LIST.map(c => c.trays)) };
// Chapter 2
export const DECKS2 = [
  { scene: 0, x0: -12, x1: 12, z0: -10, z1: 10 }, { scene: 0, x0: 6, x1: 10, z0: -18, z1: -10, way: true },
  { scene: 1, x0: -12, x1: 12, z0: -36, z1: -18 }, { scene: 1, x0: -12, x1: 12, z0: -50, z1: -42 }, { scene: 1, x0: -10, x1: -6, z0: -58, z1: -50, way: true },
  { scene: 2, x0: -13, x1: 9, z0: -76, z1: -58 }, { scene: 2, x0: -11, x1: -7, z0: -84, z1: -76, way: true },
];
export const BRIDGE2 = { x0: -2, x1: 2, z0: -42, z1: -36 }, LIFT2 = { x0: -2.2, x1: 2.2, z0: 10, z1: 14.4 };
export const LANES = [{ x0: -12, x1: -9.4, z0: -36, z1: -18, v: -1.9 }, { x0: 9.4, x1: 12, z0: -36, z1: -18, v: 1.9 }];   // the splitting line: one lane runs on, one runs back
export const NOOK = { x: 7.2, half: .37, z0: -62.6, z1: -61.6 };   // the way into the spare-metal store. Only a light body fits
const cab = (x, z, w = 1.4, l = 3.6) => wall(x - w / 2, x + w / 2, z - l / 2, z + l / 2, 1.3, 'cabinet'), cage = c => wall(c.x - .75, c.x + .75, c.z - .75, c.z + .75, 1.4, 'cage');

const PLANS = {
  1: { decks: DECKS, bridge: BRIDGE, dock: LIFT, belts: [{ ...BELT, room: 0 }], build() {
    const doors = [wall(3, 7, -11, -10.5, 1.7, 'shutter'), wall(-7, -3, -51, -50.5, 1.7, 'shutter')], jam = wall(3, 6, GAP.z0 + .2, GAP.z1 - .2, 1.5, 'jam');
    return { doors, jam, boxes: [jam,
      wall(-12, GAP.x - GAP.half, GAP.z0, GAP.z1), wall(GAP.x + GAP.half, 3, GAP.z0, GAP.z1), wall(6, 10, GAP.z0, GAP.z1),
      wall(-3.2, -1.8, -1.4, -.2, 1.2, 'crate'), wall(7.4, 8.8, 3, 4.4, 1.2, 'crate'), wall(6.6, 8, -23.8, -22.4, 1.2, 'crate'),
      wall(-8, -6.7, -70.6, -69.3, 1.4, 'pillar'), wall(2.7, 4, -70.6, -69.3, 1.4, 'pillar'), wall(-11.6, -10, -61, -59.6, 1.2, 'crate')] };
  } },
  2: { decks: DECKS2, bridge: { ...BRIDGE2 }, dock: LIFT2, belts: LANES.map(b => ({ ...b, room: 4 })), build() {
    const doors = [wall(6, 10, -11, -10.5, 1.7, 'shutter'), wall(-10, -6, -51, -50.5, 1.7, 'shutter'), wall(-11, -7, -77, -76.5, 1.7, 'shutter')];
    return { doors, jam: { open: true }, boxes: [
      cab(-6.5, -2), cab(6.5, -2), cab(-6.6, 5, 3.6, 1.4), cab(6.6, 5, 3.6, 1.4), cage(SPOTS.cages.S04),
      cab(0, -28, 4.2, 1.2), cab(5.6, -32.4, 1.4, 3), cab(5, -46.6, 3.4, 1.2),
      wall(4.6, 5.4, NOOK.z0, -58, 1.1), wall(5.4, NOOK.x - NOOK.half, NOOK.z0, NOOK.z1, 1.1), wall(NOOK.x + NOOK.half, 9, NOOK.z0, NOOK.z1, 1.1),
      cab(-10.6, -66, 1.4, 3.4), cab(5.6, -71.4, 1.4, 3), cage(SPOTS.cages.S06)] };
  } },
  ...Object.fromEntries(LATER_LIST.map(c => [c.chapter, c.plan])),
};
const inside = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1, layouts = {};
/** The fixed shape of a chapter: where the decks are, where the drops are, and which edges need a railing. */
export function layout(chapter) {
  if (layouts[chapter]) return layouts[chapter]; const { decks, bridge = NOWHERE, dock = NOWHERE, spans = {}, belts = [] } = PLANS[chapter], moves = { bridge, dock, ...spans }, over = Object.values(moves).filter(b => b !== NOWHERE), all = [...decks, ...decks.flatMap(d => d.hole ?? []), ...over], far = (k, f, pad, or) => chapter < 3 ? or : f(or, ...all.map(r => r[k] + pad)), cuts = (a, b, lo, hi) => [...new Set([lo, hi, ...all.flatMap(r => [r[a], r[b]])])].sort((p, q) => p - q), XS = cuts('x0', 'x1', far('x0', Math.min, -6, -18), far('x1', Math.max, 6, 17)), ZS = cuts('z0', 'z1', far('z0', Math.min, -6, -88), far('z1', Math.max, 6, 18));
  const deckAt = (x, z) => decks.find(d => inside(d, x, z) && !(d.hole && inside(d.hole, x, z))), moving = (x, z) => over.some(b => inside(b, x, z)), mid = (a, i) => (a[i] + a[i + 1]) / 2, drops = [], edges = [];
  for (let j = 0; j < ZS.length - 1; j++) {
    for (let i = 0, run = null; i < XS.length; i++) { const x = i < XS.length - 1 ? mid(XS, i) : null, z = mid(ZS, j), empty = x !== null && !deckAt(x, z) && !moving(x, z); if (empty) run ??= XS[i]; else if (run !== null) { drops.push(wall(run, XS[i], ZS[j], ZS[j + 1], 0, 'drop')); run = null; } }
    for (let i = 0; i < XS.length - 1; i++) { if (!deckAt(mid(XS, i), mid(ZS, j))) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = mid(XS, i + dx), nz = mid(ZS, j + dz); if (deckAt(nx, nz) || moving(nx, nz)) continue; edges.push({ dx, dz, x0: dx > 0 ? XS[i + 1] : XS[i], x1: dx < 0 ? XS[i] : XS[i + 1], z0: dz > 0 ? ZS[j + 1] : ZS[j], z1: dz < 0 ? ZS[j] : ZS[j + 1] }); } }                       // dx, dz point out over the drop
  }
  return layouts[chapter] = { ...PLANS[chapter], belts, bridge, dock, spans: moves, chapter, deckAt, drops, edges };
}
export const deckAt = (x, z, chapter = 1) => layout(chapter).deckAt(x, z);
/** A fresh set of solid boxes. The drops have no height, so you can see and throw over them. */
export function makeWalls(chapter = 1) {
  const L = layout(chapter), { doors = [], jam = { open: true }, boxes = [] } = L.build(), spans = Object.fromEntries(Object.entries(L.spans).map(([id, b]) => [id, { ...b, h: 0, kind: id === 'bridge' || id === 'dock' ? id : 'span' }]));
  return { layout: L, boxes: [...L.drops, ...doors, ...Object.values(spans), ...boxes], doors, jam, spans, bridge: spans.bridge, dock: spans.dock };
}
