// Numbers and small helpers that every rule file shares. It imports nothing, so any file can use it at load time.
export const R = {
  speed: 4.2, accel: 12, turn: 14, health: 100, safe: .8,
  swing: .40, hitFrom: .36, hitTo: .66, buffer: .18, arc: 1.15,
  throwSpeed: 17, throwRange: 7, throwRest: .26, throwHurt: .45, call: 18, callSpeed: 17, callHurt: .35,
  lend: .3, lever: .5, jam: 6, lift: 24, attackers: 2, crowd: { light: 1, balanced: 2, heavy: 4 }, press: 18, paddle: 12, grab: 8, latch: 1.3, crank: 18, shelf: 14, bin: .8,
};
export const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(Math.max(v, a), b);
export const over = (p, b, m = 0) => p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m;
/** Solid boxes. kind decides how it is drawn: wall, pillar, crate, cabinet, cage or shutter. Any other kind is solid, and the chapter's own view draws it. */
export const wall = (x0, x1, z0, z1, h = 1.5, kind = 'wall') => ({ x0, x1, z0, z1, h, kind });
export const block = (x, z, w, l, h = 1.3, kind = 'crate') => wall(x - w / 2, x + w / 2, z - l / 2, z + l / 2, h, kind);
/** A place that is not there. Stands in for a bridge or a dock in chapters without one. */
export const NOWHERE = { x0: 9990, x1: 9991, z0: 9990, z1: 9991 };
/** A chapter that has not been written yet: three empty decks, never offered to the player. */
export const blank = (chapter, ids, ready = false) => ({
  chapter, ready, trays: {}, scenes: {},
  rooms: ids.map((id, i) => ({ id, chapter, from: 10 - i * 24, spawn: { x: 0, z: 7 - i * 24 } })),
  plan: { decks: ids.flatMap((_, i) => [{ scene: i, x0: -8, x1: 8, z0: -10 - i * 24, z1: 10 - i * 24 }, ...(i < 2 ? [{ scene: i, x0: -2, x1: 2, z0: -14 - i * 24, z1: -10 - i * 24, way: true }] : [])]), build: () => ({ doors: [], boxes: [] }) },
  setup() {}, script(g) { if (g.room % 3 === 2 && g.p.z < -56 && !g.done) { g.ledger.leave(); g.done = true; g.say('won'); } }, goal: () => 'Go on', end: { title: 'Nothing here yet', text: () => '' },
});
