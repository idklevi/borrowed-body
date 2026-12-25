// Everyone you meet: colours, sizes, how many units of type they are made of, and what they wear.
// wear is a list of small pictures made of blocks. dress() in creature.js reads it. Sizes are in blocks, u is height up the trunk (0..1), a is the angle around it (0 is the front).
//   paint [u0, u1, a0, a1] or limb [parts]: recolours blocks that are already there
//   art [rows] or word, on [u, a, out]: fixed to the trunk's skin. from [x, y, z]: a share of the trunk’s width, height and depth (y 0 is the top). at [x, y, z]: moved by blocks. part: another bone (haL, haR: hands. staff: held upright)
//   ring [blocks, radius, from, to]: blocks in a circle. turn: angles. glow: gives light. deep: layers
const BRASS = 0xe0a83e, HIDE = 0x9a6238, CREAM = 0xf0e3c4, STEEL = 0x8496a6, AMBER = 0xffa62e, FLAT = [-Math.PI / 2, 0, 0], ALL = [-4, 4], SQUARE = { sides: 4, arc: Math.PI * 2, r: .92, thick: .2 }, CLOSED = { arc: Math.PI * 2 };
const pair = f => [-1, 1].map(f);

const WEAR = {
  tick: [{ paint: [.86, 1.2, ...ALL], ink: 0xf3d8bd }, ...pair(s => ({ art: ['XX', 'XX'], deep: 2, size: .8, from: [s * .78, 0, 0], at: [0, 1.5, 0], ink: 0xffc070 })), { art: ['X'], at: [0, 1.7, 0], size: .7, ink: 0xffc070 }],
  nim: [],
  dot: [{ art: ['X.X', 'XXX', 'X.X'], at: [.4, 1.5, .6], size: .72, turn: [-.2, 0, .25], ink: 0xfff0f4 }],
  kit: [
    ...pair(s => ({ art: s < 0 ? ['X..', 'XX.', 'XX.', 'XXX'] : ['..X', '.XX', '.XX', 'XXX'], from: [s * .62, 0, 0], at: [0, 1.7, 0], size: .72, turn: [-.12, 0, -s * .10], ink: 0x8fae5a })), { paint: [0, .42, -.8, .8], ink: 0xf3f6d8 },
    { art: ['XX', 'XX'], deep: 2, from: [0, .12, -1], at: [0, .3, -1.6], ink: 0x8fae5a }, { art: ['XX', 'XX'], deep: 2, from: [0, .12, -1], at: [0, 1.6, -2.9], ink: 0x8fae5a }, { art: ['XX', 'XX'], from: [0, .12, -1], at: [0, 3.2, -3], size: .85, ink: 0xf3f6d8 },
  ],
  loop: [{ ring: [17, .82, -2.45, 2.45], at: [0, 2.0, 0], size: 1.02, ink: 0xe6ccf8 }, { paint: [.0, .22, ...ALL], ink: 0x7d4fa0 }],
  mara: [
    { paint: [.44, .74, .75, 1.5], ink: CREAM, size: 1.12 }, { paint: [.30, .60, -1.6, -.85], ink: 0xc4573a, size: 1.14 }, { paint: [.62, .84, -2.6, -1.9], ink: 0xe0b45a, size: 1.1 }, { paint: [.30, .66, 2.2, 3.0], ink: 0x7f9fd0, size: 1.12 },
    { paint: [.12, .28, ...ALL], ink: HIDE }, { art: ['XX'], on: [.21, 0, .5], ink: BRASS }, ...pair(s => ({ art: ['XXX', 'XXX'], on: [.16, s * .95, .9], size: .85, ink: 0xc08a50 })),
    { paint: [.86, 1.2, ...ALL], ink: BRASS }, { ring: [22, .86], from: [0, .90, 0], turn: FLAT, size: .9, ink: BRASS }, { art: ['X'], on: [1.08, 0, .1], size: 1.35, ink: 0xfff0c0, glow: 1.2 },
    { limb: ['foR'], ink: BRASS }, { art: ['..XX..', '..XX..', '.XXXX.', 'XXXXXX', 'XX..XX', 'XX..XX', '.X..X.'], part: 'haR', at: [0, -4.4, 0], size: 1.0, ink: BRASS }, { art: ['XX', 'XX', 'XX'], part: 'haR', at: [0, -3.2, -.9], ink: 0xb07c26 },
  ],
  gauge: [
    { word: 'ORDER', on: [.25, 0, .5], flat: true, ink: 0xe8eef4 }, { paint: [.05, .14, ...ALL], ink: AMBER, glow: .9 }, { paint: [.95, 1.2, ...ALL], ink: 0x39465a },
    ...pair(s => ({ art: ['XXX', 'XXX', 'XXX', 'XXX', 'XXX', 'XXX', 'XXX'], from: [s, .80, 0], at: [s * 1.7, 0, 0], turn: FLAT, ink: 0x4d5f78 })), ...pair(s => ({ art: ['XXXXXXXXXXXXX', 'X.X.X.X.X.X.X', 'X..X..X..X..X', 'X.....X.....X'], from: [s, .80, 0], at: [s * 3.4, -.3, 0], turn: [0, s * Math.PI / 2, 0], size: .52, ink: 0xe4ebf2 })),
    { art: ['XXXXXXX', 'XXXXXXX'], on: [.93, 0, 1.0], flat: true, turn: FLAT, ink: 0x39465a }, { art: ['XX', 'XX'], deep: 2, at: [0, 1.3, -.5], size: .9, ink: AMBER, glow: 1.1 },
  ],
  stout: [
    { paint: [0, .46, -.95, .95], ink: CREAM }, { word: 'WORK', on: [.14, 0, .45], size: .95, ink: 0xc05a34 }, { art: ['.XX.XX.', 'X.....X'], on: [.335, 0, .9], size: .72, ink: 0xd8cbb4 }, { paint: [.86, .99, ...ALL], ink: 0x6d4228 },
    { art: ['.X.', '.X.', 'XXX', 'XXX'], deep: 2, part: 'haR', at: [0, -2.6, -.5], size: 1.05, inks: { X: STEEL }, ink: STEEL },
  ],
  small: [
    { paint: [.86, 1.2, ...ALL], ink: 0xd9a03c }, { art: ['XXXXX', 'XXXXX'], on: [.88, 0, 1.0], flat: true, turn: FLAT, size: .9, ink: 0xd9a03c }, { art: ['X'], at: [0, 1.0, 0], ink: 0xf2cc7a }, { paint: [0, .3, ...ALL], ink: 0x34566a },
    { art: ['#####', '#OXO#', '#XOX#', '#####'], part: 'haL', at: [0, -1.2, .8], size: .9, inks: { '#': 0x9a6238, O: 0xf6eed8, X: 0xd9cc9c } },
  ],
  lanky: [
    { paint: [.78, .92, ...ALL], ink: 0x3f7f8c }, { art: ['XX', '.X', '.X'], on: [.80, 2.6, .5], size: .8, ink: 0x3f7f8c }, { paint: [.18, .30, ...ALL], ink: CREAM },
    { art: Array(17).fill('X'), part: 'staff', at: [0, 1.5, 0], size: .62, ink: 0xc89058 }, { art: ['XXX', 'XXXXX', 'XXXXX'], deep: 2, part: 'staff', at: [0, -4.8, -.4], size: .8, ink: 0xe8cf80 },
  ],
};
/** Blocks a character's things add to their body. Nothing here needs Three.js, so tests can count them. */
export const extras = (wear = []) => wear.reduce((n, w) => n + (w.ring ? w.ring[0] : w.word ? w.word.length : w.art ? w.art.join('').replace(/[ .]/g, '').length * (w.deep ?? 1) : 0), 0);

export const FRIENDS = {
  Tick: { color: 0xc8684a, pale: 0xf3d8bd, core: 0xffc09a, size: .084, kind: 'tick', mass: 5, wear: WEAR.tick, face: { ...SQUARE, turn: Math.PI / 4 } },
  Nim: { color: 0x7d8fd0, pale: 0xdfe4f6, core: 0xc9d8ff, size: .078, kind: 'nim', mass: 5, wear: WEAR.nim },
  Dot: { color: 0xd98aa6, pale: 0xf8dfe6, core: 0xffd0e0, size: .082, kind: 'dot', mass: 3, wear: WEAR.dot, face: CLOSED },
  Kit: { color: 0x8fae5a, pale: 0xe9f0cf, core: 0xe2ffb0, size: .084, kind: 'kit', mass: 5, wear: WEAR.kit, face: { ...SQUARE, turn: 0 } },
  Loop: { color: 0xb07bd0, pale: 0xecdcf6, core: 0xe6c4ff, size: .088, kind: 'loop', mass: 4, wear: WEAR.loop, face: { ...CLOSED, thick: .13, r: .9 } },
};
export const CAST = {
  Mara: { color: 0x35a89c, pale: 0xe2c48a, core: 0xffe0a0, size: .122, kind: 'mara', mass: 13, wear: WEAR.mara, work: 'wrench', bow: 'kneel' },
  Gauge: { color: 0x66788c, pale: 0xc8d2dc, core: 0xffc060, size: .122, kind: 'gauge', mass: 14, wear: WEAR.gauge, work: 'align', bow: 'slump', face: { ...CLOSED, plate: 0xa9bccd, lid: true, tilt: -.12, proud: .45, r: .86, thick: .13, scale: .78 } },
  WorkerA: { color: 0xb07a48, pale: 0xe6d3b0, core: 0xffd9a0, size: .094, kind: 'stout', mass: 7, wear: WEAR.stout, work: 'hammer', bow: 'bow' },
  WorkerB: { color: 0x5f9a80, pale: 0xd5e6d8, core: 0xc8ffd9, size: .086, kind: 'small', mass: 6, wear: WEAR.small, work: 'type', bow: 'bow' },
  WorkerC: { color: 0xb8685a, pale: 0xeed4c8, core: 0xffc8b0, size: .094, kind: 'lanky', mass: 7, wear: WEAR.lanky, work: 'sweep', bow: 'bow' },
};
/** The colour of each speaker's words. */
export const TINT = { Pip: '#ffd88a', Tick: '#ff9d7a', Nim: '#b9c6ff', Dot: '#ffb3cb', Kit: '#cfe89a', Loop: '#ddb8f5', Mara: '#8fdccb', Gauge: '#c3cfdb', Compositor: '#ff9a80', Notice: '#ff9a80' };
