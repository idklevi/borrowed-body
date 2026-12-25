// Chapter 1: open decks hung inside a deep factory hall. x is right, and the way forward is -z.
// Decks are rectangles. Everything between them is a drop, and nobody can walk off an edge.
const wall = (x0, x1, z0, z1, h = 1.5, kind = 'wall') => ({ x0, x1, z0, z1, h, kind });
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
  { id: 'S01', from: 10, spawn: { x: -7.8, z: 6.6 } },
  { id: 'S02', from: -16, spawn: { x: 5, z: -17.4 } },
  { id: 'S03', from: -57, spawn: { x: -5, z: -58.6 } },
];
export const SPOTS = { pip: { x: -4.4, z: 5.2 }, lift: { x: -2, z: -78.2 }, ledge: { x: -2, z: -60 }, jam: { x: 4.5, z: -44.4 } };
/** Trays: where you lend a piece. `far` ones can only be reached by a throw. */
export const TRAYS = { S01_shutter: { x: 1.4, z: -8.2 }, S02_catcher: { x: -.4, z: -28.5, far: true }, S03_left: { x: -10.4, z: -66 }, S03_right: { x: 6.4, z: -66 } };
const inside = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
export const deckAt = (x, z) => DECKS.find(d => inside(d, x, z) && !(d.hole && inside(d.hole, x, z)));

const all = [...DECKS, ...DECKS.flatMap(d => d.hole ?? []), BRIDGE, LIFT], cuts = (a, b, lo, hi) => [...new Set([lo, hi, ...all.flatMap(r => [r[a], r[b]])])].sort((p, q) => p - q), XS = cuts('x0', 'x1', -18, 16), ZS = cuts('z0', 'z1', -85, 15);
const moving = (x, z) => inside(BRIDGE, x, z) || inside(LIFT, x, z), mid = (a, i) => (a[i] + a[i + 1]) / 2;
/** The drops, as solid boxes with no height, so you can see and throw over them. */
function drops() {
  const out = []; for (let j = 0; j < ZS.length - 1; j++) for (let i = 0, run = null; i < XS.length; i++) { const x = i < XS.length - 1 ? mid(XS, i) : null, z = mid(ZS, j), empty = x !== null && !deckAt(x, z) && !moving(x, z); if (empty) { run ??= XS[i]; } else if (run !== null) { out.push(wall(run, XS[i], ZS[j], ZS[j + 1], 0, 'drop')); run = null; } }
  return out;
}
/** Every deck edge that needs a railing. dx, dz point out over the drop. */
export function edges() {
  const out = []; for (let j = 0; j < ZS.length - 1; j++) for (let i = 0; i < XS.length - 1; i++) { const x = mid(XS, i), z = mid(ZS, j); if (!deckAt(x, z)) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = i + dx, J = j + dz, nx = mid(XS, X), nz = mid(ZS, J); if (deckAt(nx, nz) || moving(nx, nz)) continue; out.push({ dx, dz, x0: dx > 0 ? XS[i + 1] : XS[i], x1: dx < 0 ? XS[i] : XS[i + 1], z0: dz > 0 ? ZS[j + 1] : ZS[j], z1: dz < 0 ? ZS[j] : ZS[j + 1] }); } }
  return out;
}
export function makeWalls() {
  const doors = [wall(3, 7, -11, -10.5, 1.7, 'shutter'), wall(-7, -3, -51, -50.5, 1.7, 'shutter')], jam = wall(3, 6, GAP.z0 + .2, GAP.z1 - .2, 1.5, 'jam');
  const bridge = { ...BRIDGE, h: 0, kind: 'bridge' }, dock = { ...LIFT, h: 0, kind: 'dock' };
  const boxes = [ ...drops(), ...doors, jam, bridge, dock,
    wall(-12, GAP.x - GAP.half, GAP.z0, GAP.z1), wall(GAP.x + GAP.half, 3, GAP.z0, GAP.z1), wall(6, 10, GAP.z0, GAP.z1),
    wall(-3.2, -1.8, -1.4, -.2, 1.2, 'crate'), wall(7.4, 8.8, 3, 4.4, 1.2, 'crate'), wall(6.6, 8, -23.8, -22.4, 1.2, 'crate'),
    wall(-8, -6.7, -70.6, -69.3, 1.4, 'pillar'), wall(2.7, 4, -70.6, -69.3, 1.4, 'pillar'), wall(-11.6, -10, -61, -59.6, 1.2, 'crate') ];
  return { boxes, doors, jam, bridge, dock };
}
