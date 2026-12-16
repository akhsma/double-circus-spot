# double-circus-spot
[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/akhsma/double-circus-spot/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/akhsma/double-circus-spot/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# 🎪 THE DOUBLE CIRCUS — Two Rings, One of Them Is Lying: 14 scenes, 116 differences, 8 trick families, 4 modes, 4 endings. Catch every lie before the tents come down.


A travelling circus performs in two rings at once — and one ring is lying.
Every scene is shown twice, side by side, near-identical… except for the
tricks. An elephant turns around. A sign loses a letter. A shadow falls the
wrong way. Find them all.

![Cover](screenshots/1-cover.jpg)

## How to play

- **Click a difference in either ring.** Found tricks are ringed in green on
  both panels; the big counter up top always shows how many are left.
- **Wrong clicks** cost 40 points and break your streak. Consecutive finds
  build a streak bonus (+25 per link).
- **Hints (H)** come in three stages: the trick family, the quarter of the
  picture, then a golden ring on the spot. Three hint rings per scene.
- **Lens (L)** is a 2.1× magnifier that follows your mouse.
- **Keyboard only?** Arrow keys move a crosshair shown on both rings,
  Enter guesses. P pauses, R restarts, S toggles sound, Esc returns to the map.

## Four modes

| Mode | The deal |
|---|---|
| ▶ **Campaign** | 14 scenes in order, 5 → 12 differences each. Earn up to 3 stars per scene (42 total), unlock the next act, and finish with one of **4 endings** graded on your stars. |
| ⚡ **Blitz** | One shared 90-second clock across a shuffled chain of rings. Clearing a scene banks bonus seconds. How deep into the circus can you get? |
| 📅 **Daily Ring** | A date-seeded scene — the same ring for everyone today, one scored attempt. |
| 🍃 **Zen** | No timer, no penalties, unlimited free hints. Just look. |

## What's inside (true counts)

- **14 hand-placed scenes** — Opening Night Gates, the Ferris Wheel, the
  Carousel, the Lion Cage, the Clown Car, Candy Row, the Elephant Parade,
  the Magician's Stage, the Trapeze Loft, the Ticket Office, Cannon Corner,
  the Menagerie Tent, the Tightrope Finale and the Fireworks Goodbye.
- **116 differences** across **174 big, bold objects** (32 kinds of
  procedural canvas art: elephants, lions, clowns, carousels, cannons…).
- **8 trick families** — The Vanishing, The Repaint, The Shuffle, The
  Shrink & Swell, The Mirror Turn, The Re-lettering, The Extra & Missing,
  and The Wrong Shadow. Every family you catch is recorded in the
  **Trick Journal**, which fills as you play.
- **4 endings**, from *The Audience Member Who Stayed* to
  *Ringmaster of Both Rings*.
- Progress (stars, unlocks, journal, daily score, Blitz best) persists in
  `localStorage`. Sound effects are procedural WebAudio — no audio files.

Set dressing (stars, bunting, hills, confetti) is seeded and identical in
both rings, so it can never be a difference: the only things that change
are the 116 declared tricks.

## Run it

No build, no dependencies, no network. Either open `game/index.html` in a
browser, or serve it:

```sh
node serve.ts          # then open http://localhost:8080
node tests.mjs         # 22 logic/data tests, plain Node
```

Screenshot staging for the gallery: `?shot=cover|map|journal|finale&seed=7`.

## Layout

- `game/index.html` + `game/src/` — the game (`data.js` scenes,
  `engine.js` pure rules, `render.js` procedural art, `main.js` shell,
  `audio.js` WebAudio SFX)
- `main.ts` — copies `game/` + `screenshots/` to `/output` (or
  `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `tests.mjs` — data integrity, hit-testing, scoring, hints, modes,
  save/load and endings
- `screenshots/` — 4 real 1280×720 renders of the game

MIT licensed. All art is drawn in code; no external assets or fonts.
