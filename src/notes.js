// Play notes for the fun test. They stay in this page: nothing is stored or sent. The player can copy them.
const clock = s => s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : 'never', PLACES = ['the line', 'the block', 'the cage', 'Dot', 'the lift'];
export function makeNotes(game) {
  let reached = {}, was = 0;
  return {
    watch() { if (game.stats.time < was) reached = {}; was = game.stats.time; reached[game.room] ??= game.stats.time; },
    text() {
      const s = game.stats, all = s.forms.light + s.forms.balanced + s.forms.heavy || 1, pc = k => `${Math.round(s.forms[k] / all * 100)}%`;
      return [`Time: ${clock(s.time)}   Retries: ${s.retries}   Hits taken: ${s.hits}`, `Reached: ${Object.entries(reached).slice(1).map(([r, t]) => `${PLACES[r]} ${clock(t)}`).join(', ')}`,
        `Time spent light ${pc('light')}, balanced ${pc('balanced')}, heavy ${pc('heavy')}`, `First threw a piece: ${clock(s.firstThrow)}   Pieces thrown: ${s.throws} (${s.pressured} during a fight)   Called back: ${s.calls} times`,
        `Past the wall by: ${s.squeezed ? 'squeezing through the gap' : 'smashing the block'}   First lent a piece: ${clock(s.firstLend)}`, `Dot: ${game.dot.state === 'with' ? 'helped' : 'left behind'}   Gentle mode: ${game.gentle ? 'on' : 'off'}`].join('\n');
    },
  };
}
