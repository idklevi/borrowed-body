// All 24 scenes as data. A later chapter can change its own scenes through `scenes` in its rule file.
import { LATER } from './chapters/index.js';
// caches: guaranteed matter. drops: matter from robots. trays: units lent at the same time. spare: matter kept for the retrofit.
const S = (id, chapter, name, goal, o) => ({ id, chapter, name, goal, caches: {}, drops: {}, trays: {}, spare: {}, rescues: [], sets: [], robots: [], built: false, ...o });
export const CHAPTERS = ['Reject Bin', 'The Sorters', 'The Magnetic Floor', 'The Useful Ones', 'The Spare Matter', 'The Loading Docks', 'The Control Wing', 'The Final Impression'];
export const SCENES = [
  S('S01', 1, 'The conveyor wakes', 'Get Pip through the shutter', { built: true, caches: { S01_cache: 2 }, drops: { S01_sweeper: 1 }, trays: { S01_shutter: 1 }, robots: ['sweeper'], music: 'M01' }),
  S('S02', 1, 'The reject chute', 'Cross the chute', { built: true, checkpoint: 'CP01', rescues: ['Pip'], caches: { S02_cache: 2 }, drops: { S02_crusher: 1 }, trays: { S02_catcher: 1 }, robots: ['sweeper', 'crusher'], music: 'M02' }),
  S('S03', 1, 'The service lift', 'Bring the lift down', { built: true, checkpoint: 'CP01b', caches: { S03_cache: 1 }, trays: { S03_left: 1, S03_right: 1 }, robots: ['sweeper', 'crusher'], music: 'M02' }),
  S('S04', 2, 'The cabinets', 'Free Tick and Nim', { built: true, checkpoint: 'CP02', caches: { S04_cache: 2 }, drops: { S04_collector: 1 }, rescues: ['Tick', 'Nim'], robots: ['sweeper', 'collector'], music: 'M03' }),
  S('S05', 2, 'The splitting line', 'Hold the bridge', { built: true, checkpoint: 'CP03', caches: { S05_cache: 2 }, drops: { S05_crusher: 1 }, trays: { S05_bridge: 2 }, robots: ['crusher', 'sweeper'], music: 'M04' }),
  S('S06', 2, 'The stocking room', 'Free Dot', { built: true, checkpoint: 'CP03b', caches: { S06_cache: 1 }, trays: { S06_shelf: 1 }, spare: { RC01: 2 }, rescues: ['Dot'], robots: ['collector', 'sweeper'], music: 'M04' }),
  S('S07', 3, 'The pull test', 'Get past the Magnet', { checkpoint: 'CP04', caches: { S07_cache: 1 }, drops: { S07_magnet: 1 }, robots: ['magnet', 'crusher'], music: 'M06' }),
  S('S08', 3, 'The gantry', 'Break the gantry’s latch', { checkpoint: 'CP05', caches: { S08_cache: 2 }, robots: ['gantry', 'sweeper'], music: 'M07' }),
  S('S09', 3, 'Behind the wall', 'Open the hatch', { checkpoint: 'CP06', trays: { S09_hatch: 1 }, music: 'M05' }),
  S('S10', 4, 'A place with homes', 'Move the workers’ lift', { caches: { S10_cache: 1 }, trays: { S10_lift: 1 }, music: 'M05' }),
  S('S11', 4, 'Don’t break the line', 'Hold both supports', { caches: { S11_cache: 2 }, trays: { S11_brace: 2 }, sets: ['line'], robots: ['blocker', 'collector'], music: 'M04' }),
  S('S12', 4, 'Gauge’s objection', 'Send the test cart round', { checkpoint: 'CP07', caches: { S12_cache: 1 }, trays: { S12_cart: 2 }, music: 'M08' }),
  S('S13', 5, 'Workshop inventory', 'Secure the first spare bin', { checkpoint: 'CP08', spare: { RC02: 2 }, robots: ['sweeper'], music: 'M08' }),
  S('S14', 5, 'The seized repair kit', 'Get the kit to Mara', { checkpoint: 'CP09', caches: { S14_cache: 2 }, trays: { S14_clamp: 2 }, sets: ['kit'], robots: ['collector', 'magnet', 'sweeper'], music: 'M09' }),
  S('S15', 5, 'The last stockroom', 'Free Kit and Loop', { checkpoint: 'CP10', caches: { S15_cache: 1 }, trays: { S15_door: 1 }, spare: { RC03: 2 }, rescues: ['Kit', 'Loop'], robots: ['sweeper', 'blocker'], music: 'M09' }),
  S('S16', 6, 'Open air', 'Open the dock gate', { caches: { S16_cache: 1 }, trays: { S16_gate: 2 }, robots: ['sweeper'], music: 'M10' }),
  S('S17', 6, 'Across the yard', 'Keep the way clear', { checkpoint: 'CP11', caches: { S17_cache: 1 }, trays: { S17_platform: 2 }, robots: ['blocker', 'collector', 'sweeper'], music: 'M11' }),
  S('S18', 6, 'The choice to return', 'Ready the exit', { checkpoint: 'CP12', trays: { S18_release: 1 }, music: 'M10' }),
  S('S19', 7, 'Last chance workshop', 'Check the three needs', { recovers: ['RC01', 'RC02', 'RC03', 'line'], robots: ['collector'], music: 'M12' }),
  S('S20', 7, 'The instruction hall', 'Hold the passage', { checkpoint: 'CP13', caches: { S20_cache: 2 }, trays: { S20_passage: 2 }, robots: ['magnet', 'crusher', 'blocker'], music: 'M13' }),
  S('S21', 7, 'The last door', 'Open the last door', { music: 'M12' }),
  S('S22', 8, 'Sorting phase', 'Break both sorter latches', { checkpoint: 'CP14', caches: { S22_cache: 2 }, robots: ['compositor', 'sweeper'], music: 'M14' }),
  S('S23', 8, 'Compression and release', 'Stop the press', { checkpoint: 'CP15', caches: { S23_cache: 2 }, trays: { S23_left: 1, S23_right: 1 }, robots: ['compositor', 'magnet', 'blocker'], music: 'M14' }),
  S('S24', 8, 'The route you leave behind', 'Choose', { checkpoint: 'CP16', endings: ['A', 'B', 'C'], music: 'M15' }),
].map(s => LATER[s.chapter] ? { ...s, ...LATER[s.chapter].scenes[s.id], built: LATER[s.chapter].ready } : s);
const sum = o => Object.values(o).reduce((a, b) => a + b, 0), twice = a => a.filter((x, i) => a.indexOf(x) !== i);
/** Every problem in the plan, in words. An empty list means it holds together. */
export function check(scenes = SCENES, kinds = ['sweeper', 'crusher', 'magnet', 'collector', 'blocker', 'gantry', 'compositor']) {
  const bad = []; for (const [what, ids] of [['scene', scenes.map(s => s.id)], ['checkpoint', scenes.flatMap(s => s.checkpoint ?? [])], ['matter', scenes.flatMap(s => [s.caches, s.drops, s.spare].flatMap(Object.keys))], ['tray', scenes.flatMap(s => Object.keys(s.trays))], ['rescue', scenes.flatMap(s => s.rescues)]]) for (const id of twice(ids)) bad.push(`${what} ${id} appears twice`);
  scenes.forEach((s, i) => {
    if (s.id !== `S${String(i + 1).padStart(2, '0')}`) bad.push(`${s.id} is out of order`); if (!s.goal || !s.music) bad.push(`${s.id} has no goal or music`);
    if (sum(s.trays) > 1 + sum(s.caches)) bad.push(`${s.id} asks for more than the smallest body can lend`);          // you always arrive with at least 2, and the core stays
    for (const k of s.robots) if (!kinds.includes(k)) bad.push(`${s.id} uses an unknown robot, ${k}`); for (const [id, n] of Object.entries(s.drops)) if (n < 1 || n > 2) bad.push(`${id} drops ${n}`);
  });
  const past = s => scenes.filter(o => o.chapter < s.chapter), need = scenes.find(s => s.endings), have = k => scenes.some(s => s.sets.includes(k));
  if (need) { if (sum(Object.assign({}, ...past(need).map(s => s.spare))) < 6) bad.push('the retrofit can never be paid for'); for (const k of ['kit', 'line']) if (!have(k)) bad.push(`nothing sets ${k}`); }
  return bad;
}
