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
  // open: how far the arms stand out. hold: where an arm rests when it carries something. stiff: 0 loose, 1 rigid. waver: which hand waves
  kit:      { tall: 1.42, low: .58, top: .92, arm: .10, foot: .060, reach: .70, lean: .06, stance: .50, bend: .8, open: .34 },
  loop:     { tall: .74, low: .80, top: .74, arm: .10, foot: .075, reach: .78, lean: .0, stance: .62, bend: .5, open: .42 },
  stout:    { tall: 1.02, low: .80, top: .78, arm: .13, foot: .070, reach: .76, lean: .06, stance: .55, bend: .7, open: .42, waver: -1, hold: { R: { a: .35, open: .62, bend: 1.9 } } },
  small:    { tall: 1.28, low: .62, top: .86, arm: .12, foot: .070, reach: .76, lean: .05, stance: .52, bend: .7, open: .38, waver: 1, hold: { L: { a: .62, open: -.05, bend: .85 } } },
  lanky:    { tall: 1.80, low: .66, top: .76, arm: .11, foot: .065, reach: .66, lean: .10, stance: .55, bend: .6, open: .32, waver: -1, hold: { R: { a: .80, open: .42, bend: .55 } } },
  mara:     { tall: .84, low: .74, top: .72, arm: .165, foot: .070, reach: .98, lean: .08, stance: .60, bend: .7, open: .46, waver: -1, hold: { R: { a: .45, open: .55, bend: 2.25 } } },
  gauge:    { tall: 2.25, low: .86, top: 1.0, arm: .10, foot: .045, reach: .80, lean: .0, stance: .52, bend: .06, open: .07, square: 1, stiff: 1 },
  nim:      { tall: 2.05, low: .50, top: .34, arm: .055, foot: .045, reach: .50, lean: .0, stance: .34, bend: 1.0, curve: 1.25 },
};
const DEEP = .84, Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
const profile = (S, u) => u < .62 ? lerp(S.low, 1, ss(u, 0, .62)) : lerp(1, S.top, ss(u, .62, 1));

/** A point a share v of the way around the trunk, starting at the front. A square trunk has flat sides. */
function around(S, v) {
  if (!S.square) { const a = v * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); return { x, z, nx: x, nz: z, a: Math.atan2(x, z) }; }
  const p = (((v + .125) % 1 + 1) % 1) * 4, e = Math.floor(p), d = (p - e) * 2 - 1, x = [d, 1, -d, -1][e], z = [1, -d, -1, d][e]; return { x, z, nx: [0, 1, 0, -1][e], nz: [1, 0, -1, 0][e], a: Math.atan2(x, z) };
}
/** Stack a trunk of radius R in rows, leaving an opening for the core. */
function trunk(S, R, s, eye) {
  const out = [], H = R * 2 * S.tall, rows = Math.max(Math.round(H / s), 1), eyeY = H * .60, arc = u => (S.curve ?? 0) * R * (2 * u - 1) ** 2;                               // a crescent bends to one side at both ends
 
  for (let i = 0; i < rows; i++) {
    const y = (i + .5) / rows * H, r = R * profile(S, (i + .5) / rows), k = Math.max(Math.round((S.square ? 7.4 : Math.PI * 2) * r * .93 / s), 3);
    for (let j = 0; j < k; j++) { const c = around(S, (j + (i % 2) / 2) / k), x = c.x * r + arc((i + .5) / rows), z = c.z * r * DEEP; if (z > 0 && Math.hypot(x, y - eyeY) < eye + s * .42) continue; out.push({ x, y, z, nx: c.nx, ny: 0, nz: c.nz, u: (i + .5) / rows, a: c.a }); }
  }
  const top = R * S.top, hole = Math.max(top * .40, s * .62);                                                          // a rounded lid, open in the middle so the core shines out of the top
  for (let r = top - s * .45, up = .22; r > hole + s * .3; r -= s * .95, up += .3) { const k = Math.max(Math.round((S.square ? 7.4 : Math.PI * 2) * r * .95 / s), 3); for (let j = 0; j < k; j++) { const c = around(S, j / k + up), tip = S.square ? .02 : .4; out.push({ x: c.x * r + arc(1), y: H + s * (S.square ? .22 : up), z: c.z * r * DEEP, nx: c.nx * tip, ny: .9, nz: c.nz * tip, u: 1.1, a: c.a }); } }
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
/** What someone wears or carries, drawn as little pictures of blocks (see WEAR in cast.js). Returns more slots, and repaints parts of the trunk. */
function dress(list, L, S, s) {
  const out = [], spin = new THREE.Quaternion(), v = new THREE.Vector3();
  const skin = (u, a) => { const c = Math.min(Math.max(u, 0), 1), k = S.square ? 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) : 1, r = L.R * profile(S, c) * k; return { x: Math.sin(a) * r + (S.curve ?? 0) * L.R * (2 * c - 1) ** 2, z: Math.cos(a) * r * DEEP }; };
  for (const w of list) {
    if (w.paint) { const [u0, u1, a0, a1] = w.paint; for (const q of L.slots) if (q.part === 'trunk' && q.u >= u0 && q.u <= u1 && q.a >= a0 && q.a <= a1) { q.ink = w.ink; q.size = w.size ?? 1; q.glow = w.glow; } continue; }
    if (w.limb) { for (const q of L.slots) if (w.limb.includes(q.part) && (!w.fist || q.pale)) { q.ink = w.ink; q.pale = false; } continue; }
    const p = s * (w.size ?? 1), part = w.on ? 'trunk' : w.part ?? 'trunk', [fx, fy, fz] = w.from ?? [0, part === 'trunk' ? 1 : 0, 0], [ax, ay, az] = w.at ?? [0, 0, 0], base = [fx * L.R * (part === 'trunk' ? profile(S, Math.min(fy || (w.from ? 0 : 1), 1)) : 1) + ax * s, (w.from && !w.from[1] ? 1 : fy) * (part === 'trunk' ? L.H : 0) + ay * s, fz * L.R * DEEP + az * s], more = { part, size: w.size ?? 1, ink: w.ink, glow: w.glow, key: w.word };
    spin.setFromEuler(new THREE.Euler(...(w.turn ?? [0, 0, 0])));
    if (w.ring) { const [n, r, from = 0, to = Math.PI * 2] = w.ring, full = to - from > 6.2; for (let i = 0; i < n; i++) { const a = from + (to - from) * i / (full ? n : n - 1), k = r * L.R; v.set(Math.sin(a) * k, Math.cos(a) * k, 0).applyQuaternion(spin); out.push({ ...more, x: v.x + base[0], y: v.y + base[1], z: v.z + base[2], q: spin.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z, -a)) }); } continue; }
    const rows = w.word ? [w.word] : w.art, wide = Math.max(...rows.map(r => r.length));
    for (let d = 0; d < (w.deep ?? 1); d++) rows.forEach((r, j) => [...r].forEach((ch, i) => {
      if (ch === ' ' || ch === '.') return; const dx = (i - (wide - 1) / 2) * p * .98, dy = ((rows.length - 1) / 2 - j) * p * .98, one = { ...more, ink: w.word ? w.ink : w.inks?.[ch] ?? w.ink, letter: w.word ? LETTERS.indexOf(ch) : undefined };
      if (w.on) { const [u, a0, off] = w.on, a = w.flat ? a0 : a0 + dx / (L.R * profile(S, Math.min(u, 1)) * .92), at = skin(u, a), n = S.square ? around(S, a / Math.PI / 2) : { nx: Math.sin(a), nz: Math.cos(a) }, k = off * s + d * p, side = w.flat ? dx : 0;
        v.set(side, dy, 0).applyQuaternion(spin); out.push({ ...one, x: at.x + n.nx * k + v.x * n.nz + v.z * n.nx, y: u * L.H + v.y, z: at.z + n.nz * k - v.x * n.nx + v.z * n.nz, q: new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(n.nx, 0, n.nz)).multiply(spin) }); }
      else { v.set(dx, dy, d * p).applyQuaternion(spin); out.push({ ...one, x: base[0] + v.x, y: base[1] + v.y, z: base[2] + v.z, q: spin.clone() }); }
    }));
  }
  return out;
}
const LETTERS = 'BORWEDYAKMSTGHNX';                       // the letters a block can carry, in the order of the glyph atlas
// Poses. Each arm: a is the swing forward, open the swing out, bend the elbow, fan the forearm's own swing out. The rest moves the trunk.
const beat = (t, len) => { const c = t / len; return [c - Math.floor(c), Math.floor(c)]; }, arms = (l, r, more) => ({ L: l, R: r, ...more });
const WORK = {
  pull(t) { const h = Math.sin(t * 5); return arms({ a: 1.30 + h * .42, open: .06, bend: .25 }, { a: 1.30 + h * .42, open: .06, bend: .25 }, { pitch: -h * .20, crouch: .05 + h * .05 }); },
  /** Heave the wrench round, ease it back, and every fourth time stop and look at the job. */
  wrench(t) { const [u, n] = beat(t, 1.5), look = n % 4 === 3, k = look ? .25 + Math.sin(u * 12) * .12 : ss(u, .08, .34) - ss(u, .5, .98); return arms({ a: 1.05, open: .12, bend: .55 }, { a: lerp(1.55, .70, k), open: .50, bend: lerp(.75, .30, k), fan: lerp(.45, -.55, k) }, { pitch: look ? .04 : lerp(.06, .34, k), twist: lerp(-.30, .32, k), crouch: look ? 0 : k * .10, roll: look ? -.10 : 0 }); },
  hammer(t) { const [u, n] = beat(t, 1.05), rest = n % 5 === 4, up = rest ? .35 : ss(u, .0, .46) * (1 - ss(u, .50, .60)); return arms({ a: .95, open: .10, bend: .7 }, { a: lerp(.75, 2.15, up), open: .14, bend: lerp(.35, .75, up) }, { pitch: lerp(.30, -.12, up), crouch: rest ? 0 : .10 * ss(u, .54, .62) * (1 - ss(u, .66, .95)) }); },
  /** Pick a letter, set it in the tray. */
  type(t) { const [u, n] = beat(t, .72), k = ss(u, .1, .4) - ss(u, .55, .85); return arms({ a: .78, open: -.10, bend: .80 }, { a: lerp(.85, 1.25, k), open: lerp(-.30, n % 2 ? .55 : .25, k), bend: lerp(1.0, .15, k) }, { pitch: .10 + k * .08, twist: k * .22, roll: Math.sin(t * 2.2) * .03 }); },
  sweep(t) { const h = Math.sin(t * 3.4); return arms({ a: 1.05, open: -.30 - h * .15, bend: .5 }, { a: .85, open: .14 + h * .30, bend: .55 }, { pitch: .20, twist: h * .42, tilt: h * .55, roll: h * .04 }); },
  /** Everything into line: down, forward, out, forward. Each move snaps and holds. */
  align(t) { const [u, n] = beat(t, .85), at = [[.0, .07], [1.57, .05], [1.57, 1.30], [1.57, .05]], p = at[n % 4], was = at[(n + 3) % 4], k = ss(u, 0, .16), arm = () => ({ a: lerp(was[0], p[0], k), open: lerp(was[1], p[1], k), bend: 0 }); return arms(arm(), arm(), { twist: 0, pitch: .02 * Math.sin(Math.min(u / .3, 1) * Math.PI) }); },
};
const BOW = {
  curl: arms({ a: 1.0, open: -.12, bend: 1.7 }, { a: 1.0, open: -.12, bend: 1.7 }, { pitch: .42, crouch: .16 }),
  bow: arms({ a: .75, open: -.42, bend: 1.25 }, { a: .35, open: .25, bend: .55 }, { pitch: .78, crouch: .04 }),
  kneel: arms({ a: .95, open: .05, bend: .35 }, { a: .15, open: .72, bend: .12 }, { pitch: .30, crouch: .20, roll: .05 }),     // the wrench goes down on the floor
  slump: arms({ a: .50, open: .04, bend: .10 }, { a: .50, open: .04, bend: .10 }, { pitch: .50, crouch: .09 }),                // for once, not standing straight
};
const dir = (side, a, o, v) => v.set(side * Math.sin(o), -Math.cos(a) * Math.cos(o), Math.sin(a) * Math.cos(o));
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _j = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Vector3();
const hang = (side, a, o) => _j.setFromEuler(_e.set(-a, 0, side * o, 'XYZ'));                                                // turns a hanging limb the same way as dir, and never flips
const bone = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), long: 1 });

/** Turn a part of the way from one rotation to another. Much cheaper than slerp, and the steps are too small to tell apart. */
function ease(a, b, k) { const f = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -k : k, g = 1 - k, x = a.x * g + b.x * f, y = a.y * g + b.y * f, z = a.z * g + b.z * f, w = a.w * g + b.w * f, n = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); a.set(x * n, y * n, z * n, w * n); }
const NONE = [];
export class Creature {
  constructor({ color, pale, core, size = .16, kind = null, wear = null, face = {}, work = 'pull', bow = 'curl' }) {
    this.size = size; this.kind = kind; this.group = new THREE.Group(); this.core = new THREE.Color(core); this.blocks = []; this.from = []; this.bones = Object.fromEntries(['trunk', 'stem', 'upL', 'upR', 'foL', 'foR', 'ftL', 'ftR', 'haL', 'haR', 'staff'].map(k => [k, bone()])); this.wear = wear; this.work = WORK[work]; this.bow = BOW[bow]; this.k = { wave: 0, pull: 0, curl: 0 };
    const shades = (c, k) => Array.from({ length: 6 }, (_, i) => new THREE.Color(c).offsetHSL((hash(i) - .5) * .03, 0, (hash(i + 9) - .5) * k)); this.colors = shades(color, .10); this.pales = shades(pale, .06); this.inks = new Map((wear ?? []).flatMap(w => [w.ink, ...Object.values(w.inks ?? {})]).filter(c => c !== undefined).map(c => [c, shades(c, .06)]));
    this.glow = new THREE.MeshBasicMaterial({ color: this.core.clone() }); this.eye = new THREE.Group();                       // an open ring with a piece missing, and a pupil that looks around
    const ring = new THREE.Mesh(new THREE.TorusGeometry(face.r ?? .80, face.thick ?? .19, face.sides ? 4 : 10, face.sides ?? 30, face.arc ?? Math.PI * 1.68), this.glow); ring.rotation.z = face.turn ?? Math.PI * .66; this.tilt = face.tilt ?? -.34; this.lid = !!face.lid; this.zoom = face.scale ?? 1; this.proud = face.proud ?? 0;
    this.pupil = new THREE.Mesh(new THREE.SphereGeometry(.31, 14, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.65, 1.5) })); this.eye.add(ring, this.pupil);
    if (face.plate) { this.plate = new THREE.MeshBasicMaterial({ color: face.plate }); const back = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.02, .22, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0d1318 })); back.position.z = -.16; this.eye.add(back); for (const [r, w] of [[1.30, .045], [1.62, .045], [2.02, .10]]) this.eye.add(new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 40), this.plate)); }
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
    if (this.key !== key) { this.key = key; this.L = layout(Math.max(n, 1), S, s, this.kind); this.worn = this.wear && n ? dress(this.wear, this.L, S, s) : NONE; this.all = /* all alike, so the loop below stays fast */ [...this.L.slots, ...this.worn].map((q, i) => ({ bone: B[q.part], soft: q.part === 'trunk' || q.part === 'stem', x: q.x, y: q.y, z: q.z, q: q.q, size: q.size, glow: q.glow ?? 0, tone: (q.ink !== undefined ? this.inks.get(q.ink) : q.pale ? this.pales : this.colors)[i % 6], letter: q.letter ?? Math.floor(hash(i * 5.1 + 2) * 16), h1: hash(i + 1), h2: hash(i * 2.3 + 5), h3: hash(i * 5.1) })); }
    const L = this.L, all = n ? this.all : NONE, count = n && !o.gone ? n + this.worn.length : 0; this.group.visible = !o.gone;
    const K = this.k, calm = 1 - (S.stiff ?? 0); K.wave = damp(K.wave, o.wave ? 1 : 0, 11, dt); K.pull = damp(K.pull, o.pull && !o.wave ? 1 : 0, 11, dt); K.curl = damp(K.curl, o.curl ?? 0, 11, dt); const job = K.pull > .01 ? this.work(t) : null, low = this.bow;
    this.phase += (o.speed ?? 0) * dt * 2.3 / (.35 + L.H * .75); this.squash = damp(this.squash, 0, 10, dt); this.flash = damp(this.flash, o.flash ?? 0, 14, dt); this.dashK = damp(this.dashK, o.dash ? 1 : 0, o.dash ? 40 : 12, dt);
    const w = this.phase, sw = o.swing ?? -1, slam = form === 'heavy', breathe = 1 + Math.sin(t * 2.3) * .018 * (.3 + calm * .7), hopUp = K.wave * calm * Math.max(Math.sin(t * 9), 0), sq = (1 + this.squash) * breathe * (1 - (job?.crouch ?? 0) * K.pull - (low.crouch ?? 0) * K.curl + hopUp * .04), wide = 1 / Math.sqrt(1 + this.squash), hop = Math.abs(Math.sin(w)) * L.H * .10 * run, y0 = o.y ?? 0;
    const lean = S.lean + run * .20 + this.dashK * .55 + low.pitch * K.curl + (job?.pitch ?? 0) * K.pull - .06 * K.wave * calm + (sw < 0 ? 0 : slam ? (sw < .4 ? -.42 * ss(sw, 0, .34) : .55 * (1 - ss(sw, .68, 1))) : sw < .36 ? -.12 * ss(sw, 0, .36) : .30 * (1 - ss(sw, .6, 1))); this.pitch = damp(this.pitch, lean, sw >= 0 ? 34 : 14, dt);
    const side = o.cut ? 1 : -1, twist = sw >= 0 && !slam ? side * (sw < .36 ? .65 * ss(sw, 0, .33) : .65 - 1.45 * ss(sw, .36, .56) + .8 * ss(sw, .66, 1))   : Math.sin(w) * .13 * run * (.2 + calm * .8) + (job?.twist ?? 0) * K.pull, face = _e.set(0, o.yaw, 0) && new THREE.Quaternion().setFromEuler(_e);
    // The trunk pivots on the ground between the feet; the arms hang from it; the feet stay under it
    B.trunk.q.setFromEuler(_e.set(this.pitch, twist, Math.sin(w) * .06 * run * (.2 + calm * .8) + (job?.roll ?? 0) * K.pull + (low.roll ?? 0) * K.curl + K.wave * calm * (.07 * Math.sin(t * 4.5) - .06 * (S.waver ?? 1)), 'YXZ')).premultiply(face); B.trunk.p.set(0, L.rise + hop, 0).applyQuaternion(face).add(_v.set(o.x, y0, o.z)); B.stem.p.copy(B.trunk.p); B.stem.q.copy(B.trunk.q).multiply(_j.setFromEuler(_e.set(-run * .12 + Math.sin(t * 2.1) * .03, 0, Math.sin(t * 1.7) * .05, 'XYZ')));
    for (const [k, sd] of [['L', -1], ['R', 1]]) {
      const H = S.hold?.[k], swing = H ? .22 : .85 - (S.stiff ?? 0) * .45; let a = (H ? H.a : -.06) + Math.sin(w + (sd > 0 ? 0 : Math.PI)) * swing * run - this.pitch * (H ? .25 : .7), open = (H ? H.open : S.open ?? .20) + Math.sin(t * 1.9 + sd) * .025 * calm, bend = H ? H.bend : S.bend * (.55 + run * .6), fan = 0, long = 1;
      const mix = (q, by) => { a = lerp(a, q.a, by); open = lerp(open, q.open, by); bend = lerp(bend, q.bend, by); fan = lerp(fan, q.fan ?? 0, by); };
      if (this.dashK > .1) { a = lerp(a, -1.15, this.dashK); bend = lerp(bend, .1, this.dashK); }
      if (K.curl > .01) mix(low[k], Math.min(K.curl * 1.3, 1));
      if (job) mix(job[k], K.pull);
      if (K.wave > .01 && sd === (S.waver ?? 1)) mix({ a: 2.62, open: .62, bend: .22, fan: calm ? -.15 + Math.sin(t * 9) * .55 : Math.sin(t * 5) * .16 }, K.wave); else if (K.wave > .01 && !H) open += .25 * K.wave * calm;
      if (sw >= 0 && slam) { a = sw < .40 ? 3.05 * ss(sw, 0, .32) : 3.05 - 2.25 * ss(sw, .38, .5) - .8 * ss(sw, .74, 1); open = .12; bend = sw < .4 ? .35 : .12; long = 1 + .22 * ss(sw, .36, .46) * (1 - ss(sw, .7, 1)); }
      else if (sw >= 0 && sd === side) { const up = ss(sw, 0, .3), hit = ss(sw, .34, .54), end = ss(sw, .72, 1); a = lerp(lerp(a, 1.45, up), a, end); open = lerp(.2, 1.25, up) - 1.75 * hit; open = lerp(open, .2, end); bend = lerp(lerp(1.2, .1, hit), S.bend, end); long = 1 + .5 * hit * (1 - end); }
      const up = B['up' + k], fo = B['fo' + k]; up.p.set(sd * L.sx * wide, L.shoulder * sq, 0).applyQuaternion(B.trunk.q).add(B.trunk.p); dir(sd, a, open, _v); _w.copy(_v).applyQuaternion(B.trunk.q); up.q.copy(B.trunk.q).multiply(hang(sd, a, open)); up.long = long;
      fo.p.copy(up.p).addScaledVector(_w, L.upper * long); dir(sd, a + bend, open * .55 + fan, _v); fo.q.copy(B.trunk.q).multiply(hang(sd, a + bend, open * .55 + fan)); fo.long = long; const ha = B['ha' + k]; ha.q.copy(fo.q); ha.p.copy(fo.p).addScaledVector(_v.applyQuaternion(B.trunk.q), (L.foreLen + L.ballR * .3) * long);
      if (sd > 0) { B.staff.p.copy(ha.p); B.staff.q.setFromEuler(_e.set(-.10 - .15 * K.pull - .3 * K.curl, 0, -.10 - (job?.tilt ?? 0) * K.pull, 'XYZ')).premultiply(face); }
      const c = w + (sd > 0 ? Math.PI : 0), ft = B['ft' + k]; ft.p.set(sd * L.R * S.stance, s * .55 + Math.max(Math.cos(c), 0) * L.H * .16 * run, Math.sin(c) * L.H * .24 * run - this.dashK * L.R * .8).applyQuaternion(face).add(_m.set(o.x, y0, o.z)); ft.q.copy(face);
    }
    while (this.blocks.length < count) { const i = this.blocks.length, at = i < n ? this.from.shift() : null; this.blocks.push({ p: at ? new THREE.Vector3(at.x + (hash(i) - .5) * .4, at.y + (hash(i + 3) - .5) * .4, at.z + (hash(i + 7) - .5) * .4) : new THREE.Vector3(0, -99, 0), q: new THREE.Quaternion(), v: at ? 0 : 1 }); }
    if (this.blocks.length > count) this.blocks.length = count; if (this.blocks.length === count) this.from.length = 0;
    const jitter = .3 + calm * .7, turning = 1 - Math.exp(-20 * dt);
    for (let i = 0; i < count; i++) {
      const b = this.blocks[i], q = all[i], g = q.bone, h1 = q.h1, h2 = q.h2, trunkish = q.soft; _v.set(q.x * (trunkish ? wide : 1), q.y * (trunkish ? sq : g.long), q.z * (trunkish ? wide : 1)).applyQuaternion(g.q).add(g.p); if (_v.y < y0 + s * .45) _v.y = y0 + s * .45;
      b.v = Math.min(b.v + dt * 3.2, 1); b.p.lerp(_v, 1 - Math.exp(-(24 + h1 * 14 + this.dashK * 20) * b.v * b.v * dt)); const snap = b.p.distanceToSquared(_v) > 60; if (snap) b.p.copy(_v);
      _q.copy(g.q).multiply(q.q).multiply(_j.setFromEuler(_e.set((h1 - .5) * .22 * jitter, (h2 - .5) * .22 * jitter, (q.h3 - .5) * .26 * jitter, 'XYZ'))); ease(b.q, _q, snap ? 1 : b.v === 1 ? turning : 1 - Math.exp(-20 * b.v * dt));
      field.put(b.p.x, b.p.y, b.p.z, s * q.size * (.93 + h2 * .14), b.q, q.tone, q.letter, this.flash + (1 - b.v) * .5 + q.glow);
    }
    // The core: set into the trunk, and turned up a little so it can be read from above
    this.blink -= dt; if (this.blink < 0) this.blink = 1.6 + hash(t) * 3.4; const beat = Math.floor(t * .8), look = hash(beat + s * 70) > .55; this.lookX = damp(this.lookX, look ? (hash(beat) - .5) * .5 : 0, 9, dt); this.lookY = damp(this.lookY, look ? (hash(beat + 4) - .5) * .34 : 0, 9, dt);
    const k = L.eye * this.zoom * (n ? 1 : 1.1); this.eye.position.set(0, L.eyeY * sq, L.R * wide * DEEP * .93 + this.proud * L.eye).applyQuaternion(B.trunk.q).add(B.trunk.p); if (!n) this.eye.position.set(o.x, y0 + .2, o.z); this.eye.quaternion.copy(B.trunk.q).multiply(_j.setFromEuler(_e.set(this.tilt, 0, 0, 'XYZ'))); this.eye.scale.setScalar(k); this.pupil.position.set(this.lookX, this.lookY, .12); this.pupil.scale.set(1, (this.blink < .11 ? .12 : 1) * (o.sleepy ?? 1), .5);
    this.dark.visible = n > 0; this.dark.scale.set(L.R * (S.curve ? .62 : .90) * wide, L.H * (S.curve ? .30 : .47) * sq, L.R * (S.curve ? .60 : .74) * wide); this.dark.position.set(0, L.H * .54 * sq, 0).applyQuaternion(B.trunk.q).add(B.trunk.p); this.dark.quaternion.copy(B.trunk.q);
    this.vent.visible = n > 0 && !this.lid; this.vent.scale.setScalar(L.hole * 1.25); this.vent.position.set((S.curve ?? 0) * L.R, L.H * 1.01 * sq, 0).applyQuaternion(B.trunk.q).add(B.trunk.p); this.vent.quaternion.copy(B.trunk.q); this.shade.position.set(o.x, y0 + .02, o.z); this.shade.scale.setScalar(n ? L.sx * 2.1 + s : .3);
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
