# The look: everything is text

Changed on 25 December 2026. The first version put small letters over solid colour, and at play distance they blurred into an ordinary texture. The reference reels do the opposite: a nearly black world where you see only the characters.

![Title screen](look/title.jpg)
![Chapter 1](look/chapter-1.jpg)
![Chapter 2](look/chapter-2.jpg)

## Rules for anything new

- **Surfaces are almost black.** `glyphMaterial` keeps about a tenth of the old fill colour. Thin parts, such as railings and posts, keep a little more or they would vanish.
- **Letters keep their size on screen.** Set `px` to the height to aim for (14 by default). The letter grid doubles or halves with distance to stay near it, and changes size on whole blocks of letters so none are cut.
- **Floor letters are stretched away from the camera**, so they are not squashed flat.
- **Each material has its own characters.** Floors use `rciunoe`, wood uses brackets, steel uses `xo%#`, and warnings use `$&@W`. Add a row to `RAMPS` in `src/glyph.js` for a new material.
- **The floor stays dim.** Characters, machines and hazards must be brighter than what they stand on.
- **The air is text too.** Smoke behind the hall is drawn on a flat screen grid.
- **The HUD is text.** Use `bar()` in `src/main.js` for anything that fills up.

Eyes, glowing cores and soft shadows under feet are still plain shapes, because they are what you look for first in a fight.

An outline pass that drew strokes around objects was tried and removed. It added little and broke up nearby letters.

## Checked

Both chapters were finished in the browser by the scripted player with no errors. A frame takes about 2 ms to draw at 1024 × 768 on an M5 Pro. Slower computers, and how the letters look in motion to a person, have not been checked.
