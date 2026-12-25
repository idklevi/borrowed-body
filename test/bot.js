// A simple robot player, for checking that Chapter 1 can be finished. It is not a measure of fun.
import { BRIDGE, GAP, PADDLE, SPOTS, TRAYS } from '../src/level.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function play(g, { plan = 'smash', greedy = true, throws = false, react = .22, limit = 500, each = null } = {}) {
  const dt = 1 / 60; let i = 0, wait = 0, side = 1;
  for (; i < limit * 60 && !g.done; i++) {
    const p = g.p, input = { x: 0, z: 0 }, go = to => { const d = flat(p, to) || 1; input.x = (to.x - p.x) / d; input.z = (to.z - p.z) / d; }; wait -= dt; each?.(g);
    if (g.dead) { if (g.stats.retries > 15) break; g.retry(); continue; }
    /** Walk round the hole in the second deck, outside the paddle. */
    const round = to => { if (g.room === 1 && p.z < -31.5 && p.z > -42.5 && to.z < -40 && Math.abs(p.x - PADDLE.x) < 7.6 && p.z > -41.8) { const left = p.x < PADDLE.x, x = left ? -8.6 : 7.8; go(Math.abs(p.x - x) > .4 && p.z > -34 ? { x, z: Math.max(p.z, -33) } : { x, z: -42.4 }); } else go(to); };
    const foe = g.alive.filter(e => e.state !== 'form').sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0], loose = greedy && g.ledger.pieces.find(q => !q.mine && q.state === 'rest' && g.ledger.room && (g.room !== 1 || (q.z < BRIDGE.z0) === (p.z < BRIDGE.z0)));
    const risk = g.alive.find(e => (e.state === 'windup' && flat(e.pos, p) < 3 && e.t > react) || (e.pulling && e.sight && e.held > .5)), fight = foe && flat(foe.pos, p) < 6.5, need = g.trays.find(s => !s.far && s.held < s.need);
    if (g.ledger.pieces.some(q => q.mine && q.state === 'rest') && wait < 0 && !(plan === 'gap' && g.room === 1 && p.z > GAP.z0 && p.z < -41)) { input.call = true; wait = .8; }
    if (risk) { const d = flat(risk.pos, p) || 1; if (g.dash.wait === 0) { input.x = (p.x - risk.pos.x) / d; input.z = (p.z - risk.pos.z) / d; input.dash = true; } else { input.x = -(risk.pos.z - p.z) / d * side; input.z = (risk.pos.x - p.x) / d * side; if (i % 90 === 0) side = -side; } }
    else if (fight) { const d = flat(foe.pos, p); if (throws && d > 2.5 && g.ledger.spare > 2) input.shed = true; if (d > g.form.reach + foe.radius - .35) go(foe.pos); else input.attack = i % 6 === 0; }
    else if (g.room === 0) {
      if (!g.told.foe) input.x = 1; else if (loose) go(loose); else if (foe) go(foe.pos); else if (!g.full('S01_shutter') && !g.told.past) { const T = TRAYS.S01_shutter; flat(p, T) > 1.5 ? go(T) : input.act = true; } else go(Math.abs(p.x - 5) > .5 && p.z > -10 ? { x: 5, z: -9 } : { x: 5, z: -20 });
    } else if (g.room === 1 && p.z > BRIDGE.z0 - .8) {
      if (loose) go(loose); else if (!g.bridge.open) { const at = { x: -1, z: -24.6 }; if (flat(p, at) > .4) go(at); else if (wait < 0) { input.shed = true; wait = 1; } } else go(Math.abs(p.x + 4.5) > .5 && p.z > -26 ? { x: -4.5, z: -25.3 } : { x: -4.5, z: -33 });
    } else if (g.room === 1) {
      if (g.told.past) go(Math.abs(p.x + 5) > .5 && p.z > -50 ? { x: -5, z: -47.6 } : { x: -5, z: -60 });
      else if (loose && plan !== 'gap') go(loose);
      else if (plan === 'gap') { if (p.z > GAP.z1 && Math.abs(p.x - GAP.x) > .06 || p.z > -42.3) round({ x: GAP.x, z: -42.6 }); else if (p.form !== 'light' && p.z > GAP.z1) input.shed = true; else go({ x: GAP.x, z: GAP.z0 - 1 }); }
      else if (g.jam.open) go(p.z > GAP.z1 && Math.abs(p.x - 4.5) > .3 ? { x: 4.5, z: -42.6 } : { x: 4.5, z: -47 });
      else if (p.z > -42.6 || Math.abs(p.x - 4.5) > .8) round({ x: 4.5, z: -42.8 }); else { input.z = -.2; input.attack = i % 6 === 0; }
    } else if (g.lift === 1) go(p.z > -75.5 && Math.abs(p.x + 2) > .8 ? { x: -2, z: -74.6 } : SPOTS.lift), input.act = true;
    else if (loose) go(loose); else if (need) { flat(p, need) > 1.5 ? go(need) : input.act = true; } else if (foe) go(foe.pos);
    g.step(dt, input);
  }
  return i / 60;
}
