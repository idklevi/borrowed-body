// Small builders shared by the arena, the props and every chapter's view.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glyphMaterial } from './glyph.js';
export const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
export const cyl = (r, h, x, y, z, n = 14) => new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z), ss = THREE.MathUtils.smoothstep;
export const B = (b, h = b.h) => box(b.x0, b.x1, -.3, h, b.z0, b.z1);
let seed = 11; export const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** One mesh from many shapes, covered in letters. See docs/borrowed-body/look.md for the choices. */
export const mesh = (list, o) => { if (!list.length) return new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(list), glyphMaterial({ ramp: 'steel', scenery: true, density: 9, fill: .5, gain: 1.05, ...o })); m.frustumCulled = false; return m; };
export const glow = (m, v) => { m.material.uniforms.uEmissive.value = v; }, tint = (m, c) => m.material.uniforms.uColor.value.set(c);
export const DEEP = -17, RED = 0xdb715b, GREEN = 0x7be0b0, TEAL = 0x7bd0c4;
