// Background music and ambience. The music is recorded (see CREDITS.md), the ambience is made in sound.js.
// Each track is fetched and decoded only when it is needed. Its loop points were cut on the beat, with the join already blended into the file.
import { AIRS, renderAir } from './sound.js';
import { SCENES } from './campaign.js';

// loop: seconds to jump between, or null to play once and end. trim: volume against the other tracks.
export const TRACKS = {
  fairytale:   { file: 'fairytale.m4a', loop: [0, 96] },
  brittle:     { file: 'brittle.m4a', loop: [2, 89.272744] },
  wholesome:   { file: 'wholesome.m4a', loop: [2, 91.999819] },
  musicbox:    { file: 'musicbox.m4a', loop: [2, 71.066576], trim: .9 },
  ethernight:  { file: 'ethernight.m4a', loop: [2, 67.640998] },
  midnight:    { file: 'midnight.m4a', loop: [2, 106.383583] },
  damamay:     { file: 'damamay.m4a', loop: [2, 90.790839], trim: 1.1 },
  disorder:    { file: 'disorder.m4a', loop: [2, 79.971225], trim: 1.2 },
  anguish:     { file: 'anguish.m4a', loop: [4, 106.270023] },
  cleansoul:   { file: 'cleansoul.m4a', loop: [4, 97.792834] },
  allada:      { file: 'allada.m4a', loop: [2, 102.8] },
  bliss:       { file: 'bliss.m4a', loop: [2, 87.333333] },
  order:       { file: 'order.m4a', loop: [2, 63.090884], trim: 1.4 },
  impression:  { file: 'impression.m4a', loop: [2, 63.090068] },
  morning:     { file: 'morning.m4a', loop: null },
  leaving:     { file: 'leaving.m4a', loop: null },
};
/** Which recording each cue in the design document uses. Two cues on one recording run on without a break. */
export const CUES = {
  M00: 'fairytale',                                         // the title theme. It is not in the design document
  M01: 'brittle', M02: 'wholesome', M03: 'musicbox', M04: 'ethernight', M05: 'midnight', M06: 'damamay', M07: 'disorder', M08: 'anguish', M09: 'allada', M10: 'bliss',
  M11: 'disorder', M12: 'cleansoul', M13: 'order', M14: 'impression', M15: 'cleansoul', M16A: 'morning', M16B: 'leaving', M16C: 'bliss', M17: 'brittle',
};
const WAIT = { M15: 1.6 };                                  // the machine stops, and nothing plays for a moment
const HOME = { 1: 'AM02', 2: 'AM03', 3: 'AM05', 4: 'AM06', 5: 'AM07', 6: 'AM08', 7: 'AM04', 8: 'AM09' };
const PLACE = { M00: 'AM01', M01: 'AM01', M15: 'AM04', M16A: 'AM10', M16B: 'AM08', M16C: 'AM10', M17: 'AM10' };

// ───────── pure helpers (unit tested) ─────────
export const FADE = 1.2, LINGER = 2.5;
/** Ambience: what the chapter asked for, else what suits the cue, else what suits the chapter. An unknown id is silence. */
export const airOf = now => now.air ?? PLACE[now.cue] ?? HOME[now.chapter] ?? null;
/** How loud music and ambience should be, 0 to 1. */
export function mixOf({ mode, talk, fight }) {
  if (mode === 'pause') return { music: .3, air: .35 };
  if (mode === 'title') return { music: 1, air: .5 };
  return { music: (fight ? 1 : .8) * (talk ? .6 : 1), air: talk ? .75 : 1 };
}
/** How much of the top end to let through, in Hz. A pause or a defeat sounds like the next room, and a fight opens it right up. */
export const brightness = ({ mode, low, fight }) => mode === 'pause' || low ? 650 : fight || mode !== 'play' ? 19000 : 7500;
/** Tracks worth fetching early: the rest of this chapter, then the opening of the next, or the endings after the last. */
export const soon = chapter => {
  const cues = [...SCENES.filter(s => s.chapter === chapter), ...SCENES.filter(s => s.chapter === chapter + 1).slice(0, 1)].map(s => s.music); if (chapter === 8) cues.push('M16A', 'M16B', 'M16C', 'M17');
  return [...new Set(cues.map(c => CUES[c]).filter(Boolean))];
};

/** One line of sound that crossfades between loops. load(id) gives { buffer, loop } and may fail: then it is quiet. */
export function makeLane(load) {
  let out = null, voice = null, want = null, level = -1; const left = {};
  const drop = (ctx, v) => { v.gain.gain.cancelScheduledValues(ctx.currentTime); v.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3); v.src.stop(ctx.currentTime + FADE * 2); if (v.loop) left[v.id] = v.at(ctx.currentTime); };
  const start = (ctx, id, { buffer, loop }) => {
    if (voice) drop(ctx, voice);
    const src = ctx.createBufferSource(), gain = ctx.createGain(), began = ctx.currentTime, from = loop ? left[id] ?? 0 : 0; src.buffer = buffer;
    if (loop) { src.loop = true; [src.loopStart, src.loopEnd] = loop; }
    gain.gain.setValueAtTime(0, began); gain.gain.setTargetAtTime(1, began, FADE / 3); src.connect(gain).connect(out); src.start(began, from);
    voice = { id, src, gain, loop, at: t => { const x = from + t - began; return x < loop[1] ? x : loop[0] + (x - loop[0]) % (loop[1] - loop[0]); } };
  };
  return {
    get playing() { return voice?.id ?? null; }, get out() { return out; },
    /** Call every frame. wait: seconds of silence before a new sound. */
    update(ctx, bus, id, volume, wait = 0) {
      if (!out) { out = ctx.createGain(); out.gain.value = volume; out.connect(bus); level = volume; }
      if (volume !== level) { out.gain.cancelScheduledValues?.(ctx.currentTime); out.gain.setTargetAtTime(volume, ctx.currentTime, volume < level ? .18 : .6); level = volume; }
      if (id === want) return; want = id;
      if (voice?.id === id) return;                       // it was asked for again before the change happened
      if ((!id || wait) && voice) { drop(ctx, voice); voice = null; }
      if (!id) return; const due = performance.now() + wait * 1000;
      return load(id, ctx).then(async got => {            // the old sound carries on until the new one is ready
        while (want === id && performance.now() < due) await new Promise(r => setTimeout(r, 50));
        if (want === id && voice?.id !== id) start(ctx, id, got);
      }).catch(() => { if (want === id && voice) { drop(ctx, voice); voice = null; } });
    },
  };
}

/** sound: what loadSound() returns. Call update once a frame. */
export function makeMusic(sound) {
  const bytes = {}, songs = new Map(), airs = {}; let busy = false, calm = LINGER, tried = {};
  const fetched = name => bytes[name] ??= fetch(new URL(`../audio/${TRACKS[name].file}`, import.meta.url)).then(r => { if (!r.ok) throw Error(`${r.status}`); return r.arrayBuffer(); }).catch(e => { delete bytes[name]; throw e; });
  const song = async (name, ctx) => {
    let s = songs.get(name); songs.delete(name);
    s ??= { buffer: await ctx.decodeAudioData((await fetched(name)).slice(0)), loop: TRACKS[name].loop };
    songs.set(name, s); for (const old of songs.keys()) { if (songs.size <= 2) break; songs.delete(old); }   // a decoded track is about 30 MB, so keep two
    return s;
  };
  const place = async id => airs[id] ??= { buffer: await renderAir(AIRS[id]), loop: [0, AIRS[id] && 16] };
  const music = makeLane(song), air = makeLane(place);
  const early = names => { const next = names.find(n => !bytes[n] && !tried[n]); if (busy || !next) return; busy = true; tried[next] = 1; fetched(next).catch(() => {}).finally(() => { busy = false; }); };
  return {
    music, air,
    /** now: { cue, air, fight, talk, mode, chapter }. cue is an M.. id and air an AM.. id. An id with no track, such as 'none', is silence. */
    update(now, dt) {
      const ctx = sound.ctx, name = CUES[now.cue] ?? null; calm = now.fight ? 0 : calm + dt;
      if (!ctx) { if (name) early([name]); return; } if (ctx.state !== 'running') return;
      const mix = mixOf({ ...now, fight: calm < LINGER }), place = airOf(now);
      sound.tone?.(brightness({ ...now, fight: calm < LINGER }));
      music.update(ctx, sound.bus('music'), name, mix.music * (TRACKS[name]?.trim ?? 1), WAIT[now.cue]); air.update(ctx, sound.bus('air'), AIRS[place] ? place : null, mix.air);
      if (music.playing === name) early(soon(now.chapter));
    },
  };
}
