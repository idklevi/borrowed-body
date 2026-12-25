// The scripted player's route through this chapter.
import { AT, STOP } from '../../src/chapters/ch6.js';
export default (g, input, { go, hit, lend, flat, loose, foe, need, thief }) => {
  const p = g.p, T = g.told, c = g.cart;
  if (g.room === 15) {
    if (!T.out) return go({ x: 0, z: 8 }); if (T.open) return go(p.z > -11 && Math.abs(p.x + 6) > .6 ? { x: -6, z: -10.6 } : { x: -6, z: -20 });
    if (loose) return go(loose); if (need && g.ledger.spare) return lend(need); if (foe) return hit(foe); return go({ x: -1.6, z: -7 });
  }
  if (g.room === 16) {
    if (thief) return hit(thief); if (c.why === 'points') { if (flat(p, AT.points) > 1.6) return go(AT.points); input.act = true; return; }
    if (need && g.ledger.spare) return lend(need); if (foe) return hit(foe); if (loose) return go(loose);
    if (T.clear) return go(p.z > -38 && Math.abs(p.x - 3) > .5 ? { x: 3, z: -37.6 } : { x: 3, z: -50 });
    return go(c.s < STOP.points ? { x: 6, z: -24.6 } : { x: 0, z: -34 });
  }
  if (need && !T.ready) return lend(need); if (T.ready && !T.home) { if (g.mass < 10) input.call = Math.round(g.t * 60) % 40 === 0; return; }
  if (T.wing) return p.z > -65 && Math.abs(p.x - 7) > .5 ? go({ x: 7, z: -64.6 }) : p.z > -72 ? go({ x: 7, z: -73 }) : Math.abs(p.x) > .6 && p.z > -76 ? go({ x: 0, z: -74.6 }) : go({ x: 0, z: -82 });
};
