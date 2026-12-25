// What the game tells the loading screen (see boot.js).
/** Report progress, then give the screen a moment to draw it before the next heavy step. A hidden page has no frames, so it does not wait for one. */
export const stage = (k, what) => { boot.progress(k, what); return new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 60); }); };
export const failed = e => boot.fail(e.message);
