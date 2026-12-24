// A simple robot player, for checking that the level can be finished. It is not a measure of fun.
import { GAP, SPOTS } from '../src/level.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function play(g, { plan = 'smash', give = true, throws = false, react = .22, limit = 400 } = {}) {
  const dt = 1 / 60; let i = 0, wait = 0, side = 1;
  for (; i < limit * 60 && !g.done; i++) {
    const p = g.p, input = { x: 0, z: 0 }, go = to => { const d = flat(p, to) || 1; input.x = (to.x - p.x) / d; input.z = (to.z - p.z) / d; }; wait -= dt;
    if (g.dead) { if (g.stats.retries > 12) break; g.retry(); continue; }
    const foe = g.alive.filter(e => e.state !== 'form' && !(g.room === 1 && plan === 'gap')).sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0], loose = g.ledger.pieces.find(q => !q.mine && q.state === 'rest' && g.ledger.room && (q.z > g.p.z - 12));
    const risk = g.alive.find(e => (e.state === 'windup' && flat(e.pos, p) < 3 && e.t > react) || (e.pulling && e.sight && e.held > .5));
    const fight = foe && flat(foe.pos, p) < 7, socket = g.ledger.sockets.cage;
    if (g.ledger.pieces.some(q => q.mine && q.state === 'rest') && wait < 0 && !(g.room === 1 && plan === 'gap' && p.z > GAP.z0)) { input.call = true; wait = .8; }
    if (risk) { const d = flat(risk.pos, p) || 1; if (g.dash.wait === 0) { input.x = (p.x - risk.pos.x) / d; input.z = (p.z - risk.pos.z) / d; input.dash = true; } else { input.x = -(risk.pos.z - p.z) / d * side; input.z = (risk.pos.x - p.x) / d * side; if (i % 90 === 0) side = -side; } }
    else if (g.room === 1 && plan === 'gap') {
      if (p.z > GAP.z1 + .5 && Math.abs(p.x - GAP.x) > .08) go({ x: GAP.x, z: GAP.z1 + 1 }); else if (p.form !== 'light' && p.z > GAP.z1) input.shed = true; else if (p.z > GAP.z0 - .6) go({ x: GAP.x, z: GAP.z0 - 1 }); else go(p.z > -23 && Math.abs(p.x) > .4 ? { x: 0, z: -22 } : { x: 0, z: -30 });
    } else if (g.room === 1 && !g.jam.open && !fight && loose) go(loose);
    else if (g.room === 1 && !g.jam.open && !fight) { if (p.z > -16.2 || Math.abs(p.x - 3.5) > .8) go({ x: 3.5, z: -16.3 }); else { input.z = -.2; input.attack = i % 6 === 0; } }
    else if (fight) { const d = flat(foe.pos, p); if (throws && d > 2.5 && g.ledger.spare > 2) input.shed = true; if (d > g.form.reach + foe.radius - .35) go(foe.pos); else input.attack = i % 6 === 0; }
    else if (loose) go(loose);
    else if (g.room === 2 && g.pip.state === 'caged' && socket.held < socket.need) { flat(p, SPOTS.socket) > 1.5 ? go(SPOTS.socket) : input.act = true; }
    else if (g.room === 2 && g.pip.state === 'caged') { if (foe) go(foe.pos); }
    else if (g.room === 3 && give && g.dot.state === 'weak' && g.ledger.spare >= 3) { flat(p, SPOTS.dot) > 1.6 ? go(SPOTS.dot) : input.act = true; }
    else if (g.room === 4) { g.lift === 1 ? go(SPOTS.lift) : flat(p, { x: 0, z: -63 }) > 1 && go({ x: 0, z: -63 }); }
    else if (g.room < 4 && (g.doors[g.room].open || (g.room === 1 && g.jam.open))) { const z = [-7, -25, -43, -54][g.room]; if (g.room === 1 && p.z > GAP.z0 - .8) go(Math.abs(p.x - 3.5) > .3 && p.z > GAP.z1 ? { x: 3.5, z: -16.2 } : { x: 3.5, z: -20 }); else go(Math.abs(p.x) > .5 && p.z > z + 1 ? { x: 0, z: z + 1.4 } : { x: 0, z: z - 4 }); }
    g.step(dt, input);
  }
  return i / 60;
}
