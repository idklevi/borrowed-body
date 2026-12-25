// A simple robot player, for checking that each chapter can be finished. It is not a measure of fun.
import { BOTS } from './bots/index.js';
import { BRIDGE, GAP, NOOK, PADDLE, SPOTS, TRAYS } from '../src/level.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function play(g, { plan = 'smash', greedy = true, throws = false, react = .22, limit = 500, each = null, bin = false, miss = 0, max = 10, seed = 1 } = {}) {
  // miss: how often a warning goes unseen. max: the biggest body this player chooses to keep.
  const seen = new Map(); let r = seed * 7919 % 2147483647; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, spots = e => { const k = `${e.key}:${Math.round((g.stats.time - e.t) * 10)}`; if (!seen.has(k)) seen.set(k, rnd() >= miss); return seen.get(k); };
  const dt = 1 / 60; let i = 0, wait = 0, side = 1;
  for (; i < limit * 60 && !g.done; i++) {
    const p = g.p, input = { x: 0, z: 0 }, go = to => { const d = flat(p, to) || 1; input.x = (to.x - p.x) / d; input.z = (to.z - p.z) / d; }; wait -= dt; each?.(g); const B = BOTS[g.chapter], opt = { plan, greedy, throws, bin, max, react };
    if (g.dead) { if (g.stats.retries > 15) break; g.retry(); continue; }
    /** Walk round the hole in the second deck, outside the paddle. */
    const round = to => { if (g.room === 1 && p.z < -31.5 && p.z > -42.5 && to.z < -40 && Math.abs(p.x - PADDLE.x) < 7.6 && p.z > -41.8) { const left = p.x < PADDLE.x, x = left ? -8.6 : 7.8; go(Math.abs(p.x - x) > .4 && p.z > -34 ? { x, z: Math.max(p.z, -33) } : { x, z: -42.4 }); } else go(to); };
    const foe = g.alive.filter(e => e.state !== 'form').sort((a, b) => flat(a.pos, p) - flat(b.pos, p))[0], loose = greedy && g.mass < max && g.ledger.pieces.find(q => !q.mine && q.state === 'rest' && g.ledger.room && (g.room !== 1 || (q.z < BRIDGE.z0) === (p.z < BRIDGE.z0)));
    const risk = g.alive.find(e => (e.state === 'windup' && flat(e.pos, p) < 3 && e.t > react && spots(e)) || (e.pulling && e.sight && e.held > .5)), thief = g.alive.find(e => e.kind === 'collector' && g.captive && !g.captive.open), fight = foe && !(thief && flat(foe.pos, p) > 2.4) && flat(foe.pos, p) < (g.room > 2 ? 4.5 : 6.5), need = g.trays.find(s => !s.far && s.held < s.need);
    if (g.ledger.pieces.some(q => q.mine && q.state === 'rest') && g.mass < max && wait < 0 && !(bin && g.room === 5 && !g.ledger.sources.RC01) && !(plan === 'gap' && g.room === 1 && p.z > GAP.z0 && p.z < -41)) { input.call = true; wait = .8; }
    if (g.mass > max && !fight && !risk) input.shed = true;
    const help = { go: to => steer(g, input, to), flat, hit: e => { const to = e.pos ?? e; if (flat(to, p) > g.form.reach + e.radius - .35) steer(g, input, to); else { p.yaw = Math.atan2(to.x - p.x, to.z - p.z); input.attack = i % 6 === 0; } }, lend: s => { if (flat(p, s) > 1.5) steer(g, input, s); else input.act = true; }, loose, foe, need, risk, thief, opt, i, rnd };
    if (B?.first?.(g, input, help)) { /* the chapter's own route has the controls */ }
    else if (risk) { const d = flat(risk.pos, p) || 1; if (g.dash.wait === 0) { input.x = (p.x - risk.pos.x) / d; input.z = (p.z - risk.pos.z) / d; input.dash = true; } else { input.x = -(risk.pos.z - p.z) / d * side; input.z = (risk.pos.x - p.x) / d * side; if (i % 90 === 0) side = -side; } }
    else if (fight) { const d = flat(foe.pos, p); if (throws && d > 2.5 && g.ledger.spare > 2) input.shed = true; if (d > g.form.reach + foe.radius - .35) go(foe.pos); else input.attack = i % 6 === 0; }
    else if (B) (B.play ?? B)(g, input, help);
    else if (g.room > 2) sorters(g, input, go, { loose, foe, need, bin });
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

/** Walk to a place, going round anything solid by feeling for the nearest free direction. */
function steer(g, input, to) {
  const p = g.p, r = g.form.radius, want = Math.atan2(to.x - p.x, to.z - p.z), near = Math.min(flat(p, to), 1.6), free = a => { for (let d = .25; d <= near; d += .25) { const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (g.boxes.some(b => !b.open && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r)) return false; } return true; };
  g.lean ??= 1; for (let k = 0; k < 12; k++) for (const s of [g.lean, -g.lean]) { const a = want + s * k * .26; if (free(a)) { if (k > 1) g.lean = s; input.x = Math.sin(a); input.z = Math.cos(a); return; } } input.x = Math.sin(want); input.z = Math.cos(want);
}
/** Chapter 2: thief first, then the job, then whatever is left. */
function sorters(g, input, _, { loose, foe, need, bin }) {
  const p = g.p, c = g.captive, go = to => steer(g, input, to), thief = g.alive.find(e => e.kind === 'collector'), hit = e => { if (flat(e.pos, p) > g.form.reach + e.radius - .35) go(e.pos); else { p.yaw = Math.atan2(e.pos.x - p.x, e.pos.z - p.z); input.attack = Math.round(g.t * 60) % 6 === 0; } };
  if (bin && g.room === 5 && !g.ledger.sources.RC01) { const inside = p.z > NOOK.z0 - .1 && p.x > 5.4; if (!inside && p.form !== 'light') { if (flat(p, { x: NOOK.x, z: -64 }) > .4) go({ x: NOOK.x, z: -64 }); else input.shed = true; } else if (!inside && Math.abs(p.x - NOOK.x) > .05) { const q = { x: NOOK.x, z: -63.4 }; if (flat(p, q) > .4) go(q); else { input.x = Math.sign(q.x - p.x) * .2; } } else if (flat(p, SPOTS.bin) > 1.3) { input.x = 0; input.z = 1; } else input.act = true; return; }
  if (g.room === 5 && p.z > NOOK.z0 - .4 && p.x > 5.4) { input.call = false; if (p.form !== 'light') input.shed = true; if (Math.abs(p.x - NOOK.x) > .05) input.x = Math.sign(NOOK.x - p.x) * .3; input.z = -1; return; }
  if (thief && c && !c.open && c.grab < 1) return hit(thief); if (loose) return go(loose);
  if (c && !c.open && c.up === 0) { if (flat(p, c.at) > 1.9) go(c.at); else input.act = true; return; }
  if (need && g.ledger.spare) { if (flat(p, need) > 1.5) go(need); else input.act = true; return; }
  if (foe) return hit(foe);
  if (g.room === 3 && g.told.exit) return go(Math.abs(p.x - 8) > .6 && p.z > -10 ? { x: 8, z: -9 } : { x: 8, z: -20 });
  if (g.room === 4 && g.told.locked) return go(p.z > -36.2 && Math.abs(p.x) > 1 ? { x: 0, z: -35 } : p.z > -42.6 ? { x: 0, z: -44 } : Math.abs(p.x + 8) > .6 && p.z > -50 ? { x: -8, z: -48.6 } : { x: -8, z: -60 });
  if (g.room === 5 && g.told.exit) return go(Math.abs(p.x + 9) > .6 && p.z > -76 ? { x: -9, z: -75 } : { x: -9, z: -84 });
}
