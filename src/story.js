// What the story remembers between scenes, and which endings it allows. No rendering, no hidden score.
export const REJECTS = ['Pip', 'Tick', 'Nim', 'Dot', 'Kit', 'Loop'], RESERVE = 6;
export const newStory = () => ({ rescued: [], kit: false, line: false, gauge: false, ending: null });
/** Counts each reject once, however often a scene is replayed. */
export function rescue(story, who) { if (!REJECTS.includes(who) || story.rescued.includes(who)) return false; story.rescued.push(who); return true; }
/** A and B are always possible. C needs spare matter, the repair kit and the workers' line. */
export function endings(story, reserve) {
  const missing = []; if (reserve < RESERVE) missing.push(`${RESERVE - reserve} more spare matter`); if (!story.kit) missing.push('the repair kit'); if (!story.line) missing.push('the workers’ line');
  return { A: true, B: true, C: !missing.length, missing };
}
/** Ending C takes 2 units from your body, or from the reserve when you are too small to spare them. */
export const retrofitCost = mass => mass >= 3 ? { body: 2, reserve: 0 } : { body: 0, reserve: 2 };
