// The scripted player's route through this chapter. plan 'A', 'B' or 'C' picks the ending.
import { CLAMP, FLOOR, HATCH, SLOT, STATION, rectOf } from '../../src/chapters/ch8.js';
import { over } from '../../src/kit.js';
const seen = new WeakMap(), MISS = [[.25, .05], [.35, .35], [9, .7]];      // a slower player also misses more of what the machine shows
const flee = (g, input, a, react) => {
  const p = g.p, r = g.form.radius + .35, z = rectOf(a), out = over(p, z, r * .8); if (!out) return false;
  if (a.kind === 'sweep' && a.step === 'run') {                                                       // too late to walk out: dash through it
    const along = a.axis === 'z' ? p.z : p.x, gap = (a.pos - along) * -a.dir; if (gap > -.5 && gap < 3 && g.dash.wait === 0) { input[a.axis] = -a.dir; input[a.axis === 'z' ? 'x' : 'z'] = 0; input.dash = true; return true; }
  } else if (a.step !== 'warn' || a.t < react) return false;
  const ways = [[z.x0 - p.x - r, 'x'], [z.x1 - p.x + r, 'x'], [z.z0 - p.z - r, 'z'], [z.z1 - p.z + r, 'z']].filter(([d, k]) => { const v = p[k] + d; return k === 'x' ? v > FLOOR.x0 + .5 && v < FLOOR.x1 - .5 : v > FLOOR.z0 + 2.6 && v < FLOOR.z1 - .5; }).sort((m, n) => Math.abs(m[0]) - Math.abs(n[0]))[0]; if (!ways) return false;
  input.x = input.z = 0; input[ways[1]] = Math.sign(ways[0]); const left = a.warn - a.t; if (a.step === 'warn' && Math.abs(ways[0]) > left * 3.2 && g.dash.wait === 0) input.dash = true; return true;
};
export default {
  first(g, input, h) {
    if (g.epi) return true; const a = g.boss.act, p = g.p; if (!a) return false;
    if (a.kind === 'full' && a.step === 'warn') {
      if (p.form === 'light' && p.x < 0 && p.z < 7) { if (p.x < -13.9) return true; if (Math.abs(p.z) > .08 && p.x > -12.2) h.go({ x: -12.3, z: 0 }); else { input.x = -1; input.z = -p.z * 3; } return true; }
      if (p.z > 10.8 || p.x > 13.8) return true; h.go(p.x > 5 && p.z < 5 ? { x: 15, z: 0 } : { x: Math.max(Math.min(p.x, 6.5), -6.5), z: 12 }); return true;
    }
    if (a.kind === 'full') return true;
    if (!seen.has(a)) seen.set(a, h.rnd() >= MISS.find(m => h.opt.react < m[0])[1]); return seen.get(a) ? flee(g, input, a, h.opt.react) : false;
  },
  play(g, input, h) {
    const b = g.boss, p = g.p, open = g.targets.find(t => t.open && !t.broken), { go, hit, lend, loose, foe, need } = h;
    if (b.phase === 'off') { const id = 'ABC'.includes(h.opt.plan) ? h.opt.plan : 'A', S = STATION[id]; if (!b.ready) return go({ x: 0, z: h.flat(g.start, { x: 0, z: 2 }) > 3 ? 2 : 6 }); if (h.flat(p, S) > 1.6) return go(S); input.act = true; return; }
    if (b.phase === 'still') return; if (b.phase === 'console') { if (h.flat(p, CLAMP) > 1.8) go(CLAMP); else input.act = true; return; }
    if (b.force > .1 && !b.sealed && h.flat(p, HATCH) < 5) return go({ x: p.x * 3, z: p.z > HATCH.z ? 8 : -9 });
    if (open) return hit(open); if (loose && !(loose.x < SLOT.x && b.act?.kind === 'full')) return go(loose);
    if (b.phase === 'reclaim' && need && g.ledger.spare) return lend(need); if (foe) return hit(foe);
    if (b.phase === 'sorter') { const t = g.targets.filter(q => !q.broken).sort((m, n) => h.flat(m, p) - h.flat(n, p))[0]; if (t) go({ x: Math.sign(t.x) * .8, z: -7.6 }); }
    else if (b.phase === 'press') { if (h.flat(p, { x: 0, z: 0 }) > 3) go({ x: 0, z: 0 }); }
  },
};
