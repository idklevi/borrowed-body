// The scripted player's route through this chapter. plan 'skip' leaves the spare metal behind, 'give' gives a piece away, 'bin' takes the metal before the cage.
import { BIN, CAGE, CLAMP, STORES } from '../../src/chapters/ch5.js';
const DOOR = [[6, -7.4, -16], [4, -31.4, -40]];
export default (g, input, { go, flat, hit, lend, loose, foe, need, thief, opt }) => {
  const p = g.p, L = g.ledger, c = g.captive, hold = (at, r) => { if (flat(p, at) > r) go(at); else input.act = true; }, leave = ([x, z, on]) => go(Math.abs(p.x - x) > .6 && p.z > z - .6 ? { x, z } : { x, z: on });
  if (loose) return go(loose);
  if (g.room === 12) {
    if (opt.plan === 'give' && L.reserve < 5 && L.sources.RC02) return hold(STORES.S13, 1.3);
    if (opt.plan !== 'skip' && !L.sources.RC02) { const w = g.wedges.find(w => !w.broken); if (w) return hit(w); if (foe) return hit(foe); return g.told.docked ? hold(g.cart.at, 2) : go({ x: 3, z: -.6 }); }
    return g.told.exit ? leave(DOOR[0]) : foe && hit(foe);
  }
  if (g.room === 13) {
    if (c.open) return g.told.exit ? leave(DOOR[1]) : foe && hit(foe); if (thief?.latched) return hit(thief);
    if (!g.clamp.broken) return g.clamp.open ? hit(g.clamp) : go(p.z > -18.6 && Math.abs(p.x - CLAMP.x) < 1.6 ? { x: 4, z: -18 } : { x: CLAMP.x + .4, z: -19.4 });
    if (need && !g.cart.passed) { const cache = L.spare < need.need - need.held && L.pieces.find(q => !q.mine && q.state === 'rest'); if (cache) return go(cache); if (L.spare) return lend(need); } const near = g.alive.filter(e => e.state !== 'form').sort((a, b) => flat(a.pos, g.cart.at) - flat(b.pos, g.cart.at))[0]; if (near) return hit(near);
    return flat(p, g.cart.at) > 2.6 && go(g.cart.at);
  }
  const metal = opt.plan !== 'skip' && !L.sources.RC03, shop = () => p.x < 10.4 && Math.abs(p.z + 47.6) > .5 ? go({ x: 9.9, z: -47.6 }) : hold(BIN, 1.6);
  if (!c.open && !(opt.plan === 'bin' && metal)) return hold(CAGE, 1.9);
  if (need) return lend(need); if (opt.plan === 'bin' && metal) return shop(); if (!g.told.through) return foe && hit(foe);
  if (foe && p.z > -52) return hit(foe); if (metal) return shop();
  if (p.x > 10.6 && p.z > -52) return go({ x: 9.9, z: -47.6 }); if (!g.told.exit) return p.z > -60 ? leave([0, -51, -62]) : null; leave([0, -69.4, -76]);
};
