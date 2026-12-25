# Chapter 2: The Sorters

Phase 6 of the plan, built on 25 December 2026. It covers scenes S04 to S06.

## The three scenes

1. **The cabinets.** Tick and Nim are locked in a cage. Two Sweepers come for you, and a Collector goes for the cage. Hit the Collector to loosen its grip, then hold E to open the latch. If it holds on for about 8 seconds, it takes the cage and the scene restarts. A second Collector comes if the cage is still shut 9 seconds after the first. Opening the cage brings a Crusher and another Sweeper, and the door stays shut until they are beaten.
2. **The splitting line.** A Crusher guards a gap. Lend two units to a tray to push the bridge out, and keep Sweepers off the tray for 18 seconds. If a unit is knocked out, the bridge slips back slowly. Moving belts run along both sides, one in each direction.
3. **The stocking room.** Dot is in a cage on a high shelf. Lend one unit to bring the shelf down while a Collector and a Sweeper attack, then open the cage. A store in the corner holds two units of spare metal for the repair in Chapter 5. Only a light body fits through its door, and you can skip it.

Your units come back after every job, and a rescue counts only when the reject reaches safety.

## Difficulty

The first version was too easy, above all for a heavy body. These rules start in Chapter 2. Chapter 1 plays as before.

- **Size draws a crowd.** One robot at a time attacks a light body, two attack a balanced one and up to four attack a heavy one.
- **Being heavy brings more robots.** If you are heavy when a wave arrives, one more Sweeper comes with it.
- **Hits knock pieces off a heavy body.** Each hit costs one unit. It stays yours, and R calls it back.
- **Hitting without pause no longer works.** Sweepers have a little more health (3 heavy hits instead of 2). After one flinch, robots carry through their attack, and a heavy blow cannot stop a Sweeper that has started to swing.
- **There are more robots** in all three scenes.

`node tools/measure.js` plays the chapter 24 times for each kind of scripted player. A careful player misses 5% of warnings, an average one 35% and a careless one 70%. Average hits taken per run:

| Player | Light | Balanced | Heavy |
|---|---|---|---|
| Careful, before | 0.5 | 0.1 | 0.0 |
| Careful, now | 1.4 | 0.5 | 1.0 |
| Average, before | 3.8 | 0.7 | 0.4 |
| Average, now | 6.4 | 4.0 | 3.9 |
| Careless, before | 8.8 | 1.0 | 0.8 |
| Careless, now | 28.0 | 8.9 | 8.5 |

A careless light player now restarts a scene about 4 times per run. Every run was finished.

## Also changed

- The game now supports more than one chapter. Finishing Chapter 1 leads into Chapter 2, and closing the page between them keeps your progress.
- The title screen has a **Start at Chapter 2** button. It starts you with 5 units.
- A piece thrown over an edge now lands back on the nearest deck. It used to fly straight back into you, so you could not get light near an edge.

## Where it differs from the bible

- Scene 2 has one bridge. The bible describes a fixed walkway and two short side bridges.
- The spare metal can be skipped here. The second chance the bible promises in Chapter 7 is not built yet.
- The bible gives this chapter 7 minutes. The scripted player takes about 85 to 155 seconds. A person will take longer, but probably not 7 minutes.

## What was checked

- 61 automated tests pass. They cover the Collector, losing a cage, rescue counts, the two-unit bridge, the belts, the metal store, the shelf and the move from Chapter 1 to Chapter 2.
- A scripted player finishes the chapter with a starting body of 2, 5, 6 or 9 units, with and without collecting matter, and with the metal store. Eighteen minutes of random input across all six scenes never lost a unit or left the decks.
- In the browser, the scripted player finished both chapters with no errors in the final version. Continue, losing a cage, the end screens and the button to Chapter 2 were checked there too.
- On an M5 Pro at 1280 × 800, a frame takes about 1.3 ms to draw, with 119 draw calls.

## Known problems and gaps

- **Light is the hardest way to play.** The scripted player does not use a light body's speed to stay out of reach, so a person may do better. Only a real player can show whether the balance is right.
- **The cage is still never lost.** The scripted player always goes for the Collector first, so the numbers do not show how hard that part is for a person.
- Nobody has played it.
- There is no music, and nobody has listened to the sounds in this chapter.
- Live frame rate, slower computers, Safari and Firefox have not been checked.
