// The loading screen: a bar of letters that follows the bytes downloaded.
const el = document.getElementById('load'), files = new Map(), BAR = 30;
let shown = 0, broken = false;

/** Pass as a loader's progress callback, once per file. */
export const progress = name => e => {
  if (broken || !e.total) return;        // keep the error up; or the server did not say how big it is
  files.set(name, [Math.min(e.loaded, e.total), e.total]);
  let have = 0, all = 0; for (const [a, b] of files.values()) { have += a; all += b; }
  shown = Math.max(shown, Math.floor(have / all * BAR));       // never runs backwards when a new file joins
  el.textContent = `Casting the type\n${'#'.repeat(shown)}${'.'.repeat(BAR - shown)}`;
};
export const loaded = () => { el.classList.add('done'); setTimeout(() => el.remove(), 900); };
export const failed = e => { broken = true; el.textContent = `The game could not load.\n${e.message}\nReload the page to try again.`; };
