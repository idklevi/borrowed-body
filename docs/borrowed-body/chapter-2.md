# Chapter 2: The Sorters

Phase 6 of the plan, built on 25 December 2026. It covers scenes S04 to S06.

## The three scenes

1. **The cabinets.** Tick and Nim are locked in a cage. Two Sweepers come for you, and a Collector goes for the cage. Hit the Collector to loosen its grip, then hold E to open the latch. If it holds on for about 10 seconds, it takes the cage and the scene restarts.
2. **The splitting line.** A Crusher guards a gap. Lend two units to a tray to push the bridge out, and keep Sweepers off the tray for 18 seconds. If a unit is knocked out, the bridge slips back slowly. Moving belts run along both sides, one in each direction.
3. **The stocking room.** Dot is in a cage on a high shelf. Lend one unit to bring the shelf down while a Collector and a Sweeper attack, then open the cage. A store in the corner holds two units of spare metal for the repair in Chapter 5. Only a light body fits through its door, and you can skip it.

Your units come back after every job, and a rescue counts only when the reject reaches safety.

## Also changed

- The game now supports more than one chapter. Finishing Chapter 1 leads into Chapter 2, and closing the page between them keeps your progress.
- The title screen has a **Start at Chapter 2** button. It starts you with 5 units.
- A piece thrown over an edge now lands back on the nearest deck. It used to fly straight back into you, so you could not get light near an edge.

## Where it differs from the bible

- Scene 2 has one bridge. The bible describes a fixed walkway and two short side bridges.
- The spare metal can be skipped here. The second chance the bible promises in Chapter 7 is not built yet.
- The bible gives this chapter 7 minutes. The scripted player takes 77 to 110 seconds. A person will take longer, but probably not 7 minutes.

## What was checked

- 57 automated tests pass. They cover the Collector, losing a cage, rescue counts, the two-unit bridge, the belts, the metal store, the shelf and the move from Chapter 1 to Chapter 2.
- A scripted player finishes the chapter with a starting body of 2, 5, 6 or 9 units, with and without collecting matter, and with the metal store. Eighteen minutes of random input across all six scenes never lost a unit or left the decks.
- In the browser, the scripted player finished both chapters with no errors in the final version. Continue, losing a cage, the end screens and the button to Chapter 2 were checked there too.
- On an M5 Pro at 1280 × 800, a frame takes about 1.3 ms to draw, with 119 draw calls.

## Known problems and gaps

- **Heavy is too easy to keep.** A scripted player that picks up everything spends about 90% of this chapter heavy, and it is almost never hit. The chapter may be too easy, but only a real player can show that.
- Nobody has played it.
- There is no music, and nobody has listened to the sounds in this chapter.
- Live frame rate, slower computers, Safari and Firefox have not been checked.
