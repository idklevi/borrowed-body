// Chapter 2, The Sorters: free Tick and Nim, hold the splitting line, and bring Dot out of the stockroom.
import { rescue } from './story.js';
import { BRIDGE2, SPOTS } from './level.js';
import { R, flat, over } from './game.js';

const NEED = 6, friend = (g, who, at) => { g.friends[who] = { state: 'with', x: at.x, z: at.z, yaw: 0, goals: null }; };
const everyone = g => [g.pip, ...Object.values(g.friends)], send = (g, ...path) => everyone(g).forEach((f, i) => { f.goals = path.map(q => ({ x: q.x + (i - 1) * 1.1, z: q.z + (i % 2) * .8 })); });

/** The factory sends one more after a heavy body. Being smaller when the wave comes keeps it away. */
const extra = (g, id, x, z) => { if (g.p.form !== 'heavy') return; g.spawn('sweeper', { x, z }, id); if (!g.warned) { g.warned = true; g.line('Pip', 'They send more when you’re that big!'); } };
export function setup2(g) {
  const L = g.ledger, c = g.scene.caches, r = g.room; g.crank = 0;
  const lock = (id, who, safe, up = 0) => { g.captive = { id, who, safe, up, at: SPOTS.cages[id], open: false, grab: 0, held: false, gone: 0 }; for (const w of who) g.friends[w] = { state: 'caged' }; };
  if (r > 3) for (const [i, who] of ['Tick', 'Nim'].entries()) friend(g, who, { x: g.p.x + (i ? .9 : -.9), z: g.p.z + 1.1 - i * .3 });
  if (r === 3) { L.mint('S04_cache', c.S04_cache, { x: -9.6, z: 1.6 }); lock('S04', ['Tick', 'Nim'], [{ x: 9.6, z: -8.6 }, { x: 10.8, z: -7.6 }]); }
  if (r === 4) { L.mint('S05_cache', c.S05_cache, { x: 3.4, z: -24.4 }); g.spawn('crusher', { x: 0, z: -32.6 }, 'S05_crusher'); }
  if (r === 5) { L.mint('S06_cache', c.S06_cache, { x: 1.6, z: -60.6 }); lock('S06', ['Dot'], [{ x: -6.6, z: -73.8 }], 1); }
}
export function script2(g, once, first) {
  const t = g.t, p = g.p, dt = g.dt, r = g.room, c = g.captive;
  if (c && !c.open) {
    if (c.grab < 1) c.grab = c.held ? Math.min(c.grab + dt / R.grab, 1) : Math.max(c.grab - dt * .06, 0); c.held = false;
    if (c.grab >= 1) { if (!c.gone) { g.stats.taken = (g.stats.taken ?? 0) + 1; g.say('taken', { at: c.at }); } c.gone += dt; if (c.gone > 1.6) g.retry(); return true; }
  }
  if (c?.open) c.who.forEach(who => { const f = g.friends[who]; if (f.state === 'with' && f.goals && !f.goals.length && rescue(g.story, who)) g.say('rescued', { who, at: { x: f.x, z: f.z } }); });
  const safe = c?.who.every(who => g.story.rescued.includes(who));
  if (r === 3) {
    once('see', t > .8 && first, () => g.line('Pip', 'I thought we were the only ones.'));
    once('foes', t > 1.4, () => { g.spawn('sweeper', { x: 10.4, z: -8.4 }, 'S04_a'); g.spawn('sweeper', { x: 10.4, z: 1.5 }, 'S04_b'); extra(g, 'S04_x', 10.4, 8.4); });
    once('tick', t > 3 && first, () => g.line('Tick', 'The latch! Get the latch! It’s coming back!'));
    once('thief', t > 4.5, () => { g.spawn('collector', { x: -10.4, z: -8.6 }, 'S04_collector'); if (first) g.line('Pip', 'That one wants the cage. Get it off!'); });
    once('out', c.open, () => { if (first) g.line('Nim', 'It’s open. It’s really open.'); g.spawn('crusher', { x: 0, z: 8.4 }, 'S04_c'); g.spawn('sweeper', { x: -10.4, z: 1.5 }, 'S04_d'); extra(g, 'S04_y', 10.4, 8.4); });
    once('again', g.told.thief && !c.open && t > g.told.thief + 9, () => g.spawn('collector', { x: 10.4, z: -8.4 }, 'S04_e'));
    once('exit', safe && g.told.thief && !g.alive.length, () => { g.doors[0].open = true; g.say('door', { at: { x: 8, z: -10.7 } }); for (const f of everyone(g)) f.goals = null; g.line('Tick', 'Out. Out, out, out. This way.'); });
  }
  if (r === 4) {
    const s = g.tray('S05_bridge'), full = g.full('S05_bridge');
    once('wait', t > .5, () => { send(g, { x: 6.6, z: -20.4 }); if (first) g.line('Pip', 'That one is not going to fit in a drawer.'); });
    once('lent', s.held > 0, () => g.spawn('sweeper', { x: -4, z: -34.8, wants: 'tray' }, 'S05_a'));
    once('more', g.crank > .35, () => { g.spawn('sweeper', { x: 4, z: -34.8, wants: 'tray' }, 'S05_b'); g.spawn('sweeper', { x: -8.4, z: -19.4 }, 'S05_d'); extra(g, 'S05_x', 8, -34.8); });
    once('last', g.crank > .7, () => { g.spawn('sweeper', { x: -8.4, z: -34.8, wants: 'tray' }, 'S05_c'); extra(g, 'S05_y', 8, -34.8); });
    if (!g.told.locked) g.crank = full ? Math.min(g.crank + dt / R.crank, 1) : Math.max(g.crank - dt / R.crank / 3, 0);
    once('locked', g.crank === 1, () => { g.shut = true; g.bridge.open = true; g.say('bridge', { out: true, at: { x: 0, z: -39 } }); g.sendBack('S05_bridge'); send(g, { x: 0, z: -34.8 }, { x: 0, z: -39 }, { x: -1, z: -44.4 }); });
    once('across', g.told.locked && p.z < BRIDGE2.z0 - .4 && everyone(g).every(f => f.z < BRIDGE2.z0), () => { g.doors[1].open = true; g.say('door', { at: { x: -8, z: -50.7 } }); for (const f of everyone(g)) f.goals = null; if (first) g.line('Nim', 'You got them back. The pieces. I thought you lost them.'); });
  }
  if (r === 5) {
    once('houses', t > .8 && first, () => { g.line('Pip', 'They have houses up there?'); g.line('Dot', 'Hello? Is somebody there?'); });
    if (g.full('S06_shelf') && c.up > 0) c.up = Math.max(c.up - dt / R.shelf, 0);
    once('stay', t > .8, () => send(g, { x: -9.4, z: -61.4 }));
    once('lent', g.tray('S06_shelf').held > 0, () => { g.spawn('collector', { x: -11.8, z: -74.4 }, 'S06_a'); g.spawn('sweeper', { x: 7.8, z: -74.8, wants: 'tray' }, 'S06_b'); });
    once('half', c.up < .5, () => { g.spawn('crusher', { x: 7.6, z: -66.5 }, 'S06_c'); extra(g, 'S06_x', -11.8, -60); });
    once('down', c.up === 0, () => { g.shut = true; g.sendBack('S06_shelf'); g.say('bridge', { out: false, at: c.at }); });
    once('out', c.open, () => { g.line('Dot', 'Could... could I come too?'); g.line('Pip', 'We haven’t exactly got tickets.'); });
    once('exit', safe && !g.alive.length, () => { g.doors[2].open = true; g.say('door', { at: { x: -9, z: -76.7 } }); for (const f of everyone(g)) f.goals = null; });
    if (p.z < SPOTS.vent.z && !g.done) { g.ledger.leave(); g.done = true; g.say('won'); }
  }
}
/** What E does here, besides lending. */
export function near2(g) {
  const p = g.p, c = g.captive;
  if (c && !c.open && c.up === 0 && c.grab < 1 && flat(p, c.at) < 2.1) return { id: 'latch', free: true, time: R.latch, at: c.at, text: 'Hold E to open the latch' };
  if (g.room === 5 && !g.ledger.sources.RC01 && flat(p, SPOTS.bin) < 1.7) return { id: 'bin', free: true, time: R.bin, at: SPOTS.bin, text: 'Hold E to set this spare metal aside for repairs. Your body stays the same' };
  return null;
}
export function use2(g, id) {
  const c = g.captive;
  if (id === 'latch') { c.open = true; c.who.forEach((who, i) => { friend(g, who, { x: c.at.x + (c.who.length > 1 ? (i ? .4 : -.4) : 0), z: c.at.z + 1.1 }); g.friends[who].goals = [{ x: c.at.x + (c.safe[i].x > c.at.x ? 1.7 : -1.7), z: c.at.z + 1.2 }, { x: c.safe[i].x, z: c.safe[i].z }]; }); g.say('freed', { at: c.at }); }
  if (id === 'bin' && g.ledger.bank('RC01', g.scene.spare.RC01)) { g.say('banked', { at: SPOTS.bin, have: g.ledger.reserve, need: NEED }); g.line('Pip', 'Nobody’s using it. Somebody might need it.'); }
}
export function goal2(g) {
  const c = g.captive, r = g.room; if (c?.grab >= 1) return '';
  if (r === 3) return !c.open ? (g.alive.some(e => e.latched) ? 'Hit the Collector before it takes the cage' : 'Open the cage') : g.told.exit ? 'Take them out of the cabinets' : g.alive.length ? 'Break the last machines' : 'Get Tick and Nim to safety';
  if (r === 4) { const s = g.tray('S05_bridge'); return g.told.across ? 'Go on to the stockroom' : g.told.locked ? 'Cross the bridge' : s.held < s.need ? `Lend the tray ${s.need - s.held} piece${s.need - s.held > 1 ? 's' : ''} to push the bridge out` : 'Keep them off the tray'; }
  return !c.open ? (c.up > 0 ? (g.full('S06_shelf') ? 'Keep the shelf coming down' : 'Lend the tray 1 piece to lower the shelf') : g.alive.some(e => e.latched) ? 'Hit the Collector before it takes the cage' : 'Open Dot’s cage') : g.told.exit ? 'Follow the green light' : g.alive.length ? 'Break the last machines' : 'Get Dot to safety';
}
