// The factory's tools: dark steel covered in fine text, so they never look like the living, blocky characters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glyphMaterial } from './glyph.js';
import { groundMark, laneMark } from './fx.js';
import { shadow } from './creature.js';
import { BLOCKER, KINDS, MAGNET } from './enemies.js';

const ss = THREE.MathUtils.smoothstep, damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
const HOT = new THREE.Color(0xff5a30);

/** Arrowheads that run along a charge, so the lane says which way as well as where. */
function arrows() {
  const n = 4, m = glyphMaterial({ ramp: 'ink', color: 0xffc27a, density: 9, thin: true, fill: 1.4, gain: 1.4, emissive: 1.6 }), g = new THREE.Group(), geo = mergeGeometries([-1, 1].map(s => box(.62, .02, .20).rotateY(s * .95).translate(s * .18, 0, -.24)));
  for (let i = 0; i < n; i++) g.add(new THREE.Mesh(geo, m)); g.visible = false;
  g.show = q => { g.visible = !!q; if (!q) return; g.position.set(q.x, .11, q.z); g.rotation.y = q.yaw; g.children.forEach((c, i) => { const u = (i / n + q.t * .9) % 1; c.position.z = 1 + u * Math.max(q.l - 1.3, 0); c.scale.setScalar(Math.min(u * 6, (1 - u) * 6, 1) + .01); }); }; return g;
}
function build(kind) {
  const root = new THREE.Group(), mats = [], lights = []; const mat = o => { const m = glyphMaterial({ ramp: 'steel', density: 17, thin: false, px: 12, fill: 1.2, gain: 1.45, emissive: .22, ...o }); mats.push(m); return m; };
  const steel = mat({ color: 0xb4c8da }), dark = mat({ color: 0x7c8fa0, density: 20 }), light = (color) => { const m = mat({ color, density: 14, emissive: .9, fill: 1.4 }); m.userData.own = new THREE.Color(color); lights.push(m); return m; };
  const add = (parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; }, moving = {};
  if (kind === 'sweeper') {
    const orange = light(0xe8893a), hull = box(.92, .42, .86); { const p = hull.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, p.getZ(i) * .55 - .12); p.setX(i, p.getX(i) * .8); } hull.computeVertexNormals(); }
    add(root, hull, steel, 0, .40); add(root, box(.95, .09, .9), orange, 0, .20); moving.eye = add(root, box(.34, .10, .06), light(0xffc060), 0, .47, .30, -.5);
    for (const x of [-.42, .42]) for (const z of [-.28, .28]) add(root, cyl(.15, .15, .14), dark, x, .15, z, 0, 0, Math.PI / 2);
    const arm = moving.arm = new THREE.Group(); arm.position.set(0, .72, -.05); root.add(arm); add(root, cyl(.12, .17, .24), dark, 0, .62, -.05); add(arm, box(.12, .1, 1.15), steel, 0, 0, .5); add(arm, box(.95, .16, .2), orange, 0, -.04, 1.1); add(arm, box(.88, .42, .13), mat({ color: 0xc9a468, ramp: 'wood', density: 22 }), 0, -.32, 1.1);
  } else if (kind === 'crusher') {
    const red = light(0xd9553d); for (const s of [-1, 1]) { const leg = moving[s < 0 ? 'legL' : 'legR'] = new THREE.Group(); leg.position.set(s * .34, .75, 0); root.add(leg); add(leg, box(.24, .7, .3), dark, 0, -.32); add(leg, box(.36, .16, .52), steel, 0, -.67, .06); }
    add(root, box(1.05, .8, .62), steel, 0, 1.12); add(root, box(1.1, .1, .66), red, 0, .78); moving.eye = add(root, box(.5, .13, .06), light(0xffa040), 0, 1.24, .33);
    const arm = moving.arm = new THREE.Group(); arm.position.set(0, 1.35, 0); root.add(arm); for (const s of [-1, 1]) add(arm, box(.14, .16, 1.25), dark, s * .58, .05, .5); add(arm, box(1.36, .62, .72), steel, 0, .05, 1.25); add(arm, box(1.4, .14, .76), red, 0, -.24, 1.25);
  } else if (kind === 'collector') {
    const violet = light(0xb48cff); add(root, box(1.15, .14, 1.15), steel, 0, .34); add(root, box(1.2, .06, 1.2), violet, 0, .25); for (const x of [-.56, .56]) for (const z of [-.4, .4]) add(root, cyl(.22, .22, .12), dark, x, .22, z, 0, 0, Math.PI / 2);
    for (const x of [-.5, .5]) for (const z of [-.5, .5]) add(root, box(.09, 1.15, .09), steel, x, .95, z); for (const x of [-.25, 0, .25]) add(root, box(.05, 1.1, .05), dark, x, .95, -.5); for (const s of [-.5, .5]) for (const z of [-.18, .18]) add(root, box(.05, 1.1, .05), dark, s, .95, z);
    add(root, box(1.15, .12, 1.15), steel, 0, 1.55); add(root, box(.5, .22, .5), dark, 0, 1.7); moving.eye = add(root, box(.4, .13, .06), light(0xe2ccff), 0, 1.72, .27);
    const arm = moving.arm = new THREE.Group(); arm.position.set(0, .8, .5); root.add(arm); for (const s of [-1, 1]) { const claw = moving[s < 0 ? 'clawL' : 'clawR'] = new THREE.Group(); claw.position.x = s * .42; arm.add(claw); add(claw, box(.12, .16, .75), steel, 0, 0, .35); add(claw, box(.34, .18, .13), violet, -s * .12, 0, .72); }
  } else if (kind === 'blocker') {
    // From the front it is all plough: two leaning plates that meet in a ridge, with a pair of cross little lamps looking over the top.
    const amber = light(0xf0a03a), eye = light(0xffd070), blade = moving.arm = new THREE.Group(); blade.position.set(0, .1, .62); root.add(blade); moving.eye = new THREE.Group(); root.add(moving.eye);
    for (const s of [-1, 1]) {
      const plate = new THREE.Group(); plate.position.set(s * .53, .52, -.10); plate.rotation.set(-.10, s * .44, 0, 'YXZ'); blade.add(plate); add(plate, box(1.16, 1.08, .14), steel); add(plate, box(1.18, .10, .2), amber, 0, .54); add(plate, box(1.18, .13, .22), amber, 0, -.50, .02);
      for (const x of [-.34, 0, .34]) add(plate, box(.13, .92, .03), amber, x, .02, .08, 0, 0, s * .55); for (const x of [-.42, -.14, .14, .42]) add(plate, cyl(0, .09, .26, 4), dark, x, -.50, .20, Math.PI / 2);
      add(moving.eye, box(.24, .11, .08), eye, s * .19, 1.33, .14, 0, 0, s * .32);
      add(root, box(.30, .30, .90), steel, s * .66, .26, -.20); for (const [z, r] of [[-.64, .25], [.24, .20]]) add(root, cyl(r, r, .30), dark, s * .66, r, z, 0, 0, Math.PI / 2); add(root, box(.34, .06, 1.04), dark, s * .66, .54, -.20);
      add(root, cyl(.07, .09, .62, 10), dark, s * .40, 1.05, -.34); add(root, cyl(.09, .09, .10, 10), amber, s * .40, 1.38, -.34);
      const door = moving[s < 0 ? 'doorL' : 'doorR'] = new THREE.Group(); door.position.set(s * .50, .62, -.70); root.add(door); add(door, box(.48, .60, .07), steel, s * -.25, 0); add(door, box(.07, .34, .05), amber, s * -.40, 0, -.05);
    }
    add(blade, box(.12, 1.12, .12), amber, 0, .52, .17, -.10); add(root, box(.98, .10, .96), dark, 0, .30, -.20); for (const s of [-1, 1]) add(root, box(.08, .62, .96), dark, s * .48, .62, -.20); add(root, box(.98, .62, .10), dark, 0, .62, .26); add(root, box(.98, .10, .46), dark, 0, .93, .06); add(root, box(.72, .40, .34), steel, 0, 1.12, .0); add(root, box(.80, .08, .42), dark, 0, 1.45, .02, -.12);
    // Its works sit in an open bay at the back. When it is stunned the doors and the hatch fly open and the core rises out, so you can see it from any side.
    const teal = light(0x6fe0c8), hatch = moving.hatch = new THREE.Group(); hatch.position.set(0, .96, -.18); root.add(hatch); add(hatch, box(.92, .07, .50), steel, 0, 0, -.26); const works = moving.works = new THREE.Group(); works.position.set(0, .62, -.42); root.add(works);
    add(root, box(.80, .50, .04), teal, 0, .62, .19); moving.back = add(works, cyl(.20, .20, .46, 14), teal); add(works, cyl(.29, .29, .07, 14), dark, 0, .24); add(works, cyl(.29, .29, .07, 14), dark, 0, -.24); add(works, box(.09, .20, .09), teal, 0, .36);
  } else {
    const violet = light(0xa78bfa), core = moving.arm = new THREE.Group(); core.position.y = .95; root.add(core); add(core, new THREE.TorusGeometry(.40, .15, 10, 22, Math.PI).rotateX(Math.PI / 2).rotateY(0), steel, 0, 0, -.05, 0, Math.PI, 0);
    for (const s of [-1, 1]) { add(core, box(.28, .28, .42), steel, s * .40, 0, .14); add(core, box(.30, .30, .16), s < 0 ? violet : light(0xf0ecff), s * .40, 0, .42); } moving.eye = add(core, new THREE.SphereGeometry(.13, 14, 10), light(0xcdb8ff), 0, 0, -.12); add(root, cyl(.1, .34, .3), dark, 0, .28); add(root, cyl(.36, .36, .08), violet, 0, .1);
  }
  root.add(shadow(kind === 'blocker' ? 1.3 : kind === 'crusher' || kind === 'collector' ? 1.15 : .95));
  const lane = kind === 'blocker' ? laneMark() : null, mark = groundMark(kind === 'magnet' ? 0xa78bfa : 0xff5a34), rings = kind === 'magnet' ? [0, 1, 2].map(() => groundMark(0xa78bfa)) : [], open = kind === 'blocker' ? groundMark(0x6fe0c8) : null, way = kind === 'blocker' ? arrows() : null, marks = [mark, ...rings, ...[lane, open, way].filter(Boolean)];
  let walk = 0, flash = 0, turn = 0, gone = 1, ajar = 0;
  return { kind, root, marks, hit() { flash = 1; },
    hide() { root.visible = false; marks.forEach(m => m.show(null)); }, start(e) { gone = 1; flash = ajar = 0; root.rotation.set(0, 0, 0); turn = kind === 'crusher' ? -.55 : 0; walk = 0; root.visible = true; },
    chest: v => v.set(root.position.x + (Math.random() - .5) * .7, .3 + Math.random() * (kind === 'crusher' ? 1.4 : .6), root.position.z + (Math.random() - .5) * .7),
    update(e, dt, t) {
      root.position.set(e.pos.x, 0, e.pos.z); root.rotation.y = e.yaw; walk += e.moved * dt; flash = damp(flash, 0, 14, dt); gone = e.dead ? Math.min(e.t / .5, 1) : e.state === 'form' ? 1 - Math.min(e.t / .7, 1) : 0; root.visible = gone < 1;
      const K = e.rules ?? KINDS[kind].rules, wind = e.state === 'windup' ? Math.min(e.t / (K?.windup ?? BLOCKER.warn), 1) : 0, shakeIt = e.state === 'stagger' || e.state === 'jam' ? Math.sin(t * 60) * .05 : 0; root.rotation.z = shakeIt; let heat = wind;
      if (kind === 'sweeper') { const to = wind ? -1.9 * ss(wind, 0, .7) : e.state === 'strike' ? -1.9 + 3.6 * Math.min(e.t / .14, 1) : e.state === 'recover' ? 1.7 * (1 - ss(e.t, .1, .6)) : Math.sin(t * 2 + e.pos.x) * .12; turn = damp(turn, to, e.state === 'strike' ? 60 : 16, dt); moving.arm.rotation.y = turn; root.position.y = Math.abs(Math.sin(walk * 9)) * .025; }
      if (kind === 'crusher') { const to = wind ? -.55 - 1.15 * ss(wind, 0, .75) : e.state === 'strike' ? .52 : e.state === 'recover' && e.t < .55 ? .52 : e.state === 'stagger' ? -.1 : -.55; turn = damp(turn, to, e.state === 'strike' ? 70 : 9, dt); moving.arm.rotation.x = turn; const s = Math.sin(walk * 3.4); moving.legL.rotation.x = s * .55; moving.legR.rotation.x = -s * .55; root.position.y = Math.abs(s) * .06; }
      if (kind === 'collector') { const to = e.latched ? -.1 : wind ? .75 * ss(wind, 0, .7) : e.state === 'strike' ? -.35 : .35; turn = damp(turn, to, e.state === 'strike' || e.latched ? 26 : 9, dt); moving.clawL.rotation.y = -turn; moving.clawR.rotation.y = turn; moving.arm.position.z = .5 + (e.state === 'strike' ? .3 : 0) + (e.latched ? Math.sin(t * 9) * .07 : 0); root.position.y = Math.abs(Math.sin(walk * 7)) * .02; if (e.latched) { heat = .5 + Math.sin(t * 12) * .4; root.rotation.x = -.05 + Math.sin(t * 9) * .03; } else root.rotation.x = 0; }
      if (kind === 'magnet') { heat = e.state === 'warn' ? e.t / MAGNET.warn : e.pulling ? 1 : 0; moving.arm.position.y = .95 + Math.sin(t * 2.6) * .07; moving.arm.rotation.z = e.pulling ? Math.sin(t * 40) * .05 : 0; root.rotation.x = e.state === 'jam' ? .4 : 0;
        rings.forEach((r, i) => { const k = ((t * (e.pulling ? 1.1 : .55) + i / 3) % 1), on = e.pulling || e.state === 'warn'; r.show(on ? { x: e.pos.x, z: e.pos.z, r: e.pulling ? MAGNET.range * (1 - k) : MAGNET.range * k * heat + .4, fill: -1 } : null); }); }
      if (kind === 'blocker') { const on = wind || e.state === 'charge', left = Math.max(BLOCKER.far - (e.state === 'charge' ? e.gone : 0), 0) + KINDS.blocker.radius + .3; heat = e.state === 'charge' ? 1 : wind; const stun = e.state === 'stun' && !e.dead, late = e.t > BLOCKER.stun - .35, k = ajar = damp(ajar, stun && !late ? 1 : 0, stun ? 12 : 9, dt); turn = damp(turn, wind ? .16 : stun ? -.07 : 0, 12, dt); moving.arm.position.y = .1 + turn; moving.arm.rotation.x = k * .42;
        moving.doorL.rotation.y = k * 2.0; moving.doorR.rotation.y = -k * 2.0; moving.hatch.rotation.x = k * 1.75; moving.works.position.y = .62 + k * (.72 + Math.sin(t * 7) * .04); moving.works.rotation.y = k * t * 3; moving.eye.rotation.z = k * Math.sin(t * 9) * .05; moving.eye.position.y = -k * .10; root.rotation.x = stun ? Math.sin(t * 22) * .03 * (late ? 1.6 : 1) : e.state === 'charge' ? .06 : wind * -.07; root.position.y = Math.abs(Math.sin(walk * 11)) * .02; open.show(stun ? { x: e.pos.x, z: e.pos.z, r: 1.55 + Math.sin(t * 8) * .06, fill: -1 } : null);
        lane.show(on ? { x: e.pos.x + Math.sin(e.yaw) * left / 2, z: e.pos.z + Math.cos(e.yaw) * left / 2, w: BLOCKER.half * 2, l: left, yaw: e.yaw, k: wind || 1, glow: 1.25 } : null); way.show(on ? { x: e.pos.x, z: e.pos.z, l: left, yaw: e.yaw, t } : null); }
      else if (kind !== 'magnet') mark.show(wind || e.state === 'strike' ? { x: e.pos.x, z: e.pos.z, r: K.reach + .1, fill: wind || 1, yaw: e.yaw, half: K.halfArc + .06 } : null);
      for (const m of lights) { m.uniforms.uEmissive.value = .8 + (m === moving.back?.material ? ajar * 3 : heat * 3); m.uniforms.uColor.value.copy(m.userData.own).lerp(kind === 'magnet' || m === moving.back?.material ? m.userData.own : HOT, heat * .7); }
      for (const m of mats) { m.uniforms.uFlash.value = flash; m.uniforms.uGone.value = gone; m.uniforms.uWound.value = (1 - Math.max(e.hp, 0) / e.maxHp) * .3; }
    } };
}
/** Bodies are kept and reused, so nothing is built in the middle of a fight. */
export function makeRobots(scene) {
  const all = [], using = new Map(); for (const [kind, n] of [['sweeper', 6], ['crusher', 2], ['collector', 2], ['magnet', 2], ['blocker', 2]]) for (let i = 0; i < n; i++) { const b = build(kind); all.push(b); scene.add(b.root, ...b.marks); b.hide(); }
  return { all, of: key => using.get(key),
    warm(on) { for (const b of all) { b.root.visible = on; b.marks.forEach(m => { m.visible = on; }); } },
    update(enemies, dt, t) { const keep = new Set(); for (const e of enemies) { keep.add(e); let b = using.get(e); if (!b) { b = all.find(q => q.kind === e.kind && ![...using.values()].includes(q)); if (!b) continue; using.set(e, b); b.start(e); } b.update(e, dt, t); } for (const [e, b] of using) if (!keep.has(e)) { b.hide(); using.delete(e); } } };
}
