// The scripted player's route through this chapter.
import { BAY, BINS, BRANCH, COIL, HANDLE, LANES, LATCH, LOCKER, MOULDS, SKIP } from '../../src/chapters/ch7.js';
const inside = (p, a, m) => p.x > a.x0 - m && p.x < a.x1 + m && p.z > a.z0 - m && p.z < a.z1 + m;
/** Step off a lit row, and do not walk into a stamp or a coil that is about to fire. A careless player misses some of the warnings. */
function hazards(g, input, o) {
  const p = g.p, r = g.form.radius + .15, blind = Math.max(o.opt.react - .22, 0) * 3.9, S = g.slug;
  if (S && !S.hit && S.t > o.opt.react) { S.seen ??= o.rnd() >= blind; const a = LANES[S.i], c = (a.x0 + a.x1) / 2; if (S.seen && inside(p, a, r)) { const d = c < -4 ? 1 : c > 4 ? -1 : p.x < c ? -1 : 1; input.x = d; input.z = 0; if (S.t > .7) input.dash = true; return true; } }
  if (g.room % 3 === 0 && !g.spans.bay.open || g.room % 3 === 2) return false;
  for (const z of g.zones) { if (z.l > 4) continue; const a = { x0: z.x - z.w / 2, x1: z.x + z.w / 2, z0: z.z - z.l / 2, z1: z.z + z.l / 2 }; if (inside(p, a, r) && z.k > .3) { input.x = 0; input.z = g.wayZ ?? -1; input.dash = z.k > .7; return true; } }
  return false;
}
/** Wait at the edge of the next striking zone until it has just struck. */
function timed(g, input, o, to) {
  const p = g.p, d = Math.sign(to.z - p.z) || -1, edge = g.form.radius + .2; g.wayZ = d; const next = g.zones.find(z => z.l < 4 && p.x > z.x - z.w / 2 - .5 && p.x < z.x + z.w / 2 + .5 && (z.z - p.z) * d > 0 && Math.abs(z.z - p.z) < z.l / 2 + edge + .35 && Math.abs(z.z - p.z) > z.l / 2);
  if (next && !(next.k < 0 && (g.room % 3 || g.t % COIL.every < .8))) { if (o.opt.react < .35 || g.t % 9 < 7) return; } o.go(to);
}
const zone = p => p.z > -38 ? 0 : p.z < -48 ? 2 : 1;
function first(g, input, o) {
  if (hazards(g, input, o)) return true; if (o.risk) return false; const p = g.p, foe = o.foe;
  if (g.room % 3 === 1 && zone(p) === 1) { cross(g, input, o); return true; }                                     // half way over there is no stopping
  if (g.room % 3 === 1 && foe && zone(foe.pos) !== zone(p)) { play(g, input, { ...o, foe: null }); return true; } if (foe && !g.told.bell && g.room % 3 !== 2) { o.hit(foe); return true; }
  return false;
}
function cross(g, input, o) {
  const p = g.p, left = p.x < 0; if (zone(p) === 1) { if (left) o.go({ x: -8, z: -49.4 }); else timed(g, input, o, { x: 7, z: -49.6 }); return; }
  if (g.full('S20_passage')) return !g.doors[1].open ? o.go({ x: -4, z: -33.6 }) : o.go(Math.abs(p.x + 8) > .6 ? { x: -8, z: -36.8 } : { x: -8, z: -41 });
  if (o.need && !o.opt.throws && g.ledger.spare >= o.need.need - o.need.held) return o.lend(o.need);
  if (Math.abs(p.x - 7) > .7 || p.z > -36.4) o.go({ x: 7, z: -37 }); else timed(g, input, o, { x: 7, z: -40 });
}
function play(g, input, o) {
  const p = g.p, r = g.room % 3, T = g.told, L = g.ledger;
  if (r === 0) {
    const bin = g.lack.bins.find(id => !L.sources[id]), far = !g.story.kit || !g.story.line;
    if (o.loose && (o.loose.x > 13) === (p.x > 13) && (o.loose.x < -13) === (p.x < -13)) return o.go(o.loose);
    if (g.opt7 !== 'skip') {
      if (bin) { if (p.x > BAY.x1 - .8) return o.go(p.x > -11 && Math.abs(p.z) > .8 ? { x: -10.5, z: 0 } : { x: -18, z: 0 }); const B = BINS[bin]; if (p.z > COIL.z1) { if (Math.abs(p.x - B.x) > .5) return o.go({ x: B.x, z: -1.2 }); return timed(g, input, o, { x: B.x, z: -5.6 }); } if (o.flat(p, B) > 1.6) return o.go({ x: B.x, z: -5.6 }); input.act = true; return; }
      if (p.x < BAY.x1) { if (p.z < COIL.z0 + .8) return timed(g, input, o, { x: p.x, z: -1 }); return o.go(Math.abs(p.z) > .8 ? { x: -17.4, z: 0 } : { x: -10, z: 0 }); }
      if (far) { if (p.x < BRANCH.x0 + .6) return o.go(p.x < 11 && Math.abs(p.z) > .8 ? { x: 10.6, z: 0 } : { x: 17.4, z: 0 }); if (!g.story.kit) { if (o.flat(p, LOCKER) > 1.6) return o.go({ x: LOCKER.x, z: -5.2 }); input.act = true; return; } if (o.need) return o.lend(o.need); if (o.flat(p, LATCH) > 1.5) return o.go({ x: 22.6, z: -2.6 }); input.act = true; return; }
    }
    if (p.x > BRANCH.x0 - .5) return o.go(Math.abs(p.z) > .8 ? { x: 16.8, z: 0 } : { x: 10, z: 0 });
    if (!g.doors[0].open) { if (o.flat(p, SKIP) > 1.5) return o.go({ x: 7, z: -8.8 }); input.act = true; return; }
    return o.go(Math.abs(p.x - 7) > .7 && p.z > -10 ? { x: 7, z: -9 } : { x: 7, z: -19 });
  }
  if (r === 1) {
    if (o.loose && zone(o.loose) === zone(p)) return o.go(o.loose); if (zone(p) !== 2) return cross(g, input, o);
    if (T.gauge) return o.go(Math.abs(p.x) > .7 && p.z > -60 ? { x: 0, z: -58.8 } : { x: 0, z: -68 }); return o.go({ x: 0, z: -53 });
  }
  const m = MOULDS.filter(q => q.n <= o.opt.max).pop();
  if (!T.turn && m && g.mass !== m.n && !g.cast7) { if (o.flat(p, m) > .7) return o.go(m); input.act = true; if (g.hold === 0 && g.near === null) g.cast7 = 1; return; }
  if (!T.turn) { if (o.flat(p, HANDLE) > 1.4) return o.go(HANDLE); input.act = true; return; }
  if (T.open) o.go(Math.abs(p.x) > 1 && p.z > -86 ? { x: 0, z: -84.6 } : { x: 0, z: -96 });
}
export default { first, play };
