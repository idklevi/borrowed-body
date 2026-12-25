// All sounds are made here in code: no audio files. The theme is paper and typewriters.
// Each one is rendered once at load into a few variants, levelled, then played as a buffer.

const RATE = 44100;

// ───────── pure helpers (unit tested) ─────────
/** Did a looping run cycle pass a foot landing (phase 0 or 0.5) between two phases? */
export const footLanded = (before, now) => now < before || (before < .5 && now >= .5);

/** Pan and volume for a sound at `at`, heard from `ear`. The camera looks along -z, so x is left/right. */
export function place(at, ear) {
  if (!at) return { pan: 0, gain: 1 };
  const dx = at.x - ear.x, d = Math.hypot(dx, at.z - ear.z);
  return { pan: Math.max(-.8, Math.min(.8, dx / 7)), gain: 1 / (1 + (d / 6) ** 2) };
}

// ───────── building blocks ─────────
export const rand = (a, b) => a + Math.random() * (b - a);
let noiseData;
function noiseBuffer(ctx) {
  noiseData ??= Float32Array.from({ length: RATE * 2 }, () => Math.random() * 2 - 1);
  const b = ctx.createBuffer(1, noiseData.length, RATE); b.copyToChannel(noiseData, 0); return b;
}
function envelope(ctx, t, dur, gain, attack) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(gain * .001, t + dur);
  g.gain.linearRampToValueAtTime(0, t + dur + .004); return g;
}
/** Filtered noise: air, paper, scrapes. `to` sweeps the filter. */
export function noise(k, t, dur, { type = 'bandpass', freq, to = freq, q = 1, gain = 1, attack = .002 }) {
  const s = k.ctx.createBufferSource(), f = k.ctx.createBiquadFilter(), g = envelope(k.ctx, t, dur, gain, attack);
  s.buffer = k.noise; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  s.connect(f).connect(g).connect(k.out); s.start(t, rand(0, 1.5)); s.stop(t + dur + .01);
}
/** A pitched body: thumps, growls, bells. */
export function tone(k, t, dur, { type = 'sine', freq, to = freq, gain = 1, attack = .002, lowpass = 0 }) {
  const o = k.ctx.createOscillator(), g = envelope(k.ctx, t, dur, gain, attack); o.type = type;
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  let node = o;
  if (lowpass) { const f = k.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass; node = o.connect(f); }
  node.connect(g).connect(k.out); o.start(t); o.stop(t + dur + .01);
}
/** One typewriter key: the slap of the type bar, then the frame ringing. */
export function key(k, t, gain = 1, pitch = rand(.8, 1.25)) {
  noise(k, t, .018, { type: 'highpass', freq: 2600 * pitch, gain: gain * .8, attack: .0005 });
  noise(k, t, .045, { freq: 1500 * pitch, q: 5, gain: gain * 1.6, attack: .001 });
  tone(k, t, .05, { freq: 260 * pitch, to: 150 * pitch, gain: gain * .35 });
}
export function keys(k, from, span, n, gain, bias = 1.8) {        // bias > 1 packs them toward the start
  for (let i = 0; i < n; i++) { const u = Math.random() ** bias; key(k, from + u * span, gain * rand(.35, 1) * (1 - u * .7)); }
}

// ───────── the sounds ─────────
// level: loudest 50 ms, as RMS. room: share of the small-room echo.
// gap: shortest time in seconds between two of the same sound, so a crowd does not turn to mush.
export const SOUNDS = {
  swing:     { dur: .30, level: .055, variants: 4, make: k => {
    noise(k, 0, .22, { freq: rand(700, 900), to: rand(2600, 3200), q: 1.4, gain: .8, attack: .07 });
    noise(k, .03, .16, { type: 'highpass', freq: 5000, gain: .15, attack: .06 }); } },
  hit:       { gap: .04, dur: .35, level: .17, variants: 4, make: k => {
    key(k, 0, 1.1, rand(.65, .8)); tone(k, 0, .16, { freq: 170, to: 62, gain: 1.1 });
    noise(k, .004, .13, { freq: 900, to: 380, q: .8, gain: .9 }); keys(k, .03, .22, 7, .35); } },
  kill:      { gap: .07, dur: 1.7, level: .22, variants: 3, room: .3, make: k => {
    tone(k, 0, .5, { freq: 150, to: 36, gain: 1.5 }); noise(k, 0, .35, { type: 'lowpass', freq: 3200, to: 260, gain: 1.1 });
    keys(k, .02, 1.35, 60, .55); } },
  warn:      { gap: .12, dur: .54, level: .10, variants: 3, make: k => {
    tone(k, 0, .52, { type: 'sawtooth', freq: 68, to: 178, gain: .7, attack: .40, lowpass: 900 });
    tone(k, 0, .52, { type: 'sawtooth', freq: 71, to: 189, gain: .5, attack: .40, lowpass: 900 });
    noise(k, 0, .52, { freq: 500, to: 2700, q: 3, gain: 1.0, attack: .42 }); } },
  strike:    { gap: .08, dur: .40, level: .13, variants: 3, make: k => {
    noise(k, 0, .20, { freq: 1500, to: 320, q: 1, gain: 1.1, attack: .03 }); tone(k, .07, .22, { freq: 105, to: 44, gain: 1 });
    for (let i = 0; i < 3; i++) noise(k, .07 + i * .014, .05, { freq: rand(2200, 3400), q: 7, gain: .8 }); } },
  hurt:      { dur: .50, level: .19, variants: 3, make: k => {
    tone(k, 0, .30, { freq: 135, to: 48, gain: 1.4 }); tone(k, 0, .24, { type: 'triangle', freq: 330, to: 205, gain: .45 });
    noise(k, 0, .20, { type: 'lowpass', freq: 2200, to: 400, gain: .9 }); keys(k, .02, .20, 5, .3); } },
  death:     { dur: 2.2, level: .20, variants: 1, room: .4, make: k => {
    tone(k, 0, 1.3, { type: 'triangle', freq: 220, to: 41, gain: .9 }); tone(k, 0, .4, { freq: 120, to: 36, gain: 1.2 });
    keys(k, .05, 1.9, 46, .5, 1.3); } },
  form:      { gap: .16, dur: .80, level: .045, variants: 2, room: .3, make: k => {
    noise(k, 0, .72, { freq: 260, to: 1100, q: 2, gain: .5, attack: .6 });
    for (let i = 0; i < 16; i++) key(k, .70 * Math.sqrt(i / 16), .15 + .35 * i / 16); } },
  restart:   { dur: 1.5, level: .07, variants: 1, room: .3, make: k => {          // carriage return, then the bell
    noise(k, 0, .22, { freq: 900, to: 2200, q: 2, gain: .4, attack: .15 }); key(k, .22, .6, .7);
    for (const [r, g] of [[1, .5], [2.76, .22], [5.4, .08]]) tone(k, .24, 1.2 / Math.sqrt(r), { freq: 2093 * r, gain: g, attack: .001 }); } },
  dash:      { dur: .42, level: .075, variants: 3, make: k => {                   // a page torn past your ear
    noise(k, 0, .30, { freq: 3400, to: 650, q: 1.1, gain: 1, attack: .015 }); tone(k, 0, .16, { freq: 140, to: 60, gain: .5 });
    for (let i = 0; i < 9; i++) key(k, i * .022, .32 * (1 - i / 11), .8 + i * .07); } },
  ready:     { dur: .10, level: .020, variants: 2, make: k => { key(k, 0, .5, 1.5); } },
  stepStone: { dur: .14, level: .030, variants: 6, make: k => {
    key(k, 0, .5, rand(.5, .65)); tone(k, 0, .06, { freq: rand(120, 150), to: 70, gain: .7 }); } },
  stepGrass: { dur: .22, level: .024, variants: 6, make: k => {
    noise(k, 0, .16, { freq: rand(2600, 3800), to: 1500, q: .7, gain: .8, attack: .03 }); tone(k, 0, .07, { freq: 95, to: 60, gain: .5 }); } },
  bossWarn:  { dur: .80, level: .13, variants: 3, room: .2, make: k => {                      // steel drawn slowly
    noise(k, 0, .76, { freq: 900, to: 5200, q: 6, gain: 1, attack: .55 }); tone(k, 0, .76, { type: 'sawtooth', freq: 46, to: 92, gain: .8, attack: .5, lowpass: 600 }); } },
  bossSwing: { dur: .50, level: .15, variants: 3, make: k => {
    noise(k, 0, .36, { freq: 380, to: 1900, q: 1.1, gain: 1.1, attack: .10 }); tone(k, .02, .32, { freq: 95, to: 40, gain: .9, attack: .05 }); } },
  slam:      { dur: 1.3, level: .28, variants: 2, room: .35, make: k => {
    tone(k, 0, .8, { freq: 110, to: 27, gain: 1.8 }); noise(k, 0, .5, { type: 'lowpass', freq: 2400, to: 160, gain: 1.3 }); keys(k, .02, .9, 34, .5); } },
  roar:      { dur: 1.5, level: .24, variants: 2, room: .45, make: k => {
    for (const f of [58, 61.5, 87]) tone(k, 0, 1.35, { type: 'sawtooth', freq: f * 1.5, to: f * .8, gain: .6, attack: .16, lowpass: 1100 });
    noise(k, 0, 1.3, { freq: 700, to: 300, q: 1.2, gain: 1.2, attack: .14 }); keys(k, .1, 1.1, 26, .3, 1); } },
  stagger:   { dur: 1.1, level: .20, variants: 1, room: .35, make: k => {
    for (const [r, g] of [[1, .6], [2.3, .4], [3.9, .2]]) tone(k, 0, 1 / Math.sqrt(r), { freq: 520 * r, gain: g, attack: .001 }); tone(k, 0, .4, { freq: 140, to: 40, gain: 1.2 }); } },
  win:       { dur: 4.2, level: .13, variants: 1, room: .5, make: k => {                      // the last line typed, then a bell chord
    keys(k, 0, 1.0, 22, .5, 1);
    [523, 659, 784, 1047].forEach((f, i) => { for (const [r, g] of [[1, .5], [2.76, .12]]) tone(k, 1.1 + i * .16, 2.6, { freq: f * r, gain: g, attack: .002 }); }); } },
  toll:      { dur: 6, level: .15, variants: 1, room: .6, make: k => {                        // the great bell, struck once
    for (const [r, g, d] of [[.5, .5, 5.8], [1, .7, 5], [1.19, .28, 3.6], [1.56, .2, 2.6], [2, .22, 2.2], [2.74, .1, 1.2]])
      for (const beat of [0, .7]) tone(k, 0, d, { freq: 98 * r + beat, gain: g * .5, attack: .004 });
    noise(k, 0, .12, { type: 'lowpass', freq: 700, to: 200, gain: .7 }); } },
  stepBoss:  { dur: .45, level: .11, variants: 4, make: k => {
    tone(k, 0, .30, { freq: rand(75, 90), to: 32, gain: 1.4 }); noise(k, 0, .16, { type: 'lowpass', freq: 900, to: 200, gain: .7 }); key(k, .01, .4, .5); } },
  stepBlot:  { gap: .055, dur: .24, level: .050, variants: 5, make: k => {                    // heavier and wet
    tone(k, 0, .10, { freq: rand(85, 100), to: 48, gain: 1.1 }); noise(k, .01, .10, { freq: 420, to: rand(900, 1300), q: 4, gain: .8, attack: .03 }); } },
};

/** Render one variant, trim its loudest 50 ms to `level`, and keep peaks under full scale. */
export async function render({ dur, level, room = .12, make }) {
  const ctx = new OfflineAudioContext(1, Math.ceil(dur * RATE), RATE), out = ctx.createGain();
  const echo = ctx.createConvolver(), wet = ctx.createGain(), n = Math.round(.28 * RATE), ir = ctx.createBuffer(1, n, RATE), d = ir.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  echo.buffer = ir; wet.gain.value = room; out.connect(ctx.destination); out.connect(echo).connect(wet).connect(ctx.destination);
  make({ ctx, out, noise: noiseBuffer(ctx) });
  const buffer = await ctx.startRendering(), x = buffer.getChannelData(0), w = Math.round(.05 * RATE);
  let sum = 0, loud = 0, peak = 0;
  for (let i = 0; i < x.length; i++) {
    sum += x[i] * x[i]; if (i >= w) sum -= x[i - w] * x[i - w];
    loud = Math.max(loud, sum); peak = Math.max(peak, Math.abs(x[i]));
  }
  const gain = Math.min(level / Math.sqrt(loud / w), .9 / peak), fade = Math.round(.02 * RATE);
  for (let i = 0; i < x.length; i++) x[i] *= gain * Math.min((x.length - 1 - i) / fade, 1);
  return buffer;
}

/** The factory breathing: noise under two slow, unrelated swells, so it never seems to repeat. */
function wind(ctx, out) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuffer(ctx); s.loop = true; s.playbackRate.value = .7; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .6; g.gain.value = .022;
  for (const [rate, target, depth] of [[.071, g.gain, .012], [.113, g.gain, .007], [.053, f.frequency, 260]]) {
    const o = ctx.createOscillator(), d = ctx.createGain(); o.frequency.value = rate; d.gain.value = depth; o.connect(d).connect(target); o.start();
  }
  s.connect(f).connect(g).connect(out); s.start();
}

export async function loadSound(list = SOUNDS) {
  const bank = {}, last = {}, lastTime = {}, ear = { x: 0, z: 0 };
  await Promise.all(Object.entries(list).map(async ([name, s]) => { bank[name] = await Promise.all(Array.from({ length: s.variants }, () => render(s))); }));
  let ctx = null, master = null, muted = false; const buses = {}, levels = { effects: 1, music: .55, air: .5 };
  try { muted = localStorage.getItem('muted') === '1'; } catch { /* storage blocked: start with sound on */ }

  return {
    ear, bank,
    get muted() { return muted; },
    get state() { return ctx?.state ?? 'locked'; },
    /** The audio context and the three volumes: effects, music, air. They are null until the first click or key. */
    get ctx() { return ctx; }, bus: k => buses[k] ?? null, level(k, v) { levels[k] = v; buses[k]?.gain.setTargetAtTime(v, ctx.currentTime, .05); },
    /** Browsers only allow sound after a key press or click, so call this from those events. */
    unlock() {
      if (!ctx) {
        ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
        const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .12;
        master.connect(limit).connect(ctx.destination); for (const k in levels) { buses[k] = ctx.createGain(); buses[k].gain.value = levels[k]; buses[k].connect(master); } wind(ctx, buses.air);
      }
      if (ctx.state !== 'running' && !document.hidden) ctx.resume();
    },
    sleep(yes) { if (ctx) yes ? ctx.suspend() : ctx.resume(); },
    toggleMute() {
      muted = !muted; master?.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .015);
      try { localStorage.setItem('muted', muted ? '1' : '0'); } catch { /* not saved */ }
      return muted;
    },
    /** Play a sound, placed at `at` {x, z} if given. Returns a function that cuts it short. */
    play(name, at = null) {
      if (ctx?.state !== 'running' || !bank[name]) return () => {};
      if (ctx.currentTime - (lastTime[name] ?? -9) < (list[name].gap ?? 0)) return () => {};
      lastTime[name] = ctx.currentTime;
      const takes = bank[name]; let i = Math.floor(Math.random() * takes.length);
      if (i === last[name]) i = (i + 1) % takes.length; last[name] = i;                // never the same variant twice running
      const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), { pan, gain } = place(at, ear);
      s.buffer = takes[i]; s.playbackRate.value = rand(.95, 1.05); g.gain.value = gain; p.pan.value = pan;
      s.connect(g).connect(p).connect(buses.effects); s.start();
      return () => { g.gain.setTargetAtTime(0, ctx.currentTime, .02); try { s.stop(ctx.currentTime + .12); } catch { /* already over */ } };
    },
  };
}
