// The loading screen and the wordmark. A plain script with no imports, so it is on screen before anything else has arrived.
// The name is set from loose letters lying in a heap: each one jumps to its place as the game loads. The same letters then become the title.
(() => {
  const FACE = {                                          // slab letters, like wooden poster type
    B: ['###########.', '############', '.###....####', '.###....####', '.##########.', '.##########.', '.###....####', '.###....####', '############', '###########.'],
    O: ['..########..', '.##########.', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '.##########.', '..########..'],
    R: ['###########.', '############', '.###....####', '.###....####', '.##########.', '.#########..', '.###..####..', '.###...####.', '#####...####', '#####...####'],
    W: ['#####....#####', '#####....#####', '.###......###.', '.###..##..###.', '.###..##..###.', '.###.####.###.', '.############.', '..####..####..', '..####..####..', '...##....##...'],
    E: ['############', '############', '.###.....###', '.###..##....', '.#######....', '.#######....', '.###..##....', '.###.....###', '############', '############'],
    D: ['##########..', '###########.', '.###...#####', '.###....####', '.###....####', '.###....####', '.###....####', '.###...#####', '###########.', '##########..'],
    Y: ['#####..#####', '#####..#####', '.####..####.', '..########..', '...######...', '....####....', '....####....', '....####....', '..########..', '..########..'],
  };
  const COLS = 110, ROWS = 23, WORDS = [['BORROWED', 0, 0], ['BODY', 0, 12.6]], TEXT = 'BORROWEDBODY', INK = ['#7fe0d0', '#f2ead2', '#ffd88a', '#123532', '#5a6d70'];
  const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)'), rand = (a, b) => a + Math.random() * (b - a);
  const canvas = $('mark'), ctx = canvas.getContext('2d'), load = $('load'), status = $('loadtext'), meter = $('loadbar');
  const marks = [], heap = []; let W, H, dpr, cell = 0, atlas, pose = 'load', target = 0, shown = 0, broken = false, ready = null, gone = 0, then = performance.now(), running = true, pressed = false;

  // The game needs a keyboard. A touch laptop still has a mouse or trackpad, so it is let in.
  const agent = navigator.userAgent, phone = /Android|iPhone|iPad|iPod|Mobile/i.test(agent) || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches);

  let n = 0; for (const [word, x0, y0] of WORDS) { let x = x0; for (const c of word) { FACE[c].forEach((row, j) => [...row].forEach((on, i) => { if (on === '#') marks.push({ c: x + i, r: y0 + j, ch: TEXT[n++ % 12], ink: word === 'BODY' ? 1 : 0 }); })); x += FACE[c][0].length + 1.4; } }
  for (const m of marks) { m.when = m.c / COLS * .72 + Math.random() * .28; m.turn = rand(-2.6, 2.6); m.vx = m.vy = 0; m.free = false; if (Math.random() < .018) m.ink = 2; }
  for (let i = 0; i < 520; i++) heap.push({ u: Math.random(), k: Math.random(), ch: TEXT[i % 12], turn: rand(-3, 3), drop: rand(.7, 1.6) });

  const mound = u => .035 + .085 * Math.exp(-(((u - .2) / .16) ** 2)) + .12 * Math.exp(-(((u - .83) / .15) ** 2)) + .03 * Math.sin(u * 21);
  /** Where the name sits: filling the middle while loading, then at the left above the menu. */
  function place() {
    if (phone) { const low = $('loadlow'), w = Math.min(W * .84, 520, H * .95), tall = w / COLS / .6 * ROWS, y = Math.max(12, (H - tall - 26 - low.offsetHeight) * .42); low.style.top = `${y + tall + 26}px`; return { x: (W - w) / 2, y, size: w / COLS }; }   // the name and the message, centred together
    if (pose === 'load') { const w = Math.min(W * .84, 1100, H * 1.35); return { x: (W - w) / 2, y: H * .44 - w / COLS / .6 * ROWS / 2, size: w / COLS }; }
    const w = Math.min(W - 48, Math.max(W * .47, 330), 760, H * .82); return { x: Math.max(W * .055, 24), y: H * .085, size: w / COLS };
  }
  function draw(c, x, y, ink, turn, k = 1) { const s = atlas.s, a = TEXT.indexOf(c); if (Math.abs(turn) < .02) ctx.setTransform(1, 0, 0, 1, x * dpr, y * dpr); else { const p = Math.cos(turn), q = Math.sin(turn); ctx.setTransform(p, q, -q, p, x * dpr, y * dpr); } ctx.drawImage(atlas.c, a * s, ink * s, s, s, -s * k / 2, -s * k / 2, s * k, s * k); }
  function cut(size) {                                    // every letter in every ink, drawn once
    const s = Math.ceil(size / .6 * 1.5 * dpr), c = document.createElement('canvas'); c.width = s * 12; c.height = s * INK.length; const x = c.getContext('2d'); x.font = `bold ${size / .6 * 1.06 * dpr}px ui-monospace, Menlo, Consolas, monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    INK.forEach((ink, j) => { x.fillStyle = ink; [...TEXT].forEach((l, i) => x.fillText(l, (i + .5) * s, (j + .54) * s)); }); atlas = { c, s };
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio, 2); canvas.width = W * dpr; canvas.height = H * dpr;
    for (const m of marks) if (!m.free) { const u = Math.random(); m.x = u * W; m.y = H - Math.random() * mound(u) * H; } settle();
  }
  function settle() { const p = place(); if (Math.abs(p.size - cell) > .01) cut(cell = p.size); for (const m of marks) { m.hx = p.x + (m.c + .5) * p.size; m.hy = p.y + (m.r + .5) * p.size / .6; if (m.free && calm.matches) { m.x = m.hx; m.y = m.hy; } } }
  const hand = { x: -999, y: -999 }; addEventListener('pointermove', e => { hand.x = e.clientX; hand.y = e.clientY; }); addEventListener('resize', resize);

  function frame(now) {
    if (!running) return; requestAnimationFrame(frame); const dt = Math.min((now - then) / 1000, .034), t = now / 1000; then = now;
    if (!broken && pose === 'load') {
      shown = Math.min(target, shown + dt * .95); const full = Math.round(shown * 36); const bar = `[${'#'.repeat(full)}${'.'.repeat(36 - full)}] ${String(Math.round(shown * 100)).padStart(3)}%`; if (meter.textContent !== bar) meter.textContent = bar;
      if (shown >= 1 && ready && !load.classList.contains('set')) { load.classList.add('set'); status.textContent = 'Press any key'; if (pressed) leave(); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); if (pose !== 'load') gone += dt;
    if (gone < 1.6 && !(phone && H < 500)) for (const h of heap) { const y = H - h.k * mound(h.u) * H + (gone * h.drop) ** 2 * 700; if (y < H + 20) draw(h.ch, h.u * W, y, 4, h.turn); }
    const sweep = (t * .22 % 1.5) * 1.5 - .3, shift = cell * .55;
    for (const m of marks) {
      if (!m.free && shown >= m.when * .97) { m.free = true; m.vy = -rand(200, 620); if (calm.matches) { m.x = m.hx; m.y = m.hy; m.vy = 0; } }
      if (m.free && !calm.matches) {
        if (pose === 'fall') { m.vy += 1500 * dt; } else { const dx = m.x - hand.x, dy = m.y - hand.y, d = dx * dx + dy * dy, R = 74; let ax = (m.hx - m.x) * 95, ay = (m.hy - m.y) * 95; if (d < R * R && pose === 'title') { const l = Math.sqrt(d) || 1, k = (1 - l / R) * 5200; ax += dx / l * k; ay += dy / l * k; } m.vx += (ax - m.vx * 15) * dt; m.vy += (ay - m.vy * 15) * dt; }
        m.x += m.vx * dt; m.y += m.vy * dt;
      }
      if (m.y > H + 40) continue;
      const far = m.free && pose !== 'fall' ? Math.min((Math.abs(m.hx - m.x) + Math.abs(m.hy - m.y)) / 170, 1) : pose === 'fall' ? Math.min(Math.abs(m.y - m.hy) / 170, 1) : 1, turn = calm.matches ? 0 : m.turn * far, lit = !calm.matches && Math.abs(m.c / COLS + m.r * .012 - sweep) < .035;
      if (!m.free) { draw(m.ch, m.x, m.y, 4, m.turn); continue; }
      if (far < .5) draw(m.ch, m.x + shift, m.y + shift, 3, turn); draw(m.ch, m.x, m.y, lit && !m.ink ? 1 : lit ? 2 : m.ink, turn);
    }
    if (pose === 'fall' && gone > 1.8 && marks.every(m => m.y > H + 40 || calm.matches)) { running = false; canvas.hidden = true; }
  }
  /** Open the curtain: the letters fly to the title, and whoever is waiting is told. */
  function leave() { if (pose !== 'load' || !ready) return; const go = ready; ready = null; pose = 'title'; settle(); load.classList.add('done'); setTimeout(() => load.remove(), 1300); go(); }
  const press = e => { if (pose !== 'load' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; if (e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); } pressed = true; if (load.classList.contains('set')) leave(); };
  addEventListener('keydown', press, true); addEventListener('pointerup', press, true);

  window.boot = {
    /** True on a phone or tablet, where the game is not loaded at all. */
    phone,
    get waiting() { return pose === 'load'; },
    /** k: 0 to 1. what: a few words about it. */
    progress(k, what) { if (broken) return; target = Math.max(target, k); if (what && !load.classList.contains('set')) status.textContent = what; },
    /** Everything is loaded. then() runs on the first key or click, which is also what lets the browser play sound. */
    ready(then) { target = 1; ready = then; },
    fail(text) { if (broken) return; broken = true; load.classList.add('bad'); status.textContent = `The game could not load. ${text ?? ''}`; meter.textContent = 'Check your connection, then reload the page.'; },
    /** Let the letters drop: the game is starting. now: skip the show. */
    fall(now) { if (pose === 'load') { load.remove(); ready = null; } pose = 'fall'; gone = 0; if (now || calm.matches) { running = false; canvas.hidden = true; } else for (const m of marks) { m.free = true; m.vx = rand(-160, 160); m.vy = -rand(60, 420); } },
  };
  if (phone) {
    const line = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
    load.classList.add('phone'); status.replaceChildren(line('b', 'Play this on a PC'), line('span', 'Borrowed Body needs a keyboard, so it doesn’t run on phones or tablets. Open this address on your computer:'), line('i', location.host));
  }
  resize(); boot.progress(phone ? 1 : .06); requestAnimationFrame(frame);
})();
