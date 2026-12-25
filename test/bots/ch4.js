// The scripted player's route through this chapter.
import { HOME, LINE, SIDES, SWITCH } from '../../src/chapters/ch4.js';
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
/** A Blocker turns blows aside with its plate: step out of its lane, go round behind it, or hit it while it is stunned. */
function plough(g, input, H, e) {
  const p = g.p, d = H.flat(p, e.pos) || 1, s = Math.sin(e.yaw), c = Math.cos(e.yaw), dx = p.x - e.pos.x, dz = p.z - e.pos.z, along = dx * s + dz * c, off = dx * c - dz * s;
  if ((e.state === 'windup' && e.t > H.opt.react || e.state === 'charge') && along > 0 && Math.abs(off) < 1.6) { const k = off < 0 ? -1 : 1; input.x = c * k; input.z = -s * k; input.dash = e.t > .5 || e.state === 'charge'; return; }
  if (e.state === 'stun' || Math.abs(turn(Math.atan2(dx, dz) - e.yaw)) > 1.2) return H.hit(e);
  if (d < 3.6) { input.x = dx / d; input.z = dz / d; return; }                       // in front of it: back away, and it turns to its real target
  const k = off < 0 ? -1 : 1; H.go({ x: e.pos.x - s * 1.6 + c * k * 2, z: e.pos.z - c * 1.6 - s * k * 2 });
}
export default {
  first(g, input, H) {
    if (g.room !== 10 || g.told.clear) return false; const p = g.p, b = g.alive.filter(e => e.kind === 'blocker' && e.state !== 'form').sort((a, c) => H.flat(a.pos, p) - H.flat(c.pos, p))[0];
    if (b && H.flat(b.pos, p) < 4.5 && !(H.risk && H.risk !== b) && !(H.thief && H.thief.latched)) { plough(g, input, H, b); return true; } return false;
  },
  play(g, input, H) {
    const { go, flat, lend, hit, loose, foe, need, thief } = H, p = g.p;
    if (g.room === 9) {
      if (g.told.alarm) return go(Math.abs(p.x + 6) > .6 && p.z > -12 ? { x: -6, z: -11 } : { x: -6, z: -22 });
      if (!g.told.wound) { if (flat(p, HOME.crank) > 1.5) go(HOME.crank); else input.act = true; return; }
      if (loose) return go(loose); if (!g.told.home && need) { if (g.ledger.spare) return lend(need); const q = g.ledger.pieces.find(q => !q.mine); return q && go(q); }
      const i = HOME.lamps.findIndex((_, i) => !g.lit.includes(i)); if (H.opt.lamps && i >= 0) { if (flat(p, HOME.lamps[i]) > 1.3) go(HOME.lamps[i]); else input.act = true; return; }
      if (g.told.home && !g.told.mine) { if (flat(p, { x: 8.6, z: -7.8 }) > 1.9) go({ x: 8.6, z: -7.8 }); else input.call = H.i % 30 === 0; } return;
    }
    if (g.room === 10) {
      if (g.told.exit) return go(p.z > -37.6 && Math.abs(p.x) < 2 ? { x: 3.4, z: Math.min(p.z, -34) } : p.z > -39.6 && Math.abs(p.x) > .6 ? { x: 0, z: -39.4 } : { x: 0, z: -52 }); if (g.told.clear) return;
      if (thief) return hit(thief); if (loose) return go(loose);
      const after = g.alive.filter(e => e.state !== 'form' && g.sup[e.wants]).sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0] ?? foe; if (after) return after.kind === 'blocker' ? plough(g, input, H, after) : hit(after);
      const hurt = SIDES.find(k => !g.sup[k].down && g.sup[k].hp <= 80); if (hurt) { if (flat(p, LINE[hurt]) > 2) go(LINE[hurt]); else input.act = true; return; }
      if (H.opt.brace && need && g.ledger.spare) return lend(need); return go({ x: 0, z: -33.4 });
    }
    if (g.told.gate) return go(Math.abs(p.x) > .6 && p.z > -69 ? { x: 0, z: -67.6 } : { x: 0, z: -80 }); if (!g.want) return;
    if (loose) return go(loose); if (need) { if (g.ledger.spare) return lend(need); const q = g.ledger.pieces.find(q => !q.mine); return q && go(q); }
    const goal = g.want === 'L' ? { a: 1, b: 1, c: 1 } : { a: 1, b: 1, c: 0 }, k = Object.keys(goal).find(k => g.sw[k] !== goal[k]); if (!k) return go({ x: -1, z: -55.4 });
    if (flat(p, SWITCH[k]) > 1.3) go(SWITCH[k]); else input.act = true;
  },
};
