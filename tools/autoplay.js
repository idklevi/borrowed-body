// Lets the scripted player play in the browser, through the real drawing code. In the page's console, or through a browser tool:
//   const { autoplay } = await import('/tools/autoplay.js'); await autoplay({ room: 6, body: 5, seconds: 60 })
// room counts from 0 (S01 is 0, S07 is 6). stop(g) can end it early. Afterwards the page is held still, so you can take a screenshot; __dbg.hold(false) lets it go.
import { Game } from '../src/game.js';
import { play } from '../test/bot.js';
export async function autoplay({ room = null, body = 5, seconds = 60, stop = () => false, ...o } = {}) {
  const D = window.__dbg, g = D.game, raw = Game.prototype.step; let mine = null, inside = false; D.hold(true); document.querySelector('#title').style.display = 'none';
  if (D.mode === 'title') D.skip(room ?? 0, body); else if (room !== null) g.startAt(room, body);
  const STOP = {}, t0 = g.stats.time; g.step = function (dt, input) { if (inside) return raw.call(g, dt, mine); if (stop(g) || g.stats.time - t0 > seconds) throw STOP; inside = true; mine = input; try { D.step(dt); } finally { inside = false; } };
  try { play(g, { limit: seconds + 60, ...o }); } catch (e) { if (e !== STOP) throw e; } finally { delete g.step; }
  D.render(); return { scene: g.scene.id, done: g.done, goal: g.goal, mass: g.mass, hits: g.stats.hits, retries: g.stats.retries, time: +g.stats.time.toFixed(1), at: [+g.p.x.toFixed(1), +g.p.z.toFixed(1)] };
}
