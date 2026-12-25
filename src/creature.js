// Loose, Pip and Dot: living type. Every unit of matter is a fixed number of real blocks, so you can see exactly how much body there is.
// A body is a tapered trunk with an open, glowing core for a face, two strong forelimbs and two short feet.
import * as THREE from 'three';

export const PER = 22;                                   // blocks in one unit of matter
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), GOLDEN = Math.PI * (3 - Math.sqrt(5)), ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const SHAPE = {                                          // tall: height over width. low, top: how far the trunk narrows. arm, foot: share of the blocks
  light:    { tall: 1.85, low: .42, top: .74, arm: .165, foot: .050, reach: 1.02, lean: .10, stance: .55, bend: .5 },
  balanced: { tall: 1.18, low: .55, top: .72, arm: .195, foot: .050, reach: 1.0, lean: .12, stance: .55, bend: .6 },
  heavy:    { tall: .96,  low: .52, top: .80, arm: .225, foot: .045, reach: 1.06, lean: .22, stance: .5, bend: .55 },
  pip:      { tall: 1.0,  low: .80, top: .70, arm: .15,  foot: .055, reach: .92, lean: .04, stance: .5, bend: .7 },
  dot:      { tall: .98,  low: .78, top: .80, arm: .08,  foot: .070, reach: .7, lean: .02, stance: .5, bend: .4 },
  tick:     { tall: 1.42, low: 1.0, top: 1.0, arm: .085, foot: .050, reach: .62, lean: .06, stance: .62, bend: .9, square: 1 },
  kit:      { tall: 1.25, low: .62, top: .95, arm: .12, foot: .055, reach: .86, lean: .05, stance: .55, bend: .7, square: .5 },
  loop:     { tall: .80, low: .92, top: .86, arm: .10, foot: .060, reach: .8, lean: .02, stance: .6, bend: .5 },
  worker:   { tall: 1.15, low: .70, top: .80, arm: .15, foot: .055, reach: .95, lean: .06, stance: .55, bend: .7 },
  mara:     { tall: .92, low: .72, top: .84, arm: .19, foot: .055, reach: 1.0, lean: .10, stance: .6, bend: .7 },
  gauge:    { tall: 1.55, low: .92, top: 1.0, arm: .13, foot: .050, reach: .95, lean: .0, stance: .6, bend: .15, square: 1 },
  nim:      { tall: 2.05, low: .50, top: .34, arm: .055, foot: .045, reach: .50, lean: .0, stance: .34, bend: 1.0, curve: 1.25 },
};
const DEEP = .84, Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
const profile = (S, u) => u < .62 ? lerp(S.low, 1, ss(u, 0, .62)) : lerp(1, S.top, ss(u, .62, 1));

/** Stack a trunk of radius R in rows, leaving an opening for the core. */
function trunk(S, R, s, eye) {
  const out = [], H = R * 2 * S.tall, rows = Math.max(Math.round(H / s), 1), eyeY = H * .60, arc = u => (S.curve ?? 0) * R * (2 * u - 1) ** 2;                               // a crescent bends to one side at both ends
 
  for (let i = 0; i < rows; i++) {
    const y = (i + .5) / rows * H, r = R * profile(S, (i + .5) / rows), k = Math.max(Math.round(Math.PI * 2 * r * .93 / s), 3);
    for (let j = 0; j < k; j++) { const a = (j + (i % 2) / 2) / k * Math.PI * 2, sq = S.square ? 1 + (1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) - 1) * S.square : 1, x = Math.sin(a) * r * sq + arc((i + .5) / rows), z = Math.cos(a) * r * DEEP * sq; if (z > 0 && Math.hypot(x, y - eyeY) < eye + s * .42) continue; out.push({ x, y, z, nx: Math.sin(a), ny: 0, nz: Math.cos(a) }); }
  }
  const top = R * S.top, hole = Math.max(top * .40, s * .62);                                                          // a rounded lid, open in the middle so the core shines out of the top
  for (let r = top - s * .45, up = .22; r > hole + s * .3; r -= s * .95, up += .3) { const k = Math.max(Math.round(Math.PI * 2 * r * .95 / s), 3); for (let j = 0; j < k; j++) { const a = (j / k + up) * Math.PI * 2; out.push({ x: Math.sin(a) * r + arc(1), y: H + s * up, z: Math.cos(a) * r * DEEP, nx: Math.sin(a) * .4, ny: .9, nz: Math.cos(a) * .4 }); } }
  return { out, H, eyeY, hole };
}
function column(m, s, len, r0, r1, part, out) {           // blocks wound around a bone, from its start to its end
  for (let j = 0; j < m; j++) { const u = (j + .5) / m, r = m < 5 ? 0 : lerp(r0, r1, u), a = j * GOLDEN; out.push({ part, x: Math.cos(a) * r, y: -u * len, z: Math.sin(a) * r, nx: Math.cos(a), ny: 0, nz: Math.sin(a), size: 1 }); }
}
function ball(m, s, y, part, out, pale) { const R = m < 2 ? 0 : s * Math.sqrt(m / 7.0) * .96; for (let j = 0; j < m; j++) { const v = 1 - 2 * (j + .5) / m, q = Math.sqrt(1 - v * v), a = j * GOLDEN; out.push({ part, x: Math.cos(a) * q * R, y: y + v * R, z: Math.sin(a) * q * R, nx: Math.cos(a) * q, ny: v, nz: Math.sin(a) * q, size: 1.05, pale }); } return R; }

function layout(n, S, s, kind) {
  const arm = Math.max(Math.round(n * S.arm), 1), foot = Math.max(Math.round(n * S.foot), 1), stem = kind === 'pip' ? 5 : 0, want = Math.max(n - arm * 2 - foot * 2 - stem, 1), eye = s * 1.02 + Math.sqrt(want) * s * .055;
  let lo = s * .3, hi = s * 12; for (let i = 0; i < 26; i++) { const R = (lo + hi) / 2; if (trunk(S, R, s, eye).out.length <= want) lo = R; else hi = R; }
  const R = lo, t = trunk(S, R, s, eye), slots = t.out.map(q => ({ part: 'trunk', size: 1, ...q })), rise = s * 1.05, shoulder = t.H * .74, thick = s * Math.sqrt(arm) * .17, reachTo = (shoulder + rise) * S.reach, upper = reachTo * .42, fist = Math.max(Math.round(arm * .5), 1), u = Math.max(Math.round(arm * .2), 1), f = Math.max(arm - fist - u, 0), ballR = s * Math.sqrt(fist / 7) * .96, fore = Math.max(reachTo - upper - ballR, s * 1.2);
  for (const side of ['L', 'R']) { column(u, s, upper, thick * .8, thick * .8, 'up' + side, slots); column(f, s, fore, thick * .8, thick * 1.5, 'fo' + side, slots); ball(fist, s, -fore - ballR * .3, 'fo' + side, slots, true); ball(foot, s, 0, 'ft' + side, slots, true); }
  for (let j = 0; j < stem; j++) slots.push({ part: 'stem', x: 0, y: t.H + s * (.7 + j * .62), z: -s * j * j * .11, nx: 0, ny: 0, nz: 1, size: j === stem - 1 ? 1.25 : .55, glow: j === stem - 1 ? 1.3 : 0, pale: true });
  for (let j = slots.length; j < n; j++) { const a = j * GOLDEN; slots.push({ part: 'trunk', x: Math.cos(a) * R * .8, y: t.H * .08, z: Math.sin(a) * R * .6, nx: Math.cos(a), ny: 0, nz: Math.sin(a), size: .9 }); }
  slots.length = n; for (const q of slots) q.q = new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(q.nx, q.ny, q.nz).normalize());
  return { slots, R, H: t.H, eyeY: t.eyeY, hole: t.hole, eye, rise, shoulder, sx: R * .92 + thick * 1.1 + s * .30, upper, foreLen: fore, ballR };
}
const dir = (side, a, o, v) => v.set(side * Math.sin(o), -Math.cos(a) * Math.cos(o), Math.sin(a) * Math.cos(o));
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _j = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Vector3();
const bone = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() });

export class Creature {
  constructor({ color, pale, core, size = .16, kind = null }) {
    this.size = size; this.kind = kind; this.group = new THREE.Group(); this.core = new THREE.Color(core); this.blocks = []; this.from = []; this.bones = Object.fromEntries(['trunk', 'stem', 'upL', 'upR', 'foL', 'foR', 'ftL', 'ftR'].map(k => [k, bone()]));
    const shades = (c, k) => Array.from({ length: 6 }, (_, i) => new THREE.Color(c).offsetHSL((hash(i) - .5) * .03, 0, (hash(i + 9) - .5) * k)); this.colors = shades(color, .10); this.pales = shades(pale, .06);
    this.glow = new THREE.MeshBasicMaterial({ color: this.core.clone() }); this.eye = new THREE.Group();                       // an open ring with a piece missing, and a pupil that looks around
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.80, .19, 10, 30, Math.PI * 1.68), this.glow); ring.rotation.z = Math.PI * .66;
    this.pupil = new THREE.Mesh(new THREE.SphereGeometry(.31, 14, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.65, 1.5) })); this.eye.add(ring, this.pupil);
    this.dark = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x071012 })); this.vent = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), this.glow); this.group.add(this.eye, this.dark, this.vent, this.shade = shadow());        // you never see through the gaps between blocks
    this.t = hash(size * 99 + this.core.r) * 20; this.phase = 0; this.blink = 2; this.squash = 0; this.flash = 0; this.lookX = this.lookY = 0; this.dashK = 0; this.pitch = 0; this.heart = this.eye.position;
  }
  /** The next blocks to grow start from this place, so matter visibly flies in. */
  feed(at, n = 1) { for (let i = 0; i < n * PER; i++) this.from.push(at); this.squash = -.12; }
  bump(k = .16) { this.squash = k; }
  clear() { this.blocks.length = 0; }

  /** o: x, y, z, yaw, mass, form, speed, swing 0..1 or -1, cut, dash, dead, wave, pull, curl */
  update(dt, field, o) {
    const s = this.size, t = this.t += dt, B = this.bones, form = this.kind ?? o.form ?? 'light', S = SHAPE[form], n = o.dead ? 0 : Math.max(Math.round(o.mass * PER), 0), run = Math.min((o.speed ?? 0) / 3, 1.2), key = `${n} ${form}`;
    if (this.key !== key) { this.key = key; this.L = layout(Math.max(n, 1), S, s, this.kind); } const L = this.L; this.group.visible = !o.gone;
    this.phase += (o.speed ?? 0) * dt * 2.3 / (.35 + L.H * .75); this.squash = damp(this.squash, 0, 10, dt); this.flash = damp(this.flash, o.flash ?? 0, 14, dt); this.dashK = damp(this.dashK, o.dash ? 1 : 0, o.dash ? 40 : 12, dt);
    const w = this.phase, sw = o.swing ?? -1, slam = form === 'heavy', breathe = 1 + Math.sin(t * 2.3) * .018, sq = (1 + this.squash) * breathe, wide = 1 / Math.sqrt(1 + this.squash), hop = Math.abs(Math.sin(w)) * L.H * .10 * run, y0 = o.y ?? 0;
    const lean = S.lean + run * .20 + this.dashK * .55 - (o.curl ?? 0) * -.5 + (sw < 0 ? 0 : slam ? (sw < .4 ? -.42 * ss(sw, 0, .34) : .55 * (1 - ss(sw, .68, 1))) : sw < .36 ? -.12 * ss(sw, 0, .36) : .30 * (1 - ss(sw, .6, 1))); this.pitch = damp(this.pitch, lean, sw >= 0 ? 34 : 14, dt);
    const side = o.cut ? 1 : -1, twist = sw >= 0 && !slam ? side * (sw < .36 ? .65 * ss(sw, 0, .33) : .65 - 1.45 * ss(sw, .36, .56) + .8 * ss(sw, .66, 1)) : Math.sin(w) * .13 * run, face = _e.set(0, o.yaw, 0) && new THREE.Quaternion().setFromEuler(_e);
    // The trunk pivots on the ground between the feet; the arms hang from it; the feet stay under it
    B.trunk.q.setFromEuler(_e.set(this.pitch, twist, Math.sin(w) * .06 * run, 'YXZ')).premultiply(face); B.trunk.p.set(0, L.rise + hop, 0).applyQuaternion(face).add(_v.set(o.x, y0, o.z)); B.stem.p.copy(B.trunk.p); B.stem.q.copy(B.trunk.q).multiply(_j.setFromEuler(_e.set(-run * .12 + Math.sin(t * 2.1) * .03, 0, Math.sin(t * 1.7) * .05, 'XYZ')));
    for (const [k, sd] of [['L', -1], ['R', 1]]) {
      let a = -.06 + Math.sin(w + (sd > 0 ? 0 : Math.PI)) * .85 * run - this.pitch * .7, open = .20 + Math.sin(t * 1.9 + sd) * .025, bend = S.bend * (.55 + run * .6), long = 1;
      if (this.dashK > .1) { a = lerp(a, -1.15, this.dashK); bend = lerp(bend, .1, this.dashK); }
      if (o.curl) { a = lerp(a, .9, o.curl); bend = lerp(bend, 1.6, o.curl); open = lerp(open, -.1, o.curl); }
      if (o.wave) { a = 2.7 + Math.sin(t * 9 + sd) * .18; open = .45 + Math.sin(t * 9 + sd * 2) * .2; bend = .2; } if (o.pull) { a = 1.35 + Math.sin(t * 6) * .4; open = .05; bend = .2; }
      if (sw >= 0 && slam) { a = sw < .40 ? 3.05 * ss(sw, 0, .32) : 3.05 - 2.25 * ss(sw, .38, .5) - .8 * ss(sw, .74, 1); open = .12; bend = sw < .4 ? .35 : .12; long = 1 + .22 * ss(sw, .36, .46) * (1 - ss(sw, .7, 1)); }
      else if (sw >= 0 && sd === side) { const up = ss(sw, 0, .3), hit = ss(sw, .34, .54), end = ss(sw, .72, 1); a = lerp(lerp(a, 1.45, up), a, end); open = lerp(.2, 1.25, up) - 1.75 * hit; open = lerp(open, .2, end); bend = lerp(lerp(1.2, .1, hit), S.bend, end); long = 1 + .5 * hit * (1 - end); }
      const up = B['up' + k], fo = B['fo' + k]; up.p.set(sd * L.sx * wide, L.shoulder * sq, 0).applyQuaternion(B.trunk.q).add(B.trunk.p); dir(sd, a, open, _v); _w.copy(_v).applyQuaternion(B.trunk.q); up.q.copy(B.trunk.q).multiply(_j.setFromUnitVectors(DOWN, _v)); up.long = long;
      fo.p.copy(up.p).addScaledVector(_w, L.upper * long); dir(sd, a + bend, open * .55, _v); fo.q.copy(B.trunk.q).multiply(_j.setFromUnitVectors(DOWN, _v)); fo.long = long;
      const c = w + (sd > 0 ? Math.PI : 0), ft = B['ft' + k]; ft.p.set(sd * L.R * S.stance, s * .55 + Math.max(Math.cos(c), 0) * L.H * .16 * run, Math.sin(c) * L.H * .24 * run - this.dashK * L.R * .8).applyQuaternion(face).add(_m.set(o.x, y0, o.z)); ft.q.copy(face);
    }
    while (this.blocks.length < n) { const i = this.blocks.length, at = this.from.shift(); this.blocks.push({ p: at ? new THREE.Vector3(at.x + (hash(i) - .5) * .4, at.y + (hash(i + 3) - .5) * .4, at.z + (hash(i + 7) - .5) * .4) : new THREE.Vector3(0, -99, 0), q: new THREE.Quaternion(), v: at ? 0 : 1 }); }
    if (this.blocks.length > n) this.blocks.length = n; if (this.blocks.length === n) this.from.length = 0;
    for (let i = 0; i < n; i++) {
      const b = this.blocks[i], q = L.slots[i], g = B[q.part], h1 = hash(i + 1), h2 = hash(i * 2.3 + 5), trunkish = q.part === 'trunk' || q.part === 'stem'; _v.set(q.x * (trunkish ? wide : 1), q.y * (trunkish ? sq : g.long ?? 1), q.z * (trunkish ? wide : 1)).applyQuaternion(g.q).add(g.p); if (_v.y < y0 + s * .45) _v.y = y0 + s * .45;
      b.v = Math.min(b.v + dt * 3.2, 1); b.p.lerp(_v, 1 - Math.exp(-(24 + h1 * 14 + this.dashK * 20) * b.v * b.v * dt)); const snap = b.p.distanceToSquared(_v) > 60; if (snap) b.p.copy(_v);
      _q.copy(g.q).multiply(q.q).multiply(_j.setFromEuler(_e.set((h1 - .5) * .22, (h2 - .5) * .22, (hash(i * 5.1) - .5) * .26, 'XYZ'))); b.q.slerp(_q, snap ? 1 : 1 - Math.exp(-20 * b.v * dt));
      field.put(b.p.x, b.p.y, b.p.z, s * q.size * (.93 + h2 * .14), b.q, (q.pale ? this.pales : this.colors)[i % 6], Math.floor(hash(i * 5.1 + 2) * 16), this.flash + (1 - b.v) * .5 + (q.glow ?? 0));
    }
    // The core: set into the trunk, and turned up a little so it can be read from above
    this.blink -= dt; if (this.blink < 0) this.blink = 1.6 + hash(t) * 3.4; const beat = Math.floor(t * .8), look = hash(beat + s * 70) > .55; this.lookX = damp(this.lookX, look ? (hash(beat) - .5) * .5 : 0, 9, dt); this.lookY = damp(this.lookY, look ? (hash(beat + 4) - .5) * .34 : 0, 9, dt);
    const k = L.eye * (n ? 1 : 1.1); this.eye.position.set(0, L.eyeY * sq, L.R * wide * DEEP * .93).applyQuaternion(B.trunk.q).add(B.trunk.p); if (!n) this.eye.position.set(o.x, y0 + .2, o.z); this.eye.quaternion.copy(B.trunk.q).multiply(_j.setFromEuler(_e.set(-.34, 0, 0, 'XYZ'))); this.eye.scale.setScalar(k); this.pupil.position.set(this.lookX, this.lookY, .12); this.pupil.scale.set(1, (this.blink < .11 ? .12 : 1) * (o.sleepy ?? 1), .5);
    this.dark.visible = n > 0; this.dark.scale.set(L.R * (S.curve ? .62 : .90) * wide, L.H * (S.curve ? .30 : .47) * sq, L.R * (S.curve ? .60 : .74) * wide); this.dark.position.set(0, L.H * .54 * sq, 0).applyQuaternion(B.trunk.q).add(B.trunk.p); this.dark.quaternion.copy(B.trunk.q);
    this.vent.visible = n > 0; this.vent.scale.setScalar(L.hole * 1.25); this.vent.position.set((S.curve ?? 0) * L.R, L.H * 1.01 * sq, 0).applyQuaternion(B.trunk.q).add(B.trunk.p); this.vent.quaternion.copy(B.trunk.q); this.shade.position.set(o.x, y0 + .02, o.z); this.shade.scale.setScalar(n ? L.sx * 2.1 + s : .3);
    this.glow.color.copy(this.core).multiplyScalar((1.0 + Math.sin(t * 3) * .1 + this.flash) * (o.dim ?? 1));
  }
}
const shadeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'varying vec2 p; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, .62*(1.0 - smoothstep(.35, 1.0, length(p)))); }' });
/** A soft dark patch under something, so it sits on the floor. */
export function shadow(r = 1) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), shadeMat); m.scale.setScalar(r); m.position.y = .02; return m; }
const N = 14, pileQ = Array.from({ length: N }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler((hash(i) - .5) * .9, hash(i + 5) * 6, (hash(i + 9) - .5) * .9)));
/** A loose heap of blocks: 14 of them for each unit. */
export function clump(field, { x, y, z, units = 1, color, size = .16, spin = 0, glow = 0, seed = 0, flat = 0 }) {
  const n = units * N; if (flat) { let i = 0; for (let row = 0, left = n; left > 0; row++) { const k = Math.min(left, Math.max(Math.ceil(n * .52 / (1 + row * 1.1)), 1)); for (let j = 0; j < k; j++, i++) { const r = Math.sqrt((j + .5) / k) * Math.sqrt(k) * size * .66, a = j * GOLDEN + spin + row; field.put(x + Math.cos(a) * r, size * (.55 + row * .92) + (y - .12) * .6, z + Math.sin(a) * r, size * (.9 + hash(i + seed) * .2), pileQ[(i + seed) % N], color, (i * 5 + seed) % 16, glow); } left -= k; } return; }
  const R = size * Math.cbrt(n) * .55; for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - u * u), a = i * GOLDEN + spin, k = Math.cbrt((i % 7 + 1) / 7) * R; field.put(x + Math.cos(a) * r * k, y + u * k, z + Math.sin(a) * r * k, size * (.9 + hash(i + seed) * .2), pileQ[i % N], color, (i * 5 + seed) % 16, glow); }
}
