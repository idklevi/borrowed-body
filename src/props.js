// Things more than one chapter puts on its decks. Each adds itself to the scene through `add`.
import * as THREE from 'three';
import { B, TEAL, box, mesh, rnd } from './shapes.js';

/** Type cabinets, one for each solid box. Low, so you can always see over them. */
export function cabinets(add, boxes, { wood = 0x8a5a3a, front = 0xc98a58, top = 0xe4d9c3 } = {}) {
  if (!boxes.length) return; const body = [], tops = [], fronts = [], pulls = [];
  for (const b of boxes) { body.push(box(b.x0, b.x1, -.1, b.h - .1, b.z0, b.z1)); tops.push(box(b.x0 - .07, b.x1 + .07, b.h - .1, b.h + .02, b.z0 - .07, b.z1 + .07)); const nx = Math.max(Math.round((b.x1 - b.x0) / .85), 1), nz = Math.max(Math.round((b.z1 - b.z0) / .85), 1), w = (b.x1 - b.x0) / nx, l = (b.z1 - b.z0) / nz;
    for (const y of [.08, .46, .84]) { for (let i = 0; i < nx; i++) { const x = b.x0 + i * w, out = rnd() > .82 ? .22 : .04; fronts.push(box(x + .05, x + w - .05, y, y + .32, b.z1, b.z1 + out)); pulls.push(box(x + w / 2 - .1, x + w / 2 + .1, y + .12, y + .19, b.z1 + out, b.z1 + out + .05)); } for (let i = 0; i < nz; i++) for (const s of [-1, 1]) { const z = b.z0 + i * l, x = s < 0 ? b.x0 : b.x1; fronts.push(box(Math.min(x, x + s * .04), Math.max(x, x + s * .04), y, y + .32, z + .05, z + l - .05)); } } }
  add(mesh(body, { ramp: 'wood', color: wood, density: 7 }), mesh(tops, { ramp: 'type', color: top, density: 3, fill: .5 }), mesh(fronts, { ramp: 'wood', color: front, density: 8, gain: 1.1 }), mesh(pulls, { ramp: 'rim', color: 0xf0dcae, density: 12, fill: 1, emissive: .25 }));
}
/** A cage on a chain at C {x, z}. Turn door.rotation.y to -2.2 to open it. g is the whole cage. */
export function cage(add, C) {
  const g = add(new THREE.Group()), bars = [], h = 1.45; g.position.set(C.x, 0, C.z); for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) { const k = -.7 + i * .35; if (s < 0) bars.push(box(k - .03, k + .03, .12, h, -.73, -.67)); bars.push(box(s * .7 - .03, s * .7 + .03, .12, h, k - .03, k + .03)); }
  g.add(mesh([box(-.8, .8, 0, .12, -.8, .8), box(-.8, .8, h, h + .1, -.8, .8), ...bars], { color: 0x9aa6b0, density: 11, cut: false }), mesh([box(-.04, .04, h + .1, 24, -.04, .04)], { color: 0x8a949c, density: 9 }));
  const door = new THREE.Group(); door.position.set(-.7, 0, .7); g.add(door); door.add(mesh([...[0, 1, 2, 3, 4].map(i => box(i * .35 - .03, i * .35 + .03, .12, h, -.03, .03)), box(0, 1.4, .62, .7, -.03, .03)], { color: 0xb4bec6, density: 11, cut: false })); const latch = mesh([box(1.22, 1.5, .5, .84, -.08, .14)], { color: TEAL, density: 9, emissive: 1.4, fill: 1.4 }); door.add(latch); return { g, door, latch, a: 0, y: 0 };
}
/** A moving belt over b {x0, x1, z0, z1, v}, with raised edges. */
export const belt = (add, b) => add(mesh([box(b.x0, b.x1, -.02, .045, b.z0, b.z1)], { ramp: 'type', cut: false, color: 0xc9b98f, density: 3, scroll: -b.v, fill: .35, gain: 1.25 }), mesh([b.x0, b.x1].map(x => box(x - .07, x + .07, 0, .08, b.z0, b.z1)), { ramp: 'rim', color: 0xd9a447, density: 9, fill: 1 }));
/** A bin heaped with spare metal at S {x, z}. Returns { metal, lid } so it can be shown as taken. */
export function bin(add, S) {
  add(mesh([box(S.x - .8, S.x + .8, 0, .7, S.z - .45, S.z + .45)], { ramp: 'type', color: 0xb99a6a, density: 3, fill: .5 })); const heap = []; for (let i = 0; i < 26; i++) heap.push(new THREE.BoxGeometry(.2, .2, .2).rotateY(rnd(0, 3)).rotateX(rnd(-.4, .4)).translate(S.x + rnd(-.6, .6), .72 + rnd(0, .16), S.z + rnd(-.3, .3)));
  return { metal: add(mesh(heap, { ramp: 'type', color: 0xd9cc9c, density: 5, emissive: .3, fill: .6 })), lid: add(mesh([box(S.x - .86, S.x + .86, .7, .8, S.z - .5, S.z + .5)], { color: TEAL, density: 8, emissive: .4 })) };
}
/** Painted marks across the edge of a drop or a machine's path, from x0 to x1 at z. */
export function stripes(add, x0, x1, z, color = 0xf0a04a) { const s = []; for (let x = x0; x < x1; x += 1.2) s.push(box(-.28, .28, 0, .015, -.11, .11).rotateY(.7).translate(x + .4, 0, z)); return add(mesh(s, { ramp: 'rim', color, density: 7, fill: 1, emissive: .3 })); }
export { B };
