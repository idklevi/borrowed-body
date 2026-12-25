// How the loading docks look: open sky, open water, and a foundry across the bay that turns out to be where you are going.
import * as THREE from 'three';
import { G, GLYPH_LIB, row } from '../glyph.js';
import { DEEP, GREEN, RED, TEAL, box, cyl, damp, glow, mesh, rnd, ss, tint } from '../shapes.js';
import { AT, TRACK } from './ch6.js';

const AMBER = 0xffa53a, LAMP = 0xffa24e, STEEL = 0x6f8fa3, DARK = 0x3f5b70;
/** Dusk, then night, then the first light. pale: the horizon. mid and high: the sky above it. sun: how bright the glow is. */
const HOURS = [
  { pale: [1.0, .56, .28], mid: [.24, .50, .60], high: [.17, .30, .46], sun: 1, at: .16, stars: .35 },
  { pale: [.46, .78, .80], mid: [.19, .40, .47], high: [.12, .21, .38], sun: .5, at: .16, stars: 1 },
  { pale: [1.0, .68, .40], mid: [.42, .52, .68], high: [.20, .36, .50], sun: 1.5, at: .06, stars: .25 },
];

/** Sky and sea in one: every letter on the screen looks out in one direction and takes its light from there. */
function sky() {
  const u = { ...G, uPale: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uSun: { value: 1 }, uWhere: { value: .16 }, uStars: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(190, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition + position, 1.0); }',
    fragmentShader: /* glsl */`varying vec3 d; uniform vec3 uAir, uPale, uMid, uHigh; uniform float uTime, uCell, uSun, uWhere, uStars; ${GLYPH_LIB}
      void main(){
        vec2 size = uCell*vec2(10.0, 17.0), g = gl_FragCoord.xy/size, c = floor(g), off = (c + .5)*size - gl_FragCoord.xy; vec3 r = normalize(d + dFdx(d)*off.x + dFdy(d)*off.y);
        float h = r.y, az = atan(r.x, -r.z), low = exp(-abs(h)*11.0), side = az - uWhere, sun = exp(-side*side*2.6)*uSun, slot, rowAt; vec3 col, back;
        if (h > 0.0) {
          vec2 q = vec2(az*3.2 + uTime*.012, h*17.0); float n = vnoise(q)*.55 + vnoise(q*2.3 + 7.0)*.3 + vnoise(q*5.1 - uTime*.03)*.15, cloud = smoothstep(.46, .74, n)*smoothstep(.0, .05, h)*smoothstep(1.1, .25, h);
          vec3 base = mix(mix(uHigh, uMid, exp(-h*4.2)), uPale, low*(.35 + .65*sun)); float k = .10 + .52*low*(.45 + .55*sun) + cloud*(.26 + .5*exp(-h*5.0)*(.4 + sun));
          col = mix(base, uPale, cloud*exp(-h*6.0)*.7)*(.34 + k*1.35); back = base*(.034 + .30*low*(.25 + .75*sun)); slot = floor(clamp(k + (hash(c) - .5)*.40, 0.0, .99)*15.0); rowAt = cloud > .2 ? ${row('snow')}.0 : ${row('air')}.0;
          vec2 star = floor(vec2(az, h)*46.0), mid = (star + .15 + .7*vec2(hash(star), hash(star + 9.0)))/46.0, px = vec2(length(dFdx(normalize(d)))*size.x, length(dFdy(normalize(d)))*size.y);
          if (hash(star + 3.0) > .80 && h > .05 && cloud < .3 && abs(az - mid.x) < px.x*.5/max(sqrt(1.0 - h*h), .2) && abs(h - mid.y) < px.y*.5) { slot = 9.0 + floor(hash(star + 5.0)*7.0); rowAt = ${row('snow')}.0; col = vec3(.80, .92, 1.0)*uStars*(.55 + .45*sin(uTime*1.7 + hash(star)*40.0))*(1.0 - low); }
          vec2 moon = vec2(az + .35, h - .215); float R = length(moon), bite = length(moon - vec2(.026, .014)); if (R < .055) { float lit = smoothstep(.045, .055, bite); if (lit > .3) { slot = 13.0; rowAt = ${row('body')}.0; col = vec3(1.0, .93, .78)*1.05; back = vec3(.16, .14, .11); } }
          else col += vec3(.5, .47, .4)*exp(-(R - .055)*22.0)*.22;
        } else {
          float t = (cameraPosition.y + 17.0)/max(-h, .004); vec2 w = cameraPosition.xz + r.xz*t, q = mix(vec2(w.x*.16, w.y*.42), vec2(az*30.0, log(t)*26.0), smoothstep(60.0, 150.0, t));
          float n = vnoise(q + vec2(uTime*.35, uTime*.5))*.6 + vnoise(q*2.1 - vec2(uTime*.5, -uTime*.3))*.4, crest = smoothstep(.52, .80, n), path = exp(-side*side*22.0)*uSun;
          float k = .10 + n*.24 + crest*(.10 + .34*low + .5*path*smoothstep(-.6, -.02, h)) + low*.10; vec3 base = mix(mix(uHigh, uMid, .5), uPale, clamp(low*(.3 + .7*sun) + path*.6, 0.0, 1.0));
          col = base*(.20 + k*1.15); back = base*(.016 + .20*low*(.25 + .75*sun)); slot = floor(clamp(k + (hash(c) - .5)*.14, 0.0, .99)*15.0); rowAt = ${row('water')}.0;
        }
        gl_FragColor = vec4(back + col*glyph(slot, rowAt, g - c, dFdx(g), dFdy(g))*1.15, 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = -.5; return { m, set(h, k) { for (const [id, key] of [['uPale', 'pale'], ['uMid', 'mid'], ['uHigh', 'high']]) { const v = u[id].value; v.r += (h[key][0] - v.r) * k; v.g += (h[key][1] - v.g) * k; v.b += (h[key][2] - v.b) * k; } u.uSun.value += (h.sun - u.uSun.value) * k; u.uWhere.value += (h.at - u.uWhere.value) * k; u.uStars.value += (h.stars - u.uStars.value) * k; } };
}
/** Letters that move by themselves. body sets p (place), s (size), a (light) and slot from the seed aS. */
function letters(count, ramp, color, body, more = {}) {
  const geo = new THREE.InstancedBufferGeometry(), u = { ...G, uInk: { value: new THREE.Color(color) }, uK: { value: 0 }, ...more }; geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, -.5, .5, 0, .5, .5, 0], 3)); geo.setIndex([0, 1, 2, 2, 1, 3]); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(count * 4).map(() => rnd()), 4)); geo.instanceCount = count;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 aS; uniform float uTime, uK; uniform vec3 uPlayer; varying vec2 vF; varying float vA, vS; void main(){ vec3 p; vec2 s; float a = 1.0, slot = 8.0; ${body} vF = position.xy + .5; vA = a; vS = slot; vec4 mv = viewMatrix*vec4(p, 1.0); mv.xy += position.xy*s; gl_Position = a < .02 || -mv.z < 3.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vF; varying float vA, vS; uniform vec3 uInk; ${GLYPH_LIB} void main(){ if (glyph(vS, ${row(ramp)}.0, vF, dFdx(vF), dFdy(vF)) < .4) discard; gl_FragColor = vec4(uInk, vA); }` })); m.frustumCulled = false; m.renderOrder = 2; m.k = u.uK; return m;
}
/** Words built out of little blocks, five rows high. */
const FONT = { E: '111100110100111', X: '101101010101101', I: '111010010010111', T: '111010010010010', D: '110101101101110', O: '111101101101111', C: '111100100100111', K: '101101110101101', 6: '111100111101111' };
const word = (text, x, y, z, s, turn = 0) => [...text].flatMap((ch, i) => [...(FONT[ch] ?? '')].flatMap((on, k) => on === '1' ? [box(0, s * .92, 0, s * .92, -s * .3, s * .3).translate((i * 4 + k % 3 - (text.length * 4 - 1) / 2) * s, (4 - Math.floor(k / 3)) * s, 0).rotateY(turn).translate(x, y, z)] : []));
/** A straight beam between two points. */
const strut = (a, b, w = .2) => { const A = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(A), l = v.length(); return new THREE.BoxGeometry(w, l, w).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
const lattice = (a, b, w, n, t = .16) => { const out = [], at = k => a.map((v, i) => v + (b[i] - v) * k); for (const s of [-w, w]) out.push(strut([a[0], a[1] + s, a[2]], [b[0], b[1] + s, b[2]], t)); for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), s = i % 2 ? w : -w; out.push(strut([p[0], p[1] + s, p[2]], [q[0], q[1] - s, q[2]], t * .7)); } return out; };

export default {
  floor: [0x64869a, 0x4f8a86, 0x7f8c9c], light: [LAMP, LAMP, 0xffc27a], air: [.012, .021, .029], sky: [[.4, .3, .2], [.12, .22, .32]], hall: false,
  arrows: [[0, 14], [0, 9], [-6, -10.4], [-6, -14.4], [-6, -16.6], [3, -37.4], [3, -49.4], [7, -65], [7, -68.5], [-8, -65], [-8, -68.5], [0, -75.4], [0, -79.6]],
  wires: [['S16_gate', { x: -3.9, z: -11.9 }], ['S17_platform', { x: -2.9, z: -38.6 }], ['S18_release', { x: 11.8, z: -57 }]],
  lamps: [[0, -4.4, 10.6], [0, 4.4, 10.6], [0, -11.4, 9.4], [0, 11.4, 9.4], [0, -11.4, -1], [0, 11.4, -1], [0, -11.4, -11.4], [0, 11.4, -11.4], [0, -2.6, -11.4], [1, -11.4, -18.6], [1, 2, -18.6], [1, -11.4, -29.6], [1, 11.4, -28], [1, -11.4, -38.4], [1, 11.4, -38.4], [1, 6, -38.4], [2, -11.4, -48.6], [2, 11.4, -48.6], [2, -11.4, -58], [2, -11.4, -65.4], [2, 11.4, -65.4], [2, -1, -65.4], [2, -10.4, -76.4], [2, 9.4, -76.4]],
  glows: [[-6, 2.4, -13.6], [0, 2.6, 6], [0, 2.4, -6], [-5, 2, -43], [14.5, 2.6, -58.6], [14.5, 2.4, -61.6], [0, 2, -80], [3, 2, -73.4], [0, 2.4, -28]],
  on: {
    speaker(e, fx, own) { own.speak(); fx.sound.play('ready'); },
    reveal(e, fx, own) { own.reveal(); }, points(e, fx) { fx.sound.play('stagger', e.at); fx.sound.play('ready'); fx.spray('steel', { ...e.at, y: .8 }, { n: 40, color: 0xffb060, up: 3 }); },
    bumped(e, fx) { fx.sound.play(e.hard ? 'slam' : 'hit', e.at); fx.shake(e.hard ? .5 : .2); fx.spray('steel', { ...e.at, y: .7 }, { n: e.hard ? 70 : 24, color: 0xffc070, up: 3, wide: 1.4 }); fx.tell(e.hard ? 'They rammed the cart!' : 'They hit the cart', 1.6); },
    landed(e, fx) { fx.sound.play('toll'); fx.shake(.3); fx.tell('The cart is across', 2.4); }, seal(e, fx) { fx.sound.play('toll'); fx.tell('Exit ready. Final seal locked', 4); fx.spray('type', { ...e.at, y: 3 }, { n: 60, color: AMBER, up: 3, wide: 3 }); },
  },
  decor({ add, by }) {
    const air = sky(); add(air.m); air.set(HOURS[0], 1); let hour = 0, talk = 0, seen = 99, slew = 0;

    // ───────── the doorway you come out of ─────────
    add(mesh([box(-9.5, -5.3, DEEP, 13, 9.4, 32), box(5.3, 9.5, DEEP, 13, 9.4, 32), box(-9.5, 9.5, 9, 13, 9.4, 32), box(-40, -9.5, DEEP, 9, 13, 34), box(9.5, 40, DEEP, 10, 13, 34)], { color: DARK, density: 3.4 }), mesh([box(-5.7, -5.2, 0, 9.1, 9.1, 9.5), box(5.2, 5.7, 0, 9.1, 9.1, 9.5), box(-5.7, 5.7, 8.7, 9.2, 9.1, 9.5)], { ramp: 'rim', color: 0xd99a4a, density: 6, fill: 1, emissive: .35 }));

    // ───────── gate, tracks and the switch ─────────
    { const arch = []; for (const x of [-9.2, -2.8]) arch.push(...lattice([x, 0, -13.6], [x, 7.4, -13.6], 0, 1, .34), box(x - .5, x + .5, -.2, .5, -14.1, -13.1)); arch.push(...lattice([-9.6, 6.6, -13.6], [-2.4, 6.6, -13.6], .5, 7, .2)); add(mesh(arch, { color: STEEL, density: 8 })); }
    const sign = add(mesh(word('DOCK6', -6, 7.7, -13.6, .3), { color: LAMP, density: 9, px: 9, emissive: 1.4, fill: 7 }));
    const rails = [], sleepers = [], track = (a, b, c = 99) => { const l = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z), put = g => g.rotateY(yaw).translate(a.x, 0, a.z); for (const s of [-.55, .55]) rails.push(put(box(s - .06, s + .06, 0, .05, s < 0 ? -.5 : -.5, l + .5))); for (let k = .2; k < l; k += .9) sleepers.push(put(box(-.85, .85, 0, .018, k, k + .28))); };
    track(TRACK[0], TRACK[1]); track(TRACK[1], TRACK[2]); track(TRACK[2], TRACK[3]); track(TRACK[3], { x: -5, z: -38.4 }); track({ x: -5, z: -48.6 }, TRACK[4]); track(TRACK[4], { x: 16, z: -60.4 }); track({ x: 9.6, z: -21.5 }, { x: 11.4, z: -21.5 });
    add(mesh(sleepers, { ramp: 'wood', color: 0x8a6f52, density: 7, fill: .5 }), mesh(rails, { ramp: 'rim', color: 0xc4d6de, density: 10, fill: 1, emissive: .22 }));
    const lever = add(new THREE.Group()); lever.position.set(AT.points.x, 0, AT.points.z); lever.add(mesh([box(-.45, .45, 0, .45, -.3, .3)], { color: STEEL, density: 10 })); const arm = new THREE.Group(); arm.position.y = .4; lever.add(arm); arm.add(mesh([box(-.06, .06, 0, 1.2, -.06, .06)], { color: 0xb4c8d4, density: 12 })); const knob = mesh([new THREE.SphereGeometry(.2, 12, 9).translate(0, 1.3, 0)], { color: RED, density: 9, emissive: 1.6, fill: 1.6 }); arm.add(knob);
    const way = add(new THREE.Group()); way.position.set(TRACK[1].x, 0, TRACK[1].z); const pointer = mesh([-.4, .4].map(s => box(-.1, .1, .03, .07, -.7, .7).rotateY(s * 1.8).translate(s * 1.05, 0, .1)), { ramp: 'rim', color: RED, density: 7, emissive: 1.2, fill: 1 }); way.add(pointer);

    // ───────── the cart ─────────
    const cart = add(new THREE.Group()), wheels = [], tub = []; for (const x of [-.92, .92]) tub.push(box(x - .06, x + .06, .3, .98, -.95, .95)); for (const z of [-.92, .92]) tub.push(box(-.95, .95, .3, .84, z - .06, z + .06));
    cart.add(mesh([box(-.95, .95, .26, .58, -.95, .95)], { ramp: 'wood', color: 0xb98a5a, density: 7, fill: .6 }), mesh(tub, { ramp: 'type', color: 0xd9b98a, density: 6, fill: .8, emissive: .15 })); for (const x of [-.7, .7]) for (const z of [-.6, .6]) { const w = mesh([new THREE.CylinderGeometry(.24, .24, .14, 14).rotateZ(Math.PI / 2)], { color: 0x9fb4c0, density: 12 }); w.position.set(x, .24, z); cart.add(w); wheels.push(w); }
    cart.add(mesh([box(-.04, .04, .9, 2.0, -.94, -.86)], { color: 0xb4c8d4, density: 14 })); const beacon = mesh([new THREE.SphereGeometry(.17, 12, 9).translate(0, 2.05, -.9)], { color: GREEN, density: 9, emissive: 2, fill: 2 }); cart.add(beacon);

    // ───────── the platform over the gap ─────────
    const ferry = add(new THREE.Group()); ferry.add(mesh([box(-2.1, 2.1, -.34, -.02, -2.15, 2.15)], { ramp: 'stone', cut: false, color: 0x86a5a6, density: 7, fill: .8 }), mesh([box(-2.2, -2.0, -.36, .14, -2.2, 2.2), box(2.0, 2.2, -.36, .14, -2.2, 2.2)], { color: TEAL, density: 9, emissive: .6 }), mesh([box(-.61, -.49, 0, .05, -2.2, 2.2), box(.49, .61, 0, .05, -2.2, 2.2)], { ramp: 'rim', color: 0xc4d6de, density: 10, fill: 1, emissive: .22 }));
    { const f = []; for (const x of [-7.6, -2.4]) f.push(box(x - .12, x + .12, -.5, -.2, -48.4, -38.6), ...[-39.2, -47.8].map(z => box(x - .2, x + .2, DEEP, .5, z - .2, z + .2))); add(mesh(f, { color: STEEL, density: 7 })); }
    { const s = []; for (const z of [-38.75, -48.25]) for (const [a, b] of [[-12, -7.6], [-2.2, 1.4], [4.7, 12]]) for (let x = a + .3; x < b; x += 1.1) s.push(box(-.28, .28, 0, .015, -.1, .1).rotateY(.7).translate(x, 0, z)); add(mesh(s, { ramp: 'rim', color: AMBER, density: 7, fill: 1, emissive: .3 })); }

    // ───────── the cargo lift, over the water ─────────
    const L = { x0: 12, x1: 17, z0: -63, z1: -57 }; add(mesh([box(L.x0, L.x1, -.32, 0, L.z0, L.z1)], { ramp: 'type', color: 0xcdbb8e, density: 3.4, fill: .6 }));
    { const t = []; for (const [x, z] of [[17.3, -57], [17.3, -63], [12.2, -63.4]]) { t.push(box(x - .22, x + .22, DEEP, 11, z - .22, z + .22)); for (let y = -14; y < 11; y += 2.6) t.push(box(x - .36, x + .36, y, y + .2, z - .36, z + .36)); } t.push(...lattice([17.3, 10, -57], [17.3, 10, -63], .5, 5, .18), ...lattice([12.2, 10, -63.4], [17.3, 10, -63.4], .5, 5, .18)); for (const x of [13, 16.2]) t.push(box(x - .04, x + .04, 3.4, 10, -63.1, -63.02)); add(mesh(t, { color: 0xb0865a, density: 7 }));
      const k = []; for (const [x0, x1, z0, z1] of [[16.8, 17, -63, -57], [12, 17, -63, -62.8]]) k.push(box(x0, x1, 0, .16, z0, z1), box(x0, x1, .68, .76, z0, z1)); k.push(box(12, 17, 0, .1, -57.1, -56.95)); for (let z = -62.8; z < -57; z += 1.4) k.push(box(16.85, 16.97, 0, .72, z, z + .1)); add(mesh(k, { ramp: 'rim', color: 0xd9a447, density: 10, fill: 1, emissive: .3 })); }
    const exit = add(mesh(word('EXIT', 14.7, 7.2, -63.2, .36), { color: RED, density: 9, px: 9, emissive: 1.6, fill: 7 })), seal = add(new THREE.Group()); seal.position.set(14.7, 5.2, -63.2); const ring = mesh([new THREE.TorusGeometry(.95, .17, 10, 34, Math.PI * 1.68).rotateZ(Math.PI * .66)], { color: RED, density: 9, emissive: 1.6, fill: 1.4 }); seal.add(ring); const bolts = [0, 1, 2].map(i => { const m = mesh([box(-.13, .13, .5, 1.5, -.13, .13)], { color: STEEL, density: 10 }); m.rotation.z = i * 2.094; seal.add(m); return m; });
    const panel = add(mesh([box(AT.panel.x - .5, AT.panel.x + .5, .7, 1.2, AT.panel.z - .2, AT.panel.z + .1)], { ramp: 'cloth', color: RED, density: 9, emissive: 1.2, fill: 1.4 })); add(mesh([box(AT.panel.x - .12, AT.panel.x + .12, 0, .8, AT.panel.z - .1, AT.panel.z + .06)], { color: STEEL, density: 10 }));
    add(mesh(by('bench').flatMap(b => [box(b.x0, b.x1, .42, .55, b.z0, b.z1), box(b.x0 + .2, b.x0 + .4, 0, .42, b.z0 + .1, b.z1 - .1), box(b.x1 - .4, b.x1 - .2, 0, .42, b.z0 + .1, b.z1 - .1)]), { ramp: 'wood', color: 0xb08a5e, density: 8, fill: .6 }));

    // ───────── the control wing, and the lit doorway you end at ─────────
    const wall = [], trim = [], lit = [], dim = [], tower = (x0, x1, z0, z1, top, k = .5, base = DEEP) => { wall.push(box(x0, x1, base, top, z0, z1)); trim.push(box(x0 - .3, x1 + .3, top, top + .5, z0 - .3, z1 + .3)); for (let y = Math.max(base + 2, -10); y < top - 1.6; y += 2.3) for (let x = x0 + .7; x < x1 - 1; x += 1.7) (rnd() < k ? lit : dim).push(box(x, x + 1, y, y + 1.4, z1, z1 + .08)); };
    tower(-12, -2.9, -92, -78, 6.4, .4); tower(2.9, 9, -92, -78, 5, .4); wall.push(box(-2.9, 2.9, 3.4, 8.6, -92, -77.9)); trim.push(box(-3.3, 3.3, 8.6, 9.1, -92, -77.6)); tower(-9, -3.6, -98, -90, 15, .45); tower(-26, -13.4, -100, -82, 4.4, .5); tower(-40, -27, -98, -80, 8, .5); tower(-3, 6, -106, -96, 11, .4); tower(-58, -42, -104, -84, 8, .5);
    for (const [x, z, h, r] of [[-7.6, -88, 20, .8], [-19, -94, 24, 1.2], [-34, -92, 27, 1.4], [5.4, -88, 11.5, .6]]) wall.push(cyl(r, h + 17, x, (h - 17) / 2, z, 12)), trim.push(cyl(r + .2, .6, x, h, z, 12));
    const inner = add(mesh([box(-2.5, 2.5, 0, 3.3, -84.2, -84)], { ramp: 'cloth', color: 0xffc27a, density: 5, emissive: 1.7, fill: 2 }), mesh([box(-2.9, -2.5, -.2, 3.4, -84, -78), box(2.5, 2.9, -.2, 3.4, -84, -78)], { ramp: 'wood', color: 0xd99a5a, density: 6, emissive: .4 }));
    // ───────── the foundry across the water, where people live ─────────
    const homes = [], far = (x, z, w, top) => { homes.push(box(x - w, x + w, DEEP, top, z - 3, z + 3)); const s = Math.max(Math.abs(z) / 70, 1), side = Math.abs(x) > 60 && z > -70; for (let y = -8; y < top - 2 * s; y += 3 * s) for (let k = -w + .5; k < w - 1.4; k += 2.4 * s) if (rnd() < .42) lit.push(side ? box(x - Math.sign(x) * w - .06, x - Math.sign(x) * w + .06, y, y + 1.6 * s, z + k * .3, z + k * .3 + 1.2 * s) : box(x + k, x + k + 1.3 * s, y, y + 1.7 * s, z + 3, z + 3.1)); };
    for (let i = 0; i < 17; i++) { const x = -104 + i * 5.2 + rnd(-1, 1); far(x, -118 - rnd(0, 14), rnd(2.4, 4), rnd(-4, 9) + (x < -30 ? 5 : 0)); } for (let i = 0; i < 7; i++) far(62 + i * 7.5 + rnd(-1, 1), -112 - rnd(0, 16), rnd(2.4, 4.2), rnd(-7, 5)); for (let i = 0; i < 9; i++) { far(-72 - rnd(0, 12), 6 - i * 13, rnd(3, 5), rnd(-3, 13)); far(78 + rnd(0, 10), -18 - i * 11, rnd(3, 5), rnd(-8, 4)); }
    for (const [x, h] of [[-88, 24], [-66, 31], [-47, 22], [84, 12]]) homes.push(cyl(1.5, h + 17, x, (h - 17) / 2, -122, 10));
    add(mesh(wall, { color: 0x4d6c80, density: 2.8, emissive: .12 }), mesh(trim, { color: 0x86a3b2, density: 4, emissive: .12 }), mesh(homes, { color: 0x3c566a, density: 1.8, emissive: .16 }), mesh(dim, { ramp: 'cloth', color: 0x587284, density: 4, fill: 1 })); const windows = add(mesh(lit, { ramp: 'cloth', color: 0xffbe6e, density: 4, emissive: 1.4, fill: 2 }));

    // ───────── cranes: two that stand, one that swings its load ─────────
    { const c = [], crane = (x, z, h, s) => { for (const dx of [-2.4, 2.4]) for (const dz of [-2.4, 2.4]) c.push(strut([x + dx, DEEP, z + dz], [x + dx * .55, h, z + dz * .55], .5)); for (let y = -10; y < h - 3; y += 6) { c.push(strut([x - 2.2, y, z + 2], [x + 2, y + 6, z + 2], .22), strut([x + 2.2, y, z + 2], [x - 2, y + 6, z + 2], .22)); } c.push(box(x - 2.4, x + 2.4, h, h + 2.4, z - 2.4, z + 2.4), ...lattice([x + s * 8, h + 3, z], [x - s * 15, h + 9, z - 7], .8, 12, .26), strut([x, h + 2, z], [x, h + 12, z], .4), strut([x, h + 12, z], [x - s * 14, h + 9.4, z - 6.6], .1), strut([x, h + 12, z], [x + s * 8, h + 3.6, z], .1), box(x + s * 8 - 1.3, x + s * 8 + 1.3, h + .6, h + 3, z - 1.3, z + 1.3)); };
      crane(-27, -30, 11, 1); crane(29, -72, 9, 1); crane(-46, -62, 13, -1); add(mesh(c, { color: 0x7a6a58, density: 4.5, emissive: .1 })); }
    const boom = add(new THREE.Group()); boom.position.set(25, 0, -27); add(mesh([...[-2, 2].flatMap(a => [-2, 2].map(b => strut([25 + a, DEEP, -27 + b], [25 + a * .6, 9, -27 + b * .6], .5)))], { color: 0x7a6a58, density: 4.5, emissive: .1 })); boom.add(mesh([box(-2, 2, 9, 11.2, -2, 2), ...lattice([5.5, 11.8, 0], [-15, 15.6, 0], .7, 12, .24), strut([0, 11, 0], [0, 18, 0], .36), strut([0, 18, 0], [-14, 16.2, 0], .09), strut([0, 18, 0], [5, 12.4, 0], .09), box(4, 6.4, 9.4, 12, -1.1, 1.1)], { color: 0xc08a4c, density: 6, emissive: .15 }), mesh([box(-1.4, 1.4, 9.5, 10.6, 2, 2.08)], { ramp: 'cloth', color: 0xffc27a, density: 6, emissive: 1.6, fill: 2 }));
    const load = new THREE.Group(); load.position.set(-14, 15.2, 0); boom.add(load); load.add(mesh([box(-.05, .05, -10, 0, -.05, .05)], { color: 0x9fb4c0, density: 10, emissive: .2 }), mesh([box(-1.6, 1.6, -12.6, -10, -1.2, 1.2)], { ramp: 'type', color: 0xd98a4e, density: 1.6, fill: .5, emissive: .25 }));
    // Barges and buoys on the water, stacked with boxes of type
    { const hull = [], stack = [[], [], []], bulbs = []; for (const [x, z, l, n] of [[-22, -8, 9, 7], [23, 2, 8, 6], [-25, -52, 10, 8], [34, -46, 9, 7], [22, -88, 11, 9], [44, -102, 12, 9]]) { hull.push(box(x - 3.4, x + 3.4, DEEP, DEEP + 2.2, z - l, z + l), box(x - 2, x + 2, DEEP + 2, DEEP + 6.4, z + l - 4, z + l - 1)); bulbs.push(new THREE.SphereGeometry(.36, 10, 8).translate(x, DEEP + 7.2, z + l - 2.5)); for (let i = 0; i < n; i++) { const w = i % 2 ? 1 : -1, k = z - l + 1.6 + Math.floor(i / 2) * 2.7; if (k > z + l - 5) continue; for (let y = 0; y <= Math.floor(rnd(0, 2.9)); y++) stack[Math.floor(rnd(0, 2.99))].push(box(x + w * 1.6 - 1.4, x + w * 1.6 + 1.4, DEEP + 2.2 + y * 2.3, DEEP + 4.4 + y * 2.3, k - 1.2, k + 1.2)); } }
      add(mesh(hull, { color: 0x4c6576, density: 3.4, emissive: .15 }), ...[0xc27a4a, 0x4f9a90, 0xb9a06a].map((color, i) => mesh(stack[i], { ramp: 'type', color, density: 1.8, fill: .5, emissive: .3 })), mesh(bulbs, { color: LAMP, density: 4, emissive: 2, fill: 2 })); }

    // ───────── loudspeakers, windsocks, bollards ─────────
    const horns = add(mesh([[-11.4, 9.4], [11.4, -11.4], [-11.4, -18.6], [6, -38.4], [11.4, -48.6]].flatMap(([x, z]) => [new THREE.CylinderGeometry(.34, .1, .5, 12).rotateX(Math.PI / 2).translate(x, 3.0, z + .25), box(x - .05, x + .05, 2.5, 3.1, z - .05, z + .05)]), { color: 0xb4c8d4, density: 12, emissive: .2 }));
    const posts = [], socks = [[-11.6, -5.6], [11.6, -24], [-11.6, -52.6]].map(([x, z]) => { posts.push(box(x - .05, x + .05, 0, 4.6, z - .05, z + .05)); const g = add(new THREE.Group()); g.position.set(x, 4.4, z); g.add(mesh([0, 1, 2, 3].map(i => new THREE.CylinderGeometry(.30 - i * .04, .34 - i * .04, .5, 12, 1, true).rotateZ(Math.PI / 2).translate(.3 + i * .5, 0, 0)), { ramp: 'cloth', side: THREE.DoubleSide, color: 0xf08a4a, density: 8, fill: 1, emissive: .5 })); return g; });
    for (const [x, z] of [[-11.2, 5], [11.2, 5], [-11.2, -34], [11.2, -32.4], [-11.2, -61], [-11.2, -50.6]]) posts.push(cyl(.26, .7, x, .35, z, 12), cyl(.36, .14, x, .72, z, 12)); add(mesh(posts, { color: 0x8fa8b6, density: 10 }));

    // ───────── wind, smoke and gulls ─────────
    const wind = add(letters(190, 'air', 0xbfe0e6, `vec3 B = vec3(34.0, 7.0, 26.0), at = aS.xyz*B + vec3(uTime*(3.0 + 3.0*aS.w), sin(uTime*1.1 + aS.w*30.0)*.5, uTime*.7), from = vec3(uPlayer.x - 17.0, 0.2, uPlayer.z - 19.0); p = from + mod(at - from, B); a = (.10 + uK*.75)*smoothstep(0.0, 1.0, p.y + .4)*step(aS.w, .35 + uK); s = vec2(.30 + uK*.5, .16); slot = 10.0 + floor(aS.w*3.0);`));
    add(letters(230, 'snow', 0x9fb6c2, `float n = floor(aS.x*5.0), k = fract(aS.y + uTime*.022); vec3 from = n < 1.0 ? vec3(-7.6, 20.4, -88.0) : n < 2.0 ? vec3(-19.0, 24.4, -94.0) : n < 3.0 ? vec3(-34.0, 27.4, -92.0) : n < 4.0 ? vec3(-66.0, 31.5, -122.0) : vec3(-47.0, 22.5, -122.0); p = from + vec3(k*26.0 + (aS.z - .5)*(1.0 + k*6.0), k*7.0 + (aS.w - .5)*(1.0 + k*4.5) + sin(uTime*.4 + aS.w*9.0)*k, 0.0); a = (1.0 - k)*.62*smoothstep(0.0, .06, k); s = vec2(.8, 1.25)*(.8 + k*1.3); slot = 6.0 + floor(aS.w*9.0);`));
    add(letters(16, 'leaf', 0xe6eef0, `float t = uTime*(.10 + .05*aS.x) + aS.y*6.283; p = vec3(sin(t)*(16.0 + 14.0*aS.z) + 6.0, 6.0 + aS.w*7.0 + sin(t*3.0), uPlayer.z - 34.0 + cos(t)*14.0); s = vec2(.75, .28 + .34*abs(sin(uTime*(3.0 + aS.x*2.0) + aS.w*20.0))); a = .85; slot = 9.0;`));

    let push = 0, busy = 0, spin = 0, wasS = 0;
    return {
      speak() { talk = 3.4; }, reveal() { seen = 0; },
      update(g, dt, t) {
        const r = g.room - 15, c = g.cart, T = g.told; if (hour !== r) { if (Math.abs(hour - r) > 1 || g.t < .1 && hour > r) air.set(HOURS[r], 1); hour = r; } air.set(HOURS[r], 1 - Math.exp(-.35 * dt)); seen += dt; talk = Math.max(talk - dt, 0); busy = damp(busy, g.alive.length ? 1 : 0, 2, dt);
        push = damp(push, r === 2 ? .12 : g.gusting ? .35 + g.gust * .65 : .12, 3, dt); wind.k.value = push; socks.forEach((s, i) => { s.rotation.z = -.9 + push * .95 + Math.sin(t * (4 + push * 9) + i) * .06; s.rotation.y = Math.sin(t * .7 + i) * .25 * (1 - push); }); glow(horns, talk ? .8 + Math.abs(Math.sin(t * 17)) * 1.4 : .2); glow(sign, 1.1 + Math.sin(t * 2.2) * .2); glow(windows, 1.35 + Math.sin(t * .8) * .12);
        cart.position.set(c.x, c.jam ? Math.sin(t * 60) * .03 : 0, c.z); spin += Math.abs(c.s - wasS) < 1 ? (c.s - wasS) / .24 : 0; wasS = c.s; wheels.forEach(w => { w.rotation.x = -spin; }); const bad = c.why && c.why !== 'points'; tint(beacon, c.why === 'held' ? 0xb48cff : bad ? RED : c.why ? AMBER : GREEN); glow(beacon, c.why ? 1.6 + Math.sin(t * 9) * 1.1 : 1.8);
        ferry.position.set(-5, 0, r > 1 || T.landed ? -45.8 : -41.2 - g.ferry * 4.6); const on = g.turned || r > 1; arm.rotation.z = damp(arm.rotation.z, on ? .7 : -.7, 9, dt); tint(knob, on ? GREEN : RED); way.rotation.y = damp(way.rotation.y, on ? Math.PI : Math.PI / 2 * 3, 8, dt); tint(pointer, on ? GREEN : RED); glow(knob, on ? 1 : c.why === 'points' ? 1.8 + Math.sin(t * 8) * 1.2 : 1.2);
        const ready = r === 2 && !!T.ready, k = r === 2 ? ss(g.crank, 0, 1) : 0, col = ready ? AMBER : RED; for (const m of [exit, ring, panel]) { tint(m, col); glow(m, 1.3 + Math.sin(t * (k > 0 && !ready ? 14 : 2)) * .35); } ring.rotation.z = k * 1.2 + (ready ? Math.sin(t * .6) * .05 : 0); bolts.forEach((m, i) => { m.scale.y = 1 - k * (i ? .55 : 0); });
        slew += dt * .09; boom.rotation.y = -.55 + Math.sin(slew) * .5; load.rotation.z = Math.sin(t * .8) * (.02 + push * .06); glow(inner, 1.5 + Math.sin(t * 1.3) * .2);
      },
      shot(g) {
        const p = g.p, r = g.room - 15, T = g.told;
        if (r === 0 && seen < 2.6) return { from: [p.x * .25, 4.3, p.z + 11.5], to: [p.x * .2, 3.7, p.z - 12], rate: 5 };
        if (r === 2 && (T.leave || g.done)) return { from: [15.4, 1.95, -50.6], to: [5.4, 3.1, -77], rate: 1.6 };
        if (r === 2 && g.gaze > 0) return { from: [-8.4, 2.6, -47.5], to: [-13.5, 4.6, -90], rate: 2 };
        if (r === 0 && !T.out) return { back: 1, high: .7 }; if (r === 2) return { back: 1.3, high: .56, dz: -.6 };
        return { back: 1.14 + busy * .12, high: .58 + busy * .18, dz: -.8 };
      },
    };
  },
};
