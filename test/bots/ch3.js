// The scripted player's route through Chapter 3.
import { ARENA, BANDS, BOXES, CATCH, COILS, GANTRY, GAP, SEAT, coilAt } from '../../src/chapters/ch3.js';
const MISS = r => r <= .25 ? .03 : r <= .33 ? .3 : .6;             // the bot is only told a player's reaction time, so how often it overlooks a warning follows from that
const PILLARS = [{ x: -5.5, z: -29.35 }, { x: 5.5, z: -29.35 }, { x: 0, z: -36.65 }];
function dodge(g, input, { go, flat, opt, rnd }) {
  const G = g.gantry, p = g.p, s = G?.step; if (!G?.on || !s) return false; const key = `${G.round}:${G.i}:${G.phase}:${g.stats.retries}`;
  if (g.botKey !== key) { g.botKey = key; g.botMiss = rnd() < MISS(opt.react); } if (g.botMiss || G.t < opt.react) return false;
  if (s.do === 'sweep') { const z = BANDS[s.band]; if (Math.abs(p.z - z) > GANTRY.deep + 1) return false; const near = Math.abs(p.x - G.x) < 2.2 && G.t > GANTRY.warn + .25; if (near && g.dash.wait === 0) { input.x = -s.dir; input.dash = true; return true; } go({ x: p.x, z: z + (s.band === 0 ? -1 : s.band === 2 ? 1 : p.z > z ? 1 : -1) * 4.2 }); return true; }
  if (s.do === 'slam' && G.t < GANTRY.warn + .1) { const dx = p.x - G.to.x, dz = p.z - G.to.z; if (Math.max(Math.abs(dx), Math.abs(dz)) > GANTRY.press + .8) return false; const a = Math.abs(dx) > .3 ? Math.sign(dx) : p.x > 0 ? -1 : 1; go({ x: Math.max(Math.min(p.x + a * 3, 11), -11), z: p.z }); if (GANTRY.warn - G.t < .3 && g.dash.wait === 0) input.dash = true; return true; }
  if (s.do === 'pulse' || s.do === 'drag') { const spot = PILLARS.map(q => { const d = flat(q, G) || 1; return { x: q.x + (q.x - G.x) / d * 1.9, z: q.z + (q.z - G.z) / d * 1.9 }; }).filter(q => q.x > ARENA.x0 + .6 && q.x < ARENA.x1 - .6).sort((a, b) => flat(a, p) - flat(b, p))[0]; if (flat(p, G) < 3 && G.pull && g.dash.wait === 0) { input.x = (p.x - G.x); input.z = (p.z - G.z); input.dash = true; } else if (flat(p, spot) > .3) go(spot); return true; }
  return false;
}
export default {
  first(g, input, h) {
    const p = g.p; if (g.room === 7) { const G = g.gantry; if (dodge(g, input, h)) return true; if (G.open && !h.risk && !(h.foe && h.flat(h.foe.pos, p) < 2)) { h.hit(G.latch); return true; } }
    if (g.room === 6) { const c = COILS.find(c => p.x > c.x0 - .2 && p.x < c.x1 + .2 && p.z > c.z0 - 1.2 && p.z < c.z1 + 1.2), [state] = c ? coilAt(g, c) : []; if (state === 'pull' && (c.at.x - p.x) * c.dir < 4 && g.dash.wait === 0) { input.x = -c.dir; input.dash = true; return true; } }
    return false;
  },
  play(g, input, { go, flat, hit, lend, loose, foe, need }) {
    const p = g.p, T = g.told, aim = (x, z, line) => go(Math.abs(p.x - x) > .5 && p.z > line ? { x, z: line - .2 } : { x, z: p.z - 4 });
    if (g.room === 6) {
      if (loose && flat(loose, p) < 14) return go(loose); if (!T.magnet) { const [state, k] = coilAt(g, COILS[0]); if (p.z > 6.4 && p.z < 7.4 && (state !== 'rest' || k > .5)) return; return go({ x: 1, z: p.z > 6.5 ? 6.6 : -1 }); }
      if (foe) return hit(foe); if (T.fuse && !T.dark) { const b = BOXES.filter(b => !g.locks[b.id].broken).sort((a, c) => flat(a, p) - flat(c, p))[0], i = BOXES.indexOf(b), [state, k] = coilAt(g, COILS[i]), side = { x: b.x, z: b.z + 3.5 }, late = state !== 'rest' && (state === 'pull' || k > .45); if (late || Math.abs(p.z - b.z) > 2.4 && state === 'rest' && k > .45) { if (flat(p, side) > .4) go(side); return; } return hit(g.locks[b.id]); } if (T.dark) return aim(0, -15.4, -15); return;
    }
    if (g.room === 7) {
      if (T.gate) return aim(0, -43.4, -43); if (loose) return go(loose); if (foe) return hit(foe); const G = g.gantry; if (!G.on || G.phase === 'A') { if (flat(p, { x: 0, z: -33 }) > 1.4) go({ x: 0, z: -33 }); } else if (flat(p, CATCH) > 6 && !G.pull) go({ x: 2, z: -30 }); return;
    }
    if (loose && (loose.z > GAP.z1) === (p.z > GAP.z1)) return go(loose);
    if (p.z > GAP.z1) { if (p.z > GAP.z1 + 1) return go({ x: 0, z: GAP.z1 + .8 }); input.z = -1; input.dash = g.dash.wait === 0; return; }
    if (need && g.ledger.spare) return lend(need); if (T.home) { if (flat(p, SEAT) > 1.2) go(SEAT); else input.act = true; return; }
    if (g.doors[2].open && p.z > -79) return aim(0, -73, -73.2);
  },
};
