// How hard is a chapter? Plays it many times with players of different skill and size: node tools/measure.js [chapter]
import { Game } from '../src/game.js';
import { play } from '../test/bot.js';
const SKILL = { careful: { react: .22, miss: .05 }, average: { react: .32, miss: .35 }, careless: { react: .38, miss: .7 } }, CHAPTER = +process.argv[2] || 2, SIZE = { light: [3, 3], balanced: [5, 7], heavy: [9, 10] }, N = 24;
for (const [skill, k] of Object.entries(SKILL)) for (const [size, [body, max]] of Object.entries(SIZE)) {
  const s = { time: 0, hits: 0, retries: 0, taken: 0, stuck: 0, as: 0 };
  for (let seed = 1; seed <= N; seed++) { const g = new Game(seed * 131); g.startAt((CHAPTER - 1) * 3, body); s.time += play(g, { ...k, seed, max }); s.hits += g.stats.hits; s.retries += g.stats.retries; s.taken += g.stats.taken ?? 0; s.stuck += !g.done; if (!g.done && process.env.WHY) console.log(seed, g.scene.id, g.goal, g.p.x.toFixed(1), g.p.z.toFixed(1), g.mass, g.stats.retries, g.alive.map(e => [e.kind, e.state, e.pos.x.toFixed(1), e.pos.z.toFixed(1)].join(' '))); s.as += g.stats.forms[size] / g.stats.time; }
  console.log(`${skill.padEnd(9)} ${size.padEnd(9)} ${(s.time / N).toFixed(0).padStart(4)} s  hits ${(s.hits / N).toFixed(1).padStart(5)}  restarts ${(s.retries / N).toFixed(2)}  cages lost ${(s.taken / N).toFixed(2)}  unfinished ${s.stuck}/${N}  in that form ${(s.as / N * 100).toFixed(0)}%`);
}
