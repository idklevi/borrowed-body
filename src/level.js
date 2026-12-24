// The test level: five spaces in a row. x is right, and the way forward is -z.
const wall = (x0, x1, z0, z1, h = 1.7, kind = 'wall') => ({ x0, x1, z0, z1, h, kind });
export const DOOR = 1.7, W = 8;                       // half the width of a doorway, half the width of a room
const cross = z => [wall(-W, -DOOR, z - 1, z), wall(DOOR, W, z - 1, z)], shutter = z => wall(-DOOR, DOOR, z - .75, z - .25, 1.7, 'shutter');

export const GAP = { x: -5, half: .37, z0: -18.6, z1: -17 };   // only a light body fits through
export const ROOMS = [
  { id: 'line',  from: 9,   to: -7,  spawn: { x: 0, z: 5 } },
  { id: 'jam',   from: -8,  to: -25, spawn: { x: 0, z: -9.4 } },
  { id: 'cage',  from: -26, to: -43, spawn: { x: 0, z: -27.4 } },
  { id: 'dot',   from: -44, to: -54, spawn: { x: 0, z: -45.4 } },
  { id: 'lift',  from: -55, to: -71, spawn: { x: 0, z: -56.4 } },
];
export const SPOTS = {
  pip: { x: 1.5, z: 3.6 }, cage: { x: 0, z: -37.2 }, socket: { x: 3.6, z: -34 }, dot: { x: -3, z: -49.4 }, lift: { x: 0, z: -66 },
  levers: [{ x: -5.6, z: -66 }, { x: 5.6, z: -66 }],
};
export function makeWalls() {
  const doors = [-7, -25, -43, -54].map(shutter), jam = wall(2, 5, GAP.z0 + .2, GAP.z1 - .2, 1.7, 'jam');
  const boxes = [
    wall(-W - 1, -W, -72, 10, 2.6, 'side'), wall(W, W + 1, -72, 10, 2.6, 'side'), wall(-W, W, 9, 10, .7, 'low'), wall(-W, W, -72, -71, 2.6, 'side'),
    ...cross(-7), ...cross(-25), ...cross(-43), ...cross(-54), ...doors, jam,
    wall(-W, GAP.x - GAP.half, GAP.z0, GAP.z1), wall(GAP.x + GAP.half, 2, GAP.z0, GAP.z1), wall(5, W, GAP.z0, GAP.z1),
    wall(-W, -6.3, -6, 8.5, .75, 'belt'), wall(4.6, 5.6, -3.6, -2.6, 1.3, 'crate'),
    wall(-3.9, -2.6, -33.4, -32.3, 1.5, 'pillar'), wall(-4.6, -3.3, -40.4, -39.3, 1.5, 'pillar'), wall(3.4, 4.7, -40.4, -39.3, 1.5, 'pillar'),
    wall(-W, -5.4, -53, -44.6, 1.5, 'cabinet'), wall(5.4, W, -53, -44.6, 1.5, 'cabinet'),
    wall(-3.8, -2.7, -61.2, -60.1, 1.5, 'pillar'), wall(2.7, 3.8, -61.2, -60.1, 1.5, 'pillar'),
  ];
  return { boxes, doors, jam };
}
