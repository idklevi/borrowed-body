// The menus: title, pause, and the sheets that open over either one. They know nothing about the game except what main.js hands them.
import { CHAPTERS, SCENES } from './campaign.js';
import { MAX } from './matter.js';
import { REJECTS, RESERVE } from './story.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

/** Words set large, out of small letters. Long names break into lines of about `wide` characters. */
export function bigText(text, wide = 13) {
  const lines = []; for (const w of text.toUpperCase().split(' ')) { const last = lines.at(-1); if (last && last.length + w.length < wide) lines[lines.length - 1] += ` ${w}`; else lines.push(w); }
  const EM = 13, ROWS = 11, c = document.createElement('canvas'); c.width = EM * Math.max(...lines.map(l => l.length)) + 4; c.height = ROWS * lines.length; const x = c.getContext('2d', { willReadFrequently: true }), ink = text.toUpperCase().replace(/[^A-Z]/g, ''); let n = 0, out = '';
  x.font = `bold ${EM / .602}px Menlo, Consolas, monospace`; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; lines.forEach((l, i) => { x.setTransform(1, 0, 0, .6, 1, ROWS * i + ROWS - 1.4); x.fillText(l, 0, 0); });
  const px = x.getImageData(0, 0, c.width, c.height).data; for (let j = 0; j < c.height; j++) { let row = ''; for (let i = 0; i < c.width; i++) { const a = px[(j * c.width + i) * 4 + 3]; row += a > 105 ? ink[n++ % ink.length] : ' '; } out += `${row.trimEnd()}\n`; }
  return out.trimEnd();
}
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The card on the pause screen. Each row is a label and its parts; a part is plain text or [tag, text]. */
export function ticket(g, wide = 46) {
  const S = g.scene, rows = [], row = (label, ...parts) => { const len = parts.reduce((n, p) => n + (Array.isArray(p) ? p[1] : p).length, 0); rows.push(`| <i>${label.padEnd(9)}</i>${parts.map(p => Array.isArray(p) ? `<${p[0]}>${esc(p[1])}</${p[0]}>` : esc(p)).join('')}${' '.repeat(Math.max(wide - 11 - len, 0))} |`); };
  const wrap = (label, text) => { let line = ''; for (const w of `${text} `.split(' ')) { if (line && (line + w).length > wide - 12 || !w) { row(label, line.trimEnd()); label = ''; line = ''; } line += `${w} `; } };
  const edge = `+${'-'.repeat(wide)}+`, gap = `|${' '.repeat(wide)}|`, free = who => g.story.rescued.includes(who) ? ['b', `[x] ${who.padEnd(6)}`] : ['i', `[ ] ${who.padEnd(6)}`];
  wrap('Chapter', `${g.chapter}. ${CHAPTERS[g.chapter - 1]}`); wrap('Scene', S.name); if (g.goal) wrap('To do', g.goal); rows.push(gap);
  row('Time', clock(g.stats.time)); row('Retries', String(g.stats.retries)); rows.push(gap);
  row('Body', ['b', '#'.repeat(g.mass)], ['i', '.'.repeat(MAX - g.mass)], `  ${g.mass} of ${MAX}`); row('Freed', ...REJECTS.slice(0, 3).map(free)); row('', ...REJECTS.slice(3).map(free));
  if (g.chapter > 1) { const have = Math.min(g.ledger.reserve, RESERVE); rows.push(gap); row('Spare', ['u', '#'.repeat(have)], ['i', '.'.repeat(RESERVE - have)], `  ${have} of ${RESERVE}`); }
  if (g.chapter > 3) row('Repairs', [g.story.kit ? 'b' : 'i', `[${g.story.kit ? 'x' : ' '}] Kit   `], [g.story.line ? 'b' : 'i', `[${g.story.line ? 'x' : ' '}] Line`]);
  return [edge, ...rows, edge].join('\n');
}

/** play(name): a sound. chapter(i): start chapter i, from 0. saved: whether there is a save to warn about. */
export function makeMenus({ play, chapter, saved }) {
  const open = [], show = (id, on) => { $(id).classList.toggle('off', !on); $(id).inert = !on; }, from = [];
  for (const h of document.querySelectorAll('[data-big]')) { h.setAttribute('aria-label', h.dataset.big.toLowerCase()); h.textContent = bigText(h.dataset.big, 20); }
  $('pausename').textContent = bigText('Paused');
  CHAPTERS.forEach((name, i) => { const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b><span>${esc(name)}</span><small>${SCENES.filter(s => s.chapter === i + 1).map(s => esc(s.name)).join(', ')}</small>`; b.onclick = () => { back(); chapter(i); }; $('chaplist').append(b); }); $('chapwarn').hidden = !saved;
  function sheet(id) { from.push(document.activeElement); const under = open.at(-1) ?? document.querySelector('#title:not(.off),#pause:not(.off)')?.id; if (under) $(under).inert = true; open.push(id); $(id).dataset.under = under ?? ''; show(id, true); $(id).scrollTop = 0; items()[0]?.focus({ preventScroll: true }); }
  function back() { const id = open.pop(); if (!id) return false; show(id, false); const under = $(id).dataset.under; if (under) $(under).inert = false; from.pop()?.focus?.({ preventScroll: true }); return true; }
  const page = () => $(open.at(-1)) ?? document.querySelector('#title:not(.off),#pause:not(.off),#end:not(.off)'), items = () => [...page()?.querySelectorAll('button,input,summary') ?? []].filter(e => e.offsetParent && !(e.type === 'radio' && !e.checked));
  for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => sheet(b.dataset.open); for (const b of document.querySelectorAll('[data-back]')) b.onclick = back;
  // Sliders and switches are real controls with a row of characters drawn over them
  const paint = i => { const t = i.previousElementSibling; if (!t?.classList.contains('txt')) return; const k = Math.round(i.value / 5); t.textContent = i.type === 'range' ? `[${'#'.repeat(k)}${'.'.repeat(20 - k)}] ${String(i.value).padStart(3)}` : i.checked ? '[x] On' : '[ ] Off'; };
  const inputs = document.querySelectorAll('.set>input'); for (const i of inputs) { i.addEventListener('input', () => { paint(i); play('tap'); }); }
  document.addEventListener('focusin', e => { if (e.target.closest?.('.page')) play('tap'); }); document.addEventListener('click', e => { if (e.target.closest?.('.page button')) play('clack'); }, true);
  document.addEventListener('pointerover', e => { const b = e.target.closest?.('.menu button,#chaplist button'); if (b && document.activeElement !== b) b.focus({ preventScroll: true }); });
  return {
    get open() { return open.length > 0; }, back, paint: () => inputs.forEach(paint),
    /** Up and down move through whatever is on screen. Returns true if the key was used. */
    key(e) {
      if (e.code === 'Escape' && open.length) { if (!e.repeat) back(); return true; }
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.code]; if (!d || e.target.tagName === 'TEXTAREA') return false; const list = items(); if (!list.length) return false; const at = list.indexOf(document.activeElement); list[(at + d + list.length) % list.length].focus(); e.preventDefault(); return true;
    },
    /** A button that erases something asks once more before it does. */
    sure(id, ask, act) { const b = $(id), text = b.textContent; b.onclick = () => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = text; act(); } else { b.dataset.sure = 1; b.textContent = ask; } }; b.addEventListener('blur', () => { delete b.dataset.sure; b.textContent = text; }); },
  };
}
