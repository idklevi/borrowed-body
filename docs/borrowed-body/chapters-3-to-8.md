# Chapters 3 to 8

Built and joined on 25 December 2026. The whole story is now playable, from the belt to one of three endings.

## The scenes

| Scene | What you do |
|---|---|
| S07 | Cross while two magnet coils rest, and break the lock box beside each one |
| S08 | Fight the overhead crane: dodge its lanes and its pull, and break six bolts |
| S09 | Follow the old repair route, meet Mara and reach the workshop |
| S10 | See the homes the factory supplies, and lend a piece to work the lift |
| S11 | Protect both supports of the workers' line for 66 seconds. If one falls the story goes on, but the line is down |
| S12 | Set three rail switches to send food to the homes, and hear Gauge's side |
| S13 | Clear the track so a cart of spare metal can roll. You can also give up a piece of yourself for good |
| S14 | Win the repair kit back from a Collector and bring the cart to Mara |
| S15 | Free Kit and Loop, and secure the last spare metal |
| S16 | Step outside, take the gate and hold it open |
| S17 | Guard the cart that carries all six rejects |
| S18 | Say goodbye at the cargo lift and go back alone |
| S19 | Fetch any metal, kit or line you missed. You can walk past if you have everything |
| S20 | Cross the hall, past the magnet and the stamps, or hold the passage open |
| S21 | Choose your size before the last fight |
| S22 | Dodge the sorting arms and hit two latches |
| S23 | Break the press, then block the machine that tries to reclaim you |
| S24 | Choose: leave with everyone, shut the factory down, or rebuild it |

The third ending needs six loads of metal, the repair kit and the workers' line. After any ending you can go back to the choice and see another.

## Difficulty

The scripted player finished every run. Average hits taken over 8 runs of each kind in the joined game, for a light, balanced and heavy body:

| Chapter | Careful | Average | Careless |
|---|---|---|---|
| 3 | 0.0 / 1.1 / 1.1 | 4.0 / 4.4 / 5.6 | 7.6 / 8.9 / 9.9 |
| 4 | 2.0 / 0.3 / 0.9 | 2.9 / 3.0 / 1.8 | 10.1 / 11.8 / 4.5 |
| 5 (24 runs) | 1.8 / 2.3 / 1.6 | 5.4 / 4.7 / 5.6 | 8.5 / 7.5 / 10.4 |
| 6 (6 runs) | 2.0 / 4.0 / 0.3 | 5.5 / 5.7 / 5.3 | 9.0 / 8.3 / 7.2 |
| 7 | 2.0 / 2.1 / 2.0 | 4.4 / 4.9 / 4.5 | 5.5 / 4.5 / 11.3 |
| 8 | 1.5 / 1.9 / 1.1 | 5.3 / 5.1 / 5.0 | 8.9 / 8.6 / 12.0 |

## Length

The scripted player finishes the whole game in 16 to 20 minutes. It never stops to read, look around or get lost, so a person will take longer. The bible asks for much more than that, and only real players can show how far short the game is.

## What was checked

- 229 automated tests pass. They include the whole game played in one go by three kinds of scripted player, every scene started on its own, random input in every chapter, and all three endings from one save.
- Every scene was looked at in the browser during scripted play, with no errors in the console. The end screens, the chapter hand-overs from Chapter 4 on and "Go back to the choice" were checked there too.
- On an M5 Pro, a frame took 1.4 to 2.3 ms in the nine scenes measured.
- The music starts and changes with the scenes.

## Known problems and gaps

- Nobody has played any of this, so the fights are balanced only against a scripted player.
- Nobody has listened to the music or the new effects. See [music.md](music.md).
- Some lines are not in the bible, because the scenes needed them. Most are short; the longest explain what is missing for the third ending.
- At S17 only the six named rejects are shown, not the "few others" the bible mentions.
- Slower computers, Safari, Firefox, small windows and gentle mode have not been checked in these chapters.
