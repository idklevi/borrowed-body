// Solid boxes: { x0, x1, z0, z1, h }, with z0 the far (more negative) side. A box with `open` set is not there.
/** Push a circle out of every box. Repeats until nothing moves, so being wedged between two corners also resolves. */
export function pushOut(p, r, boxes) {
  for (let pass = 0, moved = true; moved && pass < 24; pass++) { moved = false; for (const b of boxes) {
    if (b.open) continue;
    const nx = Math.min(Math.max(p.x, b.x0), b.x1), nz = Math.min(Math.max(p.z, b.z0), b.z1), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
    if (d >= r - 1e-4) continue; moved = true;
    if (d > 1e-6) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; continue; }
    const out = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0];   // centre is inside: leave by the nearest side
    p.x += out[1] * (out[0] + r); p.z += out[2] * (out[0] + r);
  } }
  return p;
}
/** Step to a new place, or stay put if there is no room for you there. */
export function step(p, dx, dz, r, boxes) { const x = p.x, z = p.z; p.x += dx; p.z += dz; pushOut(p, r, boxes); if (!fits(p, r - .01, boxes)) { p.x = x; p.z = z; } return p; }
export const fits = (p, r, boxes) => boxes.every(b => b.open || Math.hypot(p.x - Math.min(Math.max(p.x, b.x0), b.x1), p.z - Math.min(Math.max(p.z, b.z0), b.z1)) >= r - 1e-3);

/** Can a see b? False when a closed box is in the way. */
export function sees(a, b, boxes) {
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const o of boxes) {
    if (o.open || o.h < .9) continue; let t0 = 0, t1 = 1, hit = true;
    for (const [s, d, lo, hi] of [[a.x, dx, o.x0, o.x1], [a.z, dz, o.z0, o.z1]]) {
      if (Math.abs(d) < 1e-9) { if (s < lo || s > hi) { hit = false; break; } continue; }
      const u = (lo - s) / d, v = (hi - s) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 > t1) { hit = false; break; }
    }
    if (hit) return false;
  }
  return true;
}
