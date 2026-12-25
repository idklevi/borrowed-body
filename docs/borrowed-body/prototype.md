# Prototype: phases 1 and 2

This describes the first test level, kept under the git tag `prototype-1`. [Chapter 1](chapter-1.md) has replaced it.

Built on 25 December 2026. It covers the mechanical prototype and the short complete loop from the production bible. Gate 1 is still open, because it needs real players. The developer said the level was ready to show to other people on 25 December 2026.

## The level

1. **The line.** You wake beside Pip. A cage takes Pip away. Pick up loose type, then break a Sweeper to open the shutter.
2. **The block.** A Crusher guards a cracked wall. Smash through it, or shed enough body to fit through a narrow gap and call the pieces over the wall afterwards.
3. **The cage.** Lend two units to a tray to lift Pip's cage. Sweepers try to knock them out, and a Magnet pulls at you. You get the units back when Pip is free.
4. **Dot.** Dot has almost no body left. You can give three units, permanently, or walk on.
5. **The lift.** Survive until the lift arrives. It takes 44 seconds, or 24 if Dot is there to pull the second lever.

## The rules

You have 1 to 10 units of body. The last one is your core and never leaves you. Health is separate.

| | Light (1–3) | Balanced (4–7) | Heavy (8–10) |
|---|---|---|---|
| Speed | 1.22 | 1 | 0.73 |
| Dash distance | 1.25 | 1 | 0.65 |
| Damage per hit | 0.65 | 1 | 1.5 |
| Time per swing | 0.85 | 1 | 1.35 |
| Pull from a Magnet | 0.45 | 0.85 | 1.4 |
| Hits to beat a Sweeper | 4 | 3 | 2 |
| Special | Fits through the gap | | Interrupts a Crusher and breaks the wall in 2 hits |

Entering a room saves the game. Dying puts the room back exactly as it was. Pieces left behind in an earlier room are lost, and the game says so.

## Where it differs from the bible

- Q throws a piece as a weapon, and it can jam a pulling Magnet. The bible only has you drop pieces. This gives players a reason to shed matter during a fight, which is one of the things Gate 1 measures.
- The bible allows three loose pieces at a time. Here the only limit is your body, which is nine.
- Giving matter to Dot gives Dot a body and brings the lift sooner. The bible asks for a visible benefit without naming one.
- Heavy swings more slowly than the bible suggests. With its original numbers, Heavy dealt 2.3 times Light's damage and could still outrun the enemies, so there was no reason to be small.
- There is no music. The bible names a Sound plugin that is not available here. The sound effects are the ones made for Frozen Words.
- The code is plain JavaScript, not the TypeScript layout in the bible, to match the engine it reuses.

## What was checked

- 29 automated tests pass. They cover the matter count, forms, walls, enemies, lending, giving and retrying.
- A scripted player finishes the level by both routes, with and without helping Dot. Twelve minutes of random input never lost a unit, left the walls or produced a broken number.
- The same scripted player finished two runs in the browser through the real controls and drawing code, with no console errors.
- Starting, pausing, resuming, dying and retrying were checked in the browser.
- On an M5 Pro, drawing takes about 2 ms and game logic about 0.2 ms per frame, with up to 103 draw calls.

## What was not checked

- No person has played it. The scripted player shows that the level can be finished. It says nothing about whether the level is fun, clear or fair.
- Live frame rate, slower computers, Safari and Firefox.
- Sound has not been listened to in this game. The browser reported that audio was running.
- Touch and gamepad controls do not exist.
