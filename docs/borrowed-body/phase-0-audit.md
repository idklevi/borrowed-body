# Borrowed Body: Phase 0 audit

Date: 25 December 2026. Audited code: `oh` (GitHub `idklevi/frozen-words`) at commit `2d014e7`. No source file was changed, nothing was installed and nothing was downloaded.

The production bible (1,033 lines) was read in full. "Bible §x" below refers to it. Every number under "Measured baseline" was measured on 25 December 2026; anything not measured is listed as such.

## Result

The renderer, enemy rules, dash, effects and sound engine can carry this game. The rooms cannot: the current code has no walls, doors, saves, pause or scene system. The player code is also tied to the samurai model.

The prototype is feasible without a new dependency. The largest risk is the one the bible names itself: with its proposed numbers and today's enemy, Heavy is better at almost everything. The prototype has to fix that before it can test whether changing size is fun.

## What already works

| Need | Existing code | Verdict |
|---|---|---|
| Letters on 3D surfaces | `glyphMaterial()` in `src/glyph.js`. Letters follow the resting shape or UVs, so they move with the object | Reuse |
| Letter atlas | `makeAtlas()` in `src/glyph.js`, drawn at startup. 16 letters per material, ordered dark to bright | Reuse; change the font later |
| Readability at a distance | Fog, mipmaps, and one global density switch (`uLod`) driven by zoom | Reuse; density by distance is missing |
| Letters breaking off and dissolving | `letterBurst()` in `src/fx.js`; `uGone` and `uWound` in the shader | Reuse for matter leaving and joining the body |
| Ground warnings | `groundMark()` in `src/fx.js`: a circle that fills | Reuse; lanes and rectangles are new |
| Enemy behaviour | `EnemyBrain` in `src/enemyBrain.js`: approach, warning, strike, recover, stagger. It accepts its own rules object | Reuse for Sweeper, Crusher and Blocker |
| Groups of enemies | `Crowd` in `src/crowd.js`: attack turns and spacing | Reuse; it currently gives every enemy the same rules |
| Hit test | `inArc()` in `src/enemyBrain.js` | Reuse |
| Dash | `Dash` in `src/dash.js`: 3.8 m in 0.20 s, 1.3 s cooldown, safe while dashing. It accepts its own rules object | Reuse; scale distance by form |
| Health | `Vitals` in `src/enemyBrain.js`. It takes any maximum, so 0–100 works | Reuse as `integrity` |
| Boss | `BossBrain` in `src/bossBrain.js`: phases, stagger, warnings, seeded randomness | Reuse the pattern. The Compositor does not walk, so its attacks are new |
| Hit-stop, camera shake, knockback | `src/fight.js` | Reuse the ideas; the file itself is tied to waves and the shrine |
| Characters built in code | `makeFigure()` in `frozen/figure.js` | Proof that pivot-based figures work without model files |
| Hold E, prompts, gates, rescue of a stuck player | `Game` in `frozen/rules.js` | Reuse the pattern for sockets |
| Sound | `loadSound()` in `src/sound.js`: placed sounds, variants, limiter, mute, unlock on click, sleep in a hidden tab | Reuse; it has one volume, no music and no ambience tracks |
| Models | `.glb` through GLTFLoader, skinned animation, colour textures | Works. Blender is installed for making models |

## What must change

| Need | Today | Work |
|---|---|---|
| Walls, corridors, narrow gaps, doors | `collide()` in `src/places.js` handles circles and one outer rectangle | New box collision. This is the main technical gap |
| Player | `src/player.js` needs the samurai's skeleton, hair and lantern. Run speed and damage are fixed constants | New hero module. Keep the movement and dash maths |
| Body matter | Nothing similar | New ledger, tested without rendering |
| Forms | Nothing similar | New: three profiles, speed, dash, damage and collision size |
| Rooms and objectives | One arena, with waves inside `src/fight.js` | New scene records and an objective runner |
| Restarting a room identically | Enemy spawns use `Math.random` | Fixed spawn points and a seed |
| Saves | Only the mute setting is stored | New, in Phase 4 |
| Pause, settings, subtitles, remapping | None | Pause in the prototype, the rest in Phase 4 |
| Music, ambience, separate volumes | None | New, in Phase 13 |
| Lamps | The number of lamps is fixed by the shrine layout, which `src/glyph.js` imports | Small change so each room sets its own |

## What must not change

- The `frozen-words` repository. It holds two finished pieces of work, and neither should break because of this game.
- The surface shader's behaviour, the dash rules and the enemy attack rhythm. Forms should scale them, not replace them.
- The rule that game logic lives in files with no rendering, tested with `node --test`.
- No build step and no installed packages.

## Measured baseline

Machine: Apple M5 Pro (16 GPU cores), 24 GB, macOS 27.3.1. Browser: Chrome 156 engine in the Claude app, drawing at 1536 × 1152.

| Check | Result |
|---|---|
| Tests | 48 of 48 pass |
| Build | Succeeds: 27 files, 9.7 MB |
| Full load of the samurai game from this computer | 41 files, 12.5 MB, last file at 2.7 s |
| Samurai game, 50 enemies | 124 draw calls, 2.07 million triangles, 4.6 ms a frame |
| Samurai game, boss | 126 draw calls, 1.32 million triangles, 2.9 ms a frame |
| Frozen Words, opening | 147 draw calls, 2.7 ms a frame, 7.6 MB |
| Game logic, 50 enemies | 0.27 ms a frame |
| JavaScript memory | 37 MB |
| Console errors | None |

What these do and do not show:

- **Live frame rate was not measured.** The browser pane held the page to one frame a second, so the page's own reading of 1 fps says nothing about the game. The frame costs above come from drawing 60 frames in a row and waiting for the GPU.
- This is a fast machine. The bible's target of 55 fps on ordinary integrated graphics is untested.
- Draw calls already sit near the bible's target of under 150. The samurai game includes a pond mirror this game will not have, but every character also has a second mesh for its outline. Rooms need shared, instanced pieces from the start.
- Firefox, Safari and the full Chrome app are installed here and were not tested. Neither was a slow connection.
- The four large models make up 9.9 MB of the load. None is needed here, so the 3–5 MB target is realistic.

## The form numbers, checked against the real rules

The multipliers from bible §4.2 were applied to today's player and a standard enemy with 3 health.

| | Light | Balanced | Heavy |
|---|---:|---:|---:|
| Speed (the enemy moves at 2.0) | 4.88 | 4.00 | 2.92 |
| Dash distance, metres | 4.75 | 3.80 | 2.47 |
| Hits to beat an enemy | 5 | 3 | 2 |
| Damage per second of continuous attack | 1.73 | 2.66 | 3.99 |

In a simulation of one enemy striking from 1.6 m, each form tried to walk out of reach without dashing, reacting after 0.2, 0.3 or 0.4 seconds. Walking backwards, every form escaped every time, Heavy included. Walking sideways, Light and Balanced were caught only at 0.4 seconds, and Heavy at 0.3 and 0.4.

So Heavy does 2.3 times Light's damage, still outruns the enemy, and pays almost nothing for being slow. A sensible player would never shrink. Suggested starting changes, to be tuned by playing:

1. Heavy swings slower, about 1.35 times as long. At present all forms swing at the same speed.
2. At least one enemy in the prototype punishes Heavy. The bible already asks for a magnet in Phase 2.
3. Light gets something only it can do in a fight, such as slipping through a gap in a wall that enemies cannot use.
4. Standard enemy health becomes 2.6. That gives 4, 3 and 2 hits, which matches bible §4.4. The current 3 gives Light 5.

## Conflicts and gaps in the bible

| Issue | Proposed handling |
|---|---|
| **S01's first lesson does not add up.** Start 2, cache 2 and the Sweeper's drop of 1 make 5. Depositing 1 leaves 4, which is still Balanced, but the scene says the player is now Light | That Sweeper drops nothing, or the socket costs 2 |
| **S04 already rescues Tick and Nim**, so S05 has nobody to protect | Use the bible's own fallback, an auxiliary worker, as the main version |
| **Pip's rescue is recorded at CP01 or in S03**, depending on the passage | Record it once, at CP01 |
| **The trailer names an enemy called Bulwark** that is not in the roster | Read it as the Crusher |
| **Keys.** Space attacks today, and the bible suggests dash. E and Q are visual effects, R restarts | Keep click to attack and Shift or right-click to dash, and let Space dash too. E deposits, Q detaches, R recalls. The visual effects go. Restart moves to the pause menu |
| **File layout.** The bible shows TypeScript and a `public/` folder | Plain JavaScript in `src/`, as the bible allows |
| **Music.** The bible relies on a "Sound plugin". This session has no such tool | Prototype uses existing effects and silence. Music needs a decision before Phase 13 |
| **New sound effects.** Every current sound is generated by code, and the bible says not to generate new audio that way | Keep the existing ones, which the bible allows. Ask before adding more |
| **Characters.** The bible wants code-built heroes. The developer rejected the first hand-made character in the samurai game and asked for real models | Simple shapes for the prototype only. Show Loose and Pip for approval in Phase 3 before anything depends on them |
| **Playtests.** Gate 1 needs 5 to 8 people new to the game | Only the developer can arrange this. Automated play can find bugs but cannot say whether it is fun |

The Reddit links, competitor pages and asset licences in the bible were not rechecked. Licences are checked in Phase 3, before any download.

## Licences of what is here now

| Asset | Licence | Use in Borrowed Body |
|---|---|---|
| Samurai, ronin, shrine and tree models | CC BY 4.0, credited in `CREDITS.md` | None. The bible rules out samurai |
| Blot enemy | Original, made by `tools/make_blot.py` | Placeholder enemy in the prototype |
| Quaternius animations | CC0 | Possible later |
| Helvetiker Bold (`frozen/font.json`) | MAGENTA licence, inside the file | Not needed |
| Menlo or Consolas, the atlas font | Taken from the player's computer, not shipped | Letters look different on each system. JetBrains Mono replaces it in Phase 3 |
| All sounds | Original, generated in code | Reuse |

## Where to build it

Build in `borrowed-body`, a repository of its own. Copy in only the shared engine files (`glyph.js`, `fx.js`, `post.js`, `loading.js`, `sound.js`, `dash.js`, `enemyBrain.js`, `crowd.js`) and the Blot. The cost is that a later engine fix has to be made in both places. In return, neither game can break the other.

Rules stay separate from drawing, as they are now: `matter.js` (the ledger), `forms.js`, `walls.js` and `room.js` (sockets, gate, rescue, objective) with no rendering, then `hero.js`, `arena.js` and `main.js` to draw them.

## Prototype scope

**Phase 1, the mechanical test**

- One arena with four linked spaces: first fight; a narrow gap beside a heavy target; a socket that opens Pip's cage; an exit with a reserve station.
- The matter ledger, with 1 to 10 units and health kept separate. Pick up, detach with Q, recall with R, deposit with E, donate for good by holding E.
- Three body shapes around one unchanging core. Growing is delayed when there is no room, so nobody ends up inside a wall.
- One normal enemy, one slow heavy one, fixed drops, no waves.
- Health, mass, objective and prompts on screen; pause; restart in under a second.
- Tests for the ledger, form limits, wall collision, no duplicate pickups, and a random-input run that checks no matter appears or vanishes and nobody gets stuck.

**Phase 2, the fun test**

- A 3 to 5 minute loop with a magnet enemy, rescuing Pip, and a real choice to keep or give away a unit.
- A closing screen with the two questions from bible §12.1 and a printable sheet for notes. Nothing is sent anywhere.
- Then stop for real players, and decide using the table in bible §12.2.

Not in the prototype: story scenes, downloaded models, music, saves or chapters.

## Risks, worst first

1. **Heavy wins everything**, so nobody shrinks by choice. This is what the prototype exists to test.
2. **Bookkeeping kills the fight.** Counting units, sockets and reserve may feel like admin. The bible's fallback is three visible chunks with instant refunds.
3. **Box collision with changing body sizes.** Growing inside a gap is the likely source of stuck players.
4. **Scale.** 24 scenes, a miniboss, a boss and three endings is large. The bible itself says 12 tight scenes may be the better game. Decide after Chapter 1, not now.
5. **Look.** An industrial, mostly grey world of letters can turn into noise. The samurai scene reads well partly because of its strong colours.

## Phase plan

| Phase | Change from the bible |
|---|---|
| 1 and 2 | As above, with the form changes built in from the start |
| 3 | Show Loose, Pip and one enemy before building the rest of the art |
| 4 | Adds box rooms, saves, pause and settings, since none exist |
| 5 | As written, with S01's matter count corrected |
| 6 to 12 | Confirm the scene count after Chapter 1 |
| 13 | Blocked until a music source is chosen |
| 14 and 15 | Must include a slower computer and other browsers |

**Gate 0:** approved on 25 December 2026. The prototype is described in [prototype.md](prototype.md).
