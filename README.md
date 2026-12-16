# double-circus-spot
[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/akhsma/double-circus-spot/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/akhsma/double-circus-spot/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# 🎪 THE DOUBLE CIRCUS — Spot the Lies, Accuse the Liar: 20 scenes, 224 differences, 8 trick families, 3 suspects a scene, 4 modes, 4 endings. Catch every lie, then unmask who planted them.

A travelling circus performs in two rings at once — and one ring is lying.
Every scene is shown twice, side by side, near-identical… except for the
tricks. An elephant turns around. A sign loses a letter. A shadow falls the
wrong way. Find them all — then work out **who planted them**.

![Cover](screenshots/1-cover.jpg)

## Two verbs: SPOT, then ACCUSE

- **Spot:** click a difference in either ring. Found tricks are ringed in
  green on both panels; the big counter up top always shows how many are left.
- **Accuse the liar (A, or the ⚖ button):** four recurring suspects each sign
  their work with a pair of trick families — MIRA the Mirror Twin (Mirror
  Turns + Re-lettering), BORIS the Strongman (Shrink & Swell + Shuffles),
  VESPER the Vanisher (Vanishings + Wrong Shadows), POPPY the Painter
  (Repaints + Extra & Missing). Three suspects are presented per scene, and
  every difference you find is evidence tallied against them: the liar's
  signature covers the most tricks in the ring. Accuse once per scene —
  correctly for **+200 points, plus 25 for every lie still unfound** if you
  dare accuse early; wrongly and it costs **−150**. Clear a ring without
  accusing and you get one final chance before the result card. Unmasked
  liars are tracked across the campaign (20 to catch).

## How to play

- **Wrong clicks** cost 40 points and break your streak. Consecutive finds
  build a streak bonus (+25 per link).
- **Hints (H)** come in three stages: the trick family, the quarter of the
  picture, then a golden ring on the spot. Three hint rings per scene.
- **Lens (L)** is a 2× magnifier that follows your mouse.
- **Keyboard only?** Arrow keys move a crosshair shown on both rings,
  Enter guesses, **A accuses, 1/2/3 pick the suspect**. P pauses,
  R restarts, S toggles sound, Esc returns to the map.

## Four modes

| Mode | The deal |
|---|---|
| ▶ **Campaign** | 20 scenes in order, 8 → 13 differences each. Earn up to 3 stars per scene (60 total), unmask up to 20 liars, unlock the next act, and finish with one of **4 endings** graded on your stars. |
| ⚡ **Blitz** | One shared 90-second clock across a shuffled chain of rings. Clearing a scene banks bonus seconds; accusing pauses the clock while you think. How deep into the circus can you get? |
| 📅 **Daily Ring** | A date-seeded scene — the same ring for everyone today, one scored attempt, accusation included. |
| 🍃 **Zen** | No timer, no penalties, unlimited free hints, free accusations. Just look. |

## What's inside (true counts)

- **20 hand-placed scenes** — Opening Night Gates, the Ferris Wheel, the
  Carousel, the Lion Cage, the Clown Car, Candy Row, the Elephant Parade,
  the Magician's Stage, the Trapeze Loft, the Ticket Office, Cannon Corner,
  the Menagerie Tent, the Hall of Mirrors, the Strongman Yard, the Vanishing
  Cabinet, the Painters' Parade, the Night Train, the Aerial Ballet, the
  Tightrope Finale and the Fireworks Goodbye.
- **224 differences** across **257 big, bold objects** (32 kinds of
  procedural canvas art: elephants, lions, clowns, carousels, cannons…).
- **8 trick families** — The Vanishing, The Repaint, The Shuffle, The
  Shrink & Swell, The Mirror Turn, The Re-lettering, The Extra & Missing,
  and The Wrong Shadow. Every family you catch is recorded in the
  **Trick Journal**, which fills as you play.
- **4 suspects, 3 presented per scene**, each with a two-family signature;
  every scene's culprit is the unique signature maximum, so the liar is
  always deducible from the evidence (test-verified for all 20 scenes).
- **4 endings**, from *The Audience Member Who Stayed* to
  *Ringmaster of Both Rings*.
- Progress (stars, unlocks, journal, unmasked liars, daily score, Blitz
  best) persists in `localStorage`. Sound effects are procedural WebAudio —
  no audio files.

Set dressing (stars, bunting, hills, confetti) is seeded and identical in
both rings, so it can never be a difference: the only things that change
are the 224 declared tricks.

## Run it

No build, no dependencies, no network. Either open `game/index.html` in a
browser, or serve it:

```sh
node serve.ts          # then open http://localhost:8080
node tests.mjs         # 30 logic/data tests, plain Node
```

Screenshot staging for the gallery: `?shot=cover|map|accuse|finale&seed=7`.

## Layout

- `game/index.html` + `game/src/` — the game (`data.js` scenes + suspects,
  `engine.js` pure rules incl. the accusation, `render.js` procedural art,
  `main.js` shell, `audio.js` WebAudio SFX)
- `main.ts` — copies `game/` + `screenshots/` to `/output` (or
  `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `tests.mjs` — data integrity, hit-testing, scoring, hints, modes,
  accusation/evidence, save/load and endings
- `screenshots/` — 4 real 1280×720 renders of the game

MIT licensed. All art is drawn in code; no external assets or fonts.
