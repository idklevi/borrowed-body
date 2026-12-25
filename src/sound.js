// All effects and ambience are made here in code. The only audio files are the music in audio/. The theme is paper and typewriters.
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
/** Something heavy seating in steel. */
export function clunk(k, t, gain = 1) {
  tone(k, t, .26, { freq: 128, to: 46, gain: gain * 1.2 }); noise(k, t, .11, { type: 'lowpass', freq: 1500, to: 300, gain: gain * .8 }); key(k, t + .004, gain * .6, .55);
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
  // Machinery and choices, for the later chapters.
  gate:      { gap: .1, dur: 1.2, level: .15, variants: 2, room: .3, make: k => {                      // a latch slides, the door travels, a last clunk
    key(k, 0, .7, .7); noise(k, .06, 1.1, { freq: 420, to: 760, q: 1.2, gain: 1.9, attack: .3 }); for (let i = 0; i < 9; i++) key(k, .1 + i * .075, .75, .6);
    clunk(k, .84, 1.2); } },
  alarm:     { gap: .3, dur: .50, level: .11, variants: 2, room: .2, make: k => {                       // two dry ticks, low enough not to pierce
    for (const at of [0, .19]) { key(k, at, 1, .9); tone(k, at, .13, { type: 'triangle', freq: 740, to: 700, gain: .9, attack: .002 }); tone(k, at, .09, { freq: 1480, gain: .2 }); } } },
  repair:    { dur: .85, level: .12, variants: 2, room: .25, make: k => {                               // two parts seat, then the steel rings
    key(k, 0, .8, .8); key(k, .13, 1.1, .95); tone(k, .13, .10, { freq: 210, to: 120, gain: .8 });
    for (const [r, g] of [[1, .34], [1.5, .2], [2.76, .07]]) tone(k, .15, .62 / Math.sqrt(r), { freq: 587 * r, gain: g }); } },
  moduleStop: { dur: 1.9, level: .20, variants: 1, room: .35, make: k => {                              // disengages, then a ratchet that slows
    clunk(k, 0, 1.5); tone(k, .04, 1.2, { type: 'sawtooth', freq: 88, to: 30, gain: .5, attack: .03, lowpass: 420 });
    for (let i = 0, at = .16, gap = .05; i < 13; i++, at += gap, gap *= 1.17) key(k, at, 1.5 * (1 - i / 16), .72); } },
  shutdown:  { dur: 5, level: .17, variants: 1, room: .5, make: k => {                                  // the great press runs down
    for (const [f, g] of [[73, .7], [74.1, .5], [147, .22]]) tone(k, 0, 4.6, { type: 'sawtooth', freq: f, to: f * .3, gain: g, attack: .5, lowpass: 520 });
    noise(k, 0, 4.6, { type: 'lowpass', freq: 1500, to: 120, gain: .7, attack: .1 }); for (let i = 0, at = .1, gap = .1; at < 3.6; i++, at += gap, gap *= 1.14) key(k, at, 1.1 * (1 - at / 4.6), .6); clunk(k, 3.95, .75); } },
  stamp:     { dur: .75, level: .22, variants: 2, room: .35, make: k => {                               // one letter, pressed for good
    noise(k, 0, .07, { freq: 1100, to: 600, q: 1, gain: .35, attack: .05 }); clunk(k, .07, 1.5); key(k, .075, .9, .6); key(k, .34, .3, 1.2); } },
  reserve:   { dur: 1.15, level: .16, variants: 1, room: .3, make: k => {                               // a heavy handle locks
    noise(k, 0, .38, { freq: 300, to: 620, q: 2.4, gain: 1.8, attack: .28 }); for (let i = 0; i < 4; i++) key(k, .07 + i * .075, .9, .6); clunk(k, .40, 1.3); key(k, .62, .6, .85); tone(k, .62, .42, { freq: 392, gain: .22 }); } },
  tap:       { gap: .04, dur: .09, level: .022, variants: 3, make: k => { noise(k, 0, .03, { freq: rand(900, 1100), q: 3, gain: .9, attack: .001 }); tone(k, 0, .04, { freq: 320, to: 240, gain: .4 }); } },
  clack:     { gap: .05, dur: .22, level: .085, variants: 4, make: k => { key(k, 0, 1, rand(.6, .75)); key(k, rand(.035, .055), .6, rand(.8, .95)); tone(k, 0, .11, { freq: 190, to: 95, gain: .7 }); } },
  winch:     { gap: .2, dur: 1.3, level: .10, variants: 2, room: .2, make: k => {                       // pawl over ratchet under load
    tone(k, 0, 1.2, { type: 'sawtooth', freq: 62, to: 78, gain: .45, attack: .14, lowpass: 480 }); noise(k, 0, 1.2, { freq: 520, to: 700, q: 3, gain: .35, attack: .2 }); for (let i = 0; i < 12; i++) key(k, .04 + i * .095 + rand(0, .008), .5, .68); } },
  powerup:   { dur: 1.7, level: .13, variants: 1, room: .35, make: k => {                               // a switch, then a motor finding its speed
    clunk(k, 0, .8); for (const [f, g] of [[42, .7], [42.7, .5], [84, .25]]) tone(k, .08, 1.5, { type: 'sawtooth', freq: f, to: f * 2.6, gain: g, attack: 1.0, lowpass: 700 });
    noise(k, .1, 1.4, { freq: 260, to: 1300, q: 1.6, gain: .45, attack: 1.0 }); for (let i = 0, at = .2, gap = .2; i < 11; i++, at += gap, gap *= .86) key(k, at, .3, .8); } },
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

// ───────── ambience ─────────
// Each place is a 16-second stereo loop. Every part repeats exactly within the loop, and the second of two passes is kept,
// so the end runs into the beginning with nothing to hide. Rendered the first time it is needed.
// air: [filter Hz, Q, gain, swells per loop]. hum: [Hz, gain]. every: about how many seconds between small noises.
export const AIR_TIME = 16;
const TICK = (k, t, g) => key(k, t, g, rand(.5, .9)), DOUBLE = (k, t, g) => { key(k, t, g, .6); key(k, t + .06, g * .6, .8); }, ROLL = (k, t, g) => { for (let i = 0; i < 5; i++) key(k, t + i * .07, g * (1 - i * .15), .55 + i * .04); };
const KNOCK = (k, t, g) => { tone(k, t, .18, { freq: rand(150, 220), to: 90, gain: g }); key(k, t, g * .5, .55); }, CREAK = (k, t, g) => noise(k, t, .7, { freq: rand(240, 330), to: rand(380, 460), q: 9, gain: g, attack: .3 });
export const AIRS = {
  AM01: { level: .013, air: [[190, .6, 1, 2], [620, .6, .5, 3]], hum: [[46, .10], [92, .04]], every: 2.7, make: TICK, loud: .10 },     // the reject bin
  AM02: { level: .016, air: [[240, .7, 1, 4], [900, 1.2, .3, 16]], hum: [[55, .16], [110, .07], [165, .03]], every: 1, steady: true, make: DOUBLE, loud: .11 },   // the belt: rollers, regular
  AM03: { level: .010, air: [[420, .5, 1, 2]], hum: [[62, .05]], every: 1.9, make: ROLL, loud: .07 },                                   // type drawers
  AM04: { level: .012, air: [[300, .5, 1, 1], [800, .5, .4, 3]], hum: [[50, .07], [75, .04]] },                                         // fans and ducts
  AM05: { level: .015, air: [[180, .8, .8, 2]], hum: [[50, .16], [100, .15], [150, .06], [200, .05]], beat: .125, every: 3.1, make: CREAK, loud: .25 },   // the magnet's coil
  AM06: { level: .011, air: [[350, .5, 1, 2]], hum: [[65, .05]], every: 1.4, make: KNOCK, loud: .16 },                                  // workers' homes
  AM07: { level: .012, air: [[280, .6, 1, 2]], hum: [[60, .10], [120, .05]], every: 1.15, make: KNOCK, loud: .20 },                     // the workshop
  AM08: { level: .016, air: [[320, .5, 1, 3], [560, .8, .7, 2], [140, .7, .8, 1]], hum: [[41, .05]], every: 5, make: CREAK, loud: .18 },   // wind through the dock
  AM09: { level: .019, air: [[110, .8, 1.2, 2], [260, .6, .5, 1]], hum: [[36, .22], [72, .16], [108, .06]], beat: .0625, every: 4, steady: true, make: (k, t, g) => tone(k, t, .9, { freq: 58, to: 34, gain: g, attack: .12 }), loud: .5 },   // the press
  AM10: { level: .010, air: [[480, .4, 1, 2], [900, .5, .35, 3]], every: 4.6, make: KNOCK, loud: .09 },                                 // morning air
};
export async function renderAir({ level, air, hum = [], beat = 0, every, steady, make, loud }) {
  const n = AIR_TIME * RATE, ctx = new OfflineAudioContext(2, n * 2, RATE), out = ctx.createGain(); out.connect(ctx.destination);
  const wave = (target, turns, depth) => { const o = ctx.createOscillator(), d = ctx.createGain(); o.frequency.value = turns / AIR_TIME; d.gain.value = depth; o.connect(d).connect(target); o.start(); };
  for (const [freq, q, gain, turns] of air) {
    const b = ctx.createBuffer(2, n, RATE), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; }
    s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain * .3; wave(g.gain, turns, gain * .11); wave(f.frequency, turns + 1, freq * .22); s.connect(f).connect(g).connect(out); s.start();
  }
  for (const [freq, gain] of hum) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = Math.round(freq * AIR_TIME) / AIR_TIME; g.gain.value = gain; if (beat) wave(g.gain, Math.round(beat * AIR_TIME), gain * .5); o.connect(g).connect(out); o.start(); }
  if (every) {
    const far = ctx.createBiquadFilter(), sides = [-.6, .2, .65].map(v => { const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(far); return p; }); far.connect(out); far.type = 'lowpass'; far.frequency.value = 1700;   // across the room, so nothing sounds like a cue
    const count = Math.round(AIR_TIME / every), takes = [];
    for (let i = 0; i < 4; i++) { const c = new OfflineAudioContext(1, Math.round(1.2 * RATE), RATE); make({ ctx: c, out: c.destination, noise: noiseBuffer(c) }, .01, 1); takes.push(await c.startRendering()); }
    for (let i = 0; i < count; i++) { const at = (i + (steady ? 0 : rand(.1, .8))) * AIR_TIME / count, g = loud * (steady ? 1 : rand(.4, 1)), take = takes[Math.floor(Math.random() * 4)], side = sides[Math.floor(Math.random() * 3)]; for (const turn of [0, AIR_TIME]) { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = take; v.gain.value = g; s.connect(v).connect(side); s.start(at + turn); } }
  }
  const both = await ctx.startRendering(), loop = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE }); let sum = 0, peak = 0;
  for (let c = 0; c < 2; c++) { const x = both.getChannelData(c).subarray(n); for (let i = 0; i < n; i++) { sum += x[i] * x[i]; peak = Math.max(peak, Math.abs(x[i])); } }
  const k = Math.min(level / Math.sqrt(sum / n / 2), .25 / peak); for (let c = 0; c < 2; c++) loop.copyToChannel(both.getChannelData(c).subarray(n).map(v => v * k), c);
  return loop;
}

export async function loadSound(list = SOUNDS) {
  const bank = {}, last = {}, lastTime = {}, ear = { x: 0, z: 0 };
  await Promise.all(Object.entries(list).map(async ([name, s]) => { bank[name] = await Promise.all(Array.from({ length: s.variants }, () => render(s))); }));
  let ctx = null, master = null, dull = null, bright = 19000, muted = false; const buses = {}, levels = { effects: 1, music: .55, air: .5 };
  try { muted = localStorage.getItem('muted') === '1'; } catch { /* storage blocked: start with sound on */ }

  return {
    ear, bank,
    get muted() { return muted; },
    get state() { return ctx?.state ?? 'locked'; },
    /** The audio context and the three volumes: effects, music, air. They are null until the first click or key. */
    get ctx() { return ctx; }, bus: k => buses[k] ?? null, level(k, v) { levels[k] = v; buses[k]?.gain.setTargetAtTime(v, ctx.currentTime, .05); },
    /** Dull or brighten the music and ambience. Effects are left alone. */
    tone(hz) { if (hz === bright) return; bright = hz; dull?.frequency.setTargetAtTime(hz, ctx.currentTime, .22); },
    /** Browsers only allow sound after a key press or click, so call this from those events. */
    unlock() {
      if (!ctx) {
        ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
        const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .12;
        master.connect(limit).connect(ctx.destination); dull = ctx.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = bright; dull.Q.value = .4; dull.connect(master);
        for (const k in levels) { buses[k] = ctx.createGain(); buses[k].gain.value = levels[k]; buses[k].connect(k === 'effects' ? master : dull); }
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
