# Borrowed Body

**[Play it in your browser](https://borrowed-body.vercel.app)**

[![The title screen: Loose, a creature built from blocks of type, stands on a conveyor beside a smaller robot called Pip](docs/borrowed-body/look/title.jpg)](https://borrowed-body.vercel.app)

You are Loose, a creature made of metal type. Every block in your body is matter you can use: grow heavy to smash a wall, throw off pieces to fit through a gap, or lend some to hold a door open for a friend.

Borrowed Body is a 3D action game drawn almost entirely with letters. The floors, machines, city and smoke are all text. The whole story is playable: eight chapters, 24 scenes and three endings. It still needs playtesting, so expect rough edges.

You need a computer with a keyboard. There are no touch controls, so phones and tablets show a message asking you to open the game on a PC.

## Screenshots

| | |
|---|---|
| ![Loose dodges a robot that is about to slam its raised head down](docs/screenshots/chapter-1.jpg)<br>**Chapter 1, Reject Bin.** Keep the robots off the trays while the lift comes down. | ![Loose fights beside a row of cabinets, next to a glowing tray](docs/screenshots/chapter-2.jpg)<br>**Chapter 2, The Sorters.** A tray wired to a door, and robots that want what is on it. |
| ![A crane swings over a floor lit red where it will strike](docs/screenshots/chapter-3.jpg)<br>**Chapter 3, The Magnetic Floor.** The crane marks a lane in red before it strikes. | ![Loose and Pip meet other robots in a yard surrounded by lit houses](docs/screenshots/chapter-4.jpg)<br>**Chapter 4, The Useful Ones.** The homes that depend on the factory. |
| ![Loose defends a tray while a cart of robots crosses the rail yard](docs/screenshots/chapter-6.jpg)<br>**Chapter 6, The Loading Docks.** Guard the cart that carries the rejects out. | ![Loose stands beside a huge jammed press with a glowing node on its side](docs/screenshots/chapter-8.jpg)<br>**Chapter 8, The Final Impression.** The press has jammed, so go for the node on its side. |

## Controls

| Key | Action |
|---|---|
| WASD or arrows | Move |
| Click or J | Strike |
| Space, Shift or right-click | Dash. Nothing can hit you while you dash |
| Q | Throw off a piece. Hold it to throw more |
| R | Call your pieces back |
| Hold E | Lend a piece to a tray, or use a lever, latch or switch |
| M | Sound on or off |
| Esc | Pause. From there: restart the scene, settings, how to play, title screen |

The game saves in your browser at the start of each scene. The title screen can also start any chapter. Doing that replaces your save.

## Run it on your computer

```bash
python3 -m http.server 8793 --bind 127.0.0.1
```

Open http://localhost:8793. You need an internet connection, because Three.js loads from a CDN.

## Develop

There is nothing to install. The game is plain JavaScript modules and has no build step.

```bash
npm test
```

`npm run build` copies the files needed for hosting into `dist/`. Vercel runs it on every push to `main`, using the settings in `vercel.json`, and updates the live game.

| Files | What they do |
|---|---|
| `src/matter.js`, `src/forms.js` | How much body you have, where every unit is, and what each size can do |
| `src/game.js`, `src/level.js`, `src/walls.js` | The rules and the layouts. No graphics, so tests can run them |
| `src/chapter2.js` | What happens in the three scenes of Chapter 2 |
| `src/chapters/` | Chapters 3 to 8. Each has a rules file and a looks file |
| `src/campaign.js`, `src/story.js`, `src/saves.js` | All 24 scenes, what the story remembers, and saving |
| `src/enemies.js`, `src/enemyBrain.js`, `src/dash.js` | Enemy behaviour and the dash |
| `src/creature.js`, `src/robots.js`, `src/arena.js` | Loose, Pip, the machines, and the factory |
| `src/glyph.js`, `src/fx.js`, `src/post.js` | Drawing everything with letters |
| `src/music.js`, `src/sound.js`, `audio/` | Music, ambience and sound effects |
| `src/boot.js`, `src/loading.js`, `src/menus.js` | The loading screen and wordmark, the title and pause menus, settings and chapter names |
| `src/main.js`, `index.html`, `src/notes.js` | Controls, camera, screen text and play notes |
| `test/bot.js` | A scripted player that finishes each chapter by several routes |

## Documents

- [Phase 0 audit](docs/borrowed-body/phase-0-audit.md)
- [Chapter 1: what is built and what is not](docs/borrowed-body/chapter-1.md)
- [Chapter 2: what is built and what is not](docs/borrowed-body/chapter-2.md)
- [Chapters 3 to 8: what is built and what is not](docs/borrowed-body/chapters-3-to-8.md)
- [How to build a chapter](docs/borrowed-body/chapters.md)
- [Music, ambience and effects](docs/borrowed-body/music.md)
- [The first test level](docs/borrowed-body/prototype.md)
- [Playtest sheet](docs/borrowed-body/playtest.md)
- [Credits](CREDITS.md)

## Credits

All music is by Kevin MacLeod (incompetech.com), licensed under [Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). The recordings were shortened and adjusted for the game. [CREDITS.md](CREDITS.md) lists every track. The 3D drawing uses [Three.js](https://threejs.org).
