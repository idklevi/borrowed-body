// The factory. Walls come from the same boxes the rules use, so what you see is what you bump into.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, LAMPS, glyphMaterial } from './glyph.js';
import { GAP, ROOMS, SPOTS, W } from './level.js';

const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mesh = (list, o) => { const m = new THREE.Mesh(mergeGeometries(list), glyphMaterial({ ramp: 'steel', scenery: true, density: 9, fill: .5, gain: 1.05, ...o })); m.frustumCulled = false; return m; };
const FLOOR = [0x5a5148, 0x5d5245, 0x4d4c60, 0x6d5f4a, 0x43545c], LIGHT = [0xffb060, 0xffb060, 0xb8a0ff, 0xffd08a, 0x9fd8ff];

export function makeArena(level) {
  const root = new THREE.Group(), add = (...m) => { root.add(...m); return m[0]; }, by = k => level.boxes.filter(b => b.kind === k), B = (b, h = b.h) => box(b.x0, b.x1, -.3, h, b.z0, b.z1);
  // Floor plates
  ROOMS.forEach((r, i) => { const plates = [], z0 = i === 4 ? -71 : r.to - 1; for (let z = z0; z < r.from - .01; z += 2) for (let x = -W; x < W; x += 2) { const h = -rnd() * .035; plates.push(box(x + .03, x + 1.97, -.3, h, z + .03, Math.min(z + 1.97, r.from))); } add(mesh(plates, { ramp: 'stone', color: FLOOR[i], density: 7.5, noise: .7, fill: .8, gain: .82 })); });
  // Painted guide lines and worn hazard corners: flat, so they never read as something to pick up
  { const paint = [], edge = []; const line = (l, x0, x1, z0, z1) => l.push(box(x0, x1, -.02, .012, z0, z1)); for (let z = 6; z > -70; z -= 3.2) { const x = 2.9; line(paint, -x - .05, -x + .05, z - 2, z); line(paint, x - .05, x + .05, z - 2, z); }
    for (const z of [-7, -25, -43, -54]) for (let x = -1.6; x < 1.6; x += .56) for (const d of [.95, -.95]) edge.push(box(-.16, .16, -.02, .014, -.22, .22).rotateY(.6).translate(x + .28, 0, z + d));
    add(mesh(paint, { ramp: 'rim', color: 0xa8895a, density: 8, fill: .8, gain: .8 }), mesh(edge, { ramp: 'rim', color: 0xd9a447, density: 9, fill: 1 })); }
  const under = new THREE.Mesh(new THREE.PlaneGeometry(160, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07090c })); under.position.set(0, -.32, -30); add(under);
  // Walls, with a pale cap so their edge is easy to read
  const solid = ['wall', 'pillar', 'crate', 'low'].flatMap(by); add(mesh(solid.map(b => B(b)), { color: 0x6b7f8c, density: 8 })); add(mesh(solid.map(b => box(b.x0 - .06, b.x1 + .06, b.h, b.h + .13, b.z0 - .06, b.z1 + .06)), { color: 0xd8cdb0, density: 11, gain: 1.15 }));
  add(mesh(by('side').map(b => B(b)), { color: 0x4c5c68, density: 7 }));
  { const ribs = [], pipes = []; for (let z = 7; z > -71; z -= 4) for (const s of [-1, 1]) { ribs.push(box(s * W - .16, s * W + .16, 0, 2.9, z - .22, z + .22)); } for (const s of [-1, 1]) for (const y of [1.9, 2.25]) pipes.push(new THREE.CylinderGeometry(.09, .09, 80, 10).rotateX(Math.PI / 2).translate(s * (W - .12), y, -31)); add(mesh(ribs, { color: 0x8a6f52 }), mesh(pipes, { color: 0xb5784a, density: 14 })); }
  // The belt you wake up on, and the presses above it
  const beltBox = by('belt')[0]; add(mesh([box(beltBox.x0, beltBox.x1, .3, .62, beltBox.z0, beltBox.z1)], { ramp: 'type', color: 0xc9b98f, density: 3.2, scroll: -1.1, fill: .3, gain: 1.2 })); add(mesh([box(beltBox.x1 - .12, beltBox.x1 + .02, -.3, .78, beltBox.z0, beltBox.z1), box(beltBox.x0, beltBox.x1, -.3, .3, beltBox.z0, beltBox.z1)], { color: 0x4b545c }));
  const rollers = []; for (let z = beltBox.z0 + .4; z < beltBox.z1; z += .9) rollers.push(new THREE.CylinderGeometry(.13, .13, .1, 12).rotateZ(Math.PI / 2).translate(beltBox.x1 + .05, .45, z)); add(mesh(rollers, { color: 0xd8994f, density: 16 }));
  const press = add(new THREE.Group()); press.add(mesh([box(-8, -6.25, 0, 1.5, -.95, .95)], { color: 0x7a5a42, density: 9 }), mesh([box(-8.1, -6.15, -.12, .06, -1.05, 1.05)], { color: 0xdb715b, density: 12, emissive: .35 })); press.position.z = -1.2;
  // Big quiet shapes past the walls
  { const far = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 6 - i * 3.1, h = 2.6 + rnd() * 3.4, x = s * (11.5 + rnd() * 5); far.push(box(x - 1.6, x + 1.6, -.3, h, z - 1.4, z + 1.4)); if (rnd() > .4) far.push(new THREE.CylinderGeometry(1.1, 1.1, .7, 20).rotateZ(Math.PI / 2).translate(x - s * 1.5, h * .6, z)); } add(mesh(far, { color: 0x3d4a58, density: 5 })); }
  // Cabinets of type: rows of drawers with little brass pulls
  { const cab = by('cabinet'), drawers = [], pulls = []; for (const b of cab) { const s = b.x0 < 0 ? 1 : -1, x = s > 0 ? b.x1 : b.x0; for (let z = b.z0 + .1; z < b.z1 - .5; z += .82) for (let y = .12; y < 1.3; y += .34) { const out = rnd() > .8 ? .16 : .04; drawers.push(box(Math.min(x, x + s * out) - .01, Math.max(x, x + s * out) + .01, y, y + .28, z, z + .74)); pulls.push(box(Math.min(x + s * out, x + s * (out + .05)), Math.max(x + s * out, x + s * (out + .05)), y + .11, y + .17, z + .27, z + .47)); } }
    add(mesh(cab.map(b => B(b)), { ramp: 'wood', color: 0x7a5b47 }), mesh(drawers, { ramp: 'wood', color: 0xb5916c, density: 12 }), mesh(pulls, { color: 0xffd890, density: 14, emissive: .4 })); }
  // Workers' windows above Dot's room
  { const w = []; for (const s of [-1, 1]) for (let z = -46; z > -53; z -= 1.7) w.push(box(s * 7.9 - .08, s * 7.9 + .08, 1.75, 2.4, z - .55, z + .55)); add(mesh(w, { ramp: 'cloth', color: 0xffc070, density: 7, emissive: .8, fill: 2 })); }
  // Stripes: the narrow gap, the doorways, the lift
  const stripe = (x, z, w, d, color, e = .5) => add(mesh([box(x - w / 2, x + w / 2, -.02, .035, z - d / 2, z + d / 2)], { ramp: 'rim', color, density: 6, emissive: e, fill: 1 })); stripe(GAP.x, GAP.z1 + .3, .9, .4, 0x75d7c5, .8); stripe(GAP.x, GAP.z0 - .3, .9, .4, 0x75d7c5, .8);

  // Shutters
  const doors = level.doors.map(d => { const g = new THREE.Group(), m = mesh([box(d.x0, d.x1, 0, 1.62, d.z0 + .12, d.z1 - .12)], { ramp: 'wood', color: 0x8c98a2, density: 10 }), lamp = mesh([box(-1.7, 1.7, 1.62, 1.74, d.z0, d.z1)], { color: 0xdb715b, density: 9, emissive: 1.1 }); g.add(m, lamp); add(g); return { d, g, lamp, y: 0 }; });
  // The cracked block
  const j = level.jam, jam = add(new THREE.Group()); jam.add(mesh([B(j, 1.55)], { ramp: 'ink', color: 0xb98a5a, density: 7, noise: 1 })); const cracks = []; for (let i = 0; i < 9; i++) cracks.push(box(-.03, .03, 0, .5 + rnd() * .5, -.03, .03).rotateZ((rnd() - .5) * 2).translate(j.x0 + .4 + rnd() * 2.2, .2 + rnd() * .6, j.z1 + .02)); const crack = mesh(cracks, { color: 0xffa050, density: 14, emissive: 1.1 }); jam.add(crack);
  // Tray, cage, lift and levers
  const S = SPOTS.socket, tray = add(new THREE.Group()); tray.add(mesh([new THREE.CylinderGeometry(.62, .74, .34, 24).translate(S.x, .17, S.z)], { color: 0x7f8f9c, density: 12 })); const ring = mesh([new THREE.TorusGeometry(.60, .06, 8, 36).rotateX(Math.PI / 2).translate(S.x, .37, S.z)], { color: 0x7bd0c4, density: 14, emissive: 1.2 }); tray.add(ring);
  const wire = mesh([box(-.05, .05, 0, .05, 0, 1).scale(1, 1, 1)], { color: 0x7bd0c4, density: 9, emissive: .5 }); { const C = SPOTS.cage, dx = C.x - S.x, dz = C.z - S.z; wire.scale.z = Math.hypot(dx, dz) - 1.4; wire.position.set(S.x + dx * .18, .0, S.z + dz * .18); wire.rotation.y = Math.atan2(dx, dz); } add(wire);
  const cage = add(new THREE.Group()), bars = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; bars.push(new THREE.CylinderGeometry(.035, .035, 1.25, 6).translate(Math.cos(a) * .62, .62, Math.sin(a) * .62)); } cage.add(mesh([...bars, new THREE.TorusGeometry(.62, .06, 6, 28).rotateX(Math.PI / 2).translate(0, .05, 0), new THREE.TorusGeometry(.62, .06, 6, 28).rotateX(Math.PI / 2).translate(0, 1.25, 0), new THREE.ConeGeometry(.68, .34, 16, 1, true).translate(0, 1.44, 0)], { color: 0xc79a5a, density: 16, side: THREE.DoubleSide, scenery: false })); cage.add(mesh([new THREE.CylinderGeometry(.02, .02, 9, 5).translate(0, 6, 0)], { color: 0x8a949c, scenery: false }));
  const L = SPOTS.lift, lift = add(new THREE.Group()); lift.add(mesh([box(L.x - 1.9, L.x + 1.9, -.1, .10, L.z - 1.9, L.z + 1.9)], { ramp: 'type', color: 0xcdbb8e, density: 4.5, scenery: false }), mesh([box(L.x - 2, L.x + 2, .06, .16, L.z - 2, L.z - 1.85), box(L.x - 2, L.x - 1.85, .06, .16, L.z - 2, L.z + 2), box(L.x + 1.85, L.x + 2, .06, .16, L.z - 2, L.z + 2), box(L.x - 2, L.x + 2, .06, .16, L.z + 1.85, L.z + 2)], { color: 0x9fd8ff, density: 10, emissive: 1, scenery: false }));
  const rails = []; for (const x of [-2.25, 2.25]) rails.push(box(x - .12, x + .12, -.3, 5.5, L.z - 2.3, L.z - 2.05)); add(mesh(rails, { color: 0xc79a5a, density: 9 }));
  const levers = SPOTS.levers.map(p => { const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.add(mesh([box(-.4, .4, 0, .4, -.3, .3)], { color: 0x6b7f8c, scenery: false })); const arm = new THREE.Group(); arm.position.y = .4; arm.add(mesh([box(-.05, .05, 0, .75, -.05, .05), new THREE.SphereGeometry(.13, 12, 10).translate(0, .8, 0)], { color: 0xffb347, density: 15, emissive: .5, scenery: false })); g.add(arm); add(g); return arm; });

  // Lamps on the walls. Only the nearest few light the letters.
  const lamps = [], bulbs = {}; ROOMS.forEach((r, i) => { const n = i === 3 ? 2 : 3; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const z = r.from + (r.to - r.from) * (k + .5) / n; lamps.push(new THREE.Vector3(s * 6.6, 2.1, z)); (bulbs[i] ??= []).push(box(s * 7.85 - .1, s * 7.85 + .1, 1.35, 1.7, z - .35, z + .35)); } add(mesh(bulbs[i], { color: LIGHT[i], density: 9, emissive: 1.8, fill: 2 })); });
  const C = SPOTS.cage, L2 = SPOTS.lift; lamps.push(new THREE.Vector3(C.x, 2.4, C.z), new THREE.Vector3(L2.x, 2.4, L2.z), new THREE.Vector3(3.5, 2, -16)); const sorted = [...lamps];
  let cageAt = { x: 0, y: 9, z: 0 }, sunk = -7, chipT = 0;
  return { root, cage, ring, chip() { chipT = 1; },
    cagePos: cageAt,
    update(g, dt, t) {
      sorted.sort((a, b) => a.distanceToSquared(G.uPlayer.value) - b.distanceToSquared(G.uPlayer.value)); for (let i = 0; i < LAMPS; i++) G.uLamps.value[i].copy(sorted[i]);
      for (const o of doors) { o.y = damp(o.y, o.d.open ? -1.72 : 0, o.d.open ? 5 : 14, dt); o.g.position.y = o.y; o.lamp.material.uniforms.uColor.value.set(o.d.open ? 0x7be0b0 : 0xdb715b); }
      chipT = damp(chipT, 0, 12, dt); jam.visible = !level.jam.open; jam.position.x = Math.sin(t * 70) * chipT * .06; crack.material.uniforms.uEmissive.value = .8 + (1 - g.jamLeft / 6) * 2.5 + chipT * 2;
      press.position.y = 1.2 + Math.max(Math.sin(t * 1.6), -.55) * .9;
      const s = g.ledger.sockets.cage, full = s && s.held >= s.need; ring.material.uniforms.uEmissive.value = full ? 2.6 : 1 + Math.sin(t * 4) * .5; wire.material.uniforms.uEmissive.value = full ? 1.6 + Math.sin(t * 10) * .6 : .25;
      const p = g.pip; if (p.state === 'near') Object.assign(cageAt, { x: SPOTS.pip.x, y: 8, z: SPOTS.pip.z }); else if (p.state === 'taken') { const k = p.t, down = Math.min(k / .32, 1), up = Math.max(k - .75, 0); cageAt.x = SPOTS.pip.x * Math.max(1 - up * 1.2, 0); cageAt.y = 8 * (1 - down * down) + Math.min(up * 3, 2.3); cageAt.z = SPOTS.pip.z - Math.max(up - .3, 0) ** 1.5 * 9; } else if (p.state === 'caged') Object.assign(cageAt, { x: C.x, y: p.free * .9, z: C.z }); else cageAt.y = damp(cageAt.y, 9, 2, dt);
      cage.position.set(cageAt.x, cageAt.y, cageAt.z); cage.rotation.z = p.state === 'taken' ? Math.sin(p.t * 9) * .12 : 0; cage.visible = cageAt.y < 8.5;
      sunk = g.done ? Math.min(g.wonFor, 6) * .9 : -7 * (1 - THREE.MathUtils.smoothstep(g.room === 4 ? g.lift : 0, 0, 1)); lift.position.y = g.done ? Math.max(sunk, 0) : sunk; lift.visible = g.room >= 3 || g.done;
      levers.forEach((a, i) => { const on = g.room === 4 && (i ? g.dot : g.pip).pulling; a.rotation.x = on ? Math.sin(t * 6) * .6 : .5; });
    }, get liftY() { return lift.position.y; } };
}
