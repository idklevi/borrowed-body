// Background music and ambience. This is only the shape the rest of the game relies on: no tracks are wired in yet.
/** sound: what loadSound() returns. Call update once a frame. */
export function makeMusic(sound) {
  return { /** now: { cue, air, fight, talk, mode }. cue is an M.. id, air an AM.. id, either can be null for silence. */ update(now, dt) {} };
}
