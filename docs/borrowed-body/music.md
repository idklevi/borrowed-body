# Music, ambience and effects

Nobody has listened to this mix yet. Tracks were chosen from the composer's own notes (instruments, tempo, mood) and from measurements. Someone should play each chapter with headphones and with laptop speakers before release.

## Which recording plays where

All 13 recordings are by Kevin MacLeod, so the game has one hand behind its sound. Files are in `audio/`: AAC, 44.1 kHz stereo, about 104 kbps, 19.7 MB in all.

| Cue | File | Recording | Cut from | Loop | Tone change | LUFS / peak dBFS |
|---|---|---|---|---|---|---|
| M01, M17 | `brittle.m4a` | [Brittle Rille](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200047) | 2.3 s | 87.3 s, 128 beats | bass shelf -9 dB | -20.1 / -4.9 |
| M02 | `wholesome.m4a` | [Wholesome](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900022) | 4.8 s | 90.0 s, 192 beats | none | -20.0 / -6.2 |
| M03 | `musicbox.m4a` | [Industrial Music Box](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100812) | 6.6 s | 69.1 s, 160 beats | treble shelf -3 dB | -20.0 / -2.7 |
| M04 | `ethernight.m4a` | [Ethernight Club](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2100002) | 24.1 s | 65.6 s, 128 beats | bass shelf -5 dB | -20.1 / -4.3 |
| M05 | `midnight.m4a` | [Midnight Tale](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900004) | 2.9 s | 104.4 s, 127 beats | none | -20.0 / -2.5 |
| M06 | `damamay.m4a` | [Dama-May](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200086) | 12.0 s | 88.8 s, 148 beats | bass shelf -10 dB | -21.2 / -1.1 |
| M07, M11 | `disorder.m4a` | [Master Disorder](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600034) | 2.1 s | 78.0 s, 104 beats | bass shelf -6 dB | -21.8 / -2.1 |
| M08 | `anguish.m4a` | [Anguish](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400047) | 2.1 s | 102.3 s, 92 beats | bass shelf -4 dB | -20.0 / -2.4 |
| M12, M15 | `cleansoul.m4a` | [Clean Soul](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300033) | 6.8 s | 93.8 s | bass shelf -5 dB | -20.0 / -3.4 |
| M09 | `allada.m4a` | [Allada](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500001) | 1.2 s | 100.8 s, 168 beats | bass and treble shelves -4 dB | -20.1 / -3.6 |
| M10, M16C | `bliss.m4a` | [Almost Bliss](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900015) | 9.2 s | 85.3 s, 128 beats | none | -20.0 / -6.1 |
| M13 | `order.m4a` | [Industrial Cinematic](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600047) | 86.1 s | 61.1 s, 112 beats | bass shelf -7 dB | -24.0 / -1.9 |
| M14 | `impression.m4a` | [Industrial Cinematic](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600047) | 8.7 s | 61.1 s, 112 beats | bass shelf -7 dB | -20.0 / -5.6 |
| M16A | `morning.m4a` | [Morning](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300003) | 0.0 s | plays once, 153 s | none | -20.0 / -6.4 |
| M16B | `leaving.m4a` | [Anguish](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400047) | 128.0 s | plays once, 111 s | bass shelf -6 dB | -20.3 / -2.1 |

`order` stops at -24 LUFS because its drum peaks reached the ceiling first. `trim` in `src/music.js` makes up most of the difference.

## Licence

Each track's own page says "Licensed under Creative Commons: By Attribution 4.0 License". All 13 pages were read on 25 December 2026, the day the files were fetched. The credit below has to ship with the game.

SoundCloud and OpenGameArt tell AI agents in `robots.txt` to stay away from their track pages, so nothing came from either. FreePD has closed.

## For chapter authors

- Set `g.cue` to an `M..` id and `g.air` to an `AM..` id. `null` goes back to the scene's own. `'none'` is silence.
- With no `air` set, music.js picks one: M01, M15, M16A to C and M17 have their own, and otherwise it goes by chapter (1 AM02, 2 AM03, 3 AM05, 4 AM06, 5 AM07, 6 AM08, 7 AM04, 8 AM09).
- M15 waits 1.6 seconds in silence before it starts. M16A and M16B play once and end. M16C and M17 loop.
- New effects for `sound.play(name, at)`: `gate`, `alarm`, `repair`, `moduleStop`, `shutdown`, `stamp`, `reserve`, `tap`, `clack`, `winch`, `powerup`.

## How it works

Music is fetched and decoded when it is first needed, and at most two decoded tracks are kept. The rest of the chapter and the first cue of the next are fetched in the background. Buffers are used instead of `<audio>` elements because Safari wants a click for each element, and because buffers loop to the exact sample.

Loop points were found by comparing rhythm, harmony and tone between two places in the track. The last 2 seconds of each loop (4 for `anguish` and `cleansoul`) are already blended into its start, so the player only has to jump.

Changes crossfade over about 1.2 seconds. A track that comes back carries on from where it stopped. Music drops to 60% during dialogue, rises from 80% to 100% in a fight and for 2.5 seconds after it, and sits at 60% on the title and 30% on pause. A missing file is silence.

Ambience is made in code (`AIRS` in `src/sound.js`) as 16-second loops at about -34 to -40 dBFS before the volume setting.

## Proposed section for CREDITS.md

This replaces "There is no music yet." The line "There are no downloaded models, textures, fonts or recordings" should become "There are no downloaded models, textures or fonts. The music is recorded; see below."

```md
## Music

All music is by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under Creative Commons: By Attribution 4.0 (<https://creativecommons.org/licenses/by/4.0/>). Fetched 25 December 2026. Changes: cut to shorter loops or excerpts, ends blended, loudness and in most cases bass or treble adjusted, converted to AAC.

  - [Brittle Rille](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200047): `brittle.m4a`
  - [Wholesome](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900022): `wholesome.m4a`
  - [Industrial Music Box](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100812): `musicbox.m4a`
  - [Ethernight Club](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2100002): `ethernight.m4a`
  - [Midnight Tale](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900004): `midnight.m4a`
  - [Dama-May](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1200086): `damamay.m4a`
  - [Master Disorder](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600034): `disorder.m4a`
  - [Anguish](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400047): `anguish.m4a`, `leaving.m4a`
  - [Allada](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500001): `allada.m4a`
  - [Almost Bliss](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900015): `bliss.m4a`
  - [Clean Soul](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1300033): `cleansoul.m4a`
  - [Industrial Cinematic](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600047): `order.m4a`, `impression.m4a`
  - [Morning](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2300003): `morning.m4a`
```
