# Chapter 1 and phases 3 to 5

Built on 25 December 2026. The developer played the first test level, said it felt boxed in, and asked for that to be fixed and the remaining phases to continue.

## Gates

- **Gate 1 (is it fun?)** was passed by the developer's decision. No outside player has tested the game, so the targets in the [playtest sheet](playtest.md) are still unmet.
- **Gate 2 (does it look right?)** and **Gate 3 (is Chapter 1 paced well?)** were passed when the developer was asked to approve them and replied "Start Chapter 2". They gave no notes on the look or the pace, and no timed run of this version is on record.

## What changed after the first play

| What the first run showed | What changed |
|---|---|
| The place felt like a box | The corridor and its side walls are gone. Three open decks hang in a deep hall, with low railings, towers of type cabinets, moving crates and a lit factory floor 17 metres below. The camera sits lower and sees further |
| No pieces were thrown | The first bridge only opens when you throw a piece into a tray across the drop |
| 62% of the time was spent heavy | Matter is scarcer, and the lift borrows two units while you defend it. The scripted player now spends 28% of its time heavy on the smashing route and none on the gap route |

## The three scenes

1. **The conveyor wakes.** You wake on a moving belt that ends under a press. Step off, beat a Sweeper, and lend one unit to hold the shutter up for Pip. It comes back once you are through.
2. **The reject chute.** Throw a unit into the far tray to push out a bridge. Pass a turning paddle, which hits robots as well as you. Then smash a cracked block guarded by a Crusher, or shed pieces and squeeze through a gap.
3. **The service lift.** Lend one unit to each of two trays, 17 metres apart, and keep robots off both until the lift is down. Your units come back, and you ride up with Pip.

## By phase

| Phase | Done | Not done |
|---|---|---|
| 3. Art | Open factory, three deck colours, low/normal/high picture detail | Mara, Gauge and the Ring Press, which are needed from Chapter 3. The letters use a system font, because downloading JetBrains Mono needs approval. There is no asset register, because no outside assets are used |
| 4. Framework | All 24 scenes as checked data, saves with Continue, rescue count, permanent reserve, rules for the three endings | Chapters 3 to 8 are plans in `src/campaign.js`. They cannot be played. Chapter 2 now has [its own page](chapter-2.md) |
| 5. Chapter 1 | All three scenes, playable from start to finish | Music. Average time for a real player |

## Where it differs from the bible

- A Crusher appears in scene 2 and again in scene 3. The bible holds it back until Chapter 2. Without it, Heavy has little to do in Chapter 1.
- Scene 1 has no lethal press. It takes 18 of your 100 health and pushes you off the belt.
- The scripted player takes about 90 seconds. The bible's target for a person is 5 minutes, and Chapter 1 will probably come in under that.
- Pip's cage, Dot and the Magnet are not in Chapter 1. The bible introduces them in Chapters 2 and 3. The first test level is kept under the git tag `prototype-1`.

## What was checked

- 41 automated tests pass. They cover matter, forms, deck edges, the bridge, trays, the paddle, the lift, saves, damaged and blocked storage, all eight ending combinations and the 24 scene records.
- A scripted player finishes the chapter by both routes, with and without collecting spare matter. Twelve minutes of random input never lost a unit or left the decks.
- In the browser, the scripted player finished both routes through the real controls and drawing code with no console errors. Saving, Continue, dying, retrying, throwing and calling back were checked there too.
- On an M5 Pro at 1280 × 960, a frame takes about 0.9 ms to draw, with 102 draw calls.

## What was not checked

- Nobody has played this version.
- Live frame rate, slower computers, Safari and Firefox. The developer ran the first test level in Firefox.
- How it sounds.
