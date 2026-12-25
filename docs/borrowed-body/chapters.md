# How to build a chapter

Chapters 3 to 8 plug into the same game. A chapter is four files, and nothing else needs to change:

| File | Holds |
|---|---|
| `src/chapters/chN.js` | Rules: layout, scenes, waves, sockets, goals, dialogue. No Three.js, so tests can run it |
| `src/chapters/chN.view.js` | Looks: colours, lamps, scenery, moving parts, camera, extra effects |
| `test/bots/chN.js` | The scripted player's route |
| `test/chapters/chN.test.js` | Tests |

`src/chapter2.js` and the `chapter2` part of `src/arena.js` are a finished example. Read them first.

## Rule file

```js
export default {
  chapter: 3, ready: true,                       // ready: false hides the chapter from players
  rooms: [{ id: 'S07', chapter: 3, from: 14, spawn: { x: 0, z: 8 } }, …],   // exactly three. You enter the next room when z < its from - 0.5
  trays: { S09_hatch: { x, z, far: true? } },    // every tray named in campaign.js for these scenes
  scenes: { S07: { drops: { S07_magnet: 1 } } }, // replaces fields of the scene in campaign.js. `check()` must still pass
  plan: {
    decks: [{ scene: 0, x0, x1, z0, z1, way: true?, hole: {x0,x1,z0,z1}? }],   // scene 0..2 picks the floor colour. The way forward is -z
    bridge, dock, spans: { name: {x0,x1,z0,z1} },  // places you can walk only while g.spans.name.open. bridge is drawn for you, spans are not
    belts: [{ x0, x1, z0, z1, v, room }],          // room counts over the whole game: S01 is 0, S07 is 6
    build: () => ({ doors: [wall(...,'shutter')], boxes: [wall(...), block(x, z, w, l, h, 'cabinet')] }),   // fresh boxes each call
  },
  setup(g), script(g, once, first), goal(g),     // needed. script returning true skips the automatic walk into the next room
  near(g), use(g, id),                           // hold E on something that is not a tray: { id, free: true, time, at, text }
  machines(g, dt), drift(g, q),                  // hazards each step; a push {x, z} in metres a second on the player
  hint(g), task(g),                              // task: [label, 0..1, isBad?] or null, shown as a bar
  end: { title, text },                          // strings, or functions of g. Shown when g.done
}
```

Import from `../kit.js` (`R`, `flat`, `over`, `wall`, `block`, `clamp`) and `../story.js`. Never import `game.js` or `level.js`: they import you. Helpers at module level must not hold state; keep state on `g` and set it in `setup`, because a retry calls `setup` again.

`once(key, when, f)` runs f one time and remembers it in `g.told[key]`. `first` is false on a retry: use it to avoid repeating dialogue.

What `g` offers:

- `g.p` (player: x, z, form, yaw), `g.mass`, `g.t` (seconds in this scene), `g.dt`, `g.room`, `g.alive`, `g.vitals`, `g.story` (`rescued`, `kit`, `line`, `gauge`, `ending`), `g.ledger`.
- `g.ledger.mint(id, units, at)` for caches, `bank(id, units)` for spare metal, `commit(n)` and `give(n)` for permanent donations. `ledger.total === ledger.minted` must always hold.
- `g.spawn(kind, { x, z, wants }, id)`. Kinds: `sweeper`, `crusher`, `collector`, `magnet`, `blocker`. `wants: 'tray'` attacks lent trays. `wants: 'name'` attacks `g.marks.name = { x, z, r, off, hit(e, damage) }`. Pools hold 6, 2, 2, 2 and 2, so never have more alive at once.
- `g.captive = { id, name: 'the kit', who: [], at: {x,z}, grab: 0, held: false, gone: 0, open: false, time? }`: what a Collector goes for. Call `if (g.guard(g.dt)) return true;` in `script`. `at` may move.
- `g.target({ id, x, z, radius, hp, open, down(g, t) })`: a latch or node you can strike. Balanced does 1 damage a hit, heavy 1.5, light 0.65.
- `g.zones.push({ x, z, w, l, yaw, k, color, off })`: a warning rectangle on the floor. `k` from 0 to 1 fills it, -1 shows only the edge. At most 12.
- `g.hurt(damage, from)`: hits the player. Damage is 12 to 34. Dashing avoids it.
- `g.tray(id)`, `g.full(id)`, `g.sendBack(id)`, `g.shut = true` (all trays off), `g.closed[id] = true` (one tray off).
- `g.pip`, `g.addFriend(who, at)`, `g.send({x,z}, …)` (walk everyone along a path; they wait there until `goals = null`), `g.actor('Mara' | 'Gauge' | 'WorkerA' | 'WorkerB' | 'WorkerC', { x, z, look: 'you' | yaw, pose: 'work' | 'wave' | 'bow' | null, goals: [] })`. Friends: Tick, Nim, Dot, Kit, Loop. `state: 'away'` on `g.pip` hides Pip. `y` lifts someone, `g.ride` lifts the player.
- `g.line(who, text)`: a subtitle. Also `Compositor` and `Notice` for the machine and recorded notices. `g.say('tell', { text, time })` for a short notice.
- `g.say(type, { at })` plays an effect. Useful ones: `door`, `bridge`, `slammed`, `crash`, `freed`, `rescued` (who), `banked` (have, need), `spawn`, `press`, `lift`. Any new type can be handled in the view's `on`.
- `g.cue` and `g.air` override the scene's music and ambience ids. `g.cue = null` returns to the scene's own.
- End the chapter with `g.ledger.leave(); g.done = true; g.say('won');`.

## View file

```js
export default {
  floor: [c, c, c], light: [c, c, c],            // one colour per scene
  air: [r, g, b], sky: [[low], [high]],          // distance colour (keep under .03), smoke colours
  hall: false?, bridgeRoom: 1?, wood: { wood, front, top }?,
  arrows: [[x, z, yaw?]], lamps: [[scene, x, z]], glows: [[x, y, z]], wires: [['tray id', { x, z }]],
  on: { eventType(e, fx, own) {} },              // fx: sound.play(name, at), spray('type' | 'steel', at, {...}), tell, shake(k), freeze(s), gift(from, to)
  decor({ add, level, plan, by, props, trays }) {
    // build meshes with the helpers in ../shapes.js and ../props.js, then:
    return { update(g, dt, t) {}, shot(g, t) { return null; } };
  },
}
```

`shot` moves the camera. `{ back, high, dx, dz }` widens or shifts the normal view (1, 1, 0, 0 is normal). `{ from: [x, y, z], to: [x, y, z], rate, cut }` takes it over completely. The camera normally sits 10.6 behind (+z) and 6.3 above the player, so nothing tall may stand between it and the deck: keep solid things under 1.6 high, or put tall things at the far (-z) end or outside the decks.

Merge shapes into as few meshes as you can: `mesh([box(...), box(...)], { ramp, color, density, fill, emissive })`. Aim for under 60 meshes a chapter. Follow the rules in [look.md](look.md).

## What each chapter starts and ends with

| Chapter | Who is with you at the start | Where it ends |
|---|---|---|
| 3 | Pip, Tick, Nim and Dot, coming out of a repair vent | Everyone inside Mara's workshop |
| 4 | Pip walks with you. Tick, Nim and Dot stay with the workers and can be seen there | Leaving for the workshop stores, with the goal of a repair kit and spare metal |
| 5 | Pip | A route out to the docks. Kit and Loop are free |
| 6 | Pip, Kit and Loop. Tick, Nim and Dot wait at the dock with a few others | You go back in alone. Pip and the rest stay at the cargo lift |
| 7 | Nobody follows. Mara and Gauge are at their stations. Pip speaks by relay | Through the last door |
| 8 | Nobody follows | An ending |

Spare metal: RC01 (Chapter 2), RC02, RC03. Chapter 7 offers any that were missed. `story.kit` is set in S14, `story.line` in S11, `story.gauge` at the end of S20.

## Difficulty

Every fight must be winnable light, balanced and heavy. From Chapter 2 on a heavy body draws more attackers and loses a piece when hit. Measured with `node tools/measure.js N`, aim for: no unfinished runs, a careful player taking 0 to 4 hits a chapter, an average one 3 to 10, and few restarts.

## Check it

```bash
npm test
node tools/measure.js 3
```

In the browser, `?scene=S08&body=5` opens one scene, and `tools/autoplay.js` plays it through the real drawing code.
