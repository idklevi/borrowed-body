// The factory: open decks hung in a deep hall. Decks and walls come from the same boxes the rules use, so what you see is what you bump into.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, LAMPS, glyphMaterial } from './glyph.js';
import { BELT, BRIDGE, DECKS, GAP, LIFT, PADDLE, PRESS, SPOTS, TRAYS, edges } from './level.js';

const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const cyl = (r, h, x, y, z, n = 14) => new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z), ss = THREE.MathUtils.smoothstep;
let seed = 11; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mesh = (list, o) => { const m = new THREE.Mesh(mergeGeometries(list), glyphMaterial({ ramp: 'steel', scenery: true, density: 9, fill: .5, gain: 1.05, ...o })); m.frustumCulled = false; return m; };
const FLOOR = [0x86725a, 0x697884, 0x716787], LIGHT = [0xffb060, 0xffc47a, 0xa8d4ff], DEEP = -17;
const RED = 0xdb715b, GREEN = 0x7be0b0, TEAL = 0x7bd0c4;

/** The air: warm furnace light from below, cool dark above. */
function haze() {
  return new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uAir: G.uAir },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = modelMatrix*vec4(position, 1.0); gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'varying vec3 d; uniform vec3 uAir; void main(){ float y = normalize(d).y; vec3 c = mix(uAir, uAir*.35, smoothstep(.0, .5, y)); c = mix(c, vec3(.13, .062, .022), smoothstep(.02, -.55, y)*.8); gl_FragColor = vec4(c, 1.0); }' }));
}

export function makeArena(level) {
  const root = new THREE.Group(), add = (...m) => { root.add(...m); return m[0]; }, by = k => level.boxes.filter(b => b.kind === k), B = (b, h = b.h) => box(b.x0, b.x1, -.3, h, b.z0, b.z1), glow = (m, v) => { m.material.uniforms.uEmissive.value = v; }, tint = (m, c) => m.material.uniforms.uColor.value.set(c);
  const air = haze(); air.frustumCulled = false; air.renderOrder = -1; add(air);

  // ───────── decks ─────────
  const inHole = (d, x, z) => d.hole && x > d.hole.x0 && x < d.hole.x1 && z > d.hole.z0 && z < d.hole.z1, plates = [[], [], []], beams = [], legs = [];
  for (const d of DECKS) {
    const nx = Math.round((d.x1 - d.x0) / 2), nz = Math.round((d.z1 - d.z0) / 2), w = (d.x1 - d.x0) / nx, l = (d.z1 - d.z0) / nz;
    const cutX = d.hole ? [d.hole.x0, d.hole.x1] : [], cutZ = d.hole ? [d.hole.z0, d.hole.z1] : [], lines = (a, n, s, cuts) => [...new Set([...Array.from({ length: n + 1 }, (_, i) => +(a + i * s).toFixed(3)), ...cuts])].sort((p, q) => p - q), X = lines(d.x0, nx, w, cutX), Z = lines(d.z0, nz, l, cutZ);
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) if (!inHole(d, (X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2)) plates[d.scene].push(box(X[i] + .025, X[i + 1] - .025, -.35, -rnd(0, .03), Z[j] + .025, Z[j + 1] - .025));
    for (let x = d.x0 + 1.5; x < d.x1; x += Math.max((d.x1 - d.x0 - 3) / (d.way ? 1 : 3), 1)) for (const z of [d.z0 + 1.2, d.z1 - 1.2]) { legs.push(box(x - .28, x + .28, DEEP, -.8, z - .28, z + .28)); for (let y = -4; y > DEEP; y -= 5) legs.push(box(x - .5, x + .5, y - .15, y + .15, z - .5, z + .5)); }
  }
  plates.forEach((p, i) => add(mesh(p, { ramp: 'stone', cut: false, color: FLOOR[i], density: 7.5, noise: .7, fill: .85, gain: .92 })));
  // A dark slab under the plates, so no light leaks up through the seams
  const slabs = DECKS.flatMap(d => { const h = d.hole; return h ? [box(d.x0, h.x0, -.5, -.06, d.z0, d.z1), box(h.x1, d.x1, -.5, -.06, d.z0, d.z1), box(h.x0, h.x1, -.5, -.06, d.z0, h.z0), box(h.x0, h.x1, -.5, -.06, h.z1, d.z1)] : [box(d.x0, d.x1, -.5, -.06, d.z0, d.z1)]; }); add(new THREE.Mesh(mergeGeometries(slabs), new THREE.MeshBasicMaterial({ color: 0x0c0e11 })));
  // Railings: a kerb, posts and a bar. Low, so they mark the edge without boxing you in
  const kerb = [], bars = [], E = edges(); for (const e of E) {
    const t = .1, x0 = e.dx ? (e.dx > 0 ? e.x1 - t : e.x0 - t) : e.x0, x1 = e.dx ? x0 + 2 * t : e.x1, z0 = e.dz ? (e.dz > 0 ? e.z1 - t : e.z0 - t) : e.z0, z1 = e.dz ? z0 + 2 * t : e.z1, long = e.dx ? z1 - z0 : x1 - x0;
    beams.push(box(x0, x1, -1.1, -.02, z0, z1)); kerb.push(box(x0, x1, -.02, .13, z0, z1)); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; bars.push(e.dx ? box(cx - .035, cx + .035, .58, .65, z0, z1) : box(x0, x1, .58, .65, cz - .035, cz + .035));
    for (let k = 0, n = Math.max(Math.round(long / 2), 1); k <= n; k++) { const x = e.dx ? cx : x0 + long * k / n, z = e.dx ? z0 + long * k / n : cz; bars.push(box(x - .045, x + .045, 0, .65, z - .045, z + .045)); }
  }
  add(mesh(beams, { color: 0x5d6f7c, density: 6 }), mesh(kerb, { ramp: 'rim', color: 0xd9a447, density: 9, fill: .9 }), mesh(bars, { color: 0xb08a5a, density: 14 }), mesh(legs, { color: 0x4a5a66, density: 4 }));

  // ───────── the hall below and around ─────────
  { const blocks = [], hot = [], rows = [], belts = [], racks = [], windows = [], drawers = [];
    for (let i = 0; i < 90; i++) { const x = rnd(-60, 60), z = rnd(24, -120), h = rnd(1, 6), w = rnd(1.5, 5), l = rnd(1.5, 5); blocks.push(box(x - w, x + w, DEEP, DEEP + h, z - l, z + l)); if (rnd() > .45) hot.push(box(x - w * .5, x + w * .5, DEEP + h, DEEP + h + .15, z - l * .7, z + l * .7)); }
    for (let x = -50; x <= 50; x += 12.5) belts.push(box(x - 1.1, x + 1.1, DEEP + 6.4, DEEP + 6.7, -130, 30)); for (let x = -50; x <= 50; x += 12.5) for (let z = 20; z > -125; z -= 12) rows.push(box(x - 1.3, x + 1.3, DEEP, DEEP + 6.4, z - .3, z + .3));
    // Towers of type cabinets, rising from the floor far below to well above you
    const tower = (x, z, w, l, top) => { racks.push(box(x - w, x + w, DEEP, top, z - l, z + l)); racks.push(box(x - w - .3, x + w + .3, top, top + .5, z - l - .3, z + l + .3)); const s = x < 0 ? 1 : -1, fx = x + s * w;
      for (let y = DEEP + 5; y < top - .8; y += 1.5) for (let k = -l + .3; k < l - 1; k += 1.5) { const lit = rnd() > .84; (lit ? windows : drawers).push(box(Math.min(fx, fx + s * .12), Math.max(fx, fx + s * .12), y, y + 1.05, z + k, z + k + 1.15)); }
      for (let y = DEEP + 5; y < top - .8; y += 1.5) for (let k = -w + .3; k < w - 1; k += 1.5) { const lit = rnd() > .84; (lit ? windows : drawers).push(box(x + k, x + k + 1.15, y, y + 1.05, z + l, z + l + .12)); } };
    for (let z = 14, i = 0; z > -112; z -= 13, i++) for (const s of [-1, 1]) { tower(s * rnd(21, 25), z + rnd(-2, 2), rnd(2.2, 3.4), rnd(2.6, 4), rnd(-3, 5)); if (i % 2) tower(s * rnd(34, 46), z + rnd(-3, 3), rnd(3, 5), rnd(3, 5), rnd(4, 17)); }
    for (const x of [-26, -13, 1, 14, 27]) tower(x, -104 + rnd(-6, 4), rnd(3.6, 5.4), 3.5, rnd(1, 16));
    add(mesh([box(-90, 90, DEEP - .5, DEEP, -140, 50)], { ramp: 'stone', color: 0x51443a, density: 1.6, fill: 1 }), mesh(blocks, { color: 0x4a5661, density: 2.6 }), mesh(hot, { color: 0xff9a4a, density: 3, emissive: 1.1, fill: 1.5 }), mesh(rows, { color: 0x4b5a66, density: 3 }), mesh(belts, { ramp: 'type', color: 0xc9a870, density: 1.5, scroll: -2.2, emissive: .3, fill: .7 }));
    add(mesh(racks, { ramp: 'wood', color: 0x7d6350, density: 3 }), mesh(drawers, { ramp: 'wood', color: 0xa88768, density: 5 }), mesh(windows, { ramp: 'cloth', color: 0xffc070, density: 5, emissive: 1, fill: 2 })); }
  // Crates of type riding an overhead chain on both sides, and great type wheels turning in the dark
  const chain = add(new THREE.Group()), STEP = 9; { const crates = [], hooks = []; for (let i = -14; i < 5; i++) for (const s of [-1, 1]) { const x = s * 16.2, z = i * STEP + (s > 0 ? 4 : 0); crates.push(box(x - .9, x + .9, 1.3, 2.7, z - .9, z + .9)); hooks.push(box(x - .05, x + .05, 2.7, 7.6, z - .05, z + .05)); } chain.add(mesh(crates, { ramp: 'type', color: 0xb99a6a, density: 2.2, fill: .5 }), mesh(hooks, { color: 0x8a949c, density: 10 }));
    add(mesh([-1, 1].map(s => box(s * 16.2 - .15, s * 16.2 + .15, 7.6, 7.9, -130, 40)), { color: 0x5d6f7c, density: 5 })); }
  const wheels = [[-17.5, -7, -14, 4.2], [18, -8, -40, 5], [-19, -8, -64, 5], [8, -9.5, -96, 6]].map(([x, y, z, r]) => { const g = [new THREE.CylinderGeometry(r, r, 2.2, 28).rotateZ(Math.PI / 2)]; for (let i = 0; i < 14; i++) g.push(box(-1.2, 1.2, r - .1, r + .5, -.45, .45).rotateX(i / 14 * Math.PI * 2)); const m = mesh(g, { ramp: 'type', color: 0x9a8468, density: 1.6, fill: .4 }); m.position.set(x, y, z); return add(m); });

  // ───────── things on the decks ─────────
  const solid = ['wall', 'pillar'].flatMap(by); add(mesh([...solid.map(b => B(b)), ...by('wall').map(b => box(b.x0, b.x1, -1, -.3, b.z0, b.z1))], { color: 0x6b7f8c, density: 8 }), mesh(solid.map(b => box(b.x0 - .06, b.x1 + .06, b.h, b.h + .13, b.z0 - .06, b.z1 + .06)), { color: 0xd8cdb0, density: 11, gain: 1.15 }));
  add(mesh(by('crate').map(b => B(b)), { ramp: 'type', color: 0xb08d5e, density: 2.6, fill: .5 }), mesh(by('crate').flatMap(b => [b.x0, b.x1].flatMap(x => [b.z0, b.z1].map(z => box(x - .07, x + .07, 0, b.h + .06, z - .07, z + .07)))), { color: 0x5b4a3a, density: 12 }));
  // Painted arrows lead from deck to deck
  { const paint = [], arrow = (x, z, a = 0) => { for (const s of [-1, 1]) paint.push(box(-.09, .09, -.01, .014, -.55, .55).rotateY(s * .75).translate(s * .34, 0, 0).rotateY(a).translate(x, 0, z)); }; arrow(5, -8.6); arrow(5, -12.6); arrow(5, -14.6); arrow(-4.5, -24.9); arrow(-4.5, -32.6); arrow(-5, -49); arrow(-5, -52.6); arrow(-5, -55); arrow(-2, -74.6); arrow(-5, 1.2, -1.57); arrow(-3.6, 1.2, -1.57); add(mesh(paint, { ramp: 'rim', color: 0xd8b070, density: 8, fill: 1, emissive: .15 })); }
  // The belt you wake up on, and the press that waits at its end
  add(mesh([box(BELT.x0, BELT.x1, -.02, .045, BELT.z0, BELT.z1)], { ramp: 'type', cut: false, color: 0xc9b98f, density: 3, scroll: -BELT.v, fill: .35, gain: 1.25 }), mesh([box(BELT.x0 - .16, BELT.x0, 0, .16, BELT.z0, BELT.z1), box(BELT.x1, BELT.x1 + .1, 0, .06, BELT.z0, BELT.z1)], { ramp: 'rim', color: 0xd9a447, density: 9, fill: 1 }));
  add(mesh([box(PRESS.x0 - .5, PRESS.x0 - .1, 0, 4.6, PRESS.z0 - .1, PRESS.z0 + .4), box(PRESS.x1 + .1, PRESS.x1 + .5, 0, 4.6, PRESS.z0 - .1, PRESS.z0 + .4), box(PRESS.x0 - .6, PRESS.x1 + .6, 4.4, 5.2, PRESS.z0 - .3, PRESS.z1 + .2)], { color: 0x6b7f8c, density: 7 }));
  const press = add(new THREE.Group()), face = mesh([box(PRESS.x0 + .05, PRESS.x1 - .05, -.02, .16, PRESS.z0 + .1, PRESS.z1 - .1)], { color: RED, density: 9, emissive: .5 }); press.add(mesh([box(PRESS.x0 + .1, PRESS.x1 - .1, .16, 1.5, PRESS.z0 + .15, PRESS.z1 - .15), box(-8.1, -7.5, 1.5, 5, -7.1, -6.5)], { ramp: 'type', color: 0x9a7a58, density: 2.6 }), face); const danger = add(mesh([box(PRESS.x0, PRESS.x1, .05, .06, PRESS.z0, PRESS.z1)], { ramp: 'rim', color: RED, density: 4, emissive: .5, fill: 1 }));
  // The sorting paddle: a hub rising out of the chute, two arms, and a painted ring that shows how far they reach
  add(mesh([cyl(1.15, 17, PADDLE.x, DEEP / 2 - .2, PADDLE.z, 20), cyl(1.4, .3, PADDLE.x, -.2, PADDLE.z, 24)], { color: 0x6b7f8c, density: 7 })); { const ring = []; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, x = PADDLE.x + Math.sin(a) * (PADDLE.long + .3), z = PADDLE.z + Math.cos(a) * (PADDLE.long + .3); if (z > -31.4 || z < -49) continue; ring.push(box(-.3, .3, -.01, .013, -.07, .07).rotateY(a).translate(x, 0, z)); } add(mesh(ring, { ramp: 'rim', color: RED, density: 8, fill: 1, emissive: .5 })); }
  const paddle = add(new THREE.Group()); paddle.position.set(PADDLE.x, 0, PADDLE.z); paddle.add(mesh([cyl(.7, .8, 0, .5, 0, 18), box(-PADDLE.half, PADDLE.half, .22, .8, -PADDLE.long, PADDLE.long)], { cut: false, color: 0x8a949c, density: 9 }), mesh([-1, 1].map(s => box(-PADDLE.half - .05, PADDLE.half + .05, .16, .86, s > 0 ? PADDLE.long - 1.2 : -PADDLE.long, s > 0 ? PADDLE.long : -PADDLE.long + 1.2)), { ramp: 'rim', cut: false, color: 0xf08a4a, density: 8, emissive: .8, fill: 1 }));
  // The bridge slides out from under the second deck
  const bridge = add(new THREE.Group()); bridge.add(mesh([box(BRIDGE.x0, BRIDGE.x1, -.3, -.03, BRIDGE.z0, BRIDGE.z1)], { ramp: 'stone', color: 0x8a7a60, density: 7, fill: .8 }), mesh([box(BRIDGE.x0, BRIDGE.x0 + .14, -.3, .12, BRIDGE.z0, BRIDGE.z1), box(BRIDGE.x1 - .14, BRIDGE.x1, -.3, .12, BRIDGE.z0, BRIDGE.z1)], { color: TEAL, density: 9, emissive: .5 })); let out = 0;
  add(mesh([box(BRIDGE.x0 - .1, BRIDGE.x1 + .1, -.02, .03, BRIDGE.z1, BRIDGE.z1 + .3), box(BRIDGE.x0 - .1, BRIDGE.x1 + .1, -.02, .03, BRIDGE.z0 - .3, BRIDGE.z0)], { ramp: 'rim', color: TEAL, density: 7, fill: 1, emissive: .5 }), mesh([box(GAP.x - .45, GAP.x + .45, -.02, .03, GAP.z1 + .1, GAP.z1 + .5), box(GAP.x - .45, GAP.x + .45, -.02, .03, GAP.z0 - .5, GAP.z0 - .1)], { ramp: 'rim', color: TEAL, density: 6, fill: 1, emissive: .8 }));

  // Shutters in tall frames
  const doors = level.doors.map(d => { const g = new THREE.Group(), lamp = mesh([box(d.x0, d.x1, 2.75, 2.95, d.z0 - .05, d.z1 + .05)], { color: RED, density: 9, emissive: 1.1 }), z = (d.z0 + d.z1) / 2; g.add(mesh([0, .56, 1.12].map(y => box(d.x0, d.x1, y + .02, y + .52, z - .1, z + .1)), { ramp: 'wood', color: 0x9aa6b0, density: 9 }), mesh([box(d.x0, d.x1, -.02, .12, z - .14, z + .14)], { ramp: 'rim', color: 0xf0a04a, density: 8, emissive: .4, fill: 1 })); add(g, lamp, mesh([box(d.x0 - .35, d.x0, -.2, 3.3, z - .35, z + .35), box(d.x1, d.x1 + .35, -.2, 3.3, z - .35, z + .35), box(d.x0 - .35, d.x1 + .35, 2.95, 3.4, z - .35, z + .35)], { color: 0x6b7f8c, density: 8 })); return { d, g, lamp, y: 0 }; });
  // The cracked block
  const j = level.jam, jam = add(new THREE.Group()); jam.add(mesh([B(j, 1.55)], { ramp: 'ink', color: 0xb98a5a, density: 7, noise: 1 })); const cracks = []; for (let i = 0; i < 9; i++) cracks.push(box(-.03, .03, 0, rnd(.5, 1), -.03, .03).rotateZ(rnd(-1, 1)).translate(j.x0 + rnd(.4, 2.6), rnd(.2, .8), j.z1 + .02)); const crack = mesh(cracks, { color: 0xffa050, density: 14, emissive: 1.1 }); jam.add(crack);
  // Trays
  const trays = {}; for (const [id, T] of Object.entries(TRAYS)) { const g = add(new THREE.Group()); g.position.set(T.x, 0, T.z); const ring = mesh([new THREE.TorusGeometry(.60, .07, 8, 36).rotateX(Math.PI / 2).translate(0, .37, 0)], { color: TEAL, density: 14, emissive: 1.2 }); g.add(mesh([new THREE.CylinderGeometry(.62, .74, .34, 24).translate(0, .17, 0), ...(T.far ? [cyl(.5, 17, 0, DEEP / 2, 0, 16), new THREE.CylinderGeometry(.95, .6, .4, 24).translate(0, -.2, 0)] : [])], { color: 0x7f8f9c, density: 11 }), ring); trays[id] = ring; }
  const wire = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), m = mesh([box(-.05, .05, 0, .045, .8, l)], { color: TEAL, density: 9, emissive: .3 }); m.position.set(a.x, 0, a.z); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return add(m); }, wires = [['S01_shutter', wire(TRAYS.S01_shutter, { x: 3, z: -9.9 })], ['S03_left', wire(TRAYS.S03_left, { x: -4.2, z: -75.7 })], ['S03_right', wire(TRAYS.S03_right, { x: .2, z: -75.7 })]];
  // The lift and the shaft it hangs in
  const L = SPOTS.lift, lift = add(new THREE.Group()), hw = (LIFT.x1 - LIFT.x0) / 2; lift.add(mesh([box(L.x - hw, L.x + hw, -.3, 0, LIFT.z0, LIFT.z1)], { ramp: 'type', color: 0xcdbb8e, density: 3.2, scenery: false }), mesh([box(L.x - hw, L.x + hw, 0, .16, LIFT.z0, LIFT.z0 + .16), box(L.x - hw, L.x - hw + .16, 0, .16, LIFT.z0, LIFT.z1), box(L.x + hw - .16, L.x + hw, 0, .16, LIFT.z0, LIFT.z1)], { color: 0x9fd8ff, density: 10, emissive: 1, scenery: false }), mesh([box(L.x - .3, L.x + .3, 0, .7, LIFT.z0 + .3, LIFT.z0 + .8), box(L.x - .05, L.x + .05, .7, 1.4, LIFT.z0 + .5, LIFT.z0 + .6)], { color: 0xffb347, density: 13, emissive: .3, scenery: false }));
  { const rails = []; for (const s of [-1, 1]) { const x = L.x + s * (hw + .35); rails.push(box(x - .2, x + .2, DEEP, 26, LIFT.z0 - .2, LIFT.z0 + .2)); for (let y = -14; y < 26; y += 2.5) rails.push(box(x - .35, x + .35, y, y + .25, LIFT.z0 - .35, LIFT.z0 + .35)); } add(mesh(rails, { color: 0xc79a5a, density: 7 })); }

  // Lamps on posts. Only the nearest few light the letters
  const lamps = [], posts = [], bulbs = [[], [], []]; for (const [i, x, z] of [[0, -4.6, 9.4], [0, 9.4, 9.4], [0, 9.4, -1], [0, -2.4, -9.5], [0, 9.4, -9.4], [1, -8.4, -16.8], [1, 10.4, -20], [1, -8.4, -25.4], [1, 3.6, -25.5], [1, -11.5, -31.6], [1, 9.5, -31.6], [1, -11.5, -39.5], [1, 9.5, -39.5], [1, 9.5, -47], [1, -11.5, -47], [2, -12.4, -57.6], [2, 2, -57.6], [2, -12.4, -66], [2, 8.4, -66], [2, -12.4, -75.4], [2, 8.4, -75.4]]) { posts.push(box(x - .07, x + .07, 0, 2.5, z - .07, z + .07), box(x - .2, x + .2, 0, .12, z - .2, z + .2)); bulbs[i].push(new THREE.SphereGeometry(.2, 12, 9).translate(x, 2.6, z)); lamps.push(new THREE.Vector3(x + (x < 0 ? .9 : -.9), 2.3, z)); }
  add(mesh(posts, { color: 0x7f8f9c, density: 14 })); bulbs.forEach((b, i) => add(mesh(b, { color: LIGHT[i], density: 9, emissive: 2, fill: 2 }))); lamps.push(new THREE.Vector3(-7.8, 2, 3), new THREE.Vector3(-4.5, 1.8, -28.5), new THREE.Vector3(L.x, 2.4, L.z), new THREE.Vector3(4.5, 2, -42.4), new THREE.Vector3(-2, 2.6, -66)); const sorted = [...lamps];

  let chipT = 0, y = 15;
  return { root, chip() { chipT = 1; },
    update(g, dt, t) {
      air.position.set(G.uPlayer.value.x, 0, G.uPlayer.value.z); sorted.sort((a, b) => a.distanceToSquared(G.uPlayer.value) - b.distanceToSquared(G.uPlayer.value)); for (let i = 0; i < LAMPS; i++) G.uLamps.value[i].copy(sorted[i]);
      chain.position.z = t * .9 % STEP; wheels.forEach((w, i) => { w.rotation.x = t * (.10 + i * .02) * (i % 2 ? -1 : 1); });
      for (const o of doors) { o.y = damp(o.y, o.d.open ? 2.5 : 0, o.d.open ? 4 : 13, dt); o.g.position.y = o.y; o.g.scale.y = 1 - o.y * .33; tint(o.lamp, o.d.open ? GREEN : RED); }
      chipT = damp(chipT, 0, 12, dt); jam.visible = !level.jam.open; jam.position.x = Math.sin(t * 70) * chipT * .06; glow(crack, .8 + (1 - g.jamLeft / 6) * 2.5 + chipT * 2);
      const k = g.room === 0 ? g.press ?? 0 : -1, up = k >= 0 ? 2.5 + ss(k, 0, .7) * .35 - ss(k, .93, 1) * 2.8 : 2.5 * ss(-k, .35, 1.3); press.position.y = Math.max(up, .05); glow(danger, k > 0 ? .4 + k * 2.4 : .15); glow(face, .5 + Math.max(k, 0) * 1.5);
      if (g.room === 1) paddle.rotation.y = g.arm ?? 0; else paddle.rotation.y += dt * PADDLE.turn;
      out = damp(out, g.bridge.open || g.room > 1 ? 1 : 0, 7, dt); bridge.position.set(0, -.34 * (1 - ss(out, .75, 1)), -(1 - out) * (BRIDGE.z1 - BRIDGE.z0));
      for (const id in trays) { const s = g.ledger.sockets[id], mine = g.trays.some(q => q.id === id), full = mine && s?.held >= s?.need; glow(trays[id], full ? 2.6 : mine ? 1.1 + Math.sin(t * 4) * .6 : .15); } for (const [id, m] of wires) glow(m, g.full(id) ? 1.4 + Math.sin(t * 10) * .5 : .2);
      y = g.done ? Math.max(g.wonFor - .5, 0) ** 1.35 * .8 : g.room === 2 ? 15 * (1 - ss(g.lift, 0, 1)) : 15; lift.position.y = y;
    }, get liftY() { return lift.position.y; } };
}
