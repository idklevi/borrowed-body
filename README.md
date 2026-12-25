# Borrowed Body

You are Loose, a creature made of metal type. Every block in your body is matter you can use: grow heavy to smash a wall, throw off pieces to fit through a gap, or lend some to hold a door open for a friend.

Chapters 1 and 2 are playable. Each has three scenes and takes a few minutes. Six more chapters are planned.

## Play

```bash
python3 -m http.server 8793 --bind 127.0.0.1
```

Open http://localhost:8793. You need an internet connection, because Three.js loads from a CDN.

| Key | Action |
|---|---|
| WASD or arrows | Move |
| Click or J | Strike |
| Space, Shift or right-click | Dash. Nothing can hit you while you dash |
| Q | Throw off a piece. Hold it to throw more |
| R | Call your pieces back |
| Hold E | Lend a piece to a tray, or pull the lift's lever |
| Esc | Pause, restart the scene, gentle mode, screen shake, sound, picture detail |

The game saves in your browser at the start of each scene.

## Develop

There is nothing to install. The game is plain JavaScript modules and has no build step.

```bash
npm test
```

`npm run build` copies the files needed for hosting into `dist/`.

| Files | What they do |
|---|---|
| `src/matter.js`, `src/forms.js` | How much body you have, where every unit is, and what each size can do |
| `src/game.js`, `src/level.js`, `src/walls.js` | The rules and the layouts. No graphics, so tests can run them |
| `src/chapter2.js` | What happens in the three scenes of Chapter 2 |
| `src/campaign.js`, `src/story.js`, `src/saves.js` | All 24 planned scenes, what the story remembers, and saving |
| `src/enemies.js`, `src/enemyBrain.js`, `src/dash.js` | Enemy behaviour and the dash |
| `src/creature.js`, `src/robots.js`, `src/arena.js` | Loose, Pip, the machines, and the factory |
| `src/glyph.js`, `src/fx.js`, `src/post.js` | Drawing everything with letters |
| `src/main.js`, `index.html`, `src/notes.js` | Controls, camera, screen text and play notes |
| `test/bot.js` | A scripted player that finishes each chapter by several routes |

## Documents

- [Phase 0 audit](docs/borrowed-body/phase-0-audit.md)
- [Chapter 1: what is built and what is not](docs/borrowed-body/chapter-1.md)
- [Chapter 2: what is built and what is not](docs/borrowed-body/chapter-2.md)
- [The first test level](docs/borrowed-body/prototype.md)
- [Playtest sheet](docs/borrowed-body/playtest.md)
- [Credits](CREDITS.md)
