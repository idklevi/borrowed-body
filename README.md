# Borrowed Body

You are Loose, a creature made of metal type. Every block in your body is matter you can use: grow heavy to smash a wall, throw off pieces to fit through a gap, lend some to open a cage, or give some away for good.

This is a test level, built to answer one question: is changing your body fun? It has five rooms and takes a few minutes. The full game has not been started.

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
| Hold E | Lend pieces to the tray, or give them to Dot |
| Esc | Pause, restart the room, gentle mode, screen shake, sound |

## Develop

There is nothing to install. The game is plain JavaScript modules and has no build step.

```bash
npm test
```

`npm run build` copies the files needed for hosting into `dist/`.

| Files | What they do |
|---|---|
| `src/matter.js`, `src/forms.js` | How much body you have, where every unit is, and what each size can do |
| `src/game.js`, `src/level.js`, `src/walls.js` | The rules of the level. No graphics, so tests can run them |
| `src/enemies.js`, `src/enemyBrain.js`, `src/dash.js` | Enemy behaviour and the dash |
| `src/creature.js`, `src/robots.js`, `src/arena.js` | Loose, Pip and Dot, the machines, and the factory |
| `src/glyph.js`, `src/fx.js`, `src/post.js` | Drawing everything with letters |
| `src/main.js`, `index.html`, `src/notes.js` | Controls, camera, screen text and play notes |
| `test/bot.js` | A scripted player that finishes the level by each route |

## Documents

- [Phase 0 audit](docs/borrowed-body/phase-0-audit.md)
- [What the prototype contains](docs/borrowed-body/prototype.md)
- [Playtest sheet](docs/borrowed-body/playtest.md)
- [Credits](CREDITS.md)
